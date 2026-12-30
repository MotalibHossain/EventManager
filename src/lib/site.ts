import type { Bi, Lang, Photo } from '@/cards/types';
import { BRAND, DRAWN, isHex, palette, recolour, type Chosen, type Palette } from './colour';
import { bi } from './text';

// What the super admin sets for the whole website: name and logo, languages, colours and letters, the first page, the contact
// and what the policies need to know. The table `site` keeps only what differs from the first values below, under the key `look`.

/** The letters of the pages. Every font lies on the website itself, so no other company learns who reads a page. */
export const FONTS = {
  jakarta: { name: 'Plus Jakarta Sans', bn: 'Anek Bangla', css: `'Plus Jakarta Sans', 'Anek Bangla UI'`, faces: [] },
  anek: { name: 'Anek', bn: 'Anek Bangla', css: `'Anek Latin UI', 'Anek Bangla UI'`, faces: [['Anek Latin UI', 'anek-latin', '400 800']] },
  hind: { name: 'Hind Siliguri', bn: 'Hind Siliguri', css: `'Hind Siliguri UI'`, faces: [['Hind Siliguri UI', 'hind-400', '400'], ['Hind Siliguri UI', 'hind-500', '500'], ['Hind Siliguri UI', 'hind-600', '600'], ['Hind Siliguri UI', 'hind-700', '700 800']] },
  baloo: { name: 'Baloo Da 2', bn: 'Baloo Da 2', css: `'Baloo Da UI'`, faces: [['Baloo Da UI', 'baloo', '400 800']] },
  serif: { name: 'Noto Serif', bn: 'Noto Serif Bengali', css: `'Noto Serif UI'`, faces: [['Noto Serif UI', 'notoserif', '100 900']] },
} satisfies Record<string, { name: string; bn: string; css: string; faces: [string, string, string][] }>;
export type SiteFont = keyof typeof FONTS;
const LAST = `'Noto Sans Bengali', system-ui, sans-serif`;
export const fontCss = (f: SiteFont) => `${FONTS[f].css}, ${LAST}`;
export const faceCss = (...list: SiteFont[]) => [...new Set(list)].flatMap(f => FONTS[f].faces).map(([name, file, weight]) => `@font-face{font-family:'${name}';src:url('/fonts/${file}.woff2') format('woff2');font-weight:${weight};font-display:swap}`).join('');

/** Colours that go well together: the main colour carries white text, the accent marks what matters most. */
export const PALETTES: { id: string; name: Bi; main: string; accent: string }[] = [
  { id: 'ocean', name: bi('Ocean', 'সাগর'), main: BRAND.main, accent: BRAND.accent },
  { id: 'forest', name: bi('Forest', 'অরণ্য'), main: '#1d4d3a', accent: '#f2b441' },
  { id: 'maroon', name: bi('Maroon', 'মেরুন'), main: '#6b1d36', accent: '#f0b44c' },
  { id: 'lagoon', name: bi('Lagoon', 'হ্রদ'), main: '#0d5564', accent: '#ff9566' },
  { id: 'indigo', name: bi('Indigo', 'নীল'), main: '#2a3278', accent: '#7ad0f0' },
  { id: 'violet', name: bi('Violet', 'বেগুনি'), main: '#43307d', accent: '#f4a259' },
  { id: 'emerald', name: bi('Green and red', 'লাল-সবুজ'), main: '#00553c', accent: '#ef5a63' },
  { id: 'slate', name: bi('Slate', 'স্লেট'), main: '#24323f', accent: '#f5b83d' },
];

/** The sections of the first page that may be left out. The opening and the footer always stay. */
export const SECTIONS = ['features', 'how', 'uses', 'care', 'questions'] as const;
export type Section = (typeof SECTIONS)[number];
export type Corners = 'straight' | 'soft' | 'round';

