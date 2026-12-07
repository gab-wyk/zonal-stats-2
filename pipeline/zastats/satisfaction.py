"""How residents rate their surroundings and services, from Stats SA's General Household Survey.

The GHS asks about 20,000 households a year. Stats SA publishes selected
indicators for each metro (P0318.3) and each province (P0318.2); these are the
finest areas the survey supports, so an area in a metro gets its metro's
figures and any other area its province's, and the site says which.

The figures are typed in from the two releases' tables into
``pipeline/curated/ghs_<year>.csv`` (Stats SA's PDFs set some rows over two
lines, which no parser reads reliably). Update that file when the next GHS is
published (about May each year) and re-run this step.

- ``waste_problem`` .. ``noise``: % of households who say they have a problem
  with irregular refuse removal (metros only), littering, water pollution, air
  pollution, land degradation, or excessive noise
- ``refuse_removed``: % whose refuse is removed by the council or a company
- ``workers_30min``: % of workers who travel more than 30 minutes to work
- ``public_clinic``: % of households who usually go to a public health facility
- ``medical_aid``: % of people on a medical aid
- ``water_cut_48h``: households with a water interruption of 48 hours or more,
  as % of all households (from the counts in Table 2.8)

Writes ``data/canonical/satisfaction.csv``.
"""

from __future__ import annotations

from pathlib import Path
from typing import Any

import pandas as pd

CURATED = Path(__file__).resolve().parents[1] / "curated"
PROVINCES = {
    "WC": "Western Cape",
    "EC": "Eastern Cape",
    "NC": "Northern Cape",
    "FS": "Free State",
    "KZN": "KwaZulu-Natal",
    "NW": "North West",
    "GP": "Gauteng",
    "MP": "Mpumalanga",
    "LP": "Limpopo",
}


def latest_file(folder: Path = CURATED) -> tuple[Path, int]:
    files = sorted(folder.glob("ghs_*.csv"))
    if not files:
        raise FileNotFoundError(f"no ghs_<year>.csv in {folder}")
    return files[-1], int(files[-1].stem.split("_")[1])


def table(raw: pd.DataFrame, year: int) -> pd.DataFrame:
    out = raw.copy()
    out["water_cut_48h"] = (out["water_cut_48h_k"] / out["households_k"] * 100).round(1)
    out["year"] = year
    return out.drop(columns=["water_cut_48h_k", "households_k"])


def run(canonical_dir: Path, raw_dir: Path) -> dict[str, Any]:
    path, year = latest_file()
    out = table(pd.read_csv(path), year)
    out.to_csv(canonical_dir / "satisfaction.csv", index=False)
    return {"year": year, "rows": len(out)}
