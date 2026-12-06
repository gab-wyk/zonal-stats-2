"""Everyday amenities in and around each precinct, from OpenStreetMap.

One Overpass API query fetches schools, health facilities, pharmacies, food
shops, public transport stops, parks and libraries for the
whole country. Each one is assigned to the precinct that contains it, and
counted again if it lies within ``NEAR_KM`` of the police station (a rough
"walkable centre").

OpenStreetMap coverage is uneven: dense in metros, thin in rural areas. The
site says so next to the numbers.

Data © OpenStreetMap contributors, ODbL 1.0.

Writes ``data/canonical/amenities.csv`` (station_id, category, in_area, near)
and ``data/canonical/amenity_points.parquet`` (station_id, category, name,
lat, lon). Needs ``areas.geojson`` and the optional ``[areas]`` dependencies.
"""

from __future__ import annotations

import json
import math
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

import pandas as pd

OVERPASS_URLS = [
    "https://overpass-api.de/api/interpreter",
    "https://overpass.private.coffee/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter",
]
NEAR_KM = 1.0
USER_AGENT = "safezone-data-pipeline (+https://github.com/gab-wyk/zonal-stats-2)"

# category key -> (label, list of (tag, values))
CATEGORIES: dict[str, tuple[str, list[tuple[str, tuple[str, ...]]]]] = {
    "schools": ("Schools", [("amenity", ("school",))]),
    "health": ("Clinics and hospitals", [("amenity", ("clinic", "hospital", "doctors"))]),
    "pharmacies": ("Pharmacies", [("amenity", ("pharmacy",))]),
    "food": ("Food shops", [("shop", ("supermarket", "convenience", "greengrocer", "butcher"))]),
    "transport": ("Bus and taxi stops", [("highway", ("bus_stop",)), ("amenity", ("bus_station", "taxi"))]),
    "parks": ("Parks", [("leisure", ("park",))]),
    "libraries": ("Libraries", [("amenity", ("library",))]),
}
LABELS = {k: v[0] for k, v in CATEGORIES.items()}


def query(only: str | None = None) -> str:
    """Overpass QL for every category, or for one (a whole-country query can time out)."""
    parts = []
    for key, (_label, rules) in CATEGORIES.items():
        if only is not None and key != only:
            continue
        for tag, values in rules:
            kind = "node" if tag == "highway" else "nwr"
            parts.append(f'  {kind}["{tag}"~"^({"|".join(values)})$"](area.za);')
    body = "\n".join(parts)
    return f'[out:json][timeout:600];\narea["ISO3166-1"="ZA"][admin_level=2]->.za;\n(\n{body}\n);\nout center tags;'


def categorise(tags: dict[str, str]) -> str | None:
    for key, (_label, rules) in CATEGORIES.items():
        for tag, values in rules:
            if tags.get(tag) in values:
                return key
    return None


def parse(elements: list[dict[str, Any]]) -> pd.DataFrame:
    rows = []
    for el in elements:
        tags = el.get("tags") or {}
        cat = categorise(tags)
        lat = el.get("lat", (el.get("center") or {}).get("lat"))
        lon = el.get("lon", (el.get("center") or {}).get("lon"))
        if cat is None or lat is None or lon is None:
            continue
        rows.append({"category": cat, "name": tags.get("name", ""), "lat": float(lat), "lon": float(lon)})
    return pd.DataFrame(rows, columns=["category", "name", "lat", "lon"])


def fetch_one(key: str) -> list[dict[str, Any]]:  # pragma: no cover - network
    import time

    import requests

    errors = []
    for attempt in range(2):
        for url in OVERPASS_URLS:
            try:
                r = requests.post(url, data={"data": query(key)}, timeout=700, headers={"User-Agent": USER_AGENT})
                r.raise_for_status()
                return r.json()["elements"]
            except Exception as exc:  # noqa: BLE001 - try the next mirror
                errors.append(f"{url} (try {attempt + 1}): {exc!r}")
        time.sleep(60)
    raise RuntimeError(f"Overpass query for {key} failed:\n" + "\n".join(errors))


def fetch() -> list[dict[str, Any]]:  # pragma: no cover - network
    elements: list[dict[str, Any]] = []
    for key in CATEGORIES:
        got = fetch_one(key)
        print(f"{key}: {len(got)} elements", flush=True)
        elements += got
    return elements


def km_between(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    p1, p2 = math.radians(lat1), math.radians(lat2)
    a = math.sin((p2 - p1) / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(math.radians(lon2 - lon1) / 2) ** 2
    return 6371.0 * 2 * math.asin(math.sqrt(a))


def assign(points: pd.DataFrame, fc: dict[str, Any], stations: pd.DataFrame) -> tuple[pd.DataFrame, pd.DataFrame]:
    """Points tagged with their precinct, and per-precinct counts."""
    from shapely import STRtree
    from shapely.geometry import Point, shape

    ids = [f["properties"]["id"] for f in fc["features"]]
    polys = [shape(f["geometry"]) for f in fc["features"]]
    tree = STRtree(polys)
    owner = []
    for r in points.itertuples(index=False):
        hit = tree.query(Point(r.lon, r.lat), predicate="within")
        owner.append(ids[hit[0]] if len(hit) else None)
    pts = points.assign(station_id=owner).dropna(subset=["station_id"])

    where = stations.dropna(subset=["lat", "lon"]).set_index("id")[["lat", "lon"]]
    pts = pts.join(where, on="station_id", rsuffix="_st")
    pts["near"] = [
        km_between(a, b, c, d) <= NEAR_KM for a, b, c, d in zip(pts.lat, pts.lon, pts.lat_st, pts.lon_st, strict=True)
    ]
    counts = (
        pts.groupby(["station_id", "category"])
        .agg(in_area=("name", "size"), near=("near", "sum"))
        .reset_index()
        .astype({"in_area": "int64", "near": "int64"})
    )
    keep = pts[["station_id", "category", "name", "lat", "lon"]].copy()
    keep["lat"], keep["lon"] = keep["lat"].round(5), keep["lon"].round(5)
    return keep.sort_values(["station_id", "category", "name"]).reset_index(drop=True), counts


def run(canonical_dir: Path) -> dict[str, Any]:  # pragma: no cover - network
    fc = json.loads((canonical_dir / "areas.geojson").read_text(encoding="utf-8"))
    stations = pd.read_csv(canonical_dir / "stations.csv")
    points = parse(fetch())
    pts, counts = assign(points, fc, stations)
    counts["fetched"] = datetime.now(UTC).date().isoformat()
    counts.to_csv(canonical_dir / "amenities.csv", index=False)
    pts.to_parquet(canonical_dir / "amenity_points.parquet", index=False)
    return {"points": len(points), "assigned": len(pts), "areas": counts["station_id"].nunique()}
