/**
 * Map symbols for the OpenStreetMap amenity categories, in the pipeline's
 * order (schools, health, pharmacies, food, transport, parks, libraries).
 * Each is a white glyph on a disc in the category colour, drawn on a 24-unit
 * grid. Pure strings, so both the map (as images) and the key (inline) use them.
 */

/** White glyphs; `C` is replaced with the disc colour where a cut-out line is needed. */
const GLYPHS: string[] = [
  // Schools: mortarboard.
  '<path d="M12 5 3 9.5l9 4.5 7-3.5V15h1.6V9.5z"/><path d="M7 12.6v2.6c0 1.4 2.3 2.6 5 2.6s5-1.2 5-2.6v-2.6l-5 2.5z"/>',
  // Clinics and hospitals: cross.
  '<path d="M10 5h4v5h5v4h-5v5h-4v-5H5v-4h5z"/>',
  // Pharmacies: capsule.
  '<path d="M7.4 16.6a3.6 3.6 0 0 1 0-5.1l4.1-4.1a3.6 3.6 0 0 1 5.1 5.1l-4.1 4.1a3.6 3.6 0 0 1-5.1 0z"/><path d="M9.5 9.5l5 5" stroke="C" stroke-width="1.6"/>',
  // Food shops: basket.
  '<path d="M4.5 10.5h15l-1.5 7.2a1.8 1.8 0 0 1-1.8 1.4H7.8A1.8 1.8 0 0 1 6 17.7z"/><path d="M8.5 10.5 11 5.5M15.5 10.5 13 5.5" stroke="#fff" stroke-width="1.6" stroke-linecap="round" fill="none"/>',
  // Bus and taxi stops: bus front.
  '<path fill-rule="evenodd" d="M7 4.5h10a2 2 0 0 1 2 2v9.5a1.5 1.5 0 0 1-1 1.4V19h-2.2v-1.5H8.2V19H6v-1.6a1.5 1.5 0 0 1-1-1.4V6.5a2 2 0 0 1 2-2zm-.2 2.8v4.4h10.4V7.3zM8 13.6a1 1 0 1 0 0 2 1 1 0 0 0 0-2zm8 0a1 1 0 1 0 0 2 1 1 0 0 0 0-2z"/>',
  // Parks: tree.
  '<path d="M12 4l4.6 6.2h-2.6l3.7 5.3h-4.5V19h-2.4v-3.5H6.3l3.7-5.3H7.4z"/>',
  // Libraries: open book.
  '<path d="M4.5 6.2c2.3-.9 5-.8 6.7.5v11.6c-1.7-1.2-4.4-1.3-6.7-.4zM12.8 6.7c1.7-1.3 4.4-1.4 6.7-.5v11.7c-2.3-.9-5-.8-6.7.4z"/>',
];

/** A full symbol: disc, ring and glyph, `size` CSS pixels across. */
export function amenitySvg(i: number, color: string, size = 28, ring = "#ffffff"): string {
  const glyph = (GLYPHS[i] ?? '<circle cx="12" cy="12" r="3"/>').replaceAll('"C"', `"${color}"`);
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="-2 -2 28 28">` +
    `<circle cx="12" cy="12" r="12.6" fill="${color}" stroke="${ring}" stroke-width="1.8"/>` +
    `<g fill="#ffffff" transform="translate(1.8 1.8) scale(0.85)">${glyph}</g></svg>`
  );
}
