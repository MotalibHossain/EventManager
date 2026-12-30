import { useEffect, useRef } from 'react';
import { Create, Picture, useHere } from './page';

const GROUP = 'mx-auto mt-2.5 h-auto w-[min(100%-1.5rem,66rem)] max-phone:-ml-[25%] max-phone:w-[150%] max-phone:max-w-none';

/** The group photo. When it comes into sight, everybody takes their place. */
export function Closing() {
  const { w } = useHere(), box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const photo = box.current!.querySelector('img')!;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let on = true, come: IntersectionObserver | undefined;
    const soon = new IntersectionObserver(async list => {
      if (!list.some(x => x.isIntersecting)) return;
      soon.disconnect();
      const text = await fetch(photo.src).then(r => (r.ok ? r.text() : ''), () => ''), drawing = text && new DOMParser().parseFromString(text, 'image/svg+xml').documentElement;
      if (!on || !drawing || drawing.nodeName !== 'svg') return;
      // The picture stays in the page, hidden, because it belongs to React; the drawing with its people stands beside it.
      drawing.setAttribute('class', `${GROUP} away`); drawing.setAttribute('aria-hidden', 'true'); photo.after(drawing); photo.style.display = 'none';
      come = new IntersectionObserver(l => { if (l.some(x => x.isIntersecting)) { come!.disconnect(); drawing.classList.remove('away'); } }, { threshold: 0.3 });
      come.observe(drawing);
    }, { rootMargin: '700px' });
    soon.observe(photo);
    return () => { on = false; soon.disconnect(); come?.disconnect(); photo.style.display = ''; photo.parentElement?.querySelector('svg')?.remove(); };
  }, []);
  return (
    <section className="relative overflow-hidden bg-ocean text-white">
      <div className="flowers" />
      <div className="wrap pt-[clamp(5.2rem,13vh,7.5rem)] text-center"><h2>{w.endTitle}</h2><p className="mt-2.5 mb-6 text-[1.14rem] text-mist">{w.endText}</p><Create big /></div>
      <div ref={box}><Picture className={GROUP} src="/art/group.svg" alt="" width="1184" height="520" /></div>
    </section>
  );
}
