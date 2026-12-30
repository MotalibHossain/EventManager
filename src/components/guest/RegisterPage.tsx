import { Ask, button, GuestPage, Head, Icon, LINK, type Guest } from './GuestPage';

type Box = { key: string; label: string; /** Words to choose from. */ list?: string[] };
type Props = Guest & {
  origin: string; at: string; title: string; about: string; club: string; own: boolean; when: string; venue: string; map: string; fee: string; payment: string; name: string; mobile: string; most: number; boxes: Box[]; number: (n: number) => string;
  state: 'open' | 'done' | 'over' | 'full' | 'often'; /** What was typed when something was not right, and the boxes it concerns. */ typed: Record<string, string>; wrong: string[]; contact?: { number: string; shown: string };
};
const BOX = 'block min-h-12 w-full rounded-[calc(0.6rem*var(--round))] border-[1.5px] bg-white px-3.5 py-2 text-[1.06rem] text-ink', PANEL = 'rounded-2xl px-6 pt-5 pb-5.5';

/** People register for an event by themselves. A plain form without JavaScript: the Worker checks what was typed (src/server/forms.ts). */
export function RegisterPage({ at, title, about, club, own, when, venue, map, fee, payment, name, mobile, most, boxes, number, state, typed, wrong, contact, origin, ...g }: Props) {
  const { t, lang } = g, home = lang === 'bn' ? '/bn/' : '/';
  const says: Record<string, string> = { name: t('Please write your full name.', 'আপনার পুরো নাম লিখুন।'), mobile: t('Please check the mobile number.', 'মোবাইল নম্বরটি দেখে নিন।'), email: t('Please check the email address.', 'ইমেইল ঠিকানাটি দেখে নিন।') };
  const row = (key: string, label: string, more: React.InputHTMLAttributes<HTMLInputElement> & { list?: string } = {}, words?: string[], choose?: React.ReactNode) => {
    const bad = wrong.includes(key), id = `f-${key}`, look = `${BOX} ${bad ? 'border-red' : 'border-edge'}`;
    return (
      <div key={key} className="grid content-start gap-1.5">
        <label htmlFor={id} className="font-semibold">{label}{more.required ? <span className="text-red" aria-hidden="true"> *</span> : <span className="ml-1.5 text-[0.92rem] font-medium text-soft">{t('optional', 'ঐচ্ছিক')}</span>}</label>
        {choose ? <select id={id} name={key} className={look} defaultValue={typed[key] ?? ''}>{choose}</select>
          : <input id={id} name={key} className={look} defaultValue={typed[key] ?? ''} maxLength={120} list={words ? `${id}-list` : undefined} aria-invalid={bad || undefined} aria-describedby={bad ? `${id}-bad` : undefined} {...more} />}
        {words && !choose && <datalist id={`${id}-list`}>{words.map(w => <option key={w} value={w} />)}</datalist>}
        {bad && <p id={`${id}-bad`} className="text-[0.97rem] font-semibold text-red">{says[key]}</p>}
      </div>
    );
  };
  const box = (b: Box) => {
    if (b.key === 'persons') return row(b.key, b.label, { required: true }, undefined, Array.from({ length: most }, (_, i) => <option key={i} value={i + 1}>{i ? number(i + 1) : t('1, only me', '১, শুধু আমি')}</option>));
    if (b.key === 'blood') return row(b.key, b.label, {}, undefined, <><option value="">{t('Not known', 'জানা নেই')}</option>{b.list!.map(x => <option key={x} value={x}>{x}</option>)}</>);
    return row(b.key, b.label, b.key === 'email' ? { type: 'email', autoComplete: 'email' } : ['member_id', 'year'].includes(b.key) ? { inputMode: 'numeric' } : b.key === 'name_bn' ? { lang: 'bn' } : {}, b.list);
  };
  const told = {
    done: [t('Thank you. Your registration has been received.', 'ধন্যবাদ। আপনার নিবন্ধন গৃহীত হয়েছে।'), t(`${club || 'The organisers'} will contact you if anything else is needed.`, `আর কিছু প্রয়োজন হলে ${club || 'আয়োজকরা'} আপনার সঙ্গে যোগাযোগ করবেন।`)],
    over: [t('Registration has ended', 'নিবন্ধনের সময় শেষ'), t('This event has already taken place.', 'অনুষ্ঠানটি সম্পন্ন হয়েছে।')],
    full: [t('The list is full', 'তালিকা পূর্ণ হয়ে গেছে'), t('Please contact the organisers.', 'অনুগ্রহ করে আয়োজকদের সঙ্গে যোগাযোগ করুন।')],
    often: [t('Too many registrations at once', 'একসঙ্গে অনেক নিবন্ধন এসেছে'), t('Please try again in a while.', 'অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।')],
  };
  return (
    <GuestPage {...g} title={title} about={about} origin={origin} turn={at} club={club} picture={own ? `${at}/logo` : undefined}>
      <Head logo={`${at}/logo`} club={club} before={t('Registration', 'নিবন্ধন')} title={title} when={when} venue={venue}>
        {map && <div className="mt-5.5"><a className={button('glass')} target="_blank" rel="noreferrer" href={map}><Icon name="place" />{t('Map', 'ম্যাপ')}</a></div>}
      </Head>
      <main className="wrap flex-1 py-8">
        {state !== 'open' ? (
          <div role="status" className={`${PANEL} ${state === 'done' ? 'bg-green-wash text-green' : 'bg-white'}`}>
            <h2 className="text-[1.35rem]">{told[state][0]}</h2><p className="mt-1">{told[state][1]}</p>
            {state === 'done' && <a className={`${LINK} inline-block`} href={`${at}?l=${lang}`}>{t('Register another person', 'আরেকজনের নিবন্ধন করুন')}</a>}
          </div>
        ) : (
          <form method="post" action={`${at}?l=${lang}`} className="grid gap-x-5 gap-y-4.5 sm:grid-cols-2">
            <h2 className="text-[1.6rem] sm:col-span-2">{t('Your details', 'আপনার তথ্য')}</h2>
            {wrong.length > 0 && <p role="alert" className="rounded-xl bg-white px-4 py-3 font-semibold text-red sm:col-span-2">{t('Something is missing or not right. Please look at the marked boxes.', 'কিছু তথ্য বাকি বা ঠিক নেই। চিহ্নিত ঘরগুলো দেখুন।')}</p>}
            {row('name', name || t('Name', 'নাম'), { required: true, autoComplete: 'name' })}
            {row('mobile', mobile || t('Mobile', 'মোবাইল'), { required: true, type: 'tel', autoComplete: 'tel', maxLength: 30 })}
            {boxes.map(box)}
            <div className="absolute -left-[999rem]" aria-hidden="true"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
            {(fee || payment) && <p className="rounded-xl bg-white px-4.5 py-3.5 sm:col-span-2">{fee && <><span className="text-soft">{t('Fee per person', 'জনপ্রতি ফি')}</span> <strong>{fee}</strong></>}{payment && <span className="block whitespace-pre-line">{payment}</span>}</p>}
            <button className={`${button('main')} min-h-14 text-[1.15rem] sm:col-span-2`}><Icon name="check" />{t('Register', 'নিবন্ধন করুন')}</button>
            <p className="text-[0.95rem] text-soft sm:col-span-2">{t(`Your details go to ${club || 'the organisers'} to organise this event.`, `এই অনুষ্ঠান আয়োজনের জন্য আপনার তথ্য ${club || 'আয়োজকদের'} কাছে যাবে।`)} <a className="underline underline-offset-[0.2em]" href={`${home}privacy`}>{t('Privacy policy', 'গোপনীয়তা নীতি')}</a></p>
          </form>
        )}
        {contact && <Ask label={t('For enquiries, call', 'যোগাযোগ')} {...contact} />}
      </main>
    </GuestPage>
  );
}
