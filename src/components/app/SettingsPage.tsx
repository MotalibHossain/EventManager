import dynamic from 'next/dynamic';
import { Link, useRouter } from '@/client/router';
import { useEffect, useRef, useState } from 'react';
import { addMate, listTeam, mateAccess, noLine, removeMate, roomOf, saveSettings } from '@/client/api';
import { makeBackup, restoreBackup } from '@/lib/backup';
import type { Mate, User } from '@/lib/api';
import { download, fileName } from '@/lib/photos';
import { pass } from '@/lib/passkey';
import type { Settings, Word } from '@/lib/types';
import { useApp, useAutosave } from './app';
import { PasswordField } from './Entry';
import { Wait } from './Portal';
import { FieldsForm, OrgForm, Parts, PassTypesForm, SignersForm, type Part } from './SharedForms';
import { Back, Choice, Dialog, Icon, IconButton, Progress, TextFact, TextField, Tick } from './ui';

/** The settings of the website come with a file of their own, which only the super admin fetches. */
const Website = dynamic(() => import('./WebsiteSettings').then(m => m.WebsiteSettings), { loading: () => <Wait inside /> });

export function SettingsPage({ initial, user }: { initial: Settings; user: User }) {
  const { t, keep } = useApp(), [s, setS] = useState(initial);
  const send = async (patch: Partial<Settings>) => { setS(x => ({ ...x, ...patch })); await keep(() => saveSettings(patch)); };
  const parts: Part[] = [
    { id: 'club', ...(user.admin ? { group: t('Your organisation', 'আপনার সংগঠন') } : {}), icon: 'people', title: t('Organisation', 'সংগঠন'), hint: t('Used as the default for new events. Existing events keep their own texts.', 'নতুন অনুষ্ঠানে এগুলো ব্যবহৃত হয়। আগের অনুষ্ঠানের লেখা বদলায় না।'), show: () => <OrgForm value={s} send={send} /> },
    { id: 'signatures', icon: 'edit', title: t('Signatures', 'স্বাক্ষর'), hint: t('Printed on the back of the cards.', 'কার্ডের পেছনে ছাপা হয়।'), show: () => <SignersForm value={s} send={send} /> },
    { id: 'passes', icon: 'award', title: t('Pass types', 'পাসের ধরন'), hint: t('Each type has its own colour, so staff at the entrance recognise it at once.', 'প্রতিটি ধরনের আলাদা রং, যাতে প্রবেশপথে সহজেই চেনা যায়।'), show: () => <PassTypesForm value={s} send={send} /> },
    { id: 'people', icon: 'person', title: t('Details of people', 'ব্যক্তিগত তথ্য'), hint: t('The details recorded for each person, in the list, the forms and on the cards.', 'প্রত্যেকের যেসব তথ্য রাখা হয়: তালিকা, ফর্ম ও কার্ডে।'), show: () => <FieldsForm value={s} send={send} /> },
    {
      id: 'words', icon: 'list', title: t('Word list', 'শব্দের তালিকা'), hint: t('Terms in both languages. They are used to print departments and districts in Bangla and to correct spelling during the Excel import.', 'দুই ভাষার শব্দ। কার্ডে বিভাগ ও জেলা বাংলায় ছাপতে এবং এক্সেল আনার সময় বানান ঠিক করতে ব্যবহৃত হয়।'),
      show: () => <><Words title={t('Departments', 'বিভাগ')} value={s.departments} send={departments => send({ departments })} /><Words title={t('Districts', 'জেলা')} value={s.districts} send={districts => send({ districts })} /><Words title={t('Other words', 'অন্যান্য শব্দ')} value={s.words} send={words => send({ words })} /></>,
    },
    { id: 'designs', icon: 'palette', title: t('Card designs', 'কার্ডের নকশা'), hint: t('Adapt a design for future events or create your own.', 'ভবিষ্যতের অনুষ্ঠানের জন্য নকশা বদলান বা নিজের নকশা তৈরি করুন।'), show: () => <Link href="/designs" className="btn mt-1 self-start"><Icon name="palette" />{t('Open the card designs', 'কার্ডের নকশা খুলুন')}</Link> },
    { id: 'address', icon: 'link', title: t('Website address', 'ওয়েবসাইটের ঠিকানা'), hint: t('Used in the QR codes and the invitations.', 'কিউআর কোড ও আমন্ত্রণে ব্যবহৃত হয়।'), show: () => <div className="facts"><TextFact label={t('Online address', 'অনলাইন ঠিকানা')} placeholder="https://" value={s.publicUrl} send={v => send({ publicUrl: v.trim().replace(/\/+$/, '') })} hint={t('Leave empty when you print from the online site. Fill it in when you print from a computer.', 'অনলাইন সাইট থেকে প্রিন্ট করলে ফাঁকা রাখুন। কম্পিউটার থেকে প্রিন্ট করলে ঠিকানা দিন।')} />
      <div className="pt-3"><Tick label={t('Short links with the name of my organisation', 'আমার সংগঠনের নামসহ ছোট লিংক')} hint={t('Links look like is.gd/YourClub_code. The free service is.gd makes them and learns the address behind each link, but no names or numbers.', 'লিংক দেখাবে is.gd/YourClub_code এর মতো। বিনা মূল্যের is.gd সেবা এগুলো তৈরি করে। তারা লিংকের পেছনের ঠিকানা জানে, কিন্তু নাম বা নম্বর নয়।')} checked={s.shortLinks !== false} onChange={shortLinks => send({ shortLinks })} /></div></div> },
    { id: 'team', icon: 'addperson', title: t('Your team', 'আপনার দল'), hint: t('All team members work on the same events, each with a separate login.', 'দলের সবাই একই অনুষ্ঠানে কাজ করেন, প্রত্যেকের আলাদা লগ ইন থাকে।'), show: () => <Team user={user} /> },
    ...(user.role === 'owner' ? [{ id: 'backup', icon: 'download', title: t('Backup', 'ব্যাকআপ'), hint: t('One file with all events, people, photos, designs and settings. Login accounts are not included.', 'সব অনুষ্ঠান, নামের তালিকা, ছবি, নকশা ও সেটিংস এক ফাইলে। লগ ইন অ্যাকাউন্ট এতে থাকে না।'), show: () => <><BackupPart club={s.orgShort.en || s.orgShort.bn || s.org.en || s.org.bn} /><Room /></> } satisfies Part] : []),
  ];
  return (
    <main className={`mx-auto flex ${user.admin ? 'max-w-[84rem]' : 'max-w-[68rem]'} flex-col gap-4 px-4 pt-3 pb-16 sm:px-6`}>
      <div className="flex flex-col gap-1"><Back href="/events">{t('All events', 'সব অনুষ্ঠান')}</Back><h1>{t('Settings', 'সেটিংস')}</h1></div>
      {user.admin ? <Website parts={parts} /> : <Parts name={t('Settings', 'সেটিংস')} parts={parts} />}
    </main>
  );
}

