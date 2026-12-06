"""People living in each precinct, from the WorldPop population grid.

Census 2022 counts are not published for police precincts (Stats SA released
them by municipality and district). WorldPop spreads census totals over a
100 m grid using building footprints and other covariates, so summing the
grid inside each precinct gives a consistent estimate for every area.

Source: WorldPop (www.worldpop.org), CC BY 4.0. The first URL in ``GRIDS``
that answers is used; the file is cached in data/raw/.

Writes ``data/canonical/area_population.csv`` (station_id, population, year,
source). Needs ``areas.geojson`` (``python -m safezone areas``) and the
optional dependencies: ``pip install -e ".[areas]"``.
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import pandas as pd

GRIDS: list[tuple[int, str]] = [
    (
        2025,
        "https://data.worldpop.org/GIS/Population/Global_2015_2030/R2025A/2025/ZAF/v1/100m/constrained/"
        "zaf_pop_2025_CN_100m_R2025A_v1.tif",
    ),
    (
        2020,
        "https://data.worldpop.org/GIS/Population/Global_2000_2020_Constrained/2020/BSGM/ZAF/"
        "zaf_ppp_2020_UNadj_constrained.tif",
    ),
]
CITATION = "WorldPop (www.worldpop.org), constrained 100 m population grid for South Africa. CC BY 4.0."
USER_AGENT = "safezone-data-pipeline (+https://github.com/gab-wyk/zonal-stats-2)"


def download(raw_dir: Path) -> tuple[int, Path]:  # pragma: no cover - network
    import requests

    raw_dir.mkdir(parents=True, exist_ok=True)
    errors = []
    for year, url in GRIDS:
        dest = raw_dir / url.rsplit("/", 1)[1]
        if dest.exists() and dest.stat().st_size > 1_000_000:
            return year, dest
        try:
            with requests.get(url, stream=True, timeout=120, headers={"User-Agent": USER_AGENT}) as r:
                r.raise_for_status()
                tmp = dest.with_suffix(".part")
                with tmp.open("wb") as fh:
                    for chunk in r.iter_content(1 << 20):
                        fh.write(chunk)
                tmp.rename(dest)
            return year, dest
        except Exception as exc:  # noqa: BLE001 - try the next grid
            errors.append(f"{url}: {exc!r}")
    raise RuntimeError("No WorldPop grid could be downloaded:\n" + "\n".join(errors))


def zonal_sums(raster: Path, fc: dict[str, Any]) -> dict[str, float]:
    import numpy as np
    import rasterio
    from rasterio.mask import mask
    from shapely.geometry import mapping, shape

    out: dict[str, float] = {}
    with rasterio.open(raster) as src:
        for f in fc["features"]:
            geom = shape(f["geometry"])
            try:
                arr, _ = mask(src, [mapping(geom)], crop=True, filled=True, nodata=0)
            except ValueError:  # polygon outside the grid
                continue
            vals = arr[0].astype("float64")
            vals[~np.isfinite(vals) | (vals < 0)] = 0
            if src.nodata is not None:
                vals[arr[0] == src.nodata] = 0
            out[f["properties"]["id"]] = float(vals.sum())
    return out


def run(canonical_dir: Path, raw_dir: Path) -> Path:  # pragma: no cover - network
    fc = json.loads((canonical_dir / "areas.geojson").read_text(encoding="utf-8"))
    year, raster = download(raw_dir)
    sums = zonal_sums(raster, fc)
    table = pd.DataFrame(
        [{"station_id": k, "population": round(v), "year": year, "source": CITATION} for k, v in sorted(sums.items())]
    )
    out = canonical_dir / "area_population.csv"
    table.to_csv(out, index=False)
    return out
