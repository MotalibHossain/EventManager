import { CORE_FIELDS, DEFAULT_SETTINGS } from '@/lib/defaults';
import { firstPlans } from '@/lib/plans';
import { cleanDesign, fromAsk, optionValue } from '@/lib/form';
import { BANGLA, findWord, mobile, tidyName, toLatinDigits } from '@/lib/text';
import type { EventData, Field, FormDesign, FormItem, PersonData, RegForm, RegFormRow, Settings } from '@/lib/types';
import { json, newCode, newId, now, stop, type Env } from './env';
import type { Member } from './session';

// The registration form of an event. The committee designs it and turns it on (regForm, setRegForm). Whoever has the
// link fills it in without an account; that part takes nothing for granted (answersOf, enter), and it never tells what is
// already in the list. How the page looks: src/components/guest/RegisterPage.tsx, how it is answered: register.tsx.

/** Never asked for: name and mobile always are, and what somebody has paid is for the committee to say. */
const FIXED = ['name', 'mobile', 'paid'];
export const askable = (fields: Field[] = []) => fields.filter(f => !FIXED.includes(f.key));
const usual = (fields: Field[]) => askable(fields).filter(f => ['member_id', 'department', 'year', 'blood', 'persons'].includes(f.key)).map(f => f.key);
const textList = (s: string | null) => { const v = JSON.parse(s ?? '[]'); return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []; };

type Row = { fields: string | null; code: string | null; open: number | null; ask: string | null; design: string | null };
/** The form with this code, or the oldest one of the event. */
const rowOf = async (c: Member, event: string, code: string | null = null) => (await c.env.DB.prepare(`select json_extract(e.data, '$.fields') as fields, f.code, f.open, f.ask, f.design from events e left join forms f on f.space_id = e.space_id and f.event_id = e.id and (?3 is null or f.code = ?3)
  where e.space_id = ?1 and e.id = ?2 and e.deleted_at is null order by f.created_at, f.code limit 1`).bind(c.who.space, event, code).first<Row>()) ?? gone();
const gone = () => stop('This was removed by someone else. Reload the page.', 'এটি অন্য কেউ মুছে ফেলেছেন। পাতাটি আবার লোড করুন।', 404);
const toForm = (r: Row): RegForm => ({ code: r.code ?? '', on: r.open === 1, ask: r.code ? textList(r.ask) : usual(JSON.parse(r.fields ?? '[]')), design: r.design ? cleanDesign(JSON.parse(r.design)) : null });

export const regForm = async (c: Member, event: string): Promise<RegForm> => toForm(await rowOf(c, event));
/** All forms of an event, the oldest first, and how many people came through each. */
export const regForms = async (c: Member, event: string): Promise<RegFormRow[]> => {
  const { results } = await c.env.DB.prepare(`select null as fields, f.code, f.open, f.ask, f.design, f.created_at, (select count(*) from form_entries x join people p on p.space_id = f.space_id and p.event_id = f.event_id and p.id = x.person_id where x.code = f.code and p.deleted_at is null) as n
    from forms f join events e on e.space_id = f.space_id and e.id = f.event_id where f.space_id = ? and f.event_id = ? and e.deleted_at is null order by f.created_at, f.code`).bind(c.who.space, event).all<Row & { created_at: string; n: number }>();
  return results.map(r => ({ ...toForm(r), made: r.created_at, count: r.n }));
};
const MOST_FORMS = 30;
/** Without `code` the oldest form is changed, or the first one made; null always makes another one. The address of a form is made once and stays the same, also when it was closed for a while. */
export const setRegForm = async (c: Member, event: string, change: { on?: boolean; ask?: string[]; design?: FormDesign }, code?: string | null): Promise<RegForm> => {
  const first = await rowOf(c, event, code ?? null);
  if (code && !first.code) gone();
  const old = toForm(code === null ? { ...first, code: null, open: 0, ask: null, design: null } : first), on = change.on ?? old.on, ask = (Array.isArray(change.ask) ? change.ask : old.ask).filter(k => typeof k === 'string' && k.length <= 80).slice(0, 60), design = change.design ? cleanDesign(change.design) : old.design;
  if (old.code) {
    if (!(await c.env.DB.prepare('update forms set open = ?, ask = ?, design = ? where space_id = ? and event_id = ? and code = ?').bind(on ? 1 : 0, json(ask), design && json(design), c.who.space, event, old.code).run()).meta.changes) gone();
    return { code: old.code, on: Boolean(on), ask, design };
  }
  const made = newCode(), r = await c.env.DB.prepare('insert into forms (code, space_id, event_id, open, ask, design, created_at) select ?1, ?2, ?3, ?4, ?5, ?6, ?7 where (select count(*) from forms where space_id = ?2 and event_id = ?3) < ?8').bind(made, c.who.space, event, on ? 1 : 0, json(ask), design && json(design), now(), MOST_FORMS).run();
  if (!r.meta.changes) stop(`An event can have ${MOST_FORMS} forms. Delete one first.`, 'এই অনুষ্ঠানে আর ফর্ম যোগ করা যাবে না। আগে একটি মুছুন।');
  return { code: made, on: Boolean(on), ask, design };
};
/** One form and its address go for good. The people who registered and their payments are in tables of their own and stay. */
export const removeRegForm = async (c: Member, event: string, code: string) => { await c.env.DB.prepare('delete from forms where space_id = ? and event_id = ? and code = ?').bind(c.who.space, event, String(code)).run(); };

