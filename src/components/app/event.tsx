import { useRouter } from '@/client/router';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { chooseDesign, saveEvent, saveList, savePerson, saveShorts, shorts, type PersonChange } from '@/client/api';
import { CardSvg } from '@/cards/CardSvg';
import { loadCardFonts } from '@/cards/fonts';
import { applyEdit, layoutSide } from '@/cards/layout';
import type { CardData, Design, Side } from '@/cards/types';
import { cardData } from '@/lib/card-data';
import { joins } from '@/lib/joining';
import { NoShort, shorten, wish, type Trouble, type Wish } from '@/lib/short';
import type { EventBundle, EventData, MoneyItem, PaymentSubmission, Person } from '@/lib/types';
import { useApp } from './app';

type Event = EventBundle & {
  /** Those of `people` who take part in this event. Cards, invitations and money are only about them. */
  joining: Person[];
  /** The design in use for this event. */
  design: Design;
  designFor: (p: Person) => Design;
  dataFor: (p: Person) => CardData;
  /** Card size turned to match the design: upright or sideways. */
  sizeFor: (d: Design) => { w: number; h: number; r: number; top: number };
  change: (patch: Partial<EventData>) => Promise<void>;
  changePerson: (id: string, c: PersonChange) => Promise<Person | undefined>;
  putPeople: (list: Person[], all?: boolean) => void;
  dropPeople: (ids: string[]) => void;
  putMoney: (m: MoneyItem) => void;
  dropMoney: (id: string) => void;
  putPaymentSub: (s: PaymentSubmission) => void;
  dropPaymentSub: (id: string) => void;
  /** Change or remove rows of the programme, the to-do list or the costing plan. */
  editList: <K extends 'plan' | 'todo' | 'budget'>(key: K, set: EventData[K], gone?: string[]) => Promise<void>;
  putDesign: (d: Design) => void;
  pickDesign: (id: string) => Promise<void>;
  /** Short links with the name of the organisation (src/lib/short.ts). */
  short: {
    /** Off in the settings, or this website only opens on this computer. */ on: boolean;
    /** The links made before have arrived. */ ready: boolean;
    /** The short link when it was made, or the whole address. */ of: (long: string) => string;
    /** Make what is still missing. Says how many were made, and why it stopped. */ make: (list: Wish[], step?: (done: number) => void, signal?: AbortSignal) => Promise<{ made: Record<string, string>; why?: Trouble }>;
  };
};
const Context = createContext<Event | null>(null);
export const useEvent = () => useContext(Context)!;

const none = () => () => {};
/** The address this page is opened at, known only in the browser. */
export const useOrigin = () => useSyncExternalStore(none, () => location.origin, () => '');

const everyMinute = (tell: () => void) => { const id = setInterval(tell, 15_000); return () => clearInterval(id); };
/** Date and time in Bangladesh, "2027-01-08T10:30". Empty until the page runs in the browser. */
export const useNow = () => useSyncExternalStore(everyMinute, () => new Date(Date.now() + 6 * 36e5).toISOString().slice(0, 16), () => '');

export function useCardFonts() {
  const [ready, setReady] = useState(false);
  useEffect(() => { let on = true; loadCardFonts().then(() => on && setReady(true)); return () => { on = false; }; }, []);
  return ready;
}

/** Has this card been changed apart from the others? */
export const isEdited = (p: Person) => Boolean(p.card?.design || Object.keys(p.card?.parts ?? {}).length);

const bySl = (a: Person, b: Person) => a.sl - b.sl || a.id.localeCompare(b.id);

