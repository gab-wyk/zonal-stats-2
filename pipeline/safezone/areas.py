"""Police precinct shapes: the area every profile page describes.

Two ways to get them:

* **official**: SAPS police station boundaries, read from the CSIR's public
  ArcGIS service (``CSIR_LAYER``). Each polygon is matched to a station by
  name, or failing that by which polygon holds the station's coordinates.
* **approximate**: one cell per station containing every point that is closer
  to it than to any other station (a Voronoi diagram), clipped to South
  Africa's outline. Used when the official layer is unreachable or matches
  too few stations, and labelled "approximate" on the site.

Writes ``data/canonical/areas.geojson`` (simplified polygons, property ``id``)
and ``data/canonical/areas.csv`` (station_id, method, area_km2, neighbours).

Requires the optional dependencies: ``pip install -e ".[areas]"``.
Run with ``python -m safezone areas`` (add ``--approximate`` to skip the download).
"""

from __future__ import annotations

import json
import math
import re
import unicodedata
from pathlib import Path
from typing import Any

import pandas as pd

CSIR_LAYER = "https://pta-gis-2-web1.csir.co.za/server/rest/services/RAMS/RAMS_GDSS/MapServer/18"
CSIR_NAME_FIELD = "compnt_nm"
OFFICIAL_SOURCE = "SAPS police station boundaries, via CSIR RAMS GDSS map service"
APPROX_SOURCE = "Approximate: nearest-station areas (Voronoi) clipped to South Africa's outline"
OUTLINE_URLS = [
    "https://github.com/wmgeolab/geoBoundaries/raw/main/releaseData/gbOpen/ZAF/ADM0/geoBoundaries-ZAF-ADM0_simplified.geojson",
    "https://media.githubusercontent.com/media/wmgeolab/geoBoundaries/main/releaseData/gbOpen/ZAF/ADM0/geoBoundaries-ZAF-ADM0_simplified.geojson",
]
OUTLINE_SOURCE = "geoBoundaries gbOpen ZAF ADM0 (CC BY 4.0)"
MIN_OFFICIAL_SHARE = 0.9  # below this share of stations matched, fall back to approximate areas
SIMPLIFY_DEG = 0.0008  # about 80 m
PRECISION = 4  # decimal places kept in coordinates (about 11 m)
USER_AGENT = "safezone-data-pipeline (+https://github.com/gab-wyk/zonal-stats-2)"


def norm_name(name: str) -> str:
    """Comparable form of a station name: 'Kwa-Mashu SAPS' -> 'kwamashu'."""
    s = unicodedata.normalize("NFKD", str(name)).encode("ascii", "ignore").decode().casefold()
    s = re.sub(r"\b(saps|police station|police)\b", " ", s)
    return re.sub(r"[^a-z0-9]", "", s)


def fetch_official(session: Any = None) -> dict[str, Any]:  # pragma: no cover - network
    import requests

    http = session or requests.Session()
    http.headers["User-Agent"] = USER_AGENT
    features: list[dict[str, Any]] = []
    offset = 0
    while True:
        r = http.get(
            f"{CSIR_LAYER}/query",
            params={
                "where": "1=1",
                "outFields": f"{CSIR_NAME_FIELD},prov",
                "outSR": 4326,
                "f": "geojson",
                "maxAllowableOffset": SIMPLIFY_DEG / 2,
                "geometryPrecision": 5,
                "resultOffset": offset,
                "resultRecordCount": 500,
                "orderByFields": "objectid",
            },
            timeout=180,
        )
        r.raise_for_status()
        page = r.json()
        if "error" in page:
            raise RuntimeError(f"CSIR map service error: {json.dumps(page['error'])[:500]}")
        got = page.get("features", [])
        if not got and not features:
            info = http.get(CSIR_LAYER, params={"f": "json"}, timeout=60)
            raise RuntimeError(
                f"CSIR map service returned no features. Query answer: {r.text[:400]!r}. "
                f"Layer info: {info.status_code} {info.text[:600]!r}"
            )
        features += got
        if not got or not page.get("exceededTransferLimit", page.get("properties", {}).get("exceededTransferLimit")):
            break
        offset += len(got)
    return {"type": "FeatureCollection", "features": features}