// ---- For whoever has the link ----

export type Open = { /** Empty for a draft. */ code: string; space: string; event: string; on: boolean; e: EventData; design: FormDesign; departments: Settings['departments']; districts: Settings['districts'] };
export async function formOf(env: Env, code: string): Promise<Open | null> {
  if (!/^[\w-]{6,20}$/.test(code)) return null;
  const r = await env.DB.prepare(`select f.code, f.space_id, f.event_id, f.open, f.ask, f.design, e.data, json_extract(s.settings, '$.departments') as departments, json_extract(s.settings, '$.districts') as districts
    from forms f join events e on e.space_id = f.space_id and e.id = f.event_id join spaces s on s.id = f.space_id where f.code = ? and e.deleted_at is null`).bind(code).first<OpenRow>();
  return r && opened(r);
}
type OpenRow = { code: string; space_id: string; event_id: string; open: number | null; ask: string | null; design: string | null; data: string; departments: string | null; districts: string | null };
/** The form that the committee is designing right now, for the preview. Nothing of it is saved. */
export async function draftOf(c: Member, event: string, design: FormDesign): Promise<Open> {
  const r = await c.env.DB.prepare(`select '' as code, e.space_id, e.id as event_id, 1 as open, null as ask, null as design, e.data, json_extract(s.settings, '$.departments') as departments, json_extract(s.settings, '$.districts') as districts
    from events e join spaces s on s.id = e.space_id where e.space_id = ? and e.id = ? and e.deleted_at is null`).bind(c.who.space, event).first<OpenRow>();
  return { ...opened(r ?? stop('This was removed by someone else. Reload the page.', 'এটি অন্য কেউ মুছে ফেলেছেন। পাতাটি আবার লোড করুন।', 404)), design: cleanDesign(design) };
}
function opened(r: OpenRow): Open {
  const e = { ...firstPlans(), ...(JSON.parse(r.data) as EventData) }, words = (s: string | null, first: Settings['departments']) => (s ? (JSON.parse(s) as Settings['departments']) : first);
  const design = r.design ? cleanDesign(JSON.parse(r.design)) : fromAsk(textList(r.ask), e.fields ?? []);
  // A detail that was removed from the event has no place to go, so it is not asked for.
  design.items = design.items.filter(x => x.kind === 'note' || ['name', 'mobile'].includes(x.key) || e.fields?.some(f => f.key === x.key));
  return { code: r.code, space: r.space_id, event: r.event_id, on: r.open === 1, e, design, departments: words(r.departments, DEFAULT_SETTINGS.departments), districts: words(r.districts, DEFAULT_SETTINGS.districts) };
}

