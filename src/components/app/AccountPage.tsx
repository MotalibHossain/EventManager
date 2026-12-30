import { useState } from 'react';
import { newPassword, removeMe, saveName, signOutOthers } from '@/client/api';
import { forget } from '@/client/router';
import type { User } from '@/lib/api';
import { pass } from '@/lib/passkey';
import { useApp } from './app';
import { PasswordField } from './Entry';
import { Parts, type Part } from './SharedForms';
import { Back, Dialog, Fact, TextField } from './ui';

export function AccountPage({ user, onChange }: { user: User; onChange: () => Promise<unknown> }) {
  const { t, save, note, lang } = useApp(), [name, setName] = useState(user.name), [old, setOld] = useState(''), [fresh, setFresh] = useState(''), [leaving, setLeaving] = useState(false), [word, setWord] = useState('');
  const parts: Part[] = [
    {
      id: 'name', icon: 'person', title: t('Name and email', 'নাম ও ইমেইল'),
      show: () => (user.admin ? (
        <>
          <dl className="facts"><Fact label={t('Name', 'নাম')}><span className="block px-[0.6rem] py-1 font-semibold">{user.name}</span></Fact><Fact label={t('Email', 'ইমেইল')}><span className="block px-[0.6rem] py-1">{user.email}</span></Fact></dl>
          <p className="max-w-prose rounded-xl bg-aqua-wash px-4 py-3">{t('You are the super admin. Your name, email and password come from the .env file of the website, so they are changed there: ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD.', 'আপনি সুপার অ্যাডমিন। আপনার নাম, ইমেইল ও পাসওয়ার্ড ওয়েবসাইটের .env ফাইল থেকে আসে, তাই সেখানেই বদলাতে হয়: ADMIN_NAME, ADMIN_EMAIL ও ADMIN_PASSWORD।')}</p>
        </>
      ) : (
        <form className="flex max-w-md flex-col gap-4 pt-1" onSubmit={async e => { e.preventDefault(); if ((await save(saveName(name))) !== undefined) { await onChange(); note(t('Name saved', 'নাম সংরক্ষিত হয়েছে')); } }}>
          <TextField label={t('Your name', 'আপনার নাম')} value={name} onChange={setName} required autoComplete="name" />
          <div className="flex flex-col gap-0.5"><span className="label">{t('Email', 'ইমেইল')}</span><span>{user.email}</span><span className="hint">{user.verified ? t('Confirmed. A forgotten password can be renewed with it.', 'নিশ্চিত করা আছে। পাসওয়ার্ড ভুলে গেলে এটি দিয়ে নতুন নেওয়া যাবে।') : t('Not confirmed yet', 'এখনো নিশ্চিত করা হয়নি')}</span></div>
          <button className="btn self-start" disabled={!name.trim() || name.trim() === user.name}>{t('Save name', 'নাম সংরক্ষণ করুন')}</button>
        </form>
      )),
    },
    ...(user.admin ? [] : [{
      id: 'password', icon: 'lock', title: t('Password', 'পাসওয়ার্ড'), hint: t('All other devices are logged out when it changes.', 'বদলালে অন্য সব ডিভাইস লগ আউট হয়ে যায়।'),
      show: () => (
        <form className="flex max-w-md flex-col gap-4 pt-1" onSubmit={async e => { e.preventDefault(); if ((await save(Promise.all([pass(user.email, old), pass(user.email, fresh)]).then(([a, b]) => newPassword(a, b, lang)))) !== undefined) { setOld(''); setFresh(''); note(t('Password changed', 'পাসওয়ার্ড বদলানো হয়েছে')); } }}>
          <input type="email" hidden readOnly autoComplete="username" value={user.email} />
          <PasswordField label={t('Present password', 'বর্তমান পাসওয়ার্ড')} value={old} onChange={setOld} />
          <PasswordField label={t('New password', 'নতুন পাসওয়ার্ড')} value={fresh} onChange={setFresh} fresh hint={t('At least 8 characters', 'অন্তত ৮টি অক্ষর')} />
          <button className="btn btn-main self-start" disabled={!old || fresh.length < 8}>{t('Change password', 'পাসওয়ার্ড বদলান')}</button>
        </form>
      ),
    } satisfies Part]),
    { id: 'devices', icon: 'shield', title: t('Other devices', 'অন্য ডিভাইস'), hint: t('End the sessions on phones and computers you no longer use.', 'যে ফোন বা কম্পিউটার আর ব্যবহার করেন না সেগুলোর সেশন বন্ধ করুন।'), show: () => <button className="btn mt-1 self-start" onClick={async () => { const n = await save(signOutOthers()); if (n !== undefined) note(n ? t(`Logged out on ${n} other devices`, `অন্য ${n}টি ডিভাইসে লগ আউট হয়েছে`) : t('No other device was logged in', 'অন্য কোনো ডিভাইসে লগ ইন ছিল না')); }}>{t('Log out everywhere else', 'অন্য সব জায়গায় লগ আউট করুন')}</button> },
    ...(user.admin ? [] : [{
      id: 'remove', icon: 'trash', title: t('Remove my account', 'আমার অ্যাকাউন্ট মুছুন'),
      show: () => (
        <>
          <p className="max-w-prose pt-1">{user.role === 'owner'
            ? t('If you are the only owner, all events, members, cards and photos of your organisation are removed too, for good. Download a backup under Settings first.', 'আপনি একমাত্র মালিক হলে আপনার সংগঠনের সব অনুষ্ঠান, সদস্য, কার্ড ও ছবিও চিরতরে মুছে যাবে। আগে সেটিংস থেকে ব্যাকআপ নামিয়ে নিন।')
            : t('You can no longer log in. The events of the organisation stay.', 'আপনি আর লগ ইন করতে পারবেন না। সংগঠনের অনুষ্ঠানগুলো থেকে যাবে।')}</p>
          <button className="btn btn-red self-start" onClick={() => { setWord(''); setLeaving(true); }}>{t('Remove my account', 'আমার অ্যাকাউন্ট মুছুন')}</button>
        </>
      ),
    } satisfies Part]),
  ];
  return (
    <main className="mx-auto flex max-w-[60rem] flex-col gap-4 px-4 pt-3 pb-16 sm:px-6">
      <div className="flex flex-col gap-1"><Back href="/events">{t('All events', 'সব অনুষ্ঠান')}</Back><h1>{t('My account', 'আমার অ্যাকাউন্ট')}</h1></div>
      <Parts name={t('My account', 'আমার অ্যাকাউন্ট')} parts={parts} />
      {leaving && (
        <Dialog size="s" title={t('Delete your account permanently?', 'অ্যাকাউন্ট স্থায়ীভাবে মুছবেন?')} onClose={() => setLeaving(false)} onSubmit={async () => { if ((await save(pass(user.email, word).then(removeMe))) !== undefined) { forget(); location.assign('/'); } }}
          foot={<><button type="button" className="btn" onClick={() => setLeaving(false)}>{t('No, go back', 'না, ফিরে যান')}</button><button className="btn border-red bg-red text-white hover:!border-red hover:!bg-[#8f1d17] hover:!text-white">{t('Yes, remove', 'হ্যাঁ, মুছুন')}</button></>}>
          <p>{t('This cannot be undone. Enter your password to continue.', 'এটি আর ফেরানো যাবে না। এগোতে পাসওয়ার্ড লিখুন।')}</p>
          <PasswordField label={t('Password', 'পাসওয়ার্ড')} value={word} onChange={setWord} autoFocus />
        </Dialog>
      )}
    </main>
  );
}
