import { useCallback, useEffect, useRef, useState } from 'react';
import type { Trouble, Wish } from '@/lib/short';
import { useApp } from './app';
import { useEvent } from './event';
import { Icon } from './ui';

// What the pages show while short links are made (server-side, via makeShorts API).

export function useWhy() {
  const { t } = useApp();
  return (w: Trouble) => ({ away: t('The short link could not be made.', 'ছোট লিংক তৈরি করা যায়নি।') })[w];
}

/** The address to send now: the short one, made when it is missing. Null when the organiser does not want the long one instead. */
export function useAddress() {
  const { t, ask } = useApp(), { short } = useEvent(), why = useWhy();
  return useCallback(async (w: Wish): Promise<string | null> => {
    const had = short.of(w.long);
    if (!short.on || had !== w.long) return had;
    const r = await short.make([w]), url = r.made[w.long];
    if (url) return url;
    return (await ask(t('The short link could not be made', 'ছোট লিংক তৈরি করা যায়নি'), t('Send with the full link', 'পুরো লিংকসহ পাঠান'), { text: why(r.why ?? 'away') })) ? w.long : null;
  }, [short, ask, t]);
}

/** Links that everybody gets, such as the registration form: made as soon as they are shown. */
export function useShared(list: Wish[]) {
  const { short } = useEvent(), [why, setWhy] = useState<Trouble | null>(null), [turn, setTurn] = useState(0), left = short.on && short.ready ? list.filter(w => short.of(w.long) === w.long) : [], key = left.map(w => w.long).join(' '), latest = useRef(left);
  latest.current = left;
  useEffect(() => { if (!key) return; let on = true; setWhy(null); short.make(latest.current).then(r => { if (on) setWhy(r.why ?? null); }); return () => { on = false; }; }, [key, turn, short.make]);
  return { waiting: Boolean(key) && !why, why, again: () => setTurn(n => n + 1) };
}
export function SharedNote({ of: { waiting, why, again } }: { of: ReturnType<typeof useShared> }) {
  const { t } = useApp(), say = useWhy();
  if (waiting) return <p className="hint" role="status">{t('Making the short link…', 'ছোট লিংক তৈরি হচ্ছে…')}</p>;
  return why ? <p className="hint" role="alert">{say(why)} {t('The full link works too.', 'পুরো লিংকও কাজ করবে।')} <button type="button" className="link" onClick={again}>{t('Try again', 'আবার চেষ্টা করুন')}</button></p> : null;
}

/** Many at once: the server creates all in one call. */
export function ManyLinks({ list, text, action }: { list: Wish[]; text: (left: number) => string; action: string }) {
  const { t, waiting } = useApp(), { short } = useEvent(), say = useWhy(), [busy, setBusy] = useState(false), [why, setWhy] = useState<Trouble | null>(null);
  const left = short.on && short.ready ? list.filter(w => short.of(w.long) === w.long) : [];
  if (busy) return <p className="hint" role="status">{t('Making short links…', 'ছোট লিংক তৈরি হচ্ছে…')}</p>;
  if (!left.length) return null;
  const run = async () => { setBusy(true); setWhy(null); waiting(true); const r = await short.make(left); waiting(false); setBusy(false); setWhy(r.why ?? null); };
  return (
    <div className="flex flex-col gap-2 rounded-lg bg-blue-wash px-3.5 py-3">
      <p className="text-[0.95rem]">{text(left.length)}</p>{why && <p className="text-[0.92rem] font-medium text-amber" role="alert">{say(why)}</p>}
      <button type="button" className="btn btn-sm self-start" onClick={run}><Icon name="link" />{action}</button>
    </div>
  );
}
