// Type size for every era: one floor and one player setting.
//
// · The floor: no text below 11 px (Apple HIG: 11 pt is the smallest legible size on a phone).
//   Smaller numbers in the code or the era templates are raised to it.
// · «Розмір письма» (the folio's setting): every size is multiplied by --fs on the stage root. Headings grow
//   at half the rate (--fs-big), the way Dynamic Type grows body text more than titles, so the big
//   newspaper headlines and the year do not break their lines.
// The map's own plan labels are drawn in plan units and follow the zoom; see CityMap/PlanArt.

export const MIN_TEXT = 11;
/** sizes above this are headings and scale at half the rate */
const BIG = 18;

export type TextSize = 'n' | 'l' | 'xl';
export const TEXT_SIZES: { id: TextSize; t: string; fs: number }[] = [
  { id: 'n', t: 'Звичайне', fs: 1 },
  { id: 'l', t: 'Велике', fs: 1.12 },
  { id: 'xl', t: 'Дуже велике', fs: 1.25 }
];

/** a font size for a style object: px number or a CSS length; raised to the floor and tied to the setting */
export function fz(v: number | string | undefined): string | undefined {
  if (v == null || v === '') return undefined;
  const n = typeof v === 'number' ? v : /^\s*([\d.]+)px\s*$/.test(v) ? parseFloat(v) : NaN;
  if (Number.isNaN(n)) return String(v); // em, %, calc(): leave as written
  const px = Math.max(MIN_TEXT, n);
  return `calc(${px}px * var(${px > BIG ? '--fs-big' : '--fs'}, 1))`;
}

let FS_NOW = 1;
/** the reader's size right now, for drawings in their own units (the city plan) */
export const fsNow = () => FS_NOW;
/** the smallest legible label in plan units at this zoom (one plan unit is 5 px at zoom 1) */
export const planMinUnits = (zoom: number) => (MIN_TEXT * FS_NOW) / (5 * zoom);

/** the CSS variables for the stage root */
export function textVars(id: TextSize): Record<string, number> {
  const fs = (TEXT_SIZES.find((x) => x.id === id) || TEXT_SIZES[0]).fs;
  FS_NOW = fs;
  return { '--fs': fs, '--fs-big': 1 + (fs - 1) / 2, '--fs-plan': fs };
}

// the player's choice lives apart from the save: it belongs to the reader, not to the dynasty
const KEY = 'corrupted.prefs.v1';
export function loadTextSize(): TextSize {
  try { const p = JSON.parse(localStorage.getItem(KEY) || '{}'); if (p.text === 'l' || p.text === 'xl') return p.text; } catch { /* no storage */ }
  return 'n';
}
export function saveTextSize(id: TextSize) {
  try { const p = JSON.parse(localStorage.getItem(KEY) || '{}'); p.text = id; localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* no storage */ }
}
