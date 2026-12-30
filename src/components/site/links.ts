import { useEffect } from 'react';

// The language stays the one that was chosen, and the other language opens at the same part of the page.

const PLACE = 'em-place', sections = () => [...document.querySelectorAll('main section')];

export function useLinks(lang: string) {
  useEffect(() => {
    const click = (e: MouseEvent) => {
      const a = (e.target as Element).closest?.('a');
      if (!a || a.origin !== location.origin) return;
      // The app opens in the language of this page, or in the one that was chosen here.
      if (!a.hash) document.cookie = `lang=${a.dataset.lang ?? lang}; path=/; max-age=31536000; samesite=lax`;
      if (!a.dataset.lang) return;
      const parts = sections(), at = Math.max(0, parts.findLastIndex(s => s.getBoundingClientRect().top < innerHeight * 0.4)), r = parts[at]?.getBoundingClientRect();
      try { if (r) sessionStorage.setItem(PLACE, JSON.stringify([at, -r.top / r.height])); } catch { /* private window */ }
    };
    document.addEventListener('click', click);
    try {
      const kept = sessionStorage.getItem(PLACE);
      sessionStorage.removeItem(PLACE);
      if (kept && !location.hash) { const [at, part] = JSON.parse(kept) as [number, number], s = sections()[at]; if (s && (at || part > 0.02)) { const r = s.getBoundingClientRect(); scrollTo({ top: scrollY + r.top + r.height * part, behavior: 'instant' }); } }
    } catch { /* the page simply begins at the top */ }
    return () => document.removeEventListener('click', click);
  }, [lang]);
}
