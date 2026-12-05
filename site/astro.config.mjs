// @ts-check
import { defineConfig } from "astro/config";

// GitHub Pages serves this repository at https://<owner>.github.io/<repo>/.
// Override with SITE_URL / BASE_PATH for a custom domain.
const site = process.env.SITE_URL ?? "https://gab-wyk.github.io";
const base = process.env.BASE_PATH ?? "/zonal-stats-2";

export default defineConfig({
  site,
  base,
  trailingSlash: "always",
  build: { format: "directory", inlineStylesheets: "auto" },
  prefetch: { prefetchAll: false, defaultStrategy: "hover" },
  vite: {
    build: { chunkSizeWarningLimit: 1200 },
    worker: { format: "es" },
  },
});
