import { PaymentPage } from '@/components/guest/PaymentPage';
import type { Pay } from '@/components/guest/PayBox';
import { RegisterPage } from '@/components/guest/RegisterPage';
import type { Lang } from '@/cards/types';
import { optionText, optionValue } from '@/lib/form';
import { pathOf } from '@/lib/link';
import { amountTyped, extraOf, leastOf, paysHere, waysOf } from '@/lib/pay';
import { digits, money, say, today } from '@/lib/text';
import type { FormDesign } from '@/lib/types';
import { fromHere } from './api';
import { HOUR, Told } from './env';
import { answersOf, BLOOD, draftOf, enter, formOf, isFull, MOST, type Open } from './forms';
import { MOST_FILE } from './files';
import { addPayment, correctPayment, keepProof, paymentOf, saidOf } from './payments';
import { away, initials, isOver, lost, page, scene, shownOf, type Scene } from './pages';
import { calm, note, noted, place, type Ctx, type Member } from './session';

/** From one home or one network, in an hour. A whole meeting may sit behind one address, so this is generous. */
const HOURLY = 120;
/** The most that is read of a form: its words, and with a payment also a file. A photo that is too large comes in, so the page can say so and keep what was typed. */
const WORDS = 40_000, WITH_FILE = 12_000_000;

type State = 'open' | 'done' | 'over' | 'full' | 'often';
const payOf = (e: Open['e'], lang: Lang, persons: number, fee: number, typed: Record<string, string>): Pay => ({
  fee, note: say(e.payment, lang), persons, least: leastOf(persons, fee), extra: extraOf(amountTyped(typed['pay-amount'] ?? '') ?? 0, persons, fee), today: today(), most: MOST_FILE, money: n => money(n)[lang], number: n => digits(n)[lang],
  ways: waysOf(e).map(m => ({ id: m.id, name: say(m.name, lang), details: say(m.details, lang), how: say(m.instructions, lang), cash: m.cash === true })),
});
/** The page as the committee designed it. */
function drawn(f: Open, s: Scene, at: string, origin: string, state: State, typed: Record<string, string> = {}, wrong: string[] = [], logo?: string) {
  const { e, design: d } = f, { lang } = s, fieldOf = (key: string) => say(e.fields?.find(x => x.key === key)?.label, lang), words = (key: string) => (key === 'department' ? f.departments : key === 'district' ? f.districts : null);
  return <RegisterPage {...s} {...shownOf(e, s, at)} state={state} typed={typed} wrong={wrong} most={MOST} origin={origin} number={n => digits(n)[lang]} color={d.color} logo={logo} columns={d.columns} pay={d.pay && Number(e.fee) > 0 ? payOf(e, lang, d.items.some(x => x.key === 'persons') ? Math.min(MOST, Math.max(1, Number(typed.persons) || 1)) : 1, e.fee, typed) : null}
    fee={d.pay && e.fee ? money(e.fee)[lang] : ''} payment={d.pay ? say(e.payment, lang) : ''} heading={say(d.title, lang)} intro={say(d.intro, lang)} press={say(d.button, lang)} thanks={say(d.thanks, lang)} after={say(d.after, lang)} again={d.again}
    boxes={d.items.map(x => ({ key: x.key, kind: x.kind, must: x.must, label: say(x.label, lang) || fieldOf(x.key), hint: say(x.hint, lang), options: x.key === 'blood' ? BLOOD.map(b => ({ value: b, label: b })) : x.options.map(o => ({ value: optionValue(o), label: optionText(o, lang) })), words: words(x.key)?.map(w => say(w, lang)), cols: x.cols }))} />;
}

/** What the committee sees while designing. */
export async function previewForm(c: Member, event: string, design: FormDesign, lang: Lang, state: 'open' | 'done') {
  const url = new URL(c.url); url.search = `?l=${lang === 'bn' ? 'bn' : 'en'}`;
  const [s, f] = await Promise.all([scene({ ...c, url }), draftOf(c, event, design)]);
  return (await page(drawn(f, s, pathOf(f.e, 'r', 'preview', url.origin), url.origin, state === 'done' ? 'done' : 'open', {}, [], f.e.logo?.id ? `/files/${encodeURIComponent(f.e.logo.id)}?s=thumb` : `data:image/svg+xml,${encodeURIComponent(initials(f.e))}`)).text());
}

type Sent = { form: FormData } | { status: number };
/** What was sent, never more than the form can hold. */
async function sent(c: Ctx, files: boolean): Promise<Sent> {
  const type = c.req.headers.get('content-type') ?? '', parts = files && /^multipart\/form-data\b/i.test(type), most = parts ? WITH_FILE : WORDS;
  if (Number(c.req.headers.get('content-length') ?? 0) > most) return { status: 413 };
  const body = await c.req.arrayBuffer();
  if (body.byteLength > most) return { status: 413 };
  if (!parts) return { form: new URLSearchParams(new TextDecoder().decode(body)) as unknown as FormData };
  try {
    const form = await new Response(body, { headers: { 'content-type': type } }).formData();
    let words = 0; form.forEach(v => { if (typeof v === 'string') words += v.length; });
    return words > WORDS ? { status: 413 } : { form };
  } catch { return { status: 400 }; }
}

