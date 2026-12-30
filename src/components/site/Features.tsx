import { useRef } from 'react';
import { markup } from '@/art/draw';
import { DESKS, type DeskName } from '@/art/scenes';
import { useAlive } from './alive';
import { Drawn, ready, useHere } from './page';

const PEOPLE = Object.fromEntries((Object.keys(DESKS) as DeskName[]).map(k => [k, ready(`<g class="k-${k}">${markup(DESKS[k]())}</g>`)]));

// The six fronts stand side by side as one long desk: three in a row, on a phone two. The first and the last of a row are its
// ends, a little shorter than the top of the desk and rounded at the bottom.
const ENDS = 'tablet:[&:nth-child(3n+1)>div]:ml-5 tablet:[&:nth-child(3n+1)>div]:rounded-bl-[1.8rem] tablet:[&:nth-child(3n+1)>div]:shadow-none tablet:[&:nth-child(3n+1)>div]:before:-left-5 tablet:[&:nth-child(3n+1)>div]:before:rounded-l-2xl tablet:[&:nth-child(3n)>div]:mr-5 tablet:[&:nth-child(3n)>div]:rounded-br-[1.8rem] tablet:[&:nth-child(3n)>div]:before:-right-5 tablet:[&:nth-child(3n)>div]:before:rounded-r-2xl';
const PHONE = 'max-tablet:odd:[&>div]:rounded-bl-[1.2rem] max-tablet:odd:[&>div]:shadow-none max-tablet:odd:[&>div]:before:-left-2.5 max-tablet:odd:[&>div]:before:rounded-l-2xl max-tablet:even:[&>div]:rounded-br-[1.2rem] max-tablet:even:[&>div]:before:-right-2.5 max-tablet:even:[&>div]:before:rounded-r-2xl';
const FRONT = 'relative flex-1 bg-white px-7 pt-8 pb-7 shadow-[inset_1px_0_0_var(--line)] before:absolute before:inset-x-0 before:top-0 before:h-4 before:bg-aqua max-tablet:px-3.5 max-tablet:pt-5.5 max-tablet:pb-4.5 max-tablet:before:h-3';

/** Six people at work behind one long desk. What they do stands on its front. */
export function Features() {
  const { w } = useHere(), ref = useRef<HTMLUListElement>(null);
  useAlive(ref);
  return (
    <section className="bg-ground py-part" id="features" data-if="features">
      <div className="wrap">
        <h2>{w.featuresTitle}</h2>
        <ul ref={ref} className="mt-6.5 grid grid-cols-3 gap-y-10.5 max-tablet:mt-4 max-tablet:grid-cols-2 max-tablet:gap-y-6.5">
          {w.desks.map(([k, title, text], i) => (
            <li key={k} className={`flex min-w-0 flex-col ${ENDS} ${PHONE}`} style={{ '--d': `${(i % 3) * 1.3 + Math.floor(i / 3) * 0.7}s` } as React.CSSProperties}>
              <Drawn box="0 0 440 330" className="mx-auto h-auto w-[min(100%,23rem)] px-3 max-tablet:px-1" html={PEOPLE[k]} />
              <div className={FRONT}><h3 className="max-tablet:text-[1.06rem]">{title}</h3><p className="mt-1.5 text-soft max-tablet:text-[0.95rem]/[1.45]">{text}</p></div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
