"""The suburb pilot: at most 50 suburb pages, chosen by a fixed rule (Sprint 2, phase-1 judge ruling).

People search for suburbs ("Bryanston"), not police precincts ("Randburg"). The Red Team's objection to the
5,600-page rollout (doorway pages: many near-identical pages that funnel to one scorecard) is met by:

- **At most 50 pages, at most one per precinct**, chosen mechanically, so the choice can be re-run and audited.
- **Something specific to the suburb on every page**, or no page: where the suburb sits in the precinct, the
  police stations nearest to it, the high schools nearest to it with their own published results, and the
  nearest clinic, pharmacy, food shop, library and park, all measured from the suburb's own point. A suburb
  without enough of that is dropped (``MIN_SPECIFIC``).
- **Honest about the crime figures**: the page says in its first sentence that they are for the whole police
  area. Where a suburb's name is mapped in two neighbouring precincts (Bryanston: Randburg and Sandton), the
  page names both.

The rule, in order (each step is a function below and is unit-tested):

1. **Candidates.** OpenStreetMap ``place=suburb`` points (and curated suburbs) inside a precinct's boundary.
2. **Clean names.** No digits, "Ext", "Extension", "Phase", "Section", "Zone", "Unit", "Block" or
   "Informal" (survey extensions and settlements, not the names people search).
3. **Distinct from every precinct.** The name is not equal to, inside, containing, or a spelling variant of
   (``SIMILAR``) any police precinct's name or former name: a search for it already lands on that precinct.
4. **Unambiguous.** No other place with the same name lies more than ``STRADDLE_KM`` away (Parktown is in
   Johannesburg and in Pretoria, Rosebank in Johannesburg and in Cape Town: neither gets a page). The same name
   within ``STRADDLE_KM`` in another precinct is the same suburb straddling a boundary: one page, both named.
5. **Well known.** At least ``MIN_NAMED`` distinct schools (Department of Basic Education list) and mapped
   amenities (OpenStreetMap) within ``NAMED_KM`` of the suburb's point carry its name ("Bryanston High School",
   "Bryanston Shopping Centre"; bus stops, named after streets, do not count; one school spelt two ways counts
   once): a name in everyday local use. It is counted on each point of a straddling
   suburb; the point with more names decides its precinct.
6. **Rated precinct.** The precinct has SAPS figures and enough residents to be rated.
7. **Specific content.** At least one high school within ``SCHOOL_KM`` and at least ``MIN_SPECIFIC`` of the
   amenity kinds within ``AMENITY_KM`` of the suburb's point.
8. **One per precinct**, the best known (most names), then the 50 best known overall (ties: the precinct with
   more residents, then the name).
"""

from __future__ import annotations

import math
import re
from difflib import SequenceMatcher
from typing import Any

import numpy as np
import pandas as pd

PILOT_MAX = 50
NAMED_KM = 3.0
MIN_NAMED = 4
STRADDLE_KM = 5.0
SCHOOL_KM = 5.0
AMENITY_KM = 3.0
MIN_SPECIFIC = 3
SCHOOLS_SHOWN = 6
SIMILAR = 0.85  # names this alike (difflib ratio) are spelling variants of one name

BAD_NAME = re.compile(r"\d|\b(ext|extension|phase|section|zone|unit|block|informal)\b", re.IGNORECASE)
# The amenity kinds a suburb page lists, nearest first, in this order.
KINDS = {
    "health": "Clinic or hospital",
    "pharmacies": "Pharmacy",
    "food": "Food shop",
    "libraries": "Library",
    "parks": "Park",
    "transport": "Bus or taxi stop",
}
BEARINGS = ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"]


def norm(name: str) -> str:
    """Lower case, letters and single spaces only: how a name is compared."""
    return " ".join(re.sub(r"[^a-z ]", " ", str(name).lower().replace("'", "")).split())


def slug(name: str) -> str:
    return norm(name).replace(" ", "-")


def km(lat: float, lon: float, lats: np.ndarray, lons: np.ndarray) -> np.ndarray:
    """Great-circle distance in km from one point to many."""
    la, lo = math.radians(lat), math.radians(lon)
    p, q = np.radians(lats), np.radians(lons)
    a = np.sin((p - la) / 2) ** 2 + math.cos(la) * np.cos(p) * np.sin((q - lo) / 2) ** 2
    return 6371.0 * 2 * np.arcsin(np.sqrt(np.minimum(1.0, a)))


