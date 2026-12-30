import { useCallback, useMemo, useRef, useState } from 'react';
import { sharePage } from '@/client/api';
import { PLANS } from '@/cards/posters';
import type { Bi, Lang } from '@/cards/types';
import { dayName, planRows } from '@/lib/card-text';
import { clock, goingOn, inOrder, lookFor, minutes, newKey, nextTime, planFrom, READY, readyFor, readyTasks } from '@/lib/plans';
import { wish, type Wish } from '@/lib/short';
import { posterData } from '@/lib/poster-data';
import { asText, bi, dateParts, digits, say as sayIn, timeText, typedOver } from '@/lib/text';
import type { PlanItem, Todo } from '@/lib/types';
import { useApp, useAutosave } from './app';
import { useEvent, useNow, useOrigin } from './event';
import { Poster, ShareWindow } from './Share';
import { SharedNote, useShared } from './ShortLinks';
import { BiField, Choice, Empty, Icon, IconButton, Line, Menu, MenuItem, Select, TextField, Tick } from './ui';

const HEADING = bi('Programme of the day', 'অনুষ্ঠানসূচি'), POST = { w: 108, h: 135 };
/** Everything people usually write in a programme, so that a picked line brings its other language along. */
const KNOWN: Bi[] = [...new Map(READY.flatMap(r => r.steps.map(s => [s[2].en, s[2]] as const))).values()];
const typed = (text: string, lang: Lang, old = bi()): Bi => KNOWN.find(k => k[lang] === text) ?? typedOver(old, text, lang);

