import { go, usePathname, useSearchParams } from '@/client/router';
import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { copyPeople, listEventNames, patchPeople, removedPeople, removePeople, renumberPeople } from '@/client/api';
import { imageUrl } from '@/cards/CardSvg';
import { problemsOf } from '@/excel/match';
import { writeXlsx } from '@/excel/write';
import { joins, saysText, TAKES } from '@/lib/joining';
import { download, fileName } from '@/lib/photos';
import { digits, money, toLatinDigits } from '@/lib/text';
import type { Field, Person } from '@/lib/types';
import { useApp } from './app';
import { CardsOut } from './CardsOut';
import { CardsReady } from './CardsReady';
import { CardView } from './CardView';
import { Congrats } from './Congrats';
import { isEdited, PersonFace, useEvent, WhenSeen } from './event';
import { PersonForm } from './PersonForm';
import { PhotoMatch, type Chosen } from './PhotoMatch';
import { statusOf, StatusTag } from './status';
import { Dialog, Empty, Icon, IconButton, Menu, MenuItem, Select } from './ui';
import { UploadExcel } from './Upload';

type Sort = { key: string; up: boolean };
/** Every heading stays on one line. On a smaller screen the table keeps what is needed to find somebody; the rest is one click away behind Edit. */
const NARROW: Record<string, string> = { department: 'max-[899px]:hidden', blood: 'max-[1239px]:hidden', persons: 'max-[1339px]:hidden', paid: 'max-[1119px]:hidden', year: 'max-[1039px]:hidden', mobile: 'max-[719px]:hidden' };
const narrow = (key: string) => NARROW[key] ?? 'max-lg:hidden', cellGap = 'px-2.5 max-[1439px]:px-2';
/** A column title that sorts the list when it is pressed. */
function Head({ k, sort, onSort, children, className = '' }: { k: string; sort: Sort; onSort: (s: Sort) => void; children: React.ReactNode; className?: string }) {
  const on = sort.key === k;
  return (
    <th scope="col" aria-sort={on ? (sort.up ? 'ascending' : 'descending') : undefined} className={`border-b border-line bg-white ${cellGap} py-2.5 text-left text-[0.9rem] leading-tight font-semibold whitespace-nowrap text-soft ${className}`}>
      <button className="inline-flex items-center gap-1 rounded text-left hover:text-ink" onClick={() => onSort({ key: k, up: on ? !sort.up : true })}>
        {children}{on && <svg width="8" height="5" viewBox="0 0 8 5" aria-hidden className={`shrink-0 ${sort.up ? 'rotate-180' : ''}`}><path d="M0 0h8L4 5z" fill="currentColor" /></svg>}
      </button>
    </th>
  );
}

type Window = { is: 'form'; person: Person | null } | { is: 'congrats'; person: Person } | { is: 'upload' } | { is: 'photos'; first?: Chosen } | { is: 'copy'; list: { id: string; title: string }[] } | { is: 'gone'; list: Person[] } | { is: 'ready'; people: Person[]; make: Person[] } | { is: 'out'; people: Person[]; all: boolean; start: 'print' | 'save' } | null;

