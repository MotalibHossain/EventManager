'use client';
import Link from 'next/link';
import { createContext, Fragment, useContext, useLayoutEffect, useMemo, useSyncExternalStore } from 'react';
import { early } from '@/client/early';
import { SiteHead, useSiteNow } from '@/client/site';
import { SiteLogo } from '@/components/SiteLogo';
import { asVariables, drawn, type Site } from '@/lib/site';
import { linesOf, placesOf, renamedAll } from '@/site/places';
import type { Words } from '@/site/words';
import { useLinks } from './links';
import { LOGO } from './logo-size';

// What all public pages need: the words, the language and the settings of the website, and the small parts they are made of.

export type At = '' | 'privacy' | 'terms';
export type PageProps = { w: Words; lang: 'en' | 'bn'; /** The page without its language. */ at?: At };
type Here = Required<PageProps> & ReturnType<typeof placesOf> & { site: Site; home: string; signups: boolean; /** Is this part of the page shown? */ show: (k: string) => boolean; hide: (k: string) => boolean };
const Context = createContext<Here | null>(null);
export const useHere = () => useContext(Context)!;

/** While building, every part stands in the page. The Worker takes out what the settings do not show. */
const BUILDING = typeof window === 'undefined' && process.env.NODE_ENV === 'production';

export function PublicPage({ w: words, lang, at = '', title, about, children }: PageProps & { title: string; about: string; children: React.ReactNode }) {
  const { site, signups } = useSiteNow();
  const here = useMemo<Here>(() => {
    const p = placesOf(site, signups, lang);
    return { ...p, w: renamedAll(words, site), lang, at, site, signups, home: lang === 'bn' ? '/bn/' : '/', show: k => BUILDING || p.on[k], hide: k => BUILDING || !p.on[k] };
  }, [site, signups, words, lang, at]);
  useLinks(lang);
  // Whoever comes from the app or from the other language has the same <html>.
  useLayoutEffect(() => { document.documentElement.lang = lang; }, [lang]);
  return (
    <Context value={here}>
      <title>{renamedAll(title, site)}</title><meta name="description" content={renamedAll(about, site)} /><SiteHead />
      <a className="fixed top-2.5 left-2.5 z-50 -translate-y-20 rounded-lg bg-white px-4 py-2.5 focus:translate-y-0" href="#content">{here.w.skip}</a>
      {children}
    </Context>
  );
}

/** The text of a setting; without one, the words the page was written with. */
export function Say({ k, as: Tag = 'span', children, ...rest }: { k: string; as?: 'span' | 'p' | 'h1'; children?: React.ReactNode } & React.HTMLAttributes<HTMLElement>) {
  const { text } = useHere(), lines = linesOf(text[k] ?? '');
  return <Tag data-s={k} {...rest}>{lines.length ? lines.map((x, i) => <Fragment key={i}>{i > 0 && <br />}{x}</Fragment>) : children}</Tag>;
}
/** A link to the email, the telephone or a page of the operator. With no words of its own it shows what it leads to. */
export function To({ k, children, ...rest }: { k: string; children?: React.ReactNode } & React.AnchorHTMLAttributes<HTMLAnchorElement>) {
  const { text, link } = useHere();
  return <a data-href={k} data-s={children ? undefined : k} href={link[k]} {...rest}>{children ?? text[k]}</a>;
}

export function Logo() {
  const { site, lang, home } = useHere();
  return <Link href={home} className="block w-fit no-underline" data-logo=""><SiteLogo site={site} lang={lang} dark className={LOGO} /></Link>;
}

/** A picture of the website in its colours. */
export const Picture = ({ src, ...rest }: { src: string } & React.ImgHTMLAttributes<HTMLImageElement>) => <img src={drawn(useHere().site, src)} loading="lazy" decoding="async" {...rest} />;
export const Icon = ({ d, className = '' }: { d: string; className?: string }) => <svg viewBox="0 0 20 20" className={`size-[1.15em] flex-none fill-none stroke-current stroke-2 ${className}`} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;
/** A drawing inside the page, so that its people can move. `html` is drawn once, when the file is read. */
export const Drawn = ({ html, box, className, fit, label, onClick }: { html: string; box: string; className?: string; fit?: string; label?: string; onClick?: React.MouseEventHandler<SVGSVGElement> }) => <svg viewBox={box} className={className} preserveAspectRatio={fit} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} onClick={onClick} dangerouslySetInnerHTML={{ __html: html }} />;
export const ready = asVariables;

const none = () => () => {};
/** Somebody who is logged in goes straight to their events. */
export const useInside = () => useSyncExternalStore(none, () => /(?:^|; )em_in=1/.test(document.cookie), () => false);

const BUTTON = 'inline-flex items-center justify-center whitespace-nowrap font-bold leading-tight no-underline transition-colors';
const SIZE = { usual: 'min-h-10.5 rounded-[calc(0.65rem*var(--round))] px-4.5 py-2', big: 'min-h-13 rounded-[calc(0.8rem*var(--round))] px-6 py-2.5 text-[1.08rem] max-phone:flex-auto' };
const LOOK = { aqua: 'bg-aqua text-on-aqua hover:bg-aqua-bright', line: 'text-white shadow-[inset_0_0_0_2px_rgb(255_255_255/0.45)] hover:shadow-[inset_0_0_0_2px_#fff]' };
export const button = (look: keyof typeof LOOK, size: keyof typeof SIZE = 'usual') => `${BUTTON} ${SIZE[size]} ${LOOK[look]}`;

/** A link into the app. When somebody is about to press it, the app already asks for what it will show. */
export function Enter({ href, ...rest }: Omit<React.ComponentProps<typeof Link>, 'href'> & { href: string }) {
  const soon = () => early(href);
  return <Link href={href} onPointerEnter={soon} onTouchStart={soon} onFocus={soon} {...rest} />;
}
/** "Create event". With sign-up closed, only people who have an account can do that. */
export function Create({ big, className = '', children }: { big?: boolean; className?: string; children?: React.ReactNode }) {
  const { w, signups } = useHere(), inside = useInside();
  return <Enter data-new="" className={`${button('aqua', big ? 'big' : 'usual')} ${className}`} href={inside ? '/events?new=1' : signups ? '/signup?next=new' : '/login?next=new'}>{children ?? w.create}</Enter>;
}
export function Login({ className = '' }: { className?: string }) {
  const { w } = useHere(), inside = useInside();
  return <Enter className={className} href={inside ? '/events' : '/login'}>{inside ? w.mine : w.login}</Enter>;
}
/** The links to the sections of the first page. */
export function Sections({ className = '' }: { className?: string }) {
  const { w, at, home, show } = useHere();
  return <>{(['features', 'how', 'uses', 'questions'] as const).map(k => show(k) && (at ? <Link key={k} className={className} href={`${home}#${k}`} data-if={k}>{w[k]}</Link> : <a key={k} className={className} href={`#${k}`} data-if={k}>{w[k]}</a>))}</>;
}
export const SiteName = () => { const { site, lang } = useHere(); return <span>{site.name[lang]}</span>; };
