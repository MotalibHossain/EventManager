import { useEffect, useMemo, useState } from 'react';
import { askVerify, forgot, reset, resetInfo, signIn, signUp, verify } from '@/client/api';
import { forget, go, Link, useSearchParams } from '@/client/router';
import type { Me, Result } from '@/lib/api';
import { pass } from '@/lib/passkey';
import { Logo, useSite } from '@/client/site';
import { drawn } from '@/lib/site';
import { useApp } from './app';
import { LangSwitch } from './TopBar';
import { Field, Icon, TextField } from './ui';

// The pages for somebody who is not logged in: log in, make an account, and get back in after forgetting the password.

function Shell({ title, sub, children, foot }: { title: string; sub?: React.ReactNode; children?: React.ReactNode; foot?: React.ReactNode }) {
  const { lang, t } = useApp();
  return (
    <div className="grid min-h-dvh bg-white lg:grid-cols-[minmax(30rem,1fr)_minmax(0,1.25fr)]">
      <div className="flex flex-col">
        <header className="flex items-center justify-between gap-4 px-5 pt-5 sm:px-10 lg:pt-7">
          <Link href={t('/', '/bn/')} className="rounded-lg"><Logo lang={lang} /></Link>
          <LangSwitch />
        </header>
        <main className="mx-auto flex w-full max-w-[25rem] flex-1 flex-col justify-center gap-5 px-5 py-9 sm:px-0">
          <div className="flex flex-col gap-1.5"><h1 className="text-[2rem] leading-tight">{title}</h1>{sub && <p className="text-soft">{sub}</p>}</div>
          {children}
          {foot && <p className="border-t border-line pt-4">{foot}</p>}
        </main>
        <Hall className="h-60 w-full lg:hidden" at="50% 20%" />
      </div>
      <Hall className="sticky top-0 h-dvh w-full max-lg:hidden" at="50% 100%" />
    </div>
  );
}
/** A speaker at the desk of EventManager in front of a full hall. `at` is the part that stays in sight. */
const Hall = ({ className, at }: { className: string; at: string }) => <img src={drawn(useSite(), '/art/hall.svg')} alt="" width="900" height="1000" className={`bg-ocean object-cover ${className}`} style={{ objectPosition: at }} />;

/** A password that can be looked at while typing, so nobody locks themselves out with a slip. */
export function PasswordField({ label, value, onChange, hint, fresh, autoFocus, side }: { label: string; value: string; onChange: (v: string) => void; hint?: string; /** A new password, so the browser offers to make one. */ fresh?: boolean; autoFocus?: boolean; side?: React.ReactNode }) {
  const { t } = useApp(), [open, setOpen] = useState(false);
  return (
    <Field label={label} hint={hint} side={side}>
      {id => (
        <div className="relative">
          <input id={id} type={open ? 'text' : 'password'} className="input !pr-11" value={value} onChange={e => onChange(e.target.value)} required autoFocus={autoFocus} minLength={fresh ? 8 : undefined} maxLength={200} autoComplete={fresh ? 'new-password' : 'current-password'} autoCapitalize="none" spellCheck={false} />
          <button type="button" className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-r-[0.55rem] text-soft hover:text-ink" aria-label={open ? t('Hide the password', 'পাসওয়ার্ড লুকান') : t('Show the password', 'পাসওয়ার্ড দেখুন')} aria-pressed={open} onClick={() => setOpen(!open)}><Icon name={open ? 'hide' : 'view'} size={18} /></button>
        </div>
      )}
    </Field>
  );
}

/** Sends a form once, and says what went wrong in the language of the page. */
function useSend() {
  const { say, t } = useApp(), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const send = async <T,>(work: Promise<Result<T>>, then: (data: T) => void) => {
    setBusy(true); setError('');
    const r = await work.catch(() => null);
    if (r?.ok) then(r.data); else setError(r ? say(r.error) : t('No connection. Check the internet and try again.', 'সংযোগ নেই। ইন্টারনেট দেখে আবার চেষ্টা করুন।'));
    setBusy(false);
  };
  return { busy, error, send };
}
const Trouble = ({ text }: { text: string }) => (text ? <p role="alert" className="flex gap-2.5 rounded-lg bg-red-wash px-3.5 py-2.5 font-medium text-red"><Icon name="warn" size={19} className="mt-0.5" />{text}</p> : null);

