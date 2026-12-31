import { isShort, pageIn } from '@/lib/short';
import { clock, minutes } from '@/lib/plans';
import type { Bi, Design, Photo } from '@/cards/types';
import type { Bundle, Home, Lists, MoneyChange, PersonChange } from '@/lib/api';
import { MOST_PAID } from '@/lib/pay';
import type { EventData, EventRow, Known, MoneyItem, PaymentSubmission, Person, PersonData, Settings } from '@/lib/types';
import { all, list, merge, parts, people, PERSON, raw } from './data';
import { json, newCode, newId, now, stop } from './env';
import type { Member } from './session';

// Everything an organisation does with its events. Every single question names the space of the person who is signed in.

type Row = { id: string; data: string; design_id: string; rev: number; created_at: string; updated_at: string };
const gone = () => stop('This was removed by someone else. Reload the page.', 'এটি অন্য কেউ মুছে ফেলেছেন। পাতাটি আবার লোড করুন।', 404);
const toEvent = (r: Row): EventRow => ({ id: r.id, data: JSON.parse(r.data), designId: r.design_id, createdAt: r.created_at, updatedAt: r.updated_at });
const eventRow = async (c: Member, id: string) => (await c.env.DB.prepare('select * from events where space_id = ? and id = ? and deleted_at is null').bind(c.who.space, id).first<Row>()) ?? gone();
/** Nothing a person writes comes near this. It only stops a program from filling the database. */
function fits(v: unknown, most = 700_000) { const s = json(v) ?? ''; if (s.length > most) stop('This is too much text for one event', 'একটি অনুষ্ঠানের জন্য লেখা বেশি হয়ে গেছে', 413); return s; }

// ---- What the pages open with ----

const settingsText = async (c: Member) => (await c.env.DB.prepare('select settings from spaces where id = ?').bind(c.who.space).first<{ settings: string }>())?.settings ?? '{}';
const ownDesigns = (c: Member) => c.env.DB.prepare('select data from designs where space_id = ? order by position, updated_at').bind(c.who.space);

export const home = async (c: Member): Promise<Home> => {
  const [events, designs, space] = await c.env.DB.batch<Record<string, string>>([
    c.env.DB.prepare(`select e.id, e.design_id, e.created_at, e.updated_at, json_remove(e.data, '$.plan', '$.todo', '$.budget') as data, d.data as design, coalesce(n.people, 0) as people, coalesce(n.away, 0) as away, coalesce(n.made, 0) as made, coalesce(n.printed, 0) as printed
      from events e left join event_designs d on d.space_id = e.space_id and d.event_id = e.id and d.design_id = e.design_id
      left join (select event_id, count(*) as people, sum(away) as away, count(case when not away then coalesce(made_at, printed_at) end) as made, count(case when not away then printed_at end) as printed
        from (select event_id, made_at, printed_at, coalesce(json_extract(data, '$.takesPart'), '') = 'no' as away from people where space_id = ?1 and deleted_at is null) group by event_id) n on n.event_id = e.id
      where e.space_id = ?1 and e.deleted_at is null order by json_extract(e.data, '$.date') desc, e.created_at desc`).bind(c.who.space),
    ownDesigns(c), c.env.DB.prepare('select settings from spaces where id = ?').bind(c.who.space),
  ]);
  // Most events use the same few designs, so each one is sent once.
  const faces: string[] = [], place = (d: string | null) => { if (!d) return -1; const i = faces.indexOf(d); return i < 0 ? faces.push(d) - 1 : i; };
  const rows = events.results.map(r => `{"id":${json(r.id)},"designId":${json(r.design_id)},"createdAt":${json(r.created_at)},"updatedAt":${json(r.updated_at)},"people":${r.people},"out":${r.away},"made":${r.made},"printed":${r.printed},"face":${place(r.design)},"data":${r.data}}`);
  return raw(`{"events":[${rows.join(',')}],"faces":[${faces.join(',')}],"designs":[${designs.results.map(d => d.data).join(',')}],"settings":${space.results[0]?.settings ?? '{}'}}`);
};

