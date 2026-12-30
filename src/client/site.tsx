'use client';
import { useSyncExternalStore } from 'react';
import { SiteLogo } from '@/components/SiteLogo';
import { changedOnly, drawn, colorsOf, logoUrl, lookTag, siteOf, type Site } from '@/lib/site';
import type { Lang } from '@/cards/types';

// The settings of the website. The Worker writes them into every page before it is sent (src/server/site.ts), so they are there
// from the first moment. Next.js made the pages with the first values.

type Now = { site: Site; /** Whether new accounts can be created. */ signups: boolean };
const read = (text?: string | null): Now => { const { look, signups = true } = JSON.parse(text || '{}'); return { site: siteOf(look), signups }; };
let now = read(typeof document === 'undefined' ? null : document.getElementById('site')?.textContent);
const listeners = new Set<() => void>(), listen = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; }, current = () => now;
export const site = () => now.site;
export const useSiteNow = () => useSyncExternalStore(listen, current, current);
export const useSite = () => useSiteNow().site;

/** Shows a look on this screen only, for example while a colour is being chosen. */
export function tryLook(s: Site) {
  const had = document.getElementById('look'), box = had ?? Object.assign(document.createElement('style'), { id: 'look' });
  box.textContent = lookTag(s); if (!had) document.head.append(box);
}
const put = (n: Now) => { now = n; tryLook(n.site); listeners.forEach(f => f()); };
export const setSite = (changed: Partial<Site>) => put({ ...now, site: siteOf(changed) });

// While working on the website the Worker does not stand in front of the pages, so they ask for the settings.
if (process.env.NODE_ENV === 'development' && typeof document !== 'undefined') fetch('/site/settings').then(r => r.text()).then(text => { const n = read(text); if (JSON.stringify(changedOnly(n.site)) !== '{}' || !n.signups) put(n); }, () => {});

/** The logo of the website, or its sign and name. */
export const Logo = (p: { lang: Lang; dark?: boolean; className?: string }) => <SiteLogo site={useSite()} {...p} />;

/** The picture in the tab of the browser, and the colour around the page on a phone. */
export function SiteHead() {
  const s = useSite();
  return <><meta name="theme-color" content={colorsOf(s).main} /><link rel="icon" href={logoUrl(s) || drawn(s, '/favicon.svg')} /></>;
}
