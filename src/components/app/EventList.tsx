import { go, Link, useRouter, useSearchParams } from '@/client/router';
import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { createEvent, removeEvent, removedEvents } from '@/client/api';
import type { Design } from '@/cards/types';
import { cardData, samplePerson } from '@/lib/card-data';
import { newEvent } from '@/lib/defaults';
import { makeSample } from '@/client/sample';
import type { EventItem } from '@/client/library';
import { dateParts, digits, timeText, toLatinDigits } from '@/lib/text';
import type { EventData, EventRow, Settings } from '@/lib/types';
import { useApp } from './app';
import { Face, useOrigin, WhenSeen } from './event';
import { EditEvent, NewEvent } from './EventForm';
import { Choice, Dialog, Empty, Icon, Menu, MenuItem } from './ui';

type Show = 'next' | 'past' | 'all';
/** What was looked for last, so coming back from an event shows the same list again. */
const last: { show: Show | null; find: string } = { show: null, find: '' };
const PAGE = 30;
const byYear = (list: EventItem[]) => { const m = new Map<string, EventItem[]>(); list.forEach(e => { const y = e.data.date.slice(0, 4); m.set(y, [...(m.get(y) ?? []), e]); }); return [...m]; };
const daysTo = (date: string, today: string) => Math.round((Date.parse(date) - Date.parse(today)) / 864e5);

