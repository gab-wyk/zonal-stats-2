import math

import numpy as np
import pandas as pd

from zastats import analysis


def test_eb_rates_shrink_small_populations_towards_the_national_rate():
    pop = pd.Series({"big": 1_000_000.0, "small": 500.0, "mid": 50_000.0, "other": 200_000.0})
    counts = pd.Series({"big": 20_000.0, "small": 5.0, "mid": 400.0, "other": 3_000.0})
    eb = analysis.eb_rates(counts, pop)
    national = counts.sum() / pop.sum() * analysis.PER
    raw = counts / pop * analysis.PER
    # A large population keeps (almost) its own rate; a tiny one moves towards the mean.
    assert abs(eb["big"] - raw["big"]) < abs(eb["small"] - raw["small"])
    assert min(raw["small"], national) <= eb["small"] <= max(raw["small"], national)


def test_poisson_ci_contains_the_rate_and_is_exact_at_zero():
    lo, hi = analysis.poisson_ci(10, 10_000)
    assert lo < 100 < hi
    lo0, hi0 = analysis.poisson_ci(0, 10_000)
    assert lo0 == 0 and math.isclose(hi0, 36.89, rel_tol=1e-3)


def test_trend_detects_a_steady_fall_and_ignores_noise():
    years = [f"{y}/{(y + 1) % 100:02d}" for y in range(2016, 2026)]
    falling = [1000 - 50 * i for i in range(10)]
    t = analysis.trend(falling, years)
    assert t is not None and t["slope_pct"] < 0 and t["p"] < 0.05
    assert analysis.trend_label(t) == "falling"
    flat = [100, 104, 98, 101, 99, 103, 97, 100, 102, 98]
    assert analysis.trend_label(analysis.trend(flat, years)) == "no-clear-trend"
    assert analysis.trend([1, None, None, None, None, None, None, None, None, 2], years) is None


def test_morans_finds_a_hotspot_on_a_grid():
    side = 12
    ids = [f"c{r}-{c}" for r in range(side) for c in range(side)]
    near = {}
    for r in range(side):
        for c in range(side):
            nb = [f"c{r + dr}-{c + dc}" for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1))]
            near[f"c{r}-{c}"] = [n for n in nb if n in ids]
    rng = np.random.default_rng(1)
    values = pd.Series(rng.normal(0, 1, len(ids)), index=ids)
    for r in range(4):
        for c in range(4):
            values[f"c{r}-{c}"] += 4
    res = analysis.morans(values, near, perms=199, local_perms=1999)
    assert res is not None
    assert res["global"]["i"] > 0.2 and res["global"]["p"] < 0.05
    assert res["local"].at["c1-1", "cluster"] == "hot"


def test_concentration_of_an_even_spread_is_zero():
    pop = pd.Series([100.0] * 10)
    counts = pd.Series([5.0] * 10)
    c = analysis.concentration(counts, pop)
    assert c is not None and abs(c["gini"]) < 1e-9 and math.isclose(c["top10_share"], 0.1)
    uneven = analysis.concentration(pd.Series([50.0] + [0.0] * 9), pop)
    assert uneven is not None and uneven["gini"] > 0.8 and uneven["top10_share"] == 1.0


def test_expected_label_bands():
    assert analysis.expected_label(0.01, 0.99) == "above"
    assert analysis.expected_label(0.99, 0.02) == "below"
    assert analysis.expected_label(0.4, 0.6) == "in-line"


def test_momentum_scales_by_typical_movement():
    recent = pd.Series({f"s{i}": 100.0 + (i % 5) for i in range(40)} | {"jump": 300.0})
    before = pd.Series({f"s{i}": 100.0 for i in range(40)} | {"jump": 100.0})
    m = analysis.momentum(recent, before)
    assert m.at["jump", "z"] > 1.96
    assert abs(m.at["s0", "z"]) < 1.96


def test_numbers_in_findings_use_south_african_formatting():
    assert analysis._fmt(12345.67, 1) == "12 345,7"
    assert analysis._fmt(0.5, 2) == "0,50"
