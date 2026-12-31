import { useCallback, useMemo, useRef, useState } from 'react';
import { patchPeople, regForm, removeMoney, saveMoney, savePaymentSubmission, removePaymentSubmission, type MoneyChange } from '@/client/api';
import { imageUrl } from '@/cards/CardSvg';
import { PLANS } from '@/cards/posters';
import type { Bi, Lang } from '@/cards/types';
import { writeXlsx } from '@/excel/write';
import { joins, saysText } from '@/lib/joining';
import { pathOf } from '@/lib/link';
import { extraOf } from '@/lib/pay';
import { accountRows, accounts, amountOf, personsOf, type Accounts, type Line } from '@/lib/money';
import { download, fileName, reason, uploadPhoto } from '@/lib/photos';
import { lineFor, lookFor, newKey } from '@/lib/plans';
import { posterData } from '@/lib/poster-data';
import { asText, bi, dateParts, digits, isMobile, money as taka, say as sayIn, typedOver } from '@/lib/text';
import type { BudgetLine, MoneyItem, PaymentSubmission, Person } from '@/lib/types';
import { useApp, useAutosave } from './app';
import { useEvent, useOrigin } from './event';
import { ShareWindow } from './Share';
import { Choice, Dialog, Empty, Field, Icon, IconButton, Select, TextField, Tick } from './ui';

const HEADING = bi('Income and costs', 'আয়-ব্যয়ের হিসাব');
const today = () => new Date(Date.now() + 6 * 36e5).toISOString().slice(0, 10);
type Kind = 'in' | 'out';

/** What came in, what went out, what it may cost and who still has to pay. */
export function Money() {
  const { t, say, lang } = useApp(), { event, people: everyone, joining: people, money: items, settings, change, paymentSubmissions } = useEvent(), e = event.data, origin = useOrigin();
  const a = useMemo(() => accounts(e, people, items), [e, people, items]), owing = a.fees.filter(x => x.due > 0).length;
  const aside = useMemo(() => everyone.filter(p => !joins(p) && amountOf(p.data.paid) > 0), [everyone]), asideSum = aside.reduce((n, p) => n + amountOf(p.data.paid), 0);
  const pending = (paymentSubmissions ?? []).filter(s => s.status === 'pending').length;
  const [view, setView] = useState<'list' | 'plan' | 'fees' | 'submissions'>('list'), [share, setShare] = useState(false);
  const make = useCallback((l: Lang) => posterData(e, settings, settings.publicUrl || origin, l, { heading: HEADING, rows: accountRows(accounts(e, people, items)) }), [e, settings, origin, people, items]);
  const text = (l: Lang) => asText([`*${sayIn(e.title, l)}*`, sayIn(HEADING, l), sayIn(dateParts(e.date)?.full, l)], accountRows(a), [], l);
  const excel = () => {
    const group = (x: MoneyItem) => say(e.budget.find(b => b.id === x.line)?.label), kind = (k: Kind) => (k === 'in' ? t('Income', 'আয়') : t('Cost', 'খরচ'));
    const rows: (string | number)[][] = [
      [t('Date', 'তারিখ'), t('Income or cost', 'আয় বা খরচ'), t('What for', 'কী বাবদ'), t('Group', 'খাত'), t('Who', 'কে'), t('How', 'মাধ্যম'), t('Paid', 'পরিশোধ'), t('Income', 'আয়'), t('Cost', 'খরচ'), t('Note', 'মন্তব্য')],
      ['', kind('in'), t('Registration fees', 'নিবন্ধন ফি'), '', '', '', t('Yes', 'হ্যাঁ'), a.feesIn, '', ''],
      ...[...items].sort((x, y) => x.date.localeCompare(y.date)).map(x => [x.date, kind(x.kind), x.what, group(x), x.who ?? '', x.method ?? '', x.paid ? t('Yes', 'হ্যাঁ') : t('Not yet', 'এখনো নয়'), x.kind === 'in' ? x.amount : '', x.kind === 'out' ? x.amount : '', x.note ?? '']),
      ['', '', t('Total paid', 'মোট পরিশোধিত'), '', '', '', '', a.came, a.went, ''], ['', '', t('Left in hand', 'হাতে আছে'), '', '', '', '', a.left, '', ''],
    ];
    download(`${fileName(`${say(e.title)} - ${t('money', 'হিসাব')}`)}.xlsx`, writeXlsx(t('Money', 'হিসাব'), rows));
  };
  return (
    <main className="mx-auto flex max-w-[76rem] flex-col gap-4 px-4 pt-5 pb-16 sm:px-6">
      <Sums a={a} onFees={() => setView('fees')} />
      {aside.length > 0 && <p className="flex gap-2.5 rounded-lg bg-amber-wash px-3.5 py-2.5 font-medium text-amber"><Icon name="warn" size={18} className="mt-0.5" />{t(`${taka(asideSum).en} was paid by ${aside.length} people who do not take part. It is not counted here. If you keep it, enter it as income.`, `অংশ নিচ্ছেন না এমন ${digits(aside.length).bn} জন ${taka(asideSum).bn} দিয়েছেন। এটি এখানে ধরা হয়নি। টাকাটি রাখলে আয় হিসেবে লিখুন।`)}</p>}
      <div className="flex flex-wrap items-center gap-2.5">
        <Choice fill hideLabel label={t('What to show', 'কী দেখাবে')} value={view} onChange={setView} options={[{ value: 'list', label: t('Income and costs', 'আয় ও খরচ') }, { value: 'plan', label: t('Costing plan', 'বাজেট') }, { value: 'fees', label: t('Fees', 'ফি') + (owing ? ` (${digits(owing)[lang]})` : '') }, { value: 'submissions', label: t('Payments', 'পেমেন্ট') + (pending ? ` (${digits(pending)[lang]})` : '') }]} />
        <div className="ml-auto flex gap-2.5 max-sm:w-full max-sm:[&>.btn]:flex-1">
          <button className="btn" onClick={excel}><Icon name="download" size={19} />{t('Excel', 'এক্সেল')}</button>
          <button className="btn" onClick={() => setShare(true)}><Icon name="share" size={19} />{t('Share the accounts', 'হিসাব পাঠান')}</button>
        </div>
      </div>
      {view === 'list' ? <Entries a={a} onFees={() => setView('fees')} /> : view === 'plan' ? <Costing a={a} /> : view === 'fees' ? <Fees a={a} /> : <Submissions />}
      {share && <ShareWindow title={t('Share the accounts', 'হিসাব পাঠান')} name={`${say(e.title)} - ${t('accounts', 'হিসাব')}`} looks={PLANS} look={e.look || lookFor(e.title)} onLook={id => change({ look: id })} make={make} text={text} onClose={() => setShare(false)}>
        <p className="hint rounded-xl bg-blue-wash p-3.5">{t('Only group totals are shown, without names. Unpaid costs are not included.', 'শুধু প্রতিটি খাতের মোট দেখা যায়, নাম থাকে না। অপরিশোধিত খরচ বাদ থাকে।')}</p>
      </ShareWindow>}
    </main>
  );
}

