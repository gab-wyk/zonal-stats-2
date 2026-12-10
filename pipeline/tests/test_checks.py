import json

import pandas as pd

from zastats import checks
from zastats.ingest import Canonical


def _canon(stations: pd.DataFrame) -> Canonical:
    counts = pd.DataFrame(
        [(s, "total", "2024/25", "fy", 10, "r") for s in stations["id"]],
        columns=["station_id", "category", "period", "period_type", "count", "release"],
    )
    return Canonical(counts=counts, stations=stations, aliases=pd.DataFrame(columns=["alias", "station_id", "reason"]))


def _one_station() -> pd.DataFrame:
    return pd.DataFrame(
        {"id": ["a"], "name": ["A"], "district": ["d"], "province": ["p"], "lat": [None], "lon": [None]}
    )


def _square(sid: str, lon: float, lat: float, d: float = 0.05) -> dict:
    ring = [[lon - d, lat - d], [lon + d, lat - d], [lon + d, lat + d], [lon - d, lat + d], [lon - d, lat - d]]
    return {"type": "Feature", "properties": {"id": sid}, "geometry": {"type": "Polygon", "coordinates": [ring]}}


def test_check_fails_on_a_station_point_far_outside_its_area(tmp_path):
    stations = pd.DataFrame(
        {
            "id": ["nqweba", "fine"],
            "name": ["Nqweba", "Fine"],
            "district": ["d", "d"],
            "province": ["p", "p"],
            "lat": [-32.2353, -30.0],
            "lon": [24.5283, 30.0],
        }
    )
    geo = {"type": "FeatureCollection", "features": [_square("nqweba", 25.44, -33.40), _square("fine", 30.0, -30.0)]}
    (tmp_path / "areas.geojson").write_text(json.dumps(geo))
    problems = checks.run(_canon(stations), tmp_path)
    errors = [p["message"] for p in problems if p["level"] == "error"]
    assert any("nqweba" in m for m in errors)
    assert not any("fine" in m for m in errors)


def test_check_fails_on_published_implausible_collection_rates_and_duplicate_councils(tmp_path):
    stations = pd.DataFrame(
        {"id": ["a"], "name": ["A"], "district": ["d"], "province": ["p"], "lat": [None], "lon": [None]}
    )
    pd.DataFrame({"code": ["WC032", "TSH", "TSH"], "collection_rate": [0.1, 200.1, 90.0]}).to_csv(
        tmp_path / "muni_finance.csv", index=False
    )
    errors = [p["message"] for p in checks.run(_canon(stations), tmp_path) if p["level"] == "error"]
    assert any("listed twice" in m and "TSH" in m for m in errors)
    assert any("WC032" in m for m in errors)


def test_check_passes_when_implausible_rates_are_blanked_with_a_reason(tmp_path):
    stations = pd.DataFrame(
        {"id": ["a"], "name": ["A"], "district": ["d"], "province": ["p"], "lat": [None], "lon": [None]}
    )
    pd.DataFrame(
        {
            "code": ["WC032", "CPT"],
            "collection_rate": [None, 100.2],
            "collection_rate_raw": [0.1, 100.2],
            "collection_note": ["not credible: ...", None],
        }
    ).to_csv(tmp_path / "muni_finance.csv", index=False)
    errors = [p for p in checks.run(_canon(stations), tmp_path) if p["level"] == "error"]
    assert [p for p in errors if "muni_finance" in p["message"]] == []


def test_station_point_in_another_district_is_caught():
    from zastats.checks import points_in_wrong_district

    def square(x0: float) -> dict:
        return {"type": "Polygon", "coordinates": [[[x0, 0], [x0 + 1, 0], [x0 + 1, 1], [x0, 1], [x0, 0]]]}

    geo = {
        "features": [
            {"properties": {"id": "a"}, "geometry": square(0)},
            {"properties": {"id": "b"}, "geometry": square(5)},
        ]
    }
    stations = pd.DataFrame(
        [("a", "North", 0.5, 0.5), ("b", "South", 0.5, 5.5), ("c", "South", 0.5, 0.6)],
        columns=["id", "district", "lat", "lon"],
    )
    assert points_in_wrong_district(stations, geo) == [("c", "South", "North")]
