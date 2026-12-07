"""Driving time from each area to the nearest big job centre, on OpenStreetMap roads.

Routes are worked out by OSRM (open-source routing) on the same Geofabrik
South Africa extract the other OSM steps use, from the area's main centre to
each place in ``HUBS``: the main business districts of the metros and the
regional cities. Times are for an empty road at the speed limits OSRM assumes
for each road type; rush hour in the metros is often 1.5 to 2 times longer,
which the site says.

The workflow starts an OSRM server first (see area-data.yml) and passes its
address in ``OSRM_URL``; nothing here downloads or builds the road graph.

Data © OpenStreetMap contributors, ODbL 1.0. Writes ``data/canonical/commute.csv``.
"""

from __future__ import annotations

import os
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

import pandas as pd

# (name, lat, lon): central business districts and the biggest office nodes.
HUBS: list[tuple[str, float, float]] = [
    ("Johannesburg CBD", -26.2044, 28.0456),
    ("Sandton", -26.1076, 28.0567),
    ("Rosebank", -26.1458, 28.0417),
    ("Midrand", -25.9992, 28.1263),
    ("Pretoria CBD", -25.7461, 28.1881),
    ("Menlyn", -25.7825, 28.2757),
    ("Centurion", -25.8603, 28.1894),
    ("Germiston", -26.2187, 28.1676),
    ("Cape Town CBD", -33.9249, 18.4241),
    ("Century City", -33.8923, 18.5115),
    ("Bellville", -33.8740, 18.6326),
    ("Claremont", -33.9810, 18.4650),
    ("Stellenbosch", -33.9346, 18.8668),
    ("Durban CBD", -29.8587, 31.0218),
    ("Umhlanga", -29.7270, 31.0710),
    ("Pinetown", -29.8170, 30.8570),
    ("Pietermaritzburg", -29.6006, 30.3794),
    ("Richards Bay", -28.7807, 32.0383),
    ("Gqeberha CBD", -33.9608, 25.6022),
    ("East London", -33.0153, 27.9116),
    ("Mthatha", -31.5889, 28.7844),
    ("Bloemfontein", -29.1183, 26.2140),
    ("Rustenburg", -25.6676, 27.2421),
    ("Mahikeng", -25.8560, 25.6403),
    ("Polokwane", -23.9045, 29.4689),
    ("Mbombela", -25.4753, 30.9694),
    ("eMalahleni", -25.8713, 29.2332),
    ("Kimberley", -28.7282, 24.7499),
    ("Upington", -28.4478, 21.2561),
    ("George", -33.9630, 22.4617),
]
BATCH = 100


def best(durations: list[list[float | None]], distances: list[list[float | None]]) -> list[dict[str, Any]]:
    """Fastest hub for each source row of an OSRM table answer."""
    out = []
    for dur, dist in zip(durations, distances, strict=True):
        pairs = [(d, i) for i, d in enumerate(dur) if d is not None]
        if not pairs:
            out.append({"hub": None, "hub_min": None, "hub_km": None})
            continue
        d, i = min(pairs)
        out.append(
            {
                "hub": HUBS[i][0],
                "hub_min": round(d / 60),
                "hub_km": round(dist[i] / 1000, 1) if dist[i] is not None else None,
            }
        )
    return out


def run(canonical_dir: Path, raw_dir: Path) -> dict[str, Any]:  # pragma: no cover - network
    import requests

    base = os.environ.get("OSRM_URL", "http://localhost:5000").rstrip("/")
    st = pd.read_csv(canonical_dir / "stations.csv").dropna(subset=["lat", "lon"]).reset_index(drop=True)
    hubs = ";".join(f"{lon},{lat}" for _, lat, lon in HUBS)
    rows: list[dict[str, Any]] = []
    for start in range(0, len(st), BATCH):
        part = st.iloc[start : start + BATCH]
        src = ";".join(f"{r.lon},{r.lat}" for r in part.itertuples(index=False))
        n = len(part)
        q = {
            "sources": ";".join(str(i) for i in range(n)),
            "destinations": ";".join(str(n + i) for i in range(len(HUBS))),
            "annotations": "duration,distance",
        }
        r = requests.get(f"{base}/table/v1/driving/{src};{hubs}", params=q, timeout=600)
        r.raise_for_status()
        j = r.json()
        for sid, b in zip(part["id"], best(j["durations"], j["distances"]), strict=True):
            rows.append({"station_id": sid, **b})
    out = pd.DataFrame(rows)
    out["fetched"] = datetime.now(UTC).date().isoformat()
    out.to_csv(canonical_dir / "commute.csv", index=False)
    return {"areas": len(out), "median_min": float(out["hub_min"].median())}
