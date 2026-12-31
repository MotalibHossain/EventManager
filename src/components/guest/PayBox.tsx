import type { Guest } from './GuestPage';

// Paying by hand: what it comes to, where to send it, and what was sent. Works without JavaScript; with it (public/register.js)
// the sum follows the number of persons and only the chosen method is shown.

export type Way = { id: string; name: string; details: string; how: string; cash: boolean };
export type Pay = { fee: number; /** What the committee wrote about paying in general. */ note: string; ways: Way[]; persons: number; least: number; extra: number; today: string; /** The largest file, in bytes. */ most: number; money: (n: number) => string; number: (n: number) => string };
const BOX = 'block min-h-[2.6rem] w-full min-w-0 rounded-[calc(0.6rem*var(--round))] border-[1.5px] bg-white px-3 py-1.5 text-[1rem] text-ink';

/** Fee × persons. What is given on top only shows when the amount is asked for. */
export function Sum({ t, pay }: Pick<Guest, 't'> & { pay: Pay }) {
  const { money, number } = pay, sum = (label: string, name: string, value: string) => <div className="flex justify-between gap-4"><dt className="text-soft">{label}</dt><dd className="font-semibold tabular-nums" data-sum={name}>{value}</dd></div>;
  return (
    <>
      <dl className="grid gap-1 rounded-lg bg-ground px-3.5 py-3 text-[0.95rem]">
        {sum(t('Fee per person', 'জনপ্রতি ফি'), 'fee', money(pay.fee))}
        {sum(t('Persons', 'জন'), 'persons', number(pay.persons))}
        {pay.ways.length > 0 && sum(t('Least amount', 'সর্বনিম্ন পরিমাণ'), 'least', money(pay.least))}
        {pay.ways.length > 0 && sum(t('Additional contribution', 'অতিরিক্ত অনুদান'), 'extra', money(pay.extra))}
        <div className="mt-1 flex justify-between gap-4 border-t border-edge pt-2 text-[1.1rem] font-bold"><dt>{t('Total to pay', 'মোট দিতে হবে')}</dt><dd className="tabular-nums" data-sum="total">{money(pay.least + pay.extra)}</dd></div>
      </dl>
      <noscript><p className="text-[0.92rem] text-soft">{t('For more than one person, multiply the fee by the number of persons.', 'একাধিক জনের জন্য ফি-কে মোট জন দিয়ে গুণ করুন।')}</p></noscript>
    </>
  );
}

