import Link from 'next/link';
import { Enter, SiteName, Icon, Login, Logo, Say, Sections, To, useHere } from './page';

const LINK = 'no-underline hover:marked hover:text-white aria-[current]:marked aria-[current]:text-white', COLUMN = 'flex flex-col items-start gap-2 not-italic max-tablet:flex-[1_1_40%]';
const Head = ({ children }: { children: string }) => <h2 className="mb-1 text-[1.02rem] tracking-normal text-white">{children}</h2>;

/** The front of the desk that the group photo stands on. */
export function Footer() {
  const { w, at, home, show } = useHere();
  return (
    <footer className="relative bg-night text-mist before:block before:h-3.5 before:bg-aqua">
      <div className="wrap flex flex-wrap justify-between gap-x-[clamp(2rem,4.5vw,4.5rem)] gap-y-10 pt-13.5 pb-6 max-tablet:pt-10.5">
        <div className="flex-[1_1_19rem] max-desk:basis-full">
          <div className="text-white"><Logo /></div><Say as="p" k="tagline" className="mt-4.5 max-w-[23rem]">{w.footText}</Say>
          {show('social') && <p className="mt-4.5 flex gap-5 font-semibold" data-if="social">{show('facebook') && <To k="facebook" data-if="facebook" rel="noreferrer" className={LINK}>Facebook</To>}{show('youtube') && <To k="youtube" data-if="youtube" rel="noreferrer" className={LINK}>YouTube</To>}</p>}
        </div>
        <nav aria-label={w.product} className={COLUMN}><Head>{w.product}</Head><Sections className={LINK} /></nav>
        <nav aria-label={w.account} className={COLUMN}><Head>{w.account}</Head><Login className={LINK} />{show('signups') && <Enter href="/signup" data-if="signups" className={LINK}>{w.signup}</Enter>}<Enter href="/forgot" className={LINK}>{w.forgot}</Enter></nav>
        <nav aria-label={w.legal} className={COLUMN}><Head>{w.legal}</Head>{(['privacy', 'terms'] as const).map(k => <Link key={k} href={home + k} aria-current={at === k ? 'page' : undefined} className={LINK}>{w[k]}</Link>)}</nav>
        {show('contact') && (
          <address data-if="contact" className={COLUMN}>
            <Head>{w.contact}</Head>{show('email') && <To k="email" data-if="email" className={LINK} />}{show('phone') && <To k="phone" data-if="phone" className={LINK} />}{show('whatsapp') && <To k="whatsapp" data-if="whatsapp" rel="noreferrer" className={LINK}>{w.whatsapp}</To>}{show('address') && <Say k="address" data-if="address" className="max-w-60" />}
          </address>
        )}
        <div className="flex flex-[1_0_100%] flex-wrap justify-between gap-x-8 gap-y-2 border-t border-white/16 pt-5.5 text-[0.94rem]">
          <p>© <Say k="year" /> <SiteName />. {w.rights} {show('owner') && <span data-if="owner">{w.runBy} <Say k="owner" /></span>}</p>
          <a href="#top" className={`${LINK} inline-flex items-center gap-1.5`}>{w.top}<Icon d="M5 12l5-5 5 5" /></a>
        </div>
      </div>
    </footer>
  );
}
