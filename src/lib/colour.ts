import { rgb } from './ink';

// Colours that follow from a few chosen ones. Everything is worked out in OKLCH: lightness, strength and hue as the eye sees
// them, so a tint of green looks as light as the same tint of blue.

type Lch = [l: number, c: number, h: number];
const flat = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), bent = (v: number) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);
export const isHex = (s: unknown): s is string => typeof s === 'string' && /^#[0-9a-f]{6}$/i.test(s);

export function lch(hex: string): Lch {
  const [r, g, b] = rgb(hex).map(v => flat(v / 255));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [L, Math.hypot(A, B), ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360];
}
const parts = ([L, C, H]: Lch) => {
  const a = C * Math.cos((H * Math.PI) / 180), b = C * Math.sin((H * Math.PI) / 180), l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
};
/** The nearest colour a screen can show: too strong ones lose strength, never lightness. */
export function hex([L, C, H]: Lch) {
  let c = C, p = parts([L, c, H]);
  while (c > 0.002 && p.some(v => v < -0.0005 || v > 1.0005)) { c *= 0.96; p = parts([L, c, H]); }
  return `#${p.map(v => Math.round(bent(Math.min(1, Math.max(0, v))) * 255).toString(16).padStart(2, '0')).join('')}`;
}

const light = (h: string) => { const [r, g, b] = rgb(h).map(v => flat(v / 255)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
/** How well one colour reads on another: 1 is not at all, 4.5 is enough for text, 21 is black on white. */
export const contrast = (a: string, b: string) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
/** The colour itself when it reads well enough on `ground`, else the nearest darker one that does. */
export function readable(color: string, ground = '#ffffff', least = 4.6) {
  let [l, c, h] = lch(color), out = color.toLowerCase();
  while (contrast(out, ground) < least && l > 0.05) { l -= 0.01; out = hex([l, c, h]); }
  return out;
}

export type Chosen = { main: string; accent: string; heading: string; text: string };
export const BRAND: Chosen = { main: '#0b3c6f', accent: '#3cc4b5', heading: '', text: '' };
export type Palette = Record<'main' | 'main2' | 'night' | 'deep' | 'deep2' | 'deep3' | 'sky' | 'sky2' | 'accent' | 'accentHover' | 'accentWash' | 'mint' | 'onAccent' | 'heading' | 'text' | 'ground' | 'foam' | 'line' | 'edge' | 'wash' | 'tint' | 'mist', string>;

/** The colours of the brand guide, as they are used on the pages. */
const OCEAN: Palette = {
  main: '#0b3c6f', main2: '#123f70', night: '#072c54', deep: '#124a85', deep2: '#1a5794', deep3: '#0f4479', sky: '#2f70b5', sky2: '#a9cde8',
  accent: '#3cc4b5', accentHover: '#63d6c9', accentWash: '#d9f4f0', mint: '#a9e4dc', onAccent: '#0b3c6f',
  heading: '#0b3c6f', text: '#48627d', ground: '#ebf5f9', foam: '#f5fafc', line: '#d5e5ee', edge: '#a8c1d1', wash: '#e1eef7', tint: '#d6e7f2', mist: '#dcebf5',
};
/** All colours of the website from the two or four that were chosen. Text always stays readable: a colour that is too light is taken darker. */
export function palette(c: Chosen): Palette {
  const own = c.main.toLowerCase() === BRAND.main && c.accent.toLowerCase() === BRAND.accent;
  let p = OCEAN;
  if (!own) {
    // White words stand on the main colour everywhere, so it has to be dark enough for them.
    const main = readable(c.main, '#ffffff', 5.6), [l, s, h] = lch(main), k = Math.min(1, s / 0.07), [al, as, ah] = lch(c.accent), accent = c.accent.toLowerCase(), tint = (L: number, C: number) => hex([L, C * k, h]);
    const onAccent = contrast(main, accent) >= 4.5 ? main : contrast('#ffffff', accent) >= 4 ? '#ffffff' : hex([0.2, 0.02 * k, h]), deep = Math.min(0.5, l + 0.05), sky = readable(hex([0.55, Math.max(0.03, Math.min(0.16, s * 1.25)), h]));
    p = {
      main, main2: hex([l + 0.015, s, h]), night: hex([l * 0.8, s * 0.9, h]), deep: hex([deep, s * 1.05, h]), deep2: hex([deep + 0.045, s * 1.05, h]), deep3: hex([deep - 0.02, s * 1.05, h]), sky, sky2: hex([0.83, Math.min(0.055, lch(sky)[1] * 0.45), h]),
      accent, accentHover: hex([Math.min(0.95, al + 0.05), as * 0.95, ah]), accentWash: hex([0.945, Math.min(0.04, as * 0.35), ah]), mint: hex([0.87, Math.min(0.07, as * 0.6), ah]), onAccent,
      heading: main, text: tint(0.488, 0.052), ground: tint(0.963, 0.013), foam: tint(0.982, 0.007), line: tint(0.912, 0.022), edge: tint(0.795, 0.035), wash: tint(0.944, 0.021), tint: tint(0.918, 0.026), mist: tint(0.93, 0.024),
    };
  }
  return { ...p, heading: isHex(c.heading) ? readable(c.heading) : p.heading, text: isHex(c.text) ? readable(c.text, p.ground) : p.text };
}

/** The colours of the drawings, each with its place in the palette. */
export const DRAWN: Record<string, keyof Palette> = {
  '#0b3c6f': 'main', '#123f70': 'main2', '#072c54': 'night', '#04203f': 'night', '#124a85': 'deep', '#1a5794': 'deep2', '#0f4479': 'deep3', '#2f70b5': 'sky', '#a9cde8': 'sky2', '#3cc4b5': 'accent', '#a9e4dc': 'mint',
};
/** Gives drawings the colours of the website. Skin, hair, flowers and paper stay as they are. */
export const recolour = (svg: string, p: Palette) => svg.replace(/#[0-9a-f]{6}\b/gi, h => { const k = DRAWN[h.toLowerCase()]; return k ? p[k] : h; });
