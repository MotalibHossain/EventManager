import type { FontId } from './types';

type FontInfo = {
  label: string;
  family: string;
  /** Height of a capital letter, used to centre text by eye instead of by its empty line box. */
  cap: number;
  weights: number[];
  widths?: number[];
  /** Print file for a weight. Variable fonts use one file for all weights. */
  file: (weight: number) => string;
  variable?: boolean;
};

// Every font covers English and Bangla, and is served by this site, so cards look the same offline.
export const FONTS: Record<FontId, FontInfo> = {
  anek: { label: 'Anek Bangla', family: 'Card Anek', cap: 0.639, weights: [400, 500, 600, 700, 800], widths: [75, 87.5, 100, 112.5, 125], file: () => 'anek', variable: true },
  hind: { label: 'Hind Siliguri', family: 'Card Hind', cap: 0.679, weights: [400, 500, 600, 700], file: w => `hind-${w}` },
  notoserif: { label: 'Noto Serif Bengali', family: 'Card Noto Serif', cap: 0.65, weights: [400, 500, 600, 700, 800], file: () => 'notoserif', variable: true },
  baloo: { label: 'Baloo Da 2', family: 'Card Baloo', cap: 0.602, weights: [400, 500, 600, 700, 800], file: () => 'baloo', variable: true },
  tiro: { label: 'Tiro Bangla', family: 'Card Tiro', cap: 0.66, weights: [400], file: () => 'tiro' },
  galada: { label: 'Galada', family: 'Card Galada', cap: 0.7, weights: [400], file: () => 'galada' },
};

/** The nearest weight this font really has. */
export function weightOf(font: FontId, weight: number) {
  return FONTS[font].weights.reduce((best, w) => (Math.abs(w - weight) < Math.abs(best - weight) ? w : best));
}

// The canvas "font" shorthand only takes these names for letter width.
const WIDTH_NAMES: Record<number, string> = { 75: 'condensed', 87.5: 'semi-condensed', 100: 'normal', 112.5: 'semi-expanded', 125: 'expanded' };
export const canvasFont = (font: FontId, weight: number, width: number, px: number) =>
  `${WIDTH_NAMES[width] ?? 'normal'} ${weight} ${px}px "${FONTS[font].family}"`;

/** One font file. A browser asks for it only once: after a break in the connection, a new try needs a new face with the same settings. */
async function arrive(id: FontId, weight: number) {
  const { family, file } = FONTS[id];
  try { await document.fonts.load(canvasFont(id, weight, 100, 40), 'Aক'); return; } catch { /* tried again below, until the connection is back */ }
  const of = [...document.fonts].find(f => f.status === 'error' && f.family.replace(/["']/g, '') === family && (FONTS[id].variable || f.weight === String(weight) || FONTS[id].weights.length === 1));
  for (let wait = 1000; ; wait = Math.min(wait * 2, 10_000)) {
    await new Promise(go => setTimeout(go, wait));
    try { document.fonts.add(await new FontFace(family, `url(/fonts/${file(weight)}.woff2)`, { weight: of?.weight, stretch: of?.stretch, display: 'swap' }).load()); return; } catch { /* the next try */ }
  }
}

let ready: Promise<void> | null = null;
/** Text must not be measured before its font has arrived, or names would be fitted to the wrong width. */
export function loadCardFonts() {
  return (ready ??= Promise.all((Object.keys(FONTS) as FontId[]).flatMap(id => (FONTS[id].variable ? [FONTS[id].weights[0]] : FONTS[id].weights).map(w => arrive(id, w)))).then(() => undefined));
}
