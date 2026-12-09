"""Parsers for the schools, Census factsheet, municipal finance and access sources."""

import pandas as pd

from zastats import access, census_muni, munifinance, schools


def test_fix_coords_swaps_when_reversed():
    assert schools.fix_coords(-31.15, 29.97) == (-31.15, 29.97)
    assert schools.fix_coords(29.97, -31.15) == (-31.15, 29.97)
    assert schools.fix_coords(0, 0) == (None, None)
    assert schools.fix_coords("x", 1) == (None, None)


def test_parse_masterlist_finds_header_and_keeps_open_schools():
    raw = pd.DataFrame(
        [
            ["Masterlist", None, None, None, None, None, None, None, None, None, None],
            [
                "NatEmis",
                "Institution_Name",
                "Sector",
                "Phase_PED",
                "GIS_Long",
                "GIS_Lat",
                "Quintile",
                "NoFeeSchool",
                "Learners2025",
                "Educators2025",
                "Status",
            ],
            [100, "SEA POINT HIGH", "PUBLIC", "SECONDARY SCHOOL", -33.9, 18.4, "Q5", "Fee", 800, 40, "OPEN"],
            [101, "OLD SCHOOL", "PUBLIC", "PRIMARY SCHOOL", -33.9, 18.4, "Q1", "No Fee", 10, 1, "CLOSED"],
            [102, "HILL COLLEGE", "INDEPENDENT", "COMBINED SCHOOL", 18.4, -33.9, None, "", 300, 20, "OPEN"],
        ]
    )
    df = schools.parse_masterlist(raw)
    assert list(df["emis"]) == [100, 102]
    assert list(df["phase"]) == ["secondary", "combined"]
    assert list(df["sector"]) == ["public", "independent"]
    assert df.loc[0, "name"] == "Sea Point High"
    assert df.loc[1, "lat"] == -33.9 and df.loc[1, "lon"] == 18.4
    assert df.loc[0, "quintile"] == 5 and df.loc[0, "learners"] == 800


def test_parse_nsc_lines_takes_latest_year():
    lines = [
        "NATIONAL SENIOR CERTIFICATE SCHOOL PERFORMANCE REPORT",
        "100123456 1234567 SEA POINT HIGH SCHOOL 5 0 120 118 98,3 0 125 120 96,0 2 130 127 97,7",
        "100123457 1234568 NEW SCHOOL 3 0 40 20 50.0",
        "200000000 99 BAD ROW 1 0 10 20 200",
        "EMIS Centre Name Q Prog Wrote Achieved %",
    ]
    df = schools.parse_nsc_lines(lines)
    assert list(df["emis"]) == [100123456, 100123457]
    assert df.loc[0, ["nsc_wrote", "nsc_passed", "nsc_pct"]].tolist() == [130, 127, 97.7]
    assert df.loc[1, "nsc_pct"] == 50.0


def test_census_parse_line_and_pages():
    assert census_muni.parse_line("WC011 : Matzikama 2,9 3,8 1,0 2,0", 4) == (
        "WC011",
        "Matzikama",
        [2.9, 3.8, 1.0, 2.0],
    )
    assert census_muni.parse_line("City of Cape Town 90,1 - 95,0 99", 4)[0] == "CPT"
    assert census_muni.parse_line("Western Cape 1 2 3 4", 4) is None
    # A row with more values than the section expects is not misread.
    assert census_muni.parse_line("WC011 : Matzikama 1 2 3 4 5", 4) is None

    pages = [""] * 35
    pages[13] = "EC101 : Dr Beyers Naude 1,0 80 82 5,0 4,0 30 40 8 10"
    pages[21] = "EC101 : Dr Beyers Naude 3,1 3,0 40 42 90 93"
    pages[29] = "EC101 : Dr Beyers Naude 70 80 90 95 60 65 85 92"
    df = census_muni.parse_pages(pages)
    r = df.set_index("code").loc["EC101"]
    assert r["matric"] == 40 and r["formal_dwelling"] == 93 and r["piped_water"] == 95 and r["electricity"] == 92


