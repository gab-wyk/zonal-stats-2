"""Named places (towns, suburbs, villages) inside each area, from OpenStreetMap.

The site is organised around places, not police stations: an area page says
which towns and suburbs it takes in, and search finds an area by any of them
("Fresnaye" opens Sea Point). Place nodes (``place=city|town|suburb|...``) are
read from the same Geofabrik extract the amenities step uses and assigned to
the area polygon that contains them.

Data © OpenStreetMap contributors, ODbL 1.0. Extract: Geofabrik GmbH.

Writes ``data/canonical/places.csv`` (station_id, name, kind, population, lat,
lon), biggest places first within each area. Needs ``areas.geojson`` and the
optional ``[areas]`` dependencies.
"""

from __future__ import annotations

import json
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

import pandas as pd

# Most significant first: the order places are listed in on an area page.
KINDS = ("city", "town", "suburb", "village", "quarter", "neighbourhood", "hamlet")
RANK = {k: i for i, k in enumerate(KINDS)}
COLUMNS = ["station_id", "name", "kind", "population", "lat", "lon"]


def _population(value: str | None) -> int | None:
    if not value:
        return None
    digits = "".join(ch for ch in value.split(";")[0] if ch.isdigit())
    return int(digits) if digits else None


def parse(elements: list[dict[str, Any]]) -> pd.DataFrame:
    rows = []
    for el in elements:
        tags = el.get("tags") or {}
        kind = tags.get("place")
        name = (tags.get("name") or "").strip()
        if kind not in RANK or not name or el.get("lat") is None or el.get("lon") is None:
            continue
        rows.append(
            {
                "name": name,
                "kind": kind,
                "population": _population(tags.get("population")),
                "lat": float(el["lat"]),
                "lon": float(el["lon"]),
            }
        )
    return pd.DataFrame(rows, columns=["name", "kind", "population", "lat", "lon"])


def read_pbf(path: Path) -> list[dict[str, Any]]:  # pragma: no cover - needs the extract
    """Place nodes only (place areas are almost always also mapped as a node)."""
    import osmium

    out: list[dict[str, Any]] = []

    class Handler(osmium.SimpleHandler):
        def node(self, n):
            kind = n.tags.get("place")
            if kind in RANK and n.location.valid():
                out.append({"lat": n.location.lat, "lon": n.location.lon, "tags": dict(n.tags)})

    Handler().apply_file(str(path))
    return out


def assign(points: pd.DataFrame, fc: dict[str, Any]) -> pd.DataFrame:
    """Each place tagged with the area containing it, one row per name per area, biggest first."""
    from shapely import STRtree
    from shapely.geometry import Point, shape

    ids = [f["properties"]["id"] for f in fc["features"]]
    polys = [shape(f["geometry"]) for f in fc["features"]]
    tree = STRtree(polys)
    owner = []
    for r in points.itertuples(index=False):
        hit = tree.query(Point(r.lon, r.lat), predicate="within")
        owner.append(ids[hit[0]] if len(hit) else None)
    pts = points.assign(station_id=owner).dropna(subset=["station_id"]).copy()
    pts["rank"] = pts["kind"].map(RANK)
    pts["pop_sort"] = pts["population"].fillna(-1)
    pts["key"] = pts["name"].str.casefold()
    pts = (
        pts.sort_values(["station_id", "rank", "pop_sort", "name"], ascending=[True, True, False, True])
        .drop_duplicates(["station_id", "key"])
        .astype({"population": "Int64"})
    )
    pts["lat"], pts["lon"] = pts["lat"].round(5), pts["lon"].round(5)
    return pts[COLUMNS].reset_index(drop=True)


def run(canonical_dir: Path, raw_dir: Path) -> dict[str, Any]:  # pragma: no cover - network
    from .amenities import GEOFABRIK_URL, download

    fc = json.loads((canonical_dir / "areas.geojson").read_text(encoding="utf-8"))
    pbf = raw_dir / GEOFABRIK_URL.rsplit("/", 1)[1]
    if not pbf.exists():
        pbf = download(raw_dir)
    points = parse(read_pbf(pbf))
    out = assign(points, fc)
    out["fetched"] = datetime.now(UTC).date().isoformat()
    out.to_csv(canonical_dir / "places.csv", index=False)
    return {"places": len(points), "assigned": len(out), "areas": out["station_id"].nunique()}
