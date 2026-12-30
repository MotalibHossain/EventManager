import type { Lang } from '@/cards/types';
import { SITE, said, SECTIONS, waNumber, type Site } from '@/lib/site';
import { dateParts, digits } from '@/lib/text';

// The places in the public pages that follow the settings of the website. Next.js makes the pages with the first values. Before
// a page is sent, the Worker writes the settings into it (src/server/site.ts), and in the browser React fills the same places
// with the same words. Both ask here, so they always agree. In the HTML the places are marked:
//   data-s="email"       the text of this setting
//   data-href="email"    a link to it
//   data-if="email"      only there when it is filled in; data-unless is the opposite

export function placesOf(s: Site, signups: boolean, lang: Lang) {
  const text: Record<string, string> = {
    notice: said(s.notice, lang), headline: said(s.headline, lang), lead: said(s.lead, lang), tagline: said(s.tagline, lang), owner: said(s.owner, lang), address: said(s.address, lang),
    email: s.email, phone: s.phone && digits(s.phone)[lang], whatsapp: s.whatsapp && digits(s.whatsapp)[lang], date: dateParts(s.policyDate)?.plain[lang] ?? s.policyDate, year: digits(new Date(Date.now() + 6 * 36e5).getUTCFullYear())[lang], more: said(s.policyMore, lang), facebook: s.facebook, youtube: s.youtube,
  };
  const link: Record<string, string> = { email: `mailto:${s.email}`, phone: `tel:${digits(s.phone).en.replace(/[^\d+]/g, '')}`, whatsapp: `https://wa.me/${waNumber(s.whatsapp)}`, facebook: s.facebook, youtube: s.youtube };
  const on: Record<string, boolean> = {
    ...Object.fromEntries(Object.entries(text).map(([k, v]) => [k, Boolean(v)])), ...Object.fromEntries(SECTIONS.map(k => [k, !s.hide.includes(k)])),
    contact: Boolean(s.email || s.phone || s.whatsapp || text.address), social: Boolean(s.facebook || s.youtube), reach: Boolean(s.email || s.phone || s.whatsapp), languages: s.langs.length > 1, signups,
  };
  return { text, link, on };
}
export const linesOf = (text: string) => text.split('\n').filter(Boolean);

const FIRST: Record<Lang, string> = SITE.name;
/** The name of the website instead of the one the pages were written with. */
export const renamed = (text: string, s: Site, put = (name: string) => name) => (['en', 'bn'] as const).reduce((out, l) => (s.name[l] === FIRST[l] ? out : out.replaceAll(FIRST[l], () => put(s.name[l]))), text);
/** The same for all words of a page at once. */
export function renamedAll<T>(words: T, s: Site): T {
  if (typeof words === 'string') return renamed(words, s) as T;
  if (Array.isArray(words)) return words.map(x => renamedAll(x, s)) as T;
  return words && typeof words === 'object' ? (Object.fromEntries(Object.entries(words).map(([k, v]) => [k, renamedAll(v, s)])) as T) : words;
}
