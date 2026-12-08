import pandas as pd

from zastats import build, config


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


def test_ward_results_from_another_province_are_dropped():
    from zastats.build import consistent_wards

    stations = pd.DataFrame([{"id": "weza", "province": "KwaZulu-Natal"}, {"id": "x", "province": "Western Cape"}])
    electoral = pd.DataFrame(
        [
            {"station_id": "weza", "ward_id": 19100022, "year": 2024},  # a Cape Town ward
            {"station_id": "weza", "ward_id": 52104003, "year": 2026},
            {"station_id": "x", "ward_id": 19100022, "year": 2024},
        ]
    )
    got = consistent_wards(electoral, stations)
    assert got[["station_id", "ward_id"]].values.tolist() == [["weza", 52104003], ["x", 19100022]]


def test_v1_ids_never_match_on_empty_or_ambiguous_histories():
    from zastats import config, seed_v1

    years = seed_v1.MATCH_YEARS
    rows = []
    for sid, series in {"weza": [0] * 8, "big": [500] * 8, "twin-a": [60] * 8, "twin-b": [60] * 8}.items():
        rows += [
            {"station_id": sid, "category": config.TOTAL, "period_type": "fy", "period": y, "count": v}
            for y, v in zip(years, series, strict=True)
        ]

    class Canon:
        stations = pd.DataFrame({"id": ["weza", "big", "twin-a", "twin-b"]})
        counts = pd.DataFrame(rows)

        @staticmethod
        def resolve(vid):
            return vid

    v1 = {
        "meta": {"trend_full_years": years},
        "stations": [
            {"id": "int-airport-c-town", "trend_full": [0] * 8},
            {"id": "old-big", "trend_full": [500] * 8},
            {"id": "old-twin", "trend_full": [60] * 8},
        ],
    }
    assert seed_v1.match_v1_ids(Canon, v1) == {"old-big": "big"}


def test_topic_props_for_area_maps() -> None:
    from zastats.build import _topic_props

    doc = {
        "living": {"air": {"pm25": 9.7}, "flood": {"share": 0.3}, "protests": {"days": 4}},
        "municipality": {"code": "CPT"},
        "electoral": {
            "results": [
                {"election": "local", "ward_winner": "AFRICAN NATIONAL CONGRESS", "top_party": "x"},
                {"election": "national", "ward_winner": None, "top_party": "DEMOCRATIC ALLIANCE"},
                {"election": "local", "ward_winner": "Democratic Alliance", "top_party": "x"},
            ]
        },
    }
    assert _topic_props(doc) == {"pm25": 9.7, "flood": 0.3, "protests": 4, "party": "da", "muni": "CPT"}
    assert _topic_props({}) == {"pm25": -1, "flood": -1, "protests": -1, "party": "none", "muni": ""}
