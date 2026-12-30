import { useDeferredValue, useMemo, useState } from 'react';
import { adminHome, adminLink, adminMailTest, adminPause, adminRemove, adminRoom, adminSignups } from '@/client/api';
import { refresh, useLoad } from '@/client/router';
import type { Account, AdminHome } from '@/lib/api';
import { digits } from '@/lib/text';
import { useApp } from './app';
import { Dialog, Empty, Icon, Menu, MenuItem, TextField } from './ui';

const LIMIT = 500; // MB that a free database of Cloudflare holds
const mb = (n: number) => { const v = n / 1048576; return v >= 100 ? String(Math.round(v)) : v.toFixed(1); };
const many = (n: number) => n.toLocaleString('en-GB');
const PAGE = 50;

/** Who uses the website, and how much of the free room is taken. Never the members of anybody's club. */
export function Accounts() {
  const { data, error, retry } = useLoad('admin', () => adminHome()), { say, t } = useApp();
  if (data) return <AccountList home={data} />;
  return error ? <p className="flex items-center gap-3 py-2">{say(error)} <button className="btn btn-sm" onClick={retry}>{t('Try again', 'আবার চেষ্টা করুন')}</button></p> : <div className="wait grid min-h-40 place-items-center" role="status" aria-label={t('Loading', 'লোড হচ্ছে')}><span className="wait-ring" /></div>;
}
function AccountList({ home }: { home: AdminHome }) {
  const { t, lang, save, note, ask } = useApp(), [find, setFind] = useState(''), wanted = useDeferredValue(find).trim().toLowerCase(), [room, setRoom] = useState(PAGE), [link, setLink] = useState<{ a: Account; url: string } | null>(null), [sizing, setSizing] = useState<Account | null>(null), [size, setSize] = useState('');
  const list = useMemo(() => home.accounts.filter(a => !wanted || [a.name, a.email, a.club].some(x => x.toLowerCase().includes(wanted))), [home.accounts, wanted]);
  const day = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : t('Never', 'কখনো না')), num = (n: number) => digits(n)[lang];
  const used = home.database / 1048576, asked = home.accounts.filter(a => a.asked).length;

  const pause = async (a: Account) => {
    if (!a.blocked && !(await ask(t(`Pause the account of ${a.name}?`, `${a.name}-এর অ্যাকাউন্ট বন্ধ রাখবেন?`), t('Yes, pause', 'হ্যাঁ, বন্ধ রাখুন'), { text: t('They are logged out and cannot log in. Nothing is removed.', 'তিনি লগ আউট হয়ে যাবেন, লগ ইন করতে পারবেন না। কিছু মুছবে না।') }))) return;
    if ((await save(adminPause(a.id, !a.blocked))) !== undefined) refresh();
  };
  const remove = async (a: Account) => {
    if (!(await ask(t(`Remove “${a.club}” for good?`, `“${a.club}” চিরতরে মুছবেন?`), t('Yes, remove everything', 'হ্যাঁ, সব মুছুন'), { red: true, text: t(`Its ${many(a.events)} events, ${many(a.people)} people, photos and all its accounts are removed and cannot be brought back.`, `এর ${many(a.events)}টি অনুষ্ঠান, ${many(a.people)} জনের তথ্য, ছবি ও সব অ্যাকাউন্ট মুছে যাবে, আর ফেরানো যাবে না।`) }))) return;
    if ((await save(adminRemove(a.space))) !== undefined) { note(t('Removed', 'মুছে ফেলা হয়েছে')); refresh(); }
  };
  const makeLink = async (a: Account) => { const url = await save(adminLink(a.id)); if (url) { setLink({ a, url }); refresh(); } };

  return (
    <div className="flex flex-col gap-5 pt-2">
      <section className="grid gap-3 lg:grid-cols-[1.35fr_1fr_1fr]">
        <div className="flex flex-col gap-2 rounded-xl bg-pale px-4 py-3.5">
          <h3>{t('Database', 'ডাটাবেস')}</h3>
          <p><strong className="text-[1.5rem] tracking-tight">{num(Number(used.toFixed(1)))} MB</strong> <span className="text-soft">{t(`of the ${LIMIT} MB that are free`, `বিনামূল্যের ${LIMIT} MB-এর মধ্যে`)}</span></p>
          <div className="h-2.5 overflow-hidden rounded-full bg-blue-wash" role="img" aria-label={t(`${Math.round((used / LIMIT) * 100)}% used`, `${Math.round((used / LIMIT) * 100)}% ব্যবহৃত`)}><div className={`h-full rounded-full ${used > LIMIT * 0.8 ? 'bg-red' : 'bg-aqua'}`} style={{ width: `${Math.max(1, Math.min(100, (used / LIMIT) * 100))}%` }} /></div>
          <p className="hint">{t(`${many(home.clubs)} organisations, ${many(home.events)} events and ${many(home.people)} people. Pictures take ${mb(home.pictures)}\u00a0MB.`, `${many(home.clubs)}টি সংগঠন, ${many(home.events)}টি অনুষ্ঠান ও ${many(home.people)} জন। ছবির জায়গা ${mb(home.pictures)}\u00a0MB।`)}</p>
        </div>
        <div className="flex flex-col gap-2 rounded-xl bg-pale px-4 py-3.5">
          <h3>{t('New accounts', 'নতুন অ্যাকাউন্ট')}</h3>
          <p>{home.signups ? t('Open. Anyone can create an account.', 'চালু আছে। যে কেউ অ্যাকাউন্ট খুলতে পারেন।') : t('Closed. Only existing accounts can log in.', 'বন্ধ আছে। শুধু বর্তমান অ্যাকাউন্টগুলো লগ ইন করতে পারে।')}</p>
          <button className="btn btn-sm mt-auto self-start" onClick={async () => { if ((await save(adminSignups(!home.signups))) !== undefined) refresh(); }}>{home.signups ? t('Close sign-up', 'অ্যাকাউন্ট খোলা বন্ধ করুন') : t('Open sign-up', 'অ্যাকাউন্ট খোলা চালু করুন')}</button>
        </div>
        <div className="flex flex-col gap-2 rounded-xl bg-pale px-4 py-3.5">
          <h3>{t('Emails', 'ইমেইল')}</h3>
          <p>{home.mail ? t('Active. Password links are sent by email.', 'চালু আছে। পাসওয়ার্ডের লিংক ইমেইলে যায়।') : t('Not set up. Until then, password links have to be sent by hand. The setup is described in README.md under “Email for forgotten passwords”.', 'এখনো চালু হয়নি। ততদিন পাসওয়ার্ডের লিংক হাতে পাঠাতে হবে। নিয়ম README.md-এর “Email for forgotten passwords” অংশে আছে।')}</p>
          {home.mail && <button className="btn btn-sm mt-auto self-start" onClick={async () => { const to = await save(adminMailTest()); if (to) note(t(`Sent to ${to}`, `${to} ঠিকানায় পাঠানো হয়েছে`)); }}>{t('Send me a test', 'পরীক্ষামূলক ইমেইল পাঠান')}</button>}
        </div>
      </section>

      {asked > 0 && <p className="flex items-center gap-2.5 rounded-xl bg-amber-wash px-5 py-3.5 font-medium text-amber"><Icon name="lock" />{t(`${asked} people need a new password. Send each a link: they stand first in the list.`, `${asked} জনের নতুন পাসওয়ার্ড দরকার। প্রত্যেককে লিংক পাঠান: তালিকার শুরুতে আছেন।`)}</p>}

      <section className="flex flex-col gap-3.5" aria-label={t('Accounts', 'অ্যাকাউন্ট')}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2>{t('Accounts', 'অ্যাকাউন্ট')} <span className="font-semibold text-soft">{num(home.accounts.length)}</span></h2>
          <label className="relative w-full sm:w-80"><span className="sr-only">{t('Search accounts', 'অ্যাকাউন্ট খুঁজুন')}</span><Icon name="search" className="pointer-events-none absolute top-3 left-3.5 text-soft" /><input type="search" className="input !pl-11" placeholder={t('Name, email or organisation', 'নাম, ইমেইল বা সংগঠন')} value={find} onChange={e => { setFind(e.target.value); setRoom(PAGE); }} /></label>
        </div>
        {list.length ? (
          <ul className="panel divide-y divide-line">
            {list.slice(0, room).map(a => (
              <li key={a.id} className={`grid items-center gap-x-6 gap-y-2 px-4 py-3 xl:grid-cols-[1.3fr_1.2fr_9.5rem_12.5rem] ${a.blocked ? 'bg-pale' : ''}`}>
                <div className="min-w-0"><p className="flex flex-wrap items-center gap-2 font-semibold">{a.name}{a.asked && <span className="tag bg-amber-wash text-amber">{t('Needs a new password', 'নতুন পাসওয়ার্ড দরকার')}</span>}{a.blocked && <span className="tag bg-red-wash text-red">{t('Paused', 'বন্ধ রাখা')}</span>}{a.id === 'super' && <span className="tag bg-aqua-wash text-ink">{t('You', 'আপনি')}</span>}</p><p className="hint truncate">{a.email}{home.mail && !a.verified && ` ${t('(not confirmed)', '(নিশ্চিত নয়)')}`}</p></div>
                <div className="min-w-0"><p className="truncate font-medium">{a.club}</p><p className="hint">{t(`${many(a.events)} events, ${many(a.people)} people, ${mb(a.used)} of ${a.mb} MB`, `${many(a.events)}টি অনুষ্ঠান, ${many(a.people)} জন, ${a.mb} MB-এর মধ্যে ${mb(a.used)}`)}</p></div>
                <div className="hint"><p>{t('Since', 'শুরু')} {day(a.made)}</p><p>{t('Last here', 'শেষ দেখা')} {day(a.seen)}</p></div>
                {a.id === 'super' ? <span /> : (
                  <div className="flex items-center gap-2 has-[[aria-expanded=true]]:z-30 lg:justify-end">
                    <button className="btn btn-sm" onClick={() => makeLink(a)}><Icon name="link" size={16} />{t('Password link', 'পাসওয়ার্ড লিংক')}</button>
                    <Menu bare name={t(`More for ${a.name}`, `${a.name}: আরও`)} className="btn btn-sm btn-icon btn-bare" label={<svg width="18" height="18" viewBox="0 0 20 20" fill="currentColor" aria-hidden><circle cx="4.5" cy="10" r="1.7" /><circle cx="10" cy="10" r="1.7" /><circle cx="15.5" cy="10" r="1.7" /></svg>}>
                      <MenuItem icon="pause" onClick={() => pause(a)}>{a.blocked ? t('Let them log in again', 'আবার লগ ইন করতে দিন') : t('Pause this account', 'এই অ্যাকাউন্ট বন্ধ রাখুন')}</MenuItem>
                      <MenuItem icon="photo" onClick={() => { setSize(String(a.mb)); setSizing(a); }}>{t('Room for pictures', 'ছবির জায়গা')}</MenuItem>
                      <MenuItem icon="trash" red onClick={() => remove(a)}>{t('Remove the organisation', 'সংগঠনটি মুছুন')}</MenuItem>
                    </Menu>
                  </div>
                )}
              </li>
            ))}
          </ul>
        ) : <Empty title={t('No account matches', 'কোনো অ্যাকাউন্ট মেলেনি')} />}
        {list.length > room && <button className="btn self-center" onClick={() => setRoom(room + PAGE)}>{t(`Show more (${list.length - room})`, `আরও দেখুন (${list.length - room})`)}</button>}
      </section>

      {link && (
        <Dialog title={t(`Link for ${link.a.name}`, `${link.a.name}-এর জন্য লিংক`)} onClose={() => setLink(null)} foot={<><button className="btn" onClick={() => setLink(null)}>{t('Close', 'বন্ধ করুন')}</button><button className="btn btn-main" onClick={async () => { await navigator.clipboard.writeText(link.url); note(t('Link copied', 'লিংক কপি হয়েছে')); }}><Icon name="copy" size={18} />{t('Copy the link', 'লিংক কপি করুন')}</button></>}>
          <p>{t(`Send this to ${link.a.email} yourself. It opens a page to choose a new password, works for one hour and only once.`, `এটি নিজে ${link.a.email} ঠিকানায় পাঠান। এতে নতুন পাসওয়ার্ড দেওয়ার পাতা খোলে, এক ঘণ্টা ও একবারই কাজ করে।`)}</p>
          <input className="input" readOnly value={link.url} aria-label={t('Link', 'লিংক')} onFocus={e => e.target.select()} />
          <p className="hint">{t('Anyone with this link can access the account. Please make sure that the request came from this person.', 'লিংকটি যার কাছে থাকবে সে অ্যাকাউন্টে ঢুকতে পারবে। আগে নিশ্চিত হোন যে অনুরোধটি এই ব্যক্তির।')}</p>
        </Dialog>
      )}
      {sizing && (
        <Dialog size="s" title={t('Room for pictures', 'ছবির জায়গা')} sub={sizing.club} onClose={() => setSizing(null)} onSubmit={async () => { if ((await save(adminRoom(sizing.space, Number(size)))) !== undefined) { setSizing(null); refresh(); } }} foot={<><button type="button" className="btn" onClick={() => setSizing(null)}>{t('Cancel', 'বাতিল')}</button><button className="btn btn-main">{t('Save', 'সংরক্ষণ')}</button></>}>
          <TextField label={t('Megabytes (MB)', 'মেগাবাইট (MB)')} type="number" min={1} max={450} value={size} onChange={setSize} required hint={t(`Usually ${home.room} MB, about ${Math.round(home.room * 6)} photos of members.`, `সাধারণত ${home.room} MB, সদস্যদের প্রায় ${Math.round(home.room * 6)}টি ছবি।`)} />
        </Dialog>
      )}
    </div>
  );
}