export const BLOOD = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
export const MOST = 20;
const line = (s: unknown, most = 120) => (typeof s === 'string' ? s : '').slice(0, 2000).normalize('NFC').replace(/[\u0000-\u001f\u007f\u200b\u202a-\u202e\u2066-\u2069\ufeff]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, most);

/** What was typed, as it goes back into the boxes, the details as they are saved, and the boxes that are not right yet. */
export function answersOf(form: FormData, f: Open) {
  const typed: Record<string, string> = {}, data: PersonData = {}, wrong: string[] = [], put = (k: string, v: string) => { if (v) data[k] = v; };
  const name = (typed.name = line(form.get('name'))), phone = (typed.mobile = line(form.get('mobile'), 30)), number = mobile(phone);
  if (!/\p{L}{2}|\p{L}\p{M}/u.test(name)) wrong.push('name');
  put(BANGLA.test(name) ? 'name_bn' : 'name', tidyName(name));
  if (!/^\+?\d[\d\s-]{6,19}$/.test(number)) wrong.push('mobile');
  put('mobile', number);
  for (const x of f.design.items) {
    const { key } = x;
    if (key === 'name' || key === 'mobile' || x.kind === 'note') continue;
    if (!CORE_FIELDS.includes(key)) { const v = own(x, form), saved = v ?? ''; if (v === null || (x.must && !v)) wrong.push(key); typed[key] = saved || line(form.get(key), 600); put(key, saved); continue; }
    const v = (typed[key] = line(form.get(key)));
    if (x.must && !v) wrong.push(key);
    if (key === 'persons') { const n = parseInt(toLatinDigits(v), 10); data.persons = String(Math.min(MOST, Math.max(1, Number.isFinite(n) ? n : 1))); }
    else if (key === 'blood') put(key, BLOOD.includes(v) ? v : '');
    else if (key === 'email') { if (v && !/^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']{2,}$/.test(v)) wrong.push(key); put(key, v.toLowerCase()); }
    else if (key === 'department' || key === 'district') put(key, findWord(v, key === 'department' ? f.departments : f.districts)?.en ?? v);
    else if (key === 'member_id' || key === 'year') put(key, toLatinDigits(v));
    else if (key === 'name_bn') { if (v) data.name_bn = v; }
    else put(key, v);
  }
  data.persons ??= '1';
  return { typed, data, wrong };
}

/** What was written in a box that the committee added. Null when it cannot be that. */
function own(x: FormItem, form: FormData): string | null {
  const v = line(form.get(x.key), x.kind === 'long' ? 600 : 120), known = new Set(x.options.map(optionValue));
  if (x.kind === 'tick') return v ? 'Yes' : '';
  if (x.kind === 'many') return [...new Set(form.getAll(x.key).map(o => line(o)))].filter(o => known.has(o)).join(', ');
  if (!v) return '';
  if (x.kind === 'choice') return known.has(v) ? v : null;
  if (x.kind === 'number') { const n = toLatinDigits(v).replace(/,/g, ''); return /^-?\d{1,15}(\.\d{1,6})?$/.test(n) ? n : null; }
  if (x.kind === 'date') return /^\d{4}-\d\d-\d\d$/.test(v) && !Number.isNaN(Date.parse(v)) ? v : null;
  return v;
}

const letters = (s = '') => s.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, '');
/** The same person: two of mobile, ID and name agree. One alone can be shared by a family or be a typing mistake. */
const same = (a: PersonData, b: PersonData) => [Boolean(a.mobile) && a.mobile === b.mobile, Boolean(a.member_id) && a.member_id === b.member_id, [a.name, a.name_bn].some(n => n && [b.name, b.name_bn].some(m => letters(n) === letters(m)))].filter(Boolean).length > 1;

/** Those who registered with this form and hold a place. `code`: where the code of the form stands among the values of the question. Somebody the committee has turned down gives the place back, except while all of them still wait. */
const MINE = (code: string) => `exists (select 1 from form_entries x where x.code = ${code} and x.person_id = people.id)`;
const HELD = (wait: boolean, code: string) => `${MINE(code)}${wait ? '' : " and coalesce(json_extract(data, '$.takesPart'), '') <> 'no'"}`;
export const isFull = async (env: Env, f: Open) => f.design.most > 0 && ((await env.DB.prepare(`select count(*) as n from people where space_id = ?1 and event_id = ?2 and deleted_at is null and ${HELD(f.design.check, '?3')}`).bind(f.space, f.event, f.code).first<{ n: number }>())?.n ?? 0) >= f.design.most;

/** Put somebody into the list, and tell their id, or null when there is no place left. Who is there already is not added again, and details the committee has written are not touched. */
export async function enter(env: Env, f: Open, d: PersonData): Promise<string | null> {
  const { most, check } = f.design, t = now(), r = await env.DB.prepare(`select count(*) as n, count(*) filter (where ${HELD(check, '?5')}) as held, json_group_array(json_object('id', id, 'mine', ${MINE('?5')}, 'data', json(data))) filter (where json_extract(data, '$.mobile') = ?3 or (?4 <> '' and json_extract(data, '$.member_id') = ?4)) as near
    from people where space_id = ?1 and event_id = ?2 and deleted_at is null`).bind(f.space, f.event, d.mobile, d.member_id ?? '', f.code).first<{ n: number; held: number; near: string }>(), full = most > 0 && (r?.held ?? 0) >= most;
  const here = (JSON.parse(r?.near ?? '[]') as { id: string; mine: number; data: PersonData }[]).find(p => same(p.data, d));
  const entry = (person: string) => env.DB.prepare('insert into form_entries (code, person_id) select ?1, id from people where space_id = ?2 and event_id = ?3 and id = ?4 on conflict do nothing').bind(f.code, f.space, f.event, person);
  if (here) {
    if (full && !here.mine) return null;
    // From the list of all members to the participants, with what was still missing.
    const back = !check && here.data.takesPart === 'no', news = Object.fromEntries(Object.entries(d).filter(([k, v]) => v && (!here.data[k] || (k === 'persons' && back)))), changed = back || Object.keys(news).length > 0;
    await env.DB.batch([env.DB.prepare(`update people set data = json_patch(data, ?)${changed ? ', updated_at = ?' : ''} where space_id = ? and event_id = ? and id = ?`).bind(json({ ...news, ...(back ? { takesPart: 'yes' } : {}), viaForm: 'yes' }), ...(changed ? [t] : []), f.space, f.event, here.id), entry(here.id)]);
    return here.id;
  }
  if (full || (r?.n ?? 0) >= 5000) return null;
  const id = newId(), passes = f.e.passTypes ?? [], pass = (d.member_id ? ['member'] : ['participant', 'member']).find(id => passes.some(p => p.id === id)) ?? passes[0]?.id ?? '';
  // Pressing the button twice sends the form twice, at the same moment. The database lets only one of them in.
  const [done] = await env.DB.batch([env.DB.prepare(`insert into people (space_id, event_id, id, sl, data, code, created_at, updated_at) select ?1, ?2, ?3, coalesce(max(sl), 0) + 1, ?4, ?5, ?6, ?6 from people where space_id = ?1 and event_id = ?2 and deleted_at is null
    having coalesce(max(json_extract(data, '$.mobile') = ?7 and coalesce(json_extract(data, '$.name'), json_extract(data, '$.name_bn')) = ?8), 0) = 0 and (?9 = 0 or count(*) filter (where ${HELD(check, '?10')}) < ?9)`)
    .bind(f.space, f.event, id, json({ ...d, pass, viaForm: 'yes', ...(check ? { takesPart: 'no' } : {}) }), newCode(), t, d.mobile, d.name ?? d.name_bn, most, f.code), entry(id)]);
  // Not written: the same form a second time, or somebody else took the last place a moment ago.
  if (!done.meta.changes) return (await env.DB.prepare(`select id from people where space_id = ? and event_id = ? and deleted_at is null and json_extract(data, '$.mobile') = ? and coalesce(json_extract(data, '$.name'), json_extract(data, '$.name_bn')) = ?`).bind(f.space, f.event, d.mobile, d.name ?? d.name_bn).first<{ id: string }>())?.id ?? null;
  return id;
}
