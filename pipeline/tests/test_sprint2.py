"""Sprint 2: the suburb pilot's selection rule (zastats/pilots.py), on toy data and on the built site data."""

from __future__ import annotations

import json
import os
from pathlib import Path

import pandas as pd
import pytest

from zastats import pilots

ROOT = Path(__file__).resolve().parents[2]
SITE = ROOT / "site" / "public" / "data"
needs_site = pytest.mark.skipif(
    not (SITE / "pilots.json").exists() and os.environ.get("ZASTATS_REQUIRE_SITE") != "1",
    reason="site data not built",
)


def _places(rows):
    return pd.DataFrame(rows, columns=["station_id", "name", "kind", "population", "how", "source", "lat", "lon"])


def test_clean_names_drop_extensions_and_numbered_sections():
    assert pilots.clean_name("Bryanston")
    for bad in ("Bryanston West Ext 1", "Protea Glen Extension", "Phase 2", "Zone 7", "Informal Settlement"):
        assert not pilots.clean_name(bad)


def test_names_that_are_a_precinct_or_a_spelling_of_one_are_not_candidates():
    precincts = {"sandton", "kwazakele", "sea point", "rosebank"}
    assert pilots.distinct_from_precincts("Bryanston", precincts)
    assert not pilots.distinct_from_precincts("Sandton", precincts)
    assert not pilots.distinct_from_precincts("Sandton Central", precincts)
    assert not pilots.distinct_from_precincts("KwaZakhele", precincts)


def test_a_name_used_far_apart_is_ambiguous_and_one_near_a_boundary_straddles():
    places = _places(
        [
            ("randburg", "Bryanston", "suburb", None, "inside", "osm", -26.0585, 28.0180),
            ("sandton", "Bryanston", "suburb", None, "inside", "osm", -26.0514, 28.0281),
            ("parkview", "Parktown", "suburb", None, "inside", "osm", -26.18, 28.03),
            ("wonderboompoort", "Parktown", "suburb", None, "inside", "osm", -25.68, 28.18),
            ("x", "Ext 4", "suburb", None, "inside", "osm", -26.0, 28.0),
        ]
    )
    c = pilots.candidates(places, {"sandton", "randburg"})
    assert sorted(c["name"]) == ["Bryanston", "Bryanston"]  # Parktown: two places 60 km apart; Ext 4: unclean
    assert sorted(map(tuple, c["also"])) == [("randburg",), ("sandton",)]


def test_bearing_and_distance():
    assert pilots.bearing(-26.0, 28.0, -25.9, 28.0) == "north"
    assert pilots.bearing(-26.0, 28.0, -26.0, 28.1) == "east"
    assert pilots.bearing(-26.0, 28.0, -26.1, 27.9) == "south-west"


@needs_site
def test_built_pilot_obeys_the_rule():
    pages = json.loads((SITE / "pilots.json").read_text(encoding="utf-8"))
    index = {r["id"]: r for r in json.loads((SITE / "index.json").read_text(encoding="utf-8"))}
    assert 1 <= len(pages) <= pilots.PILOT_MAX
    # At most one page per precinct, one per name, each in a rated precinct.
    assert len({p["station_id"] for p in pages}) == len(pages)
    assert len({p["slug"] for p in pages}) == len(pages)
    names = {pilots.norm(r["name"]) for r in index.values()}
    for p in pages:
        assert index[p["station_id"]]["data_status"] == "ok", p["name"]
        assert pilots.distinct_from_precincts(p["name"], names), p["name"]
        assert p["named"] >= pilots.MIN_NAMED, p["name"]
        # Something specific to the suburb, measured from its own point, or no page.
        assert p["schools"] and len(p["amenities"]) >= pilots.MIN_SPECIFIC, p["name"]
        assert all(s["km"] <= pilots.SCHOOL_KM for s in p["schools"])
        assert all(a["km"] <= pilots.AMENITY_KM for a in p["amenities"])
        assert p["stations"] and p["position"]["bearing"] in pilots.BEARINGS
    # A2: Bryanston has its page, and it names both precincts its name is mapped in.
    bry = next(p for p in pages if p["slug"] == "bryanston")
    assert {bry["station_id"], *bry["also"]} == {"randburg", "sandton"}