/** The programme of the day and the to-do list of the committee. */
export function Schedule() {
  const { t, say, lang } = useApp(), { event, editList, settings, short } = useEvent(), e = event.data, origin = useOrigin();
  const [view, setView] = useState<'plan' | 'todo'>('plan'), [share, setShare] = useState(false), [more, setMore] = useState(0);
  const plan = useMemo(() => inOrder(e.plan), [e.plan]), last = Math.max(0, ...plan.map(x => x.day)) + more, open = e.todo.filter(x => !x.done).length;
  const pageOf = useCallback((l: Lang) => (e.page.on && e.page.code ? wish(settings.publicUrl || origin, e, 'e', e.page.code, l) : null), [e, settings, origin]), link = useCallback((l: Lang) => { const w = pageOf(l); return w ? short.of(w.long) : ''; }, [pageOf, short]);
  const make = useCallback((l: Lang) => posterData(e, settings, settings.publicUrl || origin, l, { heading: HEADING, rows: planRows(e), page: link(l) }), [e, settings, origin, link]);
  const shift = (by: number) => editList('plan', plan.filter(x => x.at).map(x => ({ ...x, at: clock(minutes(x.at)! + by) })));
  const first = plan.find(x => x.day === 0 && x.at), off = first && e.time ? minutes(e.time)! - minutes(first.at)! : 0;
  const now = goingOn(plan, e.date, useNow());
  const look = e.look || lookFor(e.title);

  return (
    <main className="mx-auto flex max-w-[76rem] flex-col gap-4 px-4 pt-5 pb-16 sm:px-6">
      <div className="flex flex-wrap items-center gap-2.5">
        <Choice fill hideLabel label={t('What to show', 'কী দেখাবে')} value={view} onChange={setView} options={[{ value: 'plan', label: t('Programme', 'অনুষ্ঠানসূচি') }, { value: 'todo', label: t('To-do list', 'করণীয়') + (open ? ` (${digits(open)[lang]})` : '') }]} />
        {view === 'plan' && plan.length > 0 && (
          <div className="ml-auto flex gap-2.5 max-sm:w-full max-sm:[&>.btn]:flex-1">
            <Menu label={t('Move times', 'সময় সরান')}>
              {off !== 0 && <MenuItem icon="calendar" onClick={() => shift(off)}>{t(`Start at the event time, ${timeText(e.time).en}`, `অনুষ্ঠানের সময়ে শুরু, ${timeText(e.time).bn}`)}</MenuItem>}
              {[15, 30, 60].map(m => <MenuItem key={m} icon="right" onClick={() => shift(m)}>{t(`Everything ${m} minutes later`, `সব ${m} মিনিট পরে`)}</MenuItem>)}
              {[15, 30].map(m => <MenuItem key={-m} icon="left" onClick={() => shift(-m)}>{t(`Everything ${m} minutes earlier`, `সব ${m} মিনিট আগে`)}</MenuItem>)}
            </Menu>
            <button className="btn btn-main" onClick={() => setShare(true)}><Icon name="share" size={19} /><span>{t('Share', 'সদস্যদের পাঠান')}{lang === 'en' && <span className="max-sm:hidden"> with members</span>}</span></button>
          </div>
        )}
      </div>

      {view === 'todo' ? <Todos /> : !plan.length && !more ? (
        <Empty title={t('Plan the programme', 'অনুষ্ঠানসূচি সাজান')}>
          <p className="max-w-prose">{t('Choose a template and adjust the times and texts, or start with an empty programme.', 'একটি তৈরি সূচি বেছে সময় ও লেখা বদলে নিন, অথবা ফাঁকা সূচি দিয়ে শুরু করুন।')}</p>
          <div className="mt-2 flex max-w-2xl flex-wrap justify-center gap-2">
            {readyFor(e.title).map((r, i) => <button key={r.id} className={`chip ${i ? '' : '!border-blue !bg-blue-wash text-blue-deep'}`} onClick={() => editList('plan', planFrom(r, e.time))}>{say(r.label)}</button>)}
          </div>
          <button className="link mt-2" onClick={() => setMore(1)}>{t('Start with an empty programme', 'ফাঁকা সূচি দিয়ে শুরু করুন')}</button>
        </Empty>
      ) : (
        <div className="flex items-start gap-6">
          <div className="flex min-w-0 flex-1 flex-col gap-4">
            <datalist id="known-steps">{KNOWN.map(k => <option key={k.en} value={k[lang]} />)}</datalist>
            {Array.from({ length: (plan.length ? last : 0) + 1 }, (_, day) => (
              <section key={day} className="panel px-3 py-3 sm:px-4">
                {last > 0 && plan.length > 0 && <h2 className="px-2 pt-1 pb-2 text-[1.1rem]">{sayIn(dayName(e.date, day), lang)}</h2>}
                <ol className="flex flex-col">
                  {plan.filter(x => x.day === day).map(x => <Moment key={x.id} item={x} days={last + 1} now={x.id === now} />)}
                </ol>
                <AddMoment day={day} plan={plan} start={e.time} />
              </section>
            ))}
            {plan.length > 0 && <button className="btn btn-sm self-start" onClick={() => setMore(m => m + 1)}><Icon name="plus" size={17} />{t('Add another day', 'আরেকটি দিন যোগ করুন')}</button>}
          </div>
          {plan.length > 0 && (
            <aside className="sticky top-5 w-[19rem] shrink-0 max-lg:hidden">
              <button className="group block w-full text-left" onClick={() => setShare(true)}>
                <Poster design={PLANS.find(d => d.id === look) ?? PLANS[0]} data={make(lang)} size={POST} className="w-full rounded-lg shadow-[0_3px_16px_rgb(7_44_84/0.22)]" />
                <span className="hint mt-2.5 block group-hover:text-ink">{t('The picture updates with your changes. Click it to choose another style or share it.', 'পরিবর্তনের সঙ্গে ছবিও হালনাগাদ হয়। অন্য ধরন বাছতে বা পাঠাতে ছবিতে ক্লিক করুন।')}</span>
              </button>
            </aside>
          )}
        </div>
      )}
      {share && <ShareProgramme look={look} make={make} link={link} wishes={[pageOf('en'), pageOf('bn')].filter(x => x !== null)} onClose={() => setShare(false)} />}
    </main>
  );
}

