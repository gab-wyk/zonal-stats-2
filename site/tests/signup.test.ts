import { describe, expect, it } from "vitest";
import { requireResponsibleParty, responsibleParty, SIGNUP_LISTS } from "../src/lib/signup";

describe("privacy responsible party (1R)", () => {
  const named = { PUBLIC_RESPONSIBLE_PARTY: "A. Owner", PUBLIC_RESPONSIBLE_CONTACT: "owner@example.org" };
  it("needs both a name and a contact", () => {
    expect(responsibleParty(named)).toEqual({ name: "A. Owner", contact: "owner@example.org" });
    expect(responsibleParty({ PUBLIC_RESPONSIBLE_PARTY: "A. Owner" })).toBeNull();
    expect(responsibleParty({ PUBLIC_RESPONSIBLE_PARTY: " ", PUBLIC_RESPONSIBLE_CONTACT: "x" })).toBeNull();
  });
  it("fails a release build without one, and lets a pull-request build through", () => {
    expect(() => requireResponsibleParty({ ZASTATS_RELEASE: "1" })).toThrow(/responsible party/);
    expect(requireResponsibleParty({})).toBeNull();
    expect(requireResponsibleParty({ ...named, ZASTATS_RELEASE: "1" })?.name).toBe("A. Owner");
  });
  it("gives each list its own purpose", () => {
    expect(SIGNUP_LISTS.alerts.purpose).not.toBe(SIGNUP_LISTS.agents.purpose);
    expect(SIGNUP_LISTS.alerts.forArea("Sea Point", "Cape Town")).toContain("Sea Point");
  });
});
