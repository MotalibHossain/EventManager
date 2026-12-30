import { Link } from '@/client/router';
import { useMemo, useState } from 'react';
import { saveEvent } from '@/client/api';
import { kindFor, KINDS } from '@/cards/kinds';
import type { Bi, Design } from '@/cards/types';
import { cardData, samplePerson } from '@/lib/card-data';
import { newEvent } from '@/lib/defaults';
import { firstPlans } from '@/lib/plans';
import type { EventItem } from '@/client/library';
import { bi, dateParts, toBanglaDigits } from '@/lib/text';
import type { EventData, Settings } from '@/lib/types';
import { useApp } from './app';
import { Face, useOrigin } from './event';
import { BiField, Dialog, Field } from './ui';

/** The same name with the year of the new event in it. */
const inYear = (name: Bi, year: string): Bi => { const put = (s: string) => s.replace(/(19|20)\d\d/, year).replace(/(১৯|২০)[০-৯]{2}/, toBanglaDigits(year)); return bi(put(name.en), put(name.bn)); };
/** Names to finish typing with: earlier events with the year moved on, then a ready one for each kind. Each brings its other language along. */
const namesFor = (events: EventItem[], year: string) => {
  const taken = new Set(events.flatMap(e => [e.data.title.en, e.data.title.bn])), seen = new Map<string, Bi>();
  for (const n of [...events.map(e => inYear(e.data.title, year)), ...KINDS.map(k => bi(`${k.title.en} ${year}`, `${k.title.bn} ${toBanglaDigits(year)}`))]) { const key = n.en || n.bn; if (key && !taken.has(key) && !seen.has(key)) seen.set(key, n); }
  return [...seen.values()].slice(0, 20);
};

const venuesOf = (events: EventItem[]) => { const seen = new Map<string, Bi>(); events.forEach(e => { const v = e.data.venue; if (v.en || v.bn) seen.set(`${v.en}|${v.bn}`, v); }); return [...seen.values()].slice(0, 20); };

/** Date, time and fee in one row. The day of the week stands beside the date, so a wrong date is seen at once. */
function When({ date, time, fee, onChange }: { date: string; time: string; fee: string; onChange: (p: { date?: string; time?: string; fee?: string }) => void }) {
  const { t, say } = useApp(), day = dateParts(date)?.day;
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-[1.35fr_1.1fr_1fr]">
      <Field label={t('Date', 'তারিখ')} className="max-sm:col-span-2" side={day && <span className="text-[0.86rem] leading-tight text-soft">{say(day)}</span>}>{id => <input id={id} type="date" className="input" value={date} required onChange={e => onChange({ date: e.target.value })} />}</Field>
      <Field label={t('Time', 'সময়')}>{id => <input id={id} type="time" className="input" value={time} onChange={e => onChange({ time: e.target.value })} />}</Field>
      <Field label={t('Fee per person', 'জনপ্রতি ফি')}>{id => <div className="relative"><span className="pointer-events-none absolute inset-y-0 left-3 grid place-items-center text-soft">৳</span><input id={id} type="number" min={0} inputMode="numeric" className="input !pl-7" value={fee} onChange={e => onChange({ fee: e.target.value })} /></div>}</Field>
    </div>
  );
}