function Words({ title, value, send }: { title: string; value: Word[]; send: (w: Word[]) => Promise<unknown> }) {
  const { t } = useApp(), [list, setList] = useAutosave(value, send), put = (i: number, w: Partial<Word>) => setList(list.map((x, n) => (n === i ? { ...x, ...w } : x)));
  return (
    <details className="group/words border-t border-line py-1.5 first:border-0">
      <summary className="flex min-h-8 items-center gap-2 font-semibold"><Icon name="right" size={15} className="text-soft transition-transform group-open/words:rotate-90" />{title} <span className="hint font-normal">{list.length}</span></summary>
      <div className="mt-2 mb-2 flex flex-col gap-1.5">
        <div className="hint grid grid-cols-[1fr_1fr_1.2fr_2.4rem] gap-2"><span>English</span><span>বাংলা</span><span>{t('Other spellings, with commas', 'অন্য বানান, কমা দিয়ে')}</span></div>
        {list.map((w, i) => (
          <div key={i} className="grid grid-cols-[1fr_1fr_1.2fr_2.4rem] gap-2">
            <input className="input input-sm" lang="en" aria-label={t('English', 'ইংরেজি')} value={w.en} onChange={e => put(i, { en: e.target.value })} />
            <input className="input input-sm" lang="bn" aria-label={t('Bangla', 'বাংলা')} value={w.bn} onChange={e => put(i, { bn: e.target.value })} />
            <input className="input input-sm" aria-label={t('Other spellings', 'অন্য বানান')} defaultValue={w.also?.join(', ') ?? ''} onBlur={e => { const also = e.target.value.split(',').map(x => x.trim()).filter(Boolean); if (also.join() !== (w.also ?? []).join()) put(i, { also }); }} />
            <IconButton icon="trash" tone="red" data-tip={t('Remove', 'মুছুন')} label={t(`Remove ${w.en}`, `${w.bn} মুছুন`)} onClick={() => setList(list.filter((_, n) => n !== i))} />
          </div>
        ))}
        <button className="btn btn-sm mt-1 self-start" onClick={() => setList([...list, { en: '', bn: '' }])}>{t('Add a word', 'শব্দ যোগ করুন')}</button>
      </div>
    </details>
  );
}