function ShareProgramme({ look, make, link: linkIn, wishes, onClose }: { look: string; make: (l: Lang) => ReturnType<typeof posterData>; link: (l: Lang) => string; wishes: Wish[]; onClose: () => void }) {
  const { t, say, lang, note, save } = useApp(), link = linkIn(lang), state = useShared(wishes), { event, change } = useEvent(), e = event.data, [turning, setTurning] = useState<boolean | null>(null);
  const text = (l: Lang) => asText([`*${sayIn(e.title, l)}*`, [sayIn(dateParts(e.date)?.full, l), sayIn(timeText(e.time), l)].filter(Boolean).join(', '), sayIn(e.venue, l)], planRows(e), [e.contact && `${l === 'bn' ? 'যোগাযোগ' : 'Contact'}: ${digits(e.contact)[l]}`], l);
  const turn = async (on: boolean) => { setTurning(on); const page = await save(sharePage(event.id, on)); if (page) change({ page }); setTurning(null); };
  return (
    <ShareWindow title={t('Share the programme', 'অনুষ্ঠানসূচি পাঠান')} name={`${say(e.title)} - ${t('programme', 'অনুষ্ঠানসূচি')}`} looks={PLANS} look={look} onLook={id => change({ look: id })} make={make} text={text} link={linkIn} onClose={onClose} extra={
      <div className="flex flex-col gap-2 rounded-xl bg-blue-wash p-3.5">
        <Tick label={t('Page for members', 'সদস্যদের জন্য পাতা')} hint={t('Anyone with the link can view the programme. Member details are not shown.', 'লিংক থাকলে যে কেউ সূচি দেখতে পারেন। সদস্যদের তথ্য দেখা যায় না।')} checked={turning ?? e.page.on} onChange={turn} />
        {link && <div className="flex items-center gap-2"><input className="input input-sm" readOnly value={link} aria-label={t('Link', 'লিংক')} onFocus={x => x.target.select()} /><IconButton icon="copy" tone="soft" label={t('Copy link', 'লিংক কপি')} onClick={async () => { await navigator.clipboard.writeText(link); note(t('Link copied', 'লিংক কপি হয়েছে')); }} /></div>}
        <SharedNote of={state} />
        {link && /\/\/(localhost|127\.|192\.168\.|10\.)/.test(link) && <p className="hint">{t('The link works for others once the site is online.', 'সাইট অনলাইনে গেলে লিংকটি অন্যদের জন্য কাজ করবে।')}</p>}
      </div>
    } />
  );
}

/** One moment. The words are changed where they stand; the pencil opens the rest. */
function Moment({ item, days, now }: { item: PlanItem; days: number; now: boolean }) {
  const { t, say, lang, note } = useApp(), { editList, event } = useEvent(), [x, set, flush] = useAutosave(item, v => editList('plan', [v])), [open, setOpen] = useState(false);
  const put = (p: Partial<PlanItem>) => set(old => ({ ...old, ...p }));
  // The row moves to its new place when the time is complete: when the box is left, or a moment after the last digit.
  const [at, setAt, time] = useAutosave(item.at, async v => { put({ at: v }); flush(); }, 2500);
  const remove = () => { editList('plan', [], [x.id]); note(t(`“${say(x.title)}” removed`, `“${say(x.title)}” মুছে ফেলা হয়েছে`), { action: { label: t('Bring back', 'ফিরিয়ে আনুন'), run: () => editList('plan', [x]) } }); };
  const small = [say(x.place), x.by && t(`In charge: ${x.by}`, `দায়িত্বে: ${x.by}`), x.hide && t('Only for the committee', 'শুধু কমিটির জন্য')].filter(Boolean).join(', ');
  return (
    <li className={`group rounded-lg ${now ? 'bg-green-wash' : open ? 'bg-ground' : ''}`}>
      <div className="flex items-start gap-1 py-1 sm:gap-2">
        <input type="time" className="quiet !w-[8.3rem] shrink-0 font-bold text-blue-deep tabular-nums max-sm:!w-[6.1rem] max-sm:!px-1" aria-label={t('Time', 'সময়')} value={at} onChange={e => { if (!e.target.validity.badInput) setAt(e.target.value); }} onBlur={time} onKeyDown={e => e.key === 'Enter' && time()} />
        <span className="relative flex w-3 shrink-0 self-stretch max-sm:hidden" aria-hidden><span className="absolute top-0 -bottom-2 left-1/2 w-0.5 -translate-x-1/2 bg-line group-last:bottom-auto group-last:h-4" /><span className={`absolute top-3 left-1/2 size-2.5 -translate-x-1/2 rounded-full ${now ? 'bg-green' : 'bg-aqua'}`} /></span>
        <div className="min-w-0 flex-1">
          <Line className="font-semibold" label={t('What happens', 'কী হবে')} value={say(x.title)} onChange={v => put({ title: typed(v, lang, x.title) })} onBlur={flush} />
          {(small || now) && <p className="hint px-2.5 pb-1">{now && <strong className="font-semibold text-green">{t('Now', 'এখন চলছে')}{small ? ', ' : ''}</strong>}{small}</p>}
        </div>
        <IconButton icon="edit" label={open ? t('Close', 'বন্ধ করুন') : t('More about this', 'আরও তথ্য')} aria-expanded={open} tone={open ? 'soft' : ''} onClick={() => setOpen(!open)} />
        <IconButton icon="trash" tone="red" className="max-sm:hidden" label={t('Remove', 'মুছুন')} onClick={remove} />
      </div>
      {open && (
        <div className="grid gap-4 px-3 pt-2 pb-4 sm:grid-cols-2 sm:pl-[10.5rem]">
          <div className="sm:col-span-2"><BiField label={t('What happens', 'কী হবে')} value={x.title} onChange={title => put({ title })} /></div>
          <div className="sm:col-span-2"><BiField label={t('Place, if it is not the usual one', 'স্থান, আলাদা হলে')} value={x.place} onChange={place => put({ place })} /></div>
          <TextField label={t('Who is in charge', 'দায়িত্বে কে')} value={x.by} onChange={by => put({ by })} />
          {days > 1 && <Select label={t('Day', 'দিন')} value={String(x.day)} onChange={v => put({ day: Number(v) })} options={Array.from({ length: days }, (_, d) => ({ value: String(d), label: sayIn(dayName(event.data.date, d), lang) }))} />}
          <div className="sm:col-span-2"><Tick label={t('Only for the committee', 'শুধু কমিটির জন্য')} hint={t('Members do not see this on the picture, the cards or the page.', 'ছবি, কার্ড বা পাতায় সদস্যরা এটি দেখবেন না।')} checked={!!x.hide} onChange={hide => { put({ hide }); flush(); }} /></div>
          <button type="button" className="btn btn-sm btn-red w-fit sm:hidden" onClick={remove}><Icon name="trash" size={17} />{t('Remove', 'মুছুন')}</button>
        </div>
      )}
    </li>
  );
}

