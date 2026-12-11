"""Sprint 1 truth gates in the pipeline: the headline total, one basis per year, station openings, hospitals.

The last tests read the committed canonical data and, when it has been built, the site JSON.
"""

from __future__ import annotations

import json
import os
from pathlib import Path

import numpy as np
import pandas as pd
import pytest
from scipy import stats

from zastats import build, config
from zastats.extras import is_hospital_name

ROOT = Path(__file__).resolve().parents[2]
COUNTS = ROOT / "data" / "canonical" / "counts.parquet"
SITE = ROOT / "site" / "public" / "data"


def _row(sid, cat, period, ptype, count):
    return (sid, cat, period, ptype, count, "r")


def _frame(rows):
    return pd.DataFrame(rows, columns=["station_id", "category", "period", "period_type", "count", "release"])


def test_headline_total_leaves_out_commercial_crime_and_years_without_it():
    counts = _frame(
        [
            _row("a", "total", "2014/15", "fy", 900),  # no commercial figure that year anywhere: dropped
            _row("a", "total", "2024/25", "fy", 1379),
            _row("a", "commercial-crime", "2024/25", "fy", 358),
            _row("a", "murder", "2024/25", "fy", 3),
            _row("a", "total", "2025-04", "month", 100),
            _row("a", "commercial-crime", "2025-04", "month", 3),
        ]
    )
    out = build.headline_counts(counts)
    tot = out[out["category"] == "total"].set_index("period")["count"]
    assert tot.to_dict() == {"2024/25": 1021, "2025-04": 97}
    assert out[out["category"] == "commercial-crime"]["count"].sum() == 361  # still shown as a category
    assert out[out["category"] == "murder"]["count"].tolist() == [3]


def test_shown_basis_puts_the_year_before_on_the_quarterly_basis():
    idx = pd.MultiIndex.from_tuples([("a", "total"), ("b", "total")], names=["station_id", "category"])
    wide = pd.DataFrame({"2024/25": [1379.0, 50.0], "2025/26": [1070.0, 60.0]}, index=idx)
    q = pd.Series([1044.0], index=pd.MultiIndex.from_tuples([("a", "total")], names=["station_id", "category"]))
    out = build.shown_basis(wide, q, "2024/25", {"latest": "quarterly", "yoy": "quarterly"})
    assert out.loc[("a", "total"), "2024/25"] == 1044.0
    # No quarterly figure: no figure, never the annual one beside a quarterly year.
    assert pd.isna(out.loc[("b", "total"), "2024/25"])
    assert build.shown_basis(wide, q, "2024/25", {"latest": "annual", "yoy": "annual"}) is wide


def test_opening_neighbours_restart_after_a_station_opens_in_the_window():
    years = [f"{y}/{(y + 1) % 100:02d}" for y in range(2008, 2026)]
    flat = [100.0] * len(years)
    new = [None] * 14 + [50.0, 60.0, 60.0, 60.0]  # opens 2022/23 (index 14)
    old_new = [None] * 3 + [10.0] * 15  # opened 2011/12: before the ten-year window
    totals = {"parent": flat, "other": flat, "cosmo": new, "early": old_new, "far": flat}
    near = {"cosmo": ["parent", "other"], "early": ["far"]}
    b: dict = {"other": {"start": 16, "year": years[16], "kind": "carved", "with": ["x"]}}
    opened = build.opening_neighbours(b, totals, years, near, 10)
    assert opened == ["cosmo"]
    assert b["parent"] == {"start": 15, "year": "2023/24", "kind": "neighbour-opened", "with": ["cosmo"]}
    assert b["other"]["start"] == 16  # a later change already applies
    assert "far" not in b


def test_hospital_means_a_hospital():
    assert not is_hospital_name("EASTBANK CLINIC")
    assert not is_hospital_name("Westdene Medical Centre")
    assert not is_hospital_name("Nababeep Community Health Centre")
    assert is_hospital_name("Tintswalo Hospital")
    assert is_hospital_name("Mediclinic Cape Gate")
    assert is_hospital_name("")  # tagged amenity=hospital with no name