/** The five sums everybody asks for. What is left is the one that counts, so it stands out. */
function Sums({ a, onFees }: { a: Accounts; onFees: () => void }) {
  const { t, say } = useApp(), short = a.left < 0;
  const cell = (name: string, n: number, more = '', action?: React.ReactNode) => <div className={`flex flex-col justify-center gap-0.5 px-5 py-3.5 max-sm:px-4 ${more}`}><dt className="hint">{name}</dt><dd className="text-[1.3rem] leading-tight font-bold tabular-nums">{say(taka(n))}</dd>{action}</div>;
  return (
    <dl className="panel grid grid-cols-2 overflow-hidden lg:grid-cols-[1.35fr_repeat(4,1fr)] [&>*+*]:border-line max-lg:[&>*:nth-child(n+2)]:border-t max-lg:[&>*:nth-child(odd)]:border-l lg:[&>*+*]:border-l">
      <div className={`flex flex-col justify-center gap-0.5 px-5 py-4 max-lg:col-span-2 max-sm:px-4 ${short ? 'bg-red-wash text-red' : 'bg-ink text-white'}`}>
        <dt className="font-medium">{short ? t('Short by', 'ঘাটতি') : t('Left in hand', 'হাতে আছে')}</dt><dd className="text-[2rem] leading-none font-extrabold tracking-tight tabular-nums">{say(taka(Math.abs(a.left)))}</dd>
      </div>
      {cell(t('Came in', 'এসেছে'), a.came)}
      {cell(t('Went out', 'খরচ হয়েছে'), a.went)}
      {cell(t('Still to come', 'আরও আসবে'), a.toGet, '', a.feesDue > 0 && <button className="link w-fit text-[0.94rem]" onClick={onFees}>{t('See who owes', 'কার বাকি দেখুন')}</button>)}
      {cell(t('Still to pay', 'দিতে বাকি'), a.toPay)}
    </dl>
  );
}

// ---- Income and costs ----

function Entries({ a, onFees }: { a: Accounts; onFees: () => void }) {
  const { t, say, lang, note, save } = useApp(), { event, money: items, putMoney, dropMoney } = useEvent(), e = event.data;
  const [show, setShow] = useState('all'), [open, setOpen] = useState<MoneyItem | null>(null), [fresh, setFresh] = useState('');
  const used = e.budget.filter(b => items.some(x => x.line === b.id));
  const list = items.filter(x => show === 'all' || x.kind === show || (show === 'open' && !x.paid) || x.line === show).sort((x, y) => y.date.localeCompare(x.date) || y.updatedAt.localeCompare(x.updatedAt));
  const waiting = items.filter(x => !x.paid).length, group = (x: MoneyItem) => e.budget.find(b => b.id === x.line);
  const pay = async (x: MoneyItem) => { const done = await save(saveMoney(event.id, x.id, { paid: true, date: today() })); if (done) putMoney(done); };
  const remove = async (x: MoneyItem) => {
    if (!(await save(removeMoney(event.id, x.id)))) return;
    dropMoney(x.id); setOpen(null);
    note(t(`“${x.what}” removed`, `“${x.what}” মুছে ফেলা হয়েছে`), { action: { label: t('Bring back', 'ফিরিয়ে আনুন'), run: async () => { if (await save(removeMoney(event.id, x.id, true))) putMoney(x); } } });
  };
  return (
    <>
      <AddEntry onAdded={x => { setFresh(x.id); setShow(s => (s === 'all' || s === x.kind ? s : 'all')); }} onMore={setOpen} />
      {items.length > 0 && (
        <Select small hideLabel className="w-60 max-sm:w-full" label={t('Show', 'দেখান')} value={show} onChange={setShow} options={[{ value: 'all', label: t('Everything', 'সব') }, { value: 'out', label: t('Only costs', 'শুধু খরচ') }, { value: 'in', label: t('Only income', 'শুধু আয়') }, ...(waiting ? [{ value: 'open', label: t(`Not paid yet (${waiting})`, `এখনো বাকি (${waiting})`) }] : []), ...used.map(b => ({ value: b.id, label: say(b.label) }))]} />
      )}
      <ul className="panel divide-y divide-line">
        {['all', 'in'].includes(show) && a.fees.length > 0 && (
          <li className="flex items-center gap-x-4 px-4 py-2.5 sm:px-5">
            <span className="w-24 shrink-0 text-soft max-sm:hidden">{t('Fees', 'ফি')}</span>
            <span className="min-w-0 flex-1 leading-snug"><span className="font-semibold">{t('Registration fees', 'নিবন্ধন ফি')}</span><span className="hint block">{t('Calculated from the People list', 'নামের তালিকা থেকে হিসাব করা')}, <button className="link" onClick={onFees}>{t('see the fees', 'ফি দেখুন')}</button></span></span>
            <strong className="text-green tabular-nums">+ {say(taka(a.feesIn))}</strong><span className="w-[4.25rem] shrink-0 max-sm:hidden" />
          </li>
        )}
        {list.map(x => {
          const d = dateParts(x.date), more = [say(group(x)?.label) || t('Other', 'অন্যান্য'), x.who, x.method, x.note].filter(Boolean).join(', ');
          return (
            <li key={x.id} className={`group flex items-center gap-x-4 gap-y-1.5 px-4 py-2.5 transition-colors last:rounded-b-[0.85rem] first:rounded-t-[0.85rem] max-sm:flex-wrap max-sm:gap-x-2.5 sm:px-5 ${x.id === fresh ? 'bg-green-wash' : 'hover:bg-pale'}`}>
              <span className="w-24 shrink-0 text-soft tabular-nums max-sm:hidden">{d ? say(d.short) : ''}</span>
              <button className="min-w-0 flex-1 rounded text-left leading-snug max-sm:basis-[55%]" onClick={() => setOpen(x)}><span className="font-semibold group-hover:text-blue-deep">{x.what}</span><span className="hint block"><span className="sm:hidden">{d ? `${say(d.short)}, ` : ''}</span>{more}</span></button>
              {x.receipt && <a className="act max-sm:hidden" data-tip={t('See the receipt', 'রসিদ দেখুন')} aria-label={t('See the receipt', 'রসিদ দেখুন')} href={imageUrl(x.receipt.id)} target="_blank" rel="noreferrer"><Icon name="photo" size={17} /></a>}
              <strong className={`tabular-nums whitespace-nowrap ${x.kind === 'in' ? 'text-green' : ''} ${x.paid ? '' : 'opacity-70'}`}>{x.kind === 'in' ? '+' : '−'} {say(taka(x.amount))}</strong>
              {!x.paid && <span className="flex items-center gap-2 max-sm:order-last max-sm:w-full"><span className="tag bg-amber-wash text-amber">{x.kind === 'in' ? t('To come', 'আসবে') : t('To pay', 'দিতে হবে')}</span><button className="btn btn-sm !min-h-8 !px-2.5" onClick={() => pay(x)}><Icon name="check" size={16} />{x.kind === 'in' ? t('Received', 'পেয়েছি') : t('Paid', 'দিয়েছি')}</button></span>}
              <span className="flex shrink-0 gap-1"><IconButton icon="edit" label={t('Edit', 'সম্পাদনা')} onClick={() => setOpen(x)} /><IconButton icon="trash" tone="red" className="max-sm:hidden" label={t('Remove', 'মুছুন')} onClick={() => remove(x)} /></span>
            </li>
          );
        })}
        {!list.length && <li className="px-5 py-8 text-center text-soft">{items.length ? t('Nothing here', 'এখানে কিছু নেই') : t('Enter the first expense or income above. The totals are calculated automatically.', 'উপরে প্রথম খরচ বা আয় লিখুন। মোট হিসাব স্বয়ংক্রিয়ভাবে হয়।')}</li>}
      </ul>
      {open && <Entry item={open} lang={lang} onClose={() => setOpen(null)} onRemove={open.id ? () => remove(open) : undefined} />}
    </>
  );
}

