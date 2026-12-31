import { useEffect, useRef, useState } from 'react';
import { previewForm, regForm, setRegForm } from '@/client/api';
import { ALWAYS, autoKey, COLOURS, fromAsk, hasOptions, isCore, item, KINDS, MOST_ITEMS, optionText } from '@/lib/form';
import { TEMPLATES } from '@/lib/form-templates';
import { pathOf } from '@/lib/link';
import { wish } from '@/lib/short';
import { bi, dateParts, langOfText, say as sayIn, timeText, toLatinDigits, today } from '@/lib/text';
import type { Field as Detail, FormDesign, FormItem, FormKind, RegForm } from '@/lib/types';
import { useApp } from './app';
import { useEvent, useOrigin } from './event';
import { SharedNote, useShared } from './ShortLinks';
import { BiField, Choice, Dialog, Field, Icon, IconButton, Menu, MenuItem, Select, TextField, Tick } from './ui';

// The registration form of an event: start from a finished form, change its boxes, texts and settings beside a view of the real
// page, and send the link. What the page looks like is asked from the Worker, so it is exactly what visitors will see.

type Tab = 'boxes' | 'look' | 'settings' | 'share' | 'see';

export function RegWindow({ onClose }: { onClose: () => void }) {
  const { t, save, note, ask } = useApp(), { event, people, change } = useEvent(), e = event.data;
  const [f, setF] = useState<RegForm | null>(null), [d, setD] = useState<FormDesign | null>(null), [tab, setTab] = useState<Tab>('boxes'), [busy, setBusy] = useState(false), [changed, setChanged] = useState(false);
  useEffect(() => { let on = true; save(regForm(event.id)).then(r => { if (!on) return; if (!r) return onClose(); setF(r); if (r.code) { setD(r.design ?? fromAsk(r.ask, e.fields)); setTab('share'); } }); return () => { on = false; }; }, []);
  const edit = (x: Partial<FormDesign>) => { setD(o => o && { ...o, ...x }); setChanged(true); };
  /** Boxes that the committee added are details of the people in this event, so the answers stand in the list and in the Excel file. */
  const fieldsFor = (form: FormDesign): Detail[] => {
    const asked = new Map(form.items.filter(x => x.kind !== 'note' && !isCore(x.key)).map(x => [x.key, x]));
    const kept = e.fields.filter(x => !x.form || asked.has(x.key) || people.some(p => p.data[x.key])).map(x => (x.form && asked.has(x.key) ? { ...x, label: asked.get(x.key)!.label } : x));
    return [...kept, ...[...asked.values()].filter(x => !e.fields.some(y => y.key === x.key)).map(x => ({ key: x.key, label: x.label, list: false, own: true, form: true }))];
  };
  const store = async (on?: boolean) => {
    if (!d) return;
    const nameless = d.items.find(x => !isCore(x.key) && !e.fields.some(y => y.key === x.key && !y.form) && !x.label.en.trim() && !x.label.bn.trim() && !(x.kind === 'note' && (x.hint.en || x.hint.bn))), bare = d.items.find(x => hasOptions(x.kind) && !x.options.length);
    if (nameless || bare) { setTab('boxes'); return note(nameless ? t('One box has no name yet.', 'একটি ঘরের নাম দেওয়া হয়নি।') : t('A box with choices has no choices yet.', 'একটি বাছাইয়ের ঘরে কোনো বিকল্প নেই।'), { bad: true }); }
    setBusy(true);
    const fields = fieldsFor(d);
    if (JSON.stringify(fields) !== JSON.stringify(e.fields)) await change({ fields });
    const r = await save(setRegForm(event.id, { design: d, ...(on === undefined ? {} : { on }) }));
    setBusy(false);
    if (r) { setF(r); setD(r.design); setChanged(false); }
    return r;
  };
  const start = (x: FormDesign) => { setD(structuredClone(x)); setChanged(true); setTab('boxes'); };
  const other = async () => { if (!changed && !f?.code || (await ask(t('Start again from another form?', 'অন্য ফর্ম থেকে আবার শুরু করবেন?'), t('Yes, choose', 'হ্যাঁ, বেছে নিই'), { text: t('The boxes and texts here are replaced when you save. Registrations stay in the list.', 'সংরক্ষণ করলে এখানকার ঘর ও লেখা বদলে যাবে। নিবন্ধনগুলো তালিকায় থাকবে।') }))) setD(null); };
  const deleteForm = async () => {
    if (!(await ask(t('Delete this registration form?', 'এই নিবন্ধন ফর্মটি মুছে ফেলবেন?'), t('Yes, delete', 'হ্যাঁ, মুছুন'), { text: t('The form will be removed and its link will stop working. Existing registrations in the people list are kept.', 'ফর্মটি মুছে যাবে এবং এর লিংক কাজ করবে না। তালিকায় থাকা নিবন্ধনগুলো থাকবে।') }))) return;
    setBusy(true);
    const r = await save(setRegForm(event.id, { on: false, design: fromAsk([], e.fields) }));
    setBusy(false);
    if (r) { note(t('Form deleted', 'ফর্ম মুছে ফেলা হয়েছে')); onClose(); }
  };
  const title = t('Registration form', 'নিবন্ধন ফর্ম');
  if (!f) return <Dialog title={title} onClose={onClose}><p className="hint" role="status">{t('Loading…', 'লোড হচ্ছে…')}</p></Dialog>;
  if (!d) return (
    <Dialog title={t('Choose a form to start from', 'কোন ফর্ম দিয়ে শুরু করবেন?')} sub={t('You can change everything afterwards.', 'পরে সবকিছু বদলাতে পারবেন।')} size="l" onClose={onClose} foot={f.code ? <button className="btn" onClick={() => { setD(f.design ?? fromAsk(f.ask, e.fields)); setChanged(false); }}>{t('Keep my form', 'আমার ফর্মই থাকুক')}</button> : undefined}>
      <Templates onPick={start} />
    </Dialog>
  );
  const tabs: { value: Tab; label: string }[] = [{ value: 'boxes', label: t('Boxes', 'ঘর') }, { value: 'look', label: t('Design', 'ডিজাইন') }, { value: 'settings', label: t('Settings', 'সেটিংস') }, { value: 'share', label: t('Share', 'শেয়ার') }];
  return (
    <Dialog title={title} size="xl" flush ask={changed} onClose={onClose} foot={
      <div className="flex w-full items-center gap-2">
        <div className="mr-auto flex items-center gap-2">
          <button className="btn btn-bare" onClick={other}><Icon name="grid" />{t('Other forms', 'অন্য ফর্ম')}</button>
          {f.code && <button className="btn btn-bare btn-red" disabled={busy} onClick={deleteForm}><Icon name="trash" /><span className="max-sm:hidden">{t('Delete', 'মুছুন')}</span></button>}
        </div>
        <button className={`btn ${changed ? 'btn-main' : ''}`} disabled={busy || !changed} onClick={async () => { if (await store()) note(t('Form saved', 'ফর্ম সংরক্ষিত হয়েছে')); }}><Icon name="check" />{busy ? t('Saving…', 'সংরক্ষণ…') : changed ? t('Save form', 'ফর্ম সংরক্ষণ') : t('Saved', 'সংরক্ষিত')}</button>
      </div>
    }>
      <div className="grid min-h-0 flex-1 lg:h-[74vh] lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-4 overflow-y-auto px-5 py-4 sm:px-6">
          <div role="group" aria-label={title} className="choice !flex-nowrap self-start max-sm:w-full max-sm:[&>button]:flex-1 max-sm:[&>button]:px-1 max-sm:[&>button]:text-[0.88rem]">
            {[...tabs, { value: 'see' as const, label: t('Preview', 'প্রিভিউ') }].map(x => <button key={x.value} type="button" className={`whitespace-nowrap ${x.value === 'see' ? 'lg:hidden' : ''}`} aria-pressed={tab === x.value} onClick={() => setTab(x.value)}>{x.label}</button>)}
          </div>
          {tab === 'boxes' && <Boxes d={d} edit={edit} />}
          {tab === 'look' && <Look d={d} edit={edit} />}
          {tab === 'settings' && <Rules d={d} edit={edit} />}
          {tab === 'share' && <ShareIt f={f} open={on => store(on)} busy={busy} />}
          {tab === 'see' && <div className="lg:hidden"><Preview d={d} /></div>}
        </div>
        <div className="min-h-0 overflow-y-auto border-l border-line bg-pale p-4 max-lg:hidden"><Preview d={d} /></div>
      </div>
    </Dialog>
  );
}

