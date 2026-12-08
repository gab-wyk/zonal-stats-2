"""Which areas can be rated per resident, and which cannot.

Three flags go into every station JSON and every row of ``index.json``:

``data_status``
    ``"no_data"``   SAPS publishes no full year with any recorded crime for the
                    station: every year is zero or missing (Weza, Koopmansfontein;
                    Tafalehashe, which has a few recent months but no full year).
                    Its crime is almost certainly recorded at another station.
    ``"too_small"`` fewer than ``POPULATION_FLOOR`` residents in Census 2022.
                    A handful of cases moves a per-resident rate by thousands, so
                    no rating, percentile or verdict is published.
    ``"ok"``        everything else.

``nonresidential``
    ``"port"``, ``"airport"``, ``"cbd"`` or ``"commercial"`` for precincts where
    far more people pass through than live, so crime per *resident* overstates
    what residents face. A curated list (``pipeline/curated/nonresidential.csv``)
    plus one rule: night-time light in the national top decile, a crime rate
    per resident in the top 5% and residential density below the national
    median. Otherwise ``None``.

``neighbour``
    For ``no_data`` areas, the nearest station (by its point) that has data:
    where the area's crime is probably recorded. Otherwise ``None``.
"""

from __future__ import annotations

import math
from pathlib import Path
from typing import Any

import pandas as pd

POPULATION_FLOOR = 2_000  # no rating, percentile or verdict below this
RANKING_FLOOR = 5_000  # rankings use a stricter floor (applied on the site)
KINDS = ("port", "airport", "cbd", "commercial")
CURATED = Path(__file__).resolve().parents[1] / "curated" / "nonresidential.csv"

# The rule for commercial nodes the curated list misses.
RULE_LIGHT_PCT = 90
RULE_RATE_PCT = 95
RULE_DENSITY_PCT = 50


def curated_nonresidential(path: Path = CURATED) -> dict[str, str]:
    if not path.exists():
        return {}
    df = pd.read_csv(path)
    bad = set(df["kind"]) - set(KINDS)
    if bad:
        raise ValueError(f"unknown non-residential kinds in {path.name}: {sorted(bad)}")
    return dict(zip(df["id"], df["kind"], strict=True))


def data_status(series: list[int | None], population: int | None) -> str:
    """``no_data`` when every full year is zero or missing; ``too_small`` below the floor."""
    if not any((v or 0) > 0 for v in series):
        return "no_data"
    if population is not None and population < POPULATION_FLOOR:
        return "too_small"
    return "ok"


def _pct(values: pd.Series) -> pd.Series:
    valid = values.dropna()
    if len(valid) < 2:
        return pd.Series(float("nan"), index=values.index)
    return (valid.rank(method="min") - 1).mul(100 / (len(valid) - 1)).reindex(values.index)


def nonresidential(
    ids: list[str],
    *,
    total: pd.Series,
    population: pd.Series,
    light_pct: pd.Series,
    density_pct: pd.Series,
    curated: dict[str, str] | None = None,
) -> dict[str, str | None]:
    """Curated kinds first; the light/crime/density rule marks other commercial nodes."""
    curated = curated_nonresidential() if curated is None else curated
    pop = population.reindex(ids).astype("float64")
    rated = pop >= POPULATION_FLOOR
    rate = (total.reindex(ids).astype("float64") / pop).where(rated)
    rate_pct = _pct(rate)
    out: dict[str, str | None] = {}
    for sid in ids:
        if sid in curated:
            out[sid] = curated[sid]
            continue
        lp, rp, dp = light_pct.get(sid), rate_pct.get(sid), density_pct.get(sid)
        hit = (
            lp is not None
            and rp is not None
            and dp is not None
            and not any(pd.isna(x) for x in (lp, rp, dp))
            and lp >= RULE_LIGHT_PCT
            and rp >= RULE_RATE_PCT
            and dp < RULE_DENSITY_PCT
        )
        out[sid] = "commercial" if hit else None
    return out


def _km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp, dl = p2 - p1, math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 6371.0 * 2 * math.asin(math.sqrt(a))


def nearest_with_data(
    status: dict[str, str], coords: dict[str, tuple[float | None, float | None]]
) -> dict[str, str | None]:
    """For each ``no_data`` area with a point, the closest station that has data."""
    have = [(s, *coords[s]) for s, st in status.items() if st != "no_data" and None not in coords.get(s, (None, None))]
    out: dict[str, str | None] = {}
    for sid, st in status.items():
        lat, lon = coords.get(sid, (None, None))
        if st != "no_data" or lat is None or lon is None:
            out[sid] = None
            continue
        best = min(have, key=lambda h: _km(lat, lon, h[1], h[2]), default=None)
        out[sid] = best[0] if best else None
    return out


def summary(status: dict[str, str], nonres: dict[str, str | None]) -> dict[str, Any]:
    return {
        "population_floor": POPULATION_FLOOR,
        "ranking_floor": RANKING_FLOOR,
        "status": {k: sum(1 for v in status.values() if v == k) for k in ("ok", "too_small", "no_data")},
        "nonresidential": {k: sorted(s for s, v in nonres.items() if v == k) for k in KINDS},
        "rule": (
            f"Curated list, plus any area with night-time light in the top {100 - RULE_LIGHT_PCT}%, crime per "
            f"resident in the top {100 - RULE_RATE_PCT}% and residential density below the national median."
        ),
    }
