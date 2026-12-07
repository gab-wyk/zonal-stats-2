"""Summaries of a raster over each area's official outline.

Shared by the air, climate and flood steps. Areas are burnt into a grid
aligned to the raster (``rasterio.features.rasterize``), then every cell's
value is summed per area with ``numpy.bincount``: one pass, no per-polygon
loop. An area smaller than a raster cell gets no cells, so it takes the value
of the cell under its main centre instead.
"""

from __future__ import annotations

from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd

# South Africa, Lesotho and eSwatini with a small margin (west, south, east, north).
BBOX = (16.3, -35.0, 33.0, -22.0)


def area_shapes(fc: dict[str, Any]) -> tuple[list[str], list[Any]]:
    from shapely.geometry import shape

    ids = [str(f["properties"]["id"]) for f in fc["features"]]
    return ids, [shape(f["geometry"]) for f in fc["features"]]


def burn(shapes: list[Any], transform: Any, out_shape: tuple[int, int]) -> np.ndarray:
    """Grid of 1-based area numbers (0 = outside every area)."""
    from rasterio.features import rasterize

    return rasterize(
        ((g, i + 1) for i, g in enumerate(shapes)),
        out_shape=out_shape,
        transform=transform,
        fill=0,
        dtype="uint16",
    )


def sums(labels: np.ndarray, values: np.ndarray, valid: np.ndarray, n: int) -> tuple[np.ndarray, np.ndarray]:
    """Sum of valid values and count of valid cells per area number 1..n."""
    lab = labels[valid].astype(np.int64)
    total = np.bincount(lab, weights=values[valid].astype(np.float64), minlength=n + 1)[1:]
    count = np.bincount(lab, minlength=n + 1)[1:]
    return total, count


def window_of(src: Any, bbox: tuple[float, float, float, float] = BBOX) -> Any:
    from rasterio.windows import from_bounds

    w = from_bounds(*bbox, transform=src.transform)
    return (
        w.round_offsets()
        .round_lengths()
        .intersection(from_bounds(*src.bounds, transform=src.transform).round_offsets().round_lengths())
    )


def means(
    path: Path | str,
    fc: dict[str, Any],
    stations: pd.DataFrame | None = None,
    scale: float = 1.0,
    valid_min: float | None = None,
    valid_max: float | None = None,
) -> pd.Series:
    """Mean of a single-band raster over each area, indexed by area id."""
    import rasterio

    ids, shapes = area_shapes(fc)
    with rasterio.open(path) as src:
        win = window_of(src)
        data = src.read(1, window=win).astype("float64")
        transform = src.window_transform(win)
        nodata = src.nodata
        tag_scale, tag_offset = (src.scales or (1.0,))[0], (src.offsets or (0.0,))[0]
    valid = np.isfinite(data)
    if nodata is not None:
        valid &= data != nodata
    # Packed rasters (e.g. CHELSA stores 0.1 K) say how to unpack in the file.
    data = data * tag_scale + tag_offset
    if valid_min is not None:
        valid &= data >= valid_min
    if valid_max is not None:
        valid &= data <= valid_max
    labels = burn(shapes, transform, data.shape)
    total, count = sums(labels, data, valid, len(ids))
    with np.errstate(invalid="ignore", divide="ignore"):
        mean = np.where(count > 0, total / np.maximum(count, 1), np.nan) * scale
    out = pd.Series(mean, index=ids)
    if stations is not None:
        missing = out[out.isna()].index
        if len(missing):
            out.update(point_values(data, valid, transform, stations, missing) * scale)
    return out


def point_values(data: np.ndarray, valid: np.ndarray, transform: Any, stations: pd.DataFrame, ids: Any) -> pd.Series:
    """Raster value at each area's main centre (for areas smaller than a cell)."""
    from rasterio.transform import rowcol

    s = stations.set_index("id").reindex(list(ids)).dropna(subset=["lat", "lon"])
    out = {}
    for sid, r in s.iterrows():
        row, col = rowcol(transform, r["lon"], r["lat"])
        if 0 <= row < data.shape[0] and 0 <= col < data.shape[1] and valid[row, col]:
            out[sid] = float(data[row, col])
    return pd.Series(out, dtype="float64")
