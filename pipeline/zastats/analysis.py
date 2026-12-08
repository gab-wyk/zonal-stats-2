"""Statistical analysis of every precinct against the rest of the country.

Where ``build.py`` reports what was recorded, this module asks what it means:

* **Rates per resident.** Counts divided by the Census 2022 population of
  the precinct, with exact Poisson confidence intervals. Small populations make
  raw rates jumpy, so rankings use empirical Bayes rates (Marshall 1991): each
  rate is pulled towards the national rate in proportion to how little
  evidence its population gives.
* **Expected crime.** A negative binomial regression per crime type explains
  counts from population (offset), density, night-time light, lit land,
  amenities per resident and province. An area's actual count is then placed
  in the model's predictive distribution, so "well above expected" means a
  count the model would see less than one time in ten.
* **Peer areas.** The ten areas nationally most alike on those same
  characteristics, and where this area's rates fall among them.
* **Trends.** Theil-Sen slope and Mann-Kendall test over the last ten full
  years, against the national slope; and the last twelve months against the
  twelve before, judged against how much stations typically move.
* **Spatial clusters.** Local Moran's I on log rates over neighbouring
  precincts, with conditional permutation tests: hotspots, cold spots and
  outliers.
* **Crime mix.** Location quotients: each category's share of the area's crime
  against its share nationally.
* **National findings.** Correlations, model effects, concentration of crime
  among residents, seasonality, global spatial autocorrelation.

Every figure is computed here, once; pages only render.
"""

from __future__ import annotations

import math
import warnings
from collections.abc import Callable
from typing import Any

import numpy as np
import pandas as pd
from scipy import stats

from . import config

# Crime types analysed in depth. Drug-related crime is left out: it measures
# police activity (arrests at roadblocks and raids), not victimisation.
KEYS: list[str] = [
    config.TOTAL,
    "murder",
    "rape",
    "assault-gbh",
    "robbery-aggravating",
    "carjacking",
    "burglary-residential",
    "theft-from-motor-vehicle",
]
SHORT: dict[str, str] = {
    config.TOTAL: "Serious crime",
    "murder": "Murder",
    "rape": "Rape",
    "assault-gbh": "Serious assault",
    "robbery-aggravating": "Armed robbery",
    "carjacking": "Carjacking",
    "burglary-residential": "Home burglary",
    "theft-from-motor-vehicle": "Theft from cars",
    "attempted-murder": "Attempted murder",
    "common-robbery": "Common robbery",
    "common-assault": "Common assault",
    "sexual-offences": "Sexual offences",
    "arson": "Arson",
    "malicious-damage": "Malicious damage",
    "burglary-non-residential": "Business burglary",
    "theft-motor-vehicle": "Car theft",
    "stock-theft": "Stock theft",
    "other-theft": "Other theft",
    "commercial-crime": "Commercial crime",
    "shoplifting": "Shoplifting",
}
# The 17 community-reported serious crimes, which add up to the total.
MIX_KEYS: list[str] = [
    "murder",
    "attempted-murder",
    "robbery-aggravating",
    "common-robbery",
    "sexual-offences",
    "assault-gbh",
    "common-assault",
    "arson",
    "malicious-damage",
    "burglary-non-residential",
    "burglary-residential",
    "theft-motor-vehicle",
    "theft-from-motor-vehicle",
    "stock-theft",
    "other-theft",
    "commercial-crime",
    "shoplifting",
]
FACTORS: list[dict[str, str]] = [
    {"key": "log_density", "label": "Population density", "unit": "people per km², log"},
    {"key": "light", "label": "Night-time light", "unit": "mean radiance within 5 km, log"},
    {"key": "lit_share", "label": "Lit land near the main centre", "unit": "share of land lit within 1 km"},
    {"key": "amenities_pc", "label": "Amenities per resident", "unit": "mapped places per 10,000 people, log"},
]
CORR_FACTORS: list[dict[str, str]] = [
    {"key": "population", "label": "Residents"},
    {"key": "density", "label": "Population density"},
    {"key": "light", "label": "Night-time light"},
    {"key": "lit_share", "label": "Lit land near the main centre"},
    {"key": "amenities_pc", "label": "Amenities per resident"},
    {"key": "food_pc", "label": "Food shops per resident"},
    {"key": "transport_pc", "label": "Transport stops per resident"},
    {"key": "turnout", "label": "Voter turnout (2024)"},
]
PER = 100_000
PEERS = 10
TREND_YEARS = 10
PERMUTATIONS = 999
ALPHA = 0.05
EXPECTED_BAND = 0.10  # outside the model's central 80%: "well above/below expected"
SEED = 20261206


# --------------------------------------------------------------------------- helpers


def _r(value: Any, digits: int = 1) -> float | None:
    if value is None:
        return None
    try:
        f = float(value)
    except (TypeError, ValueError):
        return None
    if math.isnan(f) or math.isinf(f):
        return None
    return round(f, digits)


def _fmt(value: float, digits: int = 0) -> str:
    """South African style, as the site's Intl en-ZA formatting: 12 345,6."""
    text = f"{value:,.{digits}f}"
    return text.replace(",", "\u00a0").replace(".", ",")