export function People() {
  const { t, say, lang, note, save, ask } = useApp(), { event, people, joining, putPeople, dropPeople, settings, designFor } = useEvent(), e = event.data, params = useSearchParams(), asked = params.get('card'), wants = params.get('cards'), path = usePathname();
  const [find, setFind] = useState(''), [show, setShow] = useState('all'), [pass, setPass] = useState(''), [source, setSource] = useState(''), [sort, setSort] = useState<Sort>({ key: 'sl', up: false }), sorting = { sort, onSort: setSort }, [as, setAs] = useState<'list' | 'cards'>('list');
  const [picked, setPicked] = useState<Set<string>>(new Set()), [view, setView] = useState<string | null>(asked), [win, setWin] = useState<Window>(null), close = () => setWin(null);
  const [page, setPage] = useState(1), [perPage, setPerPage] = useState(25);

  // The page with the designs leads straight to the cards: ?cards=make or ?cards=show.
  useEffect(() => { if (!wants) return; go(path, true); if (joining.length) setWin({ is: 'ready', people: joining, make: wants === 'make' ? joining.filter(p => statusOf(p) === 'none') : [] }); }, [wants]);

  const problems = useMemo(() => problemsOf(people), [people]);
  // The name column carries the ID and the other spelling of the name, so the table stays easy to read.
  const columns = e.fields.filter(f => f.list && !['name', 'name_bn', 'member_id'].includes(f.key)), idShown = e.fields.some(f => f.key === 'member_id' && f.list), otherShown = e.fields.some(f => f.key === 'name_bn' && f.list);
  const wanted = useDeferredValue(find.normalize('NFC').toLowerCase().trim());
  const list = useMemo(() => {
    const q = toLatinDigits(wanted);
    const out = people.filter(p => {
      if (pass && p.data.pass !== pass) return false;
      if (source === 'form' && p.data.viaForm !== 'yes') return false;
      if (source === 'member' && p.data.viaForm === 'yes') return false;
      if (show === 'nophoto' && p.photo) return false;
      if (show === 'check' && !problems.has(p.id)) return false;
      if (show === 'in' && !joins(p)) return false;
      if (show === 'out' && joins(p)) return false;
      if (show === 'nocard' && (!joins(p) || statusOf(p) !== 'none')) return false;
      if (show === 'toprint' && (!joins(p) || statusOf(p) === 'printed')) return false;
      if (show === 'edited' && !isEdited(p)) return false;
      if (show === 'arrived' && !p.arrivedAt) return false;
      return !q || saysText(p.data, q) || String(p.sl) === q;
    });
    const value = (p: Person) => (sort.key === 'sl' ? p.sl : sort.key === 'name' ? (p.data.name || p.data.name_bn || '').toLowerCase() : sort.key === 'card' ? (joins(p) ? statusOf(p) : 'away') : sort.key === 'takesPart' ? (joins(p) ? 'a' : 'b') : (p.data[sort.key] ?? '').toLowerCase());
    const by = (a: Person, b: Person) => { const [x, y] = [value(a), value(b)]; return typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), undefined, { numeric: true }); };
    return out.sort((a, b) => (sort.up ? by(a, b) : by(b, a)) || a.sl - b.sl);
  }, [people, wanted, pass, source, show, problems, sort]);

  // Reset to page 1 when any filter changes.
  useEffect(() => { setPage(1); }, [wanted, pass, source, show]);

  const totalPages = Math.max(1, Math.ceil(list.length / perPage));
  const safePage = Math.min(page, totalPages);
  const pageStart = (safePage - 1) * perPage;
  const paged = as === 'cards' ? list : list.slice(pageStart, pageStart + perPage);

  const marked = people.filter(p => picked.has(p.id)), clear = () => setPicked(new Set());
  const toggle = (id: string) => setPicked(s => { const n = new Set(s); if (!n.delete(id)) n.add(id); return n; });
  const nameOf = (p: Person) => (lang === 'bn' ? p.data.name_bn || p.data.name : p.data.name || p.data.name_bn) || t('No name', 'নাম নেই');
  const wordFor = (v: string) => { const w = [...settings.departments, ...settings.districts, ...settings.words].find(x => x.en === v); return w ? w[lang] : v; };
  const cell = (p: Person, f: Field) => { const v = p.data[f.key] ?? ''; return f.key === 'paid' ? say(money(v)) : ['department', 'district'].includes(f.key) || f.own ? wordFor(v) : digits(v)[lang]; };
  const count = (test: (p: Person) => boolean) => people.filter(test).length;

  const remove = async (gone: Person[]) => {
    const ids = gone.map(p => p.id);
    if (gone.length > 1 && !(await ask(t(`Remove ${gone.length} people?`, `${gone.length} জনকে মুছবেন?`), t('Yes, remove', 'হ্যাঁ, মুছুন'), { red: true, text: t('They can be brought back from More, “Removed people”.', '“আরও” থেকে “মুছে ফেলা নাম”-এ গিয়ে ফিরিয়ে আনা যাবে।') }))) return;
    if (!(await save(removePeople(event.id, ids)))) return;
    dropPeople(ids); clear(); close();
    note(gone.length === 1 ? t(`${nameOf(gone[0])} removed`, `${nameOf(gone[0])}-কে মুছে ফেলা হয়েছে`) : t(`${ids.length} people removed`, `${ids.length} জনকে মুছে ফেলা হয়েছে`), { action: { label: t('Bring back', 'ফিরিয়ে আনুন'), run: async () => { if (await save(removePeople(event.id, ids, true))) putPeople(gone); } } });
  };
  const exportList = () => {
    const rows = [[t('SL', 'ক্রম'), ...e.fields.map(f => say(f.label)), t('Pass type', 'পাসের ধরন'), t('Status', 'অবস্থা'), t('Invitation', 'আমন্ত্রণ')], ...list.map(p => [String(p.sl), ...e.fields.map(f => p.data[f.key] ?? ''), say(e.passTypes.find(x => x.id === p.data.pass)?.label), say(TAKES[joins(p) ? 'yes' : 'no']), p.answer === 'yes' ? t('Will come', 'আসবেন') : p.answer === 'no' ? t('Cannot come', 'আসতে পারবেন না') : p.invitedAt ? t('Invited', 'আমন্ত্রিত') : ''])];
    download(`${fileName(say(e.title))}.xlsx`, writeXlsx(t('People', 'তালিকা'), rows));
  };
  // The card itself stays the same, so nothing has to be printed again.
  const takes = async (who: Person[], v: 'yes' | 'no') => { const done = await save(patchPeople(event.id, who.map(p => p.id), { takesPart: v }, true)); if (!done) return; putPeople(done); if (who.length > 1) note(v === 'yes' ? t(`${done.length} people take part`, `${done.length} জন অংশ নিচ্ছেন`) : t(`${done.length} people do not take part`, `${done.length} জন অংশ নিচ্ছেন না`)); };
  const openForm = (person: Person | null) => setWin({ is: 'form', person });
  const openCopy = async () => { const names = await save(listEventNames(event.id)); if (names) setWin({ is: 'copy', list: names }); };

  const seeNoPhoto = () => { close(); setAs('list'); setFind(''); setPass(''); setSource(''); setShow('nophoto'); };

  const windows = (
    <>
      {win?.is === 'congrats' && <Congrats person={people.find(p => p.id === win.person.id) ?? win.person} onClose={close} />}
      {win?.is === 'form' && <PersonForm key={win.person?.id ?? 'new'} person={win.person} onClose={close} onRemove={p => remove([p])} onOpen={p => setWin({ is: 'form', person: p })} onView={p => { close(); setView(p.id); }} />}
      {win?.is === 'upload' && <UploadExcel onClose={close} onPhotos={first => setWin({ is: 'photos', first })} />}
      {win?.is === 'photos' && <PhotoMatch first={win.first} onClose={close} onNoPhoto={seeNoPhoto} />}
      {win?.is === 'out' && <CardsOut people={win.people} all={win.all} start={win.start} onClose={close} />}
      {win?.is === 'ready' && <CardsReady people={win.people} make={win.make} onClose={close} onView={setView} onOut={(list, start) => setWin({ is: 'out', people: list, all: list.length === joining.length, start })} onNoPhoto={seeNoPhoto} />}
      {view && joining.some(p => p.id === view) && <CardView id={view} list={win?.is === 'ready' ? joining.filter(p => win.people.some(x => x.id === p.id)) : list.some(p => p.id === view) ? list.filter(joins) : joining} onGo={setView} onClose={() => setView(null)} onEdit={p => { setView(null); setWin({ is: 'form', person: p }); }} onPrint={p => { setView(null); setWin({ is: 'out', people: [p], all: false, start: 'print' }); }} onCongrats={p => { setView(null); setWin({ is: 'congrats', person: p }); }} />}
      {win?.is === 'copy' && <CopyFrom list={win.list} onClose={close} onPick={async id => { const r = await save(copyPeople(id, event.id)); if (r) { putPeople(r.people, true); note(t(`${r.added} people added`, `${r.added} জন যোগ হয়েছে`)); } close(); }} />}
      {win?.is === 'gone' && (
        <Dialog title={t('Removed people', 'মুছে ফেলা নাম')} onClose={close}>
          {win.list.length ? <ul className="-my-2.5 divide-y divide-line">{win.list.map(p => (
            <li key={p.id} className="flex items-center justify-between gap-4 py-2.5"><span className="font-semibold">{nameOf(p)} <span className="font-normal text-soft">{p.data.member_id}</span></span>
              <button className="btn btn-sm" onClick={async () => { if (await save(removePeople(event.id, [p.id], true))) { putPeople([p]); setWin({ is: 'gone', list: win.list.filter(x => x.id !== p.id) }); } }}>{t('Bring back', 'ফিরিয়ে আনুন')}</button></li>))}</ul>
            : <p>{t('Nobody has been removed.', 'কাউকে মুছে ফেলা হয়নি।')}</p>}
        </Dialog>
      )}
    </>
  );

  if (!people.length)
    return (
      <main className="mx-auto max-w-[60rem] px-4 py-10 sm:px-6">
        <Empty art="people" title={t('Add the participants of this event', 'এই অনুষ্ঠানের অংশগ্রহণকারী যোগ করুন')}>
          <p className="max-w-prose">{t('Upload the Excel file of your Google Form. Names, IDs and mobile numbers are recognised automatically.', 'গুগল ফর্মের এক্সেল ফাইল আপলোড করুন। নাম, আইডি ও মোবাইল নম্বর স্বয়ংক্রিয়ভাবে শনাক্ত হয়।')}</p>
          <div className="mt-3 flex flex-wrap justify-center gap-2.5">
            <button className="btn btn-main" onClick={() => setWin({ is: 'upload' })}><Icon name="upload" />{t('Upload Excel', 'এক্সেল আপলোড')}</button>
            <button className="btn" onClick={() => setWin({ is: 'form', person: null })}><Icon name="addperson" />{t('Add person', 'একজন যোগ করুন')}</button>
            <button className="btn" onClick={() => go(`/events/${event.id}/registration`)}><Icon name="sheet" />{t('Registration form', 'নিবন্ধন ফর্ম')}</button>
            <button className="btn" onClick={openCopy}><Icon name="copy" />{t('Copy from another event', 'অন্য অনুষ্ঠান থেকে আনুন')}</button>
          </div>
        </Empty>
        {windows}
      </main>
    );

  // What the card buttons work on: the people who are ticked, or else everyone.
  const some = marked.length > 0, group = some ? marked.filter(joins) : joining, waiting = group.filter(p => statusOf(p) === 'none'), n = joining.length, ready = joining.filter(p => statusOf(p) !== 'none').length, arrived = joining.filter(p => p.arrivedAt).length, away = people.length - n, online = count(p => !!p.data.viaForm), members = people.length - online;
  return (
    <main className="mx-auto flex max-w-[92rem] flex-col gap-3 px-4 pt-5 pb-16 sm:px-6">
      <div className="flex flex-wrap items-center gap-2">
        <label className="relative min-w-56 flex-1 max-sm:order-1 sm:max-w-sm"><span className="sr-only">{t('Search people', 'নাম খুঁজুন')}</span><Icon name="search" size={17} className="pointer-events-none absolute inset-y-0 left-3 my-auto text-soft" />
          <input type="search" className="input !pl-9" placeholder={t('Name, ID or mobile', 'নাম, আইডি বা মোবাইল')} value={find} onChange={x => setFind(x.target.value)} /></label>
        <Select label={t('Show', 'দেখান')} hideLabel className="w-48 max-sm:order-3 max-sm:w-[calc(50%-2.05rem)]" value={show} onChange={setShow} options={[
          { value: 'all', label: t('Everyone', 'সবাই') }, { value: 'in', label: t(`Participating (${n})`, `অংশ নিচ্ছেন (${n})`) }, { value: 'out', label: t(`Not participating (${away})`, `অংশ নিচ্ছেন না (${away})`) }, { value: 'check', label: t(`Please check (${problems.size})`, `যাচাই দরকার (${problems.size})`) }, { value: 'nophoto', label: t(`No photo (${count(p => !p.photo)})`, `ছবি নেই (${count(p => !p.photo)})`) },
          { value: 'nocard', label: t(`Card not made (${n - ready})`, `কার্ড তৈরি হয়নি (${n - ready})`) }, { value: 'toprint', label: t(`Not printed (${joining.filter(p => statusOf(p) !== 'printed').length})`, `প্রিন্ট হয়নি (${joining.filter(p => statusOf(p) !== 'printed').length})`) },
          { value: 'edited', label: t(`Card changed by hand (${count(isEdited)})`, `হাতে বদলানো কার্ড (${count(isEdited)})`) }, { value: 'arrived', label: t(`Arrived (${count(p => !!p.arrivedAt)})`, `উপস্থিত (${count(p => !!p.arrivedAt)})`) }]} />
        <Select label={t('Source', 'উৎস')} hideLabel className="w-48 max-sm:order-3 max-sm:w-[calc(50%-2.05rem)]" value={source} onChange={setSource} options={[
          { value: '', label: t('All sources', 'সব উৎস') },
          { value: 'member', label: t(`Organisation members (${members})`, `সংগঠনের সদস্য (${members})`) },
          { value: 'form', label: t(`Form registrants (${online})`, `ফর্মে নিবন্ধিত (${online})`) }]} />
        <Select label={t('Pass type', 'পাসের ধরন')} hideLabel className="w-44 min-[84rem]:w-40 max-sm:order-3 max-sm:w-[calc(50%-2.05rem)]" value={pass} onChange={setPass} options={[{ value: '', label: t('All passes', 'সব পাস') }, ...e.passTypes.map(x => ({ value: x.id, label: `${say(x.label)} (${count(p => p.data.pass === x.id)})` }))]} />
        <div role="group" aria-label={t('Show as', 'যেভাবে দেখাবে')} className="choice !flex-nowrap max-sm:order-2">
          {([['list', t('List', 'তালিকা')], ['cards', t('Cards', 'কার্ড')]] as const).map(([v, text]) => <button key={v} aria-pressed={as === v} onClick={() => setAs(v)} aria-label={text} className="flex items-center gap-1.5"><Icon name={v === 'list' ? 'list' : 'grid'} size={16} /><span className="max-sm:hidden">{text}</span></button>)}
        </div>
        <div className="flex gap-2 max-sm:contents sm:ml-auto">
          <button className="btn max-sm:order-5 max-sm:w-[calc(50%-0.35rem)] max-sm:px-2" onClick={() => setWin({ is: 'form', person: null })} aria-label={t('Add person', 'একজন যোগ করুন')}><Icon name="addperson" /><span>{lang === 'bn' && <span className="max-[399px]:hidden">একজন </span>}{t('Add person', 'যোগ করুন')}</span></button>
          <button className="btn max-sm:order-5 max-sm:w-[calc(50%-0.35rem)] max-sm:px-2" onClick={() => setWin({ is: 'upload' })}><Icon name="upload" />{t('Upload Excel', 'এক্সেল আপলোড')}</button>
          <Menu name={t('More', 'আরও')} label={<span className="max-sm:sr-only">{t('More', 'আরও')}</span>} className="btn max-sm:w-11 max-sm:gap-0 max-sm:px-0" place="max-sm:order-4">
            <MenuItem icon="photo" onClick={() => setWin({ is: 'photos' })}>{t('Add many photos', 'একসঙ্গে অনেক ছবি যোগ')}</MenuItem>
            <MenuItem icon="copy" onClick={openCopy}>{t('Copy people from another event', 'অন্য অনুষ্ঠান থেকে তালিকা আনুন')}</MenuItem>
            <MenuItem icon="download" onClick={exportList}>{t('Download this list as Excel', 'এই তালিকা এক্সেলে নামান')}</MenuItem>
            <MenuItem icon="shuffle" onClick={async () => { const r = await save(renumberPeople(event.id, list.map(p => p.id))); if (r) putPeople(r); }}>{t('Number from 1 in this order', 'এই ক্রমে ১ থেকে নম্বর দিন')}</MenuItem>
            {ready > 0 && <MenuItem icon="card" onClick={() => setWin({ is: 'ready', people: joining, make: joining })}>{t('Generate all cards again', 'সব কার্ড আবার তৈরি করুন')}</MenuItem>}
            <MenuItem icon="trash" onClick={async () => { const gone = await save(removedPeople(event.id)); if (gone) setWin({ is: 'gone', list: gone }); }}>{t('Removed people', 'মুছে ফেলা নাম')}</MenuItem>
          </Menu>
        </div>
      </div>

      <section aria-label={t('Cards', 'কার্ড')} className={`sticky top-2 z-20 flex min-h-13 max-sm:static flex-wrap items-center gap-x-5 gap-y-2.5 rounded-[0.8rem] border px-4 py-2 ${some ? 'border-blue bg-blue-wash shadow-lg' : 'border-line bg-white shadow-[0_1px_4px_rgb(7_44_84/0.08)]'}`}>
            {some ? (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1"><strong>{t(`${marked.length} selected`, `${marked.length} জন বাছাই করা`)}</strong><button className="link" onClick={clear}>{t('Clear', 'বাদ দিন')}</button>
                <Menu label={t('Change or remove', 'বদলান বা মুছুন')} className="btn">
                  <p className="hint px-3 pt-1.5 pb-1 font-semibold">{t('Change pass type to', 'পাসের ধরন বদলান')}</p>
                  {e.passTypes.map(x => <MenuItem key={x.id} onClick={async () => { const done = await save(patchPeople(event.id, marked.map(p => p.id), { pass: x.id })); if (done) { putPeople(done); note(t(`${done.length} people changed to ${x.label.en}`, `${done.length} জন এখন ${say(x.label)}`)); } }}><span className="mx-1 size-2.5 rounded-full" style={{ background: x.color }} />{say(x.label)}</MenuItem>)}
                  <hr className="my-1 border-line" /><p className="hint px-3 pt-1.5 pb-1 font-semibold">{t('Change status to', 'অবস্থা বদলান')}</p>
                  {(['yes', 'no'] as const).map(v => <MenuItem key={v} icon={v === 'yes' ? 'check' : 'close'} onClick={() => takes(marked, v)}>{say(TAKES[v])}</MenuItem>)}
                  <hr className="my-1 border-line" /><MenuItem icon="trash" red onClick={() => remove(marked)}>{t(`Remove ${marked.length} people`, `${marked.length} জনকে মুছুন`)}</MenuItem>
                </Menu>
              </div>
            ) : (
              <div className="flex min-w-60 flex-1 flex-wrap items-center gap-x-5 gap-y-1.5">
                <p><strong>{!n ? t('Nobody takes part yet', 'এখনো কেউ অংশ নিচ্ছেন না') : ready === n ? t(`All ${ready} cards are ready`, `সব ${ready}টি কার্ড তৈরি`) : t(`${ready} of ${n} cards ready`, `${n}টির মধ্যে ${ready}টি কার্ড তৈরি`)}</strong>{away > 0 && <span className="hint ml-2.5">{t(`${away} not participating`, `${away} জন অংশ নিচ্ছেন না`)}</span>}</p>
                <div className="h-2 w-40 overflow-hidden rounded-full bg-line max-sm:hidden" aria-hidden><div className={`h-full rounded-full transition-[width] ${ready === n ? 'bg-green' : 'bg-blue'}`} style={{ width: `${(ready / Math.max(1, n)) * 100}%` }} /></div>
                {arrived ? <p className="flex items-center gap-1.5 font-semibold text-[#0a5c55]"><Icon name="check" size={16} />{t(`${arrived} of ${n} have arrived`, `${n} জনের মধ্যে ${arrived} জন এসেছেন`)}</p> : <p className="hint max-xl:hidden">{t('Select people in the list to work with their cards only.', 'শুধু নির্দিষ্ট কার্ড নিয়ে কাজ করতে তালিকা থেকে নাম বেছে নিন।')}</p>}
              </div>
            )}
            <div className="ml-auto flex gap-2 max-sm:grid max-sm:w-full max-sm:grid-cols-2">
              {waiting.length > 0 && <button className="btn btn-main max-sm:col-span-2" onClick={() => setWin({ is: 'ready', people: group, make: waiting })}><Icon name="card" />{some || ready ? t(`Generate ${waiting.length} cards`, `${waiting.length}টি কার্ড তৈরি করুন`) : t(`Generate all ${waiting.length} cards`, `সব ${waiting.length}টি কার্ড তৈরি করুন`)}</button>}
              {waiting.length < group.length && <button className="btn max-sm:col-span-2" onClick={() => setWin({ is: 'ready', people: group.filter(p => statusOf(p) !== 'none'), make: [] })}><Icon name="view" />{group.length - waiting.length === 1 ? t('See the card', 'কার্ডটি দেখুন') : t(`See the ${group.length - waiting.length} cards`, `${group.length - waiting.length}টি কার্ড দেখুন`)}</button>}
              <button className="btn" disabled={!group.length} onClick={() => setWin({ is: 'out', people: group, all: !some, start: 'save' })}><Icon name="download" />{t('Download', 'ডাউনলোড')}</button>
              <button className={`btn ${waiting.length ? '' : 'btn-main'}`} disabled={!group.length} onClick={() => setWin({ is: 'out', people: group, all: !some, start: 'print' })}><Icon name="print" />{t('Print', 'প্রিন্ট')}</button>
            </div>
      </section>

      {list.length < people.length && <p className="hint">{t(`${list.length} of ${people.length} people shown`, `${people.length} জনের মধ্যে ${list.length} জন দেখানো হচ্ছে`)} <button className="link ml-1.5" onClick={() => { setFind(''); setShow('all'); setPass(''); setSource(''); }}>{t('Show everyone', 'সবাইকে দেখান')}</button></p>}

      {!(as === 'cards' ? list.some(joins) : list.length) ? <Empty title={t('No matches found', 'কোনো মিল পাওয়া যায়নি')}><p>{t('Change the search or the filter.', 'খোঁজা বা ফিল্টার বদলে দেখুন।')}</p></Empty> : as === 'cards' ? (
        <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-[repeat(auto-fill,minmax(12.5rem,1fr))] sm:gap-4">
          {list.filter(joins).map(p => {
            const d = designFor(p), on = picked.has(p.id), name = nameOf(p);
            return (
              <li key={p.id} className={`flex flex-col gap-3 rounded-[0.9rem] border p-3.5 pb-2.5 max-sm:p-2.5 ${on ? 'border-blue bg-blue-wash ring-1 ring-blue' : 'border-line bg-white'}`}>
                <label className="flex min-w-0 items-center gap-2.5"><input type="checkbox" className="shrink-0" checked={on} onChange={() => toggle(p.id)} /><span className="truncate font-semibold">{name}</span></label>
                <button className="grid aspect-[4/5] place-items-center rounded-lg" onClick={() => setView(p.id)} aria-label={t(`View the card of ${name}`, `${name}-এর কার্ড দেখুন`)}>
                  <WhenSeen className="grid size-full place-items-center"><PersonFace person={p} side="front" thumb className={`shadow-[0_1px_6px_rgb(7_44_84/0.25)] ${d.w > d.h ? 'w-full' : 'h-full'}`} style={d.w > d.h ? undefined : { maxHeight: '15rem' }} /></WhenSeen>
                </button>
                <div className="flex items-center justify-between gap-1"><StatusTag p={p} /><Acts p={p} name={name} onView={setView} onEdit={openForm} /></div>
              </li>
            );
          })}
        </ul>
      ) : show === 'all' && !wanted && !pass && !source ? (
        /* Split view: Participating and Not participating shown separately */
        <SplitPeopleView list={paged} columns={columns} idShown={idShown} otherShown={otherShown} sorting={sorting} picked={picked} setPicked={setPicked} toggle={toggle} problems={problems} nameOf={nameOf} cell={cell} takes={takes} openForm={openForm} setView={setView} rowOffset={pageStart} />
      ) : (
        <PeopleTable list={paged} columns={columns} idShown={idShown} otherShown={otherShown} sorting={sorting} picked={picked} setPicked={setPicked} toggle={toggle} problems={problems} nameOf={nameOf} cell={cell} takes={takes} openForm={openForm} setView={setView} rowOffset={pageStart} />
      )}

      {/* Pagination controls */}
      {as !== 'cards' && list.length > 0 && (
        <Pagination page={safePage} totalPages={totalPages} perPage={perPage} total={list.length} pageStart={pageStart} pageEnd={Math.min(pageStart + perPage, list.length)} onPage={setPage} onPerPage={v => { setPerPage(v); setPage(1); }} />
      )}
      {windows}
    </main>
  );
}

