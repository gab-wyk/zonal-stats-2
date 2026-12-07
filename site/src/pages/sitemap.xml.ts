import type { APIRoute } from "astro";
import { getIndex, getMeta } from "../lib/data";
import { slug } from "../lib/format";
import { groups } from "../lib/rankings";

export const GET: APIRoute = ({ site }) => {
  const base = import.meta.env.BASE_URL.replace(/\/?$/, "/");
  const lastmod = getMeta().generated_at.slice(0, 10);
  const index = getIndex();
  const paths = [
    "",
    "compare/",
    "finder/",
    "rankings/",
    "agents/",
    "about/",
    "province/",
    ...[...new Set(index.map((r) => r.province))].map((p) => `province/${slug(p)}/`),
    ...index.map((r) => `area/${r.id}/`),
    ...groups().map((g) => `rankings/${g.slug}/`),
  ];
  const urls = paths
    .map((p) => `<url><loc>${new URL(base + p, site).href}</loc><lastmod>${lastmod}</lastmod></url>`)
    .join("");
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`,
    {
      headers: { "Content-Type": "application/xml; charset=utf-8" },
    },
  );
};