export function EventList({ events, designs, settings, today }: { events: EventItem[]; designs: Design[]; settings: Settings; today: string }) {
  const { t, say, save, note, ask } = useApp(), router = useRouter();
  const [making, setMaking] = useState<{ from?: string } | null>(null), [editing, setEditing] = useState<EventItem | null>(null), [removed, setRemoved] = useState<EventRow[] | null>(null);
  const [trying, setTrying] = useState(false), [find, setFind] = useState(last.find), [room, setRoom] = useState(PAGE), wanted = useDeferredValue(find);

  const lists = useMemo(() => {
    const words = toLatinDigits(wanted.normalize('NFC').toLowerCase()).split(/\s+/).filter(Boolean);
    const hits = events.filter(({ data: d }) => {
      const text = toLatinDigits([d.title.en, d.title.bn, d.type.en, d.type.bn, d.venue.en, d.venue.bn, d.date, dateParts(d.date)?.full.en, dateParts(d.date)?.full.bn].join(' ').normalize('NFC').toLowerCase());
      return words.every(w => text.includes(w));
    });
    // An event without a date is still being planned, so it belongs to the coming ones.
    const next = hits.filter(e => !e.data.date || e.data.date >= today).sort((a, b) => (a.data.date || '9').localeCompare(b.data.date || '9')), past = hits.filter(e => e.data.date && e.data.date < today).sort((a, b) => b.data.date.localeCompare(a.data.date));
    return { next, past, all: [...next].reverse().concat(past) };
  }, [events, wanted, today]);
  const [show, setShow] = useState<Show>(last.show ?? (lists.next.length ? 'next' : 'all'));
  const pick = (s: Show) => { last.show = s; setShow(s); setRoom(PAGE); };
  const list = lists[show], shown = list.slice(0, room), elsewhere = !list.length && lists.all.length > 0;
  const groups = show === 'next' ? [['', shown] as const] : byYear(shown);

  // The first page and the sign-up lead here with ?new=1: the window for a new event opens at once.
  const fresh = useSearchParams().get('new') === '1';
  useEffect(() => { if (fresh) { setMaking({}); go('/events', true); } }, [fresh]);

  const make = async (data: Partial<EventData>, from?: string, design?: Design) => { const id = await save(createEvent(data, from, design)); if (id) router.push(`/events/${id}`); };
  const remove = async (e: EventItem) => {
    if (!(await ask(t(`Remove “${say(e.data.title)}”?`, `“${say(e.data.title)}” মুছবেন?`), t('Yes, remove', 'হ্যাঁ, মুছুন'), { red: true, text: t('Its people and cards go with it. It can be brought back from “Removed events”.', 'এর নামের তালিকা ও কার্ডও সরে যাবে। “মুছে ফেলা অনুষ্ঠান” থেকে ফিরিয়ে আনা যাবে।') }))) return;
    if (!(await save(removeEvent(e.id)))) return;
    router.refresh();
    note(t('Event removed', 'অনুষ্ঠান মুছে ফেলা হয়েছে'), { action: { label: t('Bring back', 'ফিরিয়ে আনুন'), run: async () => { if (await save(removeEvent(e.id, true))) router.refresh(); } } });
  };

  return (
    <main className="mx-auto flex max-w-[76rem] flex-col gap-4 px-4 pt-7 pb-16 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        <h1>{t('Events', 'অনুষ্ঠান')}</h1>
        <button className="btn btn-main max-sm:w-full" onClick={() => setMaking({})}><Icon name="plus" />{t('New event', 'নতুন অনুষ্ঠান')}</button>
      </div>

      {events.length ? (
        <>
          <div className="flex flex-wrap items-center gap-2.5">
            <Choice label={t('Which events', 'কোন অনুষ্ঠান')} hideLabel fill value={show} onChange={pick} options={[
              { value: 'next', label: t(`Upcoming (${lists.next.length})`, `আসন্ন (${lists.next.length})`) }, { value: 'past', label: t(`Past (${lists.past.length})`, `আগের (${lists.past.length})`) }, { value: 'all', label: t(`All (${lists.all.length})`, `সব (${lists.all.length})`) }]} />
            <label className="relative min-w-60 flex-1 sm:max-w-sm"><span className="sr-only">{t('Search events', 'অনুষ্ঠান খুঁজুন')}</span><Icon name="search" size={17} className="pointer-events-none absolute inset-y-0 left-3 my-auto text-soft" />
              <input type="search" className="input !pl-9" placeholder={t('Search by name, year or venue', 'নাম, সাল বা স্থান দিয়ে খুঁজুন')} value={find} onChange={e => { last.find = e.target.value; setFind(e.target.value); setRoom(PAGE); }} /></label>
          </div>

          {groups.map(([year, items]) => (
            <section key={year} className="flex flex-col gap-2" aria-label={year || t('Upcoming', 'আসন্ন')}>
              {year !== '' && <h2 className="mt-2">{year ? say(digits(year)) : t('No date yet', 'তারিখ ঠিক হয়নি')}</h2>}
              <ul className="panel divide-y divide-line">
                {items.map((e, i) => <Item key={e.id} e={e} settings={settings} today={today} first={show === 'next' && i === 0} onEdit={() => setEditing(e)} onCopy={() => setMaking({ from: e.id })} onRemove={() => remove(e)} />)}
              </ul>
            </section>
          ))}
          {list.length > room && <button className="btn self-center" onClick={() => setRoom(room + PAGE)}>{t(`Show more (${list.length - room})`, `আরও দেখুন (${list.length - room})`)}</button>}
          {!list.length && (
            <Empty title={find ? t('No event matches', 'কোনো অনুষ্ঠান মেলেনি') : show === 'next' ? t('No upcoming event', 'আসন্ন কোনো অনুষ্ঠান নেই') : t('No past event', 'আগের কোনো অনুষ্ঠান নেই')}>
              {elsewhere ? <button className="btn" onClick={() => pick('all')}>{t(lists.all.length === 1 ? 'Show the one that matches' : `Show the ${lists.all.length} that match`, `অন্য ${lists.all.length}টি অনুষ্ঠান দেখুন`)}</button> : find && <button className="btn" onClick={() => { last.find = ''; setFind(''); }}>{t('Clear the search', 'খোঁজা বাদ দিন')}</button>}
            </Empty>
          )}
        </>
      ) : (
        <Empty art="event" title={t('Create your first event', 'প্রথম অনুষ্ঠান তৈরি করুন')}>
          <p className="max-w-prose">{t('Start with a name and a date. Then import the participants, send the invitations, plan the programme and print the cards.', 'নাম ও তারিখ দিয়ে শুরু করুন। তারপর অংশগ্রহণকারীদের তালিকা আনুন, আমন্ত্রণ পাঠান, সূচি সাজান ও কার্ড ছাপুন।')}</p>
          <div className="mt-2 flex flex-wrap justify-center gap-2.5">
            <button className="btn btn-main" onClick={() => setMaking({})}><Icon name="plus" />{t('New event', 'নতুন অনুষ্ঠান')}</button>
            <button className="btn" disabled={trying} onClick={async () => { setTrying(true); const id = await save(makeSample(settings, today, designs[0])); setTrying(false); if (id) router.push(`/events/${id}`); }}>{trying ? t('Making the sample…', 'নমুনা তৈরি হচ্ছে…') : t('Explore a sample event', 'একটি নমুনা অনুষ্ঠান দেখুন')}</button>
          </div>
        </Empty>
      )}
      <button className="btn btn-bare btn-sm self-start text-soft" onClick={async () => setRemoved((await save(removedEvents())) ?? null)}><Icon name="trash" size={18} />{t('Removed events', 'মুছে ফেলা অনুষ্ঠান')}</button>

      {making && <NewEvent key={making.from ?? 'new'} events={events} designs={designs} settings={settings} today={today} from={making.from} onClose={() => setMaking(null)} onMake={make} />}
      {editing && <EditEvent event={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); router.refresh(); }} />}
      {removed && (
        <Dialog title={t('Removed events', 'মুছে ফেলা অনুষ্ঠান')} onClose={() => setRemoved(null)}>
          {removed.length ? (
            <ul className="-my-2.5 divide-y divide-line">
              {removed.map(e => (
                <li key={e.id} className="flex items-center justify-between gap-4 py-3">
                  <span className="flex min-w-0 flex-col"><span className="font-semibold">{say(e.data.title) || t('Event without a name', 'নামহীন অনুষ্ঠান')}</span><span className="hint">{say(dateParts(e.data.date)?.full)}</span></span>
                  <button className="btn btn-sm" onClick={async () => { if (await save(removeEvent(e.id, true))) { setRemoved(null); router.refresh(); } }}>{t('Bring back', 'ফিরিয়ে আনুন')}</button>
                </li>
              ))}
            </ul>
          ) : <p>{t('Nothing has been removed.', 'কিছু মুছে ফেলা হয়নি।')}</p>}
        </Dialog>
      )}
    </main>
  );
}