def match_official(fc: dict[str, Any], stations: pd.DataFrame, aliases: pd.DataFrame) -> dict[str, Any]:
    """station_id -> shapely geometry, matching polygons by name then by location."""
    from shapely import STRtree
    from shapely.geometry import Point, shape
    from shapely.ops import unary_union

    by_name: dict[str, str] = {}
    for r in stations.itertuples(index=False):
        by_name.setdefault(norm_name(r.name), r.id)
    for r in aliases.itertuples(index=False):
        by_name.setdefault(norm_name(r.alias), r.station_id)

    shapes: dict[str, list[Any]] = {}
    unnamed: list[Any] = []
    for f in fc["features"]:
        if not f.get("geometry"):
            continue
        geom = shape(f["geometry"]).buffer(0)
        sid = by_name.get(norm_name((f.get("properties") or {}).get(CSIR_NAME_FIELD, "")))
        if sid:
            shapes.setdefault(sid, []).append(geom)
        else:
            unnamed.append(geom)

    # Unmatched names: give the polygon to the one station whose point it holds.
    if unnamed:
        tree = STRtree(unnamed)
        for r in stations.dropna(subset=["lat", "lon"]).itertuples(index=False):
            if r.id in shapes:
                continue
            hits = [unnamed[i] for i in tree.query(Point(r.lon, r.lat), predicate="within")]
            if len(hits) == 1:
                shapes[r.id] = hits
    return {sid: unary_union(gs) for sid, gs in shapes.items()}


def fetch_outline(dest: Path) -> None:  # pragma: no cover - network
    """Replace the coarse Natural Earth outline with geoBoundaries' detailed one."""
    import requests
    from shapely.geometry import mapping, shape
    from shapely.ops import unary_union

    errors = []
    for url in OUTLINE_URLS:
        try:
            r = requests.get(url, timeout=120, headers={"User-Agent": USER_AGENT})
            r.raise_for_status()
            fc = r.json()
            geom = unary_union([shape(f["geometry"]) for f in fc["features"]]).simplify(0.002)
            feature = {"type": "Feature", "properties": {"name": "South Africa", "source": OUTLINE_SOURCE}}
            feature["geometry"] = mapping(geom)
            dest.write_text(json.dumps(feature, separators=(",", ":")), encoding="utf-8")
            return
        except Exception as exc:  # noqa: BLE001 - keep the bundled outline
            errors.append(f"{url}: {exc!r}")
    raise RuntimeError("; ".join(errors))


def approximate(stations: pd.DataFrame, outline_path: Path) -> dict[str, Any]:
    """Voronoi cells around each station with coordinates, clipped to the country outline."""
    from shapely import STRtree, voronoi_polygons
    from shapely.geometry import MultiPoint, Point, shape
    from shapely.ops import unary_union

    pts = stations.dropna(subset=["lat", "lon"]).drop_duplicates(subset=["lat", "lon"])
    outline = shape(json.loads(outline_path.read_text(encoding="utf-8"))["geometry"])
    # The 1:110m outline is coarse: pad it so coastal stations stay inside their own cell.
    land = unary_union(
        [outline.buffer(0.08), *(Point(x, y).buffer(0.03) for x, y in zip(pts.lon, pts.lat, strict=True))]
    )
    cells = voronoi_polygons(MultiPoint(list(zip(pts.lon, pts.lat, strict=True))), extend_to=land.envelope)
    points = [Point(x, y) for x, y in zip(pts.lon, pts.lat, strict=True)]
    tree = STRtree(points)
    ids = pts["id"].tolist()
    out: dict[str, Any] = {}
    for cell in cells.geoms:
        for i in tree.query(cell, predicate="contains"):
            out[ids[i]] = cell.intersection(land)
    return out