/** Where to go after logging in. Only addresses of this website count. */
function useNext() {
  const next = useSearchParams().get('next') ?? '';
  return next === 'new' ? '/events?new=1' : /^\/(?!\/)[\w\-/?=&.%]*$/.test(next) ? next : '/events';
}
const carry = (path: string, next: string) => (next === '/events' ? path : `${path}?next=${next === '/events?new=1' ? 'new' : encodeURIComponent(next)}`);

export function Login({ me, onIn }: { me: Me; onIn: () => Promise<unknown> }) {
  const { t } = useApp(), next = useNext(), { busy, error, send } = useSend(), [email, setEmail] = useState(''), [password, setPassword] = useState('');
  return (
    <Shell title={t('Log in', 'লগ ইন')} foot={me.signups && <>{t('No account yet?', 'অ্যাকাউন্ট নেই?')} <Link className="link" href={carry('/signup', next)}>{t('Create a free account', 'বিনামূল্যে অ্যাকাউন্ট খুলুন')}</Link></>}>
      <form className="flex flex-col gap-4" onSubmit={e => { e.preventDefault(); send(pass(email, password).then(p => signIn(email, p)), async () => { forget(); await onIn(); go(next, true); }); }}>
        <TextField label={t('Email', 'ইমেইল')} type="email" value={email} onChange={setEmail} required autoFocus autoComplete="username" />
        <PasswordField label={t('Password', 'পাসওয়ার্ড')} value={password} onChange={setPassword} side={<Link className="link text-[0.9rem]" href="/forgot">{t('Forgot password?', 'পাসওয়ার্ড ভুলে গেছেন?')}</Link>} />
        <Trouble text={error} />
        <button className="btn btn-main" disabled={busy}>{busy ? t('Logging in…', 'লগ ইন হচ্ছে…') : t('Log in', 'লগ ইন করুন')}</button>
      </form>
    </Shell>
  );
}

export function SignUp({ me, onIn }: { me: Me; onIn: () => Promise<unknown> }) {
  const { t, lang } = useApp(), next = useNext(), { busy, error, send } = useSend(), [club, setClub] = useState(''), [name, setName] = useState(''), [email, setEmail] = useState(''), [password, setPassword] = useState(''), [trap, setTrap] = useState('');
  const foot = <>{t('Already have an account?', 'আগেই অ্যাকাউন্ট আছে?')} <Link className="link" href={carry('/login', next)}>{t('Log in', 'লগ ইন করুন')}</Link></>;
  if (!me.signups) return <Shell title={t('New accounts are closed', 'নতুন অ্যাকাউন্ট খোলা বন্ধ')} sub={t('Please contact the administrator of this website to request an account.', 'অ্যাকাউন্টের জন্য এই ওয়েবসাইটের প্রশাসকের সঙ্গে যোগাযোগ করুন।')} foot={foot} />;
  return (
    <Shell title={t('Create your account', 'অ্যাকাউন্ট খুলুন')} sub={t('Free of charge. Your members’ data stays in your own account and is not visible to other organisations.', 'সম্পূর্ণ বিনামূল্যে। সদস্যদের তথ্য আপনার নিজস্ব অ্যাকাউন্টে থাকে, অন্য কোনো সংগঠন তা দেখতে পারে না।')} foot={foot}>
      <form className="flex flex-col gap-4" onSubmit={e => { e.preventDefault(); send(pass(email, password).then(p => signUp({ name, email, pass: p, club, lang, trap })), async () => { forget(); await onIn(); go(next, true); }); }}>
        <TextField label={t('Your organisation', 'আপনার সংগঠন')} value={club} onChange={setClub} required autoFocus autoComplete="organization" placeholder={t('For example: Green Valley Alumni Club', 'যেমন: সবুজ সংঘ')} hint={t('Printed on the cards. You can change it later.', 'কার্ডে ছাপা হবে। পরে বদলানো যাবে।')} />
        <TextField label={t('Your name', 'আপনার নাম')} value={name} onChange={setName} required autoComplete="name" />
        <TextField label={t('Email', 'ইমেইল')} type="email" value={email} onChange={setEmail} required autoComplete="username" />
        <PasswordField label={t('Password', 'পাসওয়ার্ড')} value={password} onChange={setPassword} fresh hint={t('At least 8 characters. A phrase of three words is easy to remember.', 'অন্তত ৮টি অক্ষর। তিনটি শব্দের একটি বাক্যাংশ সহজে মনে থাকে।')} />
        <div className="absolute -left-[200vw]" aria-hidden="true"><label>Website<input tabIndex={-1} autoComplete="off" value={trap} onChange={e => setTrap(e.target.value)} /></label></div>
        <Trouble text={error} />
        <button className="btn btn-main" disabled={busy}>{busy ? t('Creating…', 'তৈরি হচ্ছে…') : t('Create account', 'অ্যাকাউন্ট খুলুন')}</button>
        <p className="hint">{t('By creating an account you accept the ', 'অ্যাকাউন্ট খুললে আপনি ')}<a className="link" href={t('/terms', '/bn/terms')} target="_blank" rel="noreferrer">{t('Terms of use', 'ব্যবহারের শর্তাবলি')}</a>{t(' and confirm that you have read the ', ' মেনে নিচ্ছেন এবং ')}<a className="link" href={t('/privacy', '/bn/privacy')} target="_blank" rel="noreferrer">{t('Privacy policy', 'গোপনীয়তা নীতি')}</a>{t('.', ' পড়েছেন বলে নিশ্চিত করছেন।')}</p>
      </form>
    </Shell>
  );
}

