import json

import pandas as pd
import pytest

from safezone import amenities, areas, build, municipal

shapely = pytest.importorskip("shapely")


def _stations():
    return pd.DataFrame(
        [
            {"id": "alpha", "name": "Alpha", "district": "D", "province": "P", "lat": -26.0, "lon": 28.0},
            {"id": "kwa-beta", "name": "Kwa-Beta", "district": "D", "province": "P", "lat": -26.0, "lon": 28.2},
            {"id": "gamma", "name": "Gamma", "district": "D", "province": "P", "lat": -26.2, "lon": 28.1},
        ]
    )


def _square(x0, y0, x1, y1):
    return {"type": "Polygon", "coordinates": [[[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]]]}


def test_norm_name_ignores_case_punctuation_and_saps():
    assert areas.norm_name("KWA-BETA SAPS") == areas.norm_name("Kwa Beta") == "kwabeta"


def test_match_official_by_name_then_location():
    fc = {
        "features": [
            {"properties": {"compnt_nm": "KWA BETA"}, "geometry": _square(28.15, -26.05, 28.25, -25.95)},
            {"properties": {"compnt_nm": "Unknown spelling"}, "geometry": _square(27.95, -26.05, 28.05, -25.95)},
        ]
    }
    aliases = pd.DataFrame(columns=["alias", "station_id", "reason"])
    got = areas.match_official(fc, _stations(), aliases)
    assert set(got) == {"kwa-beta", "alpha"}  # alpha matched because its point lies inside


def test_approximate_gives_each_station_its_own_cell(tmp_path):
    outline = tmp_path / "outline.geojson"
    outline.write_text(json.dumps({"type": "Feature", "geometry": _square(27.5, -26.6, 28.6, -25.5)}))
    geoms = areas.approximate(_stations(), outline)
    assert set(geoms) == {"alpha", "kwa-beta", "gamma"}
    for sid, g in geoms.items():
        st = _stations().set_index("id").loc[sid]
        assert g.contains(shapely.geometry.Point(st.lon, st.lat))
    fc, table = areas.to_outputs(geoms, "approximate")
    assert len(fc["features"]) == 3
    assert "kwa-beta" in table.set_index("station_id").loc["alpha", "neighbours"].split("|")
    assert (table["area_km2"] > 0).all()


def test_amenity_categories_and_assignment():
    elements = [
        {"type": "node", "lat": -26.0, "lon": 28.001, "tags": {"amenity": "school", "name": "A School"}},
        {"type": "way", "center": {"lat": -26.0, "lon": 28.2}, "tags": {"shop": "supermarket"}},
        {"type": "node", "lat": -26.0, "lon": 28.002, "tags": {"highway": "bus_stop"}},
        {"type": "node", "lat": -26.0, "lon": 28.0, "tags": {"amenity": "bench"}},  # not a category
    ]
    pts = amenities.parse(elements)
    assert sorted(pts["category"]) == ["food", "schools", "transport"]
    fc = {
        "features": [
            {"properties": {"id": "alpha"}, "geometry": _square(27.9, -26.1, 28.1, -25.9)},
            {"properties": {"id": "kwa-beta"}, "geometry": _square(28.1, -26.1, 28.3, -25.9)},
        ]
    }
    kept, counts = amenities.assign(pts, fc, _stations())
    c = counts.set_index(["station_id", "category"])
    assert c.loc[("alpha", "schools"), "in_area"] == 1
    assert c.loc[("alpha", "schools"), "near"] == 1
    assert c.loc[("kwa-beta", "food"), "in_area"] == 1
    assert len(kept) == 3


def test_overpass_query_mentions_every_category():
    q = amenities.query()
    assert 'area["ISO3166-1"="ZA"]' in q
    assert "school" in q and "bus_stop" in q and "pharmacy" in q


@pytest.mark.parametrize(
    ("ward", "code"),
    [(10204001, "WC024"), (52205012, "KZN225"), (19100054, "CPT"), (79800001, "JHB"), (93501003, "LIM351"), (1, None)],
)
def test_municipality_code_from_ward(ward, code):
    assert municipal.municipality_code(ward) == code


def test_audit_parse_keeps_latest_years():
    rows = [
        {
            "demarcation.code": "CPT",
            "demarcation.label": "City of Cape Town",
            "financial_year_end.year": y,
            "opinion.code": "unqualified",
            "opinion.label": "Unqualified - No findings",
            "opinion.report_url": "",
        }
        for y in range(2015, 2025)
    ]
    df = municipal.parse(rows)
    assert df["year"].tolist() == [2020, 2021, 2022, 2023, 2024]
    assert df["opinion_label"].iloc[-1] == "Unqualified - No findings"


def test_area_profiles_without_optional_tables_is_empty():
    canon = {"electoral": pd.DataFrame(columns=["station_id", "ward_id", "year"])}
    got = build.area_profiles(canon, ["a"])
    assert got["meta"] is None and got["area"] == {} and got["points"] == {}


def test_area_profiles_density_and_audit():
    canon = {
        "areas": pd.DataFrame(
            [
                {"station_id": "a", "method": "official", "area_km2": 10.0, "neighbours": "b"},
                {"station_id": "b", "method": "official", "area_km2": 100.0, "neighbours": "a"},
            ]
        ),
        "area_population": pd.DataFrame(
            [
                {"station_id": "a", "population": 50000, "year": 2025, "source": "WorldPop"},
                {"station_id": "b", "population": 1000, "year": 2025, "source": "WorldPop"},
            ]
        ),
        "electoral": pd.DataFrame([{"station_id": "a", "ward_id": 19100054, "year": 2024}]),
        "municipal_audit": pd.DataFrame(
            [
                {
                    "code": "CPT",
                    "name": "City of Cape Town",
                    "year": 2024,
                    "opinion_code": "unqualified",
                    "opinion_label": "Clean",
                    "report_url": "",
                }
            ]
        ),
    }
    got = build.area_profiles(canon, ["a", "b"])
    assert got["area"]["a"]["density"] == 5000
    assert got["area"]["a"]["density_pct"] == 100 and got["area"]["b"]["density_pct"] == 0
    assert got["municipality"]["a"]["name"] == "City of Cape Town"
    assert got["meta"]["population"]["year"] == 2025