def _ordinal(n: int) -> str:
    suffix = "th" if 10 <= n % 100 <= 20 else {1: "st", 2: "nd", 3: "rd"}.get(n % 10, "th")
    return f"{n}{suffix}"


def percentile(values: pd.Series) -> pd.Series:
    """0-100: share of other areas with a strictly lower value."""
    valid = values.dropna()
    if len(valid) < 2:
        return pd.Series(np.nan, index=values.index)
    lower = valid.rank(method="min") - 1
    return (lower * 100 / (len(valid) - 1)).round().reindex(values.index)


def poisson_ci(count: float, exposure: float, level: float = 0.95) -> tuple[float, float]:
    """Exact (Garwood) interval for a Poisson rate, per ``PER`` people."""
    a = (1 - level) / 2
    lo = 0.0 if count == 0 else stats.chi2.ppf(a, 2 * count) / 2
    hi = stats.chi2.ppf(1 - a, 2 * count + 2) / 2
    return lo / exposure * PER, hi / exposure * PER


def eb_rates(counts: pd.Series, pop: pd.Series) -> pd.Series:
    """Global empirical Bayes rates per ``PER`` (Marshall's method of moments)."""
    ok = counts.notna() & pop.notna() & (pop > 0)
    y, n = counts[ok].astype(float), pop[ok].astype(float)
    m = y.sum() / n.sum()
    r = y / n
    s2 = (n * (r - m) ** 2).sum() / n.sum()
    a = max(s2 - m / n.mean(), 0.0)
    w = a / (a + m / n) if a > 0 else pd.Series(0.0, index=n.index)
    return ((w * r + (1 - w) * m) * PER).reindex(counts.index)


# --------------------------------------------------------------------------- inputs


def features(
    stations: pd.DataFrame,
    profile: dict[str, Any],
    lights: dict[str, dict[str, Any]],
    turnout: pd.Series,
) -> pd.DataFrame:
    """One row per station: the area characteristics the analysis uses."""
    rows = []
    has_amen = bool(profile.get("amenities"))
    for sid in stations.index:
        area = profile["area"].get(sid) or {}
        lt = lights.get(sid) or {}
        am = profile["amenities"].get(sid)
        counts = {c["key"]: c["in_area"] for c in am["counts"]} if am else {}
        rows.append(
            {
                "id": sid,
                "population": area.get("population"),
                "area_km2": area.get("area_km2"),
                "density": area.get("density"),
                "light_raw": lt.get("mean_5km"),
                "lit_share": lt.get("lit_share_1km"),
                "amenities": sum(counts.values()) if am else (0 if has_amen else None),
                "food": counts.get("food", 0) if has_amen else None,
                "transport": counts.get("transport", 0) if has_amen else None,
                "turnout": turnout.get(sid),
            }
        )
    f = pd.DataFrame(rows).set_index("id").astype("float64")
    f["province"] = stations["province"]
    pop = f["population"].where(f["population"] > 0)
    f["log_density"] = np.log1p(f["density"])
    f["light"] = np.log1p(f["light_raw"])
    f["amenities_pc"] = np.log1p(f["amenities"] / pop * 10_000)
    f["food_pc"] = f["food"] / pop * 10_000
    f["transport_pc"] = f["transport"] / pop * 10_000
    f["log_pop"] = np.log(pop)
    return f


# --------------------------------------------------------------------------- models


def fit_expected(y: pd.Series, f: pd.DataFrame) -> dict[str, Any] | None:
    """Negative binomial (NB2) regression of counts on area characteristics.

    Returns expected counts, predictive tail probabilities, effects per
    standard deviation of each factor and a goodness-of-fit summary.
    """
    import statsmodels.api as sm

    cols = [c["key"] for c in FACTORS]
    data = pd.concat([y.rename("y"), f[[*cols, "log_pop", "province"]]], axis=1).dropna()
    if len(data) < 50:
        return None
    sd = data[cols].std()
    z = (data[cols] - data[cols].mean()) / sd
    prov = pd.get_dummies(data["province"], drop_first=True, dtype=float)
    x = sm.add_constant(pd.concat([z, prov], axis=1))
    with warnings.catch_warnings():
        warnings.simplefilter("ignore")
        try:
            model = sm.NegativeBinomial(data["y"], x, offset=data["log_pop"]).fit(disp=0, maxiter=300)
            alpha = float(model.params["alpha"])
            beta = model.params.drop("alpha")
            ci = model.conf_int().drop("alpha")
            pvals = model.pvalues.drop("alpha")
        except Exception:  # pragma: no cover - fall back on a Poisson GLM
            model = sm.GLM(data["y"], x, family=sm.families.Poisson(), offset=data["log_pop"]).fit()
            alpha, beta, ci, pvals = 0.0, model.params, model.conf_int(), model.pvalues
    mu = np.exp(x.values @ beta.values + data["log_pop"].values)
    yv = data["y"].values
    if alpha > 0:
        n = 1 / alpha
        p = n / (n + mu)
        cdf_below = stats.nbinom.cdf(yv - 1, n, p)  # P(Y < y)
        cdf_at = stats.nbinom.cdf(yv, n, p)  # P(Y <= y)
    else:
        cdf_below, cdf_at = stats.poisson.cdf(yv - 1, mu), stats.poisson.cdf(yv, mu)
    pos = yv > 0
    obs_rate = np.log(yv[pos] / np.exp(data["log_pop"].values[pos]))
    fit_rate = np.log(mu[pos] / np.exp(data["log_pop"].values[pos]))
    r2 = float(np.corrcoef(obs_rate, fit_rate)[0, 1] ** 2) if pos.sum() > 10 else None
    effects = [
        {
            "key": c,
            "irr": _r(math.exp(beta[c]), 3),
            "lo": _r(math.exp(ci.loc[c, 0]), 3),
            "hi": _r(math.exp(ci.loc[c, 1]), 3),
            "p": _r(pvals[c], 4),
            "sd": _r(sd[c], 3),
        }
        for c in cols
    ]
    return {
        "expected": pd.Series(mu, index=data.index),
        "p_high": pd.Series(1 - cdf_below, index=data.index),  # P(Y >= y)
        "p_low": pd.Series(cdf_at, index=data.index),  # P(Y <= y)
        "summary": {"n": len(data), "alpha": _r(alpha, 3), "r2_log_rate": _r(r2, 3), "effects": effects},
    }


