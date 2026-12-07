"""Internet speeds per area, from Ookla's open speed-test data.

Ookla publishes every quarter the average download, upload and latency of
Speedtest results in each ~600 m map tile (zoom 16), separately for fixed
broadband and mobile networks (CC BY-NC-SA 4.0: free to use with credit, not
for resale). Tiles with tests are placed in the area whose outline contains the
tile's centre; an area's speed is the average over its tiles, weighted by the
number of tests, and ``tests`` says how much it rests on.

Data: Speedtest by Ookla Global Fixed and Mobile Network Performance Maps,
https://github.com/teamookla/ookla-open-data

Writes ``data/canonical/internet.csv``.
"""

from __future__ import annotations

from datetime import UTC, datetime
from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd

from .zonal import BBOX

BUCKET = "https://ookla-open-data.s3.amazonaws.com"
KINDS = ("fixed", "mobile")
# Fewer tests than this in an area says too little to quote a speed.
MIN_TESTS = 30


def latest_quarter(today: datetime | None = None) -> tuple[int, int]:
    """The most recent quarter Ookla has published (they lag about one quarter)."""
    today = today or datetime.now(UTC)
    q = (today.month - 1) // 3  # the quarter before the current one
    year = today.year
    if q == 0:
        year, q = year - 1, 4
    return year, q


def url(kind: str, year: int, quarter: int) -> str:
    month = (quarter - 1) * 3 + 1
    return (
        f"{BUCKET}/parquet/performance/type={kind}/year={year}/quarter={quarter}/"
        f"{year}-{month:02d}-01_performance_{kind}_tiles.parquet"
    )


def read_tiles(path: Path) -> pd.DataFrame:
    """Tiles inside the South Africa box, with their centre as tile_x (lon) and tile_y (lat)."""
    import pyarrow.dataset as ds

    w, s, e, n = BBOX
    d = ds.dataset(str(path), format="parquet")
    f = (ds.field("tile_x") >= w) & (ds.field("tile_x") <= e) & (ds.field("tile_y") >= s) & (ds.field("tile_y") <= n)
    cols = ["tile_x", "tile_y", "avg_d_kbps", "avg_u_kbps", "avg_lat_ms", "tests", "devices"]
    return d.to_table(columns=cols, filter=f).to_pandas()


def assign(tiles: pd.DataFrame, fc: dict[str, Any]) -> pd.Series:
    """Area id for each tile centre (NaN outside every area)."""
    import shapely
    from shapely import STRtree

    from .zonal import area_shapes

    ids, polys = area_shapes(fc)
    tree = STRtree(polys)
    pts = shapely.points(tiles["tile_x"].to_numpy(), tiles["tile_y"].to_numpy())
    pt_idx, poly_idx = tree.query(pts, predicate="within")
    out = pd.Series(np.nan, index=tiles.index, dtype="object")
    out.iloc[pt_idx] = [ids[i] for i in poly_idx]
    return out


def summarise(tiles: pd.DataFrame, kind: str) -> pd.DataFrame:
    """Test-weighted average speeds per area, in Mbps and ms."""
    t = tiles.dropna(subset=["station_id"]).copy()
    for col in ("avg_d_kbps", "avg_u_kbps", "avg_lat_ms"):
        t[col] = t[col] * t["tests"]
    g = t.groupby("station_id")
    out = pd.DataFrame(
        {
            f"{kind}_down": g["avg_d_kbps"].sum() / g["tests"].sum() / 1000,
            f"{kind}_up": g["avg_u_kbps"].sum() / g["tests"].sum() / 1000,
            f"{kind}_latency": g["avg_lat_ms"].sum() / g["tests"].sum(),
            f"{kind}_tests": g["tests"].sum(),
            f"{kind}_tiles": g.size(),
        }
    )
    few = out[f"{kind}_tests"] < MIN_TESTS
    out.loc[few, [f"{kind}_down", f"{kind}_up", f"{kind}_latency"]] = np.nan
    return out.round(1)


def _get(src: str, dest: Path) -> Path:  # pragma: no cover - network
    import requests

    if dest.exists():
        return dest
    dest.parent.mkdir(parents=True, exist_ok=True)
    with requests.get(src, stream=True, timeout=600) as r:
        r.raise_for_status()
        with open(dest.with_suffix(".part"), "wb") as fh:
            for chunk in r.iter_content(1 << 20):
                fh.write(chunk)
    dest.with_suffix(".part").rename(dest)
    return dest


def run(canonical_dir: Path, raw_dir: Path) -> dict[str, Any]:  # pragma: no cover - network
    import json

    import requests

    fc = json.loads((canonical_dir / "areas.geojson").read_text())
    year, quarter = latest_quarter()
    # Step back until a published quarter is found.
    for _ in range(4):
        if requests.head(url("fixed", year, quarter), timeout=60).status_code == 200:
            break
        year, quarter = (year, quarter - 1) if quarter > 1 else (year - 1, 4)
    parts = []
    for kind in KINDS:
        path = _get(url(kind, year, quarter), raw_dir / f"ookla_{kind}_{year}q{quarter}.parquet")
        tiles = read_tiles(path)
        tiles["station_id"] = assign(tiles, fc)
        parts.append(summarise(tiles, kind))
    out = pd.concat(parts, axis=1).reset_index(names="station_id")
    out["period"] = f"{year}-Q{quarter}"
    out["fetched"] = datetime.now(UTC).date().isoformat()
    out.to_csv(canonical_dir / "internet.csv", index=False)
    return {"period": f"{year}-Q{quarter}", "areas": len(out), "with_fixed": int(out["fixed_down"].notna().sum())}
