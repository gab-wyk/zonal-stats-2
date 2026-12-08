import type { APIRoute } from "astro";
import { getIndex } from "../../lib/data";
import { getRegion } from "../../lib/geodata";

/** One small outline file per area page (see lib/region.ts): tens of KB instead of the national 3.4 MB. */
export function getStaticPaths() {
  return getIndex().map((row) => ({ params: { id: row.id } }));
}

export const GET: APIRoute = ({ params }) =>
  new Response(JSON.stringify(getRegion(params.id as string)), {
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
