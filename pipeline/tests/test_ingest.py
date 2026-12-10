import pandas as pd
import pytest

from zastats import ingest, saps


def _ingest(canon, path):
    return ingest.ingest(canon, saps.read_release(path))


def test_newer_release_wins(make_quarter):
    canon = ingest.Canonical.empty()
    _ingest(canon, make_quarter({"Alpha": 5}, [(2025, 4)], name="old.xlsx"))
    _ingest(canon, make_quarter({"Alpha": 5}, [(2025, 4)], name="new.xlsx", bump=3))
    murder = canon.counts.query("category == 'murder' and period == '2025-04'")
    assert murder["count"].tolist() == [8]


def test_same_file_twice_is_detected(make_quarter):
    canon = ingest.Canonical.empty()
    path = make_quarter({"Alpha": 5}, [(2025, 4)])
    _ingest(canon, path)
    assert ingest.already_ingested(canon, path)


def test_rename_is_detected_and_history_moves(make_quarter, monkeypatch):
    monkeypatch.setattr(ingest, "RENAME_MIN_OVERLAP", 3)
    monkeypatch.setattr(ingest, "RENAME_MIN_NONZERO", 3)
    months_a = [(2024, 4), (2025, 4)]
    months_b = [(2025, 4), (2026, 4)]
    canon = ingest.Canonical.empty()
    _ingest(canon, make_quarter({"Old Name": 7, "Other": 50}, months_a, name="a.xlsx"))
    # Next year SAPS lists the same station under a new name, repeating 2025-04.
    path = make_quarter({"New Name": 7, "Other": 50}, months_b, name="b.xlsx", bump=0)
    # make 2025-04 identical to the first file's 2025-04 (offset 1 there, 0 here)
    rel = saps.read_release(path)
    rel.frame.loc[rel.frame["period"] == "2025-04", "count"] += 1
    report = ingest.ingest(canon, rel)
    assert report["renames"] == {"old-name": "new-name"}
    assert "old-name" not in set(canon.stations["id"])
    assert canon.resolve("old-name") == "new-name"
    assert "2024-04" in set(canon.counts.query("station_id == 'new-name'")["period"])


def test_station_missing_from_one_release_is_not_merged_into_an_existing_neighbour(make_quarter, monkeypatch):
    """Small rural precincts look alike (mostly zeros): a missing station must never be folded into a
    station that was already in the register (it deleted Elands Height's history in a test)."""
    monkeypatch.setattr(ingest, "RENAME_MIN_OVERLAP", 3)
    monkeypatch.setattr(ingest, "RENAME_MIN_NONZERO", 3)
    canon = ingest.Canonical.empty()
    _ingest(canon, make_quarter({"Elands": 7, "Mbizeni": 7}, [(2025, 4)], name="a.xlsx"))
    before = len(canon.counts.query("station_id == 'elands'"))
    report = _ingest(canon, make_quarter({"Mbizeni": 7}, [(2025, 4), (2025, 5)], name="b.xlsx"))
    assert report["renames"] == {}
    assert "elands" in set(canon.stations["id"])
    assert len(canon.counts.query("station_id == 'elands'")) == before


def test_unknown_category_fails(make_quarter):
    path = make_quarter({"Alpha": 1}, [(2025, 4)])
    rel = saps.read_release(path)
    rel.frame.loc[0, "category"] = "Brand new offence"
    with pytest.raises(ValueError, match="unknown SAPS categories"):
        ingest.ingest(ingest.Canonical.empty(), rel)


def test_merge_station_keeps_new_figures():
    canon = ingest.Canonical.empty()
    canon.counts = pd.DataFrame(
        [
            ("a", "murder", "2025-04", "month", 1, "r1"),
            ("a", "murder", "2025-05", "month", 2, "r1"),
            ("b", "murder", "2025-05", "month", 9, "r2"),
        ],
        columns=ingest.COUNT_COLUMNS,
    )
    canon.stations = pd.DataFrame(
        [("a", "A", "D", "P", -33.0, 18.0), ("b", "B", "D", "P", None, None)],
        columns=["id", "name", "district", "province", "lat", "lon"],
    )
    ingest.merge_station(canon, "a", "b", "test")
    b = canon.counts.query("station_id == 'b'").set_index("period")["count"].to_dict()
    assert b == {"2025-04": 1, "2025-05": 9}
    assert canon.stations["id"].tolist() == ["b"]
    assert canon.stations["lat"].tolist() == [-33.0]


def test_older_release_ingested_late_does_not_overwrite(make_quarter):
    canon = ingest.Canonical.empty()
    _ingest(canon, make_quarter({"Alpha": 5}, [(2025, 4), (2026, 4)], name="new.xlsx", bump=3))
    _ingest(canon, make_quarter({"Alpha": 5}, [(2024, 4), (2025, 4)], name="old.xlsx"))
    got = canon.counts.query("category == 'murder'").set_index("period")["count"].to_dict()
    assert got["2025-04"] == 8  # from the newer release, not 6 from the older one
    assert got["2024-04"] == 5  # older history is still added


def test_release_rank_orders_annual_and_quarterly():
    assert ingest.release_rank("saps-quarterly-2025-03") < ingest.release_rank("saps-annual-2024/25")
    assert ingest.release_rank("saps-annual-2024/25") < ingest.release_rank("saps-quarterly-2025-06")
    assert ingest.release_rank("v1-seed") < ingest.release_rank("saps-quarterly-2020-06")
