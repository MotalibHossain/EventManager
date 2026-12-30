import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { Result } from '@/client/api';
import type { Bi, Lang } from '@/cards/types';
import { site, useSite } from '@/client/site';
import { toBanglaDigits } from '@/lib/text';
import { Icon } from './icons';

// Numbers in Bangla sentences get Bangla digits, but file names such as 26800123.jpg stay as they are.
const inBangla = (s: string) => s.replace(/(?<![\w.\-])\d[\d,]*(?![\w\-]|\.\w)/g, toBanglaDigits);

// "1 cards" reads badly in English; Bangla has no such form.
const SINGLE: Record<string, string> = { 'cards are': 'card is', 'cards use': 'card uses', cards: 'card', 'people are': 'person is', 'people need': 'person needs', people: 'person', photos: 'photo', events: 'event', pictures: 'picture', sheets: 'sheet', organisations: 'organisation', 'other devices': 'other device', 'rows without a name are': 'row without a name is' };
const inEnglish = (s: string) => s.replace(/(?<![\d,.])1 (cards are|cards use|cards|people are|people need|people|photos|events|pictures|sheets|organisations|other devices|rows without a name are)\b/g, (_, w: string) => `1 ${SINGLE[w]}`);

type Question = { text: string; yes: string; more?: { text?: string; red?: boolean }; done: (yes: boolean) => void };
type Note = { id: number; text: string; bad?: boolean; action?: { label: string; run: () => void } };
type App = {
  lang: Lang;
  setLang: (l: Lang) => void;
  /** Words on the screen are written in both languages where they are used. */
  t: (en: string, bn: string) => string;
  say: (b: Bi | undefined) => string;
  note: (text: string, more?: Omit<Note, 'id' | 'text'>) => void;
  /** Send one change. Shows "Saving", "Saved" or what went wrong. Returns undefined when it failed, so the page can stay as it was. */
  save: <T>(change: Promise<Result<T>>) => Promise<T | undefined>;
  /** Send a change that already shows on the screen, such as typing. Without internet it waits here and is sent again, in order, until it is saved. */
  keep: <T>(change: () => Promise<Result<T>>) => Promise<T | undefined>;
  /** Ask before something that cannot be undone easily. Answers true for yes. */
  ask: (question: string, yes: string, more?: { text?: string; red?: boolean }) => Promise<boolean>;
  /** Tell the page that something is typed but not sent yet. */
  waiting: (on: boolean) => void;
  /** Something is typed or sent but not in the database yet. */
  busy: boolean;
  state: 'idle' | 'saving' | 'offline' | 'saved' | 'failed';
};

const Context = createContext<App | null>(null);
export const useApp = () => useContext(Context)!;

/** The language chosen last, also on the first page of the website. Without a choice, the first one of the website. */
const firstLang = (): Lang => { const chosen = document.cookie.match(/(?:^|; )lang=(en|bn)/)?.[1], { langs } = site(); return langs.find(l => l === chosen) ?? langs[0]; };

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [lang, change] = useState(firstLang);
  const [notes, setNotes] = useState<Note[]>([]);
  const [busy, setBusy] = useState(0);
  const [last, setLast] = useState<'idle' | 'saved' | 'failed'>('idle'), [offline, setOffline] = useState(false);
  const [question, setQuestion] = useState<Question | null>(null), board = useRef<HTMLDivElement>(null);
  const next = useRef(1), line = useRef<Promise<unknown>>(Promise.resolve());

  const t = useCallback((en: string, bn: string) => (lang === 'bn' ? inBangla(bn) : inEnglish(en)), [lang]);
  const say = useCallback((b: Bi | undefined) => (b ? b[lang] || b.en || b.bn : ''), [lang]);
  const note = useCallback<App['note']>((text, more) => {
    const id = next.current++;
    setNotes(n => [...n.slice(-2), { id, text, ...more }]);
    setTimeout(() => setNotes(n => n.filter(x => x.id !== id)), more?.bad || more?.action ? 9000 : 4000);
  }, []);
  const waiting = useCallback((on: boolean) => setBusy(b => Math.max(0, b + (on ? 1 : -1))), []);
  const failed = useCallback((text: string) => { setLast('failed'); note(text, { bad: true }); }, [note]);
  const unreached = useCallback(() => failed(t('This could not be saved. Check the internet and try again.', 'সংরক্ষণ করা যায়নি। ইন্টারনেট দেখে আবার চেষ্টা করুন।')), [failed, t]);
  const save = useCallback(async <T,>(sent: Promise<Result<T>>) => {
    waiting(true);
    try {
      const r = await sent;
      if (r.ok) { setLast('saved'); return r.data; }
      failed(say(r.error));
    } catch { unreached(); } finally { waiting(false); }
  }, [failed, say, unreached, waiting]);
  const keep = useCallback(<T,>(change: () => Promise<Result<T>>): Promise<T | undefined> => {
    waiting(true);
    const job = line.current.then(async () => {
      for (let tries = 1; ; tries++) {
        try {
          const r = await change();
          setOffline(false);
          if (r.ok) { setLast('saved'); return r.data; }
          if (!r.again || tries > 4) return void failed(say(r.error));
        } catch { setOffline(true); }
        await new Promise(done => setTimeout(done, Math.min(1000 * 2 ** tries, 20_000)));
      }
    }).finally(() => waiting(false));
    line.current = job;
    return job;
  }, [failed, say, waiting]);
  const ask = useCallback<App['ask']>((text, yes, more) => new Promise(done => setQuestion({ text, yes, more, done })), []);
  const setLang = useCallback((l: Lang) => {
    document.cookie = `lang=${l}; path=/; max-age=31536000; samesite=lax`;
    document.documentElement.lang = l;
    change(l);
  }, []);

  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  // A language that the website no longer offers.
  const { langs } = useSite();
  useEffect(() => { if (!langs.includes(lang)) setLang(langs[0]); }, [langs, lang, setLang]);

  // Closing the tab in the middle of saving would lose the last change, so the browser asks first.
  useEffect(() => {
    if (!busy) return;
    const ask = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener('beforeunload', ask);
    return () => removeEventListener('beforeunload', ask);
  }, [busy]);

  const app = useMemo<App>(() => ({ lang, setLang, t, say, note, save, keep, ask, waiting, busy: busy > 0, state: !busy ? last : offline ? 'offline' : 'saving' }), [lang, setLang, t, say, note, save, keep, ask, waiting, busy, last, offline]);

  // Messages lie above every open window, so each new one is brought to the front again.
  useEffect(() => { const b = board.current; if (!b) return; if (b.matches(':popover-open')) b.hidePopover(); if (notes.length) b.showPopover(); }, [notes]);
  return (
    <Context value={app}>
      {children}
      {question && <Ask q={question} no={t('No, go back', 'না, ফিরে যান')} close={t('Close', 'বন্ধ করুন')} onDone={yes => { question.done(yes); setQuestion(null); }} />}
      <div ref={board} popover="manual" className="pointer-events-none fixed inset-x-0 top-auto bottom-5 m-0 w-full flex-col items-center gap-2 overflow-visible border-0 bg-transparent px-4 py-0 open:flex lg:items-start lg:px-6" role="status" aria-live="polite">
        {notes.map(n => (
          <div key={n.id} className={`pointer-events-auto flex max-w-xl items-center gap-4 rounded-xl px-4.5 py-3 font-medium text-white shadow-lg ${n.bad ? 'bg-red' : 'bg-ink'}`}>
            <span>{n.text}</span>
            {n.action && <button className="shrink-0 rounded font-bold underline underline-offset-4 hover:no-underline" onClick={() => { n.action!.run(); setNotes(x => x.filter(y => y.id !== n.id)); }}>{n.action.label}</button>}
          </div>
        ))}
      </div>
    </Context>
  );
}

