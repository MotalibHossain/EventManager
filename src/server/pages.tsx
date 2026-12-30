import { dayName } from '@/lib/card-text';
import { firstPlans, goingOn, inOrder, minutes } from '@/lib/plans';
import { bi, dateParts, digits, say, timeText } from '@/lib/text';
import { joins } from '@/lib/joining';
import { clubIn, pathOf } from '@/lib/link';
import { inkOn } from '@/lib/ink';
import type { EventData, PersonData } from '@/lib/types';
import { CardPage } from '@/components/guest/CardPage';
import { EventPage } from '@/components/guest/EventPage';
import { GuestPage, Lost, mapOf } from '@/components/guest/GuestPage';
import { InvitationPage } from '@/components/guest/InvitationPage';
import { renderToStaticMarkup } from 'react-dom/server';
import { fromHere } from './api';
import { picture } from './files';
import { formOf } from './forms';
import { markArrived } from './events';
import { readCookie, type Ctx, type Member } from './session';
import { theSite } from './site';

// Small pages that people open without an account. What stands in them is asked for here, and how they look is in
// src/components/guest. The registration form has a file of its own (register.tsx). They are sent as finished HTML without JavaScript, so they open at once on any phone.

/** What every one of these pages needs: the settings of the website, the language and the words in it. */
export async function scene(c: Ctx) {
  const { site } = await theSite(c.env), asked = c.url.searchParams.get('l') ?? readCookie(c.req, 'lang'), lang = site.langs.find(l => l === asked) ?? site.langs[0];
  return { site, lang, t: (en: string, bn: string) => (lang === 'bn' ? bn : en) };
}
export const page = (body: React.ReactElement, status = 200) => new Response(`<!doctype html>${renderToStaticMarkup(body)}`, { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
export type Scene = Awaited<ReturnType<typeof scene>>;
export const lost = (c: Ctx, s: Scene, title: string, text: string) => page(<GuestPage {...s} title={title} origin={c.url.origin}><Lost title={title}>{text}</Lost></GuestPage>, 404);
/** A colour that somebody has chosen, when it is one. */
const color = (c: unknown, other: string) => (typeof c === 'string' && /^#[0-9a-f]{3,8}$/i.test(c) ? c : other);

// ---- The page of an event for its members ----

const shared = async (c: Ctx, code: string) => {
  if (!/^[\w-]{6,20}$/.test(code)) return null;
  const r = await c.env.DB.prepare(`select space_id, data from events where json_extract(data, '$.page.code') = ? and json_extract(data, '$.page.on') = 1 and deleted_at is null limit 1`).bind(code).first<{ space_id: string; data: string }>();
  return r && { space: r.space_id, e: { ...firstPlans(), ...(JSON.parse(r.data) as EventData) } };
};
/** The event that a person with this code belongs to, and the person. */
const invited = async (c: Ctx, code: string) => {
  if (!/^[\w-]{4,20}$/.test(code)) return null;
  const r = await c.env.DB.prepare(`select p.space_id, p.data, p.answer, e.data as event from people p join events e on e.space_id = p.space_id and e.id = p.event_id
    where p.code = ? and p.deleted_at is null and e.deleted_at is null order by p.updated_at desc limit 1`).bind(code).first<{ space_id: string; data: string; answer: string | null; event: string }>();
  if (!r) return null;
  const person = JSON.parse(r.data) as PersonData;
  // Somebody who does not take part in this event has no invitation.
  return !joins({ data: person }) ? null : { space: r.space_id, person, answer: r.answer, e: { ...firstPlans(), ...(JSON.parse(r.event) as EventData) } };
};
/** Bangladesh has one time all year, six hours ahead of UTC. */
const HERE = 6 * 36e5;
const moment = (date: string, day: number, at: string) => new Date(Date.parse(date) + day * 864e5 + (minutes(at) ?? 0) * 6e4 - HERE);

export const isOver = (e: EventData) => Boolean(e.date) && e.date < new Date(Date.now() + HERE).toISOString().slice(0, 10);
/** A link with another name in front, such as an earlier one, leads to the address with the right one. Without a name it opens as it is. */
export const away = (c: Ctx, e: EventData, at: string) => (c.club !== undefined && c.club !== clubIn(e) && c.req.method !== 'POST' ? new Response(null, { status: 302, headers: { location: at + c.url.search } }) : null);

/** The parts of an event that its page and an invitation show in the same way. */
export function shownOf(e: EventData, { lang, t }: Scene, at: string) {
  const date = dateParts(e.date), when = [date && say(date.full, lang), say(timeText(e.time), lang)].filter(Boolean).join(', '), venue = say(e.venue, lang), club = say(e.org, lang);
  return {
    at, when, venue, club, own: Boolean(e.logo?.id), title: say(e.title, lang) || t('Event', 'অনুষ্ঠান'), about: [when, venue].filter(Boolean).join(', ') || club,
    calendar: date ? `${at}/calendar?l=${lang}` : '', map: venue ? mapOf(e.venue) : '', contact: e.contact ? { number: e.contact, shown: digits(e.contact)[lang] } : undefined,
  };
}

/** What members see after opening the link: the event and how the day goes. No names of members, no money. */
export async function memberPage(c: Ctx, code: string) {
  const [s, found] = await Promise.all([scene(c), shared(c, code)]), { lang, t } = s;
  if (!found) return lost(c, s, t('This page is not available', 'পাতাটি এখন পাওয়া যাচ্ছে না'), t('The organisers may have closed it. Please ask them for a current link.', 'আয়োজকরা পাতাটি বন্ধ করে থাকতে পারেন। অনুগ্রহ করে তাঁদের কাছে বর্তমান লিংকটি চেয়ে নিন।'));
  const { e } = found, at = pathOf(e, 'e', code, c.url.origin), other = away(c, e, at);
  if (other) return other;
  const items = inOrder(e.plan).filter(x => !x.hide && (x.title.en || x.title.bn)), now = goingOn(items, e.date, new Date(Date.now() + HERE).toISOString());
  const days = [...new Set(items.map(x => x.day))].map(day => ({ name: say(dayName(e.date, day), lang), rows: items.filter(x => x.day === day).map(x => ({ id: x.id, time: say(timeText(x.at), lang), title: say(x.title, lang), place: say(x.place, lang), now: x.id === now })) }));
  return page(<EventPage {...s} {...shownOf(e, s, at)} days={days} origin={c.url.origin} />);
}

/** Only the logo of an event with an open page, or of an invitation. Every other picture stays behind the login. */
export async function logo(c: Ctx, code: string, of: 'event' | 'person' | 'form' = 'event') {
  const found = await (of === 'person' ? invited(c, code) : of === 'form' ? formOf(c.env, code) : shared(c, code)), id = found?.e.logo?.id;
  const f = id && (await c.env.DB.prepare('select mime, coalesce(thumb, data) as data from files where space_id = ? and id = ?').bind(found!.space, id).first<{ mime: string; data: string }>());
  if (f) return picture(f.data, f.mime, 'public, max-age=600');
  return new Response(initials(found?.e), { headers: { 'content-type': 'image/svg+xml', 'cache-control': 'public, max-age=600' } });
}
/** Letters in a circle, while there is no logo. */
export function initials(e?: Pick<EventData, 'org' | 'orgShort'>) {
  const name = e ? say(e.orgShort, 'en') || say(e.org, 'en') : '', letters = [...(/^[A-Z0-9]{2,5}$/.test(name) ? name : name.split(/\s+/).slice(0, 2).map(w => [...w][0] ?? '').join(''))].slice(0, 5).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="50" fill="#0B3C6F"/><text x="50" y="50" dy=".36em" text-anchor="middle" font-family="Plus Jakarta Sans,Segoe UI,Arial,sans-serif" font-weight="700" font-size="${letters.length > 3 ? 26 : 38}" fill="#fff">${letters.replace(/[&<>"']/g, ch => `&#${ch.charCodeAt(0)};`)}</text></svg>`;
}

const stamp = (d: Date) => d.toISOString().replace(/[-:]|\.\d{3}/g, '');
const clean = (s: string) => s.replace(/\u00a0/g, ' ').replace(/[\\;,]/g, ch => '\\' + ch).replace(/\r?\n/g, '\\n');
/** Lines of a calendar file may hold 75 bytes; longer ones go on in the next line after a space. */
function fold(line: string) {
  const out: string[] = [];
  let part = '', size = 0;
  for (const ch of line) { const n = Buffer.byteLength(ch); if (size + n > 72) { out.push(part); part = ' '; size = 1; } part += ch; size += n; }
  return [...out, part].join('\r\n');
}
/** The event as a calendar entry for any phone, with the programme in the note. */
export async function calendar(c: Ctx, code: string, person = false) {
  const [{ lang }, found] = await Promise.all([scene(c), person ? invited(c, code) : shared(c, code)]), e = found?.e;
  if (!e?.date) return new Response('Not found', { status: 404 });
  const plan = inOrder(e.plan).filter(x => !x.hide && x.at), first = plan.find(x => x.day === 0), last = plan.at(-1), start = e.time || first?.at;
  const day = (n: number) => new Date(Date.parse(e.date) + n * 864e5).toISOString().slice(0, 10).replace(/-/g, '');
  const begin = start ? moment(e.date, 0, start) : null, end = begin ? new Date(Math.max(+begin + 2 * 36e5, last ? +moment(e.date, last.day, last.at) + 36e5 : 0)) : null;
  const lines = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//EventManager//EN', 'BEGIN:VEVENT', `UID:${code}@${c.url.hostname}`, `DTSTAMP:${stamp(new Date())}`,
    ...(begin && end ? [`DTSTART:${stamp(begin)}`, `DTEND:${stamp(end)}`] : [`DTSTART;VALUE=DATE:${day(0)}`, `DTEND;VALUE=DATE:${day((last?.day ?? 0) + 1)}`]),
    `SUMMARY:${clean(say(e.title, lang))}`, ...(say(e.venue, lang) ? [`LOCATION:${clean(say(e.venue, lang))}`] : []),
    ...(plan.length ? [`DESCRIPTION:${clean(plan.map(x => `${say(timeText(x.at), lang)}  ${say(x.title, lang)}`).join('\n'))}`] : []), 'END:VEVENT', 'END:VCALENDAR',
  ];
  return new Response(lines.map(fold).join('\r\n') + '\r\n', { headers: { 'content-type': 'text/calendar; charset=utf-8', 'content-disposition': 'attachment; filename="event.ics"', 'cache-control': 'no-store' } });
}

// ---- The invitation of one person ----

/** Who it is for, what for, when and where. The answer can be changed until the event is over. */
export async function invitation(c: Ctx, code: string) {
  const [s, found] = await Promise.all([scene(c), invited(c, code)]), { lang, t } = s;
  if (!found) return lost(c, s, t('This invitation could not be found', 'আমন্ত্রণটি পাওয়া যায়নি'), t('The address may be incomplete. Please ask the organisers for a new link.', 'লিংকটি অসম্পূর্ণ হতে পারে। অনুগ্রহ করে আয়োজকদের কাছে নতুন লিংক চেয়ে নিন।'));
  const { e, person } = found, over = isOver(e), at = pathOf(e, 'i', code, c.url.origin), other = away(c, e, at);
  if (other) return other;
  if (c.req.method === 'POST') {
    if (!fromHere(c)) return new Response('Not allowed', { status: 403 });
    const answer = (await c.req.formData()).get('answer');
    if (!over && (answer === 'yes' || answer === 'no' || answer === '')) await c.env.DB.prepare('update people set answer = ?, answered_at = ? where code = ? and space_id = ?').bind(answer || null, answer ? new Date().toISOString() : null, code, found.space).run();
    return new Response(null, { status: 303, headers: { location: `${at}?l=${lang}` } });
  }
  const plan = e.page?.on && e.plan.some(x => !x.hide) ? `${pathOf(e, 'e', e.page.code, c.url.origin)}?l=${lang}` : '';
  return page(<InvitationPage {...s} {...shownOf(e, s, at)} name={say(bi(person.name, person.name_bn), lang)} answer={found.answer === 'yes' || found.answer === 'no' ? found.answer : null} over={over} plan={plan} origin={c.url.origin} />);
}

// ---- Opened by scanning a card ----

/** Strangers learn only that the card is real. Somebody of the organisation who is logged in also sees the details and can mark the arrival. */
export async function card(c: Ctx, code: string) {
  if (c.req.method === 'POST') {
    if (!c.who || !fromHere(c)) return new Response('Please log in', { status: 401 });
    await markArrived(c as Member, code, (await c.req.formData()).get('on') === '1');
    return new Response(null, { status: 303, headers: { location: `${c.club ? `/${c.club}` : ''}/c/${code}` } });
  }
  type Found = { space_id: string; data: string; sl: number; arrived_at: string | null; event: string };
  // Two organisations can only have the same code when one took over a backup of the other. Then one's own comes first.
  const r = /^[\w-]{4,20}$/.test(code) ? await c.env.DB.prepare(`select p.space_id, p.data, p.sl, p.arrived_at, e.data as event from people p join events e on e.space_id = p.space_id and e.id = p.event_id
    where p.code = ? and p.deleted_at is null and e.deleted_at is null order by p.space_id = ? desc, p.updated_at desc limit 1`).bind(code, c.who?.space ?? '').first<Found>() : null;
  const s = await scene(c), { lang, t } = s;
  if (!r || !joins({ data: JSON.parse(r.data) })) return lost(c, s, t('This card could not be verified', 'কার্ডটি যাচাই করা যায়নি'), t('It may have been withdrawn. Please ask at the registration desk.', 'কার্ডটি বাতিল হয়ে থাকতে পারে। অনুগ্রহ করে নিবন্ধন ডেস্কে যোগাযোগ করুন।'));
  const d = JSON.parse(r.data) as PersonData, e = JSON.parse(r.event) as EventData, other = away(c, e, pathOf(e, 'c', code, c.url.origin)), pass = e.passTypes?.find(p => p.id === d.pass) ?? e.passTypes?.[0], date = dateParts(e.date), back = color(pass?.color, '#0B3C6F');
  if (other) return other;
  const facts: [string, string][] = [[t('SL', 'ক্রম'), digits(r.sl)[lang]], [t('ID', 'আইডি'), d.member_id ? digits(d.member_id)[lang] : '–'], [t('Persons', 'মোট জন'), digits(d.persons || '1')[lang]], [t('Paid', 'পরিশোধ'), d.paid ? '৳' + digits(d.paid)[lang] : '–']];
  const arrived = r.arrived_at && say(timeText(new Date(Date.parse(r.arrived_at) + HERE).toISOString().slice(11, 16)), lang);
  return page(<CardPage {...s} pass={{ label: say(pass?.label, lang), back, ink: inkOn(back) }} name={say(bi(d.name, d.name_bn), lang)} event={say(e.title, lang)} date={date ? say(date.full, lang) : undefined} own={c.who?.space === r.space_id ? { facts, arrived } : undefined} origin={c.url.origin} />);
}
