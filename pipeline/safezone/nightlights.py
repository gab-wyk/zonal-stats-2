"""Night-time light around each police station, from MindEarth SUPR-NTL.

SUPR-NTL is a super-resolution (~137 m) version of NASA's VIIRS night-lights
composite, published yearly as GeoZarr on Source Cooperative under CC BY 4.0:
https://source.coop/mindearth/supr-ntl

For every station with coordinates we read a small window of the native grid
and summarise the radiance (nW/cm2/sr) inside circles of 1 km and 5 km:

* ``mean``       average radiance (how bright the area is overall)
* ``p90``        90th percentile (how bright its brightest parts are)
* ``lit_share``  share of pixels above 5 nW, the level the authors give as
                 the floor below which values are noisy

Requires the optional dependencies: ``pip install -e ".[nightlights]"``.
Run with ``python -m safezone nightlights`` (writes data/canonical/nightlights.csv).

Status: written against the dataset's published layout (group "0",
variable "me-DNB", dims time/y/x, EPSG:4326, 0.0012342 deg pixels). It could
not be run where it was written because source.coop was unreachable; the
first run happens in the GitHub "night lights" workflow.
"""

from __future__ import annotations

import math
from pathlib import Path

import numpy as np
import pandas as pd

# Source Cooperative's S3 API (its plain HTTPS host cannot list directories,
# which zarr needs). Values as given in the dataset's README.
S3_BUCKET = "eu-central-1.opendata.source.coop"
S3_PREFIX = "mindearth/supr-ntl/supr-ntl-world.zarr"
S3_REGION = "eu-central-1"
VARIABLE = "me-DNB"
GROUP = "0"
RADII_KM = (1, 5)
LIT_THRESHOLD = 5.0  # nW/cm2/sr; below this the authors call values noisy
KM_PER_DEG_LAT = 111.32
CITATION = (
    "MindEarth (2026). World Super-Resolution Nighttime Lights (SUPR-NTL) (GeoZarr). Source Cooperative. "
    "Inputs: NASA Black Marble VNP46A2; Copernicus Sentinel-2."
)


def open_dataset():  # pragma: no cover - network
    import xarray as xr
    from obstore.store import S3Store
    from zarr.storage import ObjectStore

    s3 = S3Store(S3_BUCKET, prefix=S3_PREFIX, region=S3_REGION, skip_signature=True)
    # chunks=None: read only the small windows we index, without dask.
    return xr.open_zarr(ObjectStore(s3, read_only=True), group=GROUP, consolidated=False, chunks=None)


def circle_stats(window: np.ndarray, ys: np.ndarray, xs: np.ndarray, lat: float, lon: float) -> dict:
    """Summaries of ``window`` (y, x) within each radius of (lat, lon)."""
    dy = (ys[:, None] - lat) * KM_PER_DEG_LAT
    dx = (xs[None, :] - lon) * KM_PER_DEG_LAT * math.cos(math.radians(lat))
    dist = np.hypot(dy, dx)
    out: dict[str, float | None] = {}
    for r in RADII_KM:
        vals = window[(dist <= r) & np.isfinite(window)]
        if vals.size == 0:
            out |= {f"mean_{r}km": None, f"p90_{r}km": None, f"lit_share_{r}km": None}
            continue
        out |= {
            f"mean_{r}km": round(float(vals.mean()), 3),
            f"p90_{r}km": round(float(np.percentile(vals, 90)), 3),
            f"lit_share_{r}km": round(float((vals > LIT_THRESHOLD).mean()), 4),
        }
    return out


def summarise(stations: pd.DataFrame, ds=None) -> pd.DataFrame:  # pragma: no cover - network
    ds = ds if ds is not None else open_dataset()
    da = ds[VARIABLE]
    pad_lat = max(RADII_KM) / KM_PER_DEG_LAT * 1.1
    rows = []
    for t in da["time"].values:
        year = int(pd.Timestamp(t).year)
        layer = da.sel(time=t)
        for st in stations.dropna(subset=["lat", "lon"]).itertuples(index=False):
            pad_lon = pad_lat / max(math.cos(math.radians(st.lat)), 0.1)
            # y is stored north to south, so slice from the larger latitude.
            win = layer.sel(y=slice(st.lat + pad_lat, st.lat - pad_lat), x=slice(st.lon - pad_lon, st.lon + pad_lon))
            arr = np.asarray(win.values, dtype="float64")
            stats = circle_stats(arr, win["y"].values, win["x"].values, st.lat, st.lon)
            rows.append({"station_id": st.id, "year": year, **stats})
    return pd.DataFrame(rows)


def run(canonical_dir: Path) -> Path:  # pragma: no cover - network
    stations = pd.read_csv(canonical_dir / "stations.csv")
    out = canonical_dir / "nightlights.csv"
    summarise(stations).to_csv(out, index=False)
    return out
