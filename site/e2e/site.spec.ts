import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// Third-party services are not part of these tests.
test.beforeEach(async ({ page }) => {
  await page.route(/openfreemap|nominatim/, (route) => route.abort());
});

test("search finds a renamed area by its old name", async ({ page }) => {
  await page.goto("./");
  await page.getByLabel("Address, suburb or town").fill("Grahamstown");
  const result = page.getByRole("link", { name: /Makhanda/ }).first();
  await expect(result).toBeVisible();
  await result.click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Makhanda");
});

test("area profile shows key figures, map controls and a chart", async ({ page }) => {
  await page.goto("./area/sandton/");
  await expect(page.getByText("Safety tier", { exact: true }).first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Night-time activity" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "People and place" })).toBeVisible();
  await expect(page.locator("canvas#trend")).toBeVisible();
  await expect(page.getByRole("table").first()).toBeVisible();
});

test("area profile shows the analysis: findings, expected, peers and trends", async ({ page }) => {
  await page.goto("./area/gugulethu/");
  await expect(page.getByRole("heading", { name: "What the numbers say" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Key findings" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Actual against expected" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Compared with the most similar areas" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Ten-year trends" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Crime vs expected" })).toBeVisible();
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
  await page.getByLabel("Address, suburb or town").fill("Fresnaye");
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