def expected_label(p_high: float, p_low: float) -> str:
    if p_high < EXPECTED_BAND:
        return "above"
    if p_low < EXPECTED_BAND:
        return "below"
    return "in-line"


# --------------------------------------------------------------------------- peers


def peer_groups(f: pd.DataFrame, k: int = PEERS) -> dict[str, list[tuple[str, float]]]:
    """The k areas closest on standardised characteristics (Euclidean)."""
    cols = ["log_pop", "log_density", "light", "lit_share", "amenities_pc"]
    data = f[cols].dropna()
    z = ((data - data.mean()) / data.std()).values
    ids = data.index.tolist()
    d2 = ((z[:, None, :] - z[None, :, :]) ** 2).sum(axis=2)
    np.fill_diagonal(d2, np.inf)
    nearest = np.argsort(d2, axis=1)[:, :k]
    return {ids[i]: [(ids[j], float(math.sqrt(d2[i, j]))) for j in nearest[i]] for i in range(len(ids))}


# --------------------------------------------------------------------------- trends


def trend(values: list[float | None], years: list[str]) -> dict[str, Any] | None:
    """Theil-Sen slope (% of the median per year) and Mann-Kendall p-value."""
    pts = [(i, v) for i, v in enumerate(values) if v is not None and not math.isnan(v)]
    if len(pts) < 6:
        return None
    x = np.array([p[0] for p in pts], dtype=float)
    y = np.array([p[1] for p in pts], dtype=float)
    med = float(np.median(y))
    if med <= 0 or np.all(y == y[0]):
        return None
    slope = stats.theilslopes(y, x)[0]
    tau, p = stats.kendalltau(x, y)
    return {
        "slope_pct": _r(slope / med * 100, 1),
        "tau": _r(tau, 3),
        "p": _r(p, 4),
        "from": years[int(x[0])],
        "to": years[int(x[-1])],
    }


def trend_label(t: dict[str, Any] | None) -> str | None:
    if t is None or t["p"] is None:
        return None
    if t["p"] < ALPHA and (t["slope_pct"] or 0) > 0:
        return "rising"
    if t["p"] < ALPHA and (t["slope_pct"] or 0) < 0:
        return "falling"
    return "no-clear-trend"


def momentum(recent: pd.Series, before: pd.Series) -> pd.DataFrame:
    """Last 12 months vs the 12 before, scaled by how much stations typically move.

    Under pure Poisson noise z = (r - b) / sqrt(r + b) is standard normal.
    Real counts vary more than that, so z is divided by the robust spread of z
    across all stations after removing the national shift: a change is
    "notable" when it stands out from what most stations saw.
    """
    both = recent.notna() & before.notna() & ((recent + before) > 0)
    r, b = recent[both], before[both]
    z = (r - b) / np.sqrt(r + b)
    big = (r + b) >= 50
    centre = float(z[big].median()) if big.any() else 0.0
    spread = float(stats.median_abs_deviation(z[big], scale="normal")) if big.sum() > 10 else 1.0
    spread = max(spread, 1.0)
    za = (z - centre) / spread
    return pd.DataFrame(
        {"recent": r, "before": b, "change": (r - b) / b.replace(0, np.nan), "z": za},
    )


# --------------------------------------------------------------------------- spatial


def spatial_weights(ids: list[str], near: dict[str, list[str]]) -> list[np.ndarray]:
    pos = {sid: i for i, sid in enumerate(ids)}
    return [np.array([pos[n] for n in near.get(sid, []) if n in pos], dtype=int) for sid in ids]


