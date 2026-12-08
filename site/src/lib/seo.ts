/** Page metadata helpers shared by the layout, the sitemap and the redirect stubs. Unit-tested. */

/** A meta description that search results show whole: at most `max` characters, cut at a word. */
export function clip(text: string, max = 158): string {
  const t = text.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  const at = cut.lastIndexOf(" ");
  return `${(at > max * 0.6 ? cut.slice(0, at) : cut).replace(/[\s,;:.–-]+$/, "")}…`;
}

/**
 * The date the data last changed, for sitemaps and "data to" notes: the last day of the
 * latest month of crime figures. It moves only when new figures arrive, never on a code deploy.
 */
export function dataDate(meta: { months?: string[]; latest_year?: string }): string {
  const month = meta.months?.at(-1);
  if (month && /^\d{4}-\d{2}$/.test(month)) {
    const [y, m] = month.split("-").map(Number) as [number, number];
    return new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
  }
  // Financial year "2025/26" ends on 31 March 2026.
  const fy = meta.latest_year?.match(/^(\d{4})\/\d{2}$/);
  return fy ? `${Number(fy[1]) + 1}-03-31` : "1970-01-01";
}

export type DataStatus = "ok" | "no_data" | "too_small";

/**
 * Whether an area page belongs in search results: not when SAPS publishes no figures for it
 * (data_status "no_data"; absent means "ok"). Small areas have real figures and stay in.
 */
export function indexable(row: { data_status?: string | null } | undefined): boolean {
  return (row?.data_status ?? "ok") !== "no_data";
}

/** Pages that exist for people, not search engines: the printable report and the embed. */
export function noindexPath(pathname: string): boolean {
  return /\/(report|embed)\/$/.test(pathname);
}

/**
 * schema.org temporalCoverage for the crime series, as ISO months: financial years run
 * April to March, so "2008/09" starts 2008-04; the end is the latest month of data.
 */
export function datasetPeriod(meta: { years: string[]; months?: string[]; latest_year?: string }): string {
  const first = meta.years[0]?.match(/^(\d{4})/)?.[1];
  const end = dataDate(meta).slice(0, 7);
  return first ? `${first}-04/${end}` : end;
}