def test_munifinance_indicators():
    inc = pd.DataFrame(
        [
            ("AAA", "2900", 1200.0),
            ("AAA", "4400", 1200.0),
            ("AAA", "1800", 300.0),
            ("AAA", "0300", 500.0),
            ("AAA", "0400", 200.0),
            ("AAA", "3600", 100.0),
            ("AAA", "3500", 100.0),
        ],
        columns=["code", "item", "amount"],
    )
    cflow = pd.DataFrame([("AAA", "0120", 270.0), ("AAA", "0130", 630.0)], columns=["code", "item", "amount"])
    pos = pd.DataFrame([("AAA", "0120", 250.0)], columns=["code", "item", "amount"])
    uifw = pd.DataFrame([("AAA", "irregular", 60.0)], columns=["code", "item", "amount"])
    out = munifinance.indicators(inc, cflow, pos, uifw, 2024).iloc[0]
    assert out["collection_rate"] == 90.0
    assert out["cash_months"] == 3.0
    assert out["uifw_pct"] == 5.0
    older = out.to_frame().T.assign(year=2023, collection_rate=50.0)
    latest = munifinance.latest_per_muni([older, out.to_frame().T])
    assert latest.iloc[0]["year"] == 2024


def test_access_classify_and_table():
    assert access.classify({"railway": "station", "operator": "PRASA"}) == "rail"
    assert access.classify({"railway": "station"}) is None
    assert access.classify({"railway": "station", "disused": "yes"}) is None
    assert access.classify({"aeroway": "aerodrome"}) is None
    assert access.classify({"aeroway": "aerodrome", "iata": "CPT"}) == "airport"
    assert access.classify({"aeroway": "aerodrome", "iata": "GCJ"}) is None
    assert access.classify({"railway": "station", "station": "tram", "operator": "PRASA"}) is None
    stations = pd.DataFrame({"id": ["a", "b"], "lat": [-33.92, None], "lon": [18.42, None]})
    dest = pd.DataFrame(
        {
            "kind": ["rail", "rail", "mall"],
            "name": ["Far", "Near", "Mall"],
            "lat": [-26.2, -33.93, -33.9],
            "lon": [28.0, 18.43, 18.4],
        }
    )
    coast = pd.DataFrame({"lat": [-33.91], "lon": [18.42]})
    t = access.table(stations, dest, coast).set_index("station_id")
    assert t.loc["a", "rail_name"] == "Near" and t.loc["a", "rail_km"] < 2
    assert t.loc["a", "coast_km"] < 2
    assert pd.isna(t.loc["b", "rail_km"]) and t.loc["a", "hospital_km"] is None or pd.isna(t.loc["a", "hospital_km"])


def test_collection_rates_outside_the_credible_range_are_blanked_with_a_reason():
    df = pd.DataFrame(
        {
            "code": ["OK", "LOW", "HIGH", "NONE"],
            "billed": [100.0, 100.0, 100.0, None],
            "received": [90.0, 0.1, 200.0, None],
            "collection_rate": [90.0, 0.1, 200.0, None],
        }
    )
    out = munifinance.validate_collection(df).set_index("code")
    assert out.at["OK", "collection_rate"] == 90.0 and out.at["OK", "collection_note"] == ""
    assert pd.isna(out.at["LOW", "collection_rate"]) and out.at["LOW", "collection_rate_raw"] == 0.1
    assert out.at["LOW", "collection_note"].startswith("not credible")
    assert pd.isna(out.at["HIGH", "collection_rate"]) and "200.0%" in out.at["HIGH", "collection_note"]
    assert out.at["NONE", "collection_note"].startswith("not reported")


def test_receipts_with_mixed_signs_do_not_cancel():
    inc = pd.DataFrame(
        [("A", "2900", 1.0), ("A", "4400", 1.0), ("A", "0300", 100.0)], columns=["code", "item", "amount"]
    )
    cflow = pd.DataFrame([("A", "0120", -40.0), ("A", "0130", 50.0)], columns=["code", "item", "amount"])
    empty = pd.DataFrame(columns=["code", "item", "amount"])
    out = munifinance.indicators(inc, cflow, empty, empty, 2025).iloc[0]
    assert out["collection_rate"] == 90.0
