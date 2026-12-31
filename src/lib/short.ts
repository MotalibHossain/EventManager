import type { Lang } from '@/cards/types';
import { clubIn, pathOf, type Kind } from './link';
import type { EventData } from './types';

// Short links are now self-hosted: the Worker at /s/CODE looks up the code in the `shorts` table and redirects.
// Old is.gd links in the database keep working. New links are created server-side (server/events.ts, makeShorts).

export const isShort = (url: unknown): url is string => typeof url === 'string' && (/^\/s\/\w{4,16}$/.test(url) || /^https:\/\/is\.gd\/\w{5,30}$/.test(url));
/** One link to be made: where it leads and the name it should have. */
export type Wish = { long: string; name: string };

const END = { en: '', bn: '_bn', card: '_id' };
/** The page of an event, an invitation, a card or a form, with its short name. */
export function wish(site: string, e: Pick<EventData, 'org' | 'orgShort'>, kind: Kind, code: string, lang?: Lang): Wish {
  const end = `${code}${END[lang ?? 'card']}`, club = clubIn(e).replace(/\W+/g, '_').slice(0, 29 - end.length).replace(/_+$/, '');
  return { long: `${site}${pathOf(e, kind, code, site)}${lang ? `?l=${lang}` : ''}`, name: club ? `${club}_${end}` : end };
}

export type Trouble = 'away';
