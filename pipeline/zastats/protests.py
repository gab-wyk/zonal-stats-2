"""Protests reported in the news near each area, from the GDELT event database.

GDELT reads news from around the world every day and codes each reported event
(who did what, where). Its daily event files are free with no restrictions
beyond citing the GDELT Project. This step keeps events in South Africa
(``ActionGeo_CountryCode == "SF"``) coded as protests (CAMEO root code 14),
placed at a named town or suburb (``ActionGeo_Type == 4``; country- and
province-level events have no useful location).

One protest is often reported by many outlets, so events are collapsed to
"protest days": one per place per day. An area counts the protest days at
places within ``NEAR_KM`` of its main centre over the last 12 months, and the
12 months before for the change. Events GDELT could only place at a big city
(its centre point, see ``CITY_CENTRES``) are left out: counted, they made every
suburb near a city centre look like a protest hotspot. ``violent`` are days with a riot or violent
protest (CAMEO 145); ``service`` are days where a source's web address names
service delivery (a rough flag: most URLs carry the headline).

Caveats the site states: news coverage favours cities and big events, and
protests reported only as "in Johannesburg" are not counted for any area.

Writes ``data/canonical/protests.csv`` (per area) and keeps the filtered events
in ``data/raw/gdelt_sa_protests.csv`` so later runs only fetch new days.
"""

from __future__ import annotations

import io
import re
import zipfile
from datetime import UTC, date, datetime, timedelta
from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd

BASE = "http://data.gdeltproject.org/events/"
NEAR_KM = 5.0
# GDELT puts an event it can only place in "Johannesburg" or "Cape Town" on the city's
# centre point, which would pile every such protest onto the suburbs around it.
# Events at these names are left out of the per-area counts.
CITY_CENTRES = {
    "johannesburg",
    "cape town",
    "durban",
    "pretoria",
    "tshwane",
    "ekurhuleni",
    "ethekwini",
    "port elizabeth",
    "gqeberha",
    "nelson mandela bay",
    "east london",
    "buffalo city",
    "bloemfontein",
    "mangaung",
    "soweto",
    "gauteng",
}
DAYS = 365
SERVICE = re.compile(r"service[-_ ]?deliver|water|electricity|sewage|potholes|housing", re.I)
# GDELT 1.0 event columns (tab-separated, no header): the ones used here.
COLS = {
    "SQLDATE": 1,
    "EventCode": 26,
    "EventRootCode": 28,
    "NumArticles": 33,
    "ActionGeo_Type": 49,
    "ActionGeo_FullName": 50,
    "ActionGeo_CountryCode": 51,
    "ActionGeo_Lat": 53,
    "ActionGeo_Long": 54,
    "ActionGeo_FeatureID": 55,
    "SOURCEURL": 57,
}


def day_url(d: date) -> str:
    return f"{BASE}{d:%Y%m%d}.export.CSV.zip"


def parse_day(text: str) -> pd.DataFrame:
    """South African protest events at a named place, from one daily export file."""
    rows = []
    for line in text.splitlines():
        f = line.split("\t")
        if len(f) < 58:
            continue
        if f[COLS["ActionGeo_CountryCode"]] != "SF" or f[COLS["EventRootCode"]] != "14":
            continue
        if f[COLS["ActionGeo_Type"]] != "4" or not f[COLS["ActionGeo_Lat"]]:
            continue
        rows.append({k: f[i] for k, i in COLS.items()})
    df = pd.DataFrame(rows, columns=list(COLS))
    return df.rename(
        columns={
            "SQLDATE": "date",
            "EventCode": "code",
            "NumArticles": "articles",
            "ActionGeo_FullName": "place",
            "ActionGeo_Lat": "lat",
            "ActionGeo_Long": "lon",
            "ActionGeo_FeatureID": "feature",
            "SOURCEURL": "url",
        }
    ).drop(columns=["EventRootCode", "ActionGeo_Type", "ActionGeo_CountryCode"])


def is_city_centre(place: str) -> bool:
    return str(place).split(",")[0].strip().lower() in CITY_CENTRES


def protest_days(events: pd.DataFrame) -> pd.DataFrame:
    """One row per named place (not a city centre point) per day, with flags for violence and service delivery."""
    e = events[~events["place"].map(is_city_centre)].copy()
    e["violent"] = e["code"].astype(str).str.startswith("145")
    e["service"] = e["url"].fillna("").str.contains(SERVICE)
    e["lat"] = pd.to_numeric(e["lat"], errors="coerce")
    e["lon"] = pd.to_numeric(e["lon"], errors="coerce")
    g = e.dropna(subset=["lat", "lon"]).groupby(["date", "feature"], as_index=False)
    return g.agg(
        place=("place", "first"),
        lat=("lat", "first"),
        lon=("lon", "first"),
        violent=("violent", "any"),
        service=("service", "any"),
        reports=("url", "nunique"),
    )


