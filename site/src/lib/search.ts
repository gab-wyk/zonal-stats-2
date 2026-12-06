/** Client-side area search: no network, ranks prefix matches first. Unit-tested. */

import { slug } from "./format";

export interface Searchable {
  id: string;
  name: string;
  district: string;
  province: string;
  aliases: string[];
  /** Towns and suburbs inside the area. */
  places?: string[];
}

function norm(s: string): string {
  return slug(s).replace(/-/g, " ");
}

/** The town or suburb of `row` that `query` matched, if the match was on a place rather than the area's name. */
export function matchedPlace(row: Searchable, query: string): string | undefined {
  const q = norm(query);
  if (q.length < 2 || norm(row.name).startsWith(q)) return undefined;
  const places = row.places ?? [];
  return (
    places.find((p) => norm(p) === q) ??
    places.find((p) => norm(p).startsWith(q)) ??
    places.find((p) => norm(p).includes(q))
  );
}

export function searchAreas<T extends Searchable>(rows: readonly T[], query: string, limit = 8): T[] {
  const q = norm(query);
  if (q.length < 2) return [];
  const scored: { row: T; score: number }[] = [];
  for (const row of rows) {
    const name = norm(row.name);
    const old = row.aliases.map((a) => a.replace(/-/g, " "));
    const places = (row.places ?? []).map(norm);
    let score = -1;
    if (name === q) score = 100;
    else if (places.includes(q))
      score = 90; // a suburb or town inside the area (Fresnaye -> Sea Point)
    else if (name.startsWith(q)) score = 80;
    else if (old.some((a) => a.startsWith(q)))
      score = 70; // former names (Grahamstown -> Makhanda)
    else if (places.some((p) => p.startsWith(q))) score = 65;
    else if (name.includes(q)) score = 60;
    else if (places.some((p) => p.includes(q))) score = 40;
    else if (norm(row.district).includes(q)) score = 30;
    else if (norm(row.province).startsWith(q)) score = 20;
    if (score >= 0) scored.push({ row, score });
  }
  return scored
    .sort((a, b) => b.score - a.score || a.row.name.localeCompare(b.row.name))
    .slice(0, limit)
    .map((s) => s.row);
}