const MONEY = `json_set(data, '$.id', id, '$.updatedAt', updated_at) as j`;
export const bundle = async (c: Member, id: string): Promise<Bundle> => {
  const db = c.env.DB, here = [c.who.space, id];
  const [event, persons, money, own, designs, space, payments] = await db.batch<Record<string, string>>([
    db.prepare('select * from events where space_id = ? and id = ? and deleted_at is null').bind(...here),
    db.prepare(`select ${PERSON} from people where space_id = ? and event_id = ? and deleted_at is null order by sl, created_at`).bind(...here),
    db.prepare(`select ${MONEY} from payments where space_id = ? and event_id = ? and deleted_at is null order by json_extract(data, '$.date') desc, created_at desc`).bind(...here),
    db.prepare('select data from event_designs where space_id = ? and event_id = ?').bind(...here),
    ownDesigns(c), db.prepare('select settings from spaces where id = ?').bind(c.who.space),
    db.prepare('select * from payment_submissions where space_id = ? and event_id = ? order by created_at desc').bind(...here),
  ]);
  const e = event.results[0] as unknown as Row | undefined;
  if (!e) gone();
  const texts = (r: { results: Record<string, string>[] }) => `[${r.results.map(x => x.data).join(',')}]`;
  const subs = (payments.results as unknown as PaymentRow[]).map(r => toPayment(r));
  return raw(`{"event":{"id":${json(e!.id)},"designId":${json(e!.design_id)},"createdAt":${json(e!.created_at)},"updatedAt":${json(e!.updated_at)},"data":${e!.data}},"people":${list(persons.results as { j: string }[])},"money":${list(money.results as { j: string }[])},"own":${texts(own)},"designs":${texts(designs)},"settings":${space.results[0]?.settings ?? '{}'},"paymentSubmissions":${json(subs)}}`);
};

export const mySettings = async (c: Member): Promise<Partial<Settings>> => raw(await settingsText(c));
export const saveSettings = async (c: Member, patch: Partial<Settings>) => {
  fits(patch, 300_000);
  const m = merge('settings', patch), name = (patch.org?.en || patch.org?.bn || '').slice(0, 140);
  await c.env.DB.prepare(`update spaces set settings = ${m.sql}${name ? ', name = ?' : ''} where id = ?`).bind(...m.args, ...(name ? [name] : []), c.who.space).run();
};

// ---- Events ----

/** A new event made from an old one keeps its texts, pass types, labels and card designs, but starts with no people. */
export const createEvent = async (c: Member, first: Partial<EventData>, copyFrom?: string, design?: Design) => {
  const db = c.env.DB, id = newId(), t = now(), from = copyFrom ? await eventRow(c, copyFrom) : null, old = from ? (JSON.parse(from.data) as EventData) : null;
  const count = await db.prepare('select count(*) as n from events where space_id = ?').bind(c.who.space).first<{ n: number }>();
  if ((count?.n ?? 0) >= 500) stop('This account already has 500 events. Remove some old ones first.', 'এই অ্যাকাউন্টে ৫০০টি অনুষ্ঠান আছে। আগে পুরোনো কিছু মুছুন।');
  const data = { ...old, ...first } as EventData;
  if (old) {
    // The public page and finished tasks belong to the old event. Dates of tasks and times of the first day move along with the event.
    const later = first.time && old.time ? (minutes(first.time) ?? 0) - (minutes(old.time) ?? 0) : 0, days = data.date && old.date ? Math.round((Date.parse(data.date) - Date.parse(old.date)) / 864e5) : 0;
    if (later) data.plan = (data.plan ?? []).map(x => (x.day === 0 && x.at ? { ...x, at: clock(minutes(x.at)! + later) } : x));
    data.page = { code: '', on: false };
    data.todo = (data.todo ?? []).map(x => ({ ...x, done: false, due: x.due ? new Date(Date.parse(x.due) + days * 864e5).toISOString().slice(0, 10) : '' }));
  }
  const kept = 'insert into event_designs (space_id, event_id, design_id, data, updated_at)';
  await db.batch([
    db.prepare('insert into events (space_id, id, data, design_id, created_at, updated_at) values (?, ?, ?, ?, ?, ?)').bind(c.who.space, id, fits(data), design?.id ?? from?.design_id ?? 'desk', t, t),
    ...(from ? [db.prepare(`${kept} select space_id, ?, design_id, data, ? from event_designs where space_id = ? and event_id = ?`).bind(id, t, c.who.space, from.id)] : []),
    ...(design ? [db.prepare(`${kept} values (?, ?, ?, ?, ?) on conflict do nothing`).bind(c.who.space, id, design.id, fits(design, 400_000), t)] : []),
  ]);
  return id;
};

