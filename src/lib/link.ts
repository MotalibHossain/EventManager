import type { EventData } from './types';

// Links that people outside get begin with the name of the organisation: https://website/iTechEys/i/CODE. The code alone
// finds the page, so links and printed QR codes without a name, or with an earlier name, keep working.

/** First parts of addresses that already mean something else on this website. */
const TAKEN = /^(api|files|site|events|designs|settings|account|admin|app|login|signup|forgot|reset|verify|privacy|terms|bn|en|art|brand|fonts|_next|[a-z])$/i;
const plain = (s = '') => s.normalize('NFKD').replace(/[\u0300-\u036f'’.]/g, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40).replace(/-+$/, '');

/** The organisation as a part of an address: "iTechEys", "Green-Valley-Club". Empty when no name in Latin letters is known. */
export function clubIn(e: Pick<EventData, 'org' | 'orgShort'>) {
  const long = plain(e.org?.en), short = plain(e.orgShort?.en), name = long && long.length <= 24 ? long : short || long;
  return TAKEN.test(name) ? `${name}-club` : name;
}
/** i = invitation, c = card, e = page of the event, r = registration form. */
export type Kind = 'i' | 'c' | 'e' | 'r';
/** `site`: the website it stands on. When that address already is the organisation (itecheys.com), the name is not said twice. */
export const pathOf = (e: Pick<EventData, 'org' | 'orgShort'>, kind: Kind, code: string, site = '') => { const club = clubIn(e); return `${club && !inHost(site, club) ? `/${club}` : ''}/${kind}/${code}`; };
const bare = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const inHost = (site: string, club: string) => site.replace(/^https?:\/\//, '').replace(/[:/].*$/, '').split('.').slice(0, -1).some(x => bare(x) === bare(club));
/** "/iTechEys/i/CODE" as its two halves. Null for every other address. */
export function splitClub(path: string) {
  const m = path.match(/^\/([A-Za-z0-9][\w-]{0,59})(\/[icer]\/.+)$/);
  return m && !TAKEN.test(m[1]) ? { club: m[1], path: m[2] } : null;
}