/** Does this person take part? Changed where it stands. */
function Takes({ p, name, onChange }: { p: Person; name: string; onChange: (v: 'yes' | 'no') => void }) {
  const { t, say } = useApp(), here = joins(p);
  return <select className={`min-h-8 cursor-pointer rounded-lg border px-1.5 text-[0.88rem] font-semibold ${here ? 'border-transparent bg-green-wash text-green' : 'border-edge bg-white text-soft'}`} aria-label={t(`Status of ${name}`, `${name}-এর অবস্থা`)} value={here ? 'yes' : 'no'} onChange={x => onChange(x.target.value as 'yes')}>{(['yes', 'no'] as const).map(v => <option key={v} value={v}>{say(TAKES[v])}</option>)}</select>;
}

/** The two things done with one person, as small as they can be and still easy to hit. */
function Acts({ p, name, onView, onEdit }: { p: Person; name: string; onView: (id: string) => void; onEdit: (p: Person) => void }) {
  const { t } = useApp();
  return (
    <div className="flex gap-1">
      {joins(p) && <IconButton icon="view" data-tip={t('View card', 'কার্ড দেখুন')} label={t(`View the card of ${name}`, `${name}-এর কার্ড দেখুন`)} onClick={() => onView(p.id)} />}
      <IconButton icon="edit" data-tip={t('Edit', 'সম্পাদনা')} label={t(`Edit ${name}`, `${name}-এর তথ্য সম্পাদনা`)} onClick={() => onEdit(p)} />
    </div>
  );
}

