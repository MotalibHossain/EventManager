import { toLatinDigits } from './text';

// Sizes are always kept in millimetres. Whoever measures in inches types and reads inches.

export type Unit = 'mm' | 'in';
const INCH = 25.4, near = (n: number, places: number) => Math.round(n * 10 ** places) / 10 ** places;
export const toMm = (n: number, unit: Unit) => near(unit === 'in' ? n * INCH : n, 3);
/** The number as it is shown: 54 or 2.126. For reading at a glance, two places are enough. */
export const inUnit = (mm: number, unit: Unit, places = unit === 'in' ? 3 : 2) => String(near(unit === 'in' ? mm / INCH : mm, places));
/** The limits as round numbers that lie inside the real ones. */
export const limits = (min: number, max: number, unit: Unit) => (unit === 'mm' ? [min, max] : [Math.ceil((min / INCH) * 100 - 1e-9) / 100, Math.floor((max / INCH) * 100 + 1e-9) / 100]);
/** "2,5", "২.৫" and "2.5" are the same number. Null while it is not a number yet. */
export function numberIn(text: string) {
  const s = toLatinDigits(text).replace(',', '.').replace(/\s|mm|in(ch(es)?)?|"|মিমি|ইঞ্চি/gi, '');
  return /^-?(\d+\.?\d*|\.\d+)$/.test(s) ? Number(s) : null;
}
