'use client';
import { useMemo } from 'react';
import { api } from '@/client/api';
import { homeOf } from '@/client/library';
import { useLoad, usePathname } from '@/client/router';
import { newEvent } from '@/lib/defaults';
import { bi, today } from '@/lib/text';
import { AccountPage } from './AccountPage';
import { useApp } from './app';
import { Forgot, Login, Reset, SignUp, Verify } from './Entry';
import { EventList } from './EventList';
import { Library, LibraryEditor } from './Library';
import { NotFound, Title, Trouble, useMe, useUser, Wait } from './Portal';
import { SettingsPage } from './SettingsPage';

// One component for each page of src/app/(portal). An event has a file of its own: EventScreen.tsx.

export function LoginScreen() { const { t } = useApp(), { me, again } = useMe(); return <><Title>{t('Log in', 'লগ ইন')}</Title><Login me={me} onIn={again} /></>; }
export function SignUpScreen() { const { t } = useApp(), { me, again } = useMe(); return <><Title>{t('Create account', 'অ্যাকাউন্ট খুলুন')}</Title><SignUp me={me} onIn={again} /></>; }
export function ForgotScreen() { const { t } = useApp(); return <><Title>{t('Forgot password', 'পাসওয়ার্ড ভুলে গেছি')}</Title><Forgot /></>; }
export function ResetScreen() { const { t } = useApp(), { again } = useMe(); return <><Title>{t('New password', 'নতুন পাসওয়ার্ড')}</Title><Reset onIn={again} /></>; }
export function VerifyScreen() { const { t } = useApp(), { me, again } = useMe(); return <><Title>{t('Confirm email', 'ইমেইল নিশ্চিত করুন')}</Title><Verify me={me} onIn={again} /></>; }
export function AccountScreen() { const { t } = useApp(), { again } = useMe(); return <><Title>{t('My account', 'আমার অ্যাকাউন্ট')}</Title><AccountPage user={useUser()} onChange={again} /></>; }

/** The list of events, the card designs and the settings come with one question, so moving between them takes no time. */
function useHome() {
  const { data, error, retry } = useLoad('home', () => api.home()), home = useMemo(() => data && homeOf(data), [data]);
  return { home, wait: error ? <Trouble error={error} retry={retry} inside /> : <Wait inside /> };
}
type Home = NonNullable<ReturnType<typeof useHome>['home']>;

export function EventsScreen() {
  const { t } = useApp(), { home, wait } = useHome();
  return <><Title>{t('Events', 'অনুষ্ঠান')}</Title>{home ? <EventList events={home.events} designs={home.designs} settings={home.settings} today={today()} /> : wait}</>;
}
export function SettingsScreen() {
  const { t } = useApp(), user = useUser(), { home, wait } = useHome();
  return <><Title>{t('Settings', 'সেটিংস')}</Title>{home ? <SettingsPage initial={home.settings} user={user} /> : wait}</>;
}

/** Designs are shown with the newest event, or with a made-up one. */
const shownWith = ({ events, settings }: Home) => events[0]?.data ?? { ...newEvent(settings), title: bi('Sample event', 'নমুনা অনুষ্ঠান'), date: today(), time: '10:00', venue: bi('Community Hall', 'কমিউনিটি হল') };
export function DesignsScreen() {
  const { t } = useApp(), { home, wait } = useHome();
  return <><Title>{t('Card designs', 'কার্ডের নকশা')}</Title>{home ? <Library designs={home.designs} edited={home.edited} settings={home.settings} event={shownWith(home)} /> : wait}</>;
}
export function DesignScreen() {
  // The number of the design comes from the address: the file of this page is the same for all of them.
  const { t } = useApp(), [, , id] = usePathname().split('/'), { home, wait } = useHome(), design = home?.designs.find(d => d.id === id);
  if (home && !design) return <NotFound />;
  return <><Title>{t('Card designs', 'কার্ডের নকশা')}</Title>{home && design ? <LibraryEditor key={id} design={design} settings={home.settings} event={shownWith(home)} /> : wait}</>;
}
