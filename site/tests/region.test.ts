import { describe, expect, it } from "vitest";
import type * as GeoJSON from "geojson";
import { boxOf, grow, overlaps, regionOf, simplifyRing } from "../src/lib/region";
import { frameOf, thumbSvg } from "../src/lib/thumb";

const square = (id: string, x: number, y: number, size = 1, muni = "m1") =>
  ({
    type: "Feature",
    properties: { id, muni },
    geometry: {
      type: "Polygon",
      coordinates: [
        [
          [x, y],
          [x + size, y],
          [x + size, y + size],
          [x, y + size],
          [x, y],
        ],
      ],
    },
  }) as GeoJSON.Feature<GeoJSON.Geometry, { id: string; muni: string }>;

describe("region cutting", () => {
  it("measures and grows boxes", () => {
    expect(boxOf(square("a", 10, -30).geometry)).toEqual([10, -30, 11, -29]);
    expect(boxOf(null)).toBeNull();
    expect(grow([0, 0, 2, 2], 2, 0)).toEqual([-1, -1, 3, 3]);
    expect(grow([0, 0, 0, 0], 3, 0.5)).toEqual([-0.5, -0.5, 0.5, 0.5]);
    expect(overlaps([0, 0, 1, 1], [1, 1, 2, 2])).toBe(true);
    expect(overlaps([0, 0, 1, 1], [2, 2, 3, 3])).toBe(false);
  });

  it("keeps the area, what is near it, its neighbours and its municipality, and nothing else", () => {
    const fc = {
      features: [
        square("self", 20, -30),
        square("near", 21, -30, 1, "m2"),
        square("far-neighbour", 28, -25, 1, "m3"),
        square("same-muni", 26, -24),
        square("elsewhere", 31, -23, 1, "m4"),
      ],
    };
    const rows = new Map([
      ["self", { province: "P", places: ["A", "B", "C", "D"] }],
      ["near", { province: "Q" }],
    ]);
    const r = regionOf("self", fc, { lat: -29.5, lon: 20.5, neighbours: ["far-neighbour"], rows });
    expect(r.features.map((f) => f.properties.id).sort()).toEqual(
      ["far-neighbour", "near", "same-muni", "self"].sort(),
    );
    expect(r.rows.self).toEqual({ province: "P", places: ["A", "B", "C"] });
    expect(r.rows.near).toEqual({ province: "Q", places: [] });
    // The area itself keeps every point.
    expect(r.features.find((f) => f.properties.id === "self")).toBe(fc.features[0]);
  });

  it("still frames an area with no outline by its centre", () => {
    const fc = { features: [square("near", 20, -30, 0.05, "m2")] };
    const r = regionOf("ghost", fc, { lat: -29.98, lon: 20.02, neighbours: [], rows: new Map() });
    expect(r.features).toHaveLength(1);
  });

  it("simplifies a ring but keeps it closed", () => {
    const ring = [
      [0, 0],
      [0.5, 0.0001],
      [1, 0],
      [1, 1],
      [0, 1],
      [0, 0],
    ];
    const out = simplifyRing(ring, 0.01);
    expect(out).toHaveLength(5);
    expect(out[0]).toEqual(out.at(-1));
    expect(simplifyRing(ring, 0)).toBe(ring);
  });
});

describe("map thumbnails", () => {
  it("frames the area in the canvas's shape", () => {
    const [x0, y0, x1, y1] = frameOf([20, -30, 21, -29], 800, 500);
    const k = Math.cos(((y0 + y1) / 2) * (Math.PI / 180));
    expect(((x1 - x0) * k) / (y1 - y0)).toBeCloseTo(1.6, 5);
    expect(x0).toBeLessThan(20);
    expect(x1).toBeGreaterThan(21);
  });

  it("draws the area over its surroundings, and nothing without an outline", () => {
    const svg = thumbSvg("self", [square("self", 20, -30), square("near", 21, -30)]);
    expect(svg).toMatch(/^<svg xmlns="http:\/\/www.w3.org\/2000\/svg"/);
    // Neighbours, the area's tint, and its outline drawn twice (white halo, then ink).
    expect(svg?.match(/<path /g)).toHaveLength(4);
    expect(thumbSvg("ghost", [square("near", 21, -30)])).toBeNull();
    // With a fill per area, every area is shaded by its own value.
    const shaded = thumbSvg("self", [square("self", 20, -30), square("near", 21, -30)], 800, 500, (id) =>
      id === "near" ? "#f6a493" : null,
    );
    expect(shaded).toContain('fill="#f6a493"');
  });
});
