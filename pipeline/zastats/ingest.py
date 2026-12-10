"""Merge SAPS releases into the canonical tables under ``data/canonical``.

Canonical tables
----------------
``counts.parquet``   station_id, category, period, period_type, count, release
                     period_type is ``fy`` ("2024/25") or ``month`` ("2025-04").
``stations.csv``     id, name, district, province, lat, lon
``aliases.csv``      alias, station_id, reason   (old names -> current id)
``sources.json``     every ingested file, with its sha256 and periods

Rules
-----
* A newer release replaces an older one for the same station, category and
  period (SAPS revises figures between releases).
* SAPS renames stations. A station that disappears while a new one appears in
  the same district with identical historical counts is treated as a rename;
  its history moves to the new name and the old name becomes an alias.
* An unknown category fails the run: a format change must be looked at by a
  person, never silently dropped.
"""

from __future__ import annotations

import hashlib
import json
from dataclasses import dataclass, field
from pathlib import Path

import pandas as pd

from . import config, saps

COUNT_COLUMNS = ["station_id", "category", "period", "period_type", "count", "release"]
RENAME_MIN_OVERLAP = 100
RENAME_MIN_MATCH = 0.95
RENAME_MIN_NONZERO = 50  # matching cells must include this many non-zero counts: zeros match by default


@dataclass
class Canonical:
    counts: pd.DataFrame
    stations: pd.DataFrame
    aliases: pd.DataFrame
    sources: list[dict] = field(default_factory=list)

    @classmethod
    def empty(cls) -> Canonical:
        return cls(
            counts=pd.DataFrame(columns=COUNT_COLUMNS),
            stations=pd.DataFrame(columns=["id", "name", "district", "province", "lat", "lon"]),
            aliases=pd.DataFrame(columns=["alias", "station_id", "reason"]),
            sources=[],
        )

    @classmethod
    def load(cls, root: Path = config.CANONICAL_DIR) -> Canonical:
        if not (root / "counts.parquet").exists():
            return cls.empty()
        return cls(
            counts=pd.read_parquet(root / "counts.parquet"),
            stations=pd.read_csv(root / "stations.csv"),
            aliases=pd.read_csv(root / "aliases.csv"),
            sources=json.loads((root / "sources.json").read_text(encoding="utf-8")),
        )

    def save(self, root: Path = config.CANONICAL_DIR) -> None:
        root.mkdir(parents=True, exist_ok=True)
        counts = self.counts.sort_values(["station_id", "category", "period_type", "period"])
        counts = counts.astype({"count": "int64"}).reset_index(drop=True)
        counts.to_parquet(root / "counts.parquet", index=False, compression="zstd")
        self.stations.sort_values("id").to_csv(root / "stations.csv", index=False)
        self.aliases.sort_values("alias").to_csv(root / "aliases.csv", index=False)
        (root / "sources.json").write_text(json.dumps(self.sources, indent=2) + "\n", encoding="utf-8")

    def alias_map(self) -> dict[str, str]:
        return dict(zip(self.aliases["alias"], self.aliases["station_id"], strict=True))

    def resolve(self, station_id: str) -> str:
        return self.alias_map().get(station_id, station_id)


