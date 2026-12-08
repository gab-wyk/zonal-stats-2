import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// Third-party services are not part of these tests.
test.beforeEach(async ({ page }) => {
  await page.route(/openfreemap|nominatim|elevation-tiles-prod/, (route) => route.abort());
});

test("search finds a renamed area by its old name", async ({ page }) => {
  await page.goto("./");
  await page.getByLabel("Suburb, town or address").fill("Grahamstown");
  const result = page.getByRole("link", { name: /Makhanda/ }).first();
  await expect(result).toBeVisible();
  await result.click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Makhanda");
});

test("area profile shows key figures, map controls and a chart", async ({ page }) => {
  await page.goto("./area/sandton/");
  await expect(page.getByRole("heading", { name: "At a glance" })).toBeVisible();
  await expect(page.getByText("Violent crime", { exact: true }).first()).toBeVisible();
  await expect(page.getByLabel("Shade the map by")).toHaveValue("none");
  await expect(page.locator(".zmap-profile [data-measure]")).toHaveCount(0);
  await page.getByText(/Shops, clinics, transport/).click();
  await expect(page.getByRole("heading", { name: "People and place" })).toBeVisible();
  await page.getByText(/Every crime, the ten-year trend/).click();
  await expect(page.locator("canvas#trend")).toBeVisible();
  await expect(page.getByRole("table").first()).toBeVisible();
});

test("area profile shows the analysis: findings, expected, peers and trends", async ({ page }) => {
  await page.goto("./area/gugulethu/");
  await page.getByText(/Every crime, the ten-year trend/).click();
  await expect(page.getByRole("heading", { name: "What the numbers say" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Key findings" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Actual against expected" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Compared with the most similar areas" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Ten-year trends" })).toBeVisible();
  await expect(page.getByLabel("Shade the map by").locator('option[value="pop"]')).toHaveText(
    "Where people live",
  );
});