/** What became of a payment, for whoever has the private link to it. When it was turned down it can be corrected here, also after the form was closed. */
async function payment(c: Ctx, s: Scene, f: Open, at: string, id: string): Promise<Response> {
  const { lang, t } = s, { e, design: d } = f, p = await paymentOf(c.env, f, id), here = `${at}?l=${lang}&p=${encodeURIComponent(id)}`;
  if (!p) return lost(c, s, t('This link does not work', 'লিংকটি কাজ করছে না'), t('Please check the address, or ask the organisers.', 'ঠিকানাটি দেখে নিন, অথবা আয়োজকদের জিজ্ঞাসা করুন।'));
  const again = p.status === 'rejected' && waysOf(e).length > 0, persons = p.persons || 1, fee = p.fee || e.fee || 0, first = c.url.searchParams.get('ok') === '1' && c.req.method !== 'POST', { when, venue, club, own, title, contact } = shownOf(e, s, at);
  const show = (typed: Record<string, string>, wrong: string[] = [], status = 200, often = false) => page(<PaymentPage {...s} {...{ when, venue, club, own, title, contact, at, here, typed, wrong, often }} origin={c.url.origin} color={d.color} thanks={first ? say(d.thanks, lang) || t('Thank you. Your registration has been received.', 'ধন্যবাদ। আপনার নিবন্ধন গৃহীত হয়েছে।') : ''} after={say(d.after, lang)} more={d.again ? `${at}?l=${lang}` : ''}
    paid={{ status: p.status, reason: p.rejectReason, method: p.method, ref: p.transactionId, amount: money(p.amount)[lang] }} pay={again ? payOf(e, lang, persons, fee, typed) : null} />, status);
  const had = { 'pay-ref': p.transactionId, 'pay-amount': String(p.amount), 'pay-date': p.date, 'pay-method': waysOf(e).find(m => (m.name.en || m.name.bn).trim() === p.method)?.id ?? '' };
  if (c.req.method !== 'POST') return show(had);
  if (!fromHere(c)) return new Response('Not allowed', { status: 403 });
  if (!again) return new Response(null, { status: 303, headers: { location: here } });
  const from = `reg|${await place(c)}`;
  try { calm(from, 20, 60_000); } catch (x) { if (x instanceof Told) return show(had, [], 429, true); throw x; }
  const got = await sent(c, true);
  if ('status' in got) return new Response('This could not be read', { status: got.status });
  const typed: Record<string, string> = {}, wrong: string[] = [], said = await saidOf(got.form, e, persons, fee, typed, wrong);
  if (wrong.length) return show(typed, wrong, 400);
  if ((await noted(c.env, from, HOUR)) >= HOURLY) return show(typed, [], 429, true);
  await note(c.env, from);
  const file = await keepProof(c.env, f, said);
  if (file === false) return show(typed, ['pay-room'], 400);
  await correctPayment(c.env, f, id, said, file);
  return new Response(null, { status: 303, headers: { location: here } });
}

/** The registration form of an event. Everybody gets the same answer, so nobody can find out who is in the list. */
export async function register(c: Ctx, code: string): Promise<Response> {
  if (!['GET', 'HEAD', 'POST'].includes(c.req.method)) return new Response('Not allowed', { status: 405 });
  const [s, f] = await Promise.all([scene(c), formOf(c.env, code)]), { lang, t } = s;
  const mark = c.url.searchParams.get('p');
  if (f && mark !== null) return payment(c, s, f, pathOf(f.e, 'r', code, c.url.origin), mark);
  if (!f?.on) return lost(c, s, t('Registration is not open', 'নিবন্ধন এখন খোলা নেই'), t('The organisers may have closed it. Please ask them for a current link.', 'আয়োজকরা নিবন্ধন বন্ধ করে থাকতে পারেন। অনুগ্রহ করে তাঁদের কাছে বর্তমান লিংকটি চেয়ে নিন।'));
  const { e, design } = f, at = pathOf(e, 'r', code, c.url.origin), other = away(c, e, at), over = isOver(e) || Boolean(design.until && design.until < today()), thanks = `${at}?l=${lang}&ok=1`, go = (to: string) => new Response(null, { status: 303, headers: { location: to } });
  if (other) return other;
  const show = (state: State, typed: Record<string, string> = {}, wrong: string[] = [], status = 200) => page(drawn(f, s, at, c.url.origin, state, typed, wrong), status);
  if (c.req.method !== 'POST') return show(c.url.searchParams.get('ok') === '1' ? 'done' : over ? 'over' : (await isFull(c.env, f)) ? 'full' : 'open');

  if (!fromHere(c)) return new Response('Not allowed', { status: 403 });
  if (over) return show('over');
  const paying = paysHere(e, design);
  if (Number(c.req.headers.get('content-length') ?? 0) > (paying ? WITH_FILE : WORDS)) return new Response('Too much', { status: 413 });
  const from = `reg|${await place(c)}`;
  try { calm(from, 20, 60_000); } catch (x) { if (x instanceof Told) return show('often', {}, [], 429); throw x; }
  const got = await sent(c, paying);
  if ('status' in got) return new Response(got.status === 413 ? 'Too much' : 'This could not be read', { status: got.status });
  const { form } = got;
  // A box nobody can see. Only programs fill it in, and they are told that all went well.
  if (form.get('website')) return go(thanks);
  const { typed, data, wrong } = answersOf(form, f);
  // The fee and the number of persons come from here, never from what was sent.
  const said = paying ? await saidOf(form, e, Number(data.persons) || 1, e.fee, typed, wrong) : null;
  if (wrong.length) return show('open', typed, wrong, 400);
  if ((await noted(c.env, from, HOUR)) >= HOURLY) return show('often', typed, [], 429);
  await note(c.env, from);
  if (!said) return (await enter(c.env, f, data)) === null ? show('full') : go(thanks);
  if (await isFull(c.env, f)) return show('full');
  const file = await keepProof(c.env, f, said);
  if (file === false) return show('open', typed, ['pay-room'], 400);
  const person = await enter(c.env, f, data);
  return person === null ? show('full') : go(`${thanks}&p=${await addPayment(c.env, f, person, said, file)}`);
}
