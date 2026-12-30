import { useEffect, useState } from 'react';
import { imageUrl } from '@/cards/CardSvg';
import type { Bi, Lang } from '@/cards/types';
import { saveSite } from '@/client/api';
import { setSite, site, tryLook, useSite } from '@/client/site';
import { uploadLogo } from '@/lib/photos';
import { changedOnly, colorsOf, faceCss, fontCss, FONTS, PALETTES, SECTIONS, SITE, type Corners, type Section, type Site, type SiteFont } from '@/lib/site';
import { bi } from '@/lib/text';
import { WORDS } from '@/site/words';
import { Accounts } from './Accounts';
import { useApp } from './app';
import { usePicture, type Part } from './SharedForms';
import { BiFact, Choice, Columns, Fact, Icon, TextFact, Tick } from './ui';

// The settings of the whole website. Only the super admin gets this part (see SettingsPage), and the server checks it again.

type Send = (patch: Partial<Site>) => Promise<unknown>;
/** A change shows at once. When the server answers, what it really kept takes its place. */
const useSend = (): Send => { const { keep } = useApp(); return async patch => { const before = changedOnly(site()); setSite(changedOnly({ ...site(), ...patch })); setSite((await keep(() => saveSite(patch))) ?? before); }; };
const row = 'flex flex-col gap-2 px-[0.6rem] py-1.5';

export function useWebsiteParts(): Part[] {
  const { t } = useApp(), group = t('Website (super admin)', 'ওয়েবসাইট (সুপার অ্যাডমিন)');
  return [
    { id: 'accounts', group, icon: 'shield', title: t('Accounts and sign-up', 'অ্যাকাউন্ট ও নিবন্ধন'), hint: t('Everyone who uses this website. Only numbers are shown here: members, photos and accounts of an organisation stay private.', 'এই ওয়েবসাইটের সব ব্যবহারকারী। এখানে শুধু সংখ্যা দেখা যায়: সংগঠনের সদস্য, ছবি ও হিসাব গোপন থাকে।'), show: () => <Accounts /> },
    { id: 'general', icon: 'settings', title: t('Name and logo', 'নাম ও লোগো'), hint: t('Shown on every page and in every email of the website.', 'ওয়েবসাইটের প্রতিটি পাতায় ও ইমেইলে দেখা যায়।'), show: () => <General /> },
    { id: 'languages', icon: 'chat', title: t('Languages', 'ভাষা'), hint: t('Choose which languages the website offers.', 'ওয়েবসাইটে কোন কোন ভাষা থাকবে তা ঠিক করুন।'), show: () => <Languages /> },
    { id: 'look', icon: 'palette', title: t('Design', 'ডিজাইন'), hint: t('Colours, fonts and shapes of the whole website. You see a change at once; visitors see it after you apply it.', 'পুরো ওয়েবসাইটের রং, ফন্ট ও আকার। আপনি পরিবর্তন সঙ্গে সঙ্গে দেখেন, দর্শনার্থীরা দেখেন প্রয়োগ করার পর।'), show: () => <Look /> },
    { id: 'first', icon: 'view', title: t('Home page', 'প্রথম পাতা'), hint: t('Leave a text empty to use the original one.', 'লেখা ফাঁকা রাখলে মূল লেখাটি থাকে।'), show: () => <First /> },
    { id: 'contact', icon: 'mail', title: t('Contact and footer', 'যোগাযোগ ও ফুটার'), hint: t('Only what you enter is shown. It is public, so use an address of the organisation, not a private one.', 'যা লিখবেন শুধু তা-ই দেখা যাবে। এগুলো সবাই দেখতে পান, তাই ব্যক্তিগত নয়, সংগঠনের ঠিকানা দিন।'), show: () => <Contact /> },
    { id: 'policies', icon: 'sheet', title: t('Privacy and terms', 'গোপনীয়তা ও শর্তাবলি'), hint: t('Completes the privacy policy and the terms of use.', 'গোপনীয়তা নীতি ও ব্যবহারের শর্তাবলি সম্পূর্ণ করে।'), show: () => <Policies /> },
  ];
}

