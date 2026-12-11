"""Tests for the living-conditions steps: internet, clinics, commute, GHS, raster summaries."""

from __future__ import annotations

import numpy as np
import pandas as pd
import pytest

from zastats import clinics, commute, environment, internet, living, satisfaction, zonal


def test_internet_summary_is_test_weighted_and_hides_thin_areas():
    tiles = pd.DataFrame(
        {
            "station_id": ["a", "a", "b"],
            "avg_d_kbps": [100_000, 10_000, 50_000],
            "avg_u_kbps": [50_000, 5_000, 20_000],
            "avg_lat_ms": [10, 30, 20],
            "tests": [30, 10, 5],
        }
    )
    out = internet.summarise(tiles, "fixed")
    assert out.loc["a", "fixed_down"] == pytest.approx(77.5)
    assert np.isnan(out.loc["b", "fixed_down"]) and out.loc["b", "fixed_tests"] == 5


def test_internet_quarter_lags_one():
    from datetime import datetime

    assert internet.latest_quarter(datetime(2026, 12, 7)) == (2026, 3)
    assert internet.latest_quarter(datetime(2027, 2, 1)) == (2026, 4)
    assert internet.url("mobile", 2026, 3).endswith("year=2026/quarter=3/2026-07-01_performance_mobile_tiles.parquet")


def test_clinic_list_parsed_and_given_municipality_codes():
    text = (
        "     5.     Gauteng           Johannesburg MM              Johannesburg B SD          Randburg Clinic\n"
        "    364.   Mpumalanga   Nkangala DM            Emalahleni LM             Empumelelweni Clinic\n"
        "     29.   KwaZulu-Natal   Harry Gwala DM      Gr Kokstad LM           Kokstad Clinic\n"
        "header line that is not a row\n"
    )
    listed = clinics.parse_list(text)
    assert list(listed["name"]) == ["Randburg Clinic", "Empumelelweni Clinic", "Kokstad Clinic"]
    munis = pd.DataFrame(
        {"code": ["KZN433", "MP312", "EC136"], "name": ["Greater Kokstad", "Emalahleni (MP)", "Emalahleni (EC)"]}
    )
    assert list(clinics.list_codes(listed, munis)) == ["JHB", "MP312", "KZN433"]


def test_clinic_table_nearest_skips_unnamed():
    pts = pd.DataFrame(
        {
            "name": ["health care", "Near", "Far"],
            "lat": [-26.0, -26.02, -26.5],
            "lon": [28.0, 28.0, 28.0],
            "station_id": ["a", "a", "b"],
        }
    )
    stations = pd.DataFrame({"id": ["a"], "lat": [-26.0], "lon": [28.0]})
    row = clinics.table(pts, stations).iloc[0]
    assert row["nearest_name"] == "Near" and row["clinics_in_area"] == 2 and row["clinics_near"] == 2


def test_clinic_table_leaves_out_covid_test_sites():
    pts = pd.DataFrame(
        {
            "name": ["Lancet Labratories Covid-19 Testing Site", "COVID Testing - Drive Through", "Real Clinic"],
            "lat": [-26.0, -26.001, -26.03],
            "lon": [28.0, 28.0, 28.0],
            "station_id": ["a", "a", "a"],
        }
    )
    stations = pd.DataFrame({"id": ["a"], "lat": [-26.0], "lon": [28.0]})
    row = clinics.table(pts, stations).iloc[0]
    assert row["nearest_name"] == "Real Clinic" and row["clinics_in_area"] == 1
    assert clinics.is_test_site("Drive-thru COVID-19 screening") and not clinics.is_test_site("Alexandra Clinic")


BLUE_DROP_SAMPLE = """
 EASTERN CAPE                                                                                Page 68
  5.2     Alfred Nzo District Municipality

Municipal Blue Drop Score
Blue Drop Score 2023                             %         54.82%
Blue Drop Score 2014                             %         62.87%

                                                          Kinira             Belfort            Matatiele
Key Performance Area                      Weight

Blue Drop Score 2023                        %           11.60%              52.43%              63.21%
Blue Drop Score 2014                        %              NI                63.90%              61.16%
BDRR 2023                                   %            92.05%              18.54%              23.39%

  10.6 Emalahleni Local Municipality

Municipal Blue Drop Score
Blue Drop Score 2023                     %          40.00%
"""