def area_km2(geom: Any) -> float:
    """Area on the ground, using an equal-area scale at the polygon's latitude."""
    lat = geom.centroid.y
    return geom.area * (111.32**2) * math.cos(math.radians(lat))


def neighbours(geoms: dict[str, Any]) -> dict[str, list[str]]:
    from shapely import STRtree

    ids = list(geoms)
    polys = [geoms[i] for i in ids]
    tree = STRtree(polys)
    out: dict[str, list[str]] = {}
    for i, sid in enumerate(ids):
        near = tree.query(polys[i].buffer(0.0005), predicate="intersects")
        out[sid] = sorted(ids[j] for j in near if j != i)
    return out


def to_outputs(geoms: dict[str, Any], method: str) -> tuple[dict[str, Any], pd.DataFrame]:
    from shapely import set_precision
    from shapely.geometry import mapping

    feats = []
    for sid in sorted(geoms):
        g = set_precision(geoms[sid].simplify(SIMPLIFY_DEG, preserve_topology=True), 10**-PRECISION)
        if g.is_empty:
            continue
        feats.append({"type": "Feature", "properties": {"id": sid}, "geometry": mapping(g)})
    near = neighbours(geoms)
    table = pd.DataFrame(
        [
            {
                "station_id": sid,
                "method": method,
                "area_km2": round(area_km2(geoms[sid]), 2),
                "neighbours": "|".join(near.get(sid, [])),
            }
            for sid in sorted(geoms)
        ]
    )
    fc = {
        "type": "FeatureCollection",
        "method": method,
        "source": OFFICIAL_SOURCE if method == "official" else APPROX_SOURCE,
        "features": feats,
    }
    return fc, table


def run(canonical_dir: Path, offline: bool = False) -> dict[str, Any]:
    stations = pd.read_csv(canonical_dir / "stations.csv")
    aliases = pd.read_csv(canonical_dir / "aliases.csv")
    geoms: dict[str, Any] = {}
    method = "approximate"
    report: dict[str, Any] = {}
    if not offline:  # pragma: no cover - network
        try:
            fc = fetch_official()
            geoms = match_official(fc, stations, aliases)
            report = {"official_polygons": len(fc["features"]), "matched": len(geoms)}
        except Exception as exc:  # noqa: BLE001 - any failure means: use the fallback
            report = {"official_error": repr(exc)}
        if len(geoms) >= OUTLINE_URLS = [
    "https://github.com/wmgeolab/geoBoundaries/raw/main/releaseData/gbOpen/ZAF/ADM0/geoBoundaries-ZAF-ADM0_simplified.geojson",
    "https://media.githubusercontent.com/media/wmgeolab/geoBoundaries/main/releaseData/gbOpen/ZAF/ADM0/geoBoundaries-ZAF-ADM0_simplified.geojson",
]
OUTLINE_SOURCE = "geoBoundaries gbOpen ZAF ADM0 (CC BY 4.0)"
MIN_OFFICIAL_SHARE * stations["lat"].notna().sum():
            method = "official"
    if method == "approximate":
        if not offline:  # pragma: no cover - network
            try:
                fetch_outline(canonical_dir / "za_outline.geojson")
                report["outline"] = OUTLINE_SOURCE
            except Exception as exc:  # noqa: BLE001
                report["outline_error"] = repr(exc)
        geoms = approximate(stations, canonical_dir / "za_outline.geojson")
    fc, table = to_outputs(geoms, method)
    (canonical_dir / "areas.geojson").write_text(json.dumps(fc, separators=(",", ":")), encoding="utf-8")
    table.to_csv(canonical_dir / "areas.csv", index=False)
    return {**report, "method": method, "areas": len(table)}
