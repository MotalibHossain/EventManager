import { signOut } from '@/client/api';
import { forget, go, Link, usePathname } from '@/client/router';
import { Logo, useSite } from '@/client/site';
import { said } from '@/lib/site';
import type { User } from '@/lib/api';
import { SaveState, useApp } from './app';
import { Icon, Menu, MenuItem } from './ui';

export const leave = async () => { await signOut().catch(() => {}); forget(); location.assign('/'); };

/** Two short words, on the login pages and in the menu of the account. It is gone when the website has one language only. */
export function LangSwitch({ className = '' }: { className?: string }) {
  const { lang, setLang, t } = useApp(), { langs } = useSite();
  if (langs.length < 2) return null;
  return (
    <div role="group" aria-label={t('Language', 'ভাষা')} className={`tongue ${className}`}>
      {(['en', 'bn'] as const).map(l => <button key={l} type="button" lang={l} aria-pressed={lang === l} onClick={() => setLang(l)} aria-label={l === 'en' ? 'English' : 'বাংলা'}>{l === 'en' ? 'EN' : 'বাংলা'}</button>)}
    </div>
  );
}

/** The same on every page: the logo on the left, settings and account on the right. Tabs belong to an event only. */
export function TopBar({ user }: { user: User }) {
  const { t, lang } = useApp(), path = usePathname(), site = useSite();
  if (path.endsWith('/edit')) return null; // the card editor needs the whole screen
  const on = (...starts: string[]) => (starts.some(s => path.startsWith(s)) ? 'page' : undefined);
  return (
    <header className="bg-ocean text-white">
      <div className="mx-auto flex min-h-14 max-w-[92rem] items-center gap-1 px-4 sm:px-6">
        <Link href="/events" className="mr-auto rounded-lg py-1.5" aria-label={`${said(site.name, lang)}, ${t('all events', 'সব অনুষ্ঠান')}`}><Logo lang={lang} dark className="h-8 max-sm:h-7" /></Link>
        <div className="mr-2 max-sm:hidden"><SaveState dark /></div>
        <Link href="/settings" aria-current={on('/settings', '/designs')} aria-label={t('Settings', 'সেটিংস')} className="btn btn-dark max-md:w-10 max-md:px-0"><Icon name="settings" /><span className="max-md:hidden">{t('Settings', 'সেটিংস')}</span></Link>
        <Menu bare name={t('Your account', 'আপনার অ্যাকাউন্ট')} className="btn btn-icon btn-dark" label={<span className="grid size-8 place-items-center rounded-full bg-aqua text-[0.95rem] font-bold text-ink">{[...user.name][0]?.toUpperCase()}</span>}>
          <p className="px-2.5 pt-1.5 font-semibold">{user.name}</p><p className="hint px-2.5">{user.email}</p><p className="hint px-2.5 pb-1.5">{user.space !== user.name && user.space}</p>
          {site.langs.length > 1 && <div className="my-1 flex items-center justify-between gap-4 border-y border-line px-2.5 py-1.5" onClick={e => e.stopPropagation()}><span className="text-[0.96rem] font-medium">{t('Language', 'ভাষা')}</span><LangSwitch /></div>}
          <MenuItem icon="person" onClick={() => go('/account')}>{t('My account', 'আমার অ্যাকাউন্ট')}</MenuItem>
          {user.admin && <MenuItem icon="shield" onClick={() => go('/settings?part=accounts')}>{t('Website settings', 'ওয়েবসাইট সেটিংস')}</MenuItem>}
          <MenuItem icon="back" onClick={leave}>{t('Log out', 'লগ আউট')}</MenuItem>
        </Menu>
      </div>
    </header>
  );
}
