/**
 * Who is responsible for the personal information the site collects (POPIA s18), and what each email list
 * is for, in one place: the privacy page, every sign-up form and the release checks read from here, so a
 * form can never promise something the privacy page does not say. Pure; unit-tested.
 */

/** Shown, and caught by scripts/check-release.mjs, when the owner has not named the responsible party yet. */
export const RESPONSIBLE_PARTY_MISSING = "Responsible party not yet named";

export interface ResponsibleParty {
  /** The person or organisation responsible for the information (POPIA's "responsible party"). */
  name: string;
  /** A postal or email address where they can be reached. */
  contact: string;
}

type Env = Record<string, string | undefined>;

/** From PUBLIC_RESPONSIBLE_PARTY and PUBLIC_RESPONSIBLE_CONTACT; null unless both are set. */
export function responsibleParty(env: Env): ResponsibleParty | null {
  const name = env.PUBLIC_RESPONSIBLE_PARTY?.trim();
  const contact = env.PUBLIC_RESPONSIBLE_CONTACT?.trim();
  return name && contact ? { name, contact } : null;
}

/**
 * The party for a build. A release build (ZASTATS_RELEASE=1, set only by the deploy workflow) without one
 * fails: no page that collects an email address may go live without naming who is responsible for it.
 */
export function requireResponsibleParty(env: Env): ResponsibleParty | null {
  const p = responsibleParty(env);
  if (!p && env.ZASTATS_RELEASE === "1")
    throw new Error(
      "ZASTATS_RELEASE=1 but PUBLIC_RESPONSIBLE_PARTY or PUBLIC_RESPONSIBLE_CONTACT is not set: the privacy page must name the responsible party (POPIA s18) before a release.",
    );
  return p;
}

export type ListKey = "alerts" | "agents";

/** What each list is for, word for word on the form and the privacy page. */
export const SIGNUP_LISTS: Record<
  ListKey,
  { name: string; purpose: string; forArea: (area: string, region: string) => string }
> = {
  alerts: {
    name: "Quarterly area figures",
    purpose:
      "One email each quarter, when SAPS publishes new crime figures: what changed in your city or province, with the line for the area you signed up from. Nothing else.",
    forArea: (area, region) =>
      `One email each quarter, when SAPS publishes new crime figures: what changed in ${region}, with ${area}'s line in it. Nothing else.`,
  },
  agents: {
    name: "Free agent pack",
    purpose:
      "One email, once, when the free agent pack opens. Then we delete your address unless you sign up for something else.",
    forArea: () =>
      "One email, once, when the free agent pack opens. Then we delete your address unless you sign up for something else.",
  },
};