export const saveEvent = async (c: Member, id: string, patch: Partial<EventData>): Promise<EventRow> => {
  fits(patch);
  // The address of the public page is given out by `sharePage` only.
  const { page: _, ...rest } = patch, m = merge('data', rest);
  return toEvent((await c.env.DB.prepare(`update events set data = ${m.sql}, rev = rev + 1, updated_at = ? where space_id = ? and id = ? and deleted_at is null returning *`).bind(...m.args, now(), c.who.space, id).first<Row>()) ?? gone());
};

/** Read, change and write back. When somebody else was faster, it starts again with what they wrote. */
async function change<T>(c: Member, id: string, work: (data: EventData) => { patch: Partial<EventData>; answer: T }) {
  for (let tries = 0; tries < 16; tries++) {
    if (tries) await new Promise(r => setTimeout(r, Math.random() * 25 * tries));
    const r = await eventRow(c, id), { patch, answer } = work(JSON.parse(r.data)), m = merge('data', patch);
    fits(patch);
    const done = await c.env.DB.prepare(`update events set data = ${m.sql}, rev = rev + 1, updated_at = ? where space_id = ? and id = ? and rev = ?`).bind(...m.args, now(), c.who.space, id, r.rev).run();
    if (done.meta.changes) return answer;
  }
  return stop('Many people are changing this at the same time. Try again in a moment.', 'একই সময়ে অনেকে এটি বদলাচ্ছেন। একটু পরে আবার চেষ্টা করুন।', 409);
}

/** Change some rows of a list inside an event and leave the others as they are, so two people can work on it at the same time. */
export const saveList = async <K extends keyof Lists>(c: Member, id: string, key: K, set: Lists[K][], drop: string[] = []) => {
  if (!['plan', 'todo', 'budget'].includes(key)) stop('This list is not known', 'তালিকাটি পাওয়া যায়নি');
  return change(c, id, data => {
    const old = (data[key] ?? []) as unknown as Lists[K][], put = new Map(set.map(x => [x.id, x])), out = new Set(drop), had = new Set(old.map(x => x.id));
    const rows = [...old.filter(x => !out.has(x.id)).map(x => put.get(x.id) ?? x), ...set.filter(x => !had.has(x.id))];
    if (rows.length > 500) stop('This list is full', 'তালিকাটি পূর্ণ হয়ে গেছে');
    return { patch: { [key]: rows } as Partial<EventData>, answer: rows };
  });
};
/** Turn the page for members on or off. Its address is made once and stays the same. */
export const sharePage = async (c: Member, id: string, on: boolean) =>
  change(c, id, data => { const page = { code: data.page?.code || newCode(), on: Boolean(on) }; return { patch: { page }, answer: page }; });

const markEvent = (c: Member, id: string, at: string | null) => c.env.DB.prepare('update events set deleted_at = ?, rev = rev + 1 where space_id = ? and id = ?').bind(at, c.who.space, id).run();
export const removeEvent = async (c: Member, id: string, back = false) => { await markEvent(c, id, back ? null : now()); };
export const removedEvents = async (c: Member) => (await all<Row>(c.env.DB.prepare('select * from events where space_id = ? and deleted_at is not null order by deleted_at desc limit 200').bind(c.who.space))).map(toEvent);
export const listEventNames = async (c: Member, except: string) =>
  (await all<{ id: string; en: string; bn: string }>(c.env.DB.prepare(`select id, json_extract(data, '$.title.en') as en, json_extract(data, '$.title.bn') as bn from events where space_id = ? and deleted_at is null and id <> ? order by json_extract(data, '$.date') desc`).bind(c.who.space, except))).map(r => ({ id: r.id, title: r.en || r.bn || '?' }));

// ---- People ----

const LAST = 'select coalesce(max(sl), 0) from people where space_id = ? and event_id = ? and deleted_at is null';
const inEvent = 'space_id = ? and event_id = ?';

