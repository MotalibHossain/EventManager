import { useEffect, useRef } from 'react';
import { useHere } from './page';

/** The cards hang on a rail. They swing a little when the page moves, and the rail moves along until somebody moves it by hand. */
function useSwing(box: React.RefObject<HTMLDivElement | null>, list: React.RefObject<HTMLUListElement | null>) {
  useEffect(() => {
    const rack = box.current!, rail = list.current!, calm = matchMedia('(prefers-reduced-motion: reduce)'), off = new AbortController(), on = { passive: true, signal: off.signal };
    let angle = 0, speed = 0, last = scrollY, running = false, before = 0, byHand = false, waiting = false;
    function follow() {
      const r = rack.getBoundingClientRect();
      if (r.bottom < -200 || r.top > innerHeight + 200 || byHand || calm.matches) return;
      rack.scrollLeft = Math.max(0, Math.min(1, (innerHeight - r.top - r.height * 0.35) / (innerHeight + r.height * 0.1))) * (rack.scrollWidth - rack.clientWidth);
    }
    /** Anything that hangs is pushed a little, then swings out like a pendulum. */
    function push(by: number) { if (calm.matches) return; speed = Math.max(-5, Math.min(5, speed + by)); if (!running) { running = true; before = performance.now(); requestAnimationFrame(move); } }
    function move(t: number) {
      const dt = Math.min(0.032, (t - before) / 1000) * 60;
      before = t;
      speed += -angle * 0.018 * dt; speed *= 0.965 ** dt; angle = Math.max(-14, Math.min(14, angle + speed * 0.2 * dt));
      rail.style.setProperty('--a', `${angle.toFixed(3)}deg`);
      if (!off.signal.aborted && (Math.abs(angle) > 0.02 || Math.abs(speed) > 0.02)) requestAnimationFrame(move); else running = false;
    }
    addEventListener('scroll', () => {
      if (waiting) return;
      waiting = true;
      requestAnimationFrame(() => { waiting = false; push(Math.max(-1.3, Math.min(1.3, (scrollY - last) * 0.011))); last = scrollY; follow(); });
    }, on);
    addEventListener('resize', follow, on);
    for (const type of ['pointerdown', 'touchstart', 'keydown'] as const) rack.addEventListener(type, () => { byHand = true; }, on);
    rack.addEventListener('wheel', e => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) byHand = true; }, on);
    follow();
    return () => off.abort();
  }, [box, list]);
}

/** The ribbon with its hook above a card, and the clip that holds it. Every second card hangs lower. */
const HOOK = 'relative origin-[50%_0.3rem] rotate-[calc(var(--a,0deg)*var(--f))] pt-14.5 transition-[scale] group-even:pt-20 after:absolute after:top-13 after:left-1/2 after:-ml-2.5 after:h-4.5 after:w-5 after:rounded-t-sm after:rounded-b-lg after:bg-linear-to-r after:from-[#9fb7c8] after:via-[#dfeaf1] after:via-45% after:to-[#a9c0cf] group-even:after:top-18.5';
const RIBBON = 'absolute top-0.5 left-1/2 -ml-1.5 h-17.5 w-3 rounded-b-[0.2rem] bg-aqua group-even:h-23 before:absolute before:-top-0.5 before:-left-1.5 before:h-4 before:w-6 before:rounded-[0.3rem] before:bg-sky';

export function EventTypes() {
  const { w, lang } = useHere(), rack = useRef<HTMLDivElement>(null), rail = useRef<HTMLUListElement>(null);
  useSwing(rack, rail);
  return (
    <section className="overflow-hidden bg-ground pt-part" id="uses" data-if="uses">
      <div className="wrap"><h2>{w.usesTitle}</h2></div>
      <div ref={rack} className="mt-8 overflow-x-auto pb-part [scrollbar-width:none]" tabIndex={0} role="group" aria-label={w.usesTitle}>
        <ul ref={rail} className="relative flex w-max min-w-full gap-[clamp(1.4rem,2.6vw,2.6rem)] px-[max(var(--spacing-gap),calc((100vw-76rem)/2))] before:absolute before:inset-x-0 before:top-0 before:h-2.5 before:bg-ocean">
          {w.uses8.map(([d, title, text], i) => (
            <li key={d} className="group w-[clamp(11rem,15.5vw,14rem)]" style={{ '--f': [1, 0.7, 1.35][i % 3] } as React.CSSProperties}>
              <div className="transition-transform duration-500 ease-hop origin-[50%_0.3rem] group-hover:rotate-[2.5deg]"><div className={HOOK}><i className={RIBBON} /><img className="relative h-auto w-full rounded-[0.8rem] shadow-[0_1rem_2rem_-0.8rem_rgb(11_60_111/0.42)]" src={`/art/${lang}/${d}.webp`} alt="" width="361" height={d === 'golden' ? 515 : 576} loading="lazy" decoding="async" /></div></div>
              <h3 className="mt-5 text-[1.14rem]">{title}</h3><p className="mt-1 text-[0.96rem]/[1.45] text-soft">{text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
