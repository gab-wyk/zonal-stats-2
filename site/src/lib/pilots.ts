/**
 * The suburb pilot (Sprint 2): at most 50 suburb pages, chosen in the pipeline by a fixed rule
 * (pipeline/zastats/pilots.py, published on /about/#suburb-pilot). The words each page leads with live here,
 * pure, so tests can hold them to the ruling: H1 "[Suburb]: crime for the [Precinct] police area", a first
 * sentence that names the precinct and says the figures cover the whole police area, and never "safe".
 */
import { num } from "./format";

export interface PilotSchool {
  name: string;
  km: number;
  sector: string;
  phase: string;
  nsc_pct: number | null;
}
export interface Pilot {
  slug: string;
  name: string;
  station_id: string;
  /** Other precincts the suburb's name is mapped in, within 5 km: it straddles their boundary. */
  also: string[];
  lat: number;
  lon: number;
  /** Distinct schools and places nearby carrying the suburb's name (the "well known" test). */
  named: number;
  named_examples: string[];
  /** The suburb's mapped centre from the precinct's police station. */
  position: { km: number; bearing: string };
  schools: PilotSchool[];
  /** High schools within `km` of the suburb, and how many have a public NSC result (the schools gate). */
  schools_near: { high: number; rated: number; km: number };
  amenities: { key: string; label: string; name: string; km: number }[];
  stations: { id: string; name: string; km: number }[];
}

/** A pilot as the search box needs it: small enough to inline in the home page. */
export interface PilotLink {
  slug: string;
  name: string;
  precinct: string;
}

export const pilotPath = (slug: string) => `suburb/${slug}/`;

export const pilotH1 = (p: Pick<Pilot, "name">, precinct: string) =>
  `${p.name}: crime for the ${precinct} police area`;

const km = (x: number) => (x < 1 ? "under 1 km" : `${num(x, 1)} km`);

/** The first sentence: names the precinct, and says the figures are for the whole police area. */
export function pilotLead(p: Pick<Pilot, "name">, precinct: string): string {
  return `${p.name} is in the ${precinct} police area, and the crime figures on this page are for the whole ${precinct} police area, not for ${p.name} alone.`;
}

/** Where the suburb sits: from the precinct's police station, and which stations are nearest to it. */
export function pilotWhere(p: Pilot, precinct: string): string {
  const own = `${p.name}'s mapped centre is ${km(p.position.km)} ${p.position.bearing} of ${precinct} police station.`;
  const near = p.stations.map((s) => `${s.name} (${km(s.km)})`);
  return `${own} The police stations nearest to it are ${near.slice(0, -1).join(", ")}${near.length > 1 ? " and " : ""}${near.at(-1)}.`;
}

/** The schools gate, applied to the suburb's own high schools: never a pass-rate comparison on a minority. */
export function pilotSchoolsLine(p: Pilot): string {
  const { high, rated, km: r } = p.schools_near;
  if (!high) return `No high school is mapped within ${num(r)} km of ${p.name}'s centre.`;
  const base = `${rated} of the ${high} high schools within ${num(r)} km of ${p.name}'s centre have a public matric (NSC) result.`;
  return rated * 2 > high
    ? base
    : `${base} Independent schools mostly write the IEB, which publishes no school-level results, so the schools here are not rated.`;
}

/** Words a pilot title or H1 must never carry (Red Team phase 0, B3; Sprint 2 gate). */
export const PILOT_BANNED = /\bsafe(st|ty)?\b|is it safe/i;