// ---- Shared types for table props ----
type TableProps = {
  list: Person[]; columns: Field[]; idShown: boolean; otherShown: boolean; sorting: { sort: Sort; onSort: (s: Sort) => void };
  picked: Set<string>; setPicked: (s: Set<string>) => void; toggle: (id: string) => void; problems: ReturnType<typeof problemsOf>;
  nameOf: (p: Person) => string; cell: (p: Person, f: Field) => string; takes: (who: Person[], v: 'yes' | 'no') => Promise<void>;
  openForm: (person: Person | null) => void; setView: (id: string) => void;
  /** Offset for the first row's visual row number (0-based). */
  rowOffset: number;
};

function PeopleTableBody({ rows, ...props }: TableProps & { rows: Person[] }) {
  const { t, say, lang } = useApp(), { event } = useEvent(), e = event.data;
  return (
    <>
      {rows.map((p, i) => {
        const on = props.picked.has(p.id), type = e.passTypes.find(x => x.id === p.data.pass), issue = props.problems.get(p.id), name = props.nameOf(p), other = lang === 'bn' ? p.data.name : p.data.name_bn;
        const here = joins(p), open = () => (here ? props.setView(p.id) : props.openForm(p)), tone = on ? 'bg-blue-wash' : 'bg-white group-hover:bg-pale', td = `border-b border-line/70 py-1.5 align-middle max-sm:border-0 ${tone}`, mid = `${td} ${cellGap}`;
        const viaForm = p.data.viaForm === 'yes';
        const rowNum = props.rowOffset + i + 1;
        return (
          <tr key={p.id} className="group cursor-pointer max-sm:grid max-sm:grid-cols-[2.75rem_1fr_auto] max-sm:border-b max-sm:border-line max-sm:last:border-0"
            onClick={x => { if (!(x.target as Element).closest('button, input, a, label, [data-own]') && !getSelection()?.toString()) open(); }}>
            <td data-own className={`${td} pr-1 pl-5 max-lg:pl-4`}><input type="checkbox" aria-label={t(`Select ${name}`, `${name} বাছাই`)} checked={on} onChange={() => props.toggle(p.id)} /></td>
            <td className={`${mid} tabular-nums max-lg:hidden`}>{digits(String(rowNum).padStart(2, '0'))[lang]}</td>
            <th scope="row" className={`${mid} text-left font-normal`}>
              <div className="flex items-center gap-3 sm:min-w-40 xl:min-w-44 min-[1440px]:min-w-48">
                <span className="grid size-9 shrink-0 place-items-center overflow-hidden rounded-full bg-blue-tint font-semibold text-blue-deep">
                  {p.photo ? <img src={imageUrl(p.photo.id, true)} alt="" loading="lazy" className="size-full object-cover object-[50%_25%]" /> : [...name.replace(/^(md|mst|mrs?|মোঃ|মো:|মোছাঃ)\.?\s+/i, '')][0]?.toUpperCase()}
                </span>
                <span className="flex flex-col leading-snug">
                  <span className="flex items-center gap-1.5">
                    <button className="rounded text-left font-semibold hover:text-blue-deep" onClick={open}>{name}</button>
                    {viaForm && <span className="inline-flex items-center rounded-full bg-blue-tint px-1.5 py-px text-[0.7rem] font-semibold text-blue-deep" title={t('Registered via form', 'ফর্ম দিয়ে নিবন্ধিত')}>{t('Form', 'ফর্ম')}</span>}
                  </span>
                  {props.otherShown && other && other !== name && <span className="text-[0.92rem] text-soft">{other}</span>}
                  {props.idShown && <span className="text-[0.92rem] text-soft tabular-nums">{p.data.member_id ? digits(p.data.member_id)[lang] : t('No ID', 'আইডি নেই')}</span>}
                  {issue && <span className="mt-0.5 text-[0.92rem] font-medium text-amber">{issue.map(say).join('. ')}</span>}
                </span>
              </div>
            </th>
            {props.columns.map(f => { const words = props.cell(p, f); return <td key={f.key} className={`${mid} ${narrow(f.key)} max-sm:hidden ${['mobile', 'year', 'paid', 'persons'].includes(f.key) ? 'tabular-nums' : ''} ${words.length <= 18 ? 'whitespace-nowrap' : ''}`}>{words}</td>; })}
            <td className={`${mid} whitespace-nowrap max-lg:hidden`}><span className="flex items-center gap-2"><span className="size-2.5 shrink-0 rounded-full" style={{ background: type?.color ?? '#999' }} />{say(type?.label)}</span></td>
            <td data-own className={`${mid} cursor-default max-sm:hidden`}><Takes p={p} name={name} onChange={v => props.takes([p], v)} /></td>
            <td className={`${mid} max-sm:hidden`}><StatusTag p={p} /></td>
            <td data-own className={`${td} sticky right-0 cursor-default pr-4 pl-2 group-hover:z-10 max-sm:static max-sm:pr-3 max-sm:pl-0`}>
              <div className="flex justify-center max-sm:flex-col max-sm:items-end max-sm:gap-1.5"><span className="flex flex-col items-end gap-1.5 sm:hidden">{here && <StatusTag p={p} />}<Takes p={p} name={name} onChange={v => props.takes([p], v)} /></span><Acts p={p} name={name} onView={props.setView} onEdit={props.openForm} /></div>
            </td>
          </tr>
        );
      })}
    </>
  );
}

