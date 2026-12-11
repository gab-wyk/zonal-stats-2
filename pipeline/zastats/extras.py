"""Schools, distances and municipal services/finances for each area's page.

Turns the optional canonical tables written by the ``schools``, ``access``,
``census-muni`` and ``munifinance`` steps into the small JSON blocks the site
shows. Every block is None when its table is missing, so the site still builds
before a step has run.
"""

from __future__ import annotations

import math
import re
from typing import Any

import pandas as pd

# A pass rate over fewer candidates says little; such areas are not ranked.
MIN_WROTE = 50
SCHOOLS_LISTED = 200
GOOD_PASS = 80.0

ACCESS_LABELS = {
    "rail": "Passenger train station",
    "hospital": "Hospital",
    "mall": "Shopping centre",
    "university": "University or college",
    "airport": "Airport",
    "beach": "Beach",
    "coast": "Coast",
}

SERVICES = {
    "piped_water": "Piped water in the home or yard",
    "flush_toilet": "Flush toilet",
    "electricity": "Electricity for lighting",
    "refuse_weekly": "Refuse removed weekly",
    "formal_dwelling": "Formal dwelling",
    "matric_plus": "Adults with at least matric",
    "higher": "Adults with a post-school qualification",
}


def _num(v: Any, digits: int = 1) -> float | None:
    if v is None or v is pd.NA or (isinstance(v, float) and math.isnan(v)):
        return None
    return round(float(v), digits)


def _int(v: Any) -> int | None:
    if v is None or v is pd.NA or (isinstance(v, float) and math.isnan(v)):
        return None
    return int(v)


def _pct_rank(values: pd.Series) -> pd.Series:
    valid = values.dropna()
    if len(valid) < 2:
        return pd.Series(dtype="float64")
    return ((valid.rank(method="min") - 1) * 100 / (len(valid) - 1)).round()


def schools_by_area(schools: pd.DataFrame | None) -> tuple[dict[str, Any], dict[str, Any] | None]:
    if schools is None or schools.empty:
        return {}, None
    s = schools.dropna(subset=["station_id"]).copy()
    s["no_fee"] = s["no_fee"].astype(str).str.lower().isin(["true", "1", "yes"])
    wrote = s.groupby("station_id")["nsc_wrote"].sum(min_count=1)
    passed = s.groupby("station_id")["nsc_passed"].sum(min_count=1)
    rate = (passed / wrote * 100).where(wrote >= MIN_WROTE)
    rate_pct = _pct_rank(rate)
    national = float(s["nsc_passed"].sum() / s["nsc_wrote"].sum() * 100) if s["nsc_wrote"].sum() else None
    out: dict[str, Any] = {}
    for sid, g in s.groupby("station_id"):
        phase = g["phase"].value_counts()
        nsc = g.dropna(subset=["nsc_wrote"])
        listed = g.sort_values(["nsc_wrote", "learners"], ascending=False, na_position="last").head(SCHOOLS_LISTED)
        out[str(sid)] = {
            "count": len(g),
            "primary": int(phase.get("primary", 0)),
            "secondary": int(phase.get("secondary", 0)),
            "combined": int(phase.get("combined", 0)),
            "independent": int((g["sector"] == "independent").sum()),
            "no_fee": int(g["no_fee"].sum()),
            "learners": _int(g["learners"].sum(min_count=1)),
            "matric": {
                "schools": len(nsc),
                "wrote": _int(wrote.get(sid)),
                "passed": _int(passed.get(sid)),
                "pct": _num(rate.get(sid)),
                "pct_rank": _int(rate_pct.get(sid)),
                "good": int((nsc["nsc_pct"] >= GOOD_PASS).sum()),
            }
            if len(nsc)
            else None,
            "list": [
                {
                    "name": str(r.name),
                    "phase": str(r.phase),
                    "sector": str(r.sector),
                    "quintile": _int(r.quintile),
                    "learners": _int(r.learners),
                    "pass_pct": _num(r.nsc_pct),
                    "wrote": _int(r.nsc_wrote),
                    "lon": _coord(getattr(r, "lon", None)),
                    "lat": _coord(getattr(r, "lat", None)),
                }
                for r in listed.itertuples(index=False)
            ],
        }
    meta = {
        "nsc_year": _int(schools["nsc_year"].max()) if "nsc_year" in schools else None,
        "fetched": str(schools["fetched"].max()) if "fetched" in schools else None,
        "national_pass": _num(national),
        "min_wrote": MIN_WROTE,
        "good_pass": GOOD_PASS,
        "source": "Department of Basic Education: schools masterlist and NSC school performance report",
        # Provinces where the DBE list gives most schools no location, so areas there cannot show schools.
        "unplaced_provinces": unplaced_provinces(schools),
    }
    return out, meta