function Templates({ onPick }: { onPick: (d: FormDesign) => void }) {
  const { t, say } = useApp();
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {TEMPLATES.map(x => (
        <li key={x.id}>
          <button type="button" className="flex h-full w-full items-start gap-3.5 rounded-xl border border-edge bg-white p-3 text-left hover:border-blue hover:bg-blue-wash" onClick={() => onPick(x.design)}>
            {/* A small drawing of the form: its colour and one line for each box. */}
            <span aria-hidden className="flex h-22 w-16 shrink-0 flex-col overflow-hidden rounded-md border border-line bg-white"><span className="h-5 shrink-0" style={{ background: x.design.color || 'var(--ocean)' }} /><span className="flex flex-col gap-1 p-1.5">{x.design.items.slice(0, 6).map(i => <span key={i.key} className={`h-1.5 rounded-sm bg-line ${i.kind === 'choice' ? 'w-2/3' : ''}`} />)}</span></span>
            <span className="flex min-w-0 flex-col gap-0.5"><span className="font-semibold">{say(x.name)}</span><span className="hint">{say(x.about)}</span><span className="hint">{t(`${x.design.items.length} boxes`, `${x.design.items.length}টি ঘর`)}</span></span>
          </button>
        </li>
      ))}
    </ul>
  );
}

