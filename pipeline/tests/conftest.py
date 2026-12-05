"""Small synthetic SAPS workbooks with the same layout as the real ones."""

from __future__ import annotations

from datetime import datetime
from pathlib import Path

import openpyxl
import pytest

HEADER_LEFT = [
    "Crime_Category National contribution\nplacement",
    "Crime_Category Provincial contribution\nplacement",
    "Comp level",
    "Station Crime_Category",
    "Station",
    "District",
    "Province",
    "Crime_Category",
    "Code",
]
CATS = ["Murder", "Burglary at residential premises", "17 Community reported serious Crime"]


def _write(path: Path, period_headers: list, rows: list[tuple[str, str, str, list[int]]]) -> Path:
    wb = openpyxl.Workbook()
    wb.active.title = "Lookup lists"
    ws = wb.create_sheet("RAW Data")
    ws.append(["Comparison - test release"])
    ws.append([None])
    ws.append(HEADER_LEFT + period_headers)
    for station, district, cat, values in rows:
        ws.append([None, None, "Station", f"{station} {cat}", station, district, "Eastern Cape", cat, 1, *values])
        ws.append([None, None, "District", f"{district} {cat}", None, district, "Eastern Cape", cat, 1, *values])
    wb.save(path)
    return path


@pytest.fixture
def make_annual(tmp_path: Path):
    def make(
        stations: dict[str, list[int]], years=("2023-2024", "2024-2025"), name="annual.xlsx", district="Test District"
    ):
        rows = []
        for st, base in stations.items():
            for i, cat in enumerate(CATS):
                rows.append((st, district, cat, [b * (i + 1) for b in base]))
        return _write(tmp_path / name, list(years), rows)

    return make


@pytest.fixture
def make_quarter(tmp_path: Path):
    def make(stations: dict[str, int], months: list[tuple[int, int]], name="q.xlsx", district="Test District", bump=0):
        headers: list = []
        for y, m in months:
            headers.append(datetime(y, m, 1))
        rows = []
        for st, base in stations.items():
            for i, cat in enumerate(CATS):
                rows.append((st, district, cat, [base * (i + 1) + bump + k for k in range(len(months))]))
        return _write(tmp_path / name, headers, rows)

    return make