# The first digit of a DBE EMIS number is the province.
EMIS_PROVINCE = {
    "1": "Western Cape",
    "2": "Eastern Cape",
    "3": "Northern Cape",
    "4": "Free State",
    "5": "KwaZulu-Natal",
    "6": "North West",
    "7": "Gauteng",
    "8": "Mpumalanga",
    "9": "Limpopo",
}


def unplaced_provinces(schools: pd.DataFrame, share: float = 0.5) -> list[str]:
    """Provinces where more than ``share`` of the listed schools have no area (no coordinates)."""
    prov = schools["emis"].astype(str).str[:1].map(EMIS_PROVINCE)
    miss = schools["station_id"].isna().groupby(prov).mean()
    return sorted(str(p) for p, v in miss.items() if v > share)


def _coord(v: Any) -> float | None:
    return _num(v, 5)


BEACH_COAST_SLACK_KM = 5


NOT_HOSPITAL = re.compile(
    r"\b(clinic|clinics|medical cent(re|er)|health( care)? cent(re|er)|helath cent(re|er)|community health|chc|"
    r"therapy|assessment|shop\w*|pharmacy|surgery|practice|day hospital)\b",
    re.IGNORECASE,
)
# Private hospital groups whose hospitals are named "clinic" or "medical centre": Mediclinic (also written
# "Medi Clinic", "Medi-clinic"), Life Healthcare ("Life Flora Clinic", "Life Carstenhof"), Netcare, and
# independents such as Arwyp Medical Centre (Kempton Park) and Carstenhof Clinic (Midrand).
IS_HOSPITAL = re.compile(
    r"hospital|medi[- ]?clinic|netcare|life healthcare|^life\b|\barwyp\b|\bcarstenhof\b|hospice",
    re.IGNORECASE,
)


def is_hospital_name(name: str) -> bool:
    """True unless the name says it is a clinic, health centre or similar (blank names stay: tagged hospitals)."""
    n = name.strip()
    if not n or IS_HOSPITAL.search(n) and not re.search(r"day hospital", n, re.IGNORECASE):
        return True
    return not NOT_HOSPITAL.search(n)


# Not where a resident goes for general care: left out of the fallback for the nearest hospital.
SPECIALIST = re.compile(r"hospice|psychiatric|mental|chest|\btb\b|tuberculosis|rehab|frail care", re.IGNORECASE)


def _haversine_km(lat1: Any, lon1: Any, lat2: Any, lon2: Any) -> Any:
    import numpy as np

    p1, p2 = np.radians(lat1), np.radians(lat2)
    dp, dl = p2 - p1, np.radians(lon2) - np.radians(lon1)
    a = np.sin(dp / 2) ** 2 + np.cos(p1) * np.cos(p2) * np.sin(dl / 2) ** 2
    return 6371.0 * 2 * np.arcsin(np.sqrt(a))


def nearest_named_hospitals(stations: pd.DataFrame | None, points: pd.DataFrame | None) -> dict[str, tuple[float, str]]:
    """For every station: the nearest health facility whose name says it is a hospital, straight line in km.

    Used when the nearest ``amenity=hospital`` in access.csv turns out to be a clinic: the next real
    hospital, from the same OpenStreetMap extract (amenity_points, health facilities named as hospitals).
    """
    if stations is None or points is None or points.empty:
        return {}
    h = points[points["category"] == "health"].drop_duplicates(["name", "lat", "lon"])
    named = h["name"].fillna("").astype(str)
    real = named.map(lambda n: bool(IS_HOSPITAL.search(n)) and is_hospital_name(n) and not SPECIALIST.search(n))
    h = h[named.str.strip().ne("") & real]
    if h.empty:
        return {}
    lat, lon = h["lat"].to_numpy(dtype=float), h["lon"].to_numpy(dtype=float)
    names = h["name"].astype(str).to_numpy()
    st = stations.set_index("id") if "id" in stations.columns else stations
    out: dict[str, tuple[float, str]] = {}
    for sid, r in st.iterrows():
        if pd.isna(r.get("lat")) or pd.isna(r.get("lon")):
            continue
        d = _haversine_km(float(r["lat"]), float(r["lon"]), lat, lon)
        i = int(d.argmin())
        out[str(sid)] = (round(float(d[i]), 1), str(names[i]))
    return out