function Team({ user }: { user: User }) {
  const { t, save, note, ask } = useApp(), owner = user.role === 'owner';
  const [list, setList] = useState<Mate[]>([{ ...user, seen: null }]), [adding, setAdding] = useState(false), [changing, setChanging] = useState<Mate | null>(null);
  const [name, setName] = useState(''), [email, setEmail] = useState(''), [password, setPassword] = useState(''), [role, setRole] = useState<Mate['role']>('editor');
  useEffect(() => { listTeam().then(r => r.ok && setList(r.data)).catch(() => {}); }, []);
  return (
    <>
      <ul className="divide-y divide-line">
        {list.map(u => (
          <li key={u.id} className="flex flex-wrap items-center gap-2.5 py-2">
            <span className="min-w-0 flex-1"><span className="block font-semibold">{u.name}{u.id === user.id && <span className="hint font-normal"> {t('(you)', '(আপনি)')}</span>}</span><span className="hint block truncate">{u.email}</span></span>
            <span className="tag bg-ground text-soft">{u.role === 'owner' ? t('Owner', 'মালিক') : t('Editor', 'সম্পাদক')}</span>
            {u.id === user.id ? <Link className="btn btn-sm" href="/account">{t('My account', 'আমার অ্যাকাউন্ট')}</Link> : owner && <>
              <button className="btn btn-sm" onClick={() => { setPassword(''); setChanging(u); }}>{t('New password', 'নতুন পাসওয়ার্ড')}</button>
              <button className="btn btn-sm btn-bare btn-red" onClick={async () => { if (await ask(t(`Remove the account of ${u.name}?`, `${u.name}-এর অ্যাকাউন্ট মুছবেন?`), t('Yes, remove', 'হ্যাঁ, মুছুন'), { text: t('They can no longer log in. Events, people and cards stay.', 'তিনি আর লগ ইন করতে পারবেন না। অনুষ্ঠান, নামের তালিকা ও কার্ড থেকে যাবে।'), red: true }) && (await save(removeMate(u.id))) !== undefined) setList(list.filter(x => x.id !== u.id)); }}>{t('Remove', 'মুছুন')}</button>
            </>}
          </li>
        ))}
      </ul>
      {owner ? <button className="btn btn-sm self-start" onClick={() => { setName(''); setEmail(''); setPassword(''); setRole('editor'); setAdding(true); }}><Icon name="addperson" size={18} />{t('Add a team member', 'দলে সদস্য যোগ করুন')}</button> : <p className="hint">{t('Only the owner can add or remove accounts.', 'শুধু মালিক অ্যাকাউন্ট যোগ বা বাদ দিতে পারেন।')}</p>}
      {adding && (
        <Dialog title={t('Add a team member', 'দলে সদস্য যোগ করুন')} onClose={() => setAdding(false)} ask={!!(name || email)} onSubmit={async () => { const u = await save(pass(email, password).then(p => addMate({ name, email, pass: p, role }))); if (u) { setList([...list, u]); setAdding(false); note(t(`${u.name} can log in now`, `${u.name} এখন লগ ইন করতে পারবেন`)); } }}
          foot={<><button type="button" className="btn" onClick={() => setAdding(false)}>{t('Cancel', 'বাতিল')}</button><button className="btn btn-main">{t('Add', 'যোগ করুন')}</button></>}>
          <TextField label={t('Name', 'নাম')} value={name} onChange={setName} required autoFocus autoComplete="off" />
          <TextField label={t('Email', 'ইমেইল')} type="email" value={email} onChange={setEmail} required autoComplete="off" />
          <PasswordField label={t('First password', 'প্রথম পাসওয়ার্ড')} value={password} onChange={setPassword} fresh hint={t('At least 8 characters. Pass it on in person. It can be changed under “My account”.', 'অন্তত ৮টি অক্ষর। সরাসরি জানান। “আমার অ্যাকাউন্ট” থেকে এটি বদলানো যায়।')} />
          <Choice label={t('Permissions', 'অনুমতি')} small value={role} onChange={setRole} options={[{ value: 'editor', label: t('Work on events', 'অনুষ্ঠানে কাজ') }, { value: 'owner', label: t('Full access, including accounts and backup', 'অ্যাকাউন্ট ও ব্যাকআপসহ সবকিছু') }]} />
        </Dialog>
      )}
      {changing && (
        <Dialog title={t(`New password for ${changing.name}`, `${changing.name}-এর নতুন পাসওয়ার্ড`)} onClose={() => setChanging(null)} ask={!!password} onSubmit={async () => { if ((await save(pass(changing.email, password).then(p => mateAccess(changing.id, p)))) !== undefined) { setChanging(null); note(t('Password changed. Their other devices were logged out.', 'পাসওয়ার্ড বদলেছে। তাঁর অন্য ডিভাইস লগ আউট হয়েছে।')); } }}
          foot={<><button type="button" className="btn" onClick={() => setChanging(null)}>{t('Cancel', 'বাতিল')}</button><button className="btn btn-main">{t('Change password', 'পাসওয়ার্ড বদলান')}</button></>}>
          <PasswordField label={t('New password', 'নতুন পাসওয়ার্ড')} value={password} onChange={setPassword} fresh autoFocus hint={t('At least 8 characters', 'অন্তত ৮টি অক্ষর')} />
        </Dialog>
      )}
    </>
  );
}

