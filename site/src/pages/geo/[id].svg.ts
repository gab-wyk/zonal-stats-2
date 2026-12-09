import type { APIRoute } from "astro";
import { getIndex } from "../../lib/data";
import { getRegion, hasOutline } from "../../lib/geodata";
import { thumbSvg } from "../../lib/thumb";

/** The static map picture shown until a live map is asked for (see lib/thumb.ts). */
export function getStaticPaths() {
  return getIndex()
    .filter((row) => hasOutline(row.id))
    .map((row) => ({ params: { id: row.id } }));
}

export const GET: APIRoute = ({ params }) => {
  const id = params.id as string;
  return new Response(thumbSvg(id, getRegion(id).features) ?? "", {
    headers: { "Content-Type": "image/svg+xml; charset=utf-8" },
  });
};
