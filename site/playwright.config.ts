import { defineConfig, devices } from "@playwright/test";

const base = process.env.BASE_PATH ?? "/zonal-stats-2";

export default defineConfig({
  testDir: "e2e",
  timeout: 30_000,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: `http://localhost:4321${base}/`,
    // Locally, point at an installed Chrome: CHROME_PATH=/usr/bin/google-chrome
    launchOptions: process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {},
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command: "npx astro preview --port 4321",
    url: `http://localhost:4321${base}/`,
    reuseExistingServer: !process.env.CI,
  },
});