/** One line is enough: what for and how much. The group is guessed from the words; the rest appears once something is typed. */
function AddEntry({ onAdded, onMore }: { onAdded: (m: MoneyItem) => void; onMore: (m: MoneyItem) => void }) {
  const { t, say, save } = useApp(), { event, putMoney } = useEvent(), budget = event.data.budget, box = useRef<HTMLInputElement>(null), sum = useRef<HTMLInputElement>(null);
  const [kind, setKind] = useState<Kind>('out'), [what, setWhat] = useState(''), [amount, setAmount] = useState(''), [picked, setPicked] = useState(''), [date, setDate] = useState(today), [later, setLater] = useState(false), [busy, setBusy] = useState(false);
  const mine = budget.filter(b => b.kind === kind), line = mine.some(b => b.id === picked) ? picked : lineFor(what, kind, budget), begun = Boolean(what.trim() || amount);
  const read = () => {
    // "Buffet lunch 45000" is understood as well: the number at the end is the amount.
    const tail = amount ? null : what.trim().match(/^(.*\S)\s+৳?\s*([\d০-৯][\d০-৯,.]*)\s*(?:taka|tk\.?|টাকা|\/-)?$/i);
    return { what: (tail?.[1] ?? what).trim(), amount: amountOf(tail?.[2] ?? amount) };
  };
  const draft = (): MoneyItem => ({ id: '', updatedAt: '', ...facts() }), facts = () => ({ kind, ...read(), line, date, paid: !later, who: '', method: '', note: '', receipt: null });
  const clear = () => { setWhat(''); setAmount(''); setPicked(''); setLater(false); };
  const add = async () => {
    const x = facts();
    if (!x.what) { box.current?.focus(); return; }
    if (!x.amount) { sum.current?.focus(); return; }
    setBusy(true);
    const done = await save(saveMoney(event.id, null, x));
    setBusy(false);
    if (!done) return;
    putMoney(done); onAdded(done); clear(); box.current?.focus();
  };
  return (
    <form className="panel flex flex-col gap-3 p-3 sm:p-4" onSubmit={x => { x.preventDefault(); add(); }}>
      <div className="flex flex-wrap items-center gap-2.5">
        <Choice small hideLabel className="max-sm:w-full max-sm:[&>div]:w-full max-sm:[&>div>*]:flex-1" label={t('Cost or income', 'খরচ না আয়')} value={kind} onChange={k => { setKind(k); setPicked(''); }} options={[{ value: 'out', label: t('Cost', 'খরচ') }, { value: 'in', label: t('Income', 'আয়') }]} />
        <input ref={box} className="input min-w-0 flex-[1_1_14rem] max-sm:basis-full" placeholder={kind === 'out' ? t('What was it for?', 'কী বাবদ খরচ?') : t('Where did it come from?', 'কোথা থেকে এলো?')} aria-label={kind === 'out' ? t('What was it for?', 'কী বাবদ খরচ?') : t('Where did it come from?', 'কোথা থেকে এলো?')} value={what} onChange={x => setWhat(x.target.value)} />
        <span className="relative w-36 max-sm:min-w-32 max-sm:flex-1"><span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 font-semibold text-soft" aria-hidden>৳</span><input ref={sum} className="input !pl-8 font-semibold tabular-nums" inputMode="decimal" placeholder={t('Amount', 'টাকা')} aria-label={t('Amount in taka', 'টাকার পরিমাণ')} value={amount} onChange={x => setAmount(x.target.value.replace(/[^\d০-৯.,]/g, ''))} /></span>
        <button className="btn btn-main" disabled={busy}><Icon name="plus" size={18} />{t('Add', 'যোগ করুন')}</button>
      </div>
      {begun && (
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2.5">
          <span className="flex items-center gap-2"><span className="hint" id="money-group">{t('Group', 'খাত')}</span><select aria-labelledby="money-group" className="input input-sm !w-auto" value={line} onChange={x => setPicked(x.target.value)}>{mine.map(b => <option key={b.id} value={b.id}>{say(b.label)}</option>)}</select></span>
          <span className="flex items-center gap-2"><span className="hint" id="money-date">{t('Date', 'তারিখ')}</span><input type="date" aria-labelledby="money-date" className="input input-sm !w-auto" value={date} onChange={x => setDate(x.target.value)} /></span>
          <Tick label={kind === 'out' ? t('Not paid yet', 'এখনো দেওয়া হয়নি') : t('Not received yet', 'এখনো পাইনি')} checked={later} onChange={setLater} />
          <button type="button" className="link" onClick={() => { onMore(draft()); clear(); }}>{t('More details', 'আরও তথ্য')}</button>
        </div>
      )}
    </form>
  );
}