export const savePerson = async (c: Member, eventId: string, id: string | null, p: PersonChange): Promise<Person> => {
  fits(p, 200_000);
  const db = c.env.DB, t = now();
  if (!id) {
    await room(c, eventId, 1);
    const fresh = newId(), code = newCode();
    await db.prepare(`insert into people (space_id, event_id, id, sl, data, photo, crop, code, created_at, updated_at) values (?, ?, ?, coalesce(?, (${LAST}) + 1), ?, ?, ?, ?, ?, ?)`).bind(c.who.space, eventId, fresh, p.sl ?? null, c.who.space, eventId, json(p.data ?? {}), json(p.photo), json(p.crop), code, t, t).run();
    if (!p.photo) await reusePhotos(c, eventId, fresh);
    return raw((await db.prepare(`select ${PERSON} from people where ${inEvent} and id = ?`).bind(c.who.space, eventId, fresh).first<{ j: string }>())!.j);
  }
  const set: string[] = [], args: unknown[] = [], put = (sql: string, ...v: unknown[]) => { set.push(sql); args.push(...v); };
  if (p.sl !== undefined) put('sl = ?', p.sl);
  if (p.data) { const m = merge('data', p.data); put(`data = ${m.sql}`, ...m.args); }
  if (p.photo !== undefined) put('photo = ?', json(p.photo));
  if (p.crop !== undefined) put('crop = ?', json(p.crop));
  // Another design and moved parts are changed separately, so one never overwrites the other.
  if (p.card !== undefined) { const m = p.card && merge(`coalesce(card, '{}')`, p.card); if (m) put(`card = ${m.sql}`, ...m.args); else put('card = null'); }
  const r = await db.prepare(`update people set ${[...set, 'updated_at = ?'].join(', ')} where ${inEvent} and id = ? and deleted_at is null returning ${PERSON}`).bind(...args, t, c.who.space, eventId, id).first<{ j: string }>();
  return raw((r ?? gone()).j);
};

/** Is there room for more people? Also stops anyone who names an event of somebody else. */
async function room(c: Member, eventId: string, more: number) {
  const r = await c.env.DB.prepare(`select (select count(*) from events where space_id = ?1 and id = ?2 and deleted_at is null) as event, (select count(*) from people where space_id = ?1 and event_id = ?2 and deleted_at is null) as n, (${LAST.replaceAll('?', '?1').replace('event_id = ?1', 'event_id = ?2')}) as last`).bind(c.who.space, eventId).first<{ event: number; n: number; last: number }>();
  if (!r?.event) gone();
  if (r!.n + more > 5000) stop('One event can have 5,000 people', 'একটি অনুষ্ঠানে সর্বোচ্চ ৫,০০০ জন রাখা যায়');
  return r!.last;
}

/** People who came to an earlier event, found by a part of their name, ID or mobile, so nobody has to type them again. */
export const knownPeople = async (c: Member, eventId: string, find: string): Promise<Known[]> => {
  const q = String(find).normalize('NFC').trim().toLowerCase().slice(0, 40);
  if (q.length < 3) return [];
  const has = (field: string) => `instr(lower(coalesce(json_extract(p.data, '$.${field}'), '')), ?1) > 0`;
  // Only the five newest events are looked through: the free plan counts every row that is read.
  const rows = await all<{ data: string; photo: string | null; crop: string | null; event: string; who: string }>(c.env.DB.prepare(`with near as (
      select id, json_extract(data, '$.title') as title from events where space_id = ?2 and id <> ?3 and deleted_at is null order by json_extract(data, '$.date') desc limit 5)
    select p.data, p.photo, p.crop, e.title as event, coalesce(nullif(json_extract(p.data, '$.member_id'), ''), nullif(json_extract(p.data, '$.mobile'), ''), p.id) as who
      from near e join people p on p.space_id = ?2 and p.event_id = e.id where p.deleted_at is null and (${['name', 'name_bn', 'member_id', 'mobile'].map(has).join(' or ')})
      order by p.updated_at desc limit 60`).bind(q, c.who.space, eventId));
  const seen = new Set<string>(), first = rows.filter(r => !seen.has(r.who) && seen.add(r.who)).slice(0, 5);
  return first.map(r => ({ event: JSON.parse(r.event) as Bi, data: JSON.parse(r.data), photo: r.photo && JSON.parse(r.photo), crop: r.crop && JSON.parse(r.crop) }));
};