test("national analysis page renders its charts and tables", async ({ page }) => {
  await page.goto("./analysis/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("How crime varies across South Africa");
  await expect(page.locator("canvas#lorenz")).toBeVisible();
  await expect(page.locator("canvas#scatter-light")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Correlations" })).toBeVisible();
});

test("compare keeps its state in the URL", async ({ page }) => {
  await page.goto("./compare/?ids=sandton,makhanda");
  await expect(page.getByRole("link", { name: "Sandton" })).toBeVisible();
  await page.getByRole("button", { name: "Remove Sandton" }).click();
  await expect(page).toHaveURL(/ids=makhanda$/);
});

test("v1 report links redirect to the v2 area page", async ({ page }) => {
  await page.goto("./report.html?id=grahamstown");
  await expect(page).toHaveURL(/area\/makhanda\/$/);
});

test("old station links forward to the area page", async ({ page }) => {
  await page.goto("./station/sandton/");
  await expect(page).toHaveURL(/area\/sandton\/$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Sandton");
});

test("search finds an area by a suburb inside it", async ({ page }) => {
  await page.goto("./");
  await page.getByLabel("Suburb, town or address").fill("Fresnaye");
  const result = page.getByRole("link", { name: /Sea Point/ }).first();
  await expect(result).toBeVisible();
  await expect(result).toContainText("Takes in Fresnaye");
});

test("crafted links cannot inject markup", async ({ page }) => {
  let dialog = false;
  page.on("dialog", (d) => {
    dialog = true;
    void d.dismiss();
  });
  await page.goto("./compare/?ids=<img src=x onerror=alert(1)>");
  await page.goto("./?q=<img src=x onerror=alert(1)>");
  await page.waitForTimeout(500);
  expect(dialog).toBe(false);
});

for (const path of [
  "./",
  "./area/sandton/",
  "./analysis/",
  "./compare/?ids=sandton",
  "./about/",
  "./province/gauteng/",
  "./area/sea-point/report/",
  "./rankings/cape-town/",
  "./agents/",
  "./finder/",
  "./area/sea-point/embed/",
]) {
  test(`no serious accessibility issues on ${path}`, async ({ page }) => {
    await page.goto(path);
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa"])
      .disableRules(["region"])
      .analyze();
    const serious = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
    expect(serious.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
  });
}

test("area page answers the common questions and links to its report", async ({ page }) => {
  await page.goto("./area/sea-point/");
  await expect(page.getByRole("heading", { name: "Questions about Sea Point" })).toBeVisible();
  await page.getByText("Is Sea Point safe?").click();
  await expect(page.getByText(/Violent crime \(murder/)).toBeVisible();
  await page.getByRole("link", { name: "Area report (PDF)" }).click();
  await expect(page).toHaveURL(/area\/sea-point\/report\/$/);
  await expect(page.getByRole("button", { name: "Print or save as PDF" })).toBeVisible();
});

test("saving an area puts it on the home page", async ({ page }) => {
  await page.goto("./area/sandton/");
  await page.getByRole("button", { name: /Save area/ }).click();
  await expect(page.getByRole("button", { name: /Saved/ })).toHaveAttribute("aria-pressed", "true");
  await page.goto("./");
  await expect(page.getByRole("heading", { name: "Your saved areas" })).toBeVisible();
  await expect(page.locator("#saved-list").getByRole("link", { name: /Sandton/ })).toBeVisible();
});

test("rankings and agents pages render", async ({ page }) => {
  await page.goto("./rankings/cape-town/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Cape Town: areas ranked");
  await expect(page.getByRole("heading", { name: "Lowest violent crime" })).toBeVisible();
  await page.goto("./agents/");
  await expect(page.getByRole("heading", { name: "Pricing" })).toBeVisible();
});

test("area finder ranks areas for a preset and keeps it in the URL", async ({ page }) => {
  await page.goto("./finder/");
  await page.getByRole("button", { name: "Families" }).click();
  await page.getByLabel("Where").selectOption({ label: "Cape Town" });
  await expect(page).toHaveURL(/for=families/);
  await expect(page.getByRole("status")).toContainText(/out of \d+ areas/);
  await expect(page.locator("#finder-results li").first()).toContainText("% match");
});

test("area page shows a plain summary, safer alternatives and an embeddable scorecard", async ({ page }) => {
  await page.goto("./area/sea-point/");
  await expect(page.locator(".rating")).toHaveCount(5);
  await expect(
    page.getByText(/The biggest problem is theft from cars: [\d\s]+ per 100 000 residents/),
  ).toBeVisible();
  // Sea Point has no neighbour or peer that is lower on both kinds of crime; Randburg does.
  await page.goto("./area/randburg/");
  await expect(page.getByRole("heading", { name: "Like Randburg, with less crime" })).toBeVisible();
  await page.goto("./area/sea-point/embed/");
  await expect(page.getByRole("link", { name: /Full profile on za-stats/ })).toBeVisible();
});

test("area page shows schools, getting around and council services", async ({ page }) => {
  await page.goto("./area/sea-point/");
  await page.getByText("All 5 schools").click();
  await page.getByText(/Shops, clinics, transport/).click();
  await page.getByText(/Water, power, finances/).click();
  const schools = page.locator("#schools");
  await expect(schools.getByRole("heading", { name: "Schools" })).toBeVisible();
  await expect(schools.getByRole("cell", { name: "Sea Point High School" })).toBeVisible();
  await expect(page.locator("#getting-around li", { hasText: /^Hospital/ })).toContainText("km");
  await expect(page.locator("#services").getByText("Piped water in the home or yard")).toBeVisible();
  await expect(page.locator("#services").getByText("Bills collected")).toBeVisible();
  await page.getByText("What are the schools like in Sea Point?").click();
  await expect(page.getByText(/Highest matric pass rates/)).toBeVisible();
});

test("an area SAPS publishes nothing for gets no safety rating and points to its neighbour", async ({
  page,
}) => {
  await page.goto("./area/weza/");
  await expect(page.locator(".area-verdict")).toContainText("SAPS publishes no crime figures for Weza");
  await expect(page.getByText(/Crime here is probably recorded at/).first()).toBeVisible();
  await expect(page.locator(".rb")).toHaveCount(0);
});

test("search finds every Soweto area and shows the area page's words", async ({ page }) => {
  await page.goto("./");
  await page.getByLabel("Suburb, town or address").fill("Soweto");
  await expect(page.locator(".result-group")).toContainText("Soweto is covered by");
  await expect(page.getByRole("link", { name: /Moroka/ })).toBeVisible();
  await expect(page.locator(".result").first()).toContainText(
    /Violent crime (very low|low|average|high|very high)/,
  );
  await expect(page.locator(".results")).not.toContainText(/Critical|Elevated|Moderate/);
});

test("compare shows the ratings side by side, with residents and rates per resident", async ({ page }) => {
  await page.goto("./compare/?ids=sea-point,moroka");
  await expect(page.getByRole("rowheader", { name: "Residents (Census 2022)" })).toBeVisible();
  await expect(page.getByRole("rowheader", { name: "Violent crime" })).toBeVisible();
  await expect(page.getByRole("rowheader", { name: "Murder" })).toBeVisible();
  await expect(page.locator("#out")).not.toContainText(/National rank|Overall crime level/);
});

test("the finder asks where first and says when its data fails", async ({ page }) => {
  await page.goto("./finder/");
  await expect(page.getByRole("status")).toContainText("Choose a city or province");
  await expect(page.locator("#finder-results li")).toHaveCount(0);
  await page.route(/finder-data\.json/, (route) => route.abort());
  await page.goto("./finder/?in=all");
  await expect(page.getByRole("status")).toContainText("didn't load");
});

test("home page map has a measure picker and a key", async ({ page }) => {
  await page.goto("./");
  const pick = page.getByLabel("Colour areas by");
  await expect(pick).toHaveValue("rate");
  await expect(pick.locator("optgroup")).toHaveCount(2);
  await expect(page.locator(".zmap-explore [data-blurb]")).toContainText("Serious crime per resident");
});
