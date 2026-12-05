from datetime import date, datetime

from safezone import saps


def test_fiscal_year_runs_april_to_march():
    assert saps.fiscal_year_of(date(2025, 4, 1)) == "2025/26"
    assert saps.fiscal_year_of(date(2026, 3, 1)) == "2025/26"
    assert saps.fiscal_year_of(date(2026, 1, 1)) == "2025/26"


def test_period_headers():
    assert saps._period(datetime(2024, 7, 1)) == "2024-07"
    assert saps._period("2024-2025") == "2024/25"
    assert saps._period("July 2024 to \nSeptember 2024") is None  # quarter totals are re-derived
    assert saps._period("2024-2026") is None


def test_slugify_matches_v1_ids():
    assert saps.slugify("King William's Town") == "king-william-s-town"
    assert saps.slugify("Int Airport C/Town") == "int-airport-c-town"


def test_read_annual(make_annual):
    rel = saps.read_release(make_annual({"Alpha": [10, 12]}))
    assert rel.kind == "annual"
    f = rel.frame
    assert set(f["period"]) == {"2023/24", "2024/25"}
    assert len(f) == 6  # 3 categories x 2 years, district rows skipped
    assert f.query("category == 'Murder' and period == '2024/25'")["count"].item() == 12


def test_read_quarterly_and_clip_negative(make_quarter):
    rel = saps.read_release(make_quarter({"Alpha": 0}, [(2025, 4), (2025, 5)], bump=-1))
    assert rel.kind == "quarterly"
    assert rel.clipped_negatives == 3  # first month, all three categories
    assert (rel.frame["count"] >= 0).all()