def morans(values: pd.Series, near: dict[str, list[str]], perms: int = PERMUTATIONS) -> dict[str, Any] | None:
    """Global and local Moran's I with conditional permutation pseudo p-values."""
    v = values.dropna()
    ids = v.index.tolist()
    nb = spatial_weights(ids, near)
    keep = [i for i, n in enumerate(nb) if len(n)]
    if len(keep) < 30:
        return None
    ids = [ids[i] for i in keep]
    v = v.loc[ids]
    nb = spatial_weights(ids, near)
    x = v.values.astype(float)
    z = (x - x.mean()) / x.std()
    n = len(z)
    from scipy import sparse

    rows = np.concatenate([np.full(len(nbi), i) for i, nbi in enumerate(nb)])
    cols = np.concatenate(nb)
    vals = np.concatenate([np.full(len(nbi), 1 / len(nbi)) for nbi in nb])
    w = sparse.csr_matrix((vals, (rows, cols)), shape=(n, n))
    lag = w @ z
    local = z * lag
    global_i = float(local.sum() / (z**2).sum())
    rng = np.random.default_rng(SEED)

    # Global: permute all values.
    perm = np.stack([rng.permutation(z) for _ in range(perms)], axis=1)
    sims = (perm * (w @ perm)).sum(axis=0) / (z**2).sum()
    g_p = (np.sum(sims >= global_i) + 1) / (perms + 1) if global_i > 0 else (np.sum(sims <= global_i) + 1) / (perms + 1)

    # Local: hold z_i fixed, draw its neighbours' values from everyone else.
    p_local = np.ones(n)
    for i, nbi in enumerate(nb):
        k = len(nbi)
        if k == 0:
            continue
        draw = rng.integers(0, n - 1, size=(perms, k))
        draw[draw >= i] += 1
        sim = z[i] * z[draw].mean(axis=1)
        if local[i] >= 0:
            p_local[i] = (np.sum(sim >= local[i]) + 1) / (perms + 1)
        else:
            p_local[i] = (np.sum(sim <= local[i]) + 1) / (perms + 1)
    quad = np.where(
        z >= 0,
        np.where(lag >= 0, "hot", "high-outlier"),
        np.where(lag >= 0, "low-outlier", "cold"),
    )
    cluster = pd.Series(np.where(p_local < ALPHA, quad, ""), index=ids)
    return {
        "global": {"i": _r(global_i, 3), "p": _r(g_p, 4), "n": n},
        "local": pd.DataFrame({"cluster": cluster, "p": p_local, "z": z, "lag": lag}, index=ids),
    }


# --------------------------------------------------------------------------- national


def concentration(counts: pd.Series, pop: pd.Series) -> dict[str, Any] | None:
    """How unevenly crime falls on residents: a population-weighted Lorenz curve."""
    ok = counts.notna() & pop.notna() & (pop > 0)
    c, p = counts[ok].astype(float), pop[ok].astype(float)
    if c.sum() <= 0:
        return None
    order = (c / p).sort_values(ascending=False).index
    cp = (p[order].cumsum() / p.sum()).values
    cc = (c[order].cumsum() / c.sum()).values
    cp, cc = np.concatenate([[0], cp]), np.concatenate([[0], cc])
    grid = np.linspace(0, 1, 21)
    curve = np.interp(grid, cp, cc)
    # Gini from the Lorenz curve (sorted descending: area above the diagonal).
    gini = float(2 * np.trapezoid(cc, cp) - 1)
    share_10 = float(np.interp(0.10, cp, cc))
    pop_for_half = float(np.interp(0.5, cc, cp))
    return {
        "curve": [_r(v, 4) for v in curve],
        "gini": _r(gini, 3),
        "top10_share": _r(share_10, 3),
        "pop_for_half": _r(pop_for_half, 3),
    }


def seasonality(months: pd.DataFrame, key: str) -> list[float | None] | None:
    """Average month-of-year index (1 = an average month), April first."""
    m = months[months["category"] == key]
    if m.empty:
        return None
    tot = m.groupby("period")["count"].sum()
    df = pd.DataFrame({"count": tot})
    df["fy"] = [p[:4] if int(p[5:7]) >= 4 else str(int(p[:4]) - 1) for p in df.index]
    df["m"] = [int(p[5:7]) for p in df.index]
    full = df.groupby("fy")["m"].nunique()
    df = df[df["fy"].isin(full[full == 12].index)]
    if df.empty:
        return None
    df["index"] = df["count"] / df.groupby("fy")["count"].transform("mean")
    by = df.groupby("m")["index"].mean()
    order = [4, 5, 6, 7, 8, 9, 10, 11, 12, 1, 2, 3]
    return [_r(by.get(mm), 3) for mm in order]


def correlations(f: pd.DataFrame, rates: dict[str, pd.Series], turnout_label: str | None = None) -> dict[str, Any]:
    rows = []
    for fac in CORR_FACTORS:
        if fac["key"] == "turnout" and turnout_label:
            fac = {**fac, "label": turnout_label}
        cells = []
        for key in KEYS:
            pair = pd.concat([f[fac["key"]], rates[key]], axis=1).dropna()
            if len(pair) < 30:
                cells.append({"key": key, "rho": None, "p": None, "n": len(pair)})
                continue
            rho, p = stats.spearmanr(pair.iloc[:, 0], pair.iloc[:, 1])
            cells.append({"key": key, "rho": _r(rho, 2), "p": _r(p, 4), "n": len(pair)})
        rows.append({"key": fac["key"], "label": fac["label"], "cells": cells})
    # Crime types with each other: do the same places suffer every crime?
    cross = []
    for a in KEYS[1:]:
        cells = []
        for b in KEYS[1:]:
            pair = pd.concat([rates[a], rates[b]], axis=1).dropna()
            rho = stats.spearmanr(pair.iloc[:, 0], pair.iloc[:, 1])[0] if len(pair) > 30 else None
            cells.append(_r(rho, 2))
        cross.append({"key": a, "cells": cells})
    return {"factors": rows, "crime": cross}


