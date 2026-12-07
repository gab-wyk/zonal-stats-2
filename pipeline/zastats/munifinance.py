"""How well each municipality runs its money, from audited annual figures.

National Treasury's Municipal Money API (municipaldata.treasury.gov.za), audited
amounts (``amount_type.code = AUDA``) for the newest year each municipality has:

- collection rate: cash received from property rates and service charges, as a
  share of what was billed for them (cube ``cflow_v2`` items 0120 and 0130 over
  ``incexp_v2`` items 1800, 0300, 0400, 0500 and 0600);
- cash coverage: months of operating spending the cash on hand would pay for
  (``financial_position_v2`` item 0120 over monthly ``incexp_v2`` spending
  4400, less depreciation 3600 and debt impairment 3500, which are not cash);
- irregular, fruitless, wasteful and unauthorised spending as a share of total
  spending (cube ``uifwexp``).

These follow Treasury's own Municipal Money indicators. Writes
``data/canonical/muni_finance.csv``.
"""

from __future__ import annotations

from pathlib import Path
from typing import Any

import pandas as pd

BASE = "https://municipaldata.treasury.gov.za/api/cubes"
USER_AGENT = "za-stats-data-pipeline (+https://github.com/gab-wyk/zonal-stats-2)"

BILLED = ("1800", "0300", "0400", "0500", "0600")
RECEIVED = ("0120", "0130")
COLUMNS = [
    "code",
    "year",
    "revenue",
    "expenditure",
    "billed",
    "received",
    "cash",
    "uifw",
    "collection_rate",
    "cash_months",
    "uifw_pct",
]


def _cells_to_frame(cells: list[dict[str, Any]]) -> pd.DataFrame:
    rows = [
        {"code": c.get("demarcation.code"), "item": str(c.get("item.code")), "amount": c.get("amount.sum")}
        for c in cells
        if c.get("demarcation.code") and c.get("amount.sum") is not None
    ]
    return pd.DataFrame(rows, columns=["code", "item", "amount"])


def indicators(
    incexp: pd.DataFrame, cflow: pd.DataFrame, position: pd.DataFrame, uifw: pd.DataFrame, year: int
) -> pd.DataFrame:
    """One row per municipality from long (code, item, amount) tables for one year."""

    def items(df: pd.DataFrame, codes: tuple[str, ...]) -> pd.Series:
        return df[df["item"].isin(codes)].groupby("code")["amount"].sum(min_count=1)

    def item(df: pd.DataFrame, code: str) -> pd.Series:
        return items(df, (code,))

    revenue, spend = item(incexp, "2900"), item(incexp, "4400")
    out = pd.DataFrame({"revenue": revenue, "expenditure": spend})
    out["billed"] = items(incexp, BILLED)
    out["received"] = items(cflow, RECEIVED).abs()
    out["cash"] = item(position, "0120")
    out["uifw"] = uifw.groupby("code")["amount"].sum(min_count=1) if len(uifw) else None
    non_cash = items(incexp, ("3600", "3500")).reindex(out.index).fillna(0)
    monthly = (out["expenditure"] - non_cash) / 12
    out["collection_rate"] = (out["received"] / out["billed"] * 100).where(out["billed"] > 0).round(1)
    out["cash_months"] = (out["cash"] / monthly).where(monthly > 0).round(1)
    out["uifw_pct"] = (out["uifw"] / out["expenditure"] * 100).where(out["expenditure"] > 0).round(1)
    out = out.dropna(subset=["revenue", "expenditure"], how="all").reset_index(names="code")
    out["year"] = year
    return out[COLUMNS]


def latest_per_muni(frames: list[pd.DataFrame]) -> pd.DataFrame:
    """Each municipality's newest year that has both billing and spending."""
    df = pd.concat(frames, ignore_index=True) if frames else pd.DataFrame(columns=COLUMNS)
    df = df.dropna(subset=["collection_rate", "cash_months"], how="all")
    return df.sort_values(["code", "year"]).groupby("code").tail(1).reset_index(drop=True)


def _aggregate(cube: str, year: int, audited: bool = True) -> pd.DataFrame:  # pragma: no cover - network
    import requests

    cut = f"financial_year_end.year:{year}"
    if audited:
        cut += '|amount_type.code:"AUDA"'
    cells: list[dict[str, Any]] = []
    page = 1
    while True:
        r = requests.get(
            f"{BASE}/{cube}/aggregate",
            params={
                "cut": cut,
                "drilldown": "demarcation.code|item.code",
                "aggregates": "amount.sum",
                "pagesize": 20000,
                "page": page,
            },
            timeout=300,
            headers={"User-Agent": USER_AGENT, "Accept": "application/json"},
        )
        r.raise_for_status()
        body = r.json()
        got = body.get("cells", [])
        cells += got
        if not got or len(cells) >= int(body.get("total_cell_count", len(cells))):
            break
        page += 1
    return _cells_to_frame(cells)


def run(canonical_dir: Path, years: tuple[int, ...] = (2025, 2024, 2023)) -> dict[str, Any]:  # pragma: no cover
    frames = []
    for y in years:
        try:
            inc = _aggregate("incexp_v2", y)
        except Exception as e:  # noqa: BLE001 - keep going with older years
            print(f"incexp {y}: {e}")
            continue
        if inc.empty:
            continue
        frames.append(
            indicators(
                inc,
                _aggregate("cflow_v2", y),
                _aggregate("financial_position_v2", y),
                _aggregate("uifwexp", y, audited=False),
                y,
            )
        )
    table = latest_per_muni(frames)
    if table.empty:
        raise RuntimeError("Municipal Money returned no audited finances")
    table.to_csv(canonical_dir / "muni_finance.csv", index=False)
    return {
        "municipalities": len(table),
        "years": table["year"].value_counts().to_dict(),
        "collection_median": float(table["collection_rate"].median()),
        "cash_months_median": float(table["cash_months"].median()),
    }
