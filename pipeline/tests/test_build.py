import pandas as pd

from safezone import build, config


def test_percentile_scores_ties_and_range():
    s = build.percentile_scores(pd.Series({"a": 1.0, "b": 1.0, "c": 5.0, "d": None}))
    assert s["a"] == s["b"] == 0
    assert s["c"] == 100
    assert pd.isna(s["d"])


def test_tiers_are_quintiles():
    assert config.tier_for(0)["key"] == "low"
    assert config.tier_for(19)["key"] == "low"
    assert config.tier_for(20)["key"] == "moderate"
    assert config.tier_for(79)["key"] == "high"
    assert config.tier_for(100)["key"] == "critical"


def _months(station, year_start, n, value=1, category="total"):
    rows = []
    for k in range(n):
        m = 4 + k
        y = year_start + (m - 1) // 12
        m = (m - 1) % 12 + 1
        rows.append((station, category, f"{y:04d}-{m:02d}", "month", value, "r"))
    return rows


def test_fiscal_years_complete_and_partial():
    rows = _months("a", 2024, 12) + _months("a", 2025, 12) + _months("a", 2026, 6)
    rows += _months("b", 2024, 12) + _months("b", 2025, 9) + _months("b", 2026, 6)  # b misses 3 months
    counts = pd.DataFrame(rows, columns=["station_id", "category", "period", "period_type", "count", "release"])
    table, cov = build.fiscal_years(counts)
    assert cov["full_years"] == ["2024/25", "2025/26"]
    assert cov["partial"]["year"] == "2026/27" and cov["partial"]["months"] == 6
    got = table.set_index(["station_id", "year"])["count"]
    assert got[("a", "2025/26")] == 12
    assert ("b", "2025/26") not in got.index  # incomplete year is not summed


def test_annual_figure_beats_monthly_sum():
    rows = _months("a", 2024, 12) + [("a", "total", "2024/25", "fy", 99, "annual")]
    counts = pd.DataFrame(rows, columns=["station_id", "category", "period", "period_type", "count", "release"])
    table, _ = build.fiscal_years(counts)
    assert table.query("station_id == 'a' and year == '2024/25'")["count"].tolist() == [99]
