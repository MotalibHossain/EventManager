import { RegisterPage } from '@/components/guest/RegisterPage';
import type { Lang } from '@/cards/types';
import { optionText, optionValue } from '@/lib/form';
import { pathOf } from '@/lib/link';
import { digits, money, say, today } from '@/lib/text';
import type { FormDesign } from '@/lib/types';
import { fromHere } from './api';
import { HOUR, Told } from './env';
import { answersOf, BLOOD, draftOf, enter, formOf, isFull, MOST, type Open } from './forms';
import { away, initials, isOver, lost, page, scene, shownOf, type Scene } from './pages';
import { calm, note, noted, place, type Ctx, type Member } from './session';

/** From one home or one network, in an hour. A whole meeting may sit behind one address, so this is generous. */
const HOURLY = 120;

type State = 'open' | 'done' | 'over' | 'full' | 'often';
/** The page as the committee designed it. */
function drawn(f: Open, s: Scene, at: string, origin: string, state: State, typed: Record<string, string> = {}, wrong: string[] = [], logo?: string) {
  const { e, design: d } = f, { lang } = s, fieldOf = (key: string) => say(e.fields?.find(x => x.key === key)?.label, lang), words = (key: string) => (key === 'department' ? f.departments : key === 'district' ? f.districts : null);
  return <RegisterPage {...s} {...shownOf(e, s, at)} state={state} typed={typed} wrong={wrong} most={MOST} origin={origin} number={n => digits(n)[lang]} color={d.color} logo={logo} columns={d.columns}
    fee={d.pay && e.fee ? money(e.fee)[lang] : ''} payment={d.pay ? say(e.payment, lang) : ''} heading={say(d.title, lang)} intro={say(d.intro, lang)} press={say(d.button, lang)} thanks={say(d.thanks, lang)} after={say(d.after, lang)} again={d.again}
    boxes={d.items.map(x => ({ key: x.key, kind: x.kind, must: x.must, label: say(x.label, lang) || fieldOf(x.key), hint: say(x.hint, lang), options: x.key === 'blood' ? BLOOD.map(b => ({ value: b, label: b })) : x.options.map(o => ({ value: optionValue(o), label: optionText(o, lang) })), words: words(x.key)?.map(w => say(w, lang)), cols: x.cols }))} />;
}

/** What the committee sees while designing. */
export async function previewForm(c: Member, event: string, design: FormDesign, lang: Lang, state: 'open' | 'done') {
  const url = new URL(c.url); url.search = `?l=${lang === 'bn' ? 'bn' : 'en'}`;
  const [s, f] = await Promise.all([scene({ ...c, url }), draftOf(c, event, design)]);
  return (await page(drawn(f, s, pathOf(f.e, 'r', 'preview', url.origin), url.origin, state === 'done' ? 'done' : 'open', {}, [], f.e.logo?.id ? `/files/${encodeURIComponent(f.e.logo.id)}?s=thumb` : `data:image/svg+xml,${encodeURIComponent(initials(f.e))}`)).text());
}

/** The registration form of an event. Everybody gets the same answer, so nobody can find out who is in the list. */
export async function register(c: Ctx, code: string): Promise<Response> {
  if (!['GET', 'HEAD', 'POST'].includes(c.req.method)) return new Response('Not allowed', { status: 405 });
  const [s, f] = await Promise.all([scene(c), formOf(c.env, code)]), { lang, t } = s;
  if (!f?.on) return lost(c, s, t('Registration is not open', 'নিবন্ধন এখন খোলা নেই'), t('The organisers may have closed it. Please ask them for a current link.', 'আয়োজকরা নিবন্ধন বন্ধ করে থাকতে পারেন। অনুগ্রহ করে তাঁদের কাছে বর্তমান লিংকটি চেয়ে নিন।'));
  const { e, design } = f, at = pathOf(e, 'r', code, c.url.origin), other = away(c, e, at), over = isOver(e) || Boolean(design.until && design.until < today()), thanks = `${at}?l=${lang}&ok=1`, go = (to: string) => new Response(null, { status: 303, headers: { location: to } });
  if (other) return other;
  const show = (state: State, typed: Record<string, string> = {}, wrong: string[] = [], status = 200) => page(drawn(f, s, at, c.url.origin, state, typed, wrong), status);
  if (c.req.method !== 'POST') return show(c.url.searchParams.get('ok') === '1' ? 'done' : over ? 'over' : (await isFull(c.env, f)) ? 'full' : 'open');

  if (!fromHere(c)) return new Response('Not allowed', { status: 403 });
  if (over) return show('over');
  if (Number(c.req.headers.get('content-length') ?? 0) > 40_000) return new Response('Too much', { status: 413 });
  const from = `reg|${await place(c)}`;
  try { calm(from, 20, 60_000); } catch (x) { if (x instanceof Told) return show('often', {}, [], 429); throw x; }
  const body = await c.req.text();
  if (body.length > 40_000) return new Response('Too much', { status: 413 });
  const form = new URLSearchParams(body) as unknown as FormData;
  // A box nobody can see. Only programs fill it in, and they are told that all went well.
  if (form.get('website')) return go(thanks);
  const { typed, data, wrong } = answersOf(form, f);
  if (wrong.length) return show('open', typed, wrong, 400);
  if ((await noted(c.env, from, HOUR)) >= HOURLY) return show('often', typed, [], 429);
  await note(c.env, from);
  return (await enter(c.env, f, data)) === 'full' ? show('full') : go(thanks);
}