/** `initial` is what the database had when the page was opened or last asked again. */
export function EventProvider({ initial, children }: { initial: EventBundle; children: React.ReactNode }) {
  const { keep, busy } = useApp(), router = useRouter(), origin = useOrigin();
  const [bundle, setBundle] = useState(initial), { event, designs, settings } = bundle;

  // Coming back to this tab after a while: fetch what others have changed, unless something here is still being saved.
  const saving = useRef(busy), seen = useRef(0);
  useEffect(() => { saving.current = busy; }, [busy]);
  useEffect(() => { if (!saving.current) setBundle(initial); }, [initial]);
  useEffect(() => {
    seen.current = Date.now();
    const back = () => { if (document.visibilityState === 'visible' && Date.now() - seen.current > 60_000 && !saving.current) { seen.current = Date.now(); router.refresh(); } };
    document.addEventListener('visibilitychange', back);
    return () => document.removeEventListener('visibilitychange', back);
  }, [router]);

  const putPeople = useCallback((list: Person[], all?: boolean) => setBundle(b => {
    const map = new Map(all ? [] : b.people.map(p => [p.id, p]));
    list.forEach(p => map.set(p.id, p));
    return { ...b, people: [...map.values()].sort(bySl) };
  }), []);
  const dropPeople = useCallback((ids: string[]) => setBundle(b => ({ ...b, people: b.people.filter(p => !ids.includes(p.id)) })), []);
  const putMoney = useCallback((m: MoneyItem) => setBundle(b => ({ ...b, money: [...b.money.filter(x => x.id !== m.id), m] })), []);
  const dropMoney = useCallback((id: string) => setBundle(b => ({ ...b, money: b.money.filter(x => x.id !== id) })), []);
  const putPaymentSub = useCallback((s: PaymentSubmission) => setBundle(b => ({ ...b, paymentSubmissions: [s, ...(b.paymentSubmissions ?? []).filter(x => x.id !== s.id)] })), []);
  const dropPaymentSub = useCallback((id: string) => setBundle(b => ({ ...b, paymentSubmissions: (b.paymentSubmissions ?? []).filter(x => x.id !== id) })), []);
  const putDesign = useCallback((d: Design) => setBundle(b => ({ ...b, designs: b.designs.some(x => x.id === d.id) ? b.designs.map(x => (x.id === d.id ? d : x)) : [...b.designs, d] })), []);

  const change = useCallback(async (patch: Partial<EventData>) => {
    setBundle(b => ({ ...b, event: { ...b.event, data: { ...b.event.data, ...patch } } }));
    await keep(() => saveEvent(event.id, patch));
  }, [event.id, keep]);
  const editList = useCallback<Event['editList']>(async (key, set, gone = []) => {
    setBundle(b => {
      const old = b.event.data[key] as { id: string }[], put = new Map((set as { id: string }[]).map(x => [x.id, x])), had = new Set(old.map(x => x.id));
      const list = [...old.filter(x => !gone.includes(x.id)).map(x => put.get(x.id) ?? x), ...(set as { id: string }[]).filter(x => !had.has(x.id))];
      return { ...b, event: { ...b.event, data: { ...b.event.data, [key]: list } } };
    });
    await keep(() => saveList(event.id, key, set as never[], gone));
  }, [event.id, keep]);
  const changePerson = useCallback(async (id: string, c: PersonChange) => {
    const done = await keep(() => savePerson(event.id, id, c));
    if (done) putPeople([done]);
    return done;
  }, [event.id, keep, putPeople]);
  const pickDesign = useCallback(async (id: string) => {
    const d = designs.find(x => x.id === id);
    if (!d) return;
    setBundle(b => ({ ...b, event: { ...b.event, designId: id } }));
    await keep(() => chooseDesign(event.id, d));
  }, [designs, event.id, keep]);

  const site = settings.publicUrl || origin, shortOn = settings.shortLinks !== false && /^https?:/.test(site) && !/\/\/(localhost|127\.|192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(site), [known, setKnown] = useState<Record<string, string> | null>(null), had = useRef<Record<string, string>>({}), asked = useRef<Promise<unknown>>(Promise.resolve());
  useEffect(() => { if (!shortOn) return; let on = true; asked.current = shorts(event.id).then(r => { if (r.ok) had.current = { ...r.data, ...had.current }; }, () => {}).then(() => { if (on) setKnown(had.current); }); return () => { on = false; }; }, [event.id, shortOn]);
  const makeShort = useCallback<Event['short']['make']>(async (list, step, signal) => {
    // First what was made before, so that nothing is made a second time.
    await asked.current;
    const left = list.filter(x => !had.current[x.long]), made: Record<string, string> = Object.fromEntries(list.filter(x => had.current[x.long]).map(x => [x.long, had.current[x.long]]));
    let fresh: Record<string, string> = {}, why: Trouble | undefined, done = 0;
    const keepNow = async () => { const part = fresh; fresh = {}; if (!Object.keys(part).length) return; had.current = { ...had.current, ...part }; setKnown(had.current); await keep(() => saveShorts(event.id, part)); };
    // The service allows five questions at a time; three leave room for a second window.
    await Promise.all([0, 1, 2].map(async () => { for (let x; !why && !signal?.aborted && (x = left.shift());) { try { made[x.long] = fresh[x.long] = await shorten(x); step?.(++done); } catch (e) { why = e instanceof NoShort ? e.why : 'away'; } if (Object.keys(fresh).length >= 20) await keepNow(); } }));
    await keepNow();
    return { made, why };
  }, [event.id, keep]);
  const short = useMemo<Event['short']>(() => ({ on: shortOn, ready: Boolean(known), of: long => (shortOn && known?.[long]) || long, make: makeShort }), [shortOn, known, makeShort]);

  const value = useMemo<Event>(() => {
    const data = event.data, design = designs.find(d => d.id === event.designId) ?? designs[0];
    return {
      ...bundle, joining: bundle.people.filter(joins), design, change, changePerson, putPeople, dropPeople, putMoney, dropMoney, putPaymentSub, dropPaymentSub, editList, putDesign, pickDesign, short,
      designFor: p => { const d = (p.card?.design && designs.find(x => x.id === p.card!.design)) || design; return applyEdit(d, p.card?.parts?.[d.id]); },
      dataFor: p => cardData(p, data, settings, site, short.of(wish(site, data, 'c', p.code).long)),
      sizeFor: d => { const { w, h, r } = data.size, [short, long] = [Math.min(w, h), Math.max(w, h)]; return d.w > d.h ? { w: long, h: short, r, top: data.top } : { w: short, h: long, r, top: data.top }; },
    };
  }, [bundle, event, designs, settings, site, short, change, changePerson, putPeople, dropPeople, putMoney, dropMoney, putPaymentSub, dropPaymentSub, editList, putDesign, pickDesign]);
  return <Context value={value}>{children}</Context>;
}

type FaceProps = { side: Side; thumb?: boolean; className?: string; style?: React.CSSProperties; label?: string };

/** One side of any design with any details. */
export function Face({ design, data, size, side, thumb, className = '', style, label }: FaceProps & { design: Design; data: CardData; size: { w: number; h: number; r?: number; top?: number } }) {
  const ready = useCardFonts();
  const layers = useMemo(() => (ready ? layoutSide(design, side, data, size) : []), [ready, design, side, data, size]);
  // The corner is a share of the width, so it is right at every zoom.
  const corner = `${((size.r ?? 3) / size.w) * 100}% / ${((size.r ?? 3) / size.h) * 100}%`;
  return <CardSvg layers={layers} w={size.w} h={size.h} thumb={thumb} label={label} className={`block bg-white ${className}`} style={{ aspectRatio: `${size.w} / ${size.h}`, borderRadius: corner, ...style }} />;
}

/** One side of one person's card. */
export function PersonFace({ person, ...rest }: FaceProps & { person: Person }) {
  const { designFor, dataFor, sizeFor } = useEvent();
  const design = useMemo(() => designFor(person), [designFor, person]), data = useMemo(() => dataFor(person), [dataFor, person]), size = useMemo(() => sizeFor(design), [sizeFor, design]);
  return <Face design={design} data={data} size={size} {...rest} />;
}

/** Draws its content only once it is near the screen, so a list of hundreds of cards opens at once. */
export function WhenSeen({ children, className, style }: { children: React.ReactNode; className?: string; style?: React.CSSProperties }) {
  const ref = useRef<HTMLDivElement>(null), [seen, setSeen] = useState(false);
  useEffect(() => {
    if (seen) return;
    const o = new IntersectionObserver(e => { if (e.some(x => x.isIntersecting)) setSeen(true); }, { rootMargin: '600px' });
    o.observe(ref.current!);
    return () => o.disconnect();
  }, [seen]);
  return <div ref={ref} className={className} style={style}>{seen && children}</div>;
}
