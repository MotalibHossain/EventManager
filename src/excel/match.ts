import type { Bi } from '@/cards/types';
import { joins, takesOf } from '@/lib/joining';
import { BANGLA, bi, findWord, isMobile, mobile, tidyName, toLatinDigits } from '@/lib/text';
import type { EventData, Field, Person, PersonData, Settings } from '@/lib/types';
import type { Sheet } from './read';

// Turn any registration sheet into people: find the heading row, work out what each column is, clean the values
// and say what needs a human eye. Nothing is saved here.

/** What a column can hold. "" leaves the column out, "+" keeps it as a new detail. */
export type Column = { at: number; title: string; use: string; filled: number };
type Rule = [string, RegExp];

const RULES: Rule[] = [
  ['', /timestamp|time stamp|^সময়|column ?\d|batch coordinator|remarks?|signature/],
  ['member_id', /(arrp|member(ship)?)\W*(id|no|number|নং)|^id(\W*(no|number|card))?$|আইডি|সদস্য (নম্বর|নং)/],
  ['sl', /^(sl|s\/?n|serial|no|#|ক্রম|ক্রমিক)(\W*(no|number|নং))?$/],
  ['name_bn', /name.*(bangla|bengali|বাংলা)|বাংলা.*নাম|নাম.*বাংলা/],
  ['name', /name|নাম/],
  ['mobile', /mobile|phone|contact|cell|whats ?app|মোবাইল|ফোন/],
  ['email', /e-?mail|ইমেইল|ই-মেইল/],
  ['blood', /blood|রক্ত/],
  ['department', /dep(t|artment)|technology|trade|বিভাগ|টেকনোলজি/],
  ['year', /passing|passed|batch|session|year|পাস|ব্যাচ|সেশন/],
  ['district', /district|home|জেলা/],
  ['persons', /guest|persons?|people|attend|অতিথি|মোট জন|কতজন/],
  ['paid', /paid|amount|hadiya|taka|fee|payment|টাকা|হাদিয়া|পরিশোধ/],
  ['pass', /pass type|category|type of|ধরন/],
  ['photo', /photo|picture|image|ছবি/],
];
/** Says of each person whether they take part. Only when the cells really say yes or no: the same words can stand over a number of guests. */
const TAKES = /particip|attend|joining|coming|status|অংশ|উপস্থিত|আসবেন|স্ট্যাটাস|অবস্থা/i;
const plain = (s: string) => s.normalize('NFC').toLowerCase().replace(/\s+/g, ' ').trim();
/** The letters of a name only, so "Md. Al-Karim" and "MD AL KARIM" are the same. */
const letters = (s: string) => s.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, '');
const twinKey = (d: PersonData) => (d.name && d.department && d.year ? [letters(d.name), d.department, d.year].join('|') : '');
const ruleFor = (title: string) => RULES.find(([, r]) => new RegExp(r.source.normalize('NFC'), 'i').test(plain(title)))?.[0];

/** The heading row is the one with the most headings we know; a title line above it is skipped. */
function headingRow(rows: string[][]) {
  let best = 0, score = -1;
  rows.slice(0, 12).forEach((r, i) => { const n = new Set((r ?? []).filter(Boolean).map(ruleFor).filter(Boolean)).size; if (n > score) { score = n; best = i; } });
  return { at: best, score };
}

export type Read = { sheet: Sheet; head: number; score: number; columns: Column[]; count: number };

export function understand(sheet: Sheet, fields: Field[]): Read {
  const { at, score } = headingRow(sheet.rows), body = sheet.rows.slice(at + 1).filter(r => r?.some(Boolean));
  const width = Math.max(0, ...sheet.rows.map(r => r?.length ?? 0)), taken = new Set<string>();
  const columns = Array.from({ length: width }, (_, i): Column => {
    const title = (sheet.rows[at]?.[i] ?? '').replace(/\s+/g, ' '), filled = body.filter(r => r[i]).length;
    const own = fields.find(f => f.own && [f.label.en, f.label.bn].some(l => l && plain(l) === plain(title)));
    const cells = body.map(r => r[i]).filter(Boolean), takes = TAKES.test(plain(title)) && cells.length > 0 && cells.every(takesOf);
    let use = own?.key ?? (takes ? 'takesPart' : undefined) ?? ruleFor(title) ?? (title && filled ? '+' : '');
    // Two columns cannot both be the mobile number; the second one is kept as a detail of its own.
    if (use && use !== '+' && taken.has(use)) use = '+';
    taken.add(use);
    return { at: i, title, use: filled ? use : '', filled };
  });
  const main = columns.find(c => c.use === 'name') ?? columns.find(c => c.use === 'mobile');
  return { sheet, head: at, score, columns, count: main ? body.filter(r => r[main.at]).length : 0 };
}

const BLOOD = /^(ab|a|b|o)\s*(\+|-|−|–|\(?\s*\+?\s*ve\)?|\(?\s*-\s*ve\)?|pos\w*|neg\w*|positive|negative)/i;
function blood(raw: string) {
  const m = raw.replace(/\s+/g, ' ').trim().match(BLOOD);
  return m ? m[1].toUpperCase() + (/^(-|−|–|\(?\s*-|neg)/i.test(m[2]) ? '-' : '+') : raw.trim();
}

export type Options = { spelling: boolean; names: boolean; guests: 'total' | 'extra'; /** Whether new people take part, when the sheet does not say it. */ joining: 'yes' | 'no' };
export type Change = { kind: 'department' | 'district' | 'name' | 'mobile'; from: string; to: string };
export type Entry = { row: number; sl?: number; data: PersonData; match: Person | null; news: string[]; problems: Bi[] };
export type Checked = { entries: Entry[]; changes: Change[]; empty: number };

const RUNNING = new RegExp('রানিং|running', 'i');

/** Clean every row and compare it with the people who are already in the event. */
export function check(read: Read, people: Person[], event: EventData, settings: Settings, o: Options): Checked {
  const col = (use: string) => read.columns.find(c => c.use === use)?.at, extra = read.columns.filter(c => c.use && !['sl', 'photo', 'takesPart'].includes(c.use) && !RULES.some(r => r[0] === c.use));
  const cols = Object.fromEntries(['member_id', 'sl', 'name', 'name_bn', 'mobile', 'email', 'blood', 'department', 'year', 'district', 'persons', 'paid', 'pass', 'takesPart'].map(k => [k, col(k)]));
  const byId = new Map(people.filter(p => p.data.member_id).map(p => [p.data.member_id, p])), byMobile = new Map(people.filter(p => isMobile(p.data.mobile ?? '')).map(p => [p.data.mobile, p]));
  const byName = new Map<string, Set<Person>>(), twins = new Map(people.filter(p => twinKey(p.data)).map(p => [twinKey(p.data), p]));
  for (const p of people) for (const n of [p.data.name, p.data.name_bn]) if (n) byName.set(letters(n), (byName.get(letters(n)) ?? new Set()).add(p));
  /** When one side has no ID and no mobile number, the name decides, if only one person can be meant and nothing speaks against it. */
  const named = (d: PersonData) => {
    const bare = (x: PersonData) => !x.member_id && !x.mobile, fits = (x: PersonData) => ['department', 'year'].every(k => !d[k] || !x[k] || d[k] === x[k]);
    const same = [...new Set([d.name, d.name_bn].flatMap(n => (n ? [...(byName.get(letters(n)) ?? [])] : [])))].filter(p => (bare(d) || bare(p.data)) && fits(p.data));
    return same.length === 1 ? same[0] : null;
  };
  const changes: Change[] = [], entries: Entry[] = [];
  let empty = 0;
  // The same letters typed on another Bangla keyboard are not a change anyone needs to read about.
  const note = (kind: Change['kind'], from: string, to: string) => { if (from.normalize('NFC').trim() !== to) changes.push({ kind, from, to }); return to; };
  const passes = event.passTypes, passId = (...ids: string[]) => ids.find(id => passes.some(p => p.id === id)) ?? passes[0]?.id ?? '';

  read.sheet.rows.slice(read.head + 1).forEach((r, i) => {
    if (!r?.some(Boolean)) return;
    const get = (k: string) => (cols[k] === undefined ? '' : (r[cols[k]] ?? '').trim());
    const d: PersonData = {};
    const put = (k: string, v: string) => { if (v) d[k] = v; };

    for (const v of [get('name'), get('name_bn')]) if (v) { const s = o.names ? note('name', v, tidyName(v)) : v; put(BANGLA.test(s) ? 'name_bn' : 'name', s); }
    if (!d.name && !d.name_bn && !get('mobile') && !get('member_id')) { empty++; return; }
    put('member_id', toLatinDigits(get('member_id')));
    const phone = get('mobile');
    put('mobile', phone && note('mobile', phone, mobile(phone)));
    put('email', get('email').toLowerCase());
    put('blood', blood(get('blood')));
    const word = (kind: 'department' | 'district', list: Settings['departments']) => { const raw = get(kind), w = raw && o.spelling ? findWord(raw, list) : null; put(kind, raw && (w ? note(kind, raw, w.en) : raw)); };
    word('department', settings.departments);
    word('district', settings.districts);
    // "Running Rover" in the year column says what someone is, not when they passed.
    const year = get('year'), running = RUNNING.test(year);
    put('year', running ? '' : (toLatinDigits(year).match(/\b(19|20)\d\d\b/)?.[0] ?? year));
    for (const c of extra) { const v = (r[c.at] ?? '').trim(); put(c.use === '+' ? '+' + c.at : c.use, findWord(v, settings.words)?.en ?? v); }

    const n = parseInt(toLatinDigits(get('persons')), 10);
    const persons = Number.isFinite(n) ? Math.max(1, o.guests === 'extra' ? n + 1 : n) : 1;
    const paid = toLatinDigits(get('paid')).replace(/[^\d.]/g, '');
    const wanted = get('pass') && passes.find(p => [p.label.en, p.label.bn].some(l => l && plain(l) === plain(get('pass'))));

    const match = (d.member_id && byId.get(d.member_id)) || (d.mobile && byMobile.get(d.mobile)) || named(d);
    // Values the sheet does not give are only filled in for new people, so an update never overwrites a correction.
    if (!match || cols.persons !== undefined) d.persons = String(persons);
    // Whoever is here already changes only when the sheet says so.
    const takes = takesOf(get('takesPart')) ?? (match ? null : o.joining);
    if (takes && (takes === 'no') === (match ? joins(match) : true)) d.takesPart = takes;
    if (paid || (!match && event.fee && takes !== 'no')) d.paid = paid || String(persons * event.fee);
    if (wanted) d.pass = wanted.id;
    // In a list with member IDs, whoever has none takes part without being a member.
    else if (!match) d.pass = d.member_id ? passId('member') : running ? passId('rover', 'volunteer') : cols.member_id === undefined ? passId('member') : passId('participant');

    const sl = parseInt(toLatinDigits(get('sl')), 10);
    entries.push({ row: read.head + i + 2, sl: Number.isFinite(sl) ? sl : undefined, data: d, match, news: match ? Object.keys(d).filter(k => (match.data[k] ?? '') !== d[k]) : [], problems: [] });
  });

  const found = problemsOf(entries.map((e, i) => ({ id: String(i), data: { ...e.match?.data, ...e.data } })));
  entries.forEach((e, i) => {
    e.problems = found.get(String(i)) ?? [];
    const here = e.match ? undefined : twins.get(twinKey(e.data));
    if (here) e.problems = [...e.problems, bi(`Same name, department and year as SL ${here.sl}, who is already here`, `ক্রম ${here.sl}-এর সঙ্গে নাম, বিভাগ ও সাল একই, যিনি আগেই আছেন`)];
  });
  return { entries, changes, empty };
}

/** Some clubs give IDs such as 26 8 04 123, with the passing year (2004) in the middle. True when most IDs of a list are made that way. */
export function yearInId(list: PersonData[]) {
  const both = list.map(d => [d.member_id?.match(/^\d{3}(\d\d)\d{3}$/)?.[1], d.year] as const).filter(([y, year]) => y && /^\d{4}$/.test(year ?? ''));
  return both.length > 2 && both.filter(([y, year]) => year!.slice(2) === y).length > both.length * 0.7;
}

/** Things worth a second look. Used while uploading and in the list of people. */
export function problemsOf(people: { id: string; data: PersonData; sl?: number }[]) {
  const out = new Map<string, Bi[]>(), add = (id: string, b: Bi) => out.set(id, [...(out.get(id) ?? []), b]);
  const seen = { mobile: new Map<string, string[]>(), member_id: new Map<string, string[]>() }, twins = new Map<string, string[]>();
  const withYear = yearInId(people.map(p => p.data));
  for (const { id, data: d } of people) {
    if (!d.name && !d.name_bn) add(id, bi('No name', 'নাম নেই'));
    if (d.mobile && !isMobile(d.mobile)) add(id, bi('Mobile number does not look right', 'মোবাইল নম্বর ঠিক মনে হচ্ছে না'));
    const said = withYear && d.member_id?.match(/^\d{3}(\d\d)\d{3}$/)?.[1];
    if (said && /^\d{4}$/.test(d.year ?? '') && d.year.slice(2) !== said) add(id, bi(`ID says year ${said}, but the passing year is ${d.year}`, `আইডিতে সাল ${said}, কিন্তু পাসের বছর ${d.year}`));
    if (twinKey(d)) twins.set(twinKey(d), [...(twins.get(twinKey(d)) ?? []), id]);
    for (const k of ['mobile', 'member_id'] as const) if (d[k]) seen[k].set(d[k], [...(seen[k].get(d[k]) ?? []), id]);
  }
  const name = new Map(people.map(p => [p.id, p.data.name || p.data.name_bn || '?']));
  for (const [k, en, bn] of [['mobile', 'Same mobile as', 'একই মোবাইল:'], ['member_id', 'Same ID as', 'একই আইডি:']] as const)
    for (const ids of seen[k].values()) if (ids.length > 1) for (const id of ids) { const o = ids.filter(x => x !== id).map(x => name.get(x)).join(', '); add(id, bi(`${en} ${o}`, `${bn} ${o}`)); }
  // The same person may have filled in the form twice with two numbers.
  for (const ids of twins.values()) if (ids.length > 1) for (const id of ids) if (!out.get(id)?.some(b => b.en.startsWith('Same'))) add(id, bi('Same name, department and year as another person', 'নাম, বিভাগ ও সাল আরেকজনের সঙ্গে মিলে যাচ্ছে'));
  return out;
}