def test_blue_drop_report_parsed_and_matched():
    from zastats import water_quality

    wsas, systems = water_quality.parse(BLUE_DROP_SAMPLE)
    assert list(wsas["wsa"]) == ["Alfred Nzo District Municipality", "Emalahleni Local Municipality"]
    assert wsas.iloc[0]["blue_2023"] == 54.82 and wsas.iloc[0]["blue_2014"] == 62.87
    assert list(systems["system"]) == ["Kinira", "Belfort", "Matatiele"]
    assert systems.iloc[0]["blue"] == 11.6 and systems.iloc[0]["bdrr"] == 92.05
    munis = pd.DataFrame(
        {"code": ["DC44", "MP312", "EC136"], "name": ["Alfred Nzo", "Emalahleni (MP)", "Emalahleni (EC)"]}
    )
    assert list(water_quality.match_codes(wsas, munis)) == ["DC44", "MP312"]
    assert water_quality.district_of("EC441") == "DC44" and water_quality.district_of("WC024") == "DC2"
    rows, meta = living.water_lookup(wsas.assign(code=["DC44", "MP312"], year=2023), systems.assign(code="DC44"))
    assert living.water_for(rows, "EC441")["blue"] == 54.8
    assert living.water_for(rows, "MP312")["systems"] == []


def test_commute_picks_fastest_hub():
    n = len(commute.HUBS)
    dur = [[None] * n, [600.0] * n]
    dur[1][2] = 300.0
    dist = [[None] * n, [9000.0] * n]
    out = commute.best(dur, dist)
    assert out[0]["hub"] is None
    assert out[1] == {"hub": commute.HUBS[2][0], "hub_min": 5, "hub_km": 9.0}


def test_ghs_water_cut_share():
    raw = pd.DataFrame(
        {"level": ["metro"], "code": ["CPT"], "name": ["x"], "water_cut_48h_k": [95], "households_k": [1474]}
    )
    out = satisfaction.table(raw, 2025)
    assert out.iloc[0]["water_cut_48h"] == pytest.approx(6.4)
    path, year = satisfaction.latest_file()
    full = pd.read_csv(path)
    assert year >= 2025 and {"CPT", "JHB", "RSA", "GP"} <= set(full["code"])


def test_residents_lookup_metro_then_province():
    sat = satisfaction.table(pd.read_csv(satisfaction.latest_file()[0]), 2025)
    rows, meta = living.residents_lookup(sat)
    assert living.residents_for(rows, "CPT", "Western Cape")["level"] == "metro"
    assert living.residents_for(rows, "WC011", "Western Cape")["name"] == "Western Cape"
    assert meta["national"]["name"] == "South Africa"


def test_living_by_area_respects_noncommercial_switch(monkeypatch):
    net = pd.DataFrame(
        {
            "station_id": ["a"],
            "fixed_down": [50.0],
            "fixed_up": [20.0],
            "fixed_latency": [10.0],
            "fixed_tests": [100],
            "mobile_down": [None],
            "mobile_tests": [3],
            "period": ["2026-Q3"],
        }
    )
    air = pd.DataFrame(
        {
            "station_id": ["a", "b"],
            "pm25": [10.0, 20.0],
            "pm25_base": [9.0, None],
            "year": [2024, 2024],
            "base_year": [2014, 2014],
        }
    )
    monkeypatch.delenv(living.NONCOMMERCIAL_ENV, raising=False)
    out, meta = living.by_area({"internet": net, "air": air})
    assert "internet" not in out["a"] and out["b"]["air"]["pct"] == 100
    monkeypatch.setenv(living.NONCOMMERCIAL_ENV, "1")
    out, meta = living.by_area({"internet": net, "air": air})
    assert out["a"]["internet"]["fixed_down"] == 50 and meta["internet"]["license"].startswith("CC BY-NC")


def test_zonal_sums_and_flood_tiles():
    labels = np.array([[0, 1, 1], [2, 2, 0]], dtype="uint16")
    values = np.array([[5.0, 1.0, 3.0], [4.0, np.nan, 9.0]])
    total, count = zonal.sums(labels, values, np.isfinite(values), 2)
    assert list(total) == [4.0, 4.0] and list(count) == [2, 1]
    extents = {
        "features": [
            {
                "properties": {"id": 1, "name": "S30_E20"},
                "geometry": {
                    "type": "Polygon",
                    "coordinates": [[[20, -30], [30, -30], [30, -40], [20, -40], [20, -30]]],
                },
            },
            {
                "properties": {"id": 2, "name": "N50_E00"},
                "geometry": {"type": "Polygon", "coordinates": [[[0, 50], [10, 50], [10, 40], [0, 40], [0, 50]]]},
            },
        ]
    }
    names = environment.flood_tiles(extents)
    assert names == ["S30_E20"]
    listing = '<a href="ID9_S30_E20_RP100_depth.tif">a</a><a href="ID9_S30_E20_RP100_depth_reclass.tif">b</a>'
    assert environment.tile_files(listing, names) == ["ID9_S30_E20_RP100_depth.tif"]


def test_climate_units_check():
    ok = pd.DataFrame({"summer_high": [28.0], "winter_low": [3.0], "rain_mm": [600.0]})
    environment.check_climate(ok)
    with pytest.raises(ValueError):
        environment.check_climate(ok.assign(summer_high=[3010.0]))
