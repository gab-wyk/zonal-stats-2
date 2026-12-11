import type { APIRoute } from "astro";
import { getIndex } from "../../../lib/data";
import { getRegion, hasOutline } from "../../../lib/geodata";
import { getScorecards } from "../../../lib/scores";
import { fifthFill, thumbSvg } from "../../../lib/thumb";

/**
 * The Safety map picture: the area and its neighbours shaded by violent crime per resident, in
 * national fifths (the headline rating's measure), drawn at build time so it says something
 * before any map library loads.
 */
export function getStaticPaths() {
  return getIndex()
    .filter((row) => hasOutline(row.id))
    .map((row) => ({ params: { id: row.id } }));
}

export const GET: APIRoute = ({ params }) => {
  const id = params.id as string;
  const cards = getScorecards();
  return new Response(
    thumbSvg(id, getRegion(id).features, undefined, undefined, (a) =>
      fifthFill(cards.get(a)?.violent?.pct),
    ) ?? "",
    { headers: { "Content-Type": "image/svg+xml; charset=utf-8" } },
  );
};
