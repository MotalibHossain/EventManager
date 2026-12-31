import { Link } from '@/client/router';
import { useSite } from '@/client/site';
import { useEffect, useMemo, useState } from 'react';
import { stampPeople } from '@/client/api';
import { imageUrl } from '@/cards/CardSvg';
import type { Lang } from '@/cards/types';
import { INVITE, international, inviteLink, inviteText, MARKS, nameOf, whatsApp } from '@/lib/invite';
import { joins, saysText } from '@/lib/joining';
import { wish } from '@/lib/short';
import { bi, dateParts, digits, say as sayIn, timeText, toLatinDigits } from '@/lib/text';
import type { Person } from '@/lib/types';
import { useApp, useAutosave } from './app';
import { useEvent, useOrigin } from './event';
import { ManyLinks, useAddress } from './ShortLinks';
import { Empty, Icon, Menu, MenuItem, Select } from './ui';

const NONE = bi();
type State = 'new' | 'open' | 'yes' | 'no';
/** Where the invitation of a person stands. An answer counts, also from somebody who was never marked as invited. */
const stateOf = (p: Person): State => p.answer ?? (p.invitedAt ? 'open' : 'new');

/** Everybody gets a message with a link of their own, by WhatsApp or email, and answers there with one tap. */
export function Invite() {
  const { langs } = useSite(), { t, say, lang, save, note } = useApp(), { event, people, putPeople, settings, change, short } = useEvent(), e = event.data, origin = useOrigin(), site = settings.publicUrl || origin, local = /localhost|127\.0\.0\.1/.test(site);
  const [show, setShow] = useState<State | 'all'>('all'), [find, setFind] = useState(''), [at, setAt] = useState<Lang>(lang), [editing, setEditing] = useState(false), [page, setPage] = useState(1), [perPage, setPerPage] = useState(25);
  const [text, setText, sendText] = useAutosave(e.invite ?? NONE, invite => change({ invite }));

  const count = (s: State) => people.filter(p => joins(p) && stateOf(p) === s).length, next = people.find(p => joins(p) && stateOf(p) === 'new'), q = toLatinDigits(find.normalize('NFC').toLowerCase().trim());
  const list = people.filter(p => (show === 'all' || joins(p) && stateOf(p) === show) && (!q || saysText(p.data, q) || String(p.sl) === q));
  useEffect(() => { setPage(1); }, [show, q]);
  const totalPages = Math.max(1, Math.ceil(list.length / perPage)), safePage = Math.min(page, totalPages), pageStart = (safePage - 1) * perPage, paged = list.slice(pageStart, pageStart + perPage);
  const address = useAddress(), wishFor = (p: Person) => wish(site, e, 'i', p.code, at), words = (p: Person, link = short.of(wishFor(p).long)) => inviteText(e, p, at, site, text[at] || INVITE[at], link), example = next ?? people[0];
  const subject = sayIn(e.title, at), coming = (p: Person) => short.on && short.of(wishFor(p).long) === wishFor(p).long;

  const mark = async (p: Person, on = true) => { if (Boolean(p.invitedAt) === on && (on || !p.answer)) return; const done = await save(stampPeople(event.id, [p.id], 'invited', on)); if (done) putPeople(done); };
  const copy = async (words: string, done: string) => { await navigator.clipboard.writeText(words); note(done); };
  /** The message with its short link, which is made now when this is the first time. */
  const ready = async (p: Person, use: (words: string) => unknown) => { const link = await address(wishFor(p)); if (link) { await use(words(p, link)); mark(p); } return Boolean(link); };
  const send = async (p: Person) => {
    // Browsers open a new tab only at the moment of the click, so it is opened first and gets its address a second later.
    const tab = short.on && short.of(wishFor(p).long) === wishFor(p).long ? window.open('about:blank', '_blank') : null;
    const sent = await ready(p, text => { const to = whatsApp(p.data.mobile ?? '', text); if (tab && !tab.closed) { tab.opener = null; tab.location.replace(to); } else window.open(to, '_blank', 'noopener'); });
    if (!sent) tab?.close();
  };
  const forGroup = async () => {
    const page = e.page?.on ? await address(wish(site, e, 'e', e.page.code, at)) : '';
    if (page === null) return null;
    const when = [say2(dateParts(e.date)?.full), say2(timeText(e.time))].filter(Boolean).join(', ');
    return [at === 'bn' ? `প্রিয় সবাই,\n${subject} অনুষ্ঠানে আপনাদের আন্তরিক আমন্ত্রণ।` : `Dear all,\nyou are warmly invited to ${subject}.`, when, say2(e.venue), page, say2(e.org)].filter(Boolean).join('\n');
  };
  const say2 = (b?: { en: string; bn: string }) => sayIn(b, at).replace(/\u00a0/g, ' ');

  if (!people.length) return (
    <main className="mx-auto max-w-[52rem] px-4 py-8 sm:px-6">
      <Empty art="invite" title={t('No participants yet', 'এখনো কোনো অংশগ্রহণকারী নেই')}>
        <p className="max-w-prose">{t('Import the participants of this event first. You can then send each of them a personal invitation and follow the replies here.', 'আগে এই অনুষ্ঠানের অংশগ্রহণকারীদের তালিকা আনুন। এরপর প্রত্যেককে ব্যক্তিগত আমন্ত্রণ পাঠিয়ে এখানেই উত্তর দেখতে পারবেন।')}</p>
        <Link className="btn btn-main mt-1" href={`/events/${event.id}`}><Icon name="people" />{t('Go to the people', 'তালিকায় যান')}</Link>
      </Empty>
    </main>
  );

  const tabs: [State | 'all', string, number][] = [['all', t('Everyone', 'সবাই'), people.length], ['new', t('Not invited', 'আমন্ত্রণ বাকি'), count('new')], ['open', t('No reply yet', 'উত্তর আসেনি'), count('open')], ['yes', t('Attending', 'উপস্থিত থাকবেন'), count('yes')], ['no', t('Not attending', 'থাকবেন না'), count('no')]];
  return (
    <main className="mx-auto grid max-w-[92rem] items-start gap-x-6 gap-y-4 px-4 pt-5 pb-16 sm:px-6 lg:grid-cols-[22rem_minmax(0,1fr)]">
      <section className="panel lg:sticky lg:top-4" aria-label={t('The message', 'বার্তা')}>
        <div className="flex items-center justify-between gap-4 border-b border-line px-4.5 py-3">
          <h2>{t('The message', 'বার্তা')}</h2>
          {langs.length > 1 && <Select small hideLabel className="w-28" label={t('Language of the message', 'বার্তার ভাষা')} value={at} onChange={l => setAt(l as Lang)} options={[{ value: 'en', label: 'English' }, { value: 'bn', label: 'বাংলা' }]} />}
        </div>
        <div className="flex flex-col gap-3 px-4.5 py-3.5">
          {editing ? (
            <>
              <textarea className="input text-[0.96rem]" lang={at} rows={11} aria-label={t('Text of the message', 'বার্তার লেখা')} value={text[at] || INVITE[at]} onChange={x => setText({ ...text, [at]: x.target.value })} onBlur={sendText} />
              <div className="flex flex-wrap gap-1.5">{MARKS.map(([k, b]) => <button key={k} type="button" className="chip !min-h-7 !px-2.5 text-[0.86rem]" onClick={() => setText({ ...text, [at]: `${text[at] || INVITE[at]} {{${k}}}` })} title={`{{${k}}}`}><Icon name="plus" size={12} />{say(b)}</button>)}</div>
              <p className="hint">{t('Words in {{ }} are filled in individually for each person.', '{{ }} চিহ্নের লেখা প্রত্যেকের জন্য আলাদাভাবে বসে।')}</p>
              <div className="flex gap-2"><button className="btn btn-sm btn-main" onClick={() => { sendText(); setEditing(false); }}>{t('Done', 'হয়েছে')}</button><button className="btn btn-sm btn-bare" onClick={() => setText({ ...text, [at]: '' })}>{t('Restore default text', 'মূল লেখা ফিরিয়ে আনুন')}</button></div>
            </>
          ) : (
            <>
              <p className="hint">{next ? t(`Next is ${nameOf(next, lang)}, who gets this:`, `এবার ${nameOf(next, lang)}, তিনি পাবেন:`) : t(`This is what ${nameOf(example, lang)} gets:`, `${nameOf(example, lang)} যা পাবেন:`)}</p>
              <p className="rounded-lg border border-line bg-pale px-3.5 py-3 text-[0.95rem] leading-relaxed break-words whitespace-pre-line" lang={at}>{words(example, coming(example) ? `${site}/s/…` : undefined)}</p>
              {coming(example) && <p className="hint -mt-1.5">{t('The short link is made when you send.', 'পাঠানোর সময় ছোট লিংকটি তৈরি হয়।')}</p>}
              {next && <button className="btn btn-main" onClick={() => send(next)}><Icon name="whatsapp" /><span className="truncate">{t(`Send to ${nameOf(next, lang)}`, `${nameOf(next, lang)}-কে পাঠান`)}</span></button>}
              <div className="flex flex-wrap gap-1.5">
                <button className="btn btn-sm" onClick={() => setEditing(true)}><Icon name="edit" />{t('Change the text', 'লেখা বদলান')}</button>
                <a className="btn btn-sm" href={inviteLink('', e, example, at)} target="_blank" rel="noreferrer"><Icon name="view" />{t('See the page', 'পাতাটি দেখুন')}</a>
                <button className="btn btn-sm" onClick={async () => { const text = await forGroup(); if (text) copy(text, t('Text for a group copied', 'গ্রুপের জন্য লেখা কপি হয়েছে')); }}><Icon name="copy" />{t('Text for a group', 'গ্রুপের জন্য লেখা')}</button>
              </div>
            </>
          )}
          {!editing && <ManyLinks list={people.filter(p => joins(p) && stateOf(p) === 'new').map(wishFor)} text={n => t(`${n} invitations have no short link yet. You can make them all now, or let each be made when you send it.`, `${n}টি আমন্ত্রণের ছোট লিংক এখনো হয়নি। এখনই সব তৈরি করতে পারেন, অথবা পাঠানোর সময় একটি একটি করে হবে।`)} action={t('Make them now', 'এখনই তৈরি করুন')} />}
          {local && <p className="flex gap-2 rounded-lg bg-amber-wash px-3 py-2 text-[0.92rem] font-medium text-amber"><Icon name="warn" size={17} className="mt-0.5" />{t('The links open on this computer only. For phones, enter the address of the online site in Settings.', 'লিংকগুলো শুধু এই কম্পিউটারে খুলবে। ফোনের জন্য সেটিংসে অনলাইন সাইটের ঠিকানা দিন।')}</p>}
        </div>
      </section>

      <div className="flex min-w-0 flex-col gap-3">
        <div className="flex min-w-0 flex-wrap items-center gap-2.5">
          <div role="group" aria-label={t('Who to show', 'কাদের দেখাবে')} className="choice max-sm:w-full max-sm:flex-nowrap max-sm:overflow-x-auto max-sm:[scrollbar-width:none]">
            {tabs.map(([v, label, n]) => <button key={v} type="button" aria-pressed={show === v} onClick={() => setShow(v)} className="flex shrink-0 items-center gap-1.5">{label}<span className={`text-[0.88rem] tabular-nums ${show === v ? 'text-white/75' : ''}`}>{digits(n)[lang]}</span></button>)}
          </div>
          <label className="relative min-w-0 flex-1 sm:max-w-64"><span className="sr-only">{t('Search people', 'নাম খুঁজুন')}</span><Icon name="search" size={17} className="pointer-events-none absolute inset-y-0 left-3 my-auto text-soft" /><input type="search" className="input !pl-9" placeholder={t('Search name or mobile', 'নাম বা মোবাইল')} value={find} onChange={x => setFind(x.target.value)} /></label>
        </div>
        {!list.length ? <Empty title={q ? t('No matches found', 'কোনো মিল পাওয়া যায়নি') : t('No entries', 'কোনো নাম নেই')}>{q ? <button className="btn" onClick={() => { setFind(''); setShow('all'); }}>{t('Show everyone', 'সবাইকে দেখান')}</button> : null}</Empty> : (
          <ul className="panel divide-y divide-line">
            {paged.map(p => <Row key={p.id} p={p} participating={joins(p)} withText={use => ready(p, use)} subject={subject} onSend={() => send(p)} onMark={on => mark(p, on)} onCopy={() => ready(p, text => copy(text, t('Message copied', 'বার্তা কপি হয়েছে')))} link={inviteLink('', e, p, at)} />)}
          </ul>
        )}
        {list.length > 0 && <InvitePagination page={safePage} totalPages={totalPages} perPage={perPage} total={list.length} pageStart={pageStart} pageEnd={Math.min(pageStart + perPage, list.length)} onPage={setPage} onPerPage={n => { setPerPage(n); setPage(1); }} />}
      </div>
    </main>
  );
}

