import type { FormKind } from '@/lib/types';
import { spanOf } from '@/lib/form';
import { Ask, button, GuestPage, Head, Icon, LINK, type Guest } from './GuestPage';
import { PayBox, Sum, type Pay } from './PayBox';

type Box = { key: string; kind: FormKind; must: boolean; label: string; hint: string; options: { value: string; label: string }[]; /** Words to finish typing with. */ words?: string[]; /** How many grid columns this field spans (1–4). */ cols?: number };
type Props = Guest & {
  origin: string; at: string; title: string; about: string; club: string; own: boolean; when: string; venue: string; map: string; fee: string; payment: string; /** What it costs. With methods to pay, the payment is sent with the form. */ pay: Pay | null; /** Empty texts of the committee get the usual words. */ heading: string; intro: string; press: string; thanks: string; after: string; again: boolean; color: string; /** Another address of the logo, for the preview. */ logo?: string; most: number; boxes: Box[]; number: (n: number) => string; /** Grid columns for the form layout (1–4). */ columns?: number;
  state: 'open' | 'done' | 'over' | 'full' | 'often'; /** What was typed when something was not right, and the boxes it concerns. */ typed: Record<string, string>; wrong: string[]; contact?: { number: string; shown: string };
};
const BOX = 'block min-h-[2.6rem] w-full rounded-[calc(0.6rem*var(--round))] border-[1.5px] bg-white px-3 py-1.5 text-[1rem] text-ink', PANEL = 'rounded-2xl px-6 pt-5 pb-5.5';

/** Written out in full: the style sheet only gets the classes that stand here as whole words. Tablets show two columns at most. */
const GRID = ['', '', 'sm:grid-cols-2', 'sm:grid-cols-2 lg:grid-cols-3', 'sm:grid-cols-2 lg:grid-cols-4'], SPAN = ['', '', 'sm:col-span-2', 'sm:col-span-2 lg:col-span-3', 'sm:col-span-2 lg:col-span-4'];