/** A name and a date are enough. A card design that suits the name and all other settings follow by themselves. */
export function NewEvent({ events, designs, settings, today, from: given, onClose, onMake }: {
  events: EventItem[]; designs: Design[]; settings: Settings; today: string; from?: string; onClose: () => void; onMake: (d: Partial<EventData>, from?: string, design?: Design) => Promise<void>;
}) {
  const { t, say, lang } = useApp(), origin = useOrigin(), model = useMemo(() => events.find(e => e.id === given), [events, given]);
  const [typed, setTyped] = useState<Bi | null>(null), [date, setDate] = useState(''), [time, setTime] = useState(model?.data.time ?? ''), [venue, setVenue] = useState(model?.data.venue ?? bi()), [fee, setFee] = useState(model?.data.fee ? String(model.data.fee) : '');
  const [picked, setPicked] = useState(model?.designId ?? ''), [source, setSource] = useState<string | null>(given ?? null), [busy, setBusy] = useState(false);

  // Late in the year a new event is nearly always for the next one.
  const year = date ? date.slice(0, 4) : new Date(Date.parse(today) + 45 * 864e5).toISOString().slice(0, 4);
  const title = useMemo(() => typed ?? (model ? inYear(model.data.title, year) : bi()), [typed, model, year]), names = useMemo(() => namesFor(events, year), [events, year]), kind = kindFor(title);
  // The settings come from the last event that sounds the same, or else from the last one of all. The type in words comes from there or from the name, and can be changed in the details.
  const alike = events.filter(e => e === model || (kind && kindFor(e.data.title) === kind)), from = source ?? (alike[0] ?? events[0])?.id ?? '', type = alike.find(e => e.id === from)?.data.type ?? kind?.label ?? bi();
  const suits = [...new Set([...(model ? [model.designId] : []), ...(kind?.designs ?? ['desk', 'gala', 'circuit', 'batch', 'campus'])])].slice(0, 5);
  // A design that was chosen by hand stays, also when the name changes afterwards.
  const offered = (picked && !suits.includes(picked) ? [...suits.slice(0, 4), picked] : suits).map(id => designs.find(d => d.id === id)).filter(d => !!d);
  const design = offered.find(d => d.id === picked) ?? offered[0];
  const event = useMemo<EventData>(() => ({ ...newEvent(settings), ...events.find(e => e.id === from)?.data, title: title.en || title.bn ? title : bi('Name of the event', 'অনুষ্ঠানের নাম'), date, time, venue, lang }), [settings, events, from, title, date, time, venue, lang]);
  const data = useMemo(() => cardData(samplePerson(event), event, settings, origin), [event, settings, origin]);
  const ready = Boolean(date && (title.en.trim() || title.bn.trim()));

  return (
    <Dialog size="l" title={given ? t('Make a copy of this event', 'এই অনুষ্ঠানের অনুলিপি') : t('New event', 'নতুন অনুষ্ঠান')} onClose={onClose} ask={Boolean(typed || venue.en !== (model?.data.venue.en ?? '') || venue.bn !== (model?.data.venue.bn ?? ''))}
      onSubmit={async () => { if (!ready) return; setBusy(true); await onMake({ ...(from ? {} : newEvent(settings)), title, type, venue, date, time, fee: Number(fee) || 0, ...(alike.some(e => e.id === from) ? {} : firstPlans()) }, from || undefined, design); setBusy(false); }}
      foot={<><p className="hint mr-auto max-sm:w-full">{t('Only the name and date are required.', 'শুধু নাম ও তারিখ আবশ্যক।')}</p><button type="button" className="btn" onClick={onClose}>{t('Cancel', 'বাতিল')}</button><button className="btn btn-main" disabled={busy || !ready}>{t('Create event', 'অনুষ্ঠান তৈরি করুন')}</button></>}>
      <div className="grid gap-x-6 gap-y-4 sm:grid-cols-[minmax(0,1fr)_12.5rem]">
        <div className="flex min-w-0 flex-col gap-3.5">
          <BiField label={t('Name of the event', 'অনুষ্ঠানের নাম')} placeholder={t('For example: Reunion 2027', 'যেমন: পুনর্মিলনী ২০২৭')} value={title} onChange={setTyped} list={names} autoFocus={!given} />
          <When date={date} time={time} fee={fee} onChange={p => { if (p.date !== undefined) setDate(p.date); if (p.time !== undefined) setTime(p.time); if (p.fee !== undefined) setFee(p.fee); }} />
          <BiField label={t('Venue', 'স্থান')} value={venue} onChange={setVenue} list={venuesOf(events)} />
          {events.length > 0 && !given && (
            <Field label={t('Signatures, pass types and texts from', 'স্বাক্ষর, পাসের ধরন ও লেখা আসবে')}>
              {id => <select id={id} className="input" value={from} onChange={e => setSource(e.target.value)}>{events.map(e => <option key={e.id} value={e.id}>{say(e.data.title)}</option>)}<option value="">{t('A clean start', 'একদম নতুন করে')}</option></select>}
            </Field>
          )}
        </div>
        {design && (
          <div className="flex flex-col gap-2 self-start max-sm:rounded-xl max-sm:bg-ground max-sm:p-3">
            <span className="label">{t('Card design', 'কার্ডের নকশা')}</span>
            <div className="flex flex-col items-center gap-2.5 rounded-xl bg-ground p-3">
              <div className="grid h-[10.5rem] place-items-center"><Face design={design} data={data} size={{ w: design.w, h: design.h, r: 3 }} side="front" thumb label={say(design.name)} className={`shadow-md ${design.w > design.h ? 'w-44' : 'h-[10.5rem]'}`} /></div>
              <div className="flex w-full justify-between gap-1" role="group" aria-label={t('Card design', 'কার্ডের নকশা')}>
                {offered.map(d => (
                  <button key={d.id} type="button" aria-pressed={d === design} aria-label={say(d.name)} title={say(d.name)} onClick={() => setPicked(d.id)} className={`grid h-11 flex-1 place-items-center rounded-md border-2 bg-white p-0.5 ${d === design ? 'border-blue' : 'border-transparent hover:border-edge'}`}>
                    <Face design={d} data={data} size={{ w: d.w, h: d.h, r: 3 }} side="front" thumb className={d.w > d.h ? 'w-full' : 'h-9'} />
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </Dialog>
  );
}

/** The main facts of an event, changed from the list without opening it. */
export function EditEvent({ event, onClose, onSaved }: { event: EventItem; onClose: () => void; onSaved: () => void }) {
  const { t, save } = useApp(), [e, setE] = useState<EventData>(event.data), [busy, setBusy] = useState(false), set = (patch: Partial<EventData>) => setE(x => ({ ...x, ...patch }));
  return (
    <Dialog title={t('Edit event', 'অনুষ্ঠান সম্পাদনা')} onClose={onClose} ask={e !== event.data}
      onSubmit={async () => { setBusy(true); const { title, date, time, venue, fee } = e, done = await save(saveEvent(event.id, { title, date, time, venue, fee })); setBusy(false); if (done) onSaved(); }}
      foot={<><Link href={`/events/${event.id}/details`} className="link mr-auto">{t('All details and card texts', 'সব তথ্য ও কার্ডের লেখা')}</Link><button type="button" className="btn" onClick={onClose}>{t('Cancel', 'বাতিল')}</button><button className="btn btn-main" disabled={busy || !(e.title.en.trim() || e.title.bn.trim())}>{t('Save', 'সংরক্ষণ')}</button></>}>
      <BiField label={t('Name of the event', 'অনুষ্ঠানের নাম')} value={e.title} onChange={title => set({ title })} />
      <When date={e.date} time={e.time} fee={String(e.fee || '')} onChange={({ fee, ...p }) => set({ ...p, ...(fee === undefined ? {} : { fee: Number(fee) || 0 }) })} />
      <BiField label={t('Venue', 'স্থান')} value={e.venue} onChange={venue => set({ venue })} />
    </Dialog>
  );
}