export function PayBox({ t, pay, typed, wrong }: Pick<Guest, 't'> & { pay: Pay; typed: Record<string, string>; wrong: string[] }) {
  const { money, number } = pay, size = `${number(Math.floor(pay.most / 100_000) / 10)} MB`;
  const low = (least: string) => t(`The amount must be at least ${least}.`, `টাকার পরিমাণ কমপক্ষে ${least} হতে হবে।`), file = t(`Choose a JPG, PNG or PDF of up to ${size}.`, `${size} পর্যন্ত JPG, PNG বা PDF বেছে নিন।`);
  const says: Record<string, string> = { method: t('Please choose how you paid.', 'কীভাবে টাকা দিয়েছেন তা বেছে নিন।'), ref: t('Please write the transaction ID.', 'লেনদেন আইডি লিখুন।'), amount: low(money(pay.least)), date: t('Please check the date.', 'তারিখটি দেখে নিন।'), proof: file };
  const of = (key: string) => { const name = `pay-${key}`, bad = wrong.includes(name); return { bad, all: { id: `f-${name}`, name, className: `${BOX} ${bad ? 'border-red' : 'border-edge'}`, 'aria-invalid': bad || undefined, 'aria-describedby': bad ? `f-${name}-bad` : undefined } }; };
  const row = (key: string, label: string, must: boolean, box: React.ReactNode, wide = false, more: object = {}) => (
    <div {...more} className={`grid min-w-0 content-start gap-0.5 [&[hidden]]:hidden ${wide ? 'sm:col-span-2' : ''}`}>
      <label htmlFor={`f-pay-${key}`} className="text-[0.92rem] font-semibold leading-snug">{label}{must && <span className="text-red" aria-hidden="true"> *</span>}</label>
      {box}{of(key).bad && <p id={`f-pay-${key}-bad`} className="text-[0.92rem] font-semibold text-red">{says[key]}</p>}
    </div>
  );
  return (
    <section data-pay data-fee={pay.fee} data-persons={pay.persons} data-low={low('{least}')} data-file={file} data-wait={t('The picture is being prepared. Try again in a moment.', 'ছবিটি প্রস্তুত হচ্ছে। একটু পরে আবার চেষ্টা করুন।')} data-sending={t('Sending…', 'পাঠানো হচ্ছে…')} className="grid gap-3.5 rounded-xl bg-white p-4">
      <h3 className="text-[1.15rem]">{t('Payment', 'পেমেন্ট')}</h3>
      <Sum t={t} pay={pay} />
      {pay.note && <p className="whitespace-pre-line text-[0.95rem]">{pay.note}</p>}
      <div className="grid gap-x-4 gap-y-3 sm:grid-cols-2">
        {row('method', t('Payment method', 'পেমেন্ট মাধ্যম'), true, <select {...of('method').all} required defaultValue={typed['pay-method'] ?? ''}><option value="">{t('Choose', 'বেছে নিন')}</option>{pay.ways.map(w => <option key={w.id} value={w.id} data-cash={w.cash ? '1' : undefined}>{w.name}</option>)}</select>)}
        {row('amount', t('Amount paid (you may give more)', 'প্রদত্ত টাকা (বেশি দিতে পারেন)'), true, <input {...of('amount').all} required inputMode="decimal" autoComplete="off" maxLength={14} defaultValue={typed['pay-amount'] ?? String(pay.least)} />)}
        {pay.ways.map(w => ({ ...w, how: w.how || (w.cash || w.details || pay.note ? '' : t('Ask the organisers where to send the money.', 'কোথায় টাকা পাঠাবেন তা আয়োজকদের কাছে জেনে নিন।')) })).filter(w => w.details || w.how).map(w => <div key={w.id} data-way={w.id} className="rounded-lg border-l-4 border-aqua bg-ground px-3.5 py-2.5 text-[0.95rem] sm:col-span-2 [&[hidden]]:hidden"><p className="font-semibold">{w.name}</p>{w.details && <p className="font-bold whitespace-pre-line select-all">{w.details}</p>}{w.how && <p className="whitespace-pre-line text-soft">{w.how}</p>}</div>)}
        {row('ref', t('Transaction ID or reference', 'লেনদেন আইডি বা রেফারেন্স'), pay.ways.some(w => !w.cash), <input {...of('ref').all} autoComplete="off" maxLength={80} defaultValue={typed['pay-ref'] ?? ''} />, false, { 'data-ref': '' })}
        {row('date', t('Payment date', 'পেমেন্টের তারিখ'), false, <input {...of('date').all} type="date" max={pay.today} defaultValue={typed['pay-date'] ?? pay.today} />)}
        {row('proof', t('Receipt or screenshot (optional)', 'রসিদ বা স্ক্রিনশট (ঐচ্ছিক)'), false, <>
          <input {...of('proof').all} type="file" className={`${of('proof').all.className} file:mr-3 file:rounded-md file:border-0 file:bg-blue-tint file:px-3 file:py-1 file:font-semibold file:text-ocean`} accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf" data-most={pay.most} />
          <p className="text-[0.88rem] text-soft">{t(`JPG, PNG or PDF, up to ${size}.`, `JPG, PNG বা PDF, ${size} পর্যন্ত।`)} <span data-proof-note className="break-all" /></p>
          {wrong.includes('pay-room') && <p className="text-[0.92rem] font-semibold text-red">{t('The file could not be kept because there is no room for it. Send the form without it.', 'জায়গা না থাকায় ফাইলটি রাখা যায়নি। ফাইল ছাড়াই ফর্মটি পাঠান।')}</p>}
          {wrong.length > 0 && !wrong.includes('pay-proof') && !wrong.includes('pay-room') && <p className="text-[0.92rem] font-semibold">{t('If you had chosen a file, please choose it again.', 'ফাইল বেছে নিয়ে থাকলে আবার বেছে নিন।')}</p>}
        </>, true)}
      </div>
    </section>
  );
}