export function Forgot() {
  const { t, lang } = useApp(), { busy, error, send } = useSend(), [email, setEmail] = useState(''), [done, setDone] = useState<{ mail: boolean } | null>(null);
  const foot = <Link className="link" href="/login">{t('Back to log in', 'লগ ইন পাতায় ফিরুন')}</Link>;
  if (done) return (
    <Shell title={done.mail ? t('Check your email', 'আপনার ইমেইল দেখুন') : t('Your request has been recorded', 'আপনার অনুরোধ গ্রহণ করা হয়েছে')} foot={foot}>
      {done.mail ? (
        <div className="flex flex-col gap-3">
          <p>{t(`If ${email} has an account, a link for a new password is on its way. It works for one hour.`, `${email} ঠিকানায় অ্যাকাউন্ট থাকলে নতুন পাসওয়ার্ডের লিংক পাঠানো হয়েছে। লিংকটি এক ঘণ্টা কাজ করবে।`)}</p>
          <p className="text-soft">{t('If nothing arrives within a few minutes, please check the spam folder.', 'কয়েক মিনিটের মধ্যে না এলে স্প্যাম ফোল্ডারও দেখুন।')}</p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <p>{t('Email is not set up on this website yet. If this address has an account, the administrator can now see your request and will send you a link.', 'এই ওয়েবসাইটে ইমেইল এখনো চালু হয়নি। এই ঠিকানায় অ্যাকাউন্ট থাকলে প্রশাসক আপনার অনুরোধ দেখতে পাচ্ছেন এবং আপনাকে একটি লিংক পাঠাবেন।')}</p>
          <p className="text-soft">{t('The owner of your organisation’s account can also set a new password for you, under Settings, “Your team”.', 'আপনার সংগঠনের অ্যাকাউন্টের মালিকও সেটিংসের “আপনার দল” থেকে নতুন পাসওয়ার্ড দিতে পারেন।')}</p>
        </div>
      )}
    </Shell>
  );
  return (
    <Shell title={t('Forgot your password?', 'পাসওয়ার্ড ভুলে গেছেন?')} sub={t('Enter the email address of your account to receive a link for a new password.', 'নতুন পাসওয়ার্ডের লিংক পেতে আপনার অ্যাকাউন্টের ইমেইল লিখুন।')} foot={foot}>
      <form className="flex flex-col gap-4" onSubmit={e => { e.preventDefault(); send(forgot(email, lang), setDone); }}>
        <TextField label={t('Email', 'ইমেইল')} type="email" value={email} onChange={setEmail} required autoFocus autoComplete="username" />
        <Trouble text={error} />
        <button className="btn btn-main" disabled={busy}>{busy ? t('Sending…', 'পাঠানো হচ্ছে…') : t('Send the link', 'লিংক পাঠান')}</button>
      </form>
    </Shell>
  );
}

