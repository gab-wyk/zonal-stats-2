/** Read chart colours from CSS custom properties so charts follow light/dark mode. */
export function cssVar(name: string, el: Element = document.documentElement): string {
  return getComputedStyle(el).getPropertyValue(name).trim();
}