function General() {
  const { t } = useApp(), s = useSite(), send = useSend(), { busy, open, input } = usePicture(uploadLogo, logo => send({ logo }));
  return (
    <div className="facts">
      <Columns />
      <BiFact label={t('Website name', 'ওয়েবসাইটের নাম')} value={s.name} send={name => send({ name })} />
      <BiFact label={t('Description in the footer', 'ফুটারের বিবরণ')} value={s.tagline} send={tagline => send({ tagline })} placeholder={t('One sentence about the website', 'ওয়েবসাইট নিয়ে এক বাক্য')} />
      <Fact label={t('Logo', 'লোগো')} hint={t('A PNG without a background works best. Without an upload, the EventManager sign is used.', 'পটভূমি ছাড়া PNG সবচেয়ে ভালো। আপলোড না করলে ইভেন্টম্যানেজারের চিহ্ন থাকে।')}>
        <div className="flex flex-wrap items-center gap-3 px-[0.6rem] py-1.5">
          {s.logo && <span className="see-through grid h-14 w-24 place-items-center rounded-lg border border-line p-1"><img src={imageUrl(s.logo.id, true)} alt={t('Logo', 'লোগো')} className="max-h-12 max-w-full object-contain" /></span>}
          <button type="button" className="btn btn-sm" disabled={busy} onClick={open}><Icon name="upload" />{busy ? t('Saving…', 'সংরক্ষণ…') : s.logo ? t('Change', 'বদলান') : t('Upload logo', 'লোগো আপলোড করুন')}</button>
          {s.logo && <button type="button" className="btn btn-sm btn-bare btn-red" onClick={() => send({ logo: null })}>{t('Remove', 'মুছুন')}</button>}
          {input}
        </div>
      </Fact>
      {s.logo && <Fact label={t('Name beside the logo', 'লোগোর পাশে নাম')}><div className={row}><Tick label={t('Show the name', 'নাম দেখান')} checked={s.withName} onChange={withName => send({ withName })} /></div></Fact>}
      <Fact label={t('Search engines', 'সার্চ ইঞ্জিন')}><div className={row}><Tick label={t('Google and others may list the public pages', 'গুগলসহ অন্যরা প্রকাশ্য পাতাগুলো দেখাতে পারবে')} checked={s.search} onChange={search => send({ search })} /></div></Fact>
    </div>
  );
}

const LANGS: { id: Lang; name: string }[] = [{ id: 'en', name: 'English' }, { id: 'bn', name: 'বাংলা' }];
function Languages() {
  const { t } = useApp(), { langs } = useSite(), send = useSend();
  return (
    <div className="facts">
      <Fact label={t('Active languages', 'চালু ভাষা')} hint={t('With one language, the language switch and the second box of every text disappear. What was written in the other language is kept.', 'একটি ভাষা থাকলে ভাষা বদলের অপশন ও প্রতিটি লেখার দ্বিতীয় ঘর আর দেখা যায় না। অন্য ভাষার লেখা মুছে যায় না।')}>
        <div className={row}>{LANGS.map(l => <Tick key={l.id} label={<span lang={l.id}>{l.name}</span>} checked={langs.includes(l.id)} onChange={on => { const next = on ? [...langs, l.id] : langs.filter(x => x !== l.id); if (next.length) send({ langs: next }); }} />)}</div>
      </Fact>
      {langs.length > 1 && (
        <Fact label={t('First language', 'প্রধান ভাষা')} hint={t('For visitors who have not chosen a language yet.', 'যাঁরা এখনো ভাষা বেছে নেননি তাঁদের জন্য।')}>
          <div className={row}><Choice small hideLabel label={t('First language', 'প্রধান ভাষা')} value={langs[0]} onChange={l => send({ langs: [l, ...langs.filter(x => x !== l)] })} options={LANGS.map(l => ({ value: l.id, label: l.name }))} /></div>
        </Fact>
      )}
    </div>
  );
}

type LookOf = Pick<Site, 'main' | 'accent' | 'heading' | 'text' | 'font' | 'heads' | 'corners' | 'large'>;
const lookOf = ({ main, accent, heading, text, font, heads, corners, large }: Site): LookOf => ({ main, accent, heading, text, font, heads, corners, large });
const FONT_LIST = Object.keys(FONTS) as SiteFont[];