export type Site = {
  name: Bi; tagline: Bi; logo: Photo | null; /** The name stands beside the logo. */ withName: boolean;
  /** The languages in use. The first one is shown to visitors who have not chosen yet. */
  langs: Lang[];
  main: string; accent: string; /** Empty = follows from the main colour. */ heading: string; text: string;
  font: SiteFont; heads: SiteFont; corners: Corners; large: boolean;
  notice: Bi; headline: Bi; lead: Bi; hide: Section[];
  email: string; phone: string; whatsapp: string; address: Bi; facebook: string; youtube: string;
  /** Who is responsible for the website, for the policies. */
  owner: Bi; /** The date that stands on the policies. */ policyDate: string; /** An own paragraph at the end of the privacy policy. */ policyMore: Bi;
  search: boolean;
};

export const SITE: Site = {
  name: bi('EventManager', 'ইভেন্টম্যানেজার'), tagline: bi(), logo: null, withName: true,
  langs: ['en', 'bn'],
  main: BRAND.main, accent: BRAND.accent, heading: '', text: '',
  font: 'jakarta', heads: 'jakarta', corners: 'soft', large: false,
  notice: bi(), headline: bi(), lead: bi(), hide: [],
  email: '', phone: '', whatsapp: '', address: bi(), facebook: '', youtube: '',
  owner: bi(), policyDate: '2026-12-30', policyMore: bi(),
  search: true,
};

// ---- Checks ----