/** Everything about one cost or income. An item without an id is new. */
function Entry({ item, lang, onClose, onRemove }: { item: MoneyItem; lang: Lang; onClose: () => void; onRemove?: () => void }) {
  const { t, say, save, note } = useApp(), { event, money: items, putMoney } = useEvent(), budget = event.data.budget;
  const [x, setX] = useState(item), [amount, setAmount] = useState(item.amount ? String(item.amount) : ''), [busy, setBusy] = useState(false), pick = useRef<HTMLInputElement>(null);
  const put = (p: Partial<MoneyItem>) => setX(old => ({ ...old, ...p })), mine = budget.filter(b => b.kind === x.kind), out = x.kind === 'out';
  const ways = [...new Set([lang === 'bn' ? 'নগদ' : 'Cash', 'bKash', 'Nagad', lang === 'bn' ? 'ব্যাংক' : 'Bank', ...items.map(i => i.method)])].filter(Boolean), names = [...new Set(items.map(i => i.who))].filter(Boolean);
  const submit = async () => {
    const { id, kind, date, paid, who, method, note, receipt } = x, c: MoneyChange = { kind, date, paid, who, method, note, receipt, what: x.what.trim(), amount: amountOf(amount), line: mine.some(b => b.id === x.line) ? x.line : lineFor(x.what, kind, budget) };
    if (!c.what || !c.amount) return;
    setBusy(true);
    const done = await save(saveMoney(event.id, id || null, c));
    setBusy(false);
    if (done) { putMoney(done); onClose(); }
  };
  const receipt = async (f?: File) => {
    if (!f) return;
    setBusy(true);
    try { const p = await uploadPhoto(f, true); put({ receipt: p }); } catch (x) { note(reason(x, say) || t('This picture could not be opened. Try a JPG or PNG.', 'ছবিটি খোলা যায়নি। JPG বা PNG দিন।'), { bad: true }); }
    setBusy(false);
  };
  return (
    <Dialog title={item.id ? (out ? t('Edit cost', 'খরচ সম্পাদনা') : t('Edit income', 'আয় সম্পাদনা')) : out ? t('New cost', 'নতুন খরচ') : t('New income', 'নতুন আয়')} ask={JSON.stringify(x) !== JSON.stringify(item) || amountOf(amount) !== item.amount} onClose={onClose} onSubmit={submit}
      foot={<>{onRemove && <button type="button" className="btn btn-bare btn-red mr-auto" onClick={onRemove}><Icon name="trash" size={19} />{t('Remove', 'মুছুন')}</button>}<button type="button" className="btn" onClick={onClose}>{t('Cancel', 'বাতিল')}</button><button className="btn btn-main" disabled={busy || !x.what.trim() || !amountOf(amount)}>{busy ? t('Saving…', 'সংরক্ষণ হচ্ছে…') : t('Save', 'সংরক্ষণ')}</button></>}>
      <div className="grid gap-4 sm:grid-cols-[1fr_10rem]">
        <TextField label={out ? t('What for', 'কী বাবদ') : t('From where', 'কোথা থেকে')} value={x.what} onChange={what => put({ what })} />
        <TextField label={t('Amount (৳)', 'পরিমাণ (৳)')} inputMode="decimal" value={amount} onChange={v => setAmount(v.replace(/[^\d০-৯.,]/g, ''))} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Select label={t('Group', 'খাত')} value={mine.some(b => b.id === x.line) ? x.line : (mine.at(-1)?.id ?? '')} onChange={line => put({ line })} options={mine.map(b => ({ value: b.id, label: say(b.label) }))} />
        <TextField label={t('Date', 'তারিখ')} type="date" value={x.date} onChange={date => put({ date })} />
      </div>
      <Choice label={t('Is it paid?', 'পরিশোধ হয়েছে?')} hideLabel value={x.paid ? 'yes' : 'no'} onChange={v => put({ paid: v === 'yes' })} options={[{ value: 'yes', label: out ? t('Paid', 'দেওয়া হয়েছে') : t('Received', 'পাওয়া গেছে') }, { value: 'no', label: out ? t('Still to pay', 'দিতে বাকি') : t('Still to come', 'আসতে বাকি') }]} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={out ? t('Paid to or by', 'কাকে বা কে দিয়েছেন') : t('Given by', 'কে দিয়েছেন')}>{id => <><input id={id} className="input" list="money-names" value={x.who ?? ''} onChange={v => put({ who: v.target.value })} /><datalist id="money-names">{names.map(n => <option key={n} value={n} />)}</datalist></>}</Field>
        <Field label={t('How', 'মাধ্যম')}>{id => <><input id={id} className="input" list="money-ways" placeholder={t('Cash, bKash, bank', 'নগদ, বিকাশ, ব্যাংক')} value={x.method ?? ''} onChange={v => put({ method: v.target.value })} /><datalist id="money-ways">{ways.map(n => <option key={n} value={n} />)}</datalist></>}</Field>
      </div>
      <TextField label={t('Note', 'মন্তব্য')} value={x.note ?? ''} onChange={v => put({ note: v })} />
      <div className="flex flex-wrap items-center gap-4">
        {x.receipt && <a href={imageUrl(x.receipt.id)} target="_blank" rel="noreferrer" title={t('Open the picture', 'ছবি খুলুন')}><img src={imageUrl(x.receipt.id, true)} alt={t('Receipt', 'রসিদ')} className="h-24 rounded-lg border border-line object-contain" /></a>}
        <button type="button" className="btn btn-sm" disabled={busy} onClick={() => pick.current!.click()}><Icon name="photo" size={17} />{x.receipt ? t('Change the receipt', 'রসিদ বদলান') : t('Add a photo of the receipt', 'রসিদের ছবি যোগ করুন')}</button>
        {x.receipt && <button type="button" className="link" onClick={() => put({ receipt: null })}>{t('Remove', 'মুছুন')}</button>}
        <input ref={pick} type="file" accept="image/*" hidden onChange={v => { const f = v.target.files?.[0]; v.target.value = ''; receipt(f); }} />
      </div>
    </Dialog>
  );
}

// ---- Costing plan ----