/** A change shows on this screen at once, and for everybody only after "Apply". */
function Look() {
  const { t, say, note } = useApp(), s = useSite(), send = useSend(), [d, setD] = useState<LookOf>(() => lookOf(s)), [busy, setBusy] = useState(false);
  const all = { ...s, ...d }, same = (a: LookOf, b: LookOf) => JSON.stringify(a) === JSON.stringify(b), changed = !same(d, lookOf(s)), original = same(d, lookOf(SITE)), p = colorsOf(all), put = (x: Partial<LookOf>) => setD(o => ({ ...o, ...x }));
  useEffect(() => { tryLook({ ...s, ...d }); return () => tryLook(s); }, [s, d]);
  return (
    <>
      <style>{faceCss(...FONT_LIST)}</style>
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_17rem]">
        <div className="facts min-w-0">
          <Fact label={t('Colours', 'রং')}>
            <div className="grid grid-cols-2 gap-2 px-[0.6rem] py-1.5 sm:grid-cols-4" role="group" aria-label={t('Ready-made colours', 'তৈরি রং')}>
              {PALETTES.map(x => { const on = d.main === x.main && d.accent === x.accent; return (
                <button key={x.id} type="button" aria-pressed={on} onClick={() => put({ main: x.main, accent: x.accent, heading: '', text: '' })} className={`flex flex-col gap-1.5 rounded-lg border-2 p-1 text-left text-[0.88rem] font-semibold ${on ? 'border-blue bg-blue-wash' : 'border-line hover:border-edge'}`}>
                  <span className="flex h-9 overflow-hidden rounded"><i className="flex-[2]" style={{ background: x.main }} /><i className="flex-1" style={{ background: x.accent }} /></span><span className="px-1 pb-0.5">{say(x.name)}</span>
                </button>
              ); })}
            </div>
          </Fact>
          <Fact label={t('Your own colours', 'নিজস্ব রং')} hint={t('A colour that would be hard to read is darkened automatically.', 'পড়তে অসুবিধা হবে এমন রং স্বয়ংক্রিয়ভাবে গাঢ় হয়ে যায়।')}>
            <div className="grid gap-x-5 gap-y-1.5 px-[0.6rem] py-1.5 sm:grid-cols-2">
              <Colour label={t('Main colour', 'প্রধান রং')} value={d.main} shown={p.main} onChange={main => put({ main })} />
              <Colour label={t('Accent colour', 'বিশেষ রং')} value={d.accent} shown={p.accent} onChange={accent => put({ accent })} />
              <Colour label={t('Headings', 'শিরোনাম')} value={d.heading} shown={p.heading} onChange={heading => put({ heading })} auto={() => put({ heading: '' })} />
              <Colour label={t('Text', 'সাধারণ লেখা')} value={d.text} shown={p.text} onChange={text => put({ text })} auto={() => put({ text: '' })} />
            </div>
          </Fact>
          <Fact label={t('Font of the headings', 'শিরোনামের ফন্ট')}><FontPick label={t('Font of the headings', 'শিরোনামের ফন্ট')} value={d.heads} onChange={heads => put({ heads })} bold /></Fact>
          <Fact label={t('Font of the text', 'লেখার ফন্ট')}><FontPick label={t('Font of the text', 'লেখার ফন্ট')} value={d.font} onChange={font => put({ font })} /></Fact>
          <Fact label={t('Corners', 'কোণ')}><div className={row}><Choice small hideLabel label={t('Corners', 'কোণ')} value={d.corners} onChange={(corners: Corners) => put({ corners })} options={[{ value: 'straight', label: t('Straight', 'সোজা') }, { value: 'soft', label: t('Soft', 'হালকা গোল') }, { value: 'round', label: t('Round', 'গোল') }]} /></div></Fact>
          <Fact label={t('Text size', 'লেখার মাপ')}><div className={row}><Choice small hideLabel label={t('Text size', 'লেখার মাপ')} value={d.large ? 'large' : 'normal'} onChange={v => put({ large: v === 'large' })} options={[{ value: 'normal', label: t('Standard', 'স্বাভাবিক') }, { value: 'large', label: t('Large', 'বড়') }]} /></div></Fact>
        </div>
        <Preview />
      </div>
      <div className="sticky bottom-0 -mx-5 -mb-4 flex flex-wrap items-center gap-2 rounded-b-xl border-t border-line bg-white px-5 py-3">
        <p className="hint mr-auto">{changed ? t('Preview: only you see this design so far.', 'প্রিভিউ: এই ডিজাইন এখনো শুধু আপনি দেখছেন।') : t('This design is in use.', 'এই ডিজাইনটি চালু আছে।')}</p>
        {!original && <button type="button" className="btn btn-bare" onClick={() => setD(lookOf(SITE))}>{t('Original design', 'মূল ডিজাইন')}</button>}
        <button type="button" className="btn" disabled={!changed} onClick={() => setD(lookOf(s))}>{t('Discard', 'বাতিল')}</button>
        <button type="button" className="btn btn-main" disabled={!changed || busy} onClick={async () => { setBusy(true); await send(d); setBusy(false); note(t('The new design is live. Every visitor sees it within a minute.', 'নতুন ডিজাইন চালু হয়েছে। এক মিনিটের মধ্যে সবাই দেখবেন।')); }}>{t('Apply to the website', 'ওয়েবসাইটে প্রয়োগ করুন')}</button>
      </div>
    </>
  );
}

