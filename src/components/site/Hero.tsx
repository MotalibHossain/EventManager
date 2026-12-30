import { useRef } from 'react';
import { audience } from '@/art/audience';
import { markup } from '@/art/draw';
import { seats, stage } from '@/art/scenes';
import { useAlive } from './alive';
import { button, Create, Drawn, ready, Say, useHere } from './page';

const SPEAKER = ready(markup(stage().pic));
const CROWD = ready(audience(seats(1600, [{ y: 66, s: 0.86, step: 104, far: true }, { y: 146, s: 1.16, step: 146 }, { y: 262, s: 1.6, step: 204 }], 5)));

/** A wave goes through the audience where it is touched. */
function wave(e: React.MouseEvent<SVGSVGElement>) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  for (const g of e.currentTarget.querySelectorAll<SVGGElement>('.g')) { const r = g.getBoundingClientRect(); g.animate([{ translate: '0 0' }, { translate: '0 -34px', easing: 'ease-in' }, { translate: '0 0' }], { duration: 560, delay: Math.abs(r.left + r.width / 2 - e.clientX) * 0.9, easing: 'ease-out' }); }
}

/** The hall: what the website is for, a speaker on the stage and a full house in front. */
export function Hero() {
  const { w, show } = useHere(), ref = useRef<HTMLElement>(null);
  useAlive(ref);
  return (
    <section ref={ref} className="live relative overflow-hidden bg-ocean text-white [--crowd:max(12.5rem,18.75vw)] [--stage:min(33rem,60svh,38vw)] max-tablet:[--stage:min(68vw,19rem)]">
      <div className="flowers" />
      <div className="wrap relative grid grid-cols-[minmax(0,1fr)_var(--stage)] items-end gap-12 pt-[clamp(4.6rem,9vh,6rem)] pb-(--crowd) max-tablet:grid-cols-[minmax(0,1fr)] max-tablet:justify-items-center max-tablet:gap-1.5 max-tablet:pt-[4.9rem]">
        <div className="relative z-3 self-center pb-6.5 max-tablet:justify-self-start max-tablet:pb-0">
          <Say as="h1" k="headline" className="max-w-[11em] text-[clamp(2.5rem,1.2rem+3.8vw,4.3rem)]/[1.05] tracking-[-0.045em] bn:text-[clamp(2.3rem,1.1rem+3.3vw,3.7rem)]/[1.2] bn:tracking-normal">{w.headline}</Say>
          <Say as="p" k="lead" className="mt-5 max-w-[34rem] text-[1.16rem]/[1.5] text-mist max-tablet:mt-3.5 max-tablet:text-[1.08rem]">{w.lead}</Say>
          <div className="mt-7 flex flex-wrap gap-3 max-tablet:mt-5"><Create big>{w.start}</Create>{show('how') && <a className={button('line', 'big')} href="#how" data-if="how">{w.see}</a>}</div>
          <p className="mt-4 text-mist">{w.free}</p>
        </div>
        <Drawn box="0 0 560 560" className="z-1 mb-[calc(var(--stage)*-0.1)] h-auto w-(--stage) max-w-full overflow-visible" label={w.stage} html={SPEAKER} />
      </div>
      <Drawn className="absolute inset-x-0 bottom-0 z-2 h-(--crowd) w-full cursor-pointer overflow-visible motion-safe:animate-fill" box="0 0 1600 300" fit="xMidYMax slice" html={CROWD} onClick={wave} />
    </section>
  );
}