/** People often come to more than one event. Give them the photo from last time when they have none yet. */
async function reusePhotos(c: Member, eventId: string, only?: string) {
  const db = c.env.DB, from = c.who.space;
  // The newest photo of every member ID and mobile number of this organisation, then the people here who match one.
  const r = await db.prepare(`with known as (
      select json_extract(data, '$.member_id') as m, json_extract(data, '$.mobile') as t, photo, crop, updated_at from people where space_id = ?1 and photo is not null and deleted_at is null),
    ids as (select 'm' || m as k, photo, crop, max(updated_at) as at from known where m <> '' group by m union all select 't' || t, photo, crop, max(updated_at) from known where t <> '' group by t),
    pick as (select x.id, coalesce(a.photo, b.photo) as photo, case when a.photo is null then b.crop else a.crop end as crop from people x
      left join ids a on a.k = 'm' || json_extract(x.data, '$.member_id') left join ids b on b.k = 't' || json_extract(x.data, '$.mobile')
      where x.space_id = ?1 and x.event_id = ?2 and x.photo is null and x.deleted_at is null and (?3 is null or x.id = ?3) and coalesce(a.photo, b.photo) is not null)
    update people set photo = pick.photo, crop = pick.crop from pick where people.space_id = ?1 and people.event_id = ?2 and people.id = pick.id`).bind(from, eventId, only ?? null).run();
  return r.meta.changes;
}

const PEOPLE_IN = `insert into people (space_id, event_id, id, sl, data, photo, crop, code, created_at, updated_at)
  select ?1, ?2, json_extract(value, '$.id'), json_extract(value, '$.sl'), json_extract(value, '$.data'), json_extract(value, '$.photo'), json_extract(value, '$.crop'), json_extract(value, '$.code'), ?3, ?3 from json_each(?4) where true`;

/** Save an uploaded list in one go: all of it or, if anything fails, none of it. */
export const importPeople = async (c: Member, eventId: string, rows: { id?: string; sl?: number; data: PersonData }[], fields?: EventData['fields'], more = false): Promise<{ people: Person[]; added: number; updated: number; reused: number }> => {
  if (rows.length > 5000) stop('Upload at most 5,000 people at a time', 'একবারে সর্বোচ্চ ৫,০০০ জন আপলোড করুন');
  const db = c.env.DB, t = now(), fresh = rows.filter(r => !r.id), known = rows.filter(r => r.id), last = await room(c, eventId, fresh.length), here = [c.who.space, eventId];
  const m = fields && merge('data', { fields });
  await db.batch([
    ...parts(fresh.map((r, i) => ({ id: newId(), sl: r.sl ?? last + i + 1, data: r.data, code: newCode() }))).map(p => db.prepare(PEOPLE_IN).bind(...here, t, p)),
    ...parts(known.map(r => ({ id: r.id, data: r.data }))).map(p => db.prepare(`update people set data = json_patch(people.data, r.data), updated_at = ?3 from (select json_extract(value, '$.id') as id, json_extract(value, '$.data') as data from json_each(?4)) r where people.space_id = ?1 and people.event_id = ?2 and people.id = r.id`).bind(...here, t, p)),
    ...(m ? [db.prepare(`update events set data = ${m.sql}, rev = rev + 1, updated_at = ? where space_id = ? and id = ?`).bind(...m.args, t, ...here)] : []),
  ]);
  if (more) return { people: [], added: fresh.length, updated: known.length, reused: 0 };
  const reused = await reusePhotos(c, eventId);
  return raw(`{"people":${await people(c.env, c.who.space, eventId)},"added":${fresh.length},"updated":${known.length},"reused":${reused}}`);
};

const some = 'id in (select value from json_each(?))';
export const removePeople = async (c: Member, eventId: string, ids: string[], back = false) => {
  await c.env.DB.prepare(`update people set deleted_at = ? where ${inEvent} and ${some}`).bind(back ? null : now(), c.who.space, eventId, json(ids)).run();
};
export const removedPeople = async (c: Member, eventId: string): Promise<Person[]> =>
  raw(list(await all<{ j: string }>(c.env.DB.prepare(`select ${PERSON} from people where ${inEvent} and deleted_at is not null order by deleted_at desc limit 500`).bind(c.who.space, eventId))));

/** The same change for many people at once. `same`: their cards look the same afterwards, so none has to be printed again. */
export const patchPeople = async (c: Member, eventId: string, ids: string[], data: PersonData, same = false): Promise<Person[]> => {
  const m = merge('data', data);
  return raw(list(await all<{ j: string }>(c.env.DB.prepare(`update people set data = ${m.sql}${same ? '' : ', updated_at = ?'} where ${inEvent} and ${some} and deleted_at is null returning ${PERSON}`).bind(...m.args, ...(same ? [] : [now()]), c.who.space, eventId, json(ids)))));
};
export const setPhotos = async (c: Member, eventId: string, rows: { id: string; photo: Photo }[]): Promise<Person[]> =>
  raw(list(await all<{ j: string }>(c.env.DB.prepare(`update people set photo = (select json_extract(value, '$.photo') from json_each(?1) where json_extract(value, '$.id') = people.id), crop = null, updated_at = ?2
    where space_id = ?3 and event_id = ?4 and id in (select json_extract(value, '$.id') from json_each(?1)) returning ${PERSON}`).bind(json(rows), now(), c.who.space, eventId))));

