"""Clinics near each area, and the public clinics open 24 hours in its municipality.

Clinics come from OpenStreetMap (the same Geofabrik extract as the other OSM
steps): ``amenity=clinic`` or ``healthcare=clinic``. OSM has only part of
South Africa's ~3,500 public clinics, plus private medical rooms, so the site
words these as "mapped clinics".

The National Department of Health lists the clinics and community health
centres open 24 hours (a PDF of about 420 names by province, district and
municipality, without coordinates). Matching those names to OSM points found
only about 20, so instead each 24-hour facility is given its municipality's
code and an area lists the 24-hour clinics in its municipality (or metro).

The Ideal Clinic status of each facility is not public (the Ideal Clinic site
shows it only to logged-in health managers), so it is not used.

Data © OpenStreetMap contributors, ODbL 1.0; Department of Health list.
Writes ``data/canonical/clinics.csv``.
"""

from __future__ import annotations

import re
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd

NEAR_KM = 5.0
LIST_URLS = [
    "https://www.health.gov.za/wp-content/uploads/2026/07/CLINICS-AND-PHCs-OPENED-24-HOURS.pdf",
]
PROVINCES = (
    "Eastern Cape",
    "Free State",
    "Gauteng",
    "KwaZulu-Natal",
    "Limpopo",
    "Mpumalanga",
    "North West",
    "Northern Cape",
    "Western Cape",
)
ROW = re.compile(
    r"^\s*\d+\.\s+(" + "|".join(re.escape(p) for p in PROVINCES) + r")\s{2,}(.+?)\s{2,}(.+?)\s{2,}(.+?)\s*$"
)
DROP_WORDS = re.compile(
    r"\b(clinic|clinics|chc|cdc|chcs|community|health|healthcare|centre|center|day|hosp|hospital|gateway|"
    r"satellite|mobile|primary|care|phc|the|of)\b"
)


def norm(name: str) -> str:
    """A facility name reduced to the words that tell it apart."""
    n = name.lower().replace("&", " ")
    n = re.sub(r"\(.*?\)", " ", n)
    n = re.sub(r"[^a-z0-9 ]", " ", n)
    n = DROP_WORDS.sub(" ", n)
    n = re.sub(r"\bext(ension)?\b", "x", n)
    return " ".join(n.split())


def parse_list(text: str) -> pd.DataFrame:
    """Rows of the 24-hour list: province, district, sub-district, facility name."""
    rows = []
    for line in text.splitlines():
        m = ROW.match(line)
        if m:
            rows.append(dict(zip(("province", "district", "subdistrict", "name"), m.groups(), strict=True)))
    df = pd.DataFrame(rows, columns=["province", "district", "subdistrict", "name"])
    df["key"] = df["name"].map(norm)
    return df


# COVID-19 testing sites, drive-throughs and pathology labs are tagged as clinics in OpenStreetMap, but nobody
# can walk in to be treated: never counted or named as a clinic (Sandton's "nearest clinic" was one).
TEST_SITE = re.compile(
    r"covid|corona|testing|test site|drive[- ]?thr|lancet|labor?atories|pathcare|ampath|path lab|vaccination site",
    re.IGNORECASE,
)


def is_test_site(name: str | None) -> bool:
    return bool(name) and bool(TEST_SITE.search(str(name)))


GENERIC = {"", "clinic", "health care", "healthcare", "medical centre", "medical center", "doctor", "doctors"}

METROS = {
    "Johannesburg MM": "JHB",
    "Tshwane MM": "TSH",
    "Ekurhuleni MM": "EKU",
    "eThekwini MM": "ETH",
    "Cape Town MM": "CPT",
    "Mangaung MM": "MAN",
    "Nelson Mandela Bay MM": "NMA",
    "NM Bay MM": "NMA",
    "Buffalo City MM": "BUF",
}
# Short municipality names in the Department of Health list (province, name) -> code.
LIST_ALIASES = {
    ("Limpopo", "Fetakgomo-Gr Tubatse LM"): "LIM476",
    ("Mpumalanga", "Chief Albert Luthuli LM"): "MP301",
    ("North West", "R Moiloa LM"): "NW385",
    ("Limpopo", "E Motsoaledi LM"): "LIM472",
    ("Mpumalanga", "Dr JS Moroka LM"): "MP316",
    ("KwaZulu-Natal", "uMfolozi LM"): "KZN281",
    ("Mpumalanga", "Emalahleni LM"): "MP312",
    ("Eastern Cape", "Emalahleni LM"): "EC136",
    ("KwaZulu-Natal", "Dr N Dlamini Zuma LM"): "KZN436",
    ("North West", "Mahikeng LM"): "NW383",
    ("Eastern Cape", "Dr B Naudé LM"): "EC101",
}


def is_clinic(tags: dict[str, str]) -> bool:
    return tags.get("amenity") == "clinic" or tags.get("healthcare") == "clinic"


def list_codes(listed: pd.DataFrame, munis: pd.DataFrame) -> pd.Series:
    """Municipality code for each 24-hour facility (metro from the district, else the local municipality)."""
    from .water_quality import norm as muni_norm

    by_name: dict[str, set[str]] = {}
    for r in munis.itertuples(index=False):
        by_name.setdefault(muni_norm(str(r.name)), set()).add(str(r.code))
    out = []
    for r in listed.itertuples(index=False):
        if r.district in METROS:
            out.append(METROS[r.district])
            continue
        if (r.province, r.subdistrict) in LIST_ALIASES:
            out.append(LIST_ALIASES[(r.province, r.subdistrict)])
            continue
        key = muni_norm(re.sub(r"\bGr\b", "Greater", r.subdistrict))
        codes = by_name.get(key, set())
        out.append(next(iter(codes)) if len(codes) == 1 else None)
    return pd.Series(out, index=listed.index, dtype="object")


