'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { api, onLoggedOut } from '@/client/api';
import { early } from '@/client/early';
import { forget, go, Link, Navigator, take, usePathname } from '@/client/router';
import { SiteHead, useSite } from '@/client/site';
import { said } from '@/lib/site';
import type { Bi } from '@/cards/types';
import type { Me, Result, User } from '@/lib/api';
import { AppProvider, useApp } from './app';
import { ConfirmEmail } from './Entry';
import { TopBar } from './TopBar';

// The frame around every page of the app (src/app/(portal)/layout.tsx). It asks once who is logged in, keeps the app closed for
// everybody else, and stays where it is while the pages inside change.

/** Who was here last in this tab. When it is somebody else now, nothing that was kept may be shown to them. */
let last: string | null | undefined;

type Who = { me: Me; /** Ask again who is logged in. */ again: () => Promise<Result<Me>> };
const Context = createContext<Who | null>(null);
export const useMe = () => useContext(Context)!;
/** The person who is logged in. Only for pages that nobody else can open. */
export const useUser = () => useMe().me.user as User;

const none = () => () => {};
export function Portal({ children }: { children: React.ReactNode }) {
  // Language, login and settings are known in the browser only, so the file that Next.js makes holds nothing but the ring.
  const here = useSyncExternalStore(none, () => true, () => false);
  return <><SiteHead />{here ? <AppProvider><Navigator /><Door>{children}</Door></AppProvider> : <Ring />}</>;
}

/** Who may see what. */
const MINE = ['app', 'events', 'designs', 'settings', 'account', 'admin'], LINKS = ['forgot', 'reset', 'verify'];
function Door({ children }: { children: React.ReactNode }) {
  const [, first] = usePathname().split('/'), path = usePathname(), [me, setMe] = useState<Me | null>(null), [error, setError] = useState<Bi | null>(null);
  const again = useCallback(async (asked?: Promise<Result<Me>>) => {
    const r = await (asked ?? api.me());
    if (!r.ok) { setError(r.error); return r; }
    const now = r.data.user?.email ?? null;
    if (last !== undefined && last !== now) forget();
    last = now; setMe(r.data);
    return r;
  }, []);
  // What the opened address needs is asked for at once, not only after the answer to "who is it?".
  const start = useCallback(() => { setError(null); early(location.pathname); again(take<Me>('me')).catch(() => setError({ en: 'No connection. Check the internet.', bn: 'সংযোগ নেই। ইন্টারনেট দেখুন।' })); }, [again]);
  useEffect(start, [start]);
  // The login has ended, for example because the password was changed elsewhere: back to the login, and afterwards to this page.
  useEffect(() => { onLoggedOut.run = () => { forget(); setMe(m => m && { ...m, user: null }); }; }, []);

  const inside = Boolean(me?.user), mine = MINE.includes(first), entry = ['login', 'signup'].includes(first);
  useEffect(() => {
    if (!me) return;
    if (!inside && mine) go(`/login?next=${encodeURIComponent(location.pathname + location.search)}`, true);
    else if (inside && entry) go(new URLSearchParams(location.search).get('next') === 'new' ? '/events?new=1' : '/events', true);
  }, [me, inside, mine, entry]);

  const who = useMemo(() => me && { me, again: () => again() }, [me, again]);
  if (error) return <Trouble error={error} retry={start} />;
  if (!who || !me || (inside ? entry : mine)) return <Wait />;
  if (!me.user || LINKS.includes(first)) return <Context value={who}>{children}</Context>;
  return (
    <Context value={who}>
      <TopBar user={me.user} />
      {me.mail && !me.user.verified && !path.endsWith('/edit') && <ConfirmEmail email={me.user.email} />}
      {children}
    </Context>
  );
}

/** The words in the tab of the browser. */
export function Title({ children }: { children?: string }) {
  const { lang } = useApp(), name = said(useSite().name, lang);
  return <title>{children ? `${children} - ${name}` : name}</title>;
}

const Ring = ({ inside, label }: { inside?: boolean; label?: string }) => <div className={`wait grid place-items-center ${inside ? 'min-h-[60vh]' : 'min-h-dvh'}`} role="status" aria-label={label}><span className="wait-ring" /></div>;
/** Shown only when something takes longer than a moment. */
export function Wait({ inside }: { inside?: boolean }) { const { t } = useApp(); return <Ring inside={inside} label={t('Loading', 'লোড হচ্ছে')} />; }

export function Trouble({ error, retry, inside }: { error: Bi; retry: () => void; inside?: boolean }) {
  const { t, say } = useApp();
  return <main className={`mx-auto flex max-w-md flex-col justify-center gap-4 px-6 ${inside ? 'min-h-[60vh]' : 'min-h-dvh'}`}><h1>{t('This page could not be opened', 'পাতাটি খোলা যায়নি')}</h1><p>{say(error)}</p><button className="btn btn-main self-start" onClick={retry}>{t('Try again', 'আবার চেষ্টা করুন')}</button></main>;
}

export function NotFound() {
  const { t } = useApp(), out = !useMe().me.user;
  return (
    <main className={`mx-auto flex max-w-md flex-col justify-center gap-4 px-6 ${out ? 'min-h-dvh' : 'min-h-[60vh]'}`}>
      <Title>{t('Not found', 'পাওয়া যায়নি')}</Title>
      <h1>{t('This page does not exist', 'পাতাটি নেই')}</h1>
      <p>{out ? t('The address may contain a typing error.', 'ঠিকানায় টাইপের ভুল থাকতে পারে।') : t('It may have been removed, or it belongs to another account.', 'এটি মুছে ফেলা হয়ে থাকতে পারে, বা অন্য অ্যাকাউন্টের।')}</p>
      {out ? <Link className="btn btn-main self-start" href={t('/', '/bn/')}>{t('Go to the home page', 'প্রথম পাতায় যান')}</Link> : <Link className="btn btn-main self-start" href="/events">{t('All events', 'সব অনুষ্ঠান')}</Link>}
    </main>
  );
}

/** An address of earlier versions leads to the page of today. */
export function Moved({ to }: { to: string }) { useEffect(() => go(to, true), [to]); return <Wait inside />; }
