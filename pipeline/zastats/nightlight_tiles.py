"""Map tiles of night-time light over South Africa, from MindEarth SUPR-NTL.

The night-time activity map shows the light itself, not just a colour per
area. This reads the latest SUPR-NTL year (~137 m pixels, radiance in
nW/cm2/sr, CC BY 4.0) for a box around South Africa and writes a pyramid of
256 px Web Mercator PNG tiles, zoom 4 to 10, to ``site/public/tiles/ntl``.
Zoom 10 pixels are about the size of the source pixels; the map stretches
them beyond that.

Radiance is shown on a log scale from 0.5 (transparent below) to 200 nW,
through deep blue and magenta to amber and white, so faint village light
and city cores both read. Tiles are 8-bit palette PNGs; empty ones are a
few dozen bytes.

Needs the optional dependencies: ``pip install -e ".[nightlights]"`` and Pillow.
Run with ``python -m zastats nightlight-tiles``.
"""

from __future__ import annotations

import json
import math
from pathlib import Path

import numpy as np

# West, south, east, north. Takes in Lesotho and eSwatini, which sit inside.
BBOX = (16.3, -35.0, 33.0, -22.0)
MIN_ZOOM = 4
MAX_ZOOM = 10
TILE = 256
LOW = 0.5  # nW/cm2/sr: below this a pixel is transparent
HIGH = 200.0  # brightest city cores and above saturate

# Colour stops on the 0-1 log scale: (position, r, g, b, alpha).
STOPS = [
    (0.00, 40, 50, 140, 0),
    (0.10, 60, 60, 170, 110),
    (0.32, 160, 70, 170, 190),
    (0.55, 245, 125, 50, 230),
    (0.80, 255, 205, 90, 250),
    (1.00, 255, 252, 225, 255),
]


def palette(stops: list | None = None) -> tuple[list[int], bytes]:
    """256-entry RGB palette and alpha table. Index 0 is fully transparent."""
    stops = STOPS if stops is None else stops
    pos = np.array([s[0] for s in stops])
    rgb: list[int] = []
    alpha = bytearray()
    for i in range(256):
        t = 0.0 if i == 0 else (i - 1) / 254
        rgba = [int(round(np.interp(t, pos, [s[k] for s in stops]))) for k in range(1, 5)]
        if i == 0:
            rgba[3] = 0
        rgb += rgba[:3]
        alpha.append(rgba[3])
    return rgb, bytes(alpha)


def to_index(rad: np.ndarray) -> np.ndarray:
    """Radiance to palette index: 0 below LOW, then 1-255 on a log scale up to HIGH."""
    r = np.nan_to_num(rad.astype("float32"), nan=0.0)
    t = (np.log10(np.clip(r, LOW, HIGH)) - math.log10(LOW)) / (math.log10(HIGH) - math.log10(LOW))
    idx = (1 + np.round(t * 254)).astype("uint8")
    idx[r < LOW] = 0
    return idx


def tile_range(z: int, bbox: tuple[float, float, float, float] | None = None) -> tuple[range, range]:
    """Tile columns and rows that cover the box (default BBOX) at zoom z."""
    w, s, e, n = BBOX if bbox is None else bbox

    def tx(lon: float) -> int:
        return int((lon + 180) / 360 * 2**z)

    def ty(lat: float) -> int:
        r = math.radians(lat)
        return int((1 - math.asinh(math.tan(r)) / math.pi) / 2 * 2**z)

    return range(tx(w), tx(e) + 1), range(ty(n), ty(s) + 1)


def pixel_centres(z: int, x: int, y: int) -> tuple[np.ndarray, np.ndarray]:
    """Longitudes (256,) and latitudes (256,) of the pixel centres of one tile."""
    n = TILE * 2**z
    i = np.arange(TILE) + 0.5
    lons = (x * TILE + i) / n * 360 - 180
    lats = np.degrees(np.arctan(np.sinh(np.pi * (1 - 2 * (y * TILE + i) / n))))
    return lons, lats


