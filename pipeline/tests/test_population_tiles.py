import numpy as np

from zastats import population_tiles as pt


def test_index_is_log_scaled_and_transparent_below_floor():
    idx = pt.to_index(np.array([0.0, 9.0, 10.0, 500.0, 20_000.0, 1e6, np.nan]))
    assert idx[0] == 0 and idx[1] == 0 and idx[-1] == 0
    assert idx[2] == 1 and idx[4] == 255 and idx[5] == 255
    assert 1 < idx[3] < 255


def test_density_divides_by_cell_area_and_drops_nodata():
    dx = dy = 0.01  # about 1.1 km at the equator
    counts = np.array([[100.0], [-99999.0]], dtype="float32")
    d = pt.to_density(counts, north=0.005, dx=dx, dy=dy)
    assert abs(d[0, 0] - 100 / (1.1132 * 1.1132)) < 0.5
    assert d[1, 0] == 0


def test_cells_shrink_towards_the_pole():
    a = pt.cell_km2(np.array([0.0, -30.0]), 0.001, 0.001)
    assert a[1] < a[0]


def test_empty_tiles_are_skipped(tmp_path):
    values = np.zeros((100, 100), dtype="float32")
    values[50, 50] = 5000.0
    g = pt.Grid(values, west=27.0, north=-25.0, dx=0.01, dy=0.01)
    from zastats.nightlight_tiles import write_tiles

    counts = write_tiles(
        g,
        tmp_path,
        index=pt.to_index,
        stops=pt.STOPS,
        zooms=(6, 8),
        bbox=(26.0, -27.0, 29.0, -24.0),
        skip_empty=True,
    )
    assert counts["8"] >= 1
    assert sum(1 for _ in tmp_path.rglob("*.png")) == sum(counts.values())
