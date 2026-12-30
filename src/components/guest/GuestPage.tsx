import type { Lang } from '@/cards/types';
import { SiteLogo } from '@/components/SiteLogo';
import { colorsOf, drawn, logoUrl, lookTag, said, type Site } from '@/lib/site';

// The frame of the pages that people open without an account. The Worker turns them into HTML (src/server/pages.tsx) and sends
// no JavaScript with them, so they open at once on any phone.

export type Guest = { site: Site; lang: Lang; t: (en: string, bn: string) => string };
type Props = Guest & { title: string; about?: string; /** The full address of the website, for the picture that WhatsApp shows. */ origin: string; /** Address of the same page, for the other language. */ turn?: string; /** The organisation the page is about, and its logo: WhatsApp then shows them, and not this website. */ club?: string; picture?: string; children: React.ReactNode };

export function GuestPage({ site, lang, t, title, about, origin, turn, club, picture, children }: Props) {
  const other = site.langs.find(l => l !== lang), home = lang === 'bn' ? '/bn/' : '/', look = lookTag(site), logo = <SiteLogo site={site} lang={lang} className="h-6.5" />;
  return (
    <html lang={lang}>
      <head>
        <meta charSet="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /><title>{title}</title>
        <meta name="theme-color" content={colorsOf(site).main} /><link rel="icon" href={logoUrl(site) || drawn(site, '/favicon.svg')} /><link rel="stylesheet" href="/guest.css" />
        {look && <style id="look" dangerouslySetInnerHTML={{ __html: look }} />}
        {about && <><meta name="description" content={about} /><meta property="og:title" content={title} />{club && <meta property="og:site_name" content={club} />}<meta property="og:description" content={club && !about.includes(club) ? `${club}. ${about}` : about} /><meta property="og:type" content="website" />{(picture || !club) && <meta property="og:image" content={`${origin}${picture || logoUrl(site) || '/brand/share.png'}`} />}</>}
      </head>
      <body>
        {children}
        <footer className="grid justify-items-center gap-3 px-5 pt-6.5 pb-7.5 text-[0.95rem] text-soft">
          <a href={home} className="inline-flex items-center gap-2.5 text-soft no-underline [&_b]:text-ink" aria-label={t(`Made with ${said(site.name, 'en')}`, `${said(site.name, 'bn')} দিয়ে তৈরি`)}>{lang === 'bn' ? <>{logo}<span>দিয়ে তৈরি</span></> : <><span>Made with</span>{logo}</>}</a>
          <p className="flex gap-5.5 underline underline-offset-[0.2em]">{turn && other && <a lang={other} href={`${turn}?l=${other}`}>{other === 'bn' ? 'বাংলায় দেখুন' : 'View in English'}</a>}<a href={`${home}privacy`}>{t('Privacy policy', 'গোপনীয়তা নীতি')}</a></p>
        </footer>
      </body>
    </html>
  );
}

export const Lost = ({ title, children }: { title: string; children: string }) => <main className="mx-auto grid w-[min(100%-2.5rem,26rem)] flex-1 content-center gap-3"><h1 className="text-[2rem]">{title}</h1><p>{children}</p></main>;

const PATHS = { calendar: 'M4.5 4.5h11A1.5 1.5 0 0 1 17 6v9a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 3 15V6a1.5 1.5 0 0 1 1.5-1.5zM3 8.5h14M7 3v3M13 3v3', place: 'M10 17.5s5.5-4.6 5.5-9a5.5 5.5 0 0 0-11 0c0 4.4 5.5 9 5.5 9zM10 6.6a2 2 0 1 0 0 4 2 2 0 0 0 0-4z', check: 'M4 10.5l4 4 8-9', list: 'M7 5.5h10M7 10h10M7 14.5h10M3.5 5.5h.01M3.5 10h.01M3.5 14.5h.01' };
export const Icon = ({ name, className = 'size-[1.2em] stroke-[1.8]' }: { name: keyof typeof PATHS; className?: string }) => <svg viewBox="0 0 20 20" className={`flex-none fill-none stroke-current ${className}`} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={PATHS[name]} /></svg>;

const BUTTON = 'inline-flex min-h-11.5 items-center justify-center gap-2.5 rounded-[calc(0.75rem*var(--round))] px-4.5 py-2 font-bold no-underline hover:brightness-108', LOOK = { main: 'bg-aqua text-on-aqua', glass: 'bg-white/14 text-white', plain: 'bg-white text-ocean shadow-[inset_0_0_0_1.5px_var(--edge)]' };
export const button = (look: keyof typeof LOOK) => `${BUTTON} ${LOOK[look]}`;
export const LINK = 'mt-3 font-semibold text-sky underline underline-offset-[0.2em]';

/** The dark head of an event: whose it is, what it is, when and where. */
export const Head = ({ logo, club, before, title, when, venue, color, children }: { logo: string; /** Instead of the colour of the website. */ color?: string; club: string; before?: string; title: string; when?: string; venue?: string; children?: React.ReactNode }) => (
  <header style={color ? { background: color } : undefined} className="bg-ocean pt-6 pb-9.5 text-white [&_:focus-visible]:outline-white">
    <div className="wrap">
      <div className="flex items-center gap-3.5"><span className="grid size-14.5 flex-none place-items-center overflow-hidden rounded-full bg-white p-1.5"><img src={logo} alt="" className="size-full object-contain" /></span><p className="leading-tight font-semibold text-mist">{club}</p></div>
      {before && <p className="mt-8 text-[1.1rem] font-semibold text-mist">{before}</p>}
      <h1 className={`text-[clamp(2.1rem,1.6rem+2.6vw,3rem)] ${before ? 'mt-1.5' : 'mt-8'}`}>{title}</h1>
      {when && <p className="mt-3 text-[1.18rem] font-bold">{when}</p>}{venue && <p className="mt-0.5 text-[1.08rem] text-mist">{venue}</p>}
      {children}
    </div>
  </header>
);
export const mapOf = (venue: { en: string; bn: string }) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(venue.en || venue.bn)}`;
export const Ask = ({ label, number, shown }: { label: string; number: string; shown: string }) => <p className="mt-9.5 border-t border-edge pt-5">{label} <a className="text-sky underline underline-offset-[0.2em]" href={`tel:${number.replace(/[^\d+]/g, '')}`}>{shown}</a></p>;