# --------------------------------------------------------------------------- main


def analyse(
    *,
    stations: pd.DataFrame,
    latest: Callable[[str], pd.Series],
    series: Callable[[str, str], list[float | None]],
    years: list[str],
    national_series: Callable[[str], list[float | None]],
    months: pd.DataFrame,
    f: pd.DataFrame,
    neighbours: dict[str, list[str]],
    active: list[str],
    turnout_label: str | None = None,
) -> dict[str, Any]:
    """Run every analysis. ``latest(key)`` gives the newest full-year counts by station."""
    ids = [s for s in active if s in f.index]
    f = f.loc[ids]
    pop = f["population"].where(f["population"] > 0)
    names = stations["name"]
    counts = {k: latest(k).reindex(ids).astype("float64") for k in set(KEYS) | set(MIX_KEYS)}

    # Rates and empirical Bayes rates.
    raw = {k: counts[k] / pop * PER for k in KEYS}
    eb = {k: eb_rates(counts[k], pop) for k in KEYS}
    eb_pct = {k: percentile(eb[k]) for k in KEYS}
    nat_rate = {k: float(counts[k][pop.notna()].sum() / pop.sum() * PER) for k in KEYS}

    # Severity-weighted rate per resident: the safety score.
    weighted = sum(latest(c).reindex(ids).fillna(0) * w for c, w in config.RISK_WEIGHTS.items())
    weighted = weighted.where(counts[config.TOTAL].notna())
    score_rate = eb_rates(weighted, pop)
    score = percentile(score_rate)

    eb_arr = eb

    # Expected counts.
    models: dict[str, dict[str, Any]] = {}
    for k in KEYS:
        fit = fit_expected(counts[k], f)
        if fit:
            models[k] = fit

    # Peers.
    peers = peer_groups(f)

    # Trends over the last ten full years.
    window = years[-TREND_YEARS:]
    off = len(years) - len(window)
    nat_trend = {k: trend(national_series(k)[off:], window) for k in KEYS}
    trends: dict[str, dict[str, Any]] = {}
    for sid in ids:
        trends[sid] = {}
        for k in KEYS:
            t = trend(series(sid, k)[off:], window)
            if t:
                t["label"] = trend_label(t)
                trends[sid][k] = t

    # Momentum: last 12 months vs the 12 before.
    tot_m = months[months["category"] == config.TOTAL]
    periods = sorted(tot_m["period"].unique())
    mom = None
    mom_meta = None
    if len(periods) >= 24:
        last12, prev12 = periods[-12:], periods[-24:-12]
        rec = tot_m[tot_m["period"].isin(last12)].groupby("station_id")["count"].sum()
        bef = tot_m[tot_m["period"].isin(prev12)].groupby("station_id")["count"].sum()
        mom = momentum(rec.reindex(ids).astype(float), bef.reindex(ids).astype(float))
        mom_meta = {
            "recent": [last12[0], last12[-1]],
            "before": [prev12[0], prev12[-1]],
            "national_change": _r((rec.sum() - bef.sum()) / bef.sum(), 4) if bef.sum() else None,
        }

    # Spatial clusters on log empirical Bayes rates.
    spatial: dict[str, dict[str, Any]] = {}
    for k in [config.TOTAL, "murder", "robbery-aggravating", "burglary-residential"]:
        res = morans(np.log(eb[k].where(eb[k] > 0)), neighbours)
        if res:
            spatial[k] = res

    # Crime mix.
    total = counts[config.TOTAL]
    nat_share = {k: float(counts[k].sum() / total.sum()) for k in MIX_KEYS}

    # ---------------------------------------------------------------- per station
    per: dict[str, dict[str, Any]] = {}
    for sid in ids:
        p = pop.get(sid)
        name = str(names.get(sid, sid))
        a: dict[str, Any] = {"population": int(p) if p is not None and not math.isnan(p) else None}

        rates = []
        for k in KEYS:
            c = counts[k].get(sid)
            if c is None or math.isnan(c) or a["population"] is None:
                continue
            lo, hi = poisson_ci(c, p)
            rates.append(
                {
                    "key": k,
                    "count": int(c),
                    "rate": _r(raw[k].get(sid)),
                    "lo": _r(lo),
                    "hi": _r(hi),
                    "eb": _r(eb[k].get(sid)),
                    "pct": None if math.isnan(eb_pct[k].get(sid, np.nan)) else int(eb_pct[k][sid]),
                    "national": _r(nat_rate[k]),
                }
            )
        a["rates"] = rates

        exp = []
        for k, m in models.items():
            if sid not in m["expected"].index:
                continue
            mu = float(m["expected"][sid])
            act = float(counts[k][sid])
            ph, pl = float(m["p_high"][sid]), float(m["p_low"][sid])
            exp.append(
                {
                    "key": k,
                    "actual": int(act),
                    "expected": _r(mu, 1),
                    "ratio": _r(act / mu, 2) if mu > 0 else None,
                    "p_high": _r(ph, 3),
                    "p_low": _r(pl, 3),
                    "label": expected_label(ph, pl),
                }
            )
        a["expected"] = exp

        if sid in peers:
            group = [sid] + [pid for pid, _ in peers[sid]]

            def rank_in(key: str, group: list[str] = group) -> dict[str, Any] | None:
                vals = eb_arr[key].reindex(group).to_numpy()
                me, others = vals[0], vals[1:][~np.isnan(vals[1:])]
                if np.isnan(me) or not len(others):
                    return None
                med = float(np.median(others))
                return {
                    "rank": int((others > me).sum() + 1),
                    "of": len(others) + 1,
                    "median": _r(med),
                    "ratio": _r(me / med, 2) if med > 0 else None,
                }

            standing = {k: rank_in(k) for k in KEYS}
            a["peers"] = {
                "areas": [
                    {
                        "id": pid,
                        "name": str(names.get(pid, pid)),
                        "province": str(stations["province"].get(pid, "")),
                        "distance": _r(dist, 2),
                        "population": int(pop[pid]) if not math.isnan(pop.get(pid, np.nan)) else None,
                        "total_rate": _r(eb[config.TOTAL].get(pid), 0),
                        "murder_rate": _r(eb["murder"].get(pid), 1),
                    }
                    for pid, dist in peers[sid]
                ],
                "standing": {k: v for k, v in standing.items() if v},
            }
        else:
            a["peers"] = None

        a["trends"] = [
            {**trends[sid][k], "key": k, "national": nat_trend[k]["slope_pct"] if nat_trend.get(k) else None}
            for k in KEYS
            if k in trends.get(sid, {})
        ]

        if mom is not None and sid in mom.index:
            r = mom.loc[sid]
            a["momentum"] = {
                "recent": int(r["recent"]),
                "before": int(r["before"]),
                "change": _r(r["change"], 4),
                "z": _r(r["z"], 2),
                "notable": bool(abs(r["z"]) >= 1.96 and (r["recent"] + r["before"]) >= 50),
            }
        else:
            a["momentum"] = None

        a["clusters"] = [
            {"key": k, "type": str(res["local"].at[sid, "cluster"]), "p": _r(res["local"].at[sid, "p"], 3)}
            for k, res in spatial.items()
            if sid in res["local"].index and res["local"].at[sid, "cluster"]
        ]

        t = total.get(sid)
        mix = []
        if t and not math.isnan(t) and t > 0:
            for k in MIX_KEYS:
                c = counts[k].get(sid)
                if c is None or math.isnan(c) or nat_share[k] == 0:
                    continue
                share = c / t
                mix.append({"key": k, "count": int(c), "share": _r(share, 4), "lq": _r(share / nat_share[k], 2)})
            mix.sort(key=lambda m: -(m["lq"] or 0))
        a["mix"] = mix

        a["score_rate"] = _r(score_rate.get(sid), 1)
        a["findings"] = findings(name, a, stations.loc[sid, "province"], mom_meta, years)
        per[sid] = a

    # ---------------------------------------------------------------- national
    corr_rates = {k: eb[k] for k in KEYS}
    rank_rows = pd.DataFrame(
        {
            "name": names.reindex(ids),
            "province": stations["province"].reindex(ids),
            "population": pop,
        }
    )

    def top_expected(k: str, side: str, n: int = 10) -> list[dict[str, Any]]:
        m = models.get(k)
        if not m:
            return []
        df = pd.DataFrame(
            {"actual": counts[k], "expected": m["expected"], "ph": m["p_high"], "pl": m["p_low"]}
        ).dropna()
        df = df[df["expected"] >= 5]
        df["ratio"] = df["actual"] / df["expected"]
        df = df[df["ph"] < EXPECTED_BAND] if side == "above" else df[df["pl"] < EXPECTED_BAND]
        df = df.sort_values("ratio", ascending=(side == "below")).head(n)
        return [
            {
                "id": sid,
                "name": str(names[sid]),
                "province": str(stations.at[sid, "province"]),
                "actual": int(r.actual),
                "expected": _r(r.expected, 0),
                "ratio": _r(r.ratio, 2),
            }
            for sid, r in df.iterrows()
        ]

    def trend_table(k: str, label: str, n: int = 10, min_count: int = 100) -> list[dict[str, Any]]:
        rows = []
        for sid in ids:
            t = trends.get(sid, {}).get(k)
            if not t or t["label"] != label:
                continue
            c = counts[k].get(sid)
            if c is None or math.isnan(c) or c < min_count:
                continue
            rows.append(
                {
                    "id": sid,
                    "name": str(names[sid]),
                    "province": str(stations.at[sid, "province"]),
                    "slope_pct": t["slope_pct"],
                    "p": t["p"],
                    "count": int(c),
                }
            )
        rows.sort(key=lambda r: -(r["slope_pct"] or 0) if label == "rising" else (r["slope_pct"] or 0))
        return rows[:n]

    def trend_counts(k: str) -> dict[str, int]:
        labels = [trends[s][k]["label"] for s in ids if k in trends.get(s, {})]
        return {lab: labels.count(lab) for lab in ("rising", "falling", "no-clear-trend")}

    hotspots = {}
    for k, res in spatial.items():
        loc = res["local"]
        hot = loc[loc["cluster"] == "hot"].sort_values("z", ascending=False)
        hotspots[k] = {
            "global": res["global"],
            "counts": {t: int((loc["cluster"] == t).sum()) for t in ("hot", "cold", "high-outlier", "low-outlier")},
            "hot": [
                {
                    "id": sid,
                    "name": str(names[sid]),
                    "province": str(stations.at[sid, "province"]),
                    "rate": _r(eb[k][sid], 1),
                }
                for sid in hot.index[:15]
            ],
        }

    scatter = {
        "light_total": [
            [_r(f.at[sid, "light_raw"], 2), _r(eb[config.TOTAL][sid], 0), sid]
            for sid in ids
            if not (pd.isna(f.at[sid, "light_raw"]) or pd.isna(eb[config.TOTAL][sid]))
        ],
        "density_murder": [
            [_r(f.at[sid, "density"], 0), _r(eb["murder"][sid], 1), sid]
            for sid in ids
            if not (pd.isna(f.at[sid, "density"]) or pd.isna(eb["murder"][sid]))
        ],
    }

    national = {
        "keys": [{"key": k, "label": SHORT[k]} for k in KEYS],
        "labels": SHORT,
        "n": len(ids),
        "rates": {k: _r(nat_rate[k]) for k in KEYS},
        "factors": FACTORS,
        "models": {k: m["summary"] for k, m in models.items()},
        "correlations": correlations(f, corr_rates, turnout_label),
        "concentration": {
            k: concentration(counts[k], pop) for k in [config.TOTAL, "murder", "carjacking", "burglary-residential"]
        },
        "seasonality": {
            k: seasonality(months, k) for k in [config.TOTAL, "murder", "burglary-residential", "carjacking"]
        },
        "trends": {
            "window": [window[0], window[-1]],
            "national": {k: nat_trend[k] for k in KEYS},
            "counts": {k: trend_counts(k) for k in KEYS},
            "rising": trend_table(config.TOTAL, "rising"),
            "falling": trend_table(config.TOTAL, "falling"),
            "murder_rising": trend_table("murder", "rising", min_count=20),
        },
        "momentum": mom_meta,
        "spatial": hotspots,
        "expected": {
            k: {"above": top_expected(k, "above"), "below": top_expected(k, "below")} for k in [config.TOTAL, "murder"]
        },
        "scatter": scatter,
        "mix_national": [{"key": k, "share": _r(nat_share[k], 4)} for k in MIX_KEYS],
    }
    national["findings"] = national_findings(national, rank_rows)
    return {"stations": per, "national": national, "score": score, "score_rate": score_rate}


