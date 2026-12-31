import type { Lang } from '@/cards/types';
import { clubIn, pathOf, type Kind } from './link';
import type { EventData } from './types';

// Short links are now self-hosted: the Worker at /s/CODE looks up the code in the `shorts` table and redirects.
// Old is.gd links in the database keep working. New links are created server-side (server/events.ts, makeShorts).

export const isShort = (url: unknown): url is string => typeof url === 'string' && (/^\/s\/\w{4,16}$/.test(url) || /^https:\/\/is\.gd\/\w{5,30}$/.test(url));
/** The page of this website that an address means: an event, an invitation, a card or a form. Null for anything else. The host is left
    out on purpose: a short link opens the page here, so nobody can use it to send people to another website. */
export function pageIn(long: unknown): string | null {
  if (typeof long !== 'string' || long.length > 400 || !/^https?:\/\//.test(long) || !URL.canParse(long)) return null;
  const { pathname, search } = new URL(long);
  return /^(\/[A-Za-z0-9][\w-]{0,59})?\/[icer]\/[\w-]{1,60}$/.test(pathname) ? pathname + search : null;
}
/** One link to be made: where it leads and the name it should have. */
export type Wish = { long: string; name: string };

const END = { en: '', bn: '_bn', card: '_id' };
/** The page of an event, an invitation, a card or a form, with its short name. */
export function wish(site: string, e: Pick<EventData, 'org' | 'orgShort'>, kind: Kind, code: string, lang?: Lang): Wish {
  const end = `${code}${END[lang ?? 'card']}`, club = clubIn(e).replace(/\W+/g, '_').slice(0, 29 - end.length).replace(/_+$/, '');
  return { long: `${site}${pathOf(e, kind, code, site)}${lang ? `?l=${lang}` : ''}`, name: club ? `${club}_${end}` : end };
}

export type Trouble = 'away';
