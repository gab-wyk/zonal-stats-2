import type { APIRoute } from "astro";
import { readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * The national outlines for the home-page map, served as .json: static hosts compress
 * application/json reliably, but not always application/geo+json (3.4 MB raw, ~0.95 MB gzipped).
 */
export const GET: APIRoute = () =>
  new Response(readFileSync(join(process.cwd(), "public", "data", "areas.geojson"), "utf-8"), {
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
