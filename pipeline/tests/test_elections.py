import pandas as pd

from safezone import elections

HEAD = (
    "Province,Municipality,Ward,VotingDistrict,VotingStationName,"
    "RegisteredVoters,BallotType,SpoiltVotes,PartyName,TotalValidVotes"
)


def _csv(rows: list[str]) -> pd.DataFrame:
    import io

    return pd.read_csv(io.StringIO("﻿" + HEAD + "\n" + "\n".join(rows)), encoding="utf-8-sig", dtype=str)


def test_ward_results_sums_voting_districts():
    df = _csv(
        [
            # two voting districts in one ward; DC ballot is ignored
            "NC,X,Ward 30601001,1,A,100,Ward,2,PARTY A,50",
            "NC,X,Ward 30601001,1,A,100,Ward,2,INDEPENDENT,10",
            "NC,X,Ward 30601001,1,A,100,PR,1,PARTY A,30",
            "NC,X,Ward 30601001,1,A,100,PR,1,PARTY  B,31",
            "NC,X,Ward 30601001,2,B,100,Ward,0,PARTY A,20",
            "NC,X,Ward 30601001,2,B,100,Ward,0,INDEPENDENT,40",
            "NC,X,Ward 30601001,2,B,100,PR,0,PARTY A,25",
            "NC,X,Ward 30601001,2,B,100,PR,0,PARTY  B,40",
            "NC,X,Ward 30601001,2,B,100,DC 40%,0,PARTY C,999",
        ]
    )
    got = elections.ward_results(df).iloc[0]
    assert got.ward_id == 30601001
    assert got.registered_voters == 200
    # votes cast: ward ballot 50+10+2+20+40 = 122, PR ballot 30+31+1+25+40 = 127; the larger counts
    assert got.turnout_pct == 63.5
    assert got.top_party == "PARTY B"  # PR ballot 71 of 126
    assert got.top_party_share_pct == round(100 * 71 / 126, 2)
    assert got.ward_winner == "PARTY A"  # 70 vs 50 on the ward ballot


def test_station_wards_and_merge():
    geo = {
        "features": [
            {
                "properties": {"PklWardID": 30601001},
                "geometry": {"type": "Polygon", "coordinates": [[[0, 0], [1, 0], [1, 1], [0, 1], [0, 0]]]},
            }
        ]
    }
    stations = pd.DataFrame(
        [
            {"id": "in", "lat": 0.5, "lon": 0.5},
            {"id": "out", "lat": 5.0, "lon": 5.0},
            {"id": "none", "lat": None, "lon": None},
        ]
    )
    wards = pd.DataFrame(
        [
            {
                "ward_id": 30601001,
                "registered_voters": 200,
                "turnout_pct": 63.5,
                "top_party": "PARTY B",
                "top_party_share_pct": 56.35,
                "ward_winner": "PARTY A",
            }
        ]
    )
    local = elections.local_rows(stations, 2026, wards, geo)
    assert local["station_id"].tolist() == ["in"]

    national = pd.DataFrame(
        [
            {
                "station_id": "in",
                "ward_id": 1,
                "year": 2024,
                "registered_voters": 9,
                "turnout_pct": 50.0,
                "top_party": "X",
                "top_party_share_pct": 60.0,
            }
        ]
    )
    merged = elections.merge(national, local)
    assert merged["year"].tolist() == [2024, 2026]
    assert merged["election"].tolist() == ["national", "local"]
    # re-running replaces the local rows for that year instead of duplicating them
    again = elections.merge(merged, local)
    assert len(again) == 2
