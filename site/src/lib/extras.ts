/** Plain-language lines for schools, distances and council finances. */
import { MIN_RATED_SCHOOLS, schoolsGate } from "./scale";
import type { AccessItem, AreaMeta, MuniFinance, SchoolsFigures } from "./types";

type SchoolsMeta = NonNullable<AreaMeta["schools"]>;
type FinanceMeta = NonNullable<AreaMeta["finance"]>;

const n = (v: number) => v.toLocaleString("en-ZA");

/** May the area's combined matric pass rate be set against the national one? Only past the schools gate. */
export function schoolsComparable(s: SchoolsFigures): boolean {
  const high = (s.secondary ?? 0) + (s.combined ?? 0);
  return high === 0 || schoolsGate({ high, rated: s.matric?.schools ?? 0 });
}

export function schoolSummary(name: string, s: SchoolsFigures, meta: SchoolsMeta | null | undefined): string {
  const parts = [`${name} has ${n(s.count)} ${s.count === 1 ? "school" : "schools"}`];
  if (s.independent) parts[0] += `, ${n(s.independent)} of them independent`;
  parts[0] += ".";
  const m = s.matric;
  const high = (s.secondary ?? 0) + (s.combined ?? 0);
  if (m && m.pct !== null && m.schools < MIN_RATED_SCHOOLS) {
    parts.push(
      `Only ${m.schools === 1 ? "one school" : `${n(m.schools)} schools`} here wrote matric (${n(m.wrote ?? 0)} candidates, ${Math.round(m.pct)}% passed): too few to rate the area's schools. Look at each school's own results below.`,
    );
  } else if (m && m.pct !== null && high > 0 && !schoolsGate({ high, rated: m.schools })) {
    // The schools gate (lib/scale.ts): the few public schools with results are not the area's schools,
    // so their pass rate is never set against the national one.
    parts.push(
      `Only ${n(m.schools)} of its ${n(high)} high schools have public matric (NSC) results; independent schools mostly write the IEB, which publishes no school-level results. The area's pass rate is not compared with the national one: look at each school's own results below.`,
    );
  } else if (m && m.pct !== null && meta?.national_pass) {
    const diff = m.pct - meta.national_pass;
    const how = Math.abs(diff) < 2 ? "about the same as" : diff > 0 ? "above" : "below";
    parts.push(
      `Together its matric candidates passed at ${m.pct.toFixed(0)}%, ${how} the national ${meta.national_pass.toFixed(0)}%` +
        (m.good
          ? `, and ${n(m.good)} ${m.good === 1 ? "school" : "schools"} passed ${meta.good_pass}% or more.`
          : "."),
    );
  } else if (m && m.schools) {
    parts.push(`Too few matric candidates here (${n(m.wrote ?? 0)}) to compare the pass rate fairly.`);
  } else if (s.secondary === 0 && s.combined === 0) {
    parts.push("There is no high school inside the area.");
  }
  return parts.join(" ");
}

export function nearestOf(items: AccessItem[] | null | undefined, key: AccessItem["key"]): AccessItem | null {
  return items?.find((a) => a.key === key) ?? null;
}

export function aroundText(name: string, items: AccessItem[]): string {
  const close = items.filter((a) => a.km <= 5 && a.key !== "coast").map((a) => a.label.toLowerCase());
  if (!close.length) return `Nothing on this list is within 5 km of ${name}'s main centre.`;
  const list = close.length > 1 ? `${close.slice(0, -1).join(", ")} and ${close.at(-1)}` : close[0];
  return `Within 5 km of ${name}'s main centre: ${list}.`;
}

export function financeNotes(f: MuniFinance, meta: FinanceMeta | null | undefined): string[] {
  const out: string[] = [];
  if (f.collection_rate !== null) {
    out.push(
      f.collection_rate >= 95
        ? "Collects almost everything it bills, a sign of a council that can pay for services."
        : f.collection_rate >= 80
          ? "Collects most of what it bills, short of Treasury's 95% norm."
          : "Collects well under what it bills, which tends to show up later as service cuts and Eskom or water-board debt.",
    );
  }
  if (f.cash_months !== null) {
    out.push(
      f.cash_months >= 3
        ? "Holds a healthy cash buffer."
        : f.cash_months >= 1
          ? "Holds a thin but workable cash buffer."
          : "Holds less than a month of cash, so it may struggle to pay suppliers on time.",
    );
  }
  const med = meta?.median;
  if (f.collection_rate !== null && med?.collection_rate !== null && med?.collection_rate !== undefined)
    out.push(
      `The middle municipality in South Africa collects ${Math.round(med.collection_rate)}% of its bills.`,
    );
  return out;
}
