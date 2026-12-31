import { Link, usePathname } from '@/client/router';
import { useEffect, useRef } from 'react';
import { dateParts, digits, timeText } from '@/lib/text';
import { useApp } from './app';
import { useEvent } from './event';
import { Icon, type IconName } from './icons';
import { Back } from './ui';

/** The name of the event and its pages. */
export function EventHeader() {
  const { t, say, lang } = useApp(), { event, people } = useEvent(), path = usePathname(), d = event.data, bar = useRef<HTMLElement>(null);
  // On a phone the tabs are wider than the screen. The one that is open moves into sight.
  useEffect(() => { const b = bar.current, on = b?.querySelector<HTMLElement>('[aria-current]'); if (b && on && b.scrollWidth > b.clientWidth) b.scrollTo({ left: on.offsetLeft - b.offsetLeft - (b.clientWidth - on.offsetWidth) / 2, behavior: 'smooth' }); }, [path]);
  if (path.endsWith('/edit')) return null;
  const base = `/events/${event.id}`, date = dateParts(d.date);
  // [address, picture, words, number, shorter words for a phone]
  const tabs: [string, IconName, string, string?, string?][] = [
    [base, 'people', t('People', 'নামের তালিকা'), digits(people.length)[lang], t('People', 'তালিকা')], [`${base}/registration`, 'sheet', t('Registration form', 'নিবন্ধন ফর্ম'), undefined, t('Form', 'ফর্ম')], [`${base}/invite`, 'send', t('Invitations', 'আমন্ত্রণ'), undefined, t('Invite', 'আমন্ত্রণ')], [`${base}/cards`, 'palette', t('Card design', 'কার্ডের নকশা'), undefined, t('Cards', 'কার্ড')], [`${base}/schedule`, 'clock', t('Schedule', 'অনুষ্ঠানসূচি'), undefined, t('Schedule', 'সূচি')],
    [`${base}/money`, 'wallet', t('Money', 'হিসাব')], [`${base}/details`, 'calendar', t('Event details', 'অনুষ্ঠানের তথ্য'), undefined, t('Details', 'তথ্য')],
  ];
  const facts = [date && say(date.full), say(timeText(d.time)), say(d.venue)].filter(Boolean) as string[];
  return (
    <div className="border-b border-line bg-white">
      <div className="mx-auto flex max-w-[92rem] flex-col px-4 pt-2 sm:px-6">
        <Back href="/events">{t('All events', 'সব অনুষ্ঠান')}</Back>
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-2">
          <div className="flex min-w-0 flex-col gap-0.5 pb-3 max-lg:pb-0">
            <h1>{say(d.title) || t('Event without a name', 'নামহীন অনুষ্ঠান')}</h1>
            {facts.length > 0 && <p className="text-[0.95rem] text-soft">{facts.join(', ')}</p>}
          </div>
          <nav ref={bar} aria-label={t('This event', 'এই অনুষ্ঠান')} className="-mb-px flex max-lg:-mx-4 max-lg:w-screen max-lg:overflow-x-auto max-lg:px-2 max-lg:[scrollbar-width:none]">
            {tabs.map(([href, icon, text, count, short]) => {
              const on = path === href;
              return (
                <Link key={href} href={href} aria-current={on ? 'page' : undefined} className={`flex min-h-11 items-center justify-center gap-1.5 border-b-[3px] px-3 text-center leading-tight whitespace-nowrap max-sm:flex-auto max-sm:gap-1 max-sm:px-1.5 ${on ? 'border-aqua font-bold' : 'border-transparent font-medium text-soft hover:border-edge hover:text-ink'}`}>
                  <Icon name={icon} size={16} className="max-xl:hidden" /><span className={short ? 'max-sm:hidden' : ''}>{text}</span>{short && <span className="sm:hidden">{short}</span>}{count && <span className="rounded-full bg-ground px-1.5 text-[0.86rem] font-semibold text-soft tabular-nums">{count}</span>}
                </Link>
              );
            })}
          </nav>
        </div>
      </div>
    </div>
  );
}
