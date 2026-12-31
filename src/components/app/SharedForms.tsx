import { Fragment, useRef, useState } from 'react';
import { imageUrl } from '@/cards/CardSvg';
import type { Photo } from '@/cards/types';
import { go, usePathname, useSearchParams } from '@/client/router';
import { badgeOf } from '@/lib/card-data';
import { CORE_FIELDS } from '@/lib/defaults';
import { reason, uploadLogo, uploadSignature } from '@/lib/photos';
import { FIRST_WAYS } from '@/lib/pay';
import { newKey } from '@/lib/plans';
import { bi } from '@/lib/text';
import type { EventData, Field, PassType, PaymentMethod, Shared, Signer } from '@/lib/types';
import { useApp, useAutosave } from './app';
import type { IconName } from './icons';
import { BiFact, BiLines, Columns, Fact, Icon, IconButton, TextFact, Tick } from './ui';

// Used twice: in Settings for the organisation, and in an event for that event only. Every fact stands in a row of its own,
// is changed where it stands and saves itself. Texts have their two languages beside each other, so nothing is hidden behind a switch.

type Send = (patch: Partial<Shared>) => Promise<unknown>;
type P = { value: Shared; send: Send };

export type Part = { id: string; icon: IconName; title: string; hint?: React.ReactNode; /** Begins a group with this name in the menu. */ group?: string; show: () => React.ReactNode };
/** One page with many subjects: a menu on the left (on a phone a row above), and beside it only the subject that was chosen. */
export function Parts({ parts, aside, name }: { parts: Part[]; aside?: (id: string) => React.ReactNode; name: string }) {
  const path = usePathname(), asked = useSearchParams().get('part'), now = parts.find(p => p.id === asked) ?? parts[0];
  return (
    <div className={`grid items-start gap-x-6 gap-y-3 lg:grid-cols-[13rem_minmax(0,1fr)] ${aside ? 'xl:grid-cols-[13rem_minmax(0,1fr)_17rem]' : ''}`}>
      <nav aria-label={name} className="flex gap-1 max-lg:-mx-4 max-lg:overflow-x-auto max-lg:px-4 max-lg:[scrollbar-width:none] lg:sticky lg:top-4 lg:flex-col">
        {parts.map((p, i) => (
          <Fragment key={p.id}>
            {p.group && <span className={`hint px-2.5 pb-0.5 font-semibold max-lg:hidden ${i ? 'mt-3 border-t border-line pt-3' : ''}`}>{p.group}</span>}
            <button type="button" aria-current={p === now ? 'true' : undefined} onClick={() => go(p === parts[0] ? path : `${path}?part=${p.id}`, true)}
              className={`flex min-h-[var(--box-sm)] shrink-0 items-center gap-2 rounded-lg px-2.5 py-1 text-left font-semibold whitespace-nowrap ${p === now ? 'bg-white text-ink shadow-[0_1px_3px_rgb(7_44_84/0.14)]' : 'text-soft hover:bg-blue-tint hover:text-ink'}`}>
              <Icon name={p.icon} size={16} className={p === now ? 'text-blue' : ''} />{p.title}
            </button>
          </Fragment>
        ))}
      </nav>
      <section className="panel min-w-0" aria-label={now.title}>
        <div className="border-b border-line px-5 py-3.5"><h2>{now.title}</h2>{now.hint && <p className="hint max-w-prose">{now.hint}</p>}</div>
        <div key={now.id} className="flex flex-col gap-3 px-5 py-2.5 pb-4">{now.show()}</div>
      </section>
      {aside && <div className="sticky top-4 hidden xl:block">{aside(now.id)}</div>}
    </div>
  );
}

export function OrgForm(p: P) {
  const { t } = useApp(), { value: v, send } = p;
  return (
    <div className="facts">
      <Columns />
      <LogoFact {...p} />
      <BiFact label={t('Organisation', 'সংগঠন')} value={v.org} send={org => send({ org })} />
      <BiFact label={t('Short name', 'সংক্ষিপ্ত নাম')} value={v.orgShort} send={orgShort => send({ orgShort })} />
      <BiFact label={t('Address', 'ঠিকানা')} value={v.address} send={address => send({ address })} />
      <TextFact label={t('Website', 'ওয়েবসাইট')} value={v.site} send={site => send({ site })} placeholder="example.org" />
      <TextFact label={t('Email', 'ইমেইল')} type="email" value={v.email} send={email => send({ email })} placeholder="name@example.org" />
      <BiFact label={t('Greeting', 'সম্ভাষণ')} value={v.greeting} send={greeting => send({ greeting })} />
      <BiFact label={t('Motto', 'মূলমন্ত্র')} value={v.quote} send={quote => send({ quote })} />
      <BiFact label={t('If the card is found', 'কার্ড পাওয়া গেলে')} value={v.found} send={found => send({ found })} />
    </div>
  );
}

