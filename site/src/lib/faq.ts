/** Questions people search for about an area, answered only from figures we publish. */
import { num } from "./format";
import type { Scorecard } from "./scores";
import type { AreaMeta, Station } from "./types";
import { aroundText, schoolSummary } from "./extras";

export interface Qa {
  q: string;
  a: string;
}

const listed = (xs: string[]) =>
  xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`;

export function areaFaq(
  s: Station,
  c: Scorecard,
  placeNames: string[],
  latestYear: string,
  areaCount: number,
  areaMeta: AreaMeta | null = null,
): Qa[] {
  const out: Qa[] = [];

  if (c.violent || c.property) {
    const bits: string[] = [];
    if (c.violent)
      bits.push(
        `Violent crime (murder, rape, serious assault, armed robbery and carjacking) is ${c.violent.word.toLowerCase()} for South Africa: per resident, lower than in ${Math.min(99, 100 - c.violent.pct)}% of the country's ${num(areaCount)} areas.`,
      );
    if (c.property)
      bits.push(
        `Home burglary and theft from cars are ${c.property.word.toLowerCase()}: lower than in ${Math.min(99, 100 - c.property.pct)}% of areas.`,
      );
    if (c.direction) bits.push(c.direction.detail);
    if (c.visitorCaveat)
      bits.push(
        `${s.name} draws many visitors, workers and shoppers, so crime per resident overstates the risk to the people who live here.`,
      );
    bits.push(
      `Figures are SAPS crime statistics to ${latestYear}, for the police precinct that covers ${s.name}. No area is risk-free; check streets you care about in person.`,
    );
    out.push({ q: `Is ${s.name} safe?`, a: bits.join(" ") });
  }

  const life: string[] = [];
  if (s.area?.population)
    life.push(
      `About ${num(Math.round(s.area.population / 100) * 100)} people live in the ${s.name} area${s.area.density ? ` (${num(s.area.density)} per km²)` : ""}.`,
    );
  if (c.lively)
    life.push(
      `It is ${c.lively.word.toLowerCase()} at night: ${c.lively.detail.charAt(0).toLowerCase()}${c.lively.detail.slice(1)}`,
    );
  if (c.convenience && s.amenities) {
    const get = (k: string) => s.amenities?.counts.find((x) => x.key === k);
    const sch = get("schools");
    const food = get("food");
    const health = get("health");
    life.push(
      `Everyday amenities are ${c.convenience.word.toLowerCase()}: OpenStreetMap shows ${num((sch?.in_area ?? 0) + (sch?.near ?? 0))} schools, ${num((food?.in_area ?? 0) + (food?.near ?? 0))} food shops and ${num((health?.in_area ?? 0) + (health?.near ?? 0))} clinics or hospitals in and around it.`,
    );
  }
  if (life.length) out.push({ q: `What is it like to live in ${s.name}?`, a: life.join(" ") });

  if (placeNames.length)
    out.push({
      q: `Which suburbs and towns are in the ${s.name} area?`,
      a: `${listed(placeNames.slice(0, 12))}${placeNames.length > 12 ? ` and ${placeNames.length - 12} more` : ""}. The area follows the ${s.name} police precinct boundary.`,
    });

  if (s.schools) {
    const top = s.schools.list
      .filter((r) => r.pass_pct !== null && (r.wrote ?? 0) >= 20)
      .sort((a, b) => (b.pass_pct ?? 0) - (a.pass_pct ?? 0))
      .slice(0, 3)
      .map((r) => `${r.name} (${num(r.pass_pct, 0)}%)`);
    out.push({
      q: `What are the schools like in ${s.name}?`,
      a:
        schoolSummary(s.name, s.schools, areaMeta?.schools) +
        (top.length ? ` Highest matric pass rates: ${listed(top)}.` : "") +
        " Source: Department of Basic Education.",
    });
  }

  if (s.access?.length) {
    const pick = s.access.filter((a) => ["rail", "hospital", "mall", "airport"].includes(a.key));
    out.push({
      q: `How far is ${s.name} from a hospital, train station and airport?`,
      a: `${pick.map((a) => `Nearest ${a.label.toLowerCase()}: ${a.name ? `${a.name}, ` : ""}about ${num(a.km, a.km < 10 ? 1 : 0)} km`).join(". ")}. ${aroundText(s.name, s.access)} Straight-line distances from OpenStreetMap.`,
    });
  }

  const vote = s.electoral?.results.at(-1);
  const audit = s.municipality?.audit.at(-1);
  if (s.municipality?.name || vote) {
    const bits: string[] = [];
    if (s.municipality?.name) bits.push(`${s.name} falls under ${s.municipality.name}.`);
    if (audit) bits.push(`Its ${audit.year} audit by the Auditor-General: ${audit.label.toLowerCase()}.`);
    const fin = s.municipality?.finance;
    if (fin?.collection_rate !== null && fin?.collection_rate !== undefined)
      bits.push(
        `In ${fin.year} it collected ${num(Math.min(fin.collection_rate, 150), 0)}% of what it billed for rates and services${fin.cash_months !== null ? ` and held ${num(fin.cash_months, 1)} months of cash` : ""}.`,
      );
    const water = s.municipality?.services?.find((v) => v.key === "piped_water");
    const power = s.municipality?.services?.find((v) => v.key === "electricity");
    if (water && power)
      bits.push(
        `In the 2022 Census, ${num(water.pct, 0)}% of its households had piped water and ${num(power.pct, 0)}% had electricity for lighting.`,
      );
    if (vote)
      bits.push(
        `In the ${vote.year} ${vote.election} election, ${vote.top_party} led the local ward vote with ${num(vote.top_party_share_pct, 1)}% on a ${num(vote.turnout_pct, 0)}% turnout.`,
      );
    out.push({ q: `Who runs ${s.name}?`, a: bits.join(" ") });
  }
  return out;
}

export function faqJsonLd(faq: Qa[]) {
  return {
    "@type": "FAQPage",
    mainEntity: faq.map((x) => ({
      "@type": "Question",
      name: x.q,
      acceptedAnswer: { "@type": "Answer", text: x.a },
    })),
  };
}