type Part = { d: FormDesign; edit: (x: Partial<FormDesign>) => void };
const useKinds = (): Record<FormKind, string> => {
  const { t } = useApp();
  return { text: t('Short text', 'ছোট লেখা'), long: t('Long text', 'বড় লেখা'), number: t('Number', 'সংখ্যা'), date: t('Date', 'তারিখ'), choice: t('Choose one', 'একটি বেছে নেওয়া'), many: t('Choose several', 'একাধিক বেছে নেওয়া'), tick: t('Tick to agree', 'টিক দিয়ে সম্মতি'), note: t('Only a text, no box', 'শুধু লেখা, ঘর নয়') };
};

const COL_OPTIONS = [{ value: '1', label: '1' }, { value: '2', label: '2' }, { value: '3', label: '3' }, { value: '4', label: '4' }];

function Boxes({ d, edit }: Part) {
  const { t, say } = useApp(), e = useEvent().event.data, kinds = useKinds(), [open, setOpen] = useState<string | null>(null), full = d.items.length >= MOST_ITEMS;
  const nameOf = (x: FormItem) => say(x.label) || say(e.fields.find(f => f.key === x.key)?.label) || (x.kind === 'note' ? say(x.hint) : '') || t('No name yet', 'নাম দেওয়া হয়নি');
  const put = (key: string, x: Partial<FormItem>) => edit({ items: d.items.map(y => (y.key === key ? { ...y, ...x } : y)) });
  const move = (i: number, by: number) => { const l = [...d.items]; l.splice(i + by, 0, ...l.splice(i, 1)); edit({ items: l }); };
  const add = (x: FormItem) => { edit({ items: [...d.items, x] }); setOpen(x.key); };
  const left = e.fields.filter(f => f.key !== 'paid' && !d.items.some(x => x.key === f.key));
  return (
    <>
      <p className="hint -mb-1">{t('Press a box to change it. Name and mobile are always asked for.', 'কোনো ঘর বদলাতে সেটিতে চাপুন। নাম ও মোবাইল সব সময় চাওয়া হয়।')}</p>
      <ul className="flex flex-col gap-2">
        {d.items.map((x, i) => {
          const fixed = ALWAYS.includes(x.key), core = isCore(x.key), on = open === x.key, name = nameOf(x);
          return (
            <li key={x.key} className={`rounded-xl border bg-white ${on ? 'border-blue' : 'border-line'}`}>
              <div className="flex items-center gap-1 py-1 pr-1.5 pl-1">
                <button type="button" className="flex min-h-9 min-w-0 flex-1 items-center gap-2 rounded-lg px-2 text-left" aria-expanded={on} onClick={() => setOpen(on ? null : x.key)}>
                  <Icon name="right" size={15} className={`shrink-0 text-soft transition-transform ${on ? 'rotate-90' : ''}`} /><span className="truncate font-semibold">{name}{x.must && <span className="text-red" title={t('Must be filled in', 'অবশ্যই পূরণ করতে হবে')}> *</span>}</span><span className="hint ml-auto shrink-0 whitespace-nowrap">{core ? '' : kinds[x.kind]}</span>
                </button>
                <button type="button" className="act" disabled={!i} aria-label={t(`Move ${name} up`, `${name} উপরে নিন`)} title={t('Move up', 'উপরে নিন')} onClick={() => move(i, -1)}><Icon size={15} d="M5 12l5-5 5 5" /></button>
                <button type="button" className="act" disabled={i === d.items.length - 1} aria-label={t(`Move ${name} down`, `${name} নিচে নিন`)} title={t('Move down', 'নিচে নিন')} onClick={() => move(i, 1)}><Icon size={15} d="M5 8l5 5 5-5" /></button>
                <IconButton icon="trash" tone="red" disabled={fixed} data-tip={fixed ? t('Always needed', 'সবসময় লাগে') : t('Remove', 'মুছুন')} label={t(`Remove ${name}`, `${name} মুছুন`)} onClick={() => edit({ items: d.items.filter(y => y.key !== x.key) })} />
              </div>
              {on && (
                <div className="flex flex-col gap-3.5 border-t border-line px-3.5 pt-3 pb-4">
                  <div className={core ? '' : 'grid gap-3.5 sm:grid-cols-[1.5fr_1fr]'}>
                    <BiField label={x.kind === 'note' ? t('Heading', 'শিরোনাম') : t('Name of the box', 'ঘরের নাম')} value={x.label} placeholder={say(e.fields.find(f => f.key === x.key)?.label)} autoFocus={!core && !x.label.en && !x.label.bn} onChange={label => put(x.key, { label })} />
                    {!core && <Select label={t('Kind', 'ধরন')} value={x.kind} options={KINDS.map(k => ({ value: k, label: kinds[k] }))} onChange={k => put(x.key, { kind: k as FormKind, ...(k === 'note' ? { must: false } : {}) })} />}
                  </div>
                  {hasOptions(x.kind) && <Options value={x.options} onChange={options => put(x.key, { options })} />}
                  <BiField label={x.kind === 'note' ? t('Text', 'লেখা') : t('Help under the name (optional)', 'নামের নিচে সহায়ক লেখা (ঐচ্ছিক)')} lines={x.kind === 'note' ? 3 : undefined} value={x.hint} onChange={hint => put(x.key, { hint })} />
                  {x.kind !== 'note' && !fixed && x.key !== 'persons' && <Tick label={t('Must be filled in', 'অবশ্যই পূরণ করতে হবে')} checked={x.must} onChange={must => put(x.key, { must })} />}
                  {/* Per-field column span setting when grid has >1 column */}
                  {!core && d.columns && d.columns > 1 && x.kind !== 'note' && (
                    <Select label={t('Width in columns', 'কলামে প্রস্থ')} value={String(x.cols || 1)} options={Array.from({ length: d.columns }, (_, i) => ({ value: String(i + 1), label: i + 1 === d.columns ? t(`${i + 1} (full width)`, `${i + 1} (পুরো প্রস্থ)`) : String(i + 1) }))} onChange={v => put(x.key, { cols: Number(v) || undefined })} />
                  )}
                  {!core && <p className="hint text-[0.85rem]">{t('Field ID:', 'ফিল্ড আইডি:')} <code className="rounded bg-blue-wash px-1.5 py-0.5 text-[0.82rem]">{x.key}</code></p>}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <div className="flex flex-col gap-2.5 rounded-xl bg-blue-wash p-3.5">
        <span className="label">{t('Add a box', 'ঘর যোগ করুন')}</span>
        <div className="flex flex-wrap gap-1.5">{KINDS.map(k => <button key={k} type="button" className="chip" disabled={full} onClick={() => add(item(autoKey(), { kind: k }))}><Icon name="plus" size={14} />{kinds[k]}</button>)}</div>
        {left.length > 0 && <Menu up label={t('A detail from the list of people', 'নামের তালিকার কোনো তথ্য')} className="btn btn-sm" place="self-start [&>.panel]:right-auto [&>.panel]:left-0 [&>.panel]:max-h-64 [&>.panel]:overflow-y-auto">{left.map(x => <MenuItem key={x.key} disabled={full} onClick={() => add(item(x.key))}>{say(x.label)}</MenuItem>)}</Menu>}
        <p className="hint">{t('Answers to your own boxes are kept with each person. To see one as a column, tick it under Event details → Details of people.', 'আপনার যোগ করা ঘরের উত্তর প্রত্যেকের তথ্যে থাকে। কলাম হিসেবে দেখতে অনুষ্ঠানের তথ্য → ব্যক্তিগত তথ্য থেকে টিক দিন।')}</p>
      </div>
    </>
  );
}

/** One choice in each line. A line that is not touched keeps its other language. */
function Options({ value, onChange }: { value: FormItem['options']; onChange: (o: FormItem['options']) => void }) {
  const { t, lang } = useApp(), [text, setText] = useState(() => value.map(o => optionText(o, lang)).join('\n')), known = useRef(new Map(value.map(o => [optionText(o, lang), o])));
  const type = (s: string) => { setText(s); onChange([...new Set(s.split('\n').map(x => x.replace(/,/g, ' ').replace(/\s+/g, ' ').trim()).filter(Boolean))].map(x => known.current.get(x) ?? { ...bi(), [langOfText(x, lang)]: x })); };
  return <TextField label={t('Choices, one in each line', 'বিকল্প, প্রতি লাইনে একটি')} lines={Math.min(10, Math.max(4, value.length + 1))} value={text} onChange={type} />;
}

function Look({ d, edit }: Part) {
  const { t } = useApp();
  return (
    <>
      <Field label={t('Colour', 'রং')}>{() => <div className="flex flex-wrap gap-2">{COLOURS.map((c, i) => <button key={c} type="button" aria-pressed={d.color === c} aria-label={c ? t(`Colour ${i}`, `রং ${i}`) : t('Colour of the website', 'ওয়েবসাইটের রং')} title={c ? undefined : t('Colour of the website', 'ওয়েবসাইটের রং')} className={`size-9 rounded-full ring-offset-2 ${d.color === c ? 'ring-2 ring-blue' : 'ring-1 ring-black/10'}`} style={{ background: c || 'var(--ocean)' }} onClick={() => edit({ color: c })} />)}</div>}</Field>
      <BiField label={t('Heading', 'শিরোনাম')} value={d.title} placeholder={t('Your details', 'আপনার তথ্য')} onChange={title => edit({ title })} />
      <BiField label={t('Text above the boxes', 'ঘরগুলোর ওপরের লেখা')} lines={3} value={d.intro} onChange={intro => edit({ intro })} />
      <BiField label={t('Words on the button', 'বোতামের লেখা')} value={d.button} placeholder={t('Register', 'নিবন্ধন করুন')} onChange={button => edit({ button })} />
      <fieldset className="flex flex-col gap-3.5 border-t border-line pt-3.5">
        <legend className="sr-only">{t('After sending', 'পাঠানোর পর')}</legend>
        <BiField label={t('Success message', 'সফল হলে যে বার্তা দেখাবে')} value={d.thanks} placeholder={t('Thank you. Your registration has been received.', 'ধন্যবাদ। আপনার নিবন্ধন গৃহীত হয়েছে।')} onChange={thanks => edit({ thanks })} />
        <BiField label={t('More words under it', 'তার নিচের লেখা')} lines={3} value={d.after} hint={t('For example how to pay, or when you will call.', 'যেমন কীভাবে টাকা দেবেন, বা কখন যোগাযোগ করবেন।')} onChange={after => edit({ after })} />
      </fieldset>
    </>
  );
}

function Rules({ d, edit }: Part) {
  const { t } = useApp();
  return (
    <>
      <div className="grid gap-3.5 sm:grid-cols-2">
        <TextField label={t('Last day to register', 'নিবন্ধনের শেষ দিন')} type="date" min={today()} value={d.until} onChange={until => edit({ until })} hint={t('Empty: until the day of the event.', 'ফাঁকা রাখলে: অনুষ্ঠানের দিন পর্যন্ত।')} />
        <TextField label={t('Most registrations', 'সর্বোচ্চ নিবন্ধন')} inputMode="numeric" value={d.most ? String(d.most) : ''} placeholder={t('No limit', 'সীমা নেই')} onChange={x => edit({ most: Math.min(5000, Number(toLatinDigits(x).replace(/\D/g, '')) || 0) })} hint={t('The form closes by itself when it is reached.', 'সংখ্যা পূর্ণ হলে ফর্ম নিজে থেকে বন্ধ হয়।')} />
      </div>
      <Select label={t('Columns on the form', 'ফর্মে কলাম')} value={String(d.columns || 2)} options={COL_OPTIONS.map(o => ({ ...o, label: o.value === '1' ? t('1 column', '১ কলাম') : t(`${o.label} columns`, `${o.label} কলাম`) }))} onChange={v => edit({ columns: Number(v) || 2 })} />
      <Tick label={t('I check each registration first', 'প্রতিটি নিবন্ধন আগে আমি দেখব')} hint={t('New people come as "Not participating". Change their status in the list to accept them. Until then they get no card and no invitation.', 'নতুন নাম "অংশ নিচ্ছেন না" হিসেবে আসবে। গ্রহণ করতে তালিকায় অবস্থা বদলান। তার আগে কার্ড বা আমন্ত্রণ হবে না।')} checked={d.check} onChange={check => edit({ check })} />
      <Tick label={t('Show the fee and how to pay', 'ফি ও টাকা দেওয়ার নিয়ম দেখান')} hint={t('Both come from Event details.', 'দুটিই অনুষ্ঠানের তথ্য থেকে আসে।')} checked={d.pay} onChange={pay => edit({ pay })} />
      <Tick label={t('Offer to register another person afterwards', 'শেষে আরেকজনের নিবন্ধনের সুযোগ দিন')} checked={d.again} onChange={again => edit({ again })} />
    </>
  );
}

function ShareIt({ f, open, busy }: { f: RegForm; open: (on: boolean) => unknown; busy: boolean }) {
  const { t, say, lang, note } = useApp(), { event, settings, short } = useEvent(), e = event.data, origin = useOrigin(), site = settings.publicUrl || origin, here = f.on && f.code ? wish(site, e, 'r', f.code, lang) : null, state = useShared(here ? [here] : []), link = here ? short.of(here.long) : '';
  const words = () => {
    const dp = dateParts(e.date), tt = e.time ? timeText(e.time) : null;
    const lines: string[] = [];
    const org = say(e.org);
    if (org) lines.push(`*${org}*`, '');
    lines.push(`*${say(e.title)}*`);
    const dateTime = [sayIn(dp?.full, lang), tt ? sayIn(tt, lang) : ''].filter(Boolean).join(lang === 'bn' ? ', ' : ' at ');
    if (dateTime) lines.push(`${t('Date:', 'তারিখ:')} ${dateTime}`);
    const venue = say(e.venue);
    if (venue) lines.push(`${t('Venue:', 'স্থান:')} ${venue}`);
    lines.push('', `${t('Register now:', 'এখনই নিবন্ধন করুন:')}`, link);
    return lines.join('\n').replace(/\u00a0/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
  };
  const copy = async (text: string, done: string) => { await navigator.clipboard.writeText(text); note(done); };
  return (
    <div className="flex flex-col gap-3 rounded-xl bg-blue-wash p-3.5">
      <fieldset disabled={busy}><Tick label={t('Registration is open', 'নিবন্ধন খোলা')} hint={t('Saves the form and makes its link work. It closes by itself when the event is over.', 'ফর্ম সংরক্ষণ করে লিংক চালু করে। অনুষ্ঠান শেষ হলে নিজে থেকেই বন্ধ হয়।')} checked={f.on} onChange={open} /></fieldset>
      {link && (
        <>
          <div className="flex items-center gap-2"><input className="input input-sm" readOnly value={link} aria-label={t('Link', 'লিংক')} onFocus={x => x.target.select()} /><IconButton icon="copy" tone="soft" label={t('Copy link', 'লিংক কপি')} onClick={() => copy(link, t('Link copied', 'লিংক কপি হয়েছে'))} /></div>
          <SharedNote of={state} />
          {/* Message preview */}
          <div className="rounded-lg border border-line bg-white px-3 py-2">
            <p className="mb-1 text-[0.72rem] font-semibold uppercase tracking-wider text-soft">{t('Message preview', 'বার্তার পূর্বরূপ')}</p>
            <pre className="whitespace-pre-wrap text-[0.84rem] leading-relaxed">{words()}</pre>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={state.waiting} className="btn btn-sm btn-main" onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(words())}`, '_blank', 'noopener')}><Icon name="whatsapp" />{t('Send on WhatsApp', 'হোয়াটসঅ্যাপে পাঠান')}</button>
            <button type="button" className="btn btn-sm" onClick={() => copy(words(), t('Message copied', 'বার্তা কপি হয়েছে'))}><Icon name="copy" />{t('Copy the message', 'বার্তা কপি করুন')}</button>
            <a className="btn btn-sm" href={pathOf(e, 'r', f.code, origin)} target="_blank" rel="noreferrer"><Icon name="view" />{t('See the form', 'ফর্মটি দেখুন')}</a>
          </div>
          {/\/\/(localhost|127\.|192\.168\.|10\.)/.test(link) && <p className="hint">{t('The link works for others once the site is online.', 'সাইট অনলাইনে গেলে লিংকটি অন্যদের জন্য কাজ করবে।')}</p>}
        </>
      )}
    </div>
  );
}

/** The real page, a moment after the last change. It is only looked at: nothing in it can be pressed. */
export function Preview({ d }: { d: FormDesign }) {
  const { t, lang } = useApp(), { event } = useEvent(), [html, setHtml] = useState(''), [state, setState] = useState<'open' | 'done'>('open'), [height, setHeight] = useState(700), [on, setOn] = useState<'computer' | 'phone'>('computer'), [room, setRoom] = useState(0), frame = useRef<HTMLDivElement>(null), latest = useRef(0), first = useRef(true);
  useEffect(() => {
    const n = ++latest.current, id = setTimeout(async () => { first.current = false; try { const r = await previewForm(event.id, d, lang, state); if (r.ok && n === latest.current) setHtml(r.data); } catch { /* Without internet the last view stays. */ } }, first.current ? 0 : 450);
    return () => clearTimeout(id);
  }, [d, lang, state, event.id]);
  // As wide as a real screen and then made smaller, so the columns stand as visitors see them.
  useEffect(() => { const at = frame.current; if (!at) return; const o = new ResizeObserver(() => setRoom(at.clientWidth)); o.observe(at); return () => o.disconnect(); }, []);
  const wide = on === 'phone' ? 390 : 1100, scale = room ? Math.min(1, room / wide) : 1;
  /** As high as the page in it, also after its letters have arrived, so only the window scrolls. */
  const fit = (at: Document | null) => { if (!at?.body) return; at.documentElement.style.overflow = 'hidden'; at.body.style.minHeight = '0'; const now = () => at.body && setHeight(Math.max(320, Math.ceil(at.body.getBoundingClientRect().height))); now(); at.fonts.ready.then(now); if (at.defaultView) at.defaultView.onresize = now; };
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2.5"><Choice small hideLabel label={t('Preview', 'প্রিভিউ')} value={state} onChange={setState} options={[{ value: 'open', label: t('The form', 'ফর্ম') }, { value: 'done', label: t('After sending', 'পাঠানোর পর') }]} />
        <Choice small hideLabel label={t('Screen', 'স্ক্রিন')} value={on} onChange={setOn} options={[{ value: 'computer', label: t('Computer', 'কম্পিউটার') }, { value: 'phone', label: t('Phone', 'ফোন') }]} /></div>
      <div ref={frame} className="overflow-hidden" style={{ height: html ? height * scale : undefined }}>
      {html ? <iframe title={t('Preview of the form', 'ফর্মের প্রিভিউ')} srcDoc={html} sandbox="allow-same-origin" tabIndex={-1} className="pointer-events-none max-w-none origin-top-left rounded-xl border border-line bg-white" style={{ height, width: wide, transform: `scale(${scale})` }} onLoad={x => fit(x.currentTarget.contentDocument)} /> : <p className="hint" role="status">{t('Loading…', 'লোড হচ্ছে…')}</p>}
      </div>
    </div>
  );
}