function Colour({ label, value, shown, onChange, auto }: { label: string; value: string; shown: string; onChange: (hex: string) => void; auto?: () => void }) {
  const { t } = useApp(), [typed, setTyped] = useState(value || shown);
  useEffect(() => setTyped(value || shown), [value, shown]);
  return (
    <div className="flex items-center gap-2">
      <label className="relative size-7 shrink-0 overflow-hidden rounded-full ring-1 ring-black/15" style={{ background: value || shown }}><input type="color" aria-label={label} className="absolute -inset-2 size-[3rem] cursor-pointer opacity-0" value={value || shown} onChange={e => onChange(e.target.value)} /></label>
      <span className="min-w-0 flex-1 leading-tight"><span className="block text-[0.92rem] font-semibold">{label}</span>{auto && value && <button type="button" className="link text-[0.84rem]" onClick={auto}>{t('Automatic', 'স্বয়ংক্রিয়')}</button>}</span>
      <input className="input input-sm !w-[6.2rem] tabular-nums" aria-label={t(`${label}, code`, `${label}, কোড`)} value={typed} maxLength={7} spellCheck={false} onChange={e => { setTyped(e.target.value); if (/^#[0-9a-f]{6}$/i.test(e.target.value)) onChange(e.target.value.toLowerCase()); }} onBlur={() => setTyped(value || shown)} />
    </div>
  );
}

function FontPick({ label, value, onChange, bold }: { label: string; value: SiteFont; onChange: (f: SiteFont) => void; bold?: boolean }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2 px-[0.6rem] py-1.5">
      {FONT_LIST.map(f => (
        <button key={f} type="button" aria-pressed={f === value} onClick={() => onChange(f)} className={`flex min-w-[8.5rem] flex-1 flex-col rounded-lg border-2 px-2.5 py-1.5 text-left ${f === value ? 'border-blue bg-blue-wash' : 'border-line hover:border-edge'}`}>
          <span className={`text-[1.2rem] leading-snug ${bold ? 'font-bold' : ''}`} style={{ fontFamily: fontCss(f) }}>Event <span lang="bn">অনুষ্ঠান</span></span><span className="hint text-[0.82rem]">{FONTS[f].name}</span>
        </button>
      ))}
    </div>
  );
}

/** The top of the first page in small. It takes its look from the same variables as everything else. */
function Preview() {
  const { t, lang } = useApp(), w = WORDS[lang], s = useSite();
  return (
    <div className="sticky top-4 overflow-hidden rounded-xl border border-line max-xl:hidden" aria-hidden="true">
      <div className="flex flex-col gap-2 bg-ocean px-4 pt-4 pb-5 text-white"><span className="text-[0.84rem] font-bold">{s.name[lang]}</span><h3 className="text-[1.25rem] leading-tight">{s.headline[lang] || w.headline}</h3><span className="mt-1 w-fit rounded-lg bg-aqua px-3 py-1.5 text-[0.86rem] font-bold text-on-aqua">{w.create}</span></div>
      <div className="flex flex-col gap-1.5 bg-ground p-4"><div className="rounded-xl border border-line bg-white p-3"><h3>{w.desks[0][1]}</h3><p className="text-[0.88rem] leading-snug text-soft">{w.desks[0][2]}</p><span className="link mt-1 inline-block text-[0.88rem]">{t('A link in the text', 'লেখার ভেতরে লিংক')}</span></div></div>
    </div>
  );
}

function First() {
  const { t, lang } = useApp(), s = useSite(), send = useSend(), names: Record<Section, string> = { features: WORDS[lang].features, how: WORDS[lang].how, uses: WORDS[lang].uses, care: t('Data protection', 'তথ্য সুরক্ষা'), questions: WORDS[lang].questions };
  return (
    <div className="facts">
      <Columns />
      <BiFact label={t('Headline', 'শিরোনাম')} value={s.headline} send={headline => send({ headline })} placeholder={bi(WORDS.en.headline, WORDS.bn.headline)} />
      <BiFact label={t('Introduction', 'ভূমিকা')} value={s.lead} send={lead => send({ lead })} placeholder={bi(WORDS.en.lead, WORDS.bn.lead)} />
      <BiFact label={t('Announcement', 'ঘোষণা')} value={s.notice} send={notice => send({ notice })} placeholder={t('A line above the menu, for example a date', 'মেনুর উপরে এক লাইন, যেমন কোনো তারিখ')} />
      <Fact label={t('Sections', 'অংশ')} hint={t('Hidden sections also disappear from the menu.', 'লুকানো অংশ মেনু থেকেও সরে যায়।')}><div className={row}>{SECTIONS.map(k => <Tick key={k} label={names[k]} checked={!s.hide.includes(k)} onChange={on => send({ hide: on ? s.hide.filter(x => x !== k) : [...s.hide, k] })} />)}</div></Fact>
      <Fact label={t('Result', 'ফলাফল')}><div className={row}><a className="btn btn-sm self-start" href={s.langs.length > 1 ? t('/', '/bn/') : s.langs[0] === 'bn' ? '/bn/' : '/'} target="_blank" rel="noreferrer"><Icon name="view" />{t('Open the home page', 'প্রথম পাতা খুলুন')}</a></div></Fact>
    </div>
  );
}

function Contact() {
  const { t } = useApp(), s = useSite(), send = useSend();
  return (
    <div className="facts">
      <Columns />
      <BiFact label={t('Address', 'ঠিকানা')} value={s.address} send={address => send({ address })} />
      <TextFact label={t('Email', 'ইমেইল')} type="email" value={s.email} send={email => send({ email })} placeholder="info@example.org" />
      <TextFact label={t('Phone', 'ফোন')} inputMode="tel" value={s.phone} send={phone => send({ phone })} placeholder="01XXX-XXXXXX" />
      <TextFact label={t('WhatsApp', 'হোয়াটসঅ্যাপ')} inputMode="tel" value={s.whatsapp} send={whatsapp => send({ whatsapp })} placeholder="01XXXXXXXXX" />
      <TextFact label="Facebook" value={s.facebook} send={facebook => send({ facebook })} placeholder="https://facebook.com/…" />
      <TextFact label="YouTube" value={s.youtube} send={youtube => send({ youtube })} placeholder="https://youtube.com/…" />
    </div>
  );
}

function Policies() {
  const { t } = useApp(), s = useSite(), send = useSend(), has = (b: Bi) => Boolean(b.en || b.bn), missing = [!has(s.owner) && t('the responsible person or organisation', 'দায়িত্বশীল ব্যক্তি বা সংগঠন'), !(s.email || s.phone || s.whatsapp) && t('a contact (under “Contact and footer”)', 'যোগাযোগের মাধ্যম (“যোগাযোগ ও ফুটার” অংশে)')].filter(Boolean);
  const base = s.langs.length > 1 ? t('/', '/bn/') : s.langs[0] === 'bn' ? '/bn/' : '/';
  return (
    <>
      {missing.length > 0 && <p className="mt-1.5 flex gap-2.5 rounded-lg bg-amber-wash px-3.5 py-2.5 font-medium text-amber"><Icon name="warn" className="mt-0.5" />{t(`Still missing in the policies: ${missing.join(' and ')}.`, `নীতিমালায় এখনো নেই: ${missing.join(' ও ')}।`)}</p>}
      <div className="facts">
        <Columns />
        <BiFact label={t('Responsible', 'দায়িত্বে')} value={s.owner} send={owner => send({ owner })} placeholder={t('Name of the person or organisation', 'ব্যক্তি বা সংগঠনের নাম')} />
        <BiFact label={t('Additional paragraph', 'অতিরিক্ত অনুচ্ছেদ')} value={s.policyMore} send={policyMore => send({ policyMore })} placeholder={t('Optional, at the end of the privacy policy', 'ঐচ্ছিক, গোপনীয়তা নীতির শেষে')} />
        <TextFact label={t('Last updated', 'সর্বশেষ হালনাগাদ')} type="date" value={s.policyDate} send={policyDate => send({ policyDate })} />
        <Fact label={t('Pages', 'পাতা')} hint={t('Both texts describe what this website really does. Please have them checked by a lawyer before you rely on them.', 'দুটি লেখাই এই ওয়েবসাইট আসলে যা করে তা বর্ণনা করে। নির্ভর করার আগে একজন আইনজীবীকে দেখিয়ে নিন।')}><div className="flex flex-wrap gap-2 px-[0.6rem] py-1.5"><a className="btn btn-sm" href={`${base}privacy`} target="_blank" rel="noreferrer"><Icon name="view" />{t('Privacy policy', 'গোপনীয়তা নীতি')}</a><a className="btn btn-sm" href={`${base}terms`} target="_blank" rel="noreferrer"><Icon name="view" />{t('Terms of use', 'ব্যবহারের শর্তাবলি')}</a></div></Fact>
      </div>
    </>
  );
}
