/**
 * The free branded agent pack (Sprint 2, 4R): an agent's name, agency and phone, kept only in this browser's
 * localStorage and written onto the printed report and pack by the browser. Nothing here, or in
 * scripts/agent.ts, sends them anywhere: no form, no request, no analytics, no share link carries them.
 * Pure and client-safe; unit-tested.
 */

export interface Agent {
  name: string;
  agency: string;
  phone: string;
}

/** The one localStorage key. Clearing it removes every trace. */
export const AGENT_KEY = "zastats-agent";
export const AGENT_LIMITS = { name: 60, agency: 60, phone: 20 } as const;

/** The locked wording: an agent can fill in who they are, never change what za-stats says about them. */
export const NOT_ENDORSED = "za-stats does not verify or endorse this agent.";

// Control characters (and the bidi overrides that could reorder the locked sentence) never reach the page.
// eslint-disable-next-line no-control-regex
const CONTROL = /[\u0000-\u001f\u007f-\u009f‎‏‪-‮⁦-⁩]/g;

function clip(v: unknown, max: number): string {
  return typeof v === "string"
    ? v.replace(CONTROL, " ").replace(/\s+/g, " ").trim().slice(0, max).trim()
    : "";
}

/** A stored or typed agent, cleaned: trimmed, length-limited, phone digits and + ( ) - only. Null without a name. */
export function cleanAgent(raw: unknown): Agent | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const name = clip(r.name, AGENT_LIMITS.name);
  if (!name) return null;
  return {
    name,
    agency: clip(r.agency, AGENT_LIMITS.agency),
    phone: clip(r.phone, AGENT_LIMITS.phone)
      .replace(/[^\d+() -]/g, "")
      .trim(),
  };
}

/** "Prepared by Pieter Botha, Example Realty (082 555 0101) using za-stats. za-stats does not verify or endorse this agent." */
export function agentLine(a: Agent): string {
  const who = `${a.name}${a.agency ? `, ${a.agency}` : ""}${a.phone ? ` (${a.phone})` : ""}`;
  return `Prepared by ${who} using za-stats. ${NOT_ENDORSED}`;
}

/**
 * A WhatsApp share link for a page: wa.me with only the page's own address and a fixed line of text. It never
 * carries the agent's details (the B2 acceptance test checks every request while a branded pack prints).
 */
export function whatsappHref(title: string, pageUrl: string): string {
  return `https://wa.me/?text=${encodeURIComponent(`${title}: ${pageUrl}`)}`;
}
