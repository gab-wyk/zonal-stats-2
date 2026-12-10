"""Sanity checks run after every ingest, before anything is published.

``zastats check`` exits non-zero on any error. CI, the deploy workflow and the
data-refresh workflow run it (with ``pipefail``), so an error stops a refresh
pull request from passing and stops a deploy. Warnings are listed in the
refresh pull request.

Errors (data that would put wrong figures on a page):

- negative, duplicate or unknown counts; counts for unregistered stations;
- SAPS aggregates that do not add up for more than 1% of station-years;
- a station point more than ``MAX_KM_OUTSIDE`` km outside its own outline
  (Nqweba was once placed in Graaff-Reinet, 118 km away);
- a council collection rate outside ``COLLECTION_RANGE`` that is still
  published, or a council listed twice in a municipal table;
- a curated non-residential area that is not a known station.

Warnings: stations without coordinates or crime, big jumps, annual against
quarterly mismatches, suspicious attempted-murder to murder ratios.
"""

from __future__ import annotations

import json
import math
from datetime import date
from pathlib import Path

import pandas as pd

from . import config
from .ingest import Canonical

AGGREGATE_PARTS = {
    "contact-crime": [
        "murder",
        "attempted-murder",
        "sexual-offences",
        "assault-gbh",
        "common-assault",
        "common-robbery",
        "robbery-aggravating",
    ],
    "property-crime": [
        "burglary-non-residential",
        "burglary-residential",
        "theft-motor-vehicle",
        "theft-from-motor-vehicle",
        "stock-theft",
    ],
}
MAX_YOY_JUMP = 5.0  # a station total that grows 5x in a year deserves a look
MAX_KM_OUTSIDE = 2.0  # a station point this far outside its own outline is an error
WARN_KM_OUTSIDE = 0.5
MONTH_COVERAGE = 0.98  # a recent month reported by fewer stations than this share is an error
ANNUAL_QUARTERLY_TOLERANCE = 0.10  # annual vs summed quarterly figures for the same year
ATTEMPTED_MURDER_RATIO = 10.0  # attempted murders per murder, with at least 50 attempted murders


def km_outside(geom: object, lon: float, lat: float) -> float:
    """Distance in km from a point to a polygon (0 inside), on a local equirectangular scale."""
    from shapely.geometry import Point

    p = Point(lon, lat)
    if geom.covers(p):  # type: ignore[attr-defined]
        return 0.0
    from shapely.ops import nearest_points

    q = nearest_points(geom, p)[0]
    dx = (q.x - lon) * 111.32 * math.cos(math.radians(lat))
    dy = (q.y - lat) * 110.57
    return math.hypot(dx, dy)


def points_outside(stations: pd.DataFrame, geo: dict) -> list[tuple[str, float]]:
    """Stations whose point lies outside their own outline, with the distance in km, furthest first."""
    from shapely.geometry import shape

    where = stations.dropna(subset=["lat", "lon"]).set_index("id")[["lat", "lon"]]
    out = []
    for f in geo.get("features", []):
        sid = f["properties"].get("id")
        if sid not in where.index:
            continue
        km = km_outside(shape(f["geometry"]), float(where.at[sid, "lon"]), float(where.at[sid, "lat"]))
        if km > 0:
            out.append((sid, round(km, 2)))
    return sorted(out, key=lambda x: -x[1])


def points_in_wrong_district(stations: pd.DataFrame, geo: dict) -> list[tuple[str, str, str]]:
    """Stations whose point lies inside another precinct of a different SAPS district than SAPS lists.

    Catches points geocoded by name to a same-named place elsewhere (Sunrise View, Free State, was placed
    in Pretoria; Majola, OR Tambo, in Gqeberha). Returns (station, its district, the district it sits in).
    """
    from shapely.geometry import Point, shape
    from shapely.strtree import STRtree

    prov = dict(zip(stations["id"], stations["district"], strict=True))
    feats = [(f["properties"].get("id"), shape(f["geometry"])) for f in geo.get("features", [])]
    feats = [(sid, g) for sid, g in feats if sid in prov]
    if not feats:
        return []
    tree = STRtree([g for _, g in feats])
    out = []
    for r in stations.dropna(subset=["lat", "lon"]).itertuples(index=False):
        p = Point(float(r.lon), float(r.lat))
        hits = [feats[j] for j in tree.query(p, predicate="within")]
        if hits and all(prov[sid] != r.district for sid, _ in hits):
            out.append((r.id, r.district, prov[hits[0][0]]))
    return out


