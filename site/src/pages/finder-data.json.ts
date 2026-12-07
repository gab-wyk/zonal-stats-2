import type { APIRoute } from "astro";
import { finderRows } from "../lib/scores";

/** Compact readings for every area, for the area finder (about 100 KB). */
export const GET: APIRoute = () =>
  new Response(JSON.stringify(finderRows()), {
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
