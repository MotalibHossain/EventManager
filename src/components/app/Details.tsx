import { useRouter } from '@/client/router';
import { useMemo, useState } from 'react';
import { removeEvent } from '@/client/api';
import type { Side } from '@/cards/types';
import { cardData, samplePerson } from '@/lib/card-data';
import { newKey } from '@/lib/plans';
import { bi, dateParts } from '@/lib/text';
import type { EventData, PaymentMethod } from '@/lib/types';
import { useApp, useAutosave } from './app';
import { detailList } from './EditorPanels';
import { Face, useEvent, useOrigin } from './event';
import { FieldsForm, OrgForm, Parts, PassTypesForm, SignersForm, type Part } from './SharedForms';
import { AutoText, BiFact, BiLines, Choice, Columns, Fact, Icon, IconButton, TextFact, Tick } from './ui';

/** Everything that is true for the whole event. The card beside it shows at once what a change does. */
export function Details() {
  const { t, say, save, note, ask } = useApp(), { event, people, change } = useEvent(), router = useRouter(), e = event.data;
  const send = (patch: Partial<EventData>) => change(patch), used = useMemo(() => { const m = new Map<string, number>(); people.forEach(p => m.set(p.data.pass, (m.get(p.data.pass) ?? 0) + 1)); return m; }, [people]);
  const qr = e.qr === '{{link}}' ? 'link' : 'text';
  const remove = async () => {
    if (!(await ask(t(`Remove “${say(e.title)}”?`, `“${say(e.title)}” মুছবেন?`), t('Yes, remove', 'হ্যাঁ, মুছুন'), { red: true, text: t('Its people and cards go with it. It can be brought back from “Removed events”.', 'এর নামের তালিকা ও কার্ডও সরে যাবে। “মুছে ফেলা অনুষ্ঠান” থেকে ফিরিয়ে আনা যাবে।') }))) return;
    if ((await save(removeEvent(event.id))) === undefined) return;
    note(t('Event removed', 'অনুষ্ঠান মুছে ফেলা হয়েছে')); router.push('/events'); router.refresh();
  };
  const parts: Part[] = [
    {
      id: 'event', icon: 'calendar', title: t('Event', 'অনুষ্ঠান'), hint: t('Click any line to edit it. Changes are saved automatically.', 'সম্পাদনা করতে যেকোনো লাইনে ক্লিক করুন। পরিবর্তন স্বয়ংক্রিয়ভাবে সংরক্ষিত হয়।'),
      show: () => (
        <div className="facts">
          <Columns />
          <BiFact label={t('Name', 'নাম')} value={e.title} send={title => send({ title })} />
          <BiFact label={t('Kind of event', 'অনুষ্ঠানের ধরন')} value={e.type} send={type => send({ type })} placeholder={t('For example: Annual meeting', 'যেমন: বার্ষিক সভা')} />
          <WhenFact date={e.date} time={e.time} send={send} />
          <BiFact label={t('Venue', 'স্থান')} value={e.venue} send={venue => send({ venue })} placeholder={t('Where it takes place', 'যেখানে অনুষ্ঠান হবে')} />
          <FeeFact fee={e.fee} send={send} />
          <TextFact label={t('Contact number', 'যোগাযোগের নম্বর')} value={e.contact} send={contact => send({ contact })} inputMode="tel" placeholder={t('Printed on the card and visible to everyone', 'কার্ডে ছাপা হয়, সবাই দেখতে পান')} />
          <BiFact label={t('How to pay', 'পেমেন্টের তথ্য')} value={e.payment} send={payment => send({ payment })} placeholder={t('Only on designs that show it', 'যে নকশায় বসানো আছে শুধু সেখানে')} />
        </div>
      ),
    },
    { id: 'signatures', icon: 'edit', title: t('Signatures', 'স্বাক্ষর'), hint: t('Printed on the back of every card of this event.', 'এই অনুষ্ঠানের সব কার্ডের পেছনে ছাপা হয়।'), show: () => <SignersForm value={e} send={send} /> },
    { id: 'passes', icon: 'award', title: t('Pass types', 'পাসের ধরন'), hint: t('Each type has its own colour, so staff at the entrance recognise it at once.', 'প্রতিটি ধরনের আলাদা রং, যাতে প্রবেশপথে সহজেই চেনা যায়।'), show: () => <PassTypesForm value={e} send={send} used={used} /> },
    { id: 'people', icon: 'person', title: t('Details of people', 'ব্যক্তিগত তথ্য'), hint: t('The details recorded for each person, in the list, the forms and on the cards.', 'প্রত্যেকের যেসব তথ্য রাখা হয়: তালিকা, ফর্ম ও কার্ডে।'), show: () => <FieldsForm value={e} send={send} /> },
    { id: 'texts', icon: 'card', title: t('Logo and texts', 'লোগো ও লেখা'), hint: t('For this event only. The defaults are in Settings.', 'শুধু এই অনুষ্ঠানের জন্য। সাধারণ মানগুলো সেটিংসে আছে।'), show: () => <OrgForm value={e} send={send} /> },
    {
      id: 'qr', icon: 'grid', title: t('QR code', 'কিউআর কোড'), hint: t('What a phone shows when it scans a card.', 'কার্ড স্ক্যান করলে ফোনে যা দেখা যায়।'),
      show: () => (
        <>
          <Choice hideLabel label={t('What the code gives when it is scanned', 'স্ক্যান করলে কী পাওয়া যাবে')} value={qr} onChange={v => send({ qr: v === 'link' ? '{{link}}' : '{{org_short}}, {{event}}\n{{name}}\nID: {{member_id}}\nSL: {{sl}}, {{pass}}' })}
            options={[{ value: 'link', label: t('A page of this site', 'এই সাইটের একটি পাতা') }, { value: 'text', label: t('Plain text', 'সাধারণ লেখা') }]} />
          {qr === 'link' ? <p className="hint max-w-prose">{t('Anyone can verify the card: only the name, the event and the pass type are shown. Team members who are logged in see the details and can record the arrival. The website must be online.', 'যে কেউ কার্ড যাচাই করতে পারেন: শুধু নাম, অনুষ্ঠান ও পাসের ধরন দেখা যায়। দলের লগ ইন করা সদস্যরা বিস্তারিত দেখেন ও উপস্থিতি নিশ্চিত করতে পারেন। ওয়েবসাইট অনলাইনে থাকতে হবে।')}</p>
            : <AutoText label={t('Text in the code', 'কোডের লেখা')} lines={5} value={e.qr} send={v => send({ qr: v })} hint={<>{t('You can use', 'ব্যবহার করা যাবে')}: {detailList(e.fields).slice(0, 12).map(([k, b]) => <span key={k} className="mr-2 inline-block" title={say(b)}>{`{{${k}}}`}</span>)}</>} />}
        </>
      ),
    },
    { id: 'payment', icon: 'wallet', title: t('Payment methods', 'পেমেন্ট মাধ্যম'), hint: t('How members can pay. Shown on the registration form and in payment submissions.', 'সদস্যরা কীভাবে পেমেন্ট করবেন। নিবন্ধন ফর্মে ও পেমেন্ট জমায় দেখা যাবে।'), show: () => <PaymentMethodsForm value={e} send={send} /> },
    { id: 'remove', icon: 'trash', title: t('Remove event', 'অনুষ্ঠান মুছুন'), hint: t('It can be brought back from the Events page.', 'অনুষ্ঠানের পাতা থেকে ফিরিয়ে আনা যাবে।'), show: () => <button className="btn btn-red mt-1 self-start" onClick={remove}><Icon name="trash" />{t('Remove this event', 'এই অনুষ্ঠান মুছুন')}</button> },
  ];
  return <main className="mx-auto max-w-[92rem] px-4 pt-5 pb-16 sm:px-6"><Parts name={t('Event details', 'অনুষ্ঠানের তথ্য')} parts={parts} aside={id => <LiveCard key={id} start={['signatures', 'texts', 'qr'].includes(id) ? 'back' : 'front'} />} /></main>;
}