def council_checks(src: Path) -> list[dict[str, str]]:
    """Municipal tables: no council twice, no collection rate outside the credible range."""
    from .munifinance import COLLECTION_RANGE

    out: list[dict[str, str]] = []
    keys = {
        "muni_finance.csv": ["code"],
        "census_muni.csv": ["code"],
        "municipal_audit.csv": ["code", "year"],
        "water_quality.csv": ["code"],
    }
    for name, key in keys.items():
        path = src / name
        if not path.exists():
            continue
        df = pd.read_csv(path)
        if not set(key) <= set(df.columns):
            continue
        dup = df[df.duplicated(key, keep=False)]
        if len(dup):
            out.append(
                {"level": "error", "message": f"{name}: councils listed twice: {sorted(set(dup['code'].astype(str)))}"}
            )
    fin = src / "muni_finance.csv"
    if fin.exists():
        df = pd.read_csv(fin)
        lo, hi = COLLECTION_RANGE
        rate = pd.to_numeric(df.get("collection_rate"), errors="coerce")
        bad = df[rate.notna() & ((rate < lo) | (rate > hi))]
        if len(bad):
            out.append(
                {
                    "level": "error",
                    "message": f"muni_finance.csv: collection rates outside {lo:.0f}-{hi:.0f}% are published for "
                    f"{', '.join(f'{c} ({r:.1f}%)' for c, r in zip(bad['code'], bad['collection_rate'], strict=True))}",
                }
            )
        if "collection_rate_raw" in df:
            raw = pd.to_numeric(df["collection_rate_raw"], errors="coerce")
            hidden = df[raw.notna() & rate.isna() & df.get("collection_note", pd.Series("", index=df.index)).isna()]
            if len(hidden):
                out.append(
                    {
                        "level": "error",
                        "message": f"muni_finance.csv: blanked rates without a reason: {list(hidden['code'])}",
                    }
                )
            n = int((raw.notna() & rate.isna()).sum())
            if n:
                out.append(
                    {
                        "level": "warning",
                        "message": f"muni_finance.csv: {n} councils' collection rates are not credible (not shown)",
                    }
                )
    return out


