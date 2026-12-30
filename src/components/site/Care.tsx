import Link from 'next/link';
import { markup } from '@/art/draw';
import { figure } from '@/art/things';
import { Drawn, ready, useHere } from './page';

const SPEAKER = ready(markup(figure()));
/** The front of a lectern. It is stretched to its text, so its lines are drawn in a box of 100 by 100. */
const FRONT = 'M3.5 0H96.5Q97.2 0 97.05 1.5L92.7 92.5Q92.5 95.6 90.6 96.1Q50 103.5 9.4 96.1Q7.5 95.6 7.3 92.5L2.95 1.5Q2.8 0 3.5 0Z';

/** The speaker of the brand, and what he promises on the front of his desk. */
export function Care() {
  const { w, home } = useHere();
  return (
    <section className="overflow-hidden py-[calc(var(--spacing-part)+0.75rem)]" id="care" data-if="care">
      <div className="wrap">
        <h2 className="w-[min(52%,13em)] pb-21.5 max-tablet:w-auto max-tablet:pb-52">{w.careTitle}</h2>
        <div className="relative h-11 after:absolute after:inset-0 after:rounded-[2rem] after:bg-aqua max-tablet:h-9">
          <Drawn className="absolute right-[8%] bottom-[calc(100%-1.6rem)] h-auto w-[clamp(15rem,27vw,23rem)] overflow-visible max-tablet:right-1/2 max-tablet:w-62 max-tablet:translate-x-1/2" box="50 14 110 90" html={SPEAKER} />
        </div>
        <div className="relative mt-3 px-[11.5%] pt-13 pb-17 text-on-aqua max-tablet:mt-2.5 max-tablet:px-[12%] max-tablet:pt-9.5 max-tablet:pb-14.5">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" className="absolute inset-0 size-full fill-aqua"><path d={FRONT} /></svg>
          <ul className="relative grid grid-cols-2 gap-x-16 gap-y-8 max-tablet:grid-cols-[minmax(0,1fr)] max-tablet:gap-y-5.5">{w.care.map(([t, x]) => <li key={t}><h3>{t}</h3><p className="mt-1.5">{x}</p></li>)}</ul>
          <Link className="relative mt-7.5 inline-block font-bold underline underline-offset-[0.3em]" href={`${home}privacy`}>{w.careLink}</Link>
        </div>
      </div>
    </section>
  );
}