def sha256(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as fh:
        for chunk in iter(lambda: fh.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def release_frame(release: saps.Release) -> pd.DataFrame:
    df = release.frame.copy()
    df["category"] = df["category"].map(saps.normalise_category)
    unknown = sorted(set(df["category"]) - set(config.SAPS_NAMES))
    if unknown:
        raise ValueError(f"{release.path.name}: unknown SAPS categories {unknown}")
    df["category"] = df["category"].map(config.SAPS_NAMES)
    df["station_id"] = df["station"].map(saps.slugify)
    df["period_type"] = "fy" if release.kind == "annual" else "month"
    return df


def release_rank(release: str) -> str:
    """Sortable recency of a release id like 'saps-quarterly-2026-09' or 'saps-annual-2024/25'."""
    if release.startswith("saps-annual-"):
        fy = release.removeprefix("saps-annual-")
        return f"20{fy[-2:]}-03a"  # the March that closes the year; annual beats that quarter
    if release.startswith("saps-quarterly-"):
        return release.removeprefix("saps-quarterly-")
    return "0000"  # v1 seed and anything else: lowest


def release_id(release: saps.Release, frame: pd.DataFrame) -> str:
    return f"saps-{release.kind}-{frame['period'].max()}"


def _detect_renames(canon: Canonical, incoming: pd.DataFrame) -> dict[str, str]:
    """old_id -> new_id for stations missing from this release whose history
    matches a station in it (same district, identical overlapping counts).

    Quarterly releases repeat the same quarter for five years, so a renamed
    station shows its old figures under the new name once a release covering
    the same months arrives.

    A rename needs a *new* name: a station already in the register is never a rename target, so a
    station that is merely missing from one release is not folded into a neighbour. Zero counts match
    trivially in small rural precincts, so the match must also cover ``RENAME_MIN_NONZERO`` non-zero cells.
    """
    if canon.counts.empty:
        return {}
    present = set(incoming["station_id"])
    known = set(canon.stations["id"])
    gone = sorted(known - present)
    if not gone:
        return {}
    district_of = dict(zip(canon.stations["id"], canon.stations["district"], strict=True))
    by_district = incoming.groupby("district")["station_id"].unique()
    old_rows = canon.counts[canon.counts["station_id"].isin(gone)]
    old_counts = {sid: g.set_index(["category", "period"])["count"] for sid, g in old_rows.groupby("station_id")}
    new_counts = {}
    renames: dict[str, str] = {}
    for old in gone:
        mine = old_counts.get(old)
        district = district_of.get(old)
        if mine is None or district not in by_district.index:
            continue
        for new in by_district[district]:
            if new in known:
                continue
            if new not in new_counts:
                new_counts[new] = incoming[incoming["station_id"] == new].set_index(["category", "period"])["count"]
            both = new_counts[new].to_frame("new").join(mine.rename("old"), how="inner")
            equal = both["new"] == both["old"]
            nonzero = int((equal & (both["new"] > 0)).sum())
            if len(both) >= RENAME_MIN_OVERLAP and equal.mean() >= RENAME_MIN_MATCH and nonzero >= RENAME_MIN_NONZERO:
                renames[old] = new
                break
    return renames


def merge_station(canon: Canonical, old: str, new: str, reason: str) -> None:
    """Fold station ``old`` into ``new``: history, coordinates and aliases.

    Where both have a figure for the same period, ``new`` keeps its own.
    """
    is_old = canon.counts["station_id"] == old
    if is_old.any():
        moved = canon.counts[is_old].assign(station_id=new)
        canon.counts = pd.concat([moved, canon.counts[~is_old]], ignore_index=True)
        canon.counts = canon.counts.drop_duplicates(["station_id", "category", "period"], keep="last")
    if old not in set(canon.aliases["alias"]):
        canon.aliases = pd.concat(
            [canon.aliases, pd.DataFrame([{"alias": old, "station_id": new, "reason": reason}])], ignore_index=True
        )
    canon.aliases.loc[canon.aliases["station_id"] == old, "station_id"] = new
    ids = set(canon.stations["id"])
    if old in ids and new in ids:
        keep = canon.stations.loc[canon.stations["id"] == old, ["lat", "lon"]]
        target = canon.stations["id"] == new
        if canon.stations.loc[target, "lat"].isna().all() and keep["lat"].notna().any():
            canon.stations.loc[target, ["lat", "lon"]] = keep.iloc[0].tolist()
        canon.stations = canon.stations[canon.stations["id"] != old].reset_index(drop=True)
    elif old in ids:
        canon.stations.loc[canon.stations["id"] == old, "id"] = new


def apply_manual_aliases(canon: Canonical, path: Path) -> list[str]:
    """Merge stations listed in a hand-kept alias file (misspellings SAPS made)."""
    if not path.exists():
        return []
    done = []
    for r in pd.read_csv(path).itertuples(index=False):
        if r.alias in set(canon.stations["id"]) or r.alias not in set(canon.aliases["alias"]):
            merge_station(canon, r.alias, r.station_id, r.reason)
            done.append(f"{r.alias} -> {r.station_id}")
    return done


def already_ingested(canon: Canonical, path: Path) -> bool:
    digest = sha256(path)
    return any(s.get("sha256") == digest for s in canon.sources)


def ingest(canon: Canonical, release: saps.Release) -> dict:
    """Merge one parsed SAPS workbook. Returns a short report for the run log."""
    path = release.path
    digest = sha256(path)
    frame = release_frame(release)
    amap = canon.alias_map()
    frame["station_id"] = frame["station_id"].map(lambda x: amap.get(x, x))
    rid = release_id(release, frame)

    renames = _detect_renames(canon, frame)
    known_before = set(canon.stations["id"])
    for old, new in renames.items():
        merge_station(canon, old, new, f"renamed in {rid}")

    # Station register: latest release wins for name/district/province.
    latest = frame.groupby("station_id")[["station", "district", "province"]].first().reset_index()
    latest = latest.rename(columns={"station_id": "id", "station": "name"})
    st = canon.stations.set_index("id")
    for r in latest.itertuples(index=False):
        if r.id in st.index:
            st.loc[r.id, ["name", "district", "province"]] = [r.name, r.district, r.province]
        else:
            st.loc[r.id] = {"name": r.name, "district": r.district, "province": r.province, "lat": None, "lon": None}
    canon.stations = st.reset_index().rename(columns={"index": "id"})

    rows = frame[["station_id", "category", "period", "period_type", "count"]].copy()
    rows["release"] = rid
    key = ["station_id", "category", "period"]
    # On overlap the release covering the most recent period wins, whatever
    # order files arrive in (an older workbook ingested late must not
    # overwrite SAPS's later revisions).
    merged = pd.concat([canon.counts[canon.counts["release"] != rid], rows], ignore_index=True)
    merged["_rank"] = merged["release"].map(release_rank)
    merged = merged.sort_values("_rank", kind="stable").drop_duplicates(key, keep="last").drop(columns="_rank")
    canon.counts = merged[COUNT_COLUMNS].reset_index(drop=True)

    entry = {
        "id": rid,
        "file": path.name,
        "sha256": digest,
        "kind": release.kind,
        "first_period": str(frame["period"].min()),
        "last_period": str(frame["period"].max()),
        "stations": int(frame["station_id"].nunique()),
        "clipped_negatives": release.clipped_negatives,
    }
    canon.sources = [s for s in canon.sources if s.get("id") != rid] + [entry]
    return {
        "file": path.name,
        "release": rid,
        "rows": len(rows),
        "renames": renames,
        "new_stations": sorted(set(latest["id"]) - known_before - set(renames.values())),
    }


def release_order(release: saps.Release) -> tuple[str, int]:
    """Ingest oldest data first so newer revisions win."""
    last = release.frame["period"].max()
    if release.kind == "annual":  # "2024/25" -> the March that closes it
        last = f"20{last[-2:]}-03"
    return (last, 0 if release.kind == "annual" else 1)