needs_counts = pytest.mark.skipif(not COUNTS.exists(), reason="canonical counts not present")
# CI runs these again after `zastats build` with ZASTATS_REQUIRE_SITE=1, so a missing build fails, not skips.
needs_site = pytest.mark.skipif(
    not (SITE / "meta.json").exists() and os.environ.get("ZASTATS_REQUIRE_SITE") != "1",
    reason="site data not built",
)


@needs_counts
def test_b5_rondebosch_trend_reproduces_from_the_published_counts():
    """Acceptance B5: Rondebosch's trend is unchanged by Sprint 1 and recomputable from counts.parquet alone."""
    c = pd.read_parquet(COUNTS)
    tot = c[(c["category"] == config.TOTAL)]
    fy = tot[tot["period_type"] == "fy"].pivot_table(index="station_id", columns="period", values="count")
    months = tot[tot["period_type"] == "month"]
    # 2025/26 exists only as months (Apr 2025 to Mar 2026), and 2024/25 as both.
    m2526 = months[(months["period"] >= "2025-04") & (months["period"] <= "2026-03")]
    m2425 = months[(months["period"] >= "2024-04") & (months["period"] <= "2025-03")]
    q26 = m2526.groupby("station_id")["count"].sum()
    q25 = m2425.groupby("station_id")["count"].sum()
    both = fy["2024/25"].dropna().index.intersection(q25.index)
    nat = fy.loc[both, "2024/25"].sum() / q25[both].sum()
    sid = "rondebosch"
    factor = (fy.at[sid, "2024/25"] + build.LATEST_BASIS_PRIOR * nat) / (q25[sid] + build.LATEST_BASIS_PRIOR)
    years = [f"{y}/{(y + 1) % 100:02d}" for y in range(2016, 2025)]
    series = [float(fy.at[sid, y]) for y in years] + [float(q26[sid]) * factor]
    x = np.arange(len(series), dtype=float)
    slope = stats.theilslopes(series, x)[0] / float(np.median(series)) * 100
    assert round(slope, 1) == -7.4  # the figure published before Sprint 1
    if (SITE / "stations" / f"{sid}.json").exists():
        doc = json.loads((SITE / "stations" / f"{sid}.json").read_text())
        t = next(t for t in doc["analysis"]["trends"] if t["key"] == "total")
        assert t["slope_pct"] == round(slope, 1) and t["from"] == "2016/17" and t["to"] == "2025/26"
        assert t["label"] == "no-clear-trend"


@needs_site
def test_built_data_has_one_basis_per_year_and_no_test_sites_or_protests():
    meta = json.loads((SITE / "meta.json").read_text())
    i = meta["years"].index(meta["previous_year"])
    assert "protests" not in (meta.get("area") or {}).get("living", {})
    for f in (SITE / "stations").glob("*.json"):
        d = json.loads(f.read_text())
        if d.get("total_prev") is not None:
            assert d["series"][i] == d["total_prev"], d["id"]
        living = d.get("living") or {}
        assert "protests" not in living and "internet" not in living, d["id"]
        nearest = (living.get("clinics") or {}).get("nearest") or ""
        assert "covid" not in nearest.lower() and "testing" not in nearest.lower(), d["id"]
        for a in d.get("access") or []:
            if a["key"] == "hospital" and a.get("name"):
                assert is_hospital_name(a["name"]), (d["id"], a["name"])
    mm = json.loads((SITE / "stations" / "mmametlake.json").read_text())
    assert mm["peak"]["total"] != 1379 and 1379 not in mm["series"]
    hd = json.loads((SITE / "stations" / "honeydew.json").read_text())
    assert hd["analysis"]["boundary_change"]["kind"] == "neighbour-opened"
    assert "cosmo-city" in hd["analysis"]["boundary_change"]["with"]
    assert not [t for t in hd["analysis"]["trends"] if t["from"] < hd["analysis"]["boundary_change"]["year"]]