/** Time and words, then Enter. The next time is filled in already. */
function AddMoment({ day, plan, start }: { day: number; plan: PlanItem[]; start: string }) {
  const { t, lang } = useApp(), { editList } = useEvent(), [at, setAt] = useState(''), [text, setText] = useState(''), box = useRef<HTMLInputElement>(null), time = at || nextTime(plan, day, day ? '09:00' : start);
  const add = () => { if (!text.trim()) { box.current?.focus(); return; } editList('plan', [{ id: newKey(), day, at: time, title: typed(text.trim(), lang), place: bi(), by: '' }]); setAt(''); setText(''); box.current?.focus(); };
  return (
    <form className="mt-1 flex items-center gap-1 border-t border-line pt-3 pb-1 sm:gap-2" onSubmit={e => { e.preventDefault(); add(); }}>
      <input type="time" className="input !w-[8.3rem] shrink-0 !px-2 tabular-nums max-sm:!w-[6.1rem]" aria-label={t('Time', 'সময়')} value={time} onChange={e => setAt(e.target.value)} />
      <input ref={box} className="input min-w-0 sm:ml-5" list="known-steps" placeholder={t('What happens next?', 'এরপর কী হবে?')} aria-label={t('What happens next?', 'এরপর কী হবে?')} value={text} onChange={e => setText(e.target.value)} />
      <button className="btn shrink-0 max-sm:!px-3"><Icon name="plus" size={18} /><span className="max-sm:sr-only">{t('Add', 'যোগ করুন')}</span></button>
    </form>
  );
}

