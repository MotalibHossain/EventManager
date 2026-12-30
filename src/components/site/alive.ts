import { useEffect, type RefObject } from 'react';

/** The people in a drawing work while they can be seen (the class "live", see src/art/moves.css). */
export function useAlive(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const seen = new IntersectionObserver(list => list.forEach(x => x.target.classList.toggle('live', x.isIntersecting)), { rootMargin: '-8% 0px' });
    seen.observe(ref.current!);
    return () => seen.disconnect();
  }, [ref]);
}
