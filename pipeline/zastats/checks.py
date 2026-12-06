"""Sanity checks run after every ingest, before anything is published.

Errors stop the data-refresh workflow; warnings are listed in its pull request.
"""

from __future__ import annotations

import pandas as pd

from . import config
from .ingest import Canonical

AGGREGATE_PARTS = {
    "contact-crime": [
        "murder",
        "attempted-murder",
        "sexual-offences",
        "assault-gbh",
        "common-assault",
        "common-robbery",
        "robbery-aggravating",
    ],
    "property-crime": [
        "burglary-non-residential",
        "burglary-residential",
        "theft-motor-vehicle",
        "theft-from-motor-vehicle",
        "stock-theft",
    ],
}
MAX_YOY_JUMP = 5.0  # a station total that grows 5x in a year deserves a look


def run(canon: Canonical) -> list[dict[str, str]]:
    out: list[dict[str, str]] = []
    c = canon.counts

    def err(msg: str) -> None:
        out.append({"level": "error", "message": msg})

    def warn(msg: str) -> None:
        out.append({"level": "warning", "message": msg})

    if c.empty:
        err("no counts")
        return out
    if (c["count"] < 0).any():
        err("negative counts present")
    dup = c.duplicated(["station_id", "category", "period"]).sum()
    if dup:
        err(f"{dup} duplicate station/category/period rows")
    unknown = set(c["category"]) - set(config.CATEGORY_KEYS)
    if unknown:
        err(f"unknown categories: {sorted(unknown)}")
    orphans = set(c["station_id"]) - set(canon.stations["id"])
    if orphans:
        err(f"{len(orphans)} stations have counts but no register entry, e.g. {sorted(orphans)[:5]}")

    # SAPS aggregates must equal the sum of their parts (annual rows).
    fy = c[(c["period_type"] == "fy") & (c["release"] != "v1-seed")]
    wide = fy.pivot_table(index=["station_id", "period"], columns="category", values="count", aggfunc="sum")
    for agg, parts in AGGREGATE_PARTS.items():
        if agg not in wide or any(p not in wide for p in parts):
            continue
        diff = (wide[agg] - wide[parts].sum(axis=1)).abs()
        bad = diff[diff > 0]
        if len(bad) > 0.01 * len(diff):
            err(f"{agg}: {len(bad)} of {len(diff)} station-years do not add up")
        elif len(bad):
            warn(f"{agg}: {len(bad)} station-years differ from the sum of their parts")

    missing = canon.stations[canon.stations["lat"].isna()]
    if len(missing):
        warn(f"{len(missing)} stations have no coordinates: {', '.join(sorted(missing['name'])[:10])}")

    totals = fy[fy["category"] == config.TOTAL].pivot_table(index="station_id", columns="period", values="count")
    if totals.shape[1] >= 2:
        last, prev = totals.columns[-1], totals.columns[-2]
        ratio = totals[last] / totals[prev].replace(0, pd.NA)
        jumps = ratio[ratio > MAX_YOY_JUMP].index.tolist()
        if jumps:
            warn(f"total grew more than {MAX_YOY_JUMP:.0f}x from {prev} to {last} at: {', '.join(jumps[:10])}")
    return out