function Todos() {
  const { t, say, lang } = useApp(), { event, editList } = useEvent(), e = event.data, now = useNow(), [text, setText] = useState(''), box = useRef<HTMLInputElement>(null);
  const list = [...e.todo].sort((a, b) => Number(a.done) - Number(b.done) || (a.due || '9').localeCompare(b.due || '9')), done = e.todo.filter(x => x.done).length;
  const add = () => { if (!text.trim()) return; editList('todo', [{ id: newKey(), text: typedOver(bi(), text.trim(), lang), by: '', due: '', done: false }]); setText(''); box.current?.focus(); };
  if (!list.length && !text)
    return (
      <Empty title={t('Plan the preparations', 'প্রস্তুতির কাজ সাজান')}>
        <p className="max-w-prose">{t('The template contains the usual tasks, each with a due date before the event. You can adjust everything.', 'তৈরি তালিকায় সাধারণ কাজগুলো অনুষ্ঠানের আগের তারিখসহ আছে। সবই বদলানো যায়।')}</p>
        <div className="mt-2 flex flex-wrap justify-center gap-2.5"><button className="btn btn-main" onClick={() => editList('todo', readyTasks(e.date, now.slice(0, 10)))}><Icon name="todo" size={19} />{t('Use the ready list', 'তৈরি তালিকা নিন')}</button><button className="btn" onClick={() => editList('todo', [{ id: newKey(), text: bi('First task', 'প্রথম কাজ'), by: '', due: '', done: false }])}>{t('Start with an empty programme', 'ফাঁকা সূচি দিয়ে শুরু করুন')}</button></div>
      </Empty>
    );
  return (
    <section className="panel px-3 py-3 sm:px-5">
      <div className="flex items-center gap-4 px-2 pt-1 pb-3"><strong className="text-[1.08rem]">{t(`${done} of ${list.length} done`, `${list.length}টির মধ্যে ${done}টি শেষ`)}</strong><div className="h-2 w-40 overflow-hidden rounded-full bg-line max-sm:hidden" aria-hidden><div className="h-full rounded-full bg-green transition-[width]" style={{ width: `${(done / Math.max(1, list.length)) * 100}%` }} /></div></div>
      <ul className="flex flex-col divide-y divide-line">{list.map(x => <Task key={x.id} item={x} name={say(x.text)} />)}</ul>
      <form className="flex items-center gap-2 border-t border-line pt-3 pb-1" onSubmit={x => { x.preventDefault(); add(); }}>
        <input ref={box} className="input" placeholder={t('Add a task', 'একটি কাজ যোগ করুন')} aria-label={t('Add a task', 'একটি কাজ যোগ করুন')} value={text} onChange={x => setText(x.target.value)} />
        <button className="btn shrink-0"><Icon name="plus" size={18} />{t('Add', 'যোগ করুন')}</button>
      </form>
    </section>
  );
}

function Task({ item, name }: { item: Todo; name: string }) {
  const { t, lang, note } = useApp(), { editList } = useEvent(), [x, set, flush] = useAutosave(item, v => editList('todo', [v])), put = (p: Partial<Todo>, now?: boolean) => { set(old => ({ ...old, ...p })); if (now) flush(); };
  const now = useNow(), late = !x.done && x.due && x.due < now.slice(0, 10);
  const remove = () => { editList('todo', [], [x.id]); note(t(`“${name}” removed`, `“${name}” মুছে ফেলা হয়েছে`), { action: { label: t('Bring back', 'ফিরিয়ে আনুন'), run: () => editList('todo', [x]) } }); };
  return (
    <li className="flex flex-wrap items-center gap-x-2 gap-y-0 py-1.5">
      <input type="checkbox" className="mx-2 !size-5" aria-label={name} checked={x.done} onChange={e => put({ done: e.target.checked }, true)} />
      <Line className={`!w-auto flex-[1_1_14rem] font-medium ${x.done ? 'text-soft line-through' : ''}`} label={t('Task', 'কাজ')} value={x.text[lang] || x.text.en || x.text.bn} onChange={v => put({ text: typedOver(x.text, v, lang) })} onBlur={flush} />
      <span className="flex items-center gap-2 max-sm:w-full max-sm:pl-9">
        <input className="quiet !w-36 max-sm:!w-auto max-sm:flex-1" placeholder={t('Who?', 'কে করবেন?')} aria-label={t('Who does it', 'কে করবেন')} value={x.by} onChange={e => put({ by: e.target.value })} onBlur={flush} />
        <input type="date" className={`quiet !w-[9.4rem] tabular-nums max-sm:!w-[6.6rem] max-sm:!px-1 ${late ? 'font-semibold text-red' : 'text-soft'}`} aria-label={t('By which date', 'কত তারিখের মধ্যে')} value={x.due} onChange={e => put({ due: e.target.value })} onBlur={flush} />
        <IconButton icon="trash" tone="red" label={t('Remove', 'মুছুন')} onClick={remove} />
      </span>
    </li>
  );
}