const STAMPS = { made: 'made_at', printed: 'printed_at', arrived: 'arrived_at', invited: 'invited_at' } as const;
export const stampPeople = async (c: Member, eventId: string, ids: string[], what: keyof typeof STAMPS, on = true): Promise<Person[]> => {
  if (!Object.hasOwn(STAMPS, what)) stop('This is not known', 'এটি পাওয়া যায়নি');
  return raw(list(await all<{ j: string }>(c.env.DB.prepare(`update people set ${STAMPS[what]} = ? where ${inEvent} and ${some} returning ${PERSON}`).bind(on ? now() : null, c.who.space, eventId, json(ids)))));
};
export const renumberPeople = async (c: Member, eventId: string, ids: string[]): Promise<Person[]> =>
  raw(list(await all<{ j: string }>(c.env.DB.prepare(`update people set sl = (select key + 1 from json_each(?1) where value = people.id), updated_at = ?2 where space_id = ?3 and event_id = ?4 and id in (select value from json_each(?1)) returning ${PERSON}`).bind(json(ids), now(), c.who.space, eventId))));

/** Who takes part and who registered online belongs to the event it was said for. */
const bare = ({ takesPart: _, viaForm: __, ...d }: PersonData): PersonData => d;
export const copyPeople = async (c: Member, fromEvent: string, toEvent: string): Promise<{ people: Person[]; added: number }> => {
  const db = c.env.DB, rows = await all<{ data: string; photo: string | null; crop: string | null }>(db.prepare(`select data, photo, crop from people where ${inEvent} and deleted_at is null order by sl, created_at`).bind(c.who.space, fromEvent));
  const have = await all<{ data: string }>(db.prepare(`select data from people where ${inEvent} and deleted_at is null`).bind(c.who.space, toEvent)), of = (s: string | null) => s && JSON.parse(s);
  // Whoever is there already is not added again: known by ID or mobile number, or, without both, by name, department and year.
  const signs = (d: PersonData) => [d.member_id && `m${d.member_id}`, d.mobile && `t${d.mobile}`].filter(Boolean), named = (d: PersonData) => `n${[d.name || d.name_bn, d.department, d.year].join('|').toLowerCase()}`;
  const known = new Set(have.flatMap(h => { const d = of(h.data) as PersonData; return [...signs(d), named(d)]; }));
  const fresh = rows.map(r => ({ data: bare(of(r.data)), photo: of(r.photo), crop: of(r.crop) })).filter(({ data: d }) => !(signs(d).length ? signs(d) : [named(d)]).some(x => known.has(x)));
  const last = await room(c, toEvent, fresh.length), t = now();
  if (fresh.length) await db.batch(parts(fresh.map((r, i) => ({ ...r, id: newId(), sl: last + i + 1, code: newCode() }))).map(p => db.prepare(PEOPLE_IN).bind(c.who.space, toEvent, t, p)));
  return raw(`{"people":${await people(c.env, c.who.space, toEvent)},"added":${fresh.length}}`);
};

// ---- Money ----

export const saveMoney = async (c: Member, eventId: string, id: string | null, m: MoneyChange): Promise<MoneyItem> => {
  if (m.amount !== undefined && !(Number.isFinite(m.amount) && m.amount >= 0)) stop('Write the amount in numbers', 'টাকার পরিমাণ সংখ্যায় লিখুন');
  fits(m, 20_000);
  const db = c.env.DB, t = now();
  if (!id) {
    await room(c, eventId, 0);
    return raw((await db.prepare(`insert into payments (space_id, event_id, id, data, created_at, updated_at) values (?, ?, ?, ?, ?, ?) returning ${MONEY}`).bind(c.who.space, eventId, newId(), json(m), t, t).first<{ j: string }>())!.j);
  }
  const p = merge('data', m);
  return raw(((await db.prepare(`update payments set data = ${p.sql}, updated_at = ? where ${inEvent} and id = ? and deleted_at is null returning ${MONEY}`).bind(...p.args, t, c.who.space, eventId, id).first<{ j: string }>()) ?? gone()).j);
};
export const removeMoney = async (c: Member, eventId: string, id: string, back = false) => {
  await c.env.DB.prepare(`update payments set deleted_at = ? where ${inEvent} and id = ?`).bind(back ? null : now(), c.who.space, eventId, id).run();
};

