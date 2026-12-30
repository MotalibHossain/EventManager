import type { Lang } from '@/cards/types';
import { clubIn, pathOf, type Kind } from './link';
import type { EventData } from './types';

// Short links that begin with the name of the organisation instead of the address of this website: https://is.gd/iTechEys_CODE.
// The service is is.gd: free, without an account, and its links do not end. The browser of the organiser asks for them, because
// the service counts per internet address (200 in an hour). What was made is kept in the table `shorts`.

export const SERVICE = 'https://is.gd';
export const isShort = (url: unknown): url is string => typeof url === 'string' && /^https:\/\/is\.gd\/\w{5,30}$/.test(url);
/** One link to be made: where it leads and the name it should have. */
export type Wish = { long: string; name: string };

const END = { en: '', bn: '_bn', card: '_id' };
/** The page of an event, an invitation, a card or a form, with its short name. A card has no language of its own. */
export function wish(site: string, e: Pick<EventData, 'org' | 'orgShort'>, kind: Kind, code: string, lang?: Lang): Wish {
  // The service takes 30 letters, digits and low lines. The code comes last and whole: it is what nobody can guess.
  const end = `${code}${END[lang ?? 'card']}`, club = clubIn(e).replace(/\W+/g, '_').slice(0, 29 - end.length).replace(/_+$/, '');
  return { long: `${site}${pathOf(e, kind, code, site)}${lang ? `?l=${lang}` : ''}`, name: club ? `${club}_${end}` : end };
}

export type Trouble = 'often' | 'refused' | 'away';
export class NoShort extends Error { constructor(public why: Trouble) { super(why); } }

const ask = async (long: string, name: string) => {
  const r = await fetch(`${SERVICE}/create.php?${new URLSearchParams({ format: 'json', url: long, shorturl: name })}`, { signal: AbortSignal.timeout(12_000) });
  return (await r.json()) as { shorturl?: string; errorcode?: number };
};
/** Ask the service for one link. A name that is taken already gets two more letters. */
export async function shorten({ long, name }: Wish): Promise<string> {
  try {
    for (let i = 0; i < 3; i++) {
      const more = i ? `_${Math.random().toString(36).slice(2, 4).padEnd(2, 'x')}` : '', at = name.lastIndexOf('_', name.length - 11);
      // The name of the organisation gives way, never the code.
      const [club, rest] = at > 0 ? [name.slice(0, at), name.slice(at)] : ['', name], r = await ask(long, `${club.slice(0, Math.max(0, 30 - rest.length - more.length))}${rest}${more}`);
      const url = r.shorturl?.replace(/^http:/, 'https:');
      if (isShort(url)) return url;
      if (r.errorcode === 3) throw new NoShort('often');
      if (r.errorcode !== 2) throw new NoShort(r.errorcode === 1 ? 'refused' : 'away');
    }
    throw new NoShort('refused');
  } catch (x) { throw x instanceof NoShort ? x : new NoShort('away'); }
}