function Costing({ a }: { a: Accounts }) {
  const { t, say, lang, ask, note } = useApp(), { event, joining: people, change, editList } = useEvent(), e = event.data;
  const outs = a.lines.filter(x => x.line.kind === 'out'), ins = a.lines.filter(x => x.line.kind === 'in'), fair = Math.ceil(a.need / 10) * 10;
  const [heads, setHeads, flush] = useAutosave(e.expected ? String(e.expected) : '', v => change({ expected: amountOf(v) }));
  const add = (kind: Kind) => editList('budget', [{ id: newKey(), kind, label: { ...bi(), [lang]: kind === 'out' ? t('New group', 'নতুন খাত') : t('New income', 'নতুন আয়') }, plan: 0 }]);
  const setFee = async () => {
    if (a.feesIn && !(await ask(t(`Change the fee from ${taka(e.fee).en} to ${taka(fair).en}?`, `ফি ${taka(e.fee).bn} থেকে ${taka(fair).bn} করবেন?`), t('Yes, change it', 'হ্যাঁ, বদলান'), { text: t('People who have paid the old fee will show the difference as due.', 'যারা আগের ফি দিয়েছেন তাদের বাকি টাকা “বাকি” হিসেবে দেখাবে।') }))) return;
    const old = e.fee; change({ fee: fair });
    note(t(`The fee is now ${taka(fair).en}`, `ফি এখন ${taka(fair).bn}`), { action: { label: t('Undo', 'ফিরিয়ে নিন'), run: () => change({ fee: old }) } });
  };
  const table = (kind: Kind, list: Line[]) => {
    const total = list.reduce((n, x) => n + x.plan, 0), done = list.reduce((n, x) => n + x.done + x.open, 0);
    return (
      <section className="panel px-3 py-3 sm:px-5">
        <div className="grid grid-cols-[1fr_auto] items-end gap-x-3 pt-1 pb-2.5 pl-2 sm:grid-cols-[1fr_17.5rem_9rem_2rem]">
          <h2 className="text-[1.15rem]">{kind === 'out' ? t('Costs', 'খরচ') : t('Income besides the fees', 'ফি ছাড়া অন্য আয়')}</h2><span className="hint max-sm:hidden">{t('Planned', 'পরিকল্পনা')}</span><span className="hint text-right">{kind === 'out' ? t('Spent or owed', 'খরচ ও দেনা') : t('Received or promised', 'প্রাপ্ত ও প্রতিশ্রুত')}</span>
        </div>
        <ul className="flex flex-col divide-y divide-line border-y border-line">{list.map(x => <PlanLine key={x.line.id} x={x} heads={a.planned} />)}</ul>
        <div className="grid grid-cols-[1fr_auto] items-center gap-x-3 pt-3 pb-1 sm:grid-cols-[1fr_17.5rem_9rem_2rem]">
          <button className="btn btn-sm w-fit" onClick={() => add(kind)}><Icon name="plus" size={17} />{t('Add a group', 'খাত যোগ করুন')}</button>
          <strong className="text-[1.1rem] tabular-nums max-sm:text-right">{t('Total', 'মোট')} {say(taka(total))}</strong><strong className={`text-right tabular-nums max-sm:hidden ${kind === 'out' && done > total && total ? 'text-red' : ''}`}>{say(taka(done))}</strong>
        </div>
      </section>
    );
  };
  return (
    <div className="flex items-start gap-5 max-lg:flex-col-reverse">
      <div className="flex min-w-0 flex-1 flex-col gap-4 max-lg:w-full">{table('out', outs)}{table('in', ins)}</div>
      <aside className="panel sticky top-5 flex w-[19rem] shrink-0 flex-col gap-4 p-5 max-lg:static max-lg:w-full">
        <div onBlur={flush}><TextField label={t('People to plan for', 'কত জনের জন্য')} inputMode="numeric" placeholder={digits(a.heads)[lang]} value={heads} onChange={v => setHeads(v.replace(/[^\d০-৯]/g, ''))} hint={t(`${a.heads} are in the list now, with family`, `তালিকায় এখন পরিবারসহ ${a.heads} জন`)} /></div>
        <dl className="flex flex-col gap-1.5 border-t border-line pt-4 tabular-nums [&>div]:flex [&>div]:justify-between [&>div]:gap-4">
          <div><dt className="text-soft">{t('Expected costs', 'সম্ভাব্য খরচ')}</dt><dd className="font-semibold">{say(taka(a.cost))}</dd></div>
          {a.over > 0 && <p className="hint -mt-1">{t(`${taka(a.over).en} more than planned was spent already`, `এর মধ্যে পরিকল্পনার বেশি খরচ ${taka(a.over).bn}`)}</p>}
          {a.other > 0 && <div><dt className="text-soft">{t('Other income', 'অন্য আয়')}</dt><dd className="font-semibold">− {say(taka(a.other))}</dd></div>}
          <div><dt className="text-soft">{t('Shared by', 'ভাগ হবে')}</dt><dd className="font-semibold">{t(`${a.payers} who pay`, `${a.payers} জনে`)}</dd></div>
        </dl>
        <div className="rounded-xl bg-blue-wash p-4">
          <p className="font-medium">{t('Fee needed for each', 'জনপ্রতি ফি দরকার')}</p><p className="text-[2rem] leading-tight font-extrabold tracking-tight text-blue-deep tabular-nums">{say(taka(fair))}</p>
          <p className="hint">{!a.cost ? t('Enter the planned cost of each group.', 'প্রতিটি খাতের পরিকল্পিত খরচ লিখুন।') : e.fee === fair ? t('This is the fee now.', 'এখন এটিই ফি।') : e.fee > fair ? t(`The fee is ${taka(e.fee).en}, so ${taka((e.fee - a.need) * a.payers).en} should be left over.`, `ফি এখন ${taka(e.fee).bn}, তাই ${taka((e.fee - a.need) * a.payers).bn} বাড়তি থাকার কথা।`) : e.fee ? t(`The fee is ${taka(e.fee).en}, so ${taka((a.need - e.fee) * a.payers).en} will be missing.`, `ফি এখন ${taka(e.fee).bn}, তাই ${taka((a.need - e.fee) * a.payers).bn} কম পড়বে।`) : t('No fee is set yet.', 'এখনো ফি ঠিক করা হয়নি।')}</p>
          {a.cost > 0 && e.fee !== fair && (e.fee < a.need || !a.feesIn) && <button className="btn btn-sm mt-3" onClick={setFee}>{t(`Set the fee to ${taka(fair).en}`, `ফি ${taka(fair).bn} করুন`)}</button>}
        </div>
        {!people.length && !e.expected && <p className="hint">{t('Enter the expected number of people to calculate the fee.', 'ফি হিসাব করতে সম্ভাব্য লোকসংখ্যা লিখুন।')}</p>}
      </aside>
    </div>
  );
}

function PlanLine({ x: { line, plan, done, open }, heads }: { x: Line; heads: number }) {
  const { t, say, lang, note } = useApp(), { editList } = useEvent(), [v, set, flush] = useAutosave<BudgetLine>(line, b => editList('budget', [b])), [amount, setAmount] = useState(line.plan ? String(line.plan) : ''), [seen, setSeen] = useState(line.plan);
  if (seen !== line.plan) { setSeen(line.plan); if (amountOf(amount) !== line.plan) setAmount(line.plan ? String(line.plan) : ''); }
  const put = (p: Partial<BudgetLine>) => set(old => ({ ...old, ...p })), used = done + open, over = line.kind === 'out' && plan > 0 && used > plan;
  const remove = () => { editList('budget', [], [line.id]); note(t(`“${say(line.label)}” removed`, `“${say(line.label)}” মুছে ফেলা হয়েছে`), { action: { label: t('Bring back', 'ফিরিয়ে আনুন'), run: () => editList('budget', [v]) } }); };
  return (
    <li className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1.5 py-2 sm:grid-cols-[1fr_17.5rem_9rem_2rem]">
      <input className="quiet font-semibold" aria-label={t('Group', 'খাত')} value={v.label[lang] || v.label.en || v.label.bn} onChange={b => put({ label: typedOver(v.label, b.target.value, lang) })} onBlur={flush} />
      <div className="flex items-center gap-2 max-sm:col-span-2 max-sm:row-start-2 max-sm:pl-2">
        <span className="relative w-28 shrink-0"><span className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-soft" aria-hidden>৳</span><input className="input input-sm !pl-6 tabular-nums" inputMode="decimal" placeholder="0" aria-label={t(`Planned for ${say(line.label)}`, `${say(line.label)}-এর পরিকল্পনা`)} value={amount} onChange={b => { const s = b.target.value.replace(/[^\d০-৯.,]/g, ''); setAmount(s); put({ plan: amountOf(s) }); }} onBlur={flush} /></span>
        {line.kind === 'out' && <select className="input input-sm !w-[8.6rem] shrink-0" aria-label={t('For the event or for each person', 'মোট নাকি জনপ্রতি')} value={v.each ? 'each' : 'all'} onChange={b => { put({ each: b.target.value === 'each' }); flush(); }}><option value="all">{t('in total', 'মোট')}</option><option value="each">{t('per person', 'জনপ্রতি')}</option></select>}
      </div>
      <div className="flex flex-col gap-1 text-right tabular-nums max-sm:col-start-2 max-sm:row-start-1">
        <span className={over ? 'font-semibold text-red' : used ? 'font-semibold' : 'text-soft'}>{say(taka(used))}</span>
        {plan > 0 && <span className="h-1.5 overflow-hidden rounded-full bg-line max-sm:w-20 max-sm:self-end" aria-hidden><span className={`block h-full rounded-full ${over ? 'bg-red' : 'bg-blue'}`} style={{ width: `${Math.min(100, (used / plan) * 100)}%` }} /></span>}
      </div>
      <IconButton icon="trash" tone="red" className="max-sm:hidden" label={t('Remove', 'মুছুন')} onClick={remove} />
      {v.each && plan > 0 && <p className="hint -mt-1 tabular-nums max-sm:col-span-2 max-sm:pl-2 sm:col-start-2">{t(`for ${heads} people: ${taka(plan).en}`, `${heads} জনের জন্য ${taka(plan).bn}`)}{over ? `, ${t('over the plan', 'পরিকল্পনার বেশি')}` : ''}</p>}
      {!v.each && over && <p className="-mt-1 text-[0.95rem] text-red max-sm:col-span-2 max-sm:pl-2 sm:col-start-2">{t(`${taka(used - plan).en} over the plan`, `পরিকল্পনার চেয়ে ${taka(used - plan).bn} বেশি`)}</p>}
    </li>
  );
}

