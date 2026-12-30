import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { Create, Icon, Login, Logo, Say, Sections, useHere } from './page';

const LINK = 'py-1.5 whitespace-nowrap no-underline hover:marked';

/** The only language switch of the page: two short words, quieter than everything else in the bar. */
function Language() {
  const { w, lang, at, site, show } = useHere();
  if (!show('languages')) return null;
  return (
    <div className="flex gap-3 text-[0.84rem] leading-none" role="group" aria-label={w.language} data-if="languages">
      {([['en', '/', 'EN', 'English'], ['bn', '/bn/', 'বাংলা', 'বাংলা']] as const).map(([l, to, name, full]) => (
        <Link key={l} onNavigate={e => { if (l === lang) e.preventDefault(); }} href={`${to}${at}${l === 'en' && site.langs[0] === 'bn' ? '?en' : ''}`} lang={l} hrefLang={l} data-lang={l} aria-label={full} aria-current={l === lang ? 'true' : undefined}
          className="border-b-2 border-transparent pt-2 pb-1.5 font-semibold whitespace-nowrap text-haze no-underline hover:text-white aria-[current]:border-aqua aria-[current]:text-white">{name}</Link>
      ))}
    </div>
  );
}

export function Bar() {
  const { w, show } = useHere(), menu = useRef<HTMLDetailsElement>(null);
  // The menu closes by itself when something in it, or anything beside it, is pressed.
  useEffect(() => {
    const close = (e: MouseEvent) => { const m = menu.current, to = e.target as Element; if (m?.open && (to.closest('a') || !m.contains(to))) m.open = false; };
    document.addEventListener('click', close);
    return () => document.removeEventListener('click', close);
  }, []);
  return (
    <header className="sticky top-0 z-30 bg-ocean text-white shadow-[0_1px_var(--ocean)]">
      {show('notice') && <Say as="p" k="notice" data-if="notice" className="bg-aqua px-gap py-1.5 text-center text-[0.95rem] font-semibold text-on-aqua" />}
      <div className="wrap grid min-h-bar grid-cols-[1fr_auto_1fr] items-center gap-6 max-desk:grid-cols-[1fr_auto_auto] max-desk:gap-4.5">
        <Logo />
        <nav aria-label={w.nav} className="flex gap-7 max-desk:hidden"><Sections className={LINK} /></nav>
        <div className="flex items-center justify-end gap-5"><Language /><Login className={`${LINK} font-bold max-tablet:hidden`} /><Create className="max-tablet:hidden" /></div>
        <details ref={menu} className="group desk:hidden">
          <summary aria-label={w.menu} className="-mr-2 grid size-10.5 place-items-center rounded-lg text-[1.3rem] group-open:bg-white/14"><Icon d="M3.5 6h13M3.5 10h13M3.5 14h13" /></summary>
          <nav aria-label={w.nav} className="absolute inset-x-0 top-full grid bg-ocean px-gap pt-1.5 pb-6 shadow-[0_1.5rem_2rem_-1rem_rgb(4_32_63/0.6)]">
            <Sections className="border-b border-white/16 py-3 text-[1.1rem] font-semibold no-underline" /><Login className="border-b border-white/16 py-3 text-[1.1rem] font-semibold no-underline" /><Create className="mt-4.5 min-h-12" />
          </nav>
        </details>
      </div>
    </header>
  );
}