def run(canon: Canonical, src: Path | None = None) -> list[dict[str, str]]:
    out: list[dict[str, str]] = []
    c = canon.counts

    def err(msg: str) -> None:
        out.append({"level": "error", "message": msg})

    def warn(msg: str) -> None:
        out.append({"level": "warning", "message": msg})

    if c.empty:
        err("no counts")
        return out
    if (c["count"] < 0).any():
        err("negative counts present")
    dup = c.duplicated(["station_id", "category", "period"]).sum()
    if dup:
        err(f"{dup} duplicate station/category/period rows")
    unknown = set(c["category"]) - set(config.CATEGORY_KEYS)
    if unknown:
        err(f"unknown categories: {sorted(unknown)}")
    orphans = set(c["station_id"]) - set(canon.stations["id"])
    if orphans:
        err(f"{len(orphans)} stations have counts but no register entry, e.g. {sorted(orphans)[:5]}")

    # SAPS aggregates must equal the sum of their parts (annual rows).
    fy = c[(c["period_type"] == "fy") & (c["release"] != "v1-seed")]
    wide = fy.pivot_table(index=["station_id", "period"], columns="category", values="count", aggfunc="sum")
    for agg, parts in AGGREGATE_PARTS.items():
        if agg not in wide or any(p not in wide for p in parts):
            continue
        diff = (wide[agg] - wide[parts].sum(axis=1)).abs()
        bad = diff[diff > 0]
        if len(bad) > 0.01 * len(diff):
            err(f"{agg}: {len(bad)} of {len(diff)} station-years do not add up")
        elif len(bad):
            warn(f"{agg}: {len(bad)} station-years differ from the sum of their parts")

    missing = canon.stations[canon.stations["lat"].isna()]
    if len(missing):
        warn(f"{len(missing)} stations have no coordinates: {', '.join(sorted(missing['name'])[:10])}")

    totals = fy[fy["category"] == config.TOTAL].pivot_table(index="station_id", columns="period", values="count")
    if totals.shape[1] >= 2:
        last, prev = totals.columns[-1], totals.columns[-2]
        ratio = totals[last] / totals[prev].replace(0, pd.NA)
        jumps = ratio[ratio > MAX_YOY_JUMP].index.tolist()
        if jumps:
            warn(f"total grew more than {MAX_YOY_JUMP:.0f}x from {prev} to {last} at: {', '.join(jumps[:10])}")
        any_total = c[c["category"] == config.TOTAL].groupby("station_id")["count"].sum()
        empty = sorted(any_total[any_total <= 0].index)
        if empty:
            warn(f"{len(empty)} stations have no recorded crime in any period (no data): {', '.join(empty[:10])}")

    # Annual figures against the sum of the quarterly releases for the same year.
    months = c[(c["period_type"] == "month") & (c["category"] == "murder")].copy()
    if len(months):
        from .saps import fiscal_year_of

        months["fy"] = [fiscal_year_of(date(int(p[:4]), int(p[5:7]), 1)) for p in months["period"]]
        full = months.groupby(["station_id", "fy"])["period"].nunique()
        qsum = months.groupby(["station_id", "fy"])["count"].sum()[full == 12]
        ann = fy[fy["category"] == "murder"].set_index(["station_id", "period"])["count"]
        ann.index = ann.index.set_names(["station_id", "fy"])
        both = pd.concat([ann.rename("a"), qsum.rename("q")], axis=1, join="inner")
        both = both[both["a"] >= 20]
        off = both[(both["q"] - both["a"]).abs() > ANNUAL_QUARTERLY_TOLERANCE * both["a"]]
        if len(off):
            warn(
                f"murder: {len(off)} station-years where the annual figure and the sum of quarterly releases differ by "
                f"more than {ANNUAL_QUARTERLY_TOLERANCE:.0%} (trends put the newest quarterly year on the annual basis)"
            )

    # Month coverage: a month that far fewer stations report than the month before would make every other
    # area's year-to-date and 12-month change compare unequal windows (a partial file creates fake falls).
    if len(months):
        per_month = months.groupby("period")["station_id"].nunique().sort_index()
        top = int(per_month.max())
        thin = per_month[(per_month < MONTH_COVERAGE * top) & (per_month.index.isin(per_month.index[-18:]))]
        if len(thin):
            err(
                f"months reported by fewer than {MONTH_COVERAGE:.0%} of stations ({top}): "
                + ", ".join(f"{p} ({n})" for p, n in thin.items())
                + "; windows over these months would compare unequal coverage"
            )

    # Attempted murder far above murder usually means a recording or classification problem.
    if {"murder", "attempted-murder"} <= set(fy["category"]):
        last_year = sorted(fy["period"].unique())[-1]
        latest = fy[fy["period"] == last_year].pivot_table(index="station_id", columns="category", values="count")
        ratio = latest["attempted-murder"] / latest["murder"].clip(lower=1)
        odd = ratio[(ratio > ATTEMPTED_MURDER_RATIO) & (latest["attempted-murder"] >= 50)].sort_values(ascending=False)
        if len(odd):
            warn(
                f"attempted murder is more than {ATTEMPTED_MURDER_RATIO:.0f}x murder in {last_year} at: "
                + ", ".join(f"{s} ({r:.0f}x)" for s, r in odd.head(10).items())
            )

    if src is not None:
        out.extend(area_checks(canon, src))
        out.extend(council_checks(src))
    return out


def area_checks(canon: Canonical, src: Path) -> list[dict[str, str]]:
    from .flags import curated_nonresidential

    out: list[dict[str, str]] = []
    geo_path = src / "areas.geojson"
    if geo_path.exists():
        geo = json.loads(geo_path.read_text(encoding="utf-8"))
        outside = points_outside(canon.stations, geo)
        far = [(s, km) for s, km in outside if km > MAX_KM_OUTSIDE]
        near = [(s, km) for s, km in outside if WARN_KM_OUTSIDE < km <= MAX_KM_OUTSIDE]
        if far:
            out.append(
                {
                    "level": "error",
                    "message": f"station points more than {MAX_KM_OUTSIDE:.0f} km outside their own area: "
                    + ", ".join(f"{s} ({km:.1f} km)" for s, km in far),
                }
            )
        if near:
            out.append(
                {
                    "level": "warning",
                    "message": "station points just outside their own area: "
                    + ", ".join(f"{s} ({km:.1f} km)" for s, km in near),
                }
            )
        wrong = points_in_wrong_district(canon.stations, geo)
        if wrong:
            out.append(
                {
                    "level": "error",
                    "message": "station points in a different district from the one SAPS lists: "
                    + ", ".join(f"{s} ({p} station, placed in {q})" for s, p, q in wrong),
                }
            )
    unknown = sorted(set(curated_nonresidential()) - set(canon.stations["id"]))
    if unknown:
        out.append({"level": "error", "message": f"curated non-residential areas that are not stations: {unknown}"})
    return out