/** People register for an event by themselves. A plain form without JavaScript: the Worker checks what was typed (src/server/forms.ts). */
export function RegisterPage({ at, title, about, club, own, when, venue, map, fee, payment, heading, intro, press, thanks, after, again, color, logo, most, boxes, columns, number, pay, state, typed, wrong, contact, origin, ...g }: Props) {
  const { t, lang } = g, home = lang === 'bn' ? '/bn/' : '/', cols = columns || 2;
  const says: Record<string, string> = { name: t('Please write your full name.', 'আপনার পুরো নাম লিখুন।'), mobile: t('Please check the mobile number.', 'মোবাইল নম্বরটি দেখে নিন।'), email: t('Please check the email address.', 'ইমেইল ঠিকানাটি দেখে নিন।') };
  const usual: Record<string, string> = { name: t('Name', 'নাম'), mobile: t('Mobile', 'মোবাইল') }, more: Record<string, React.InputHTMLAttributes<HTMLInputElement>> = { name: { autoComplete: 'name' }, mobile: { type: 'tel', autoComplete: 'tel', maxLength: 30 }, email: { type: 'email', autoComplete: 'email' }, member_id: { inputMode: 'numeric' }, year: { inputMode: 'numeric' }, name_bn: { lang: 'bn' } };
  const asks = pay !== null && pay.ways.length > 0;
  const box = (b: Box) => {
    const { key, kind, must } = b, id = `f-${key}`, bad = wrong.includes(key), span = SPAN[spanOf(b, cols)], had = typed[key] ?? '', label = b.label || usual[key] || key, wide = ['long', 'many', 'tick', 'note'].includes(kind) || (kind === 'choice' && b.options.length > 0 && b.options.length < 4);
    if (kind === 'note') return <div key={key} className={`rounded-xl bg-white px-4 py-3 ${SPAN[cols]}`}>{b.label && <h3 className="text-[1.1rem] font-bold">{b.label}</h3>}{b.hint && <p className="whitespace-pre-line text-[0.97rem]">{b.hint}</p>}</div>;
    const mark = must ? <span className="text-red" aria-hidden="true"> *</span> : null;
    const told = [b.hint && `${id}-hint`, bad && `${id}-bad`].filter(Boolean).join(' ') || undefined, all = { id, name: key, required: must, className: `${BOX} ${bad ? 'border-red' : 'border-edge'}`, defaultValue: had, 'aria-invalid': bad || undefined, 'aria-describedby': told };
    const hint = b.hint && <p id={`${id}-hint`} className="text-[0.88rem] whitespace-pre-line text-soft">{b.hint}</p>, help = <>{hint}{bad && <p id={`${id}-bad`} className="text-[0.92rem] font-semibold text-red">{says[key] ?? (had && kind !== 'choice' ? t('Please check this.', 'এটি দেখে নিন।') : t('Please fill this in.', 'এটি পূরণ করুন।'))}</p>}</>;
    const pick = (type: 'radio' | 'checkbox', value: string, text: React.ReactNode, on: boolean, need = false) => <label key={value} className={`flex min-h-10 items-center gap-2.5 rounded-[calc(0.5rem*var(--round))] border-[1.5px] bg-white px-3 py-1.5 text-[0.97rem] ${bad ? 'border-red' : 'border-edge'}`}><input type={type} name={key} value={value} defaultChecked={on} required={need} className="size-[1.1rem] flex-none accent-sky" /><span>{text}</span></label>;
    if (kind === 'tick') return <div key={key} className={`grid content-start gap-1 ${span}`}>{pick('checkbox', 'yes', <span className="font-semibold">{label}{mark}</span>, Boolean(had), must)}{help}</div>;
    if (kind === 'many' || (kind === 'choice' && wide)) { const on = new Set(kind === 'many' ? had.split(', ') : [had]); return <fieldset key={key} className={`grid min-w-0 content-start gap-1 ${span}`} aria-describedby={told}><legend className="mb-1 text-[0.92rem] font-semibold">{label}{mark}</legend>{hint}<div className="grid grid-cols-[repeat(auto-fit,minmax(9rem,1fr))] gap-1.5">{b.options.map(o => pick(kind === 'many' ? 'checkbox' : 'radio', o.value, o.label, on.has(o.value), kind === 'choice' && must))}</div>{bad && <p id={`${id}-bad`} className="text-[0.92rem] font-semibold text-red">{t('Please choose.', 'বেছে নিন।')}</p>}</fieldset>; }
    const choose = key === 'persons' ? Array.from({ length: most }, (_, i) => <option key={i} value={i + 1}>{i ? number(i + 1) : t('1, only me', '১, শুধু আমি')}</option>) : key === 'blood' || kind === 'choice' ? <><option value="">{key === 'blood' && !must ? t('Not known', 'জানা নেই') : t('Choose', 'বেছে নিন')}</option>{b.options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</> : null;
    return (
      <div key={key} className={`grid min-w-0 content-start gap-0.5 ${span}`}>
        <label htmlFor={id} className="text-[0.92rem] font-semibold leading-snug">{label}{key === 'persons' ? null : mark}</label>
        {choose ? <select {...all}>{choose}</select> : kind === 'long' ? <textarea {...all} rows={3} maxLength={600} /> : <input {...all} maxLength={120} type={kind === 'date' ? 'date' : undefined} inputMode={kind === 'number' ? 'decimal' : undefined} list={b.words ? `${id}-list` : undefined} {...more[key]} />}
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
      {/* Three or four columns need a wider page. */}
      <div className="contents" style={cols > 2 ? ({ '--wide': '60rem' } as React.CSSProperties) : undefined}>
      <Head color={color} logo={logo ?? `${at}/logo`} club={club} before={t('Registration', 'নিবন্ধন')} title={title} when={when} venue={venue}>
        {map && <div className="mt-5.5"><a className={button('glass')} target="_blank" rel="noreferrer" href={map}><Icon name="place" />{t('Map', 'ম্যাপ')}</a></div>}
      </Head>
      <main className="wrap flex-1 py-7">
        {state !== 'open' ? (
          <div role="status" className={`${PANEL} ${state === 'done' ? 'bg-green-wash text-green' : 'bg-white'}`}>
            <h2 className="text-[1.35rem]">{told[state][0]}</h2><p className="mt-1 whitespace-pre-line">{told[state][1]}</p>
            {state === 'done' && again && <a className={`${LINK} inline-block`} href={`${at}?l=${lang}`}>{t('Register another person', 'আরেকজনের নিবন্ধন করুন')}</a>}
          </div>
        ) : (
          <form method="post" action={`${at}?l=${lang}`} encType={asks ? 'multipart/form-data' : undefined} className={`grid gap-x-4 gap-y-3.5 ${GRID[cols]}`}>
            <div className={SPAN[cols]}><h2 className="text-[1.5rem]">{heading || t('Your details', 'আপনার তথ্য')}</h2>{intro && <p className="mt-1 whitespace-pre-line text-[0.97rem]">{intro}</p>}</div>
            {wrong.length > 0 && <p role="alert" className={`rounded-lg bg-white px-3.5 py-2.5 text-[0.95rem] font-semibold text-red ${SPAN[cols]}`}>{t('Something is missing or not right. Please look at the marked boxes.', 'কিছু তথ্য বাকি বা ঠিক নেই। চিহ্নিত ঘরগুলো দেখুন।')}</p>}
            {boxes.map(box)}
            <div className="absolute left-[-999rem]" aria-hidden="true"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
            {pay && asks && <div className={SPAN[cols]}><PayBox t={t} pay={pay} typed={typed} wrong={wrong} /></div>}
            {pay && !asks && <section data-pay data-fee={pay.fee} data-persons={pay.persons} className={`grid gap-3 rounded-xl bg-white p-4 ${SPAN[cols]}`}><h3 className="text-[1.15rem]">{t('Payment', 'পেমেন্ট')}</h3><Sum t={t} pay={pay} />{payment && <p className="whitespace-pre-line text-[0.95rem]">{payment}</p>}</section>}
            {!pay && (fee || payment) && <div className={`rounded-lg bg-white px-4 py-3 ${SPAN[cols]}`}>{fee && <p className="flex items-center gap-2 text-[0.95rem]"><span className="text-soft">{t('Fee per person', 'জনপ্রতি ফি')}</span><strong className="text-[1.05rem]">{fee}</strong></p>}{payment && <p className="mt-1 whitespace-pre-line text-[0.93rem] text-soft">{payment}</p>}</div>}
            <div className={`flex flex-col gap-3 rounded-xl bg-white p-4 sm:flex-row-reverse sm:items-center sm:gap-5 ${SPAN[cols]}`}>
              <button style={color ? { background: color, color: '#fff' } : undefined} className={`${button('main')} min-h-12 text-[1.08rem] sm:min-w-52 sm:flex-none`}><Icon name="check" /><span data-send>{press || t('Register', 'নিবন্ধন করুন')}</span></button>
              <p className="flex-1 text-[0.85rem] leading-snug text-soft max-sm:text-center">{t(`Your details go to ${club || 'the organisers'} to organise this event.`, `এই অনুষ্ঠান আয়োজনের জন্য আপনার তথ্য ${club || 'আয়োজকদের'} কাছে যাবে।`)} <a className="underline underline-offset-[0.2em]" href={`${home}privacy`}>{t('Privacy policy', 'গোপনীয়তা নীতি')}</a></p>
            </div>
          </form>
        )}
        {contact && <Ask label={t('For enquiries, call', 'যোগাযোগ')} {...contact} />}
      </main>
      </div>
      {state === 'open' && pay && <script src="/register.js" defer />}
    </GuestPage>
  );
}
