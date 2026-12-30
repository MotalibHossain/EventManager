import type { FormKind } from '@/lib/types';
import { Ask, button, GuestPage, Head, Icon, LINK, type Guest } from './GuestPage';

type Box = { key: string; kind: FormKind; must: boolean; label: string; hint: string; options: { value: string; label: string }[]; /** Words to finish typing with. */ words?: string[] };
type Props = Guest & {
  origin: string; at: string; title: string; about: string; club: string; own: boolean; when: string; venue: string; map: string; fee: string; payment: string; /** Empty texts of the committee get the usual words. */ heading: string; intro: string; press: string; thanks: string; after: string; again: boolean; color: string; /** Another address of the logo, for the preview. */ logo?: string; most: number; boxes: Box[]; number: (n: number) => string;
  state: 'open' | 'done' | 'over' | 'full' | 'often'; /** What was typed when something was not right, and the boxes it concerns. */ typed: Record<string, string>; wrong: string[]; contact?: { number: string; shown: string };
};
const BOX = 'block min-h-12 w-full rounded-[calc(0.6rem*var(--round))] border-[1.5px] bg-white px-3.5 py-2 text-[1.06rem] text-ink', PANEL = 'rounded-2xl px-6 pt-5 pb-5.5';

/** People register for an event by themselves. A plain form without JavaScript: the Worker checks what was typed (src/server/forms.ts). */
export function RegisterPage({ at, title, about, club, own, when, venue, map, fee, payment, heading, intro, press, thanks, after, again, color, logo, most, boxes, number, state, typed, wrong, contact, origin, ...g }: Props) {
  const { t, lang } = g, home = lang === 'bn' ? '/bn/' : '/';
  const says: Record<string, string> = { name: t('Please write your full name.', 'আপনার পুরো নাম লিখুন।'), mobile: t('Please check the mobile number.', 'মোবাইল নম্বরটি দেখে নিন।'), email: t('Please check the email address.', 'ইমেইল ঠিকানাটি দেখে নিন।') };
  const usual: Record<string, string> = { name: t('Name', 'নাম'), mobile: t('Mobile', 'মোবাইল') }, more: Record<string, React.InputHTMLAttributes<HTMLInputElement>> = { name: { autoComplete: 'name' }, mobile: { type: 'tel', autoComplete: 'tel', maxLength: 30 }, email: { type: 'email', autoComplete: 'email' }, member_id: { inputMode: 'numeric' }, year: { inputMode: 'numeric' }, name_bn: { lang: 'bn' } };
  const box = (b: Box) => {
    const { key, kind, must } = b, id = `f-${key}`, bad = wrong.includes(key), had = typed[key] ?? '', label = b.label || usual[key] || key, wide = ['long', 'many', 'tick', 'note'].includes(kind) || (kind === 'choice' && b.options.length > 0 && b.options.length < 4);
    if (kind === 'note') return <div key={key} className="rounded-xl bg-white px-4.5 py-3.5 sm:col-span-2">{b.label && <h3 className="text-[1.15rem] font-bold">{b.label}</h3>}{b.hint && <p className="whitespace-pre-line">{b.hint}</p>}</div>;
    const mark = must ? <span className="text-red" aria-hidden="true"> *</span> : <span className="ml-1.5 text-[0.92rem] font-medium text-soft">{t('optional', 'ঐচ্ছিক')}</span>;
    const told = [b.hint && `${id}-hint`, bad && `${id}-bad`].filter(Boolean).join(' ') || undefined, all = { id, name: key, required: must, className: `${BOX} ${bad ? 'border-red' : 'border-edge'}`, defaultValue: had, 'aria-invalid': bad || undefined, 'aria-describedby': told };
    const hint = b.hint && <p id={`${id}-hint`} className="text-[0.95rem] whitespace-pre-line text-soft">{b.hint}</p>, help = <>{hint}{bad && <p id={`${id}-bad`} className="text-[0.97rem] font-semibold text-red">{says[key] ?? (had && kind !== 'choice' ? t('Please check this.', 'এটি দেখে নিন।') : t('Please fill this in.', 'এটি পূরণ করুন।'))}</p>}</>;
    const pick = (type: 'radio' | 'checkbox', value: string, text: React.ReactNode, on: boolean, need = false) => <label key={value} className={`flex min-h-12 items-center gap-3 rounded-[calc(0.6rem*var(--round))] border-[1.5px] bg-white px-3.5 py-2 ${bad ? 'border-red' : 'border-edge'}`}><input type={type} name={key} value={value} defaultChecked={on} required={need} className="size-5 flex-none accent-sky" /><span>{text}</span></label>;
    if (kind === 'tick') return <div key={key} className="grid content-start gap-1.5 sm:col-span-2">{pick('checkbox', 'yes', <span className="font-semibold">{label}{mark}</span>, Boolean(had), must)}{help}</div>;
    // Several answers, or a choice between a few: everything is in sight. A longer list opens on touch.
    if (kind === 'many' || (kind === 'choice' && wide)) { const on = new Set(kind === 'many' ? had.split(', ') : [had]); return <fieldset key={key} className="grid min-w-0 content-start gap-1.5 sm:col-span-2" aria-describedby={told}><legend className="mb-1.5 font-semibold">{label}{mark}</legend>{hint}<div className="grid gap-2 sm:grid-cols-3">{b.options.map(o => pick(kind === 'many' ? 'checkbox' : 'radio', o.value, o.label, on.has(o.value), kind === 'choice' && must))}</div>{bad && <p id={`${id}-bad`} className="text-[0.97rem] font-semibold text-red">{t('Please choose.', 'বেছে নিন।')}</p>}</fieldset>; }
    const choose = key === 'persons' ? Array.from({ length: most }, (_, i) => <option key={i} value={i + 1}>{i ? number(i + 1) : t('1, only me', '১, শুধু আমি')}</option>) : key === 'blood' || kind === 'choice' ? <><option value="">{key === 'blood' && !must ? t('Not known', 'জানা নেই') : t('Choose', 'বেছে নিন')}</option>{b.options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</> : null;
    return (
      <div key={key} className={`grid content-start gap-1.5 ${wide ? 'sm:col-span-2' : ''}`}>
        <label htmlFor={id} className="font-semibold">{label}{key === 'persons' ? null : mark}</label>
        {choose ? <select {...all}>{choose}</select> : kind === 'long' ? <textarea {...all} rows={4} maxLength={600} /> : <input {...all} maxLength={120} type={kind === 'date' ? 'date' : undefined} inputMode={kind === 'number' ? 'decimal' : undefined} list={b.words ? `${id}-list` : undefined} {...more[key]} />}
        {b.words && <datalist id={`${id}-list`}>{b.words.map(w => <option key={w} value={w} />)}</datalist>}
        {help}
      </div>
    );
  };
  const told = {
    done: [thanks || t('Thank you. Your registration has been received.', 'ধন্যবাদ। আপনার নিবন্ধন গৃহীত হয়েছে।'), after || t(`${club || 'The organisers'} will contact you if anything else is needed.`, `আর কিছু প্রয়োজন হলে ${club || 'আয়োজকরা'} আপনার সঙ্গে যোগাযোগ করবেন।`)],
    over: [t('Registration has ended', 'নিবন্ধনের সময় শেষ'), t('Registrations are no longer taken.', 'আর নিবন্ধন নেওয়া হচ্ছে না।')],
    full: [t('The list is full', 'তালিকা পূর্ণ হয়ে গেছে'), t('Please contact the organisers.', 'অনুগ্রহ করে আয়োজকদের সঙ্গে যোগাযোগ করুন।')],
    often: [t('Too many registrations at once', 'একসঙ্গে অনেক নিবন্ধন এসেছে'), t('Please try again in a while.', 'অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।')],
  };
  return (
    <GuestPage {...g} title={title} about={about} origin={origin} turn={at} club={club} picture={own ? `${at}/logo` : undefined}>
      <Head color={color} logo={logo ?? `${at}/logo`} club={club} before={t('Registration', 'নিবন্ধন')} title={title} when={when} venue={venue}>
        {map && <div className="mt-5.5"><a className={button('glass')} target="_blank" rel="noreferrer" href={map}><Icon name="place" />{t('Map', 'ম্যাপ')}</a></div>}
      </Head>
      <main className="wrap flex-1 py-8">
        {state !== 'open' ? (
          <div role="status" className={`${PANEL} ${state === 'done' ? 'bg-green-wash text-green' : 'bg-white'}`}>
            <h2 className="text-[1.35rem]">{told[state][0]}</h2><p className="mt-1 whitespace-pre-line">{told[state][1]}</p>
            {state === 'done' && again && <a className={`${LINK} inline-block`} href={`${at}?l=${lang}`}>{t('Register another person', 'আরেকজনের নিবন্ধন করুন')}</a>}
          </div>
        ) : (
          <form method="post" action={`${at}?l=${lang}`} className="grid gap-x-5 gap-y-4.5 sm:grid-cols-2">
            <div className="sm:col-span-2"><h2 className="text-[1.6rem]">{heading || t('Your details', 'আপনার তথ্য')}</h2>{intro && <p className="mt-1.5 whitespace-pre-line">{intro}</p>}</div>
            {wrong.length > 0 && <p role="alert" className="rounded-xl bg-white px-4 py-3 font-semibold text-red sm:col-span-2">{t('Something is missing or not right. Please look at the marked boxes.', 'কিছু তথ্য বাকি বা ঠিক নেই। চিহ্নিত ঘরগুলো দেখুন।')}</p>}
            {boxes.map(box)}
            <div className="absolute -left-[999rem]" aria-hidden="true"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
            {(fee || payment) && <p className="rounded-xl bg-white px-4.5 py-3.5 sm:col-span-2">{fee && <><span className="text-soft">{t('Fee per person', 'জনপ্রতি ফি')}</span> <strong>{fee}</strong></>}{payment && <span className="block whitespace-pre-line">{payment}</span>}</p>}
            <button style={color ? { background: color, color: '#fff' } : undefined} className={`${button('main')} min-h-14 text-[1.15rem] sm:col-span-2`}><Icon name="check" />{press || t('Register', 'নিবন্ধন করুন')}</button>
            <p className="text-[0.95rem] text-soft sm:col-span-2">{t(`Your details go to ${club || 'the organisers'} to organise this event.`, `এই অনুষ্ঠান আয়োজনের জন্য আপনার তথ্য ${club || 'আয়োজকদের'} কাছে যাবে।`)} <a className="underline underline-offset-[0.2em]" href={`${home}privacy`}>{t('Privacy policy', 'গোপনীয়তা নীতি')}</a></p>
          </form>
        )}
        {contact && <Ask label={t('For enquiries, call', 'যোগাযোগ')} {...contact} />}
      </main>
    </GuestPage>
  );
}