const READY: PaymentMethod[] = [
  { id: '', name: bi('Cash', 'নগদ'), details: bi(), instructions: bi(), cash: true }, { id: '', name: bi('bKash', 'বিকাশ'), details: bi(), instructions: bi() },
  { id: '', name: bi('Rocket', 'রকেট'), details: bi(), instructions: bi() }, { id: '', name: bi('Bank Transfer', 'ব্যাংক ট্রান্সফার'), details: bi(), instructions: bi() },
];

function PaymentMethodsForm({ value: v, send }: { value: EventData; send: (p: Partial<EventData>) => Promise<unknown> }) {
  const { t, say } = useApp(), methods = v.paymentMethods ?? [];
  const [list, setList, sendNow] = useAutosave<PaymentMethod[]>(methods, paymentMethods => send({ paymentMethods }));
  const put = (i: number, x: Partial<PaymentMethod>) => setList(list.map((y, n) => (n === i ? { ...y, ...x } : y)));
  return (
    <>
      {list.length > 0 && (
        <ul className="flex flex-col gap-4">
          {list.map((x, i) => (
            <li key={x.id} className="rounded-xl border border-line p-4">
              <div className="mb-3 flex items-center gap-2.5">
                <div className="min-w-0 flex-1"><BiLines className="font-semibold" label={t('Method name', 'মাধ্যমের নাম')} placeholder={t('e.g. bKash, Bank Transfer', 'যেমন বিকাশ, ব্যাংক ট্রান্সফার')} value={x.name} onChange={name => put(i, { name })} onBlur={sendNow} /></div>
                <IconButton icon="trash" tone="red" label={t(`Remove ${say(x.name)}`, `${say(x.name)} মুছুন`)} onClick={() => { setList(list.filter((_, n) => n !== i)); sendNow(); }} />
              </div>
              <div className="flex flex-col gap-3">
                <div><BiLines label={t('Account details', 'অ্যাকাউন্টের তথ্য')} placeholder={t('Mobile number, or account name, number, bank and branch', 'মোবাইল নম্বর, অথবা অ্যাকাউন্টের নাম, নম্বর, ব্যাংক ও শাখা')} value={x.details} onChange={details => put(i, { details })} onBlur={sendNow} /></div>
                <div><BiLines label={t('Instructions', 'নির্দেশনা')} placeholder={t('How to send the payment', 'কীভাবে পেমেন্ট পাঠাবেন')} value={x.instructions} onChange={instructions => put(i, { instructions })} onBlur={sendNow} /></div>
                <Tick label={t('Handed over in person (no transaction ID)', 'হাতে হাতে দেওয়া হয় (লেনদেন আইডি লাগে না)')} checked={x.cash === true} onChange={cash => put(i, { cash })} />
              </div>
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap gap-1.5">{READY.filter(x => !list.some(y => y.name.en === x.name.en)).map(x => <button key={x.name.en} type="button" className="chip" onClick={() => setList([...list, { ...x, id: newKey() }])}><Icon name="plus" size={12} />{say(x.name)}</button>)}</div>
      <button className="btn btn-sm self-start" onClick={() => setList([...list, { id: newKey(), name: bi(), details: bi(), instructions: bi() }])}><Icon name="plus" />{t('Add a payment method', 'পেমেন্ট মাধ্যম যোগ করুন')}</button>
      {!list.length && <p className="hint">{t('No payment methods configured yet. Add bKash, Rocket, bank transfer or other methods.', 'এখনো কোনো পেমেন্ট মাধ্যম যোগ হয়নি। বিকাশ, রকেট, ব্যাংক ট্রান্সফার বা অন্য মাধ্যম যোগ করুন।')}</p>}
    </>
  );
}

function WhenFact({ date, time, send }: { date: string; time: string; send: (p: Partial<EventData>) => Promise<unknown> }) {
  const { t, say } = useApp(), [d, setD, sendD] = useAutosave(date, date => send({ date })), [at, setAt, sendAt] = useAutosave(time, time => send({ time })), day = dateParts(d)?.day;
  return (
    <Fact label={t('Date and time', 'তারিখ ও সময়')}>
      <div className="flex flex-wrap items-center gap-x-1.5">
        <input type="date" className="quiet !w-[9.5rem]" aria-label={t('Date', 'তারিখ')} value={d} onChange={e => setD(e.target.value)} onBlur={sendD} />
        <input type="time" className="quiet !w-[8.25rem]" aria-label={t('Time', 'সময়')} value={at} onChange={e => setAt(e.target.value)} onBlur={sendAt} />
        {day && <span className="hint px-[0.6rem]">{say(day)}</span>}
      </div>
    </Fact>
  );
}
function FeeFact({ fee, send }: { fee: number; send: (p: Partial<EventData>) => Promise<unknown> }) {
  const { t } = useApp(), [v, set, flush] = useAutosave(String(fee || ''), v => send({ fee: Number(v) || 0 }));
  return <Fact label={t('Fee per person', 'জনপ্রতি ফি')}><div className="relative w-[9.5rem]"><span className="pointer-events-none absolute inset-y-0 left-[0.6rem] grid place-items-center text-soft">৳</span><input type="number" min={0} inputMode="numeric" className="quiet !pl-6" aria-label={t('Fee per person', 'জনপ্রতি ফি')} placeholder={t('Free', 'ফ্রি')} value={v} onChange={e => set(e.target.value)} onBlur={flush} /></div></Fact>;
}

/** The card of this event as it is at this moment, with the first person of the list on it. */
function LiveCard({ start }: { start: Side }) {
  const { t, say } = useApp(), { event, joining: people, settings, design, designFor, dataFor, sizeFor } = useEvent(), origin = useOrigin(), [side, setSide] = useState<Side>(start), e = event.data;
  const p = people.find(x => x.photo) ?? people[0], look = p ? designFor(p) : design, data = useMemo(() => (p ? dataFor(p) : cardData(samplePerson(e), e, settings, origin)), [p, dataFor, e, settings, origin]), wide = look.w > look.h;
  return (
    <div className="flex flex-col items-center gap-3">
      <Choice small hideLabel label={t('Side of the card', 'কার্ডের দিক')} value={side} onChange={setSide} options={[{ value: 'front', label: t('Front', 'সামনে') }, { value: 'back', label: t('Back', 'পেছনে') }]} />
      <Face design={look} data={data} size={sizeFor(look)} side={side} label={side === 'front' ? t('Front of the card', 'কার্ডের সামনে') : t('Back of the card', 'কার্ডের পেছনে')} className={`shadow-[0_4px_18px_rgb(7_44_84/0.22)] ${wide ? 'w-full' : 'w-[14.5rem]'}`} />
      <p className="hint text-center">{p ? t(`The card of ${say({ en: p.data.name || p.data.name_bn || '', bn: p.data.name_bn || p.data.name || '' })}, as it will be printed.`, `${say({ en: p.data.name || p.data.name_bn || '', bn: p.data.name_bn || p.data.name || '' })}-এর কার্ড, যেমন ছাপা হবে।`) : t('A sample, as it will be printed.', 'নমুনা, যেমন ছাপা হবে।')}</p>
    </div>
  );
}
