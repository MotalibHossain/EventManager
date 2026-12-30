import type { Bi, CardData } from '@/cards/types';
import { planRows } from './card-text';
import { pathOf } from './link';
import { bi, BANGLA, dateParts, digits, findWord, money, timeText } from './text';
import type { EventData, Person, Settings, Word } from './types';

const some = (b: Bi) => Boolean(b.en || b.bn);

/** Without a logo, the first letters of the organisation stand in a circle: "badge:GC". */
export function badgeOf(e: { org: Bi; orgShort: Bi }, lang?: string) {
  const pick = (b: Bi) => (lang === 'bn' ? b.bn || b.en : b.en || b.bn).trim(), short = pick(e.orgShort), name = short || pick(e.org);
  if (!name) return 'badge:';
  if ([...name].length <= 5) return `badge:${name}`;
  const first = (w: string) => [...new Intl.Segmenter('bn', { granularity: 'grapheme' }).segment(w)][0]?.segment ?? '';
  return `badge:${name.split(/[\s\-,.()]+/).filter(w => w && !/^(of|and|the|for|ও|এবং)$/i.test(w)).slice(0, 3).map(first).join('').toUpperCase()}`;
}
const MIDDLE = { x: 0.5, y: 0.42, z: 1 };

/** A stored value in both languages, using the word lists where they know it. */
function both(value: string, lists: Word[]): Bi {
  const w = findWord(value, lists);
  return w ? bi(w.en, w.bn) : digits(value);
}

/** Everything a card may print about a person and the event. The key is what is written between {{ }}. */
export function cardData(p: Person, e: EventData, s: Settings, site: string, link = site + pathOf(e, 'c', p.code, site)): CardData {
  const d = p.data, date = dateParts(e.date), pass = e.passTypes.find(t => t.id === d.pass) ?? e.passTypes[0];
  const [latin, bangla] = [d.name && !BANGLA.test(d.name) ? d.name : '', d.name_bn || (BANGLA.test(d.name ?? '') ? d.name : '')];
  const values: Record<string, Bi> = {
    name: bi(latin || bangla, bangla || latin),
    member_id: digits(d.member_id ?? ''),
    sl: digits(String(p.sl).padStart(2, '0')),
    department: both(d.department ?? '', s.departments),
    year: both(d.year ?? '', s.words),
    district: both(d.district ?? '', s.districts),
    blood: bi(d.blood ?? '', d.blood ?? ''),
    mobile: digits(d.mobile ?? ''),
    email: bi(d.email ?? '', d.email ?? ''),
    persons: digits(d.persons ?? ''),
    paid: money(d.paid ?? ''),
    pass: pass?.label ?? bi(),
    event: e.title, event_type: e.type, venue: e.venue, payment: e.payment, fee: money(e.fee || ''), contact: digits(e.contact),
    date: date?.full ?? bi(), date_plain: date?.plain ?? bi(), date_short: date?.short ?? bi(), day: date?.day ?? bi(), d: date?.d ?? bi(), month: date?.month ?? bi(), mon: date?.mon ?? bi(), y: date?.y ?? bi(),
    time: timeText(e.time),
    org: e.org, org_short: e.orgShort, address: some(e.address) ? e.address : e.org, site: bi(e.site, e.site), org_email: bi(e.email, e.email),
    greeting: e.greeting, quote: e.quote, found: some(e.address) || some(e.org) ? e.found : bi(),
    link: bi(link, link),
    plan: e.plan?.some(x => !x.hide) ? bi('yes', 'yes') : bi(),
  };
  for (const f of e.fields) if (!(f.key in values)) values[f.key] = both(d[f.key] ?? '', s.words);

  const labels: Record<string, Bi> = {
    sl: bi('SL', 'ক্রম'), pass: bi('Pass', 'পাস'), date: bi('Date', 'তারিখ'), time: bi('Time', 'সময়'), venue: bi('Venue', 'স্থান'), contact: bi('Contact', 'যোগাযোগ'), event: bi('Event', 'অনুষ্ঠান'), event_type: bi('Event type', 'অনুষ্ঠানের ধরন'), fee: bi('Fee', 'ফি'),
    ...Object.fromEntries(e.fields.map(f => [f.key, f.label])),
  };
  const qr = e.qr.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (_, k: string) => { const v = values[k]; return v ? (e.lang === 'bn' ? v.bn || v.en : v.en || v.bn) : ''; });
  return { values, labels, pass: pass?.color ?? '#2f70b5', photo: p.photo, crop: p.crop ?? MIDDLE, logo: e.logo?.id ?? badgeOf(e, e.lang), signers: e.signers, qr, plan: planRows(e), lang: e.lang };
}

/** A made-up person for previews when an event has nobody in it yet. */
export const samplePerson = (e: Pick<EventData, 'passTypes'>): Person => ({
  id: 'sample', sl: 1, code: 'sample', photo: null, crop: null, card: null, madeAt: null, printedAt: null, arrivedAt: null, invitedAt: null, answer: null, updatedAt: '',
  data: { name: 'Your Name Here', name_bn: 'আপনার নাম এখানে', member_id: '26000000', department: 'Computer', year: '2018', blood: 'B+', district: 'Rajshahi', mobile: '01700000000', persons: '1', paid: '850', pass: e.passTypes[0]?.id ?? '' },
});
