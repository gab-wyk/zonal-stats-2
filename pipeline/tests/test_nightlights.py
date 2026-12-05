import numpy as np

from safezone import nightlights


def test_circle_stats_uses_only_pixels_inside_radius():
    step = 0.0012342
    ys = -33.0 + step * np.arange(60, -61, -1)  # north to south, like the dataset
    xs = 18.0 + step * np.arange(-60, 61)
    window = np.zeros((ys.size, xs.size))
    window[60, 60] = 100.0  # one bright pixel on the station
    window[0, 0] = np.nan  # no-data corner is ignored
    out = nightlights.circle_stats(window, ys, xs, -33.0, 18.0)
    assert out["mean_1km"] > out["mean_5km"] > 0
    assert 0 < out["lit_share_1km"] < 1
    assert out["p90_5km"] == 0.0


def test_circle_stats_empty_window():
    out = nightlights.circle_stats(np.full((3, 3), np.nan), np.array([1.0, 0.0, -1.0]), np.array([0.0, 1.0, 2.0]), 0, 1)
    assert out["mean_5km"] is None
