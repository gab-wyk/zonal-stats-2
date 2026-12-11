/**
 * Sprint 2 acceptance, in a real browser: A2 (a suburb search lands on its pilot page), B2 (printing a branded
 * pack sends none of the agent's details anywhere), and reports and packs printing on exactly two A4 pages.
 */
import { expect, test, type Page, type Request } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.route(/openfreemap|nominatim|elevation-tiles-prod/, (route) => route.abort());
});

/** Pages in a PDF: one "/Type /Page" object per page ("/Type /Pages" is the tree, not a page). */
const pdfPages = (pdf: Buffer) => (pdf.toString("latin1").match(/\/Type\s*\/Page(?![s\w])/g) ?? []).length;

const AGENT = {
  name: "Pieter Vandermerwe-Testagent",
  agency: "Kliprivier Testhuis Eiendomme",
  phone: "082 555 0199",
};

/** Every way a request could carry a field: URL, body and headers, raw and encoded. */
function carries(req: Request, values: string[]): string | null {
  const hay = [req.url(), req.postData() ?? "", JSON.stringify(req.headers())].join("\n");
  const variants = values.flatMap((v) => [
    v,
    encodeURIComponent(v),
    encodeURIComponent(v).replace(/%20/g, "+"),
    v.replace(/\s/g, ""),
    v.split(" ")[0]!,
  ]);
  const hit = variants.find((v) => v.length >= 5 && hay.toLowerCase().includes(v.toLowerCase()));
  return hit ? `${req.method()} ${req.url()} carries "${hit}"` : null;
}

async function brand(page: Page) {
  await page.addInitScript((a) => localStorage.setItem("zastats-agent", JSON.stringify(a)), AGENT);
}

test("A2: searching 'Bryanston' lands on its suburb page, which names its precinct first", async ({
  page,
}) => {
  await page.goto("./");
  const box = page.getByLabel("Type a suburb, town or street address");
  await box.fill("Bryanston");
  await expect(page.getByRole("link", { name: /Bryanston.*Suburb page/ })).toBeVisible();
  await box.press("Enter");
  await expect(page).toHaveURL(/\/suburb\/bryanston\/$/);
  const h1 = page.getByRole("heading", { level: 1 });
  await expect(h1).toHaveText("Bryanston: crime for the Randburg police area");
  const lead = (await page.locator("[data-pilot-lead]").innerText()).split(". ")[0]!;
  expect(lead).toMatch(
    /^Bryanston is in the Randburg police area, and the crime figures on this page are for the whole Randburg police area/,
  );
  await expect(page.locator("[data-pilot-lead]")).toContainText("Sandton");
  expect(await page.title()).not.toMatch(/safe/i);
  // Something of Bryanston's own: its schools (gate applied) and nearest places.
  await expect(page.locator("[data-pilot-schools]")).toContainText(/not rated/);
  await expect(page.locator(".pilot-schools li", { hasText: "Bryanston High School" })).toBeVisible();
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/suburb\/bryanston\/$/);
});

test("B2: a branded Douglasdale pack prints with the agent's line and sends their details nowhere", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "PDF printing needs Chromium");
  const leaks: string[] = [];
  const requests: string[] = [];
  page.on("request", (req) => {
    requests.push(req.url());
    const hit = carries(req, Object.values(AGENT));
    if (hit) leaks.push(hit);
  });
  await brand(page);
  await page.goto("./pack/?ids=douglasdale,sandton,randburg");
  await expect(page.locator("#pack-one table")).toBeVisible();
  const line = page.locator("[data-agent-line]").first();
  await expect(line).toContainText(
    `Prepared by ${AGENT.name}, ${AGENT.agency} (${AGENT.phone}) using za-stats. za-stats does not verify or endorse this agent.`,
  );
  await expect(line).toContainText("Issued");
  await expect(page.locator("[data-agent-line]:not([hidden])")).toHaveCount(2);
  // The WhatsApp link carries the pack's address, never the agent.
  const wa = await page.locator("[data-whatsapp]").getAttribute("href");
  expect(wa).toMatch(/^https:\/\/wa\.me\/\?text=/);
  for (const v of Object.values(AGENT)) expect(decodeURIComponent(wa!)).not.toContain(v);
  // Print it: the print dialog's own path (beforeprint, print media), then a PDF.
  await page.evaluate(() => window.dispatchEvent(new Event("beforeprint")));
  await page.emulateMedia({ media: "print" });
  const pdf = await page.pdf({ format: "A4", printBackground: true });
  expect(pdfPages(pdf)).toBe(2);
  // And the branded Douglasdale report the same way.
  await page.emulateMedia({ media: null });
  await page.goto("./area/douglasdale/report/");
  await expect(page.locator("[data-agent-line]").first()).toContainText(AGENT.name);
  await page.evaluate(() => window.dispatchEvent(new Event("beforeprint")));
  expect(pdfPages(await page.pdf({ format: "A4", printBackground: true }))).toBe(2);
  // B2: the network log while printing a branded pack has 0 requests carrying the agent's fields.
  expect(requests.length).toBeGreaterThan(3);
  expect(leaks).toEqual([]);
});

test("the agent's details are typed and cleared only in this browser", async ({ page }) => {
  const posts: string[] = [];
  page.on("request", (r) => {
    if (r.method() !== "GET") posts.push(r.url());
  });
  await page.goto("./area/douglasdale/report/");
  await page.getByText("Add your name for printing").click();
  await page.locator('[data-agent-field="name"]').fill("Thandi Example");
  await expect(page.locator("[data-agent-line]").first()).toContainText(
    "Prepared by Thandi Example using za-stats.",
  );
  expect(await page.evaluate(() => localStorage.getItem("zastats-agent"))).toContain("Thandi Example");
  await page.getByRole("button", { name: "Clear" }).click();
  await expect(page.locator("[data-agent-line]").first()).toBeHidden();
  expect(await page.evaluate(() => localStorage.getItem("zastats-agent"))).toBeNull();
  expect(posts).toEqual([]);
});

test("reports still print on exactly two A4 pages, branded or not, with the new notes", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "PDF printing needs Chromium");
  // Bramley: the F1 clinic line; Point: the F2 theft-from-cars note; Rondebosch: the F4 fragile label.
  for (const id of ["bramley", "point", "rondebosch", "sea-point", "douglasdale"]) {
    await page.goto(`./area/${id}/report/`);
    await page.evaluate(() => window.dispatchEvent(new Event("beforeprint")));
    expect(pdfPages(await page.pdf({ format: "A4", printBackground: true })), `${id} unbranded`).toBe(2);
  }
  await brand(page);
  for (const id of ["bramley", "point"]) {
    await page.goto(`./area/${id}/report/`);
    await expect(page.locator("[data-agent-line]").first()).toBeVisible();
    await page.evaluate(() => window.dispatchEvent(new Event("beforeprint")));
    expect(pdfPages(await page.pdf({ format: "A4", printBackground: true })), `${id} branded`).toBe(2);
  }
});
