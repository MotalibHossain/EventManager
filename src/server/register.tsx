import { RegisterPage } from '@/components/guest/RegisterPage';
import { pathOf } from '@/lib/link';
import { digits, money, say } from '@/lib/text';
import { fromHere } from './api';
import { HOUR, Told } from './env';
import { answersOf, BLOOD, enter, formOf, MOST } from './forms';
import { away, isOver, lost, page, scene, shownOf } from './pages';
import { calm, note, noted, place, type Ctx } from './session';

/** From one home or one network, in an hour. A whole meeting may sit behind one address, so this is generous. */
const HOURLY = 120;

/** The registration form of an event. Everybody gets the same answer, so nobody can find out who is in the list. */
export async function register(c: Ctx, code: string): Promise<Response> {
  if (!['GET', 'HEAD', 'POST'].includes(c.req.method)) return new Response('Not allowed', { status: 405 });
  const [s, f] = await Promise.all([scene(c), formOf(c.env, code)]), { lang, t } = s;
  if (!f?.on) return lost(c, s, t('Registration is not open', 'নিবন্ধন এখন খোলা নেই'), t('The organisers may have closed it. Please ask them for a current link.', 'আয়োজকরা নিবন্ধন বন্ধ করে থাকতে পারেন। অনুগ্রহ করে তাঁদের কাছে বর্তমান লিংকটি চেয়ে নিন।'));
  const { e } = f, at = pathOf(e, 'r', code), other = away(c, e, at), over = isOver(e), thanks = `${at}?l=${lang}&ok=1`, go = (to: string) => new Response(null, { status: 303, headers: { location: to } });
  if (other) return other;
  const show = (state: 'open' | 'done' | 'over' | 'full' | 'often', typed: Record<string, string> = {}, wrong: string[] = [], status = 200) => page(
    <RegisterPage {...s} {...shownOf(e, s, at)} state={state} typed={typed} wrong={wrong} most={MOST} fee={e.fee ? money(e.fee)[lang] : ''} payment={say(e.payment, lang)} origin={c.url.origin}
      boxes={f.fields.map(x => ({ key: x.key, label: say(x.label, lang), list: x.key === 'blood' ? BLOOD : x.key === 'department' ? f.departments.map(w => say(w, lang)) : x.key === 'district' ? f.districts.map(w => say(w, lang)) : undefined }))}
      name={say(e.fields?.find(x => x.key === 'name')?.label, lang)} mobile={say(e.fields?.find(x => x.key === 'mobile')?.label, lang)} number={n => digits(n)[lang]} />, status);
  if (c.req.method !== 'POST') return show(c.url.searchParams.get('ok') === '1' ? 'done' : over ? 'over' : 'open');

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