/** Choosing a picture, by a button or by dropping it on a box, and saving it. */
export function usePicture(make: (f: File) => Promise<Photo>, onChange: (p: Photo | null) => unknown, wait?: (n: 1 | -1) => void) {
  const { t, say, note } = useApp(), pick = useRef<HTMLInputElement>(null), [busy, setBusy] = useState(false);
  const take = async (f: File | undefined) => {
    if (!f) return;
    setBusy(true); wait?.(1);
    try { await onChange(await make(f)); } catch (x) { note(reason(x, say) || t('This picture could not be used. Try a clear JPG or PNG.', 'চিত্রটি ব্যবহার করা যায়নি। পরিষ্কার JPG বা PNG দিন।'), { bad: true }); }
    setBusy(false); wait?.(-1);
  };
  return { busy, take, open: () => pick.current!.click(), input: <input ref={pick} type="file" accept="image/*" hidden onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; take(f); }} /> };
}

/** The same letters in a circle that the cards show while there is no logo. */
function Initials({ of }: { of: Pick<Shared, 'org' | 'orgShort'> }) {
  const letters = badgeOf(of, useApp().lang).slice(6), n = [...letters].length;
  return <svg viewBox="0 0 100 100" className="h-full" aria-hidden><circle cx="50" cy="50" r="50" fill="var(--ocean)" /><circle cx="50" cy="50" r="45.5" fill="none" stroke="var(--aqua)" strokeWidth="2.8" />{!n && <path d="M50 23l7.600 16.500 18.100 2.100-13.400 12.300 3.600 17.900L50 62.900l-15.900 8.900 3.600-17.900-13.400-12.300 18.100-2.100z" fill="#fff" />}<text x="50" y="51" fill="#fff" textAnchor="middle" dominantBaseline="central" fontWeight="800" fontSize={n < 3 ? 40 : n < 4 ? 32 : 25}>{letters}</text></svg>;
}

function LogoFact({ value: v, send }: P) {
  const { t } = useApp(), { busy, open, take, input } = usePicture(uploadLogo, logo => send({ logo }));
  return (
    <Fact label={t('Logo', 'লোগো')} hint={t('A PNG with no background looks best on coloured cards.', 'রঙিন কার্ডে পটভূমি ছাড়া PNG সবচেয়ে ভালো দেখায়।')}>
      <div className="flex items-center gap-3 px-[0.6rem] py-1.5" onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); take(e.dataTransfer.files[0]); }}>
        <div className="see-through grid h-14 w-20 shrink-0 place-items-center overflow-hidden rounded-lg border border-line p-1 [&>img]:max-h-12">
          {v.logo ? <img src={imageUrl(v.logo.id, true)} alt={t('Logo', 'লোগো')} className="size-full object-contain" /> : <Initials of={v} />}
        </div>
        <button type="button" className="btn btn-sm" disabled={busy} onClick={open}><Icon name="upload" />{busy ? t('Saving…', 'সংরক্ষণ…') : v.logo ? t('Change', 'বদলান') : t('Upload logo', 'লোগো আপলোড করুন')}</button>
        {v.logo && <button type="button" className="btn btn-sm btn-bare btn-red" onClick={() => send({ logo: null })}>{t('Remove', 'মুছুন')}</button>}
        {input}
      </div>
    </Fact>
  );
}

/** The picture of one signature: a box to click or drop a photo on, then the signature as it will be printed. */
function SignaturePick({ file, name, onChange, wait }: { file: Photo | null; name: string; onChange: (p: Photo | null) => void; wait: (n: 1 | -1) => void }) {
  const { t } = useApp(), { busy, take, open, input } = usePicture(uploadSignature, onChange, wait);
  return (
    <div className="flex flex-col items-start gap-1" onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); take(e.dataTransfer.files[0]); }}>
      {file ? (
        <>
          <button type="button" className="grid h-17 w-full place-items-center rounded-lg border border-line bg-white p-1.5 hover:border-blue" disabled={busy} onClick={open} title={t('Change the picture', 'ছবি বদলান')}>
            <img src={imageUrl(file.id, true)} alt={t(`Signature of ${name}`, `${name}-এর স্বাক্ষর`)} className="max-h-13 max-w-full object-contain" />
          </button>
          <span className="flex gap-3 text-[0.88rem]"><button type="button" className="link" disabled={busy} onClick={open}>{busy ? t('Saving…', 'সংরক্ষণ…') : t('Change', 'বদলান')}</button><button type="button" className="link !text-red" disabled={busy} onClick={() => onChange(null)}>{t('Remove', 'মুছুন')}</button></span>
        </>
      ) : (
        <button type="button" className="flex h-17 w-full items-center justify-center gap-2 rounded-lg border border-dashed border-edge bg-blue-wash px-2 text-center text-[0.92rem] leading-tight font-semibold text-blue-deep hover:border-blue hover:bg-blue-tint" disabled={busy} onClick={open} aria-label={t(`Upload the signature of ${name}`, `${name}-এর স্বাক্ষরের ছবি আপলোড`)}>
          <Icon name="upload" size={17} />{busy ? t('Saving…', 'সংরক্ষণ…') : t('Upload signature', 'স্বাক্ষর আপলোড')}
        </button>
      )}
      {input}
    </div>
  );
}

