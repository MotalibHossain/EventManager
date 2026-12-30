import { Icon, Picture, To, useHere } from './page';

const CONTACT = 'mr-5 font-semibold text-sky underline underline-offset-[0.25em]';

export function Questions() {
  const { w, show } = useHere();
  return (
    <section className="bg-ground pt-part pb-[calc(var(--spacing-part)+1rem)]" id="questions" data-if="questions">
      <div className="wrap grid grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)] items-start gap-x-[clamp(2rem,5vw,4.5rem)] gap-y-8 max-tablet:grid-cols-[minmax(0,1fr)]">
        {/* No spaces between parts that may be taken out: React would look for them. */}
        <div className="sticky top-[calc(var(--spacing-bar)+1.5rem)] max-tablet:static">
          <h2>{w.askTitle}</h2><p className="mt-3 max-w-[27rem] text-soft">{w.askLead}</p>
          <Picture className="mt-5 h-auto w-[min(100%,33rem)]" src="/art/help.svg" alt={w.askArt} width="560" height="470" />
          {show('reach') && <p className="mt-5" data-if="reach"><strong className="block">{w.askMore}</strong>{show('email') && <To k="email" data-if="email" className={CONTACT} />}{show('phone') && <To k="phone" data-if="phone" className={CONTACT} />}</p>}
        </div>
        <div>
          {w.ask.map(([q, a], i) => (
            <details key={q} name="ask" open={!i} className="group border-b-2 border-line first:[&>summary]:pt-1.5">
              <summary className="flex items-center justify-between gap-6 px-0.5 py-3.5 text-[1.1rem]/[1.35] font-bold">{q}<Icon d="M5 7.5l5 5 5-5" className="text-sky transition-transform duration-200 group-open:rotate-180" /></summary>
              <p className="max-w-[42rem] px-0.5 pb-4.5 text-soft">{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