function InvitePagination({ page, totalPages, perPage, total, pageStart, pageEnd, onPage, onPerPage }: { page: number; totalPages: number; perPage: number; total: number; pageStart: number; pageEnd: number; onPage: (page: number) => void; onPerPage: (count: number) => void }) {
  const { t, lang } = useApp(), d = (n: number) => digits(n)[lang];
  const pages: (number | '...')[] = [];
  for (let i = 1; i <= totalPages; i++) {
    if (i === 1 || i === totalPages || (i >= page - 1 && i <= page + 1)) pages.push(i);
    else if (pages[pages.length - 1] !== '...') pages.push('...');
  }
  return (
    <nav aria-label={t('Pagination', 'পৃষ্ঠা')} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-white px-3 py-2.5 text-[0.9rem] sm:px-4">
      <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-soft">
        <label className="flex items-center gap-1.5">{t('Rows', 'সারি')}<select className="rounded-lg border border-edge bg-white py-1 pr-6 pl-2 text-[0.88rem] font-medium text-ink" value={perPage} onChange={e => onPerPage(Number(e.target.value))}>{[10, 25, 50, 100].map(n => <option key={n} value={n}>{d(n)}</option>)}</select></label>
        <span className="tabular-nums">{d(pageStart + 1)}–{d(pageEnd)} / {d(total)}</span>
      </div>
      {totalPages > 1 && <div className="flex items-center gap-0.5">
        <button type="button" className="grid size-8 place-items-center rounded-lg hover:bg-pale disabled:opacity-30" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label={t('Previous page', 'আগের পৃষ্ঠা')}><Icon name="back" size={15} /></button>
        {pages.map((n, i) => n === '...' ? <span key={`ellipsis-${i}`} className="px-1 text-soft">…</span> : <button type="button" key={n} onClick={() => onPage(n)} aria-current={n === page ? 'page' : undefined} className={`grid size-8 place-items-center rounded-lg text-[0.88rem] font-medium tabular-nums ${n === page ? 'bg-blue text-white' : 'hover:bg-pale'}`}>{d(n)}</button>)}
        <button type="button" className="grid size-8 place-items-center rounded-lg hover:bg-pale disabled:opacity-30" disabled={page >= totalPages} onClick={() => onPage(page + 1)} aria-label={t('Next page', 'পরের পৃষ্ঠা')}><Icon name="right" size={15} /></button>
      </div>}
    </nav>
  );
}

