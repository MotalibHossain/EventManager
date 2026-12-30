'use client';
import NextLink from 'next/link';
import { usePathname, useRouter as useNextRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import type { Result } from '@/lib/api';
import type { Bi } from '@/cards/types';

// Moving between the pages is the work of Next.js. The tabs of one event are one page, whose data is there already, so between
// them only the address changes: that takes no time and asks the server for nothing.

export { usePathname, useSearchParams };

const pageOf = (path: string) => { const [, first, id] = path.split('/'); return first === 'events' && id ? `event ${id}` : path; };
const stays = (url: URL) => pageOf(url.pathname) === pageOf(location.pathname);

let next: ReturnType<typeof useNextRouter> | null = null;
/** Lets `go` work outside of components too. Stands once in the frame of the app. */
export function Navigator() { const router = useNextRouter(); useEffect(() => { next = router; }, [router]); return null; }

export function go(to: string, replace = false) {
  const url = new URL(to, location.href);
  if (url.origin !== location.origin || !next) { location.assign(to); return; }
  if (!stays(url)) { next[replace ? 'replace' : 'push'](url.pathname + url.search + url.hash); return; }
  const same = url.pathname === location.pathname;
  history[replace ? 'replaceState' : 'pushState'](null, '', url);
  if (!same) scrollTo(0, 0);
}

/** A link inside the app. Pages with a number in their address are not fetched in advance: a long list would ask for all of them. */
export function Link({ href, ...rest }: Omit<React.ComponentProps<typeof NextLink>, 'href'> & { href: string }) {
  return <NextLink href={href} prefetch={/^\/(events|designs)\/./.test(href) ? false : undefined} onNavigate={e => { if (stays(new URL(href, location.href))) { e.preventDefault(); go(href); } }} {...rest} />;
}

/** Goes up whenever a page should ask the database again. */
let round = 0;
const again = new Set<() => void>();
export const refresh = () => { round++; again.forEach(f => f()); };
export function useRouter() { return useMemo(() => ({ push: (to: string) => go(to), replace: (to: string) => go(to, true), refresh }), []); }

const kept = new Map<string, unknown>(), soon = new Map<string, { answer: Promise<Result<unknown>>; at: number }>(), FRESH = 20_000;
/** Ask for what a page needs before it is there. An answer that nobody has used for a while is asked for again. */
export const prepare = (key: string, ask: () => Promise<Result<unknown>>) => {
  if (Date.now() - (soon.get(key)?.at ?? 0) < FRESH) return;
  const answer = ask();
  soon.set(key, { answer, at: Date.now() });
  answer.catch(() => { if (soon.get(key)?.answer === answer) soon.delete(key); });
};
/** The prepared answer, for one use only. */
export const take = <T,>(key: string) => { const s = soon.get(key); soon.delete(key); return s && Date.now() - s.at < FRESH ? (s.answer as Promise<Result<T>>) : undefined; };
/** Forget everything of the last person, so the next one on this computer never sees it. */
export const forget = () => { kept.clear(); soon.clear(); };

/**
 * What a page needs from the database. A page that was open before shows at once what it had, while the newest is fetched.
 */
export function useLoad<T>(key: string, load: () => Promise<Result<T>>) {
  const [state, set] = useState<{ key: string; data?: T; error?: Bi }>(() => ({ key, data: kept.get(key) as T | undefined })), latest = useRef(load), n = useSyncExternalStore(f => { again.add(f); return () => { again.delete(f); }; }, () => round, () => round);
  useEffect(() => { latest.current = load; });
  const [tries, setTries] = useState(0);
  useEffect(() => {
    let on = true;
    set(s => (s.key === key ? s : { key, data: kept.get(key) as T | undefined }));
    (take<T>(key) ?? latest.current()).then(r => {
      if (r.ok) kept.set(key, r.data);
      if (on) set(s => (r.ok ? { key, data: r.data } : { key, data: s.key === key ? s.data : undefined, error: r.error }));
    }, () => on && set(s => ({ key, data: s.key === key ? s.data : undefined, error: { en: 'No connection. Check the internet.', bn: 'সংযোগ নেই। ইন্টারনেট দেখুন।' } })));
    return () => { on = false; };
  }, [key, n, tries]);
  const retry = useCallback(() => { set({ key }); setTries(t => t + 1); }, [key]);
  return state.key === key ? { ...state, retry } : { key, data: kept.get(key) as T | undefined, error: undefined, retry };
}