export function SignersForm({ value: v, send }: P) {
  const { t, say } = useApp(), [list, setList, sendNow] = useAutosave<Signer[]>(v.signers, signers => send({ signers })), [uploads, setUploads] = useState(0);
  // Always on top of the newest list: a name may be typed, or a second picture chosen, while the first one is still on its way.
  const put = (i: number, s: Partial<Signer>) => setList(old => old.map((x, n) => (n === i ? { ...x, ...s } : x)));
  return (
    <>
      <ul className="flex flex-col divide-y divide-line">
        {list.map((s, i) => (
          <li key={i} className="grid grid-cols-[10.5rem_minmax(0,1fr)_auto] items-start gap-x-3 py-3 max-sm:grid-cols-[minmax(0,1fr)_auto]">
            <div className="max-sm:order-3 max-sm:col-span-2"><SignaturePick file={s.file} name={say(s.name)} onChange={file => { put(i, { file }); sendNow(); }} wait={n => setUploads(x => x + n)} /></div>
            <div className="flex min-w-0 flex-col gap-0.5">
              <BiLines className="font-semibold" label={t('Name', 'নাম')} placeholder={t('Name', 'নাম')} value={s.name} onChange={name => put(i, { name })} onBlur={sendNow} />
              <BiLines label={t('Position', 'পদ')} placeholder={t('Position, for example President', 'পদ, যেমন সভাপতি')} value={s.title} onChange={title => put(i, { title })} onBlur={sendNow} />
            </div>
            <IconButton icon="trash" tone="red" label={t('Remove this signer', 'এই স্বাক্ষরকারীকে বাদ দিন')} disabled={uploads > 0 || list.length < 2} onClick={() => { setList(old => old.filter((_, n) => n !== i)); sendNow(); }} />
          </li>
        ))}
      </ul>
      <button className="btn btn-sm self-start" onClick={() => setList(old => [...old, { name: bi(), title: bi(), file: null }])}><Icon name="plus" />{t('Add a signer', 'স্বাক্ষরকারী যোগ করুন')}</button>
      <p className="hint">{t('Sign on white paper, take a photo and crop it to the signature. The paper is removed by itself.', 'সাদা কাগজে স্বাক্ষর করে ছবি তুলুন এবং শুধু স্বাক্ষরটুকু রেখে কেটে নিন। কাগজের সাদা অংশ নিজে থেকেই মুছে যাবে।')}</p>
    </>
  );
}

export function PassTypesForm({ value: v, send, used }: P & { /** How many people have each type. */ used?: Map<string, number> }) {
  const { t, say } = useApp(), [list, setList, sendNow] = useAutosave<PassType[]>(v.passTypes, passTypes => send({ passTypes })), put = (i: number, x: Partial<PassType>) => setList(list.map((y, n) => (n === i ? { ...y, ...x } : y)));
  return (
    <>
      <ul className="flex flex-col divide-y divide-line">
        {list.map((x, i) => (
          <li key={x.id} className="flex items-center gap-2.5 py-1">
            <label className="relative size-6 shrink-0 overflow-hidden rounded-full ring-1 ring-black/10" style={{ background: x.color }} title={t('Choose a colour', 'রং বাছুন')}><input type="color" aria-label={t(`Colour of ${x.label.en}`, `${say(x.label)}-এর রং`)} className="absolute -inset-2 size-[3rem] cursor-pointer opacity-0" value={x.color} onChange={e => put(i, { color: e.target.value })} /></label>
            <div className="min-w-0 flex-1"><BiLines className="font-semibold" label={t('Name of the pass type', 'পাসের ধরনের নাম')} placeholder={t('Name', 'নাম')} value={x.label} onChange={label => put(i, { label })} onBlur={sendNow} /></div>
            {used && <span className="hint shrink-0 whitespace-nowrap">{used.get(x.id) ? t(`${used.get(x.id)} people`, `${used.get(x.id)} জন`) : ''}</span>}
            <IconButton icon="trash" tone="red" disabled={list.length < 2 || !!used?.get(x.id)} data-tip={used?.get(x.id) ? t('In use', 'ব্যবহার হচ্ছে') : t('Remove', 'মুছুন')} label={t(`Remove ${x.label.en}`, `${say(x.label)} মুছুন`)} onClick={() => { setList(list.filter((_, n) => n !== i)); sendNow(); }} />
          </li>
        ))}
      </ul>
      <button className="btn btn-sm self-start" onClick={() => setList([...list, { id: `p${Date.now().toString(36)}`, label: bi(), color: '#48627d' }])}><Icon name="plus" />{t('Add a pass type', 'পাসের ধরন যোগ করুন')}</button>
    </>
  );
}