function Row({ p, participating, withText, subject, link, onSend, onMark, onCopy }: { p: Person; participating: boolean; withText: (use: (text: string) => void) => unknown; subject: string; link: string; onSend: () => void; onMark: (on?: boolean) => void; onCopy: () => void }) {
  const { t, lang } = useApp(), name = nameOf(p, lang) || t('No name', 'নাম নেই'), s = stateOf(p), number = international(p.data.mobile ?? ''), when = useMemo(() => p.invitedAt && dateParts(new Date(Date.parse(p.invitedAt) + 6 * 36e5).toISOString().slice(0, 10)), [p.invitedAt]);
  const look = { new: ['bg-ground text-soft', t('Not invited', 'আমন্ত্রণ বাকি')], open: ['bg-blue-wash text-blue-deep', t('Invited', 'আমন্ত্রিত')], yes: ['bg-green-wash text-green', t('Attending', 'উপস্থিত থাকবেন')], no: ['bg-red-wash text-red', t('Not attending', 'থাকবেন না')] }[s];
  return (
    <li className="grid grid-cols-[2.4rem_minmax(0,1fr)_auto] items-center gap-x-3 px-4 py-2 sm:grid-cols-[2.4rem_minmax(0,1fr)_9rem_auto]">
      <span className="grid size-9 place-items-center overflow-hidden rounded-full bg-blue-tint font-semibold text-blue-deep">{p.photo ? <img src={imageUrl(p.photo.id, true)} alt="" loading="lazy" className="size-full object-cover object-[50%_25%]" /> : [...name.replace(/^(md|mst|mrs?|মোঃ|মো:|মোছাঃ)\.?\s+/i, '')][0]?.toUpperCase()}</span>
      <span className="flex min-w-0 flex-col leading-snug"><span className="truncate font-semibold">{name}</span><span className="hint tabular-nums">{p.data.mobile ? digits(p.data.mobile)[lang] : p.data.email || t('No mobile number', 'মোবাইল নম্বর নেই')}</span></span>
      <span className="flex flex-col items-start gap-0.5 max-sm:col-start-2 max-sm:row-start-2 max-sm:flex-row max-sm:items-center max-sm:gap-2"><span className={`tag ${participating ? look[0] : 'bg-ground text-soft'}`}>{participating ? look[1] : t('Not participating', 'অংশ নিচ্ছেন না')}</span>{participating && when && <span className="hint text-[0.84rem]">{t(`sent ${+when.d.en} ${when.mon.en}`, `${when.d.bn} ${when.mon.bn} পাঠানো`)}</span>}</span>
      {participating && <span className="joined justify-self-end max-sm:row-start-1">
        <button type="button" onClick={onSend} aria-label={t(`Invite ${name} on WhatsApp`, `${name}-কে হোয়াটসঅ্যাপে আমন্ত্রণ`)} title={number ? undefined : t('No mobile number: choose the person in WhatsApp', 'মোবাইল নম্বর নেই: হোয়াটসঅ্যাপে মানুষটিকে বেছে নিন')}><Icon name="whatsapp" /><span className="max-sm:sr-only">WhatsApp</span></button>
        <Menu bare name={t('More ways', 'আরও উপায়')} className="" label={<svg width="16" height="16" viewBox="0 0 20 20" fill="currentColor" aria-hidden><circle cx="4.5" cy="10" r="1.7" /><circle cx="10" cy="10" r="1.7" /><circle cx="15.5" cy="10" r="1.7" /></svg>}>
          <MenuItem icon="mail" onClick={() => withText(text => { location.href = `mailto:${p.data.email ?? ''}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`; })}>{t('Email', 'ইমেইল')}</MenuItem>
          <MenuItem icon="chat" onClick={() => withText(text => { location.href = `sms:${number ? `+${number}` : ''}?&body=${encodeURIComponent(text)}`; })}>{t('Text message', 'এসএমএস')}</MenuItem>
          <MenuItem icon="copy" onClick={onCopy}>{t('Copy the message', 'বার্তা কপি করুন')}</MenuItem>
          <MenuItem icon="view" onClick={() => window.open(link, '_blank', 'noopener')}>{t('See the invitation', 'আমন্ত্রণটি দেখুন')}</MenuItem>
          {p.invitedAt ? <MenuItem icon="close" onClick={() => onMark(false)}>{t('Mark as not invited', 'আমন্ত্রণ বাকি হিসেবে লিখুন')}</MenuItem> : <MenuItem icon="check" onClick={() => onMark()}>{t('Mark as invited', 'আমন্ত্রিত হিসেবে লিখুন')}</MenuItem>}
        </Menu>
      </span>}
    </li>
  );
}
