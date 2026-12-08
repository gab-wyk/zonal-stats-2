import type { APIRoute } from "astro";

/**
 * Crawlers read robots.txt only at the root of a host. While the site lives under a sub-path
 * (GitHub Pages project site), this file is not read: submit the sitemap in Search Console.
 * With a custom domain (BASE_PATH="") it is served at the root and works as written.
 * Reports and embeds are not blocked here: crawlers must fetch them to see their noindex.
 */
export const GET: APIRoute = ({ site }) => {
  const sitemap = new URL(`${import.meta.env.BASE_URL.replace(/\/?$/, "/")}sitemap.xml`, site);
  return new Response(`User-agent: *\nAllow: /\n\nSitemap: ${sitemap.href}\n`, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
};