function PeopleTableHead({ props }: { props: TableProps }) {
  const { t, say } = useApp(), { event } = useEvent(), e = event.data;
  return (
    <thead className="max-sm:hidden">
      <tr>
        <th scope="col" className="w-11 border-b border-line bg-white py-2.5 pr-1 pl-5 text-left max-lg:pl-4"><input type="checkbox" aria-label={t('Select everyone shown', 'দেখানো সবাইকে বাছাই')} checked={props.list.every(p => props.picked.has(p.id))} onChange={x => props.setPicked(x.target.checked ? new Set(props.list.map(p => p.id)) : new Set())} /></th>
        <Head k="sl" className="max-lg:hidden" {...props.sorting}>{t('#', '#')}</Head><Head k="name" {...props.sorting}>{say(e.fields.find(f => f.key === 'name')?.label)}</Head>
        {props.columns.map(f => <Head key={f.key} k={f.key} className={narrow(f.key)} {...props.sorting}>{say(f.label)}</Head>)}
        <Head k="pass" className="max-lg:hidden" {...props.sorting}>{t('Pass', 'পাস')}</Head><Head k="takesPart" className="max-sm:hidden" {...props.sorting}>{t('Status', 'অবস্থা')}</Head><Head k="card" {...props.sorting}>{t('Card', 'কার্ড')}</Head>
        <th scope="col" className="sticky right-0 w-24 border-b border-line bg-white py-2.5 pr-4 pl-2 text-center text-[0.9rem] leading-tight font-semibold whitespace-nowrap text-soft">{t('Actions', 'কাজ')}</th>
      </tr>
    </thead>
  );
}