export function FieldsForm({ value: v, send }: P) {
  const { t, say } = useApp(), [list, setList, sendNow] = useAutosave<Field[]>(v.fields, fields => send({ fields })), put = (i: number, x: Partial<Field>) => setList(list.map((y, n) => (n === i ? { ...y, ...x } : y)));
  const move = (i: number, by: number) => { const l = [...list]; l.splice(i + by, 0, ...l.splice(i, 1)); setList(l); };
  return (
    <>
      <ul className="flex flex-col divide-y divide-line">
        {list.map((x, i) => (
          <li key={x.key} className="flex items-center gap-2.5 py-0.5">
            <div className="min-w-0 flex-1"><BiLines className="font-semibold" label={t('Name of this detail', 'তথ্যটির নাম')} placeholder={t('Name', 'নাম')} value={x.label} onChange={label => put(i, { label })} onBlur={sendNow} /></div>
            <Tick label={<span className="text-[0.92rem] whitespace-nowrap text-soft max-sm:sr-only">{t('In the list', 'তালিকায়')}</span>} checked={x.list || x.key === 'name'} onChange={on => put(i, { list: on })} />
            <span className="flex shrink-0">
              <button className="act" disabled={!i} aria-label={t(`Move ${x.label.en} up`, `${say(x.label)} উপরে নিন`)} title={t('Move up', 'উপরে নিন')} onClick={() => move(i, -1)}><Icon size={15} d="M5 12l5-5 5 5" /></button>
              <IconButton icon="trash" tone="red" disabled={CORE_FIELDS.includes(x.key)} data-tip={CORE_FIELDS.includes(x.key) ? t('Always needed', 'সবসময় লাগে') : t('Remove', 'মুছুন')} label={t(`Remove ${x.label.en}`, `${say(x.label)} মুছুন`)} onClick={() => { setList(list.filter((_, n) => n !== i)); sendNow(); }} />
            </span>
          </li>
        ))}
      </ul>
      <button className="btn btn-sm self-start" onClick={() => setList([...list, { key: `f${Date.now().toString(36)}`, label: bi(), list: true, own: true }])}><Icon name="plus" />{t('Add a detail', 'নতুন তথ্য যোগ করুন')}</button>
      <p className="hint">{t('For example T-shirt size. You can then fill it in for each person and print it on the card.', 'যেমন টি-শার্টের মাপ। এরপর প্রত্যেকের জন্য তা লেখা ও কার্ডে ছাপা যাবে।')}</p>
    </>
  );
}

/** How members can pay. Under Event details and in the settings of a registration form. */
export function PaymentMethodsForm({ value: v, send }: { value: EventData; send: (p: Partial<EventData>) => Promise<unknown> }) {
  const { t, say } = useApp(), methods = v.paymentMethods ?? FIRST_WAYS;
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
      <div className="flex flex-wrap gap-1.5">{FIRST_WAYS.filter(x => !list.some(y => y.name.en === x.name.en)).map(x => <button key={x.name.en} type="button" className="chip" onClick={() => setList([...list, { ...x, id: newKey() }])}><Icon name="plus" size={12} />{say(x.name)}</button>)}</div>
      <button className="btn btn-sm self-start" onClick={() => setList([...list, { id: newKey(), name: bi(), details: bi(), instructions: bi() }])}><Icon name="plus" />{t('Add a payment method', 'পেমেন্ট মাধ্যম যোগ করুন')}</button>
      {!list.length && <p className="hint">{t('No payment methods configured yet. Add bKash, Rocket, bank transfer or other methods.', 'এখনো কোনো পেমেন্ট মাধ্যম যোগ হয়নি। বিকাশ, রকেট, ব্যাংক ট্রান্সফার বা অন্য মাধ্যম যোগ করুন।')}</p>}
    </>
  );
}
