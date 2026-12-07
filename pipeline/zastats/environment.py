"""Air, climate and flood risk for each area, from free satellite and model grids.

air      Fine-particle pollution (PM2.5, µg/m³): annual mean over the area from
         the Washington University ACAG SatPM2.5 V6.GL.03 grids (0.01°, CC BY 4.0),
         which blend satellite aerosol readings with ground monitors. The WHO
         guideline is 5 µg/m³ a year. Latest year and ten years earlier.
climate  Hottest-month average daily high, coldest-month average nightly low
         and yearly rainfall, 1981-2010 normals, from CHELSA V2.1 (30 arc-second,
         about 1 km; CC BY 4.0), read straight from its cloud-optimised files.
flood    Share of the area's land that the JRC Global River Flood Hazard Map
         (CEMS-GloFAS v2.1, 3 arc-second, about 90 m) puts under water in a
         1-in-100-year river flood. River floods only: flash floods from storm
         water and coastal surges are not modelled.

Each writes one table in ``data/canonical`` (``air.csv``, ``climate.csv``,
``flood.csv``). Needs ``pip install -e ".[population]"`` (rasterio).
"""

from __future__ import annotations

import json
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd

from . import zonal

PM_BASE = "https://satpmdata.s3.amazonaws.com/V6GL03/CNNPM25/Annual/AF/"
PM_FILE = "V6GL03.CNNPM25.AF.{year}01-{year}12.nc"
WHO_PM25 = 5.0

CHELSA = "https://os.zhdk.cloud.switch.ch/chelsav2/GLOBAL/climatologies/1981-2010/bio/CHELSA_{var}_1981-2010_V.2.1.tif"
# bio5: max temperature of the warmest month; bio6: min temperature of the coldest month; bio12: annual rainfall.
CLIMATE_VARS = {"bio5": "summer_high", "bio6": "winter_low", "bio12": "rain_mm"}

JRC = "https://jeodpp.jrc.ec.europa.eu/ftp/jrc-opendata/CEMS-GLOFAS/flood_hazard/"


def _get(src: str, dest: Path) -> Path:  # pragma: no cover - network
    import requests

    if dest.exists():
        return dest
    dest.parent.mkdir(parents=True, exist_ok=True)
    part = dest.with_name(dest.name + ".part")
    with requests.get(src, stream=True, timeout=600) as r:
        r.raise_for_status()
        with open(part, "wb") as fh:
            for chunk in r.iter_content(1 << 20):
                fh.write(chunk)
    part.rename(dest)
    return dest


def _inputs(canonical_dir: Path) -> tuple[dict[str, Any], pd.DataFrame]:
    fc = json.loads((canonical_dir / "areas.geojson").read_text())
    return fc, pd.read_csv(canonical_dir / "stations.csv")


def _pm_year(raw_dir: Path, year: int) -> Path | None:  # pragma: no cover - network
    try:
        return _get(PM_BASE + PM_FILE.format(year=year), raw_dir / PM_FILE.format(year=year))
    except Exception:  # noqa: BLE001 - year not published yet
        return None


def run_air(canonical_dir: Path, raw_dir: Path) -> dict[str, Any]:  # pragma: no cover - network
    fc, stations = _inputs(canonical_dir)
    year = datetime.now(UTC).year - 1
    path = None
    while path is None and year > 2015:
        path = _pm_year(raw_dir, year)
        if path is None:
            year -= 1
    if path is None:
        raise RuntimeError("no SatPM2.5 year found")
    base_year = year - 10
    now = zonal.means(path, fc, stations, valid_min=0, valid_max=1000)
    base_path = _pm_year(raw_dir, base_year)
    then = zonal.means(base_path, fc, stations, valid_min=0, valid_max=1000) if base_path else None
    out = pd.DataFrame({"station_id": now.index, "pm25": now.round(1).to_numpy()})
    out["year"] = year
    out["pm25_base"] = then.reindex(now.index).round(1).to_numpy() if then is not None else np.nan
    out["base_year"] = base_year
    out["fetched"] = datetime.now(UTC).date().isoformat()
    out.to_csv(canonical_dir / "air.csv", index=False)
    return {"year": year, "areas": int(out["pm25"].notna().sum()), "median": float(out["pm25"].median())}


def check_climate(df: pd.DataFrame) -> None:
    """Fail loudly if units came out wrong (e.g. Kelvin, or tenths)."""
    hi, lo, rain = df["summer_high"].median(), df["winter_low"].median(), df["rain_mm"].median()
    if not (15 <= hi <= 45 and -15 <= lo <= 20 and 50 <= rain <= 2500):
        raise ValueError(f"climate units look wrong: high {hi}, low {lo}, rain {rain}")