# --------------------------------------------------------------------------- words


def findings(
    name: str, a: dict[str, Any], province: str, mom_meta: dict[str, Any] | None, years: list[str]
) -> list[dict[str, str]]:
    """Plain-language findings for one area, most important first."""
    out: list[tuple[int, str, str]] = []
    rates = {r["key"]: r for r in a["rates"]}
    t = rates.get(config.TOTAL)
    if t and t["pct"] is not None:
        out.append(
            (
                90,
                "rate",
                f"Per resident, {name} records {_fmt(t['rate'])} serious crimes per 100,000 people a year "
                f"(national: {_fmt(t['national'])}): "
                + _pct_phrase(t["pct"])
                + ", once small-population noise is allowed for.",
            )
        )
    exp = {e["key"]: e for e in a["expected"]}
    for k in ["murder", config.TOTAL, "robbery-aggravating", "burglary-residential", "carjacking"]:
        e = exp.get(k)
        if not e or e["label"] == "in-line" or not e["ratio"] or e["expected"] < 3:
            continue
        word = "above" if e["label"] == "above" else "below"
        out.append(
            (
                85 if k in ("murder", config.TOTAL) else 70,
                "expected",
                f"{SHORT[k]} is {_fmt(e['ratio'], 1)}× what the model expects for an area with this "
                f"population, density, night-time activity and amenities in {province}: well {word} expected "
                f"({_fmt(e['actual'])} recorded, about {_fmt(e['expected'])} expected).",
            )
        )
    peers = a.get("peers")
    if peers and peers["standing"].get(config.TOTAL):
        s = peers["standing"][config.TOTAL]
        rel = (
            "the highest"
            if s["rank"] == 1
            else "the lowest"
            if s["rank"] == s["of"]
            else f"the {_ordinal(s['rank'])} highest"
        )
        out.append(
            (
                75,
                "peers",
                f"Among the {s['of'] - 1} areas in the country most like it, {name} has {rel} serious-crime rate "
                f"({_fmt(s['ratio'], 1)}× their median).",
            )
        )
    tr = {x["key"]: x for x in a["trends"]}
    for k in [config.TOTAL, "murder"]:
        x = tr.get(k)
        if not x or x["label"] == "no-clear-trend":
            continue
        verb = "risen" if x["label"] == "rising" else "fallen"
        nat = x.get("national")
        vs = ""
        if nat is not None:
            diff = (x["slope_pct"] or 0) - nat
            vs = (
                f", against {_fmt(nat, 1)}% a year nationally"
                if abs(diff) >= 1
                else ", in step with the national trend"
            )
        out.append(
            (
                80 if k == config.TOTAL else 72,
                "trend",
                f"{SHORT[k]} has {verb} by about {_fmt(abs(x['slope_pct']), 1)}% a year since {x['from']}, "
                f"a statistically clear trend{vs}.",
            )
        )
    m = a.get("momentum")
    if m and m["notable"] and mom_meta and m["change"] is not None:
        verb = "up" if m["change"] > 0 else "down"
        out.append(
            (
                78,
                "momentum",
                f"The last twelve months are {verb} {_fmt(abs(m['change']) * 100)}% on the twelve before, "
                f"a bigger move than most areas saw.",
            )
        )
    for c in a["clusters"]:
        k = c["key"]
        label = SHORT[k].lower()
        art = "an" if label[:1] in "aeiou" else "a"
        text = {
            "hot": f"{name} sits in {art} {label} hotspot: it and the areas around it all have high {label} rates.",
            "cold": f"{name} sits in a cluster of low {label} rates, together with the areas around it.",
            "high-outlier": f"{name} is {art} {label} outlier: its rate is high while the areas around it are low.",
            "low-outlier": f"{name} has low {label} rates although the areas around it are high.",
        }.get(c["type"])
        if text:
            out.append((76 if c["type"] == "hot" else 60, "cluster", text))
    lead = [x for x in a["mix"] if (x["lq"] or 0) >= 1.5 and x["count"] >= 20]
    if lead:
        x = lead[0]
        out.append(
            (
                65,
                "mix",
                f"The crime mix leans towards {SHORT.get(x['key'], x['key']).lower()}: "
                f"{_fmt((x['share'] or 0) * 100, 1)}% of serious crime here, {_fmt(x['lq'], 1)}× its share nationally.",
            )
        )
    out.sort(key=lambda o: -o[0])
    return [{"kind": k, "text": t} for _, k, t in out]


