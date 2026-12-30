import { useEffect, useRef, useState } from 'react';
import { useHere } from './page';

/** From weeks before to afterwards. One moment is open at a time, with the screen that belongs to it. */
export function HowItWorks() {
  const { w, lang } = useHere(), [at, open] = useState(0), tour = useRef<HTMLDivElement>(null);
  // The other screens are fetched when the first one is looked at, so a click shows the next one at once.
  useEffect(() => {
    const near = new IntersectionObserver(list => { if (!list.some(x => x.isIntersecting)) return; near.disconnect(); for (const i of tour.current!.querySelectorAll('img')) if (innerWidth > 832 || !i.dataset.wide) new Image().src = i.src; }, { rootMargin: '300px' });
    near.observe(tour.current!);
    return () => near.disconnect();
  }, []);
  return (
    <section className="overflow-x-clip pt-part pb-[calc(var(--spacing-part)+0.5rem)]" id="how" data-if="how">
      <div className="wrap">
        <h2>{w.howTitle}</h2>
        <div ref={tour} className="mt-8 grid grid-cols-[minmax(0,21rem)_minmax(0,1fr)] items-center gap-[clamp(2rem,4.5vw,4.5rem)] max-tablet:mt-5 max-tablet:grid-cols-[minmax(0,1fr)] max-tablet:gap-7">
          <ol>
            {w.steps.map((s, i) => (
              <li key={s.when} className={`border-b-2 transition-colors first:border-t-2 first:border-t-line ${i === at ? 'border-b-aqua' : 'border-b-line'}`}>
                <button type="button" aria-expanded={i === at} onClick={() => open(i)} className="group grid w-full gap-0.5 px-1 py-4 text-left aria-expanded:cursor-default max-tablet:py-3">
                  <span className="text-[0.98rem] text-soft group-aria-expanded:font-bold group-aria-expanded:text-sky">{s.when}</span>
                  <strong className="text-[1.22rem]/[1.25] font-bold tracking-[-0.015em] group-hover:not-group-aria-expanded:marked bn:tracking-normal">{s.title}</strong>
                </button>
                <p className={`-mt-1.5 px-1 pb-4.5 text-soft ${i === at ? 'motion-safe:animate-open' : 'hidden'}`}>{s.text}</p>
              </li>
            ))}
          </ol>
          <div className="relative pb-4 max-tablet:pb-3">
            {w.steps.map((s, i) => (
              // The foot of the screen, and the desk it stands on. The desk goes on beyond the edge of the page.
              <figure key={s.when} className={`relative pr-13 pb-7.5 before:absolute before:bottom-0 before:left-[calc(50%-1.6rem)] before:-ml-20 before:h-8 before:w-40 before:bg-[#a9c0cf] before:[clip-path:polygon(24%_0,76%_0,100%_100%,0_100%)] max-tablet:p-0 max-tablet:before:hidden ${i === at ? '' : 'hidden'}`}>
                <img data-wide="" className="h-auto w-full rounded-[1.1rem] border-[0.65rem] border-night bg-ground motion-safe:animate-show max-tablet:hidden" src={`/art/${lang}/how-${i + 1}.webp`} alt={s.screen} width="1560" height="975" loading="lazy" decoding="async" />
                <img className="absolute right-0 bottom-0 h-auto w-[24%] rounded-3xl border-[0.45rem] border-night bg-white shadow-[-0.7rem_0_1.4rem_-0.6rem_rgb(7_44_84/0.5)] motion-safe:animate-rise max-tablet:static max-tablet:mx-auto max-tablet:h-92 max-tablet:w-[min(72%,16.5rem)] max-tablet:rounded-b-none max-tablet:border-[0.5rem] max-tablet:border-b-0 max-tablet:object-cover max-tablet:object-top max-tablet:shadow-none" src={`/art/${lang}/phone-${i + 1}.webp`} alt={s.phone} width="720" height="1400" loading="lazy" decoding="async" />
              </figure>
            ))}
            <i className="absolute right-[-50vw] bottom-0 -left-9.5 z-1 h-4 rounded-l-2xl bg-aqua max-tablet:-inset-x-1.5 max-tablet:h-3 max-tablet:rounded-2xl" />
          </div>
        </div>
      </div>
    </section>
  );
}