def downsample(a: np.ndarray) -> np.ndarray:
    """Half the resolution by averaging 2x2 blocks (no data counts as zero)."""
    h, w = (a.shape[0] // 2) * 2, (a.shape[1] // 2) * 2
    b = a[:h, :w]
    return b.reshape(h // 2, 2, w // 2, 2).mean(axis=(1, 3), dtype="float32")


class Grid:
    """A north-up lon/lat raster: values plus the edges of its first pixel and its pixel size."""

    def __init__(self, values: np.ndarray, west: float, north: float, dx: float, dy: float):
        self.values, self.west, self.north, self.dx, self.dy = values, west, north, dx, dy

    def half(self) -> Grid:
        return Grid(downsample(self.values), self.west, self.north, self.dx * 2, self.dy * 2)

    def sample(self, lons: np.ndarray, lats: np.ndarray) -> np.ndarray:
        """Nearest-pixel values at a lat x lon mesh; 0 outside the grid."""
        cols = np.floor((lons - self.west) / self.dx).astype(int)
        rows = np.floor((self.north - lats) / self.dy).astype(int)
        h, w = self.values.shape
        ok_c = (cols >= 0) & (cols < w)
        ok_r = (rows >= 0) & (rows < h)
        out = np.zeros((rows.size, cols.size), dtype="float32")
        sub = self.values[np.ix_(rows[ok_r], cols[ok_c])]
        out[np.ix_(ok_r, ok_c)] = sub
        return out


def write_tiles(
    grid: Grid,
    out_dir: Path,
    *,
    index=None,
    stops: list | None = None,
    zooms: tuple[int, int] | None = None,
    bbox: tuple[float, float, float, float] | None = None,
    skip_empty: bool = False,
) -> dict[str, int]:
    """Write the whole pyramid; returns tile counts per zoom.

    Defaults are this module's night-light scale; the population tiles pass
    their own. With skip_empty, fully transparent tiles are not written (the
    map treats a missing tile as empty).
    """
    from PIL import Image

    index = to_index if index is None else index
    lo, hi = (MIN_ZOOM, MAX_ZOOM) if zooms is None else zooms
    rgb, alpha = palette(stops)
    counts: dict[str, int] = {}
    level = grid
    # Pick, for each zoom, the coarsest pyramid level still at least as fine as its pixels.
    levels = {hi: level}
    for z in range(hi - 1, lo - 1, -1):
        level = level.half()
        levels[z] = level
    for z in range(lo, hi + 1):
        xs, ys = tile_range(z, bbox)
        g = levels[z]
        n = 0
        for x in xs:
            for y in ys:
                lons, lats = pixel_centres(z, x, y)
                idx = index(g.sample(lons, lats))
                if skip_empty and not idx.any():
                    continue
                img = Image.fromarray(idx, mode="P")
                img.putpalette(rgb)
                path = out_dir / str(z) / str(x) / f"{y}.png"
                path.parent.mkdir(parents=True, exist_ok=True)
                img.save(path, optimize=True, transparency=alpha)
                n += 1
        counts[str(z)] = n
    return counts


def read_grid() -> tuple[Grid, int]:  # pragma: no cover - network
    import pandas as pd

    from .nightlights import VARIABLE, open_dataset

    ds = open_dataset()
    da = ds[VARIABLE]
    t = da["time"].values[-1]
    year = int(pd.Timestamp(t).year)
    w, s, e, n = BBOX
    win = da.sel(time=t).sel(y=slice(n, s), x=slice(w, e))
    values = np.asarray(win.values, dtype="float32")
    ys, xs = win["y"].values, win["x"].values
    dx = float(abs(xs[1] - xs[0]))
    dy = float(abs(ys[1] - ys[0]))
    if ys[0] < ys[-1]:  # make it north-up
        values, ys = values[::-1], ys[::-1]
    return Grid(values, float(xs[0]) - dx / 2, float(ys[0]) + dy / 2, dx, dy), year


def run(out_dir: Path) -> dict:  # pragma: no cover - network
    grid, year = read_grid()
    counts = write_tiles(grid, out_dir)
    meta = {
        "year": year,
        "low": LOW,
        "high": HIGH,
        "minzoom": MIN_ZOOM,
        "maxzoom": MAX_ZOOM,
        "bounds": list(BBOX),
        "stops": STOPS,
        "tiles": counts,
        "source": "MindEarth SUPR-NTL (CC BY 4.0), via Source Cooperative",
    }
    (out_dir / "meta.json").write_text(json.dumps(meta, indent=1), encoding="utf-8")
    return meta