function Item({ e, settings, today, first, onEdit, onCopy, onRemove }: { e: EventItem; settings: Settings; today: string; first: boolean; onEdit: () => void; onCopy: () => void; onRemove: () => void }) {
  const { t, say } = useApp(), origin = useOrigin(), d = dateParts(e.data.date), days = e.data.date ? daysTo(e.data.date, today) : null, name = say(e.data.title) || t('Event without a name', 'নামহীন অনুষ্ঠান');
  const data = useMemo(() => cardData(samplePerson(e.data), e.data, settings, origin), [e.data, settings, origin]), { w, h } = e.design;
  const going = e.people - e.out, left = going - e.made, cards = !going ? '' : !e.made ? t('Cards not made yet', 'কার্ড এখনো তৈরি হয়নি') : left > 0 ? t(`${e.made} of ${going} cards ready`, `${going}টির মধ্যে ${e.made}টি কার্ড তৈরি`) : e.printed >= going ? t('All cards printed', 'সব কার্ড প্রিন্ট হয়েছে') : t('All cards ready', 'সব কার্ড তৈরি');
  const when = days === null ? '' : days === 0 ? t('Today', 'আজ') : days === 1 ? t('Tomorrow', 'আগামীকাল') : days > 1 && days < 100 ? t(`In ${days} days`, `${days} দিন বাকি`) : '';
  return (
    <li className="relative grid grid-cols-[3.4rem_minmax(0,1fr)] items-center gap-x-4 gap-y-2 px-4 py-3 first:rounded-t-[0.8rem] last:rounded-b-[0.8rem] hover:bg-pale sm:px-5 lg:min-h-18 lg:grid-cols-[3.4rem_minmax(0,1fr)_12.5rem_3rem_auto] lg:gap-x-6 lg:py-2">
      <div className="self-start text-center leading-none lg:self-center">
        <div className="text-[1.65rem] font-extrabold tracking-tight text-blue">{d ? say(d.d) : '–'}</div>
        <div className="mt-0.5 text-[0.84rem] font-semibold whitespace-nowrap">{d ? say(d.mon) : ''} {d ? say(d.y) : ''}</div>
      </div>
      <div className="flex min-w-0 flex-col gap-0.5">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <h3><Link href={`/events/${e.id}`} className="rounded after:absolute after:inset-0 hover:text-blue-deep">{name}</Link></h3>
          {when && <span className={`tag ${first ? 'bg-aqua text-ink' : 'bg-blue-wash text-blue-deep'}`}>{when}</span>}
        </div>
        <p className="text-[0.95rem] text-soft">{[say(e.data.type), say(timeText(e.data.time)), say(e.data.venue)].filter(Boolean).join(', ')}</p>
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-0.5 text-[0.95rem] max-lg:col-start-2 lg:flex-col">
        <p className="flex items-center gap-1.5 font-semibold"><Icon name="people" size={16} className="text-soft" />{e.people ? t(`${e.people} people`, `${e.people} জন`) : t('No people yet', 'এখনো কেউ যোগ হয়নি')}</p>
        {cards && <p className={`flex items-center gap-1.5 ${e.made && !left ? 'text-green' : 'text-soft'}`}><Icon name={e.made && !left ? 'check' : 'card'} size={16} />{cards}</p>}
      </div>
      <WhenSeen className="hidden h-13 place-items-center lg:grid"><Face design={e.design} data={data} size={{ w, h, r: 3 }} side="front" thumb className={`shadow-[0_1px_4px_rgb(7_44_84/0.28)] ${w > h ? 'w-12' : 'h-13'}`} /></WhenSeen>
      <div className="joined relative z-10 justify-self-start has-[[aria-expanded=true]]:z-30 max-lg:col-start-2 max-lg:mt-1">
        <Link href={`/events/${e.id}`} aria-label={t(`View ${name}`, `${name} দেখুন`)}><Icon name="view" />{t('View', 'দেখুন')}</Link>
        <button type="button" onClick={onEdit} aria-label={t(`Edit ${name}`, `${name} সম্পাদনা`)}><Icon name="edit" />{t('Edit', 'সম্পাদনা')}</button>
        <Menu bare name={t('More', 'আরও')} className="" label={<svg width="16" height="16" viewBox="0 0 20 20" fill="currentColor" aria-hidden><circle cx="4.5" cy="10" r="1.7" /><circle cx="10" cy="10" r="1.7" /><circle cx="15.5" cy="10" r="1.7" /></svg>}>
          <MenuItem icon="copy" onClick={onCopy}>{t('Make a copy', 'অনুলিপি তৈরি করুন')}</MenuItem>
          <MenuItem icon="trash" red onClick={onRemove}>{t('Remove', 'মুছুন')}</MenuItem>
        </Menu>
      </div>
    </li>
  );
}
