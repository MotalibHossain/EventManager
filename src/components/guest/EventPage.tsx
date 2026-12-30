import { Ask, button, GuestPage, Head, Icon, type Guest } from './GuestPage';

type Row = { id: string; time: string; title: string; place: string; now: boolean };
type Props = Guest & { origin: string; at: string; title: string; about: string; club: string; /** It has a logo of its own. */ own: boolean; when: string; venue: string; map: string; calendar: string; days: { name: string; rows: Row[] }[]; contact?: { number: string; shown: string } };

// Time, dot and text of one row. A line joins the dots; the row that is going on now lies on a white panel.
const ROW = 'relative grid grid-cols-[6rem_1fr] gap-9 pb-6 before:absolute before:top-3.5 before:-bottom-2.5 before:left-[7.02rem] before:w-0.5 before:bg-edge after:absolute after:top-1.5 after:left-[6.7rem] after:size-3 after:rounded-full after:bg-aqua after:shadow-[0_0_0_0.3rem_var(--light)] last:pb-0 last:before:hidden';
const NOW = 'relative -mx-3 -mt-3 mb-3.5 grid grid-cols-[6rem_1fr] gap-9 rounded-xl bg-white p-3 shadow-[0_0.5rem_1.4rem_-0.8rem_rgb(11_60_111/0.35)] before:absolute before:top-3.5 before:-bottom-2.5 before:left-[7.82rem] before:w-0.5 before:bg-edge after:absolute after:top-4.5 after:left-[7.5rem] after:size-3 after:rounded-full after:bg-ocean after:shadow-[0_0_0_0.3rem_#fff] last:before:hidden';

/** What members see after opening the link: the event and how the day goes. */
export function EventPage({ at, title, about, club, own, when, venue, map, calendar, days, contact, origin, ...g }: Props) {
  const { t } = g;
  return (
    <GuestPage {...g} title={title} about={about} origin={origin} turn={at} club={club} picture={own ? `${at}/logo` : undefined}>
      <Head logo={`${at}/logo`} club={club} title={title} when={when} venue={venue}>
        <div className="mt-5.5 flex flex-wrap gap-2.5">{calendar && <a className={button('main')} href={calendar}><Icon name="calendar" />{t('Add to calendar', 'ক্যালেন্ডারে রাখুন')}</a>}{map && <a className={button('glass')} target="_blank" rel="noreferrer" href={map}><Icon name="place" />{t('Map', 'ম্যাপ')}</a>}</div>
      </Head>
      <main className="wrap flex-1 pt-9.5 pb-8">
        {days.length > 0 && <h2 className="text-[1.6rem]">{t('Programme of the day', 'অনুষ্ঠানসূচি')}</h2>}
        {days.map(d => (
          <section key={d.name}>
            {days.length > 1 && <h3 className="mt-6.5 text-[1.15rem] text-sky">{d.name}</h3>}
            <ol className="relative mt-4.5">
              {d.rows.map(x => <li key={x.id} className={x.now ? NOW : ROW} aria-current={x.now ? 'time' : undefined}><time className="font-bold whitespace-nowrap text-sky tabular-nums">{x.time}</time><div><strong className="text-[1.1rem]/[1.35]">{x.title}</strong>{x.now && <span className="ml-2 inline-block rounded-full bg-aqua px-2 py-0.5 align-[0.1em] text-[0.86rem] font-bold whitespace-nowrap text-on-aqua">{t('Now', 'এখন চলছে')}</span>}{x.place && <small className="block text-[0.97rem] text-soft">{x.place}</small>}</div></li>)}
            </ol>
          </section>
        ))}
        {contact && <Ask label={t('For enquiries, call', 'যোগাযোগ')} {...contact} />}
      </main>
    </GuestPage>
  );
}