def _pct_phrase(pct: int) -> str:
    if pct >= 100:
        return "the highest rate of any area"
    if pct <= 0:
        return "the lowest rate of any area"
    if pct >= 50:
        return f"higher than {pct}% of areas"
    return f"lower than {100 - pct}% of areas"


def national_findings(n: dict[str, Any], rows: pd.DataFrame) -> list[str]:
    out = []
    c = n["concentration"].get("murder")
    if c:
        out.append(
            f"Murder is highly concentrated: the 10% of South Africans living in the highest-murder areas "
            f"account for {_fmt(c['top10_share'] * 100)}% of murders, and half of all murders happen in areas "
            f"home to {_fmt(c['pop_for_half'] * 100)}% of the population."
        )
    s = n["spatial"].get("murder")
    if s and s["global"]["i"] is not None:
        gp = "p ≤ 0,001" if s["global"]["p"] <= 0.001 else f"p = {_fmt(s['global']['p'], 3)}"
        out.append(
            f"Crime clusters in space. Murder rates in neighbouring areas are strongly alike "
            f"(Moran's I = {_fmt(s['global']['i'], 2)}, {gp}); "
            f"{s['counts']['hot']} areas sit in statistically significant murder hotspots."
        )
    m = n["models"].get(config.TOTAL)
    if m:
        eff = {e["key"]: e for e in m["effects"]}
        light = eff.get("light")
        if light and light["irr"]:
            out.append(
                f"Night-time activity is a strong signal: holding residents, density, amenities and province fixed, "
                f"one standard deviation more night-time light goes with {_fmt((light['irr'] - 1) * 100)}% "
                f"more serious crime per resident."
            )
        if m.get("r2_log_rate") is not None:
            out.append(
                f"Area characteristics and province together explain {_fmt(m['r2_log_rate'] * 100)}% of the "
                f"variation in serious-crime rates between areas; the rest is what makes each area's figures "
                f"worth a closer look."
            )
    pairs = [
        (c["rho"], r["label"], c["key"])
        for r in n["correlations"]["factors"]
        for c in r["cells"]
        if c["rho"] is not None and c["p"] is not None and c["p"] < ALPHA
    ]
    if pairs:
        hi = max(pairs)
        lo = min(pairs)
        text = (
            f"Different crimes follow different geographies. The strongest link is between "
            f"{hi[1].lower()} and {SHORT[hi[2]].lower()} rates (Spearman ρ = {_fmt(hi[0], 2)})"
        )
        if lo[0] < 0:
            text += (
                f", and the strongest inverse link between {lo[1].lower()} and "
                f"{SHORT[lo[2]].lower()} rates (ρ = {_fmt(lo[0], 2)})"
            )
        out.append(text + ".")
    tc = n["trends"]["counts"].get(config.TOTAL)
    nat = n["trends"]["national"].get(config.TOTAL)
    if tc and nat:
        out.append(
            f"From {n['trends']['window'][0]} to {n['trends']['window'][1]}, serious crime nationally "
            f"{'fell' if nat['slope_pct'] < 0 else 'rose'} by about {_fmt(abs(nat['slope_pct']), 1)}% a year; "
            f"{tc['falling']} areas show a statistically clear fall and "
            f"{tc['rising']} a clear rise."
        )
    return out
