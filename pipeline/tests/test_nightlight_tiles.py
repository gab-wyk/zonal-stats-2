import numpy as np

from zastats import nightlight_tiles as nt


def test_index_scale_is_log_and_transparent_below_floor():
    idx = nt.to_index(np.array([0.0, 0.4, 0.5, 10.0, 200.0, 5000.0, np.nan]))
    assert idx[0] == 0 and idx[1] == 0 and idx[-1] == 0
    assert idx[2] == 1
    assert idx[4] == 255 and idx[5] == 255
    assert 1 < idx[3] < 255


def test_palette_has_transparent_zero_and_opaque_top():
    rgb, alpha = nt.palette()
    assert len(rgb) == 768 and len(alpha) == 256
    assert alpha[0] == 0 and alpha[255] == 255


def test_tiles_cover_south_africa():
    xs, ys = nt.tile_range(4)
    # Cape Town (18.4, -33.9) and Johannesburg (28.0, -26.2) at zoom 4.
    assert int((18.4 + 180) / 360 * 16) in xs
    assert int((28.0 + 180) / 360 * 16) in xs
    assert len(ys) >= 1


def test_sample_reads_the_right_pixel_and_zero_outside():
    values = np.zeros((10, 10), dtype="float32")
    values[2, 7] = 42.0  # row 2 from the north, column 7 from the west
    g = nt.Grid(values, west=20.0, north=-25.0, dx=0.1, dy=0.1)
    lons = np.array([20.75, 30.0])
    lats = np.array([-25.25, -40.0])
    out = g.sample(lons, lats)
    assert out[0, 0] == 42.0
    assert out[1, 1] == 0.0 and out[0, 1] == 0.0


def test_write_tiles_small_pyramid(tmp_path, monkeypatch):
    monkeypatch.setattr(nt, "MIN_ZOOM", 4)
    monkeypatch.setattr(nt, "MAX_ZOOM", 5)
    monkeypatch.setattr(nt, "BBOX", (27.0, -27.0, 29.0, -25.0))
    values = np.full((200, 200), 50.0, dtype="float32")
    g = nt.Grid(values, west=27.0, north=-25.0, dx=0.01, dy=0.01)
    counts = nt.write_tiles(g, tmp_path)
    assert counts["4"] >= 1 and counts["5"] >= 1
    assert any(tmp_path.joinpath("5").rglob("*.png"))