def count_near(stations: pd.DataFrame, days: pd.DataFrame, km: float = NEAR_KM) -> pd.DataFrame:
    """Protest days within ``km`` of each area's main centre (all, violent, service)."""
    out = []
    plat = np.radians(days["lat"].to_numpy())
    plon = np.radians(days["lon"].to_numpy())
    for r in stations.itertuples(index=False):
        if pd.isna(r.lat) or pd.isna(r.lon):
            continue
        la, lo = np.radians(r.lat), np.radians(r.lon)
        a = np.sin((plat - la) / 2) ** 2 + np.cos(la) * np.cos(plat) * np.sin((plon - lo) / 2) ** 2
        near = 6371.0 * 2 * np.arcsin(np.sqrt(np.minimum(1.0, a))) <= km
        d = days[near]
        out.append(
            {
                "station_id": r.id,
                "days": int(d[["date", "feature"]].drop_duplicates().shape[0]),
                "violent": int(d["violent"].sum()),
                "service": int(d["service"].sum()),
                "places": "|".join(d["place"].str.split(",").str[0].value_counts().head(3).index),
            }
        )
    return pd.DataFrame(out)


def table(stations: pd.DataFrame, events: pd.DataFrame, end: date) -> pd.DataFrame:
    days = protest_days(events)
    days["day"] = pd.to_datetime(days["date"].astype(str), format="%Y%m%d").dt.date
    start = end - timedelta(days=DAYS)
    before = start - timedelta(days=DAYS)
    now = count_near(stations, days[(days["day"] > start) & (days["day"] <= end)])
    prev = count_near(stations, days[(days["day"] > before) & (days["day"] <= start)])
    out = now.merge(prev[["station_id", "days"]].rename(columns={"days": "days_prev"}), on="station_id", how="left")
    out["from"] = (start + timedelta(days=1)).isoformat()
    out["to"] = end.isoformat()
    return out


def fetch(raw_dir: Path, end: date, workers: int = 8) -> pd.DataFrame:  # pragma: no cover - network
    """Filtered events for the last two years, reusing what earlier runs saved."""
    from concurrent.futures import ThreadPoolExecutor

    import requests

    cache = raw_dir / "gdelt_sa_protests.csv"
    have = pd.read_csv(cache, dtype=str) if cache.exists() else pd.DataFrame(columns=list(COLS))
    done = set(have["date"].astype(str)) if len(have) else set()
    seen_path = raw_dir / "gdelt_days_done.txt"
    if seen_path.exists():
        done |= set(seen_path.read_text().split())
    want = [end - timedelta(days=i) for i in range(2 * DAYS + 1)]
    todo = [d for d in want if f"{d:%Y%m%d}" not in done]

    def one(d: date) -> tuple[str, pd.DataFrame | None]:
        for _ in range(3):
            try:
                r = requests.get(day_url(d), timeout=120)
                if r.status_code == 404:
                    return f"{d:%Y%m%d}", None
                r.raise_for_status()
                with zipfile.ZipFile(io.BytesIO(r.content)) as z:
                    text = z.read(z.namelist()[0]).decode("utf-8", "replace")
                return f"{d:%Y%m%d}", parse_day(text)
            except Exception:  # noqa: BLE001 - retry transient failures
                continue
        return f"{d:%Y%m%d}", None

    got, fetched_days = [], []
    with ThreadPoolExecutor(workers) as pool:
        for day, df in pool.map(one, todo):
            if df is not None:
                got.append(df)
                fetched_days.append(day)
    events = pd.concat([have, *got], ignore_index=True) if got else have
    raw_dir.mkdir(parents=True, exist_ok=True)
    events.to_csv(cache, index=False)
    seen_path.write_text("\n".join(sorted(done | set(fetched_days))))
    return events


def run(canonical_dir: Path, raw_dir: Path) -> dict[str, Any]:  # pragma: no cover - network
    end = datetime.now(UTC).date() - timedelta(days=1)
    events = fetch(raw_dir, end)
    stations = pd.read_csv(canonical_dir / "stations.csv")
    out = table(stations, events, end)
    out["fetched"] = datetime.now(UTC).date().isoformat()
    out.to_csv(canonical_dir / "protests.csv", index=False)
    return {
        "events": len(events),
        "areas_with_protests": int((out["days"] > 0).sum()),
        "median_days": float(out["days"].median()),
    }