def access_by_area(
    access: pd.DataFrame | None,
    stations: pd.DataFrame | None = None,
    points: pd.DataFrame | None = None,
) -> tuple[dict[str, Any], dict[str, Any] | None]:
    if access is None or access.empty:
        return {}, None
    out: dict[str, Any] = {}
    fallback: dict[str, tuple[float, str]] | None = None
    for r in access.to_dict("records"):
        items = []
        for k, label in ACCESS_LABELS.items():
            km = _num(r.get(f"{k}_km"))
            if km is None:
                continue
            # OpenStreetMap tags dam and river "beaches" inland (Hillbrow had one 0,8 km away): a beach
            # counts only when it is about as close as the sea itself.
            coast = _num(r.get("coast_km"))
            if k == "beach" and coast is not None and km < coast - BEACH_COAST_SLACK_KM:
                continue
            name = r.get(f"{k}_name")
            # OpenStreetMap tags some clinics and day-care centres as hospitals: "hospital" is said only of
            # a hospital, so a clinic-named one is dropped rather than shown as the nearest hospital.
            if k == "hospital" and isinstance(name, str) and not is_hospital_name(name):
                # ...and replaced by the nearest facility named as a hospital, when there is one.
                if fallback is None:
                    fallback = nearest_named_hospitals(stations, points)
                alt = fallback.get(str(r["station_id"]))
                if alt is None:
                    continue
                km, name = alt
            items.append({"key": k, "label": label, "km": km, "name": name if isinstance(name, str) else ""})
        out[str(r["station_id"])] = items
    meta = {
        "fetched": str(access["fetched"].max()) if "fetched" in access else None,
        "labels": ACCESS_LABELS,
        "license": "ODbL 1.0",
    }
    return out, meta


def _muni_percentile(values: pd.Series) -> pd.Series:
    """0-100: share of other councils with a lower value."""
    valid = values.dropna()
    if len(valid) < 2:
        return pd.Series(dtype="float64")
    return ((valid.rank(method="min") - 1) * 100 / (len(valid) - 1)).round()


def services_by_muni(census: pd.DataFrame | None) -> tuple[dict[str, Any], dict[str, Any] | None]:
    if census is None or census.empty:
        return {}, None
    census = census.copy()
    if "matric" in census and "higher" in census:
        census["matric_plus"] = census["matric"] + census["higher"]
        census["matric_plus_2011"] = census["matric_2011"] + census["higher_2011"]
    census = census.drop_duplicates("code")
    nat = {k: _num(census[k].median()) for k in SERVICES if k in census}
    # Where the council stands among all councils (each council counted once, not once per precinct).
    among = {k: _muni_percentile(census.set_index("code")[k]) for k in SERVICES if k in census}
    out: dict[str, Any] = {}
    for r in census.to_dict("records"):
        items = []
        for k, label in SERVICES.items():
            v = _num(r.get(k))
            if v is None:
                continue
            before = _num(r.get(f"{k}_2011"))
            items.append(
                {
                    "key": k,
                    "label": label,
                    "pct": v,
                    "pct_2011": before,
                    "median": nat.get(k),
                    "muni_pct": _int(among[k].get(r["code"])) if k in among else None,
                }
            )
        out[str(r["code"])] = items
    meta = {"year": 2022, "source": "Stats SA, Census 2022 Municipal factsheet", "labels": SERVICES}
    return out, meta


def finance_by_muni(fin: pd.DataFrame | None) -> tuple[dict[str, Any], dict[str, Any] | None]:
    if fin is None or fin.empty:
        return {}, None
    # Irregular/wasteful spending is not shown: the uifwexp cube mixes balances carried
    # forward with amounts incurred in the year, so a share of one year's spending misleads.
    from .munifinance import COLLECTION_RANGE, validate_collection

    # One row per council (the newest year), and no collection rate outside the credible range.
    fin = fin.sort_values(["code", "year"]).drop_duplicates("code", keep="last")
    fin = validate_collection(fin)
    med = {k: _num(fin[k].median()) for k in ("collection_rate", "cash_months")}
    among = {k: _muni_percentile(fin.set_index("code")[k]) for k in ("collection_rate", "cash_months")}
    out = {
        str(r["code"]): {
            "year": _int(r["year"]),
            "collection_rate": _num(r.get("collection_rate")),
            "collection_note": r.get("collection_note") or None,
            "cash_months": _num(r.get("cash_months")),
            # Percentile among councils, for "better than N% of councils" (never among precincts).
            "collection_rate_muni_pct": _int(among["collection_rate"].get(r["code"])),
            "cash_months_muni_pct": _int(among["cash_months"].get(r["code"])),
        }
        for r in fin.to_dict("records")
    }
    meta = {
        "median": med,
        "collection_range": list(COLLECTION_RANGE),
        "source": "Municipal Money (National Treasury), audited figures",
        "note": (
            f"Collection rates outside {COLLECTION_RANGE[0]:.0f}-{COLLECTION_RANGE[1]:.0f}% are left out: for those "
            "councils the published receipts and billing lines do not match up."
        ),
    }
    return out, meta
