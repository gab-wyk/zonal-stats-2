/** Client-side station search: no network, ranks prefix matches first. Unit-tested. */

import { slug } from "./format";

export interface Searchable {
  id: string;
  name: string;
  district: string;
  province: string;
  aliases: string[];
}

function norm(s: string): string {
  return slug(s).replace(/-/g, " ");
}

export function searchStations<T extends Searchable>(rows: readonly T[], query: string, limit = 8): T[] {
  const q = norm(query);
  if (q.length < 2) return [];
  const scored: { row: T; score: number }[] = [];
  for (const row of rows) {
    const name = norm(row.name);
    const old = row.aliases.map((a) => a.replace(/-/g, " "));
    let score = -1;
    if (name === q) score = 100;
    else if (name.startsWith(q)) score = 80;
    else if (old.some((a) => a.startsWith(q)))
      score = 70; // former names (Grahamstown -> Makhanda)
    else if (name.includes(q)) score = 60;
    else if (norm(row.district).includes(q)) score = 30;
    else if (norm(row.province).startsWith(q)) score = 20;
    if (score >= 0) scored.push({ row, score });
  }
  return scored
    .sort((a, b) => b.score - a.score || a.row.name.localeCompare(b.row.name))
    .slice(0, limit)
    .map((s) => s.row);
}