// ---- Fees ----

function Fees({ a }: { a: Accounts }) {
  const { t, say, lang, save, note } = useApp(), { event, joining: people, change, putPeople, designFor } = useEvent(), e = event.data;
  const owing = a.fees.filter(x => x.due > 0), [show, setShow] = useState<'due' | 'all'>(owing.length ? 'due' : 'all'), [find, setFind] = useState('');
  const [fee, setFee, flush] = useAutosave(e.fee ? String(e.fee) : '', v => change({ fee: amountOf(v) }));
  // Some designs print the amount. Those cards have to be printed again after a change, the others not.
  const pay = async (p: Person, amount: number) => { const same = !/"paid"|\{\{\s*paid\s*\}\}/.test(JSON.stringify(designFor(p))), old = p.data.paid ?? ''; const done = await save(patchPeople(event.id, [p.id], { paid: amount ? String(amount) : '' }, same)); if (!done) return; putPeople(done); note(t(`${nameOf(p)}: ${taka(amount).en} paid`, `${nameOf(p)}: ${taka(amount).bn} পরিশোধ`), { action: { label: t('Undo', 'ফিরিয়ে নিন'), run: async () => { const back = await save(patchPeople(event.id, [p.id], { paid: old }, same)); if (back) putPeople(back); } } }); };
  const nameOf = (p: Person) => (lang === 'bn' ? p.data.name_bn || p.data.name : p.data.name || p.data.name_bn) || t('No name', 'নাম নেই');
  const q = find.trim().toLowerCase(), list = (show === 'due' ? owing : a.fees).filter(x => !q || saysText(x.p.data, q));
  const remind = (p: Person, due: number) => {
    const date = dateParts(e.date), say2 = (b?: Bi) => sayIn(b, lang), sum = say2(taka(due)), pay = say2(e.payment);
    const words = lang === 'bn' ? `প্রিয় ${nameOf(p)},\n${say2(e.title)}${date ? ` (${date.plain.bn})` : ''}-এর নিবন্ধন ফি ${sum} এখনো বাকি আছে।${pay ? `\n${pay}` : ''}\nধন্যবাদ, ${say2(e.orgShort)}` : `Dear ${nameOf(p)},\nThe registration fee for ${say2(e.title)}${date ? ` (${date.plain.en})` : ''} is still due: ${sum}.${pay ? `\n${pay}` : ''}\nThank you, ${say2(e.orgShort)}`;
    return `https://wa.me/88${p.data.mobile}?text=${encodeURIComponent(words.replace(/\u00a0/g, ' '))}`;
  };
  if (!people.length) return <Empty title={t('Nobody is in the list yet', 'তালিকায় এখনো কেউ নেই')}><p>{t('Fees are calculated from the People tab.', 'ফি নামের তালিকা থেকে হিসাব করা হয়।')}</p></Empty>;
  return (
    <>
      <section className="panel flex flex-wrap items-start gap-x-8 gap-y-4 px-5 py-4">
        <div className="w-36" onBlur={flush}><TextField label={t('Fee per person (৳)', 'জনপ্রতি ফি (৳)')} inputMode="numeric" value={fee} onChange={v => setFee(v.replace(/[^\d০-৯]/g, ''))} /></div>
        <div className="flex flex-col gap-2.5"><span className="label">{t('Who pays no fee?', 'কাদের ফি লাগবে না?')}</span>
          <div role="group" aria-label={t('Who pays no fee?', 'কাদের ফি লাগবে না?')} className="flex flex-wrap gap-2">{e.passTypes.map(p => <button key={p.id} type="button" className="chip !min-h-9" aria-pressed={!!p.free} onClick={() => change({ passTypes: e.passTypes.map(x => (x.id === p.id ? { ...x, free: !p.free } : x)) })}>{p.free && <Icon name="check" size={16} />}{say(p.label)}</button>)}</div></div>
      </section>
      <div className="flex flex-wrap items-center gap-2.5">
        <Choice small hideLabel label={t('Show', 'দেখান')} value={show} onChange={setShow} options={[{ value: 'due', label: t(`Still to pay (${owing.length})`, `বাকি আছে (${owing.length})`) }, { value: 'all', label: t(`Everyone (${people.length})`, `সবাই (${people.length})`) }]} />
        <label className="relative min-w-52 flex-1 sm:max-w-xs"><span className="sr-only">{t('Search people', 'নাম খুঁজুন')}</span><Icon name="search" size={18} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-soft" /><input type="search" className="input !min-h-[2.6rem] !pl-9" placeholder={t('Search name, ID or mobile', 'নাম, আইডি বা মোবাইল')} value={find} onChange={x => setFind(x.target.value)} /></label>
      </div>
      <ul className="panel divide-y divide-line">
        {list.length > 0 && <li aria-hidden className="hint flex gap-x-4 px-5 py-2 max-md:hidden"><span className="flex-[1_1_12rem]">{t('Name', 'নাম')}</span><span className="w-40">{t('Fee', 'ফি')}</span><span className="w-28 text-right">{t('Paid', 'পরিশোধ')}</span><span className="w-[12.4rem]" /></li>}
        {list.map(({ p, paid, owed, due, free }) => (
          <li key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2.5 sm:px-5">
            <span className="min-w-0 flex-[1_1_12rem] leading-snug"><span className="font-semibold">{nameOf(p)}</span><span className="hint block tabular-nums">{[p.data.member_id && digits(p.data.member_id)[lang], p.data.mobile && digits(p.data.mobile)[lang]].filter(Boolean).join(', ')}</span></span>
            <span className="hint w-40 tabular-nums max-md:hidden">{free ? t('No fee', 'ফি নেই') : personsOf(p) > 1 ? t(`${personsOf(p)} people: ${taka(owed).en}`, `${personsOf(p)} জন: ${taka(owed).bn}`) : say(taka(owed))}</span>
            <PaidBox key={paid} value={paid} name={nameOf(p)} onSave={n => pay(p, n)} />
            <span className="flex min-w-[12.4rem] items-center justify-end gap-1.5 max-sm:min-w-0 max-sm:flex-1">{due > 0 ? <><button className="btn btn-sm btn-soft !min-h-8 !px-2.5" onClick={() => pay(p, owed)}><Icon name="check" size={16} />{t(`Paid ${taka(due).en}`, `${taka(due).bn} পেয়েছি`)}</button>{isMobile(p.data.mobile ?? '') && <a className="act" data-tip={t('Remind on WhatsApp', 'হোয়াটসঅ্যাপে মনে করান')} aria-label={t(`Remind ${nameOf(p)} on WhatsApp`, `${nameOf(p)}-কে হোয়াটসঅ্যাপে মনে করান`)} href={remind(p, due)} target="_blank" rel="noreferrer"><Icon name="chat" size={18} /></a>}</> : <span className="tag bg-green-wash text-green"><Icon name="check" size={15} />{free && !paid ? t('No fee', 'ফি নেই') : t('Paid', 'পরিশোধিত')}</span>}</span>
          </li>
        ))}
        {!list.length && <li className="px-5 py-8 text-center text-soft">{q ? t('No matches found', 'কোনো মিল পাওয়া যায়নি') : t('Everyone has paid.', 'সবাই ফি দিয়েছেন।')}</li>}
      </ul>
    </>
  );
}