def bearing(lat1: float, lon1: float, lat2: float, lon2: float) -> str:
    """Compass direction from point 1 to point 2, in eight words."""
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dl = math.radians(lon2 - lon1)
    y = math.sin(dl) * math.cos(p2)
    x = math.cos(p1) * math.sin(p2) - math.sin(p1) * math.cos(p2) * math.cos(dl)
    deg = (math.degrees(math.atan2(y, x)) + 360) % 360
    return BEARINGS[int((deg + 22.5) // 45) % 8]


def clean_name(name: str) -> bool:
    return bool(norm(name)) and not BAD_NAME.search(str(name))


def distinct_from_precincts(name: str, precinct_names: set[str]) -> bool:
    """Not equal to, inside, or containing any precinct name or former name (all already normalised)."""
    n = norm(name)
    # Spelling variants count as the same name (KwaZakhele, the suburb; KwaZakele, the precinct).
    return not any(
        n == p or (len(p) >= 4 and (p in n or n in p)) or SequenceMatcher(None, n, p).ratio() >= SIMILAR
        for p in precinct_names
    )


def named_count(name: str, lat: float, lon: float, names: pd.DataFrame) -> tuple[int, list[str]]:
    """Distinct names within NAMED_KM that carry `name` as a whole word, and a few of them."""
    near = names[km(lat, lon, names["lat"].to_numpy(), names["lon"].to_numpy()) <= NAMED_KM]
    pat = re.compile(r"\b" + re.escape(norm(name)) + r"\b")
    # The same school in the DBE list and in OpenStreetMap, spelt twice, counts once.
    seen: dict[str, str] = {}
    for n in near["name"]:
        if pat.search(norm(n)):
            seen.setdefault(norm(n), str(n))
    hits = sorted(seen.values())
    return len(hits), hits[:5]


def candidates(places: pd.DataFrame, precinct_names: set[str]) -> pd.DataFrame:
    """Steps 1-4: clean, distinct, unambiguous suburb points, each with the precincts its name straddles."""
    sub = places[
        (places["kind"] == "suburb")
        & (places["how"].fillna("inside") == "inside")
        & places["source"].isin(["osm", "curated"])
        & places["lat"].notna()
    ].copy()
    sub = sub[sub["name"].map(clean_name)]
    sub = sub[sub["name"].map(lambda n: distinct_from_precincts(n, precinct_names))]
    sub["key"] = sub["name"].map(norm)
    every = places[places["lat"].notna()].assign(key=places["name"].map(norm))
    keep, also = [], []
    for r in sub.itertuples():
        same = every[every["key"] == r.key]
        d = km(r.lat, r.lon, same["lat"].to_numpy(), same["lon"].to_numpy())
        if (d > STRADDLE_KM).any():
            keep.append(False)
            also.append([])
            continue
        keep.append(True)
        also.append(sorted(set(same.loc[d <= STRADDLE_KM, "station_id"]) - {r.station_id}))
    sub["also"] = also
    return sub[keep].reset_index(drop=True)


def nearest(lat: float, lon: float, pts: pd.DataFrame, n: int = 1, within: float | None = None) -> pd.DataFrame:
    if pts.empty:
        return pts.assign(km=[])
    d = km(lat, lon, pts["lat"].to_numpy(), pts["lon"].to_numpy())
    out = pts.assign(km=np.round(d, 1)).sort_values("km")
    if within is not None:
        out = out[out["km"] <= within]
    return out.head(n)


def specifics(
    lat: float,
    lon: float,
    schools: pd.DataFrame,
    amenities: pd.DataFrame,
    stations: pd.DataFrame,
) -> dict[str, Any]:
    """What a suburb page says about the suburb itself, all measured from its own point."""
    high = schools[schools["phase"].isin(["secondary", "combined"])]
    near_high = nearest(lat, lon, high, n=SCHOOLS_SHOWN, within=SCHOOL_KM)
    within3 = nearest(lat, lon, high, n=len(high), within=AMENITY_KM)
    am = []
    for key, label in KINDS.items():
        pts = amenities[(amenities["category"] == key) & amenities["name"].fillna("").str.strip().ne("")]
        hit = nearest(lat, lon, pts, within=AMENITY_KM)
        if len(hit):
            am.append({"key": key, "label": label, "name": str(hit.iloc[0]["name"]), "km": float(hit.iloc[0]["km"])})
    st = nearest(lat, lon, stations, n=3)
    return {
        "schools": [
            {
                "name": str(s.name),
                "km": float(s.km),
                "sector": str(s.sector),
                "phase": str(s.phase),
                "nsc_pct": None if pd.isna(s.nsc_pct) else round(float(s.nsc_pct), 1),
            }
            for s in near_high.itertuples()
        ],
        # The schools gate, on the suburb's own high schools: a pass rate is compared only when more than half
        # of them have a published NSC result (most independent schools write the IEB, which publishes none).
        "schools_near": {
            "high": len(within3),
            "rated": int(within3["nsc_pct"].notna().sum()),
            "km": AMENITY_KM,
        },
        "amenities": am,
        "stations": [{"id": str(s.id), "name": str(s.name), "km": float(s.km)} for s in st.itertuples()],
    }


def select(
    places: pd.DataFrame | None,
    schools: pd.DataFrame | None,
    amenities: pd.DataFrame | None,
    stations: pd.DataFrame,
    aliases: pd.DataFrame,
    rated: dict[str, bool],
    population: dict[str, int | None],
) -> list[dict[str, Any]]:
    """The pilot pages, best known first. Empty when the area tables are missing."""
    if places is None or schools is None or amenities is None or places.empty:
        return []
    st = stations.reset_index() if "id" not in stations.columns else stations
    st = st.dropna(subset=["lat", "lon"])
    precinct_names = {norm(n) for n in st["name"]} | {norm(a.replace("-", " ")) for a in aliases["alias"]}
    cands = candidates(places, precinct_names)
    # Bus and taxi stops are named after streets ("Rivonia Road"), not suburbs: they are no evidence of a name.
    named_places = amenities[amenities["category"] != "transport"]
    names = pd.concat(
        [schools[["name", "lat", "lon"]], named_places[["name", "lat", "lon"]]], ignore_index=True
    ).dropna()
    sch = schools.dropna(subset=["lat", "lon"])
    am = amenities.dropna(subset=["lat", "lon"])
    rows = []
    for r in cands.itertuples():
        if not rated.get(r.station_id):
            continue
        k, examples = named_count(r.name, r.lat, r.lon, names)
        rows.append({"row": r, "named": k, "examples": examples})
    # A straddling suburb: the point with more names decides its precinct (step 5); ties go to more residents.
    by_key: dict[str, dict[str, Any]] = {}
    for x in rows:
        key = x["row"].key
        best = by_key.get(key)
        rank = (x["named"], population.get(x["row"].station_id) or 0)
        if best is None or rank > (best["named"], population.get(best["row"].station_id) or 0):
            by_key[key] = x
    chosen = [x for x in by_key.values() if x["named"] >= MIN_NAMED]
    out = []
    for x in chosen:
        r = x["row"]
        spec = specifics(r.lat, r.lon, sch, am, st)
        if not spec["schools"] or len(spec["amenities"]) < MIN_SPECIFIC:
            continue
        home = st[st["id"] == r.station_id].iloc[0]
        d = float(km(float(home.lat), float(home.lon), np.array([r.lat]), np.array([r.lon]))[0])
        out.append(
            {
                "slug": slug(r.name),
                "name": str(r.name),
                "station_id": str(r.station_id),
                "also": [s for s in r.also if rated.get(s) is not None],
                "lat": round(float(r.lat), 5),
                "lon": round(float(r.lon), 5),
                "named": x["named"],
                "named_examples": x["examples"],
                "position": {
                    "km": round(d, 1),
                    "bearing": bearing(float(home.lat), float(home.lon), float(r.lat), float(r.lon)),
                },
                **spec,
            }
        )
    out.sort(key=lambda p: (-p["named"], -(population.get(p["station_id"]) or 0), p["name"]))
    one_each: list[dict[str, Any]] = []
    seen: set[str] = set()
    for p in out:
        if p["station_id"] in seen:
            continue
        seen.add(p["station_id"])
        one_each.append(p)
    return one_each[:PILOT_MAX]