def run_climate(canonical_dir: Path, raw_dir: Path) -> dict[str, Any]:  # pragma: no cover - network
    fc, stations = _inputs(canonical_dir)
    out = pd.DataFrame({"station_id": [f["properties"]["id"] for f in fc["features"]]}).set_index("station_id")
    for var, col in CLIMATE_VARS.items():
        out[col] = zonal.means("/vsicurl/" + CHELSA.format(var=var), fc, stations, valid_min=-1e6)
    out = out.round({"summer_high": 1, "winter_low": 1, "rain_mm": 0})
    check_climate(out)
    out["period"] = "1981-2010"
    out["fetched"] = datetime.now(UTC).date().isoformat()
    out.reset_index().to_csv(canonical_dir / "climate.csv", index=False)
    return {"areas": int(out["summer_high"].notna().sum()), "median_high": float(out["summer_high"].median())}


def flood_tiles(extents: dict[str, Any], bbox: tuple[float, float, float, float] = zonal.BBOX) -> list[str]:
    """Names (like ``S30_E20``) of the JRC flood tiles that overlap the box, from ``tile_extents.geojson``."""
    from shapely.geometry import box, shape

    want = box(*bbox)
    return [
        str(f["properties"]["name"])
        for f in extents["features"]
        if f.get("geometry") and shape(f["geometry"]).intersects(want)
    ]


def tile_files(listing: str, names: list[str], folder: str = "RP100") -> list[str]:
    """Depth files (not the ``_reclass`` ones) for the named tiles, from the folder's HTML listing."""
    import re

    files = set(re.findall(r'href="([^"]+?_depth\.tif)"', listing))
    files = {f.rsplit("/", 1)[-1] for f in files}
    return sorted(f for f in files if any(f"_{n}_" in f for n in names) and folder in f)


def flood_shares(paths: list[Path], fc: dict[str, Any], block_rows: int = 2048) -> pd.DataFrame:
    """Flooded cells and all cells per area across the tiles, read in strips to save memory."""
    import rasterio
    from rasterio.windows import Window

    ids, shapes = zonal.area_shapes(fc)
    n = len(ids)
    wet = np.zeros(n)
    allc = np.zeros(n)
    for path in paths:
        with rasterio.open(path) as src:
            win = zonal.window_of(src)
            if win.width <= 0 or win.height <= 0:
                continue
            for top in range(int(win.row_off), int(win.row_off + win.height), block_rows):
                h = min(block_rows, int(win.row_off + win.height) - top)
                w = Window(int(win.col_off), top, int(win.width), h)
                depth = src.read(1, window=w)
                labels = zonal.burn(shapes, src.window_transform(w), depth.shape)
                inside = labels > 0
                if not inside.any():
                    continue
                nodata = src.nodata
                flooded = np.isfinite(depth) & (depth > 0)
                if nodata is not None:
                    flooded &= depth != nodata
                # Cell size in km2 shrinks towards the poles: weight each row by its latitude.
                tr = src.window_transform(w)
                lats = tr.f + (np.arange(h) + 0.5) * tr.e
                km2 = abs(tr.a * tr.e) * 111.32**2 * np.cos(np.radians(lats))
                cell = np.broadcast_to(km2[:, None], depth.shape)
                lab = labels[inside].astype(np.int64)
                allc += np.bincount(lab, weights=cell[inside], minlength=n + 1)[1:]
                wet += np.bincount(lab, weights=(cell * flooded)[inside], minlength=n + 1)[1:]
    # Tiles only cover land near rivers; land outside every tile is dry, so the share
    # is taken of the area's own size, not of the tile cells.
    return pd.DataFrame({"station_id": ids, "flood_km2": wet, "tile_km2": allc})


def run_flood(canonical_dir: Path, raw_dir: Path) -> dict[str, Any]:  # pragma: no cover - network
    import requests

    fc, _ = _inputs(canonical_dir)
    extents = requests.get(JRC + "tile_extents.geojson", timeout=120).json()
    names = flood_tiles(extents)
    listing = requests.get(JRC + "RP100/", timeout=120).text
    files = tile_files(listing, names)
    print(f"{len(names)} tiles over South Africa: {names}; files: {files}")
    paths = []
    for fname in files:
        try:
            paths.append(_get(JRC + "RP100/" + fname, raw_dir / "jrc_flood" / fname))
        except Exception as exc:  # noqa: BLE001
            print(f"skip {fname}: {exc}")
    if not paths:
        raise RuntimeError("no JRC flood tiles downloaded")
    t = flood_shares(paths, fc)
    areas = pd.read_csv(canonical_dir / "areas.csv").set_index("station_id")["area_km2"]
    t["flood_km2"] = t["flood_km2"].round(2)
    size = t["station_id"].map(areas)
    t["flood_share"] = (t["flood_km2"] / size * 100).clip(upper=100).round(1)
    t["return_period"] = 100
    t["fetched"] = datetime.now(UTC).date().isoformat()
    t[["station_id", "flood_km2", "flood_share", "return_period", "fetched"]].to_csv(
        canonical_dir / "flood.csv", index=False
    )
    return {"tiles": len(paths), "areas_with_flood": int((t["flood_km2"] > 0).sum())}