/** The amount somebody has paid, changed where it stands. */
function PaidBox({ value, name, onSave }: { value: number; name: string; onSave: (n: number) => void }) {
  const { t } = useApp(), [v, set] = useState(value ? String(value) : ''), send = () => { if (amountOf(v) !== value) onSave(amountOf(v)); };
  return <span className="relative w-28"><span className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-soft" aria-hidden>৳</span><input className="input input-sm !pl-6 text-right tabular-nums" inputMode="numeric" placeholder="0" aria-label={t(`Paid by ${name}`, `${name} দিয়েছেন`)} value={v} onChange={e => set(e.target.value.replace(/[^\d০-৯.,]/g, ''))} onBlur={send} onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }} /></span>;
}

// ---- Payment submissions ----

const STATUS_STYLE: Record<PaymentSubmission['status'], string> = { pending: 'bg-amber-wash text-amber', verified: 'bg-green-wash text-green', rejected: 'bg-red-wash text-red' };

function Submissions() {
  const { t, say, lang, save, note, ask } = useApp(), { event, people, paymentSubmissions: subs, putPaymentSub, dropPaymentSub } = useEvent();
  const [filter, setFilter] = useState<'all' | PaymentSubmission['status']>('all'), [find, setFind] = useState(''), [open, setOpen] = useState<PaymentSubmission | null>(null);
  const statusLabel = (s: PaymentSubmission['status']) => s === 'pending' ? t('Pending', 'অপেক্ষমাণ') : s === 'verified' ? t('Verified', 'যাচাইকৃত') : t('Rejected', 'প্রত্যাখ্যাত');
  const nameOf = (personId: string) => { const p = people.find(x => x.id === personId); return p ? (lang === 'bn' ? p.data.name_bn || p.data.name : p.data.name || p.data.name_bn) || t('No name', 'নাম নেই') : t('Unknown', 'অজানা'); };
  const q = find.trim().toLowerCase();
  const list = (subs ?? []).filter(s => (filter === 'all' || s.status === filter) && (!q || nameOf(s.personId).toLowerCase().includes(q) || s.transactionId.toLowerCase().includes(q) || s.method.toLowerCase().includes(q)));
  const counts = { pending: (subs ?? []).filter(s => s.status === 'pending').length, verified: (subs ?? []).filter(s => s.status === 'verified').length, rejected: (subs ?? []).filter(s => s.status === 'rejected').length };

  const verify = async (s: PaymentSubmission) => {
    const done = await save(savePaymentSubmission(event.id, s.id, { status: 'verified' }));
    if (done) { putPaymentSub(done); note(t('Payment verified', 'পেমেন্ট যাচাই হয়েছে')); setOpen(null); }
  };
  const reject = async (s: PaymentSubmission, reason = '') => {
    if (!reason && !(await ask(t('Reject this payment?', 'এই পেমেন্ট প্রত্যাখ্যান করবেন?'), t('Yes, reject', 'হ্যাঁ, প্রত্যাখ্যান'), { red: true, text: t('You can add a reason in the details view.', 'বিস্তারিত থেকে কারণ যোগ করতে পারবেন।') }))) return;
    const done = await save(savePaymentSubmission(event.id, s.id, { status: 'rejected', rejectReason: reason }));
    if (done) { putPaymentSub(done); note(t('Payment rejected', 'পেমেন্ট প্রত্যাখ্যাত')); setOpen(null); }
  };
  const remove = async (s: PaymentSubmission) => {
    if (!(await ask(t('Remove this payment submission?', 'এই পেমেন্ট মুছবেন?'), t('Yes, remove', 'হ্যাঁ, মুছুন'), { red: true }))) return;
    if (await save(removePaymentSubmission(event.id, s.id)) !== undefined) { dropPaymentSub(s.id); note(t('Payment removed', 'পেমেন্ট মুছে ফেলা হয়েছে')); setOpen(null); }
  };
  const revert = async (s: PaymentSubmission) => {
    const done = await save(savePaymentSubmission(event.id, s.id, { status: 'pending', rejectReason: '' }));
    if (done) { putPaymentSub(done); note(t('Reverted to pending', 'অপেক্ষমাণে ফিরিয়ে আনা হয়েছে')); setOpen(null); }
  };

  if (!subs?.length) return <Empty title={t('No payment submissions yet', 'এখনো কোনো পেমেন্ট জমা হয়নি')}><p>{t('Payment submissions from registrations will appear here.', 'নিবন্ধন থেকে পেমেন্ট জমা এখানে দেখা যাবে।')}</p></Empty>;
  return (
    <>
      <div className="flex flex-wrap items-center gap-2.5">
        <Choice small hideLabel label={t('Filter', 'ফিল্টার')} value={filter} onChange={setFilter} options={[{ value: 'all', label: t(`All (${subs.length})`, `সব (${subs.length})`) }, { value: 'pending', label: t(`Pending (${counts.pending})`, `অপেক্ষমাণ (${counts.pending})`) }, { value: 'verified', label: t(`Verified (${counts.verified})`, `যাচাইকৃত (${counts.verified})`) }, { value: 'rejected', label: t(`Rejected (${counts.rejected})`, `প্রত্যাখ্যাত (${counts.rejected})`) }]} />
        <label className="relative min-w-52 flex-1 sm:max-w-xs"><span className="sr-only">{t('Search', 'খুঁজুন')}</span><Icon name="search" size={18} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-soft" /><input type="search" className="input !min-h-[2.6rem] !pl-9" placeholder={t('Search name, TxID or method', 'নাম, TxID বা মাধ্যম')} value={find} onChange={x => setFind(x.target.value)} /></label>
      </div>
      <ul className="panel divide-y divide-line">
        {list.map(s => {
          const d = dateParts(s.date);
          return (
            <li key={s.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 hover:bg-pale sm:px-5">
              <div className="min-w-0 flex-[1_1_12rem] leading-snug">
                <span className="font-semibold">{nameOf(s.personId)}</span>
                <span className="hint block">{[s.method, s.transactionId && `TxID: ${s.transactionId}`].filter(Boolean).join(' · ')}</span>
              </div>
              <span className="hint tabular-nums max-sm:hidden">{d ? say(d.short) : s.date}</span>
              <strong className="tabular-nums text-green">{say(taka(s.amount))}</strong>
              <span className={`tag ${STATUS_STYLE[s.status]}`}>{statusLabel(s.status)}</span>
              <span className="flex shrink-0 gap-1">
                {s.status === 'pending' && <><button className="btn btn-sm btn-soft !min-h-8 !px-2.5" onClick={() => verify(s)}><Icon name="check" size={16} />{t('Verify', 'যাচাই')}</button><button className="btn btn-sm btn-bare btn-red !min-h-8 !px-2.5" onClick={() => reject(s)}><Icon name="close" size={16} />{t('Reject', 'প্রত্যাখ্যান')}</button></>}
                {s.status !== 'pending' && <button className="btn btn-sm !min-h-8 !px-2.5" onClick={() => revert(s)}><Icon name="back" size={16} />{t('Revert', 'ফেরান')}</button>}
                <IconButton icon="edit" label={t('Details', 'বিস্তারিত')} onClick={() => setOpen(s)} />
              </span>
            </li>
          );
        })}
        {!list.length && <li className="px-5 py-8 text-center text-soft">{t('No matching submissions', 'কোনো মিল পাওয়া যায়নি')}</li>}
      </ul>
      {open && <SubmissionDetail sub={open} onClose={() => setOpen(null)} onVerify={() => verify(open)} onReject={reason => reject(open, reason)} onRevert={() => revert(open)} onRemove={() => remove(open)} />}
    </>
  );
}

function SubmissionDetail({ sub: s, onClose, onVerify, onReject, onRevert, onRemove }: { sub: PaymentSubmission; onClose: () => void; onVerify: () => void; onReject: (reason: string) => void; onRevert: () => void; onRemove: () => void }) {
  // Also those who wait to be accepted: they have paid, but do not take part yet.
  const { t, say, lang, save, note } = useApp(), { event, people } = useEvent(), origin = useOrigin();
  const copyLink = async () => {
    const f = await save(regForm(event.id));
    if (!f) return;
    if (!f.code) return note(t('The form was deleted, so there is no link.', 'ফর্মটি মুছে ফেলা হয়েছে, তাই লিংক নেই।'), { bad: true });
    await navigator.clipboard.writeText(`${new URL(pathOf(event.data, 'r', f.code, origin), location.origin).href}?l=${lang}&p=${s.id}`); note(t('Link copied', 'লিংক কপি হয়েছে'));
  };
  const p = people.find(x => x.id === s.personId), name = p ? (lang === 'bn' ? p.data.name_bn || p.data.name : p.data.name || p.data.name_bn) || t('No name', 'নাম নেই') : t('Unknown', 'অজানা');
  const d = dateParts(s.date), statusLabel = s.status === 'pending' ? t('Pending', 'অপেক্ষমাণ') : s.status === 'verified' ? t('Verified', 'যাচাইকৃত') : t('Rejected', 'প্রত্যাখ্যাত');
  const [reason, setReason] = useState(s.rejectReason);
  return (
    <Dialog title={t('Payment details', 'পেমেন্টের বিস্তারিত')} onClose={onClose}
      foot={<><button type="button" className="btn btn-bare btn-red mr-auto" onClick={onRemove}><Icon name="trash" size={19} />{t('Remove', 'মুছুন')}</button>{s.status === 'pending' ? <><button type="button" className="btn btn-red" onClick={() => onReject(reason)}>{t('Reject', 'প্রত্যাখ্যান')}</button><button type="button" className="btn btn-main" onClick={onVerify}><Icon name="check" size={18} />{t('Verify', 'যাচাই')}</button></> : <button type="button" className="btn" onClick={onRevert}><Icon name="back" size={18} />{t('Revert to pending', 'অপেক্ষমাণে ফেরান')}</button>}</>}>
      <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 [&>dt]:font-medium [&>dt]:text-soft">
        <dt>{t('Name', 'নাম')}</dt><dd className="font-semibold">{name}</dd>
        <dt>{t('Method', 'মাধ্যম')}</dt><dd>{s.method || '—'}</dd>
        <dt>{t('Transaction ID', 'লেনদেন আইডি')}</dt><dd className="font-mono text-[0.95rem]">{s.transactionId || '—'}</dd>
        <dt>{t('Amount', 'পরিমাণ')}</dt><dd className="font-semibold tabular-nums">{say(taka(s.amount))}</dd>
        {s.persons > 0 && <><dt>{t('Fee', 'ফি')}</dt><dd className="tabular-nums">{say(digits(s.persons))} × {say(taka(s.fee))}{extraOf(s.amount, s.persons, s.fee) > 0 && <> + {say(taka(extraOf(s.amount, s.persons, s.fee)))} {t('additional', 'অতিরিক্ত')}</>}</dd></>}
        <dt>{t('Date', 'তারিখ')}</dt><dd>{d ? say(d.short) : s.date || '—'}</dd>
        <dt>{t('Status', 'অবস্থা')}</dt><dd><span className={`tag ${STATUS_STYLE[s.status]}`}>{statusLabel}</span></dd>
        {s.note && <><dt>{t('Note', 'মন্তব্য')}</dt><dd>{s.note}</dd></>}
      </dl>
      {s.status === 'pending' && <div className="mt-2"><TextField label={t('Reject reason (optional)', 'প্রত্যাখ্যানের কারণ (ঐচ্ছিক)')} value={reason} onChange={setReason} hint={t('Fill in before rejecting', 'প্রত্যাখ্যান করার আগে লিখুন')} /></div>}
      {s.status === 'rejected' && s.rejectReason && <p className="mt-2 rounded-lg bg-red-wash px-3.5 py-2.5 text-red"><strong>{t('Reason', 'কারণ')}:</strong> {s.rejectReason}</p>}
      {s.proofFile && <div className="mt-4"><p className="hint mb-2">{t('Proof of payment', 'পেমেন্টের প্রমাণ')}</p>{!s.pdf && <a href={imageUrl(s.proofFile)} target="_blank" rel="noreferrer"><img src={imageUrl(s.proofFile, true)} alt={t('Payment proof', 'পেমেন্টের প্রমাণ')} className="max-h-64 rounded-lg border border-line object-contain" /></a>}<a className="btn btn-sm mt-2" href={imageUrl(s.proofFile)} download={s.pdf ? 'payment-proof.pdf' : 'payment-proof'}><Icon name="download" size={16} />{s.pdf ? t('Download the PDF', 'PDF ডাউনলোড') : t('Download', 'ডাউনলোড')}</a></div>}
      <div className="mt-4 flex flex-col items-start gap-1"><button type="button" className="btn btn-sm" onClick={copyLink}><Icon name="copy" size={16} />{t('Copy the link for the member', 'সদস্যের লিংক কপি')}</button><p className="hint">{t('There the member sees the status and the reason, and can correct a rejected payment.', 'সেখানে সদস্য অবস্থা ও কারণ দেখেন, এবং প্রত্যাখ্যাত পেমেন্ট সংশোধন করতে পারেন।')}</p></div>
    </Dialog>
  );
}
