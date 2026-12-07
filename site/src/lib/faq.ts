/** Questions people search for about an area, answered only from figures we publish. */
import { num } from "./format";
import type { Scorecard } from "./scores";
import type { Station } from "./types";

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

  const vote = s.electoral?.results.at(-1);
  const audit = s.municipality?.audit.at(-1);
  if (s.municipality?.name || vote) {
    const bits: string[] = [];
    if (s.municipality?.name) bits.push(`${s.name} falls under ${s.municipality.name}.`);
    if (audit) bits.push(`Its ${audit.year} audit by the Auditor-General: ${audit.label.toLowerCase()}.`);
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