function PeopleTable(props: TableProps) {
  return (
    <div className="panel overflow-x-auto">
      <table className="w-full border-separate border-spacing-0 max-sm:block">
        <PeopleTableHead props={props} />
        <tbody className="max-sm:block">
          <PeopleTableBody {...props} rows={props.list} />
        </tbody>
      </table>
    </div>
  );
}

/** Shows participants and non-participants in two separate sections. */
function SplitPeopleView(props: TableProps) {
  const { t } = useApp();
  const inList = props.list.filter(joins), outList = props.list.filter(p => !joins(p));
  return (
    <div className="flex flex-col gap-5">
      {/* Participating section */}
      <section>
        <h3 className="mb-2 flex items-center gap-2 text-[0.95rem] font-semibold">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-green-wash px-2.5 py-0.5 text-green"><Icon name="check" size={14} />{t('Participating', 'অংশ নিচ্ছেন')}</span>
          <span className="text-soft tabular-nums">({inList.length})</span>
        </h3>
        {inList.length ? (
          <div className="panel overflow-x-auto">
            <table className="w-full border-separate border-spacing-0 max-sm:block">
              <PeopleTableHead props={{ ...props, list: inList }} />
              <tbody className="max-sm:block">
                <PeopleTableBody {...props} rows={inList} rowOffset={props.rowOffset} />
              </tbody>
            </table>
          </div>
        ) : (
          <p className="rounded-xl border border-line bg-white px-4 py-6 text-center text-soft">{t('Nobody takes part yet.', 'এখনো কেউ অংশ নিচ্ছেন না।')}</p>
        )}
      </section>

      {/* Not participating section */}
      {outList.length > 0 && (
        <section>
          <h3 className="mb-2 flex items-center gap-2 text-[0.95rem] font-semibold">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-ground px-2.5 py-0.5 text-soft"><Icon name="close" size={14} />{t('Not participating', 'অংশ নিচ্ছেন না')}</span>
            <span className="text-soft tabular-nums">({outList.length})</span>
          </h3>
          <div className="panel overflow-x-auto">
            <table className="w-full border-separate border-spacing-0 max-sm:block">
              <PeopleTableHead props={{ ...props, list: outList }} />
              <tbody className="max-sm:block">
                <PeopleTableBody {...props} rows={outList} rowOffset={props.rowOffset + inList.length} />
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}

/** Page controls: rows per page, page numbers, and showing X–Y of Z. */
function Pagination({ page, totalPages, perPage, total, pageStart, pageEnd, onPage, onPerPage }: { page: number; totalPages: number; perPage: number; total: number; pageStart: number; pageEnd: number; onPage: (p: number) => void; onPerPage: (n: number) => void }) {
  const { t, lang } = useApp();
  // Build a compact list of page numbers: first, last, and a window around the current page.
  const pages: (number | '...')[] = [];
  for (let i = 1; i <= totalPages; i++) {
    if (i === 1 || i === totalPages || (i >= page - 1 && i <= page + 1)) { pages.push(i); }
    else if (pages[pages.length - 1] !== '...') { pages.push('...'); }
  }
  const d = (n: number) => digits(n)[lang];
  return (
    <nav aria-label={t('Pagination', 'পৃষ্ঠা')} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-white px-4 py-2.5 text-[0.9rem]">
      <div className="flex items-center gap-2 text-soft">
        <label className="flex items-center gap-1.5">
          {t('Rows', 'সারি')}
          <select className="rounded-lg border border-edge bg-white py-1 pr-6 pl-2 text-[0.88rem] font-medium text-ink" value={perPage} onChange={e => onPerPage(Number(e.target.value))}>
            {[10, 25, 50, 100].map(n => <option key={n} value={n}>{d(n)}</option>)}
          </select>
        </label>
        <span className="hidden sm:inline">{t(`Showing ${pageStart + 1}–${pageEnd} of ${total}`, `${d(total)} জনের মধ্যে ${d(pageStart + 1)}–${d(pageEnd)} দেখানো হচ্ছে`)}</span>
        <span className="sm:hidden">{d(pageStart + 1)}–{d(pageEnd)} / {d(total)}</span>
      </div>
      {totalPages > 1 && (
        <div className="flex items-center gap-1">
          <button className="grid size-8 place-items-center rounded-lg hover:bg-pale disabled:opacity-30" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label={t('Previous page', 'আগের পৃষ্ঠা')}><Icon name="back" size={15} /></button>
          {pages.map((p, i) => p === '...' ? <span key={`e${i}`} className="px-1 text-soft">…</span> : (
            <button key={p} onClick={() => onPage(p)} aria-current={p === page ? 'page' : undefined} className={`grid size-8 place-items-center rounded-lg text-[0.88rem] font-medium tabular-nums ${p === page ? 'bg-blue text-white' : 'hover:bg-pale'}`}>{d(p)}</button>
          ))}
          <button className="grid size-8 place-items-center rounded-lg hover:bg-pale disabled:opacity-30" disabled={page >= totalPages} onClick={() => onPage(page + 1)} aria-label={t('Next page', 'পরের পৃষ্ঠা')}><Icon name="right" size={15} /></button>
        </div>
      )}
    </nav>
  );
}

function CopyFrom({ list, onClose, onPick }: { list: { id: string; title: string }[]; onClose: () => void; onPick: (id: string) => Promise<void> }) {
  const { t } = useApp(), [id, setId] = useState(list[0]?.id ?? ''), [busy, setBusy] = useState(false);
  return (
    <Dialog title={t('Copy people from another event', 'অন্য অনুষ্ঠান থেকে তালিকা আনুন')} onClose={onClose}
      foot={list.length ? <><button className="btn" onClick={onClose}>{t('Cancel', 'বাতিল')}</button><button className="btn btn-main" disabled={busy} onClick={() => { setBusy(true); onPick(id); }}>{t('Copy people', 'তালিকা আনুন')}</button></> : <button className="btn" onClick={onClose}>{t('Close', 'বন্ধ করুন')}</button>}>
      {list.length ? (
        <>
          <p>{t('Details and photos are copied too. Anyone already listed with the same ID or mobile number is not added again.', 'তথ্য ও ছবিও কপি হয়। একই আইডি বা মোবাইল নম্বরের কেউ আগে থেকে থাকলে আবার যোগ হয় না।')}</p>
          <Select label={t('Event', 'অনুষ্ঠান')} value={id} onChange={setId} options={list.map(x => ({ value: x.id, label: x.title }))} />
        </>
      ) : <p>{t('There is no other event yet.', 'এখনো অন্য কোনো অনুষ্ঠান নেই।')}</p>}
    </Dialog>
  );
}