// ---- Card designs ----

const KEEP = 'insert into event_designs (space_id, event_id, design_id, data, updated_at) values (?, ?, ?, ?, ?) on conflict';
export const chooseDesign = async (c: Member, eventId: string, design: Design) => {
  const db = c.env.DB, t = now(), text = fits(design, 400_000);
  await eventRow(c, eventId);
  await db.batch([db.prepare(`${KEEP} do nothing`).bind(c.who.space, eventId, design.id, text, t), db.prepare('update events set design_id = ?, rev = rev + 1, updated_at = ? where space_id = ? and id = ?').bind(design.id, t, c.who.space, eventId)]);
};
export const saveEventDesign = async (c: Member, eventId: string, design: Design) => {
  await c.env.DB.prepare(`${KEEP} (space_id, event_id, design_id) do update set data = excluded.data, updated_at = excluded.updated_at`).bind(c.who.space, eventId, design.id, fits(design, 400_000), now()).run();
};
export const saveLibraryDesign = async (c: Member, design: Design) => {
  await c.env.DB.prepare('insert into designs (space_id, id, data, position, updated_at) values (?1, ?2, ?3, (select coalesce(max(position), 0) + 1 from designs where space_id = ?1), ?4) on conflict (space_id, id) do update set data = excluded.data, updated_at = excluded.updated_at').bind(c.who.space, design.id, fits(design, 400_000), now()).run();
};
/** An original design goes back to how it came; one the organisation made is removed. Events keep their own copies. */
export const removeLibraryDesign = async (c: Member, id: string) => { await c.env.DB.prepare('delete from designs where space_id = ? and id = ?').bind(c.who.space, id).run(); };

// ---- Short links ----

export const shorts = async (c: Member, eventId: string): Promise<Record<string, string>> =>
  Object.fromEntries((await all<{ long: string; url: string }>(c.env.DB.prepare('select long, url from shorts where space_id = ? and event_id = ?').bind(c.who.space, eventId))).map(r => [r.long, r.url]));
export const saveShorts = async (c: Member, eventId: string, made: Record<string, string>) => {
  const rows = Object.entries(made ?? {}).filter(([long, url]) => /^https?:\/\/\S{4,400}$/.test(long) && isShort(url)).slice(0, 200);
  if (rows.length) await c.env.DB.prepare(`insert into shorts (space_id, event_id, long, url, created_at) select ?1, ?2, json_extract(value, '$[0]'), json_extract(value, '$[1]'), ?3 from json_each(?4)
    where exists (select 1 from events where space_id = ?1 and id = ?2) on conflict (space_id, event_id, long) do nothing`).bind(c.who.space, eventId, now(), json(rows)).run();
};

/** Generate short codes server-side and store them. Returns long → /s/CODE mapping. Addresses that are no page of this website are left out. */
export const makeShorts = async (c: Member, eventId: string, wishes: { long: string }[]): Promise<Record<string, string>> => {
  const existing = await shorts(c, eventId);
  const result: Record<string, string> = {};
  const toCreate: [string, string][] = [];
  for (const w of wishes.slice(0, 200)) {
    if (existing[w.long]) { result[w.long] = existing[w.long]; continue; }
    if (!pageIn(w.long)) continue;
    const code = newCode().slice(0, 8);
    result[w.long] = `/s/${code}`;
    toCreate.push([w.long, code]);
  }
  if (toCreate.length) {
    const t = now();
    await c.env.DB.prepare(`insert into shorts (space_id, event_id, long, url, code, created_at) select ?1, ?2, json_extract(value, '$[0]'), '/s/' || json_extract(value, '$[1]'), json_extract(value, '$[1]'), ?3 from json_each(?4)
      where exists (select 1 from events where space_id = ?1 and id = ?2) on conflict (space_id, event_id, long) do nothing`).bind(c.who.space, eventId, t, json(toCreate)).run();
  }
  return result;
};

// ---- At the gate ----

