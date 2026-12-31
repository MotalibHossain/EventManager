'use client';
import dynamic from 'next/dynamic';
import { useEffect, useMemo } from 'react';
import { api } from '@/client/api';
import { bundleOf } from '@/client/library';
import { go, useLoad, usePathname } from '@/client/router';
import { useApp } from './app';
import { EventProvider } from './event';
import { EventHeader } from './EventHeader';
import { People } from './People';
import { Title, Trouble, Wait } from './Portal';

// The larger tabs are fetched after the first one stands there, so an event opens fast.
const FILES = {
  invite: () => import('./Invite').then(m => m.Invite), cards: () => import('./Cards').then(m => m.Cards), schedule: () => import('./Schedule').then(m => m.Schedule),
  money: () => import('./Money').then(m => m.Money), details: () => import('./Details').then(m => m.Details), edit: () => import('./CardEditor').then(m => m.CardEditor),
  registration: () => import('./Registration').then(m => m.Registration),
};
const loading = () => <Wait inside />;
const PARTS: Record<string, React.ComponentType> = {
  '': People, invite: dynamic(FILES.invite, { loading }), cards: dynamic(FILES.cards, { loading }), schedule: dynamic(FILES.schedule, { loading }),
  money: dynamic(FILES.money, { loading }), details: dynamic(FILES.details, { loading }), edit: dynamic(FILES.edit, { loading }),
  registration: dynamic(FILES.registration, { loading }),
};

/** One event with its tabs: /events/<number>/<tab>. Everything about it is loaded once, so changing the tab takes no time. */
export function EventScreen() { const [, , id, part] = usePathname().split('/'); return <OneEvent key={id} id={id} part={part} />; }

function OneEvent({ id, part = '' }: { id: string; part?: string }) {
  const { say, t } = useApp(), { data, error, retry } = useLoad(`event ${id}`, () => api.bundle(id)), bundle = useMemo(() => data && bundleOf(data), [data]), Part = PARTS[part];
  // Printing and uploading are windows on the People page; an old address still finds its way.
  useEffect(() => { if (!Part) go(`/events/${id}`, true); }, [Part, id]);
  useEffect(() => { const later = setTimeout(() => Object.values(FILES).forEach(load => load().catch(() => {})), 1200); return () => clearTimeout(later); }, []);
  if (!bundle || !Part) return <><Title />{error ? <Trouble error={error} retry={retry} inside /> : <Wait inside />}</>;
  return <EventProvider initial={bundle}><Title>{say(bundle.event.data.title) || t('Event', 'অনুষ্ঠান')}</Title><EventHeader /><Part /></EventProvider>;
}