function BackupPart({ club }: { club: string }) {
  const { t, note } = useApp(), router = useRouter(), pick = useRef<HTMLInputElement>(null), [work, setWork] = useState<{ done: number; total: number; text: string } | null>(null), [file, setFile] = useState<File | null>(null);
  const run = async (text: string, job: (r: (done: number, total: number) => void) => Promise<void>) => {
    setWork({ done: 0, total: 1, text });
    try { await job((done, total) => setWork({ done, total, text })); } catch (e) { note(noLine(e) ? t('This stopped because the connection broke. Try again.', 'সংযোগ কেটে যাওয়ায় থেমে গেছে। আবার চেষ্টা করুন।') : t(`This did not work: ${(e as Error).message}`, `কাজটি হয়নি: ${(e as Error).message}`), { bad: true }); }
    setWork(null);
  };
  return (
    <>
      <p className="max-w-prose">{t('Download a backup after each event and store it safely, as it contains personal data. The same file can move everything to another account.', 'প্রতিটি অনুষ্ঠানের পর ব্যাকআপ নামিয়ে নিরাপদে রাখুন, কারণ এতে ব্যক্তিগত তথ্য থাকে। একই ফাইলে সবকিছু অন্য অ্যাকাউন্টেও নেওয়া যায়।')}</p>
      {work ? <Progress done={work.done} total={work.total} text={work.text} /> : (
        <div className="flex flex-wrap gap-2">
          <button className="btn btn-main" onClick={() => run(t('Preparing the backup', 'ব্যাকআপ তৈরি হচ্ছে'), async r => download(`${fileName(club || 'EventManager')} backup ${new Date().toISOString().slice(0, 10)}.zip`, await makeBackup(r)))}>{t('Download a backup', 'ব্যাকআপ নামান')}</button>
          <button className="btn" onClick={() => pick.current!.click()}>{t('Restore a backup', 'ব্যাকআপ ফিরিয়ে আনুন')}</button>
        </div>
      )}
      <input ref={pick} type="file" accept=".zip" hidden onChange={e => { setFile(e.target.files?.[0] ?? null); e.target.value = ''; }} />
      {file && (
        <Dialog title={t('Restore this backup?', 'এই ব্যাকআপ ফিরিয়ে আনবেন?')} onClose={() => setFile(null)} foot={<><button className="btn" onClick={() => setFile(null)}>{t('Cancel', 'বাতিল')}</button>
          <button className="btn btn-main" onClick={() => { const f = file; setFile(null); run(t('Restoring the backup', 'ব্যাকআপ ফিরিয়ে আনা হচ্ছে'), async r => { const n = await restoreBackup(f, r); note(t(`Restored: ${n.events} events, ${n.people} people, ${n.pictures} pictures`, `ফিরে এসেছে: ${n.events}টি অনুষ্ঠান, ${n.people} জন, ${n.pictures}টি ছবি`)); router.push('/events'); router.refresh(); }); }}>{t('Restore', 'ফিরিয়ে আনুন')}</button></>}>
          <p>{t(`Events, people and designs in “${file.name}” replace the same ones here, and the settings are replaced. Anything that is not in the file stays.`, `“${file.name}”-এর অনুষ্ঠান, নামের তালিকা ও নকশা এখানকার একই জিনিসের জায়গায় বসবে, সেটিংসও বদলাবে। ফাইলে নেই এমন সবকিছু থেকে যাবে।`)}</p>
        </Dialog>
      )}
    </>
  );
}

/** How much of the room for pictures is taken. */
function Room() {
  const { t } = useApp(), [r, setR] = useState<{ used: number; mb: number } | null>(null);
  useEffect(() => { roomOf().then(x => x.ok && setR(x.data)).catch(() => {}); }, []);
  if (!r) return null;
  const used = r.used / 1048576, part = Math.min(100, (used / r.mb) * 100);
  return (
    <div className="mt-1 flex flex-col gap-1.5 border-t border-line pt-3">
      <p className="hint">{t(`Pictures take ${used.toFixed(1)} of your ${r.mb} MB. Removed photos free their room again after a while.`, `ছবি নিয়েছে আপনার ${r.mb} MB-এর মধ্যে ${used.toFixed(1)} MB। মুছে ফেলা ছবির জায়গা কিছুদিন পর আবার খালি হয়।`)}</p>
      <div className="h-1.5 max-w-sm overflow-hidden rounded-full bg-line"><div className={`h-full rounded-full ${part > 85 ? 'bg-red' : 'bg-blue'}`} style={{ width: `${Math.max(1, part)}%` }} /></div>
    </div>
  );
}