export const markArrived = async (c: Member, code: string, on: boolean) => {
  const r = await c.env.DB.prepare(`update people set arrived_at = ${on ? 'coalesce(arrived_at, ?3)' : 'nullif(?3, ?3)'} where code = ?1 and space_id = ?2 and deleted_at is null and coalesce(json_extract(data, '$.takesPart'), '') <> 'no' returning arrived_at`).bind(code, c.who.space, now()).first<{ arrived_at: string | null }>();
  return (r ?? gone()).arrived_at;
};

// ---- Payment submissions ----

export type PaymentRow = { id: string; person_id: string; data: string; proof_file: string | null; status: string; reject_reason: string | null; created_at: string; updated_at: string };
export const toPayment = (r: PaymentRow): PaymentSubmission => {
  const d = JSON.parse(r.data);
  return { id: r.id, personId: r.person_id, method: d.method ?? '', transactionId: d.transaction_id ?? '', amount: d.amount ?? 0, date: d.date ?? '', note: d.note ?? '', proofFile: r.proof_file, status: r.status as PaymentSubmission['status'], rejectReason: r.reject_reason ?? '', createdAt: r.created_at, updatedAt: r.updated_at, persons: d.persons ?? 0, fee: d.fee ?? 0, pdf: d.pdf === true };
};

export const paymentSubmissions = async (c: Member, eventId: string): Promise<PaymentSubmission[]> => {
  const rows = await all<PaymentRow>(c.env.DB.prepare('select * from payment_submissions where space_id = ? and event_id = ? order by created_at desc').bind(c.who.space, eventId));
  return rows.map(toPayment);
};

export const savePaymentSubmission = async (c: Member, eventId: string, id: string | null, change: { personId?: string; method?: string; transactionId?: string; amount?: number; date?: string; note?: string; proofFile?: string | null; status?: PaymentSubmission['status']; rejectReason?: string }): Promise<PaymentSubmission> => {
  const t = now();
  if ((change.amount !== undefined || !id) && !(typeof change.amount === 'number' && change.amount > 0 && change.amount <= MOST_PAID)) stop('Please check the amount', 'টাকার পরিমাণটি দেখে নিন');
  if (change.status !== undefined && !['pending', 'verified', 'rejected'].includes(change.status)) stop('Please check the status', 'অবস্থাটি দেখে নিন');
  if (id) {
    const data: Record<string, unknown> = {};
    if (change.method !== undefined) data.method = change.method;
    if (change.transactionId !== undefined) data.transaction_id = change.transactionId;
    if (change.amount !== undefined) data.amount = change.amount;
    if (change.date !== undefined) data.date = change.date;
    if (change.note !== undefined) data.note = change.note;
    const sets: string[] = ['updated_at = ?'];
    const args: unknown[] = [t];
    if (Object.keys(data).length) { sets.push(`data = json_patch(data, ?)`); args.push(json(data)); }
    if (change.proofFile !== undefined) { sets.push('proof_file = ?'); args.push(change.proofFile); }
    if (change.status) { sets.push('status = ?'); args.push(change.status); }
    if (change.rejectReason !== undefined) { sets.push('reject_reason = ?'); args.push(String(change.rejectReason ?? '').slice(0, 600)); }
    const r = await c.env.DB.prepare(`update payment_submissions set ${sets.join(', ')} where space_id = ? and event_id = ? and id = ? returning *`).bind(...args, c.who.space, eventId, id).first<PaymentRow>();
    return toPayment(r ?? gone());
  }
  const pid = change.personId ?? '';
  if (!(await c.env.DB.prepare(`select 1 from people where ${inEvent} and id = ? and deleted_at is null`).bind(c.who.space, eventId, pid).first())) gone();
  const data = json({ method: change.method ?? '', transaction_id: change.transactionId ?? '', amount: change.amount ?? 0, date: change.date ?? '', note: change.note ?? '' });
  const r = await c.env.DB.prepare('insert into payment_submissions (id, space_id, event_id, person_id, data, proof_file, status, created_at, updated_at) values (?, ?, ?, ?, ?, ?, ?, ?, ?) returning *').bind(newId(), c.who.space, eventId, pid, data, change.proofFile ?? null, 'pending', t, t).first<PaymentRow>();
  return toPayment(r!);
};

export const removePaymentSubmission = async (c: Member, eventId: string, id: string) => {
  await c.env.DB.prepare('delete from payment_submissions where space_id = ? and event_id = ? and id = ?').bind(c.who.space, eventId, id).run();
  await c.env.DB.prepare('update spaces set tidy = 1 where id = ?').bind(c.who.space).run();
};
