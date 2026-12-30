import { Ask, button, GuestPage, Head, Icon, LINK, type Guest } from './GuestPage';

type Props = Guest & { origin: string; at: string; name: string; title: string; about: string; club: string; /** It has a logo of its own. */ own: boolean; when: string; venue: string; map: string; calendar: string; plan: string; answer: 'yes' | 'no' | null; over: boolean; contact?: { number: string; shown: string } };
const MORE = 'inline-flex min-h-9.5 items-center gap-2 font-semibold text-sky underline underline-offset-[0.2em]', PANEL = 'rounded-2xl px-6 pt-5 pb-5.5';

/** The invitation of one person, with two buttons: I will come, I cannot come. */
export function InvitationPage({ at, name, title, about, club, own, when, venue, map, calendar, plan, answer, over, contact, origin, ...g }: Props) {
  const { t } = g, yes = answer === 'yes';
  return (
    <GuestPage {...g} title={title} about={about} origin={origin} turn={at} club={club} picture={own ? `${at}/logo` : undefined}>
      <Head logo={`${at}/logo`} club={club} before={t(`Dear ${name}, you are invited to`, `প্রিয় ${name}, আপনাকে সাদর আমন্ত্রণ`)} title={title} when={when} venue={venue} />
      <main className="wrap flex-1 py-8">
        {over ? <p className={`${PANEL} bg-white`}>{t('This event has taken place. Thank you for being part of it.', 'অনুষ্ঠানটি সম্পন্ন হয়েছে। সঙ্গে থাকার জন্য আপনাকে ধন্যবাদ।')}</p>
          : answer ? (
            <div className={`${PANEL} ${yes ? 'bg-green-wash text-green' : 'bg-white'}`}>
              <h2 className="text-[1.35rem]">{yes ? t('Thank you. We look forward to welcoming you.', 'ধন্যবাদ। আপনাকে স্বাগত জানানোর অপেক্ষায় রইলাম।') : t('Thank you for letting us know.', 'জানানোর জন্য ধন্যবাদ।')}</h2>
              <p className="mt-1">{yes ? t('You have confirmed that you will attend.', 'আপনি জানিয়েছেন যে উপস্থিত থাকবেন।') : t('You have told us that you cannot attend.', 'আপনি জানিয়েছেন যে উপস্থিত থাকতে পারবেন না।')}</p>
              <form method="post"><button className={LINK} name="answer" value="">{t('Change my reply', 'উত্তর পরিবর্তন করুন')}</button></form>
            </div>
          ) : (
            <form method="post">
              <h2 className="text-[1.6rem]">{t('Will you attend?', 'আপনি কি উপস্থিত থাকবেন?')}</h2>
              <div className="mt-4 flex flex-wrap gap-2.5"><button className={`${button('main')} min-h-14 flex-[1_1_13rem] text-[1.15rem]`} name="answer" value="yes"><Icon name="check" />{t('Yes, I will attend', 'হ্যাঁ, উপস্থিত থাকব')}</button><button className={`${button('plain')} min-h-14 flex-[1_1_13rem] text-[1.15rem]`} name="answer" value="no">{t('No, I cannot attend', 'না, পারব না')}</button></div>
            </form>
          )}
        {!over && <p className="mt-7 flex flex-wrap gap-x-6.5 gap-y-2">{calendar && <a className={MORE} href={calendar}><Icon name="calendar" />{t('Add to calendar', 'ক্যালেন্ডারে রাখুন')}</a>}{map && <a className={MORE} target="_blank" rel="noreferrer" href={map}><Icon name="place" />{t('Map', 'ম্যাপ')}</a>}{plan && <a className={MORE} href={plan}><Icon name="list" />{t('Programme of the day', 'অনুষ্ঠানসূচি')}</a>}</p>}
        {contact && <Ask label={t('For enquiries, call', 'যোগাযোগ')} {...contact} />}
      </main>
    </GuestPage>
  );
}
