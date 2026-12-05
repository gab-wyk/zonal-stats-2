/** Base-aware URLs: the site is served under a sub-path on GitHub Pages. */

const BASE = import.meta.env.BASE_URL.replace(/\/?$/, "/");

export function url(path = ""): string {
  return BASE + path.replace(/^\//, "");
}

export function stationUrl(id: string): string {
  return url(`station/${encodeURIComponent(id)}/`);
}

export function provinceUrl(slug: string): string {
  return url(`province/${slug}/`);
}

export function dataUrl(file: string): string {
  return url(`data/${file}`);
}