def nearest(lat: float, lon: float, pts: pd.DataFrame) -> tuple[float | None, str | None]:
    if pts.empty or pd.isna(lat):
        return None, None
    plat, plon = np.radians(pts["lat"].to_numpy()), np.radians(pts["lon"].to_numpy())
    la, lo = np.radians(lat), np.radians(lon)
    a = np.sin((plat - la) / 2) ** 2 + np.cos(la) * np.cos(plat) * np.sin((plon - lo) / 2) ** 2
    d = 6371.0 * 2 * np.arcsin(np.sqrt(np.minimum(1.0, a)))
    i = int(np.argmin(d))
    return round(float(d[i]), 1), str(pts.iloc[i]["name"]) or None


def table(clinics: pd.DataFrame, stations: pd.DataFrame) -> pd.DataFrame:
    clinics = clinics[~clinics["name"].fillna("").map(is_test_site)]
    named = clinics[~clinics["name"].fillna("").str.strip().str.lower().isin(GENERIC)]
    rows = []
    inside = clinics.groupby("station_id").size()
    for r in stations.itertuples(index=False):
        km, name = nearest(r.lat, r.lon, named)
        if pd.isna(r.lat):
            near = 0
        else:
            plat, plon = np.radians(clinics["lat"].to_numpy()), np.radians(clinics["lon"].to_numpy())
            la, lo = np.radians(r.lat), np.radians(r.lon)
            a = np.sin((plat - la) / 2) ** 2 + np.cos(la) * np.cos(plat) * np.sin((plon - lo) / 2) ** 2
            near = int((6371.0 * 2 * np.arcsin(np.sqrt(np.minimum(1.0, a))) <= NEAR_KM).sum())
        rows.append(
            {
                "station_id": r.id,
                "clinics_in_area": int(inside.get(r.id, 0)),
                "clinics_near": near,
                "nearest_name": name,
                "nearest_km": km,
            }
        )
    return pd.DataFrame(rows)


def read_pbf(path: Path) -> pd.DataFrame:  # pragma: no cover - needs the extract
    import osmium

    out: list[dict[str, Any]] = []

    class Handler(osmium.SimpleHandler):
        def node(self, n):
            if n.tags and is_clinic(dict(n.tags)) and n.location.valid():
                t = dict(n.tags)
                out.append(
                    {
                        "name": t.get("name", ""),
                        "hours": t.get("opening_hours", ""),
                        "lat": n.location.lat,
                        "lon": n.location.lon,
                    }
                )

        def way(self, w):
            t = dict(w.tags)
            if not is_clinic(t):
                return
            locs = [(nd.lat, nd.lon) for nd in w.nodes if nd.location.valid()]
            if locs:
                out.append(
                    {
                        "name": t.get("name", ""),
                        "hours": t.get("opening_hours", ""),
                        "lat": sum(p[0] for p in locs) / len(locs),
                        "lon": sum(p[1] for p in locs) / len(locs),
                    }
                )

    Handler().apply_file(str(path), locations=True, idx="flex_mem")
    return pd.DataFrame(out, columns=["name", "hours", "lat", "lon"])


def _pdf_text(path: Path) -> str:  # pragma: no cover - needs the PDF
    """Layout text: poppler's pdftotext when installed (keeps columns apart best), else pdfplumber."""
    import shutil
    import subprocess

    if shutil.which("pdftotext"):
        return subprocess.run(["pdftotext", "-layout", str(path), "-"], capture_output=True, text=True).stdout
    import pdfplumber

    with pdfplumber.open(path) as pdf:
        return "\n".join(p.extract_text(layout=True) or "" for p in pdf.pages)


def read_list(raw_dir: Path) -> pd.DataFrame:  # pragma: no cover - network
    import requests

    for url in LIST_URLS:
        try:
            r = requests.get(url, timeout=120, headers={"User-Agent": "za-stats data pipeline"})
            r.raise_for_status()
        except Exception as exc:  # noqa: BLE001
            print(f"24-hour list not fetched from {url}: {exc}")
            continue
        dest = raw_dir / "clinics_24h.pdf"
        dest.write_bytes(r.content)
        text = _pdf_text(dest)
        df = parse_list(text)
        if len(df):
            return df
    return pd.DataFrame(columns=["province", "district", "subdistrict", "name", "key"])


def run(canonical_dir: Path, raw_dir: Path) -> dict[str, Any]:  # pragma: no cover - network
    import json

    from .amenities import download
    from .places import _inside

    pbf = raw_dir / "south-africa-latest.osm.pbf"
    if not pbf.exists():
        pbf = download(raw_dir)
    clinics = read_pbf(pbf)
    fc = json.loads((canonical_dir / "areas.geojson").read_text())
    stations = pd.read_csv(canonical_dir / "stations.csv")
    clinics = _inside(clinics, fc)
    listed = read_list(raw_dir)
    munis = pd.read_csv(canonical_dir / "municipal_audit.csv")[["code", "name"]].drop_duplicates("code")
    listed["code"] = list_codes(listed, munis)
    listed.drop(columns=["key"]).to_csv(canonical_dir / "clinics_24h.csv", index=False)
    out = table(clinics, stations)
    out["fetched"] = datetime.now(UTC).date().isoformat()
    out.to_csv(canonical_dir / "clinics.csv", index=False)
    return {
        "osm_clinics": len(clinics),
        "list_24h": len(listed),
        "list_with_code": int(listed["code"].notna().sum()),
    }
