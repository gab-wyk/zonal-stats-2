"""Read SAPS crime-statistics workbooks.

SAPS publishes one workbook per release (annual, or one per quarter). Since
2023 every release carries a ``RAW Data`` sheet with one row per station and
crime category, and one column per period:

* annual releases: one column per fiscal year (``2015-2016`` ...)
* quarterly releases: three month columns plus a quarter total, repeated for
  the same quarter of the last five years

We read station rows only, keep monthly and fiscal-year columns, and drop
the quarter totals (they are re-derived from the months).
"""

from __future__ import annotations

import re
import unicodedata
from dataclasses import dataclass
from datetime import date, datetime
from pathlib import Path

import pandas as pd

SHEET = "RAW Data"
REQUIRED = ("Comp level", "Station", "District", "Province", "Crime_Category")
FISCAL_RE = re.compile(r"^\s*(\d{4})\s*[-/]\s*(\d{4})\s*$")


@dataclass(frozen=True)
class Release:
    path: Path
    kind: str  # "annual" | "quarterly"
    frame: pd.DataFrame  # station, district, province, category, period, count
    clipped_negatives: int = 0


def slugify(name: str) -> str:
    text = unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode()
    text = re.sub(r"[^a-zA-Z0-9]+", "-", text.lower()).strip("-")
    return text


def normalise_category(name: str) -> str:
    """SAPS changes capitalisation between releases ("TRIO crime" vs "TRIO Crime")."""
    return re.sub(r"\s+", " ", str(name)).strip().casefold()


def fiscal_year_of(month: date) -> str:
    """SAPS fiscal year runs April-March: 2025-05 -> '2025/26'."""
    start = month.year if month.month >= 4 else month.year - 1
    return f"{start}/{str(start + 1)[-2:]}"


def _period(header: object) -> str | None:
    """Map a column header to a period key, or None to skip it."""
    if isinstance(header, (datetime, date)):
        return f"{header.year:04d}-{header.month:02d}"
    if isinstance(header, str):
        m = FISCAL_RE.match(header)
        if m and int(m.group(2)) == int(m.group(1)) + 1:
            return f"{m.group(1)}/{m.group(2)[-2:]}"
    return None


def _find_header(rows: list[tuple]) -> int:
    for i, row in enumerate(rows):
        cells = {str(c).strip() for c in row if c is not None}
        if all(r in cells for r in REQUIRED):
            return i
    raise ValueError(f"No header row with {REQUIRED} in the first {len(rows)} rows")


def read_release(path: Path) -> Release:
    raw = pd.read_excel(path, sheet_name=SHEET, header=None, engine="openpyxl")
    head_idx = _find_header([tuple(r) for r in raw.head(20).itertuples(index=False)])
    header = raw.iloc[head_idx].tolist()
    body = raw.iloc[head_idx + 1 :]
    names = [str(h).strip() if h is not None else "" for h in header]
    col = {n: i for i, n in enumerate(names) if n}

    period_cols = {i: p for i, h in enumerate(header) if (p := _period(h))}
    if not period_cols:
        raise ValueError(f"{path.name}: no period columns found")
    monthly = any("-" in p and "/" not in p for p in period_cols.values())
    kind = "quarterly" if monthly else "annual"

    station_rows = body[body.iloc[:, col["Comp level"]] == "Station"]
    base = pd.DataFrame(
        {
            "station": station_rows.iloc[:, col["Station"]].astype(str).str.strip(),
            "district": station_rows.iloc[:, col["District"]].astype(str).str.strip(),
            "province": station_rows.iloc[:, col["Province"]].astype(str).str.strip(),
            "category": station_rows.iloc[:, col["Crime_Category"]].astype(str).str.strip(),
        }
    )
    frames = []
    for idx, period in period_cols.items():
        f = base.copy()
        f["period"] = period
        f["count"] = pd.to_numeric(station_rows.iloc[:, idx], errors="coerce")
        frames.append(f)
    long = pd.concat(frames, ignore_index=True).dropna(subset=["count"])
    # SAPS occasionally publishes -1 where a case was reclassified after a
    # period closed. A negative count is not meaningful to readers: clip it.
    negatives = int((long["count"] < 0).sum())
    long["count"] = long["count"].clip(lower=0)
    long["count"] = long["count"].astype("int64")
    return Release(path=path, kind=kind, frame=long, clipped_negatives=negatives)