function Ask({ q, no, close, onDone }: { q: Question; no: string; close: string; onDone: (yes: boolean) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current!; if (!d.open) d.showModal(); }, []);
  return (
    <dialog ref={ref} className="w-[calc(100vw-2rem)] max-w-md rounded-2xl bg-white shadow-2xl" onCancel={e => { e.preventDefault(); onDone(false); }}>
      <div className="flex flex-col gap-3 py-3 pr-3 pb-6 pl-6">
        <div className="flex items-start gap-3">
          <h2 className="min-w-0 flex-1 pt-2">{q.text}</h2>
          <button type="button" className="btn btn-bare btn-icon" aria-label={close} title={close} onClick={() => onDone(false)}><Icon name="close" size={22} /></button>
        </div>
        {q.more?.text && <p className="pr-3 text-soft">{q.more.text}</p>}
        <div className="mt-3 flex flex-wrap justify-end gap-2.5 pr-3">
          <button className="btn" autoFocus onClick={() => onDone(false)}>{no}</button>
          <button className={`btn ${q.more?.red ? 'border-red bg-red text-white hover:!border-red hover:!bg-[#8f1d17] hover:!text-white' : 'btn-main'}`} onClick={() => onDone(true)}>{q.yes}</button>
        </div>
      </div>
    </dialog>
  );
}

export function SaveState({ dark }: { /** On the ocean bar. */ dark?: boolean }) {
  const { state, t } = useApp();
  if (state === 'idle') return null;
  const text = {
    saving: t('Saving…', 'সংরক্ষণ হচ্ছে…'), saved: t('Saved', 'সংরক্ষিত'), failed: t('Not saved', 'সংরক্ষণ হয়নি'),
    offline: t('No internet connection. Your changes are kept on this page until it returns.', 'ইন্টারনেট সংযোগ নেই। সংযোগ ফেরা পর্যন্ত পরিবর্তন এই পাতায় থাকবে।'),
  }[state];
  return <span className={`text-[0.94rem] font-medium ${state === 'failed' || state === 'offline' ? 'rounded-lg bg-red-wash px-2.5 py-1 text-red' : dark ? 'text-white/75' : 'text-soft'}`} role="status">{text}</span>;
}

/**
 * Text that saves itself shortly after typing stops, and at once when the field is left.
 * `value` is what the database has; typing is kept here until it has been sent.
 */
export function useAutosave<T>(value: T, send: (v: T) => Promise<unknown>, delay = 700) {
  const { waiting } = useApp();
  const [draft, setDraft] = useState(value);
  const now = useRef(value); // the draft as it is this moment, also for something that finishes later, such as an upload
  const pending = useRef<{ v: T; timer: ReturnType<typeof setTimeout> } | null>(null);
  const latest = useRef(send);
  useEffect(() => { latest.current = send; });

  const flush = useCallback(() => {
    const p = pending.current;
    if (!p) return;
    clearTimeout(p.timer);
    pending.current = null;
    latest.current(p.v).finally(() => waiting(false));
  }, [waiting]);
  const set = useCallback((next: T | ((old: T) => T)) => {
    const v = typeof next === 'function' ? (next as (old: T) => T)(now.current) : next;
    now.current = v;
    setDraft(v);
    if (pending.current) clearTimeout(pending.current.timer); else waiting(true);
    pending.current = { v, timer: setTimeout(flush, delay) };
  }, [delay, flush, waiting]);

  useEffect(() => { if (!pending.current) { now.current = value; setDraft(value); } }, [value]);
  useEffect(() => flush, [flush]); // leaving the page sends what is still waiting
  return [draft, set, flush] as const;
}