const line = (v: unknown, most: number, rows = false) => String(v ?? '').normalize('NFC').replace(rows ? /[\u0000-\u0009\u000b-\u001f\u007f]+/g : /[\u0000-\u001f\u007f]+/g, ' ').replace(/[ \t]+/g, ' ').trim().slice(0, most);
const web = (v: unknown) => { const s = line(v, 300); if (!s) return ''; try { const u = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`); return u.protocol === 'https:' || u.protocol === 'http:' ? u.href.replace(/^http:/, 'https:') : ''; } catch { return ''; } };
const TEXTS: Partial<Record<keyof Site, number>> = { name: 60, tagline: 120, notice: 200, headline: 120, lead: 400, address: 200, owner: 120, policyMore: 3000 };

/** Only what a website setting may be. Anything else that somebody sends is left out. */
export function cleanSite(input: unknown): Partial<Site> {
  const out: Record<string, unknown> = {}, given = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>;
  for (const [k, v] of Object.entries(given)) {
    const most = TEXTS[k as keyof Site];
    if (most) { const b = (v ?? {}) as Partial<Bi>; out[k] = bi(line(b.en, most, k === 'policyMore'), line(b.bn, most, k === 'policyMore')); continue; }
    switch (k as keyof Site) {
      case 'logo': { const p = v as Photo | null; out.logo = p && /^[0-9a-f]{24}$/.test(p.id) && p.w > 0 && p.h > 0 ? { id: p.id, w: Math.round(p.w), h: Math.round(p.h) } : null; break; }
      case 'langs': { const l = [...new Set(Array.isArray(v) ? v : [])].filter(x => x === 'en' || x === 'bn'); if (l.length) out.langs = l; break; }
      case 'main': case 'accent': if (isHex(v)) out[k] = v.toLowerCase(); break;
      case 'heading': case 'text': out[k] = isHex(v) ? v.toLowerCase() : ''; break;
      case 'font': case 'heads': if (Object.hasOwn(FONTS, String(v))) out[k] = v; break;
      case 'corners': if (v === 'straight' || v === 'soft' || v === 'round') out.corners = v; break;
      case 'withName': case 'large': case 'search': out[k] = Boolean(v); break;
      case 'hide': out.hide = SECTIONS.filter(s => Array.isArray(v) && v.includes(s)); break;
      case 'email': { const s = line(v, 160); out.email = /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']{2,}$/.test(s) ? s : ''; break; }
      case 'phone': out.phone = line(v, 40).replace(/[^\d০-৯+()\-\s,]/g, ''); break;
      case 'whatsapp': out.whatsapp = line(v, 30).replace(/[০-৯]/g, d => String('০১২৩৪৫৬৭৮৯'.indexOf(d))).replace(/[^\d+]/g, ''); break;
      case 'facebook': case 'youtube': out[k] = web(v); break;
      case 'policyDate': if (/^\d{4}-\d\d-\d\d$/.test(String(v))) out.policyDate = v; break;
    }
  }
  return out as Partial<Site>;
}
/** The settings with the first values where nothing else was chosen. A name in one language only counts for both. */
export function siteOf(own: Partial<Site> | null | undefined): Site {
  const s = { ...SITE, ...own }, both = (b: Bi, first: Bi) => (b.en || b.bn ? bi(b.en || b.bn, b.bn || b.en) : first);
  return { ...s, name: both(s.name, SITE.name) };
}
/** What is worth keeping: the settings that differ from the first ones. */
export const changedOnly = (s: Partial<Site>) => Object.fromEntries(Object.entries(s).filter(([k, v]) => JSON.stringify(v) !== JSON.stringify(SITE[k as keyof Site]))) as Partial<Site>;

// ---- Helpers for the pages ----

export const said = (b: Bi, lang: Lang) => b[lang] || b.en || b.bn;
export const colorsOf = (s: Pick<Site, keyof Chosen>) => palette(s);
/** The name and logo of the website are still those of EventManager, so its drawn logo can stand there. */
export const isOriginal = (s: Site) => !s.logo && s.name.en === SITE.name.en && s.name.bn === SITE.name.bn;
/** Drawings in other colours have an address of their own, which holds the two colours, and a dash when the letters EM have to go. The Worker makes them (server/site.ts). */
export const drawn = (s: Site, file: string) => (s.main === BRAND.main && s.accent === BRAND.accent && isOriginal(s) ? file : `/t/${s.main.slice(1)}${s.accent.slice(1)}${isOriginal(s) ? '' : '-'}${file}`);
export const inColours = (svg: string, key: string) => recolour(svg, palette({ main: `#${key.slice(0, 6)}`, accent: `#${key.slice(6)}`, heading: '', text: '' }));
export const logoUrl = (s: Site) => (s.logo ? `/site/logo?v=${s.logo.id}` : '');
/** A number for wa.me: only digits, and the country in front. */
export const waNumber = (s: string) => { const n = s.replace(/\D/g, '').replace(/^00/, ''); return /^01\d{9}$/.test(n) ? `88${n}` : n; };

/** The names of the colours in the style sheets. All pages share them: the first page, the guest pages and the app. */
export const NAMES: Record<keyof Palette, string> = {
  main: 'ocean', main2: 'ocean-2', night: 'night', deep: 'deep', deep2: 'deep-2', deep3: 'deep-3', sky: 'sky', sky2: 'sky-2', accent: 'aqua', accentHover: 'aqua-2', accentWash: 'aqua-wash', mint: 'mint', onAccent: 'on-aqua',
  heading: 'ink', text: 'soft', ground: 'light', foam: 'foam', line: 'line', edge: 'edge', wash: 'wash', tint: 'tint', mist: 'pale',
};
const ROUND: Record<Corners, number> = { straight: 0.3, soft: 1, round: 1.7 };
/** The look of the website as CSS: the variables that all pages use, and the fonts that were chosen. Empty while everything is as it was drawn. */
export function lookCss(s: Site) {
  if ((['main', 'accent', 'heading', 'text', 'font', 'heads', 'corners', 'large'] as const).every(k => s[k] === SITE[k])) return '';
  const set = [...Object.entries(colorsOf(s)).map(([k, x]) => `--${NAMES[k as keyof Palette]}:${x}`), `--font:${fontCss(s.font)}`, `--heads:${fontCss(s.heads)}`, `--round:${ROUND[s.corners]}`, ...(s.large ? ['--size:1.1'] : [])];
  // Written twice, the name counts more than the first values of a style sheet, wherever that one stands.
  return `${faceCss(s.font, s.heads)}:root:root{${set.join(';')}}`;
}
/** The whole look for the head of a page. With another name, the letters EM disappear from the drawings. */
export const lookTag = (s: Site) => `${lookCss(s)}${isOriginal(s) ? '' : '.em{display:none}'}`;
/** The colours of an inline drawing as variables, so it follows the look without being drawn again. */
export const asVariables = (svg: string) => svg.replace(/#[0-9a-f]{6}\b/gi, h => { const k = DRAWN[h.toLowerCase()]; return k ? `var(--${NAMES[k]})` : h; });