/** Opened from the link in the email. */
export function Reset({ onIn }: { onIn: () => Promise<unknown> }) {
  const { t, lang, say } = useApp(), key = useSearchParams().get('k') ?? '', { busy, error, send } = useSend(), [password, setPassword] = useState(''), [who, setWho] = useState<{ name: string; email: string } | null>(null), [old, setOld] = useState('');
  useEffect(() => { resetInfo(key).then(r => (r.ok ? setWho(r.data) : setOld(say(r.error))), () => setOld(t('No connection. Check the internet and try again.', 'সংযোগ নেই। ইন্টারনেট দেখে আবার চেষ্টা করুন।'))); }, [key, say, t]);
  if (old) return <Shell title={t('This link is not valid', 'লিংকটি কার্যকর নয়')} sub={old} foot={<Link className="link" href="/forgot">{t('Ask for a new link', 'নতুন লিংক চান')}</Link>} />;
  return (
    <Shell title={t('Choose a new password', 'নতুন পাসওয়ার্ড দিন')} sub={who ? t(`For ${who.email}`, `${who.email}-এর জন্য`) : ' '}>
      <form className="flex flex-col gap-4" onSubmit={e => { e.preventDefault(); send(pass(who!.email, password).then(p => reset(key, p, lang)), async () => { forget(); await onIn(); go('/events', true); }); }}>
        <input type="email" hidden readOnly autoComplete="username" value={who?.email ?? ''} />
        <PasswordField label={t('New password', 'নতুন পাসওয়ার্ড')} value={password} onChange={setPassword} fresh autoFocus hint={t('At least 8 characters. All other devices are logged out.', 'অন্তত ৮টি অক্ষর। অন্য সব ডিভাইস লগ আউট হয়ে যাবে।')} />
        <Trouble text={error} />
        <button className="btn btn-main" disabled={busy || !who}>{busy ? t('Saving…', 'সংরক্ষণ হচ্ছে…') : t('Save and log in', 'সংরক্ষণ করে লগ ইন করুন')}</button>
      </form>
    </Shell>
  );
}

/** Opened from the email after signing up. */
export function Verify({ me, onIn }: { me: Me; onIn: () => Promise<unknown> }) {
  const { t, say } = useApp(), key = useSearchParams().get('k') ?? '', [state, setState] = useState<{ ok?: string; bad?: string }>({}), done = useMemo(() => verify(key), [key]);
  useEffect(() => { done.then(r => { if (r.ok) { setState({ ok: r.data.email }); onIn(); } else setState({ bad: say(r.error) }); }, () => setState({ bad: t('No connection. Check the internet and try again.', 'সংযোগ নেই। ইন্টারনেট দেখে আবার চেষ্টা করুন।') })); }, [done, onIn, say, t]);
  const on = me.user ? <Link className="btn btn-main self-start" href="/events">{t('Go to my events', 'আমার অনুষ্ঠানে যান')}</Link> : <Link className="btn btn-main self-start" href="/login">{t('Log in', 'লগ ইন করুন')}</Link>;
  if (state.bad) return <Shell title={t('This link is not valid', 'লিংকটি কার্যকর নয়')} sub={state.bad}>{on}</Shell>;
  if (state.ok) return <Shell title={t('Your email is confirmed', 'আপনার ইমেইল নিশ্চিত হয়েছে')} sub={t(`${state.ok} can now be used to get a new password.`, `এখন ${state.ok} দিয়ে নতুন পাসওয়ার্ড নেওয়া যাবে।`)}>{on}</Shell>;
  return <Shell title={t('One moment', 'একটু অপেক্ষা করুন')} />;
}

/** A line under the top bar until the email address is confirmed. */
export function ConfirmEmail({ email }: { email: string }) {
  const { t, save, note, lang } = useApp(), [sent, setSent] = useState(false);
  return (
    <div className="bg-aqua-wash text-ink">
      <p className="mx-auto flex max-w-[92rem] flex-wrap items-center gap-x-4 gap-y-1 px-4 py-1.5 text-[0.95rem] sm:px-6">
        <span>{t(`Please confirm your email: we sent a link to ${email}. It is your way back in if you forget the password.`, `আপনার ইমেইল নিশ্চিত করুন: ${email} ঠিকানায় একটি লিংক পাঠানো হয়েছে। পাসওয়ার্ড ভুলে গেলে এটিই কাজে লাগবে।`)}</span>
        {!sent && <button className="link" onClick={async () => { if ((await save(askVerify(lang))) !== undefined) { setSent(true); note(t('Sent again', 'আবার পাঠানো হয়েছে')); } }}>{t('Send it again', 'আবার পাঠান')}</button>}
      </p>
    </div>
  );
}
