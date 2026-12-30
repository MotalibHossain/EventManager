import type { Bi } from '@/cards/types';
import { kindFor } from '@/cards/kinds';
import { bi } from './text';
import type { BudgetLine, EventData, PlanItem, Todo } from './types';

// Ready-made programmes, to-do lists and costing plans, so nobody starts with an empty page. All of it can be changed afterwards.

const T = {
  register: bi('Registration and tea', 'নিবন্ধন ও চা'), breakfast: bi('Registration, gifts and breakfast', 'নিবন্ধন, উপহার ও সকালের নাস্তা'), anthem: bi('National anthem and recitation', 'জাতীয় সংগীত ও ধর্মগ্রন্থ পাঠ'), welcome: bi('Welcome speech', 'স্বাগত বক্তব্য'),
  report: bi('Report of the year and accounts', 'বার্ষিক প্রতিবেদন ও হিসাব'), open: bi('Open discussion', 'মুক্ত আলোচনা'), lunch: bi('Lunch and prayer break', 'মধ্যাহ্নভোজ ও নামাজের বিরতি'), honours: bi('Honours and gifts', 'সম্মাননা ও উপহার'), photo: bi('Group photo and farewell', 'গ্রুপ ছবি ও বিদায়'),
  rally: bi('Rally', 'আনন্দ শোভাযাত্রা'), flag: bi('Flag hoisting and national anthem', 'পতাকা উত্তোলন ও জাতীয় সংগীত'), memories: bi('Memories of old days', 'স্মৃতিচারণ'), games: bi('Games and batch photos', 'খেলাধুলা ও ব্যাচের ছবি'), culture: bi('Cultural programme', 'সাংস্কৃতিক অনুষ্ঠান'), raffle: bi('Raffle draw and closing', 'র‍্যাফেল ড্র ও সমাপ্তি'),
};
/** [day, minutes after the start (or a clock time), what] */
type Step = [number, number | string, Bi];
export type Ready = { id: string; label: Bi; start: string; steps: Step[] };
export const READY: Ready[] = [
  { id: 'meeting', label: bi('Meeting and lunch', 'সভা ও মধ্যাহ্নভোজ'), start: '10:00', steps: [[0, 0, T.register], [0, 30, T.anthem], [0, 45, T.welcome], [0, 60, T.report], [0, 105, T.open], [0, 165, T.lunch], [0, 255, T.honours], [0, 300, T.photo]] },
  { id: 'reunion', label: bi('Reunion day', 'পুনর্মিলনীর দিন'), start: '09:00', steps: [[0, 0, T.breakfast], [0, 60, T.rally], [0, 90, T.flag], [0, 120, T.memories], [0, 240, T.lunch], [0, 330, T.games], [0, 420, T.culture], [0, 570, T.raffle]] },
  { id: 'festival', label: bi('Picnic', 'পিকনিক'), start: '08:00', steps: [[0, 0, bi('Buses leave', 'বাস ছাড়বে')], [0, 90, bi('Arrival and breakfast', 'পৌঁছানো ও সকালের নাস্তা')], [0, 150, bi('Games for everyone', 'সবার জন্য খেলাধুলা')], [0, 300, T.lunch], [0, 390, bi('Songs and raffle draw', 'গান ও র‍্যাফেল ড্র')], [0, 510, bi('Tea and journey home', 'চা ও ফেরার যাত্রা')]] },
  { id: 'rover', label: bi('Camp, two days', 'ক্যাম্প, দুই দিন'), start: '08:00', steps: [[0, 0, bi('Reporting and pitching tents', 'রিপোর্টিং ও তাঁবু স্থাপন')], [0, 120, bi('Opening and flag hoisting', 'উদ্বোধন ও পতাকা উত্তোলন')], [0, 180, bi('Pioneering and first aid', 'পাইওনিয়ারিং ও প্রাথমিক চিকিৎসা')], [0, 300, T.lunch], [0, 420, bi('Hike', 'হাইকিং')], [0, 660, bi('Campfire', 'তাঁবু জলসা')], [1, '06:30', bi('Exercise and breakfast', 'শরীরচর্চা ও নাস্তা')], [1, '09:00', bi('Community service', 'সমাজসেবা')], [1, '12:00', bi('Closing and certificates', 'সমাপনী ও সনদ বিতরণ')]] },
  { id: 'tech', label: bi('Workshop or contest', 'কর্মশালা বা প্রতিযোগিতা'), start: '09:30', steps: [[0, 0, T.register], [0, 30, bi('Opening', 'উদ্বোধন')], [0, 60, bi('Projects on show', 'প্রকল্প প্রদর্শনী')], [0, 210, T.lunch], [0, 285, bi('Contest', 'প্রতিযোগিতা')], [0, 405, bi('Prizes and closing', 'পুরস্কার বিতরণ ও সমাপ্তি')]] },
  { id: 'poly', label: bi('Sports day', 'ক্রীড়া দিবস'), start: '09:00', steps: [[0, 0, bi('Flag hoisting and march past', 'পতাকা উত্তোলন ও কুচকাওয়াজ')], [0, 45, bi('Heats and jumps', 'দৌড় ও লাফের বাছাই')], [0, 210, T.lunch], [0, 285, bi('Finals', 'ফাইনাল')], [0, 405, bi('Prizes and closing', 'পুরস্কার বিতরণ ও সমাপ্তি')]] },
];
/** The ready programmes, with the one that suits the name of the event first. */
export const readyFor = (title: Bi) => { const k = kindFor(title)?.id; return [...READY].sort((a, b) => Number(b.id === k) - Number(a.id === k)); };

export const minutes = (hhmm: string) => { const [h, m] = hhmm.split(':').map(Number); return Number.isFinite(h) ? h * 60 + (m || 0) : null; };
export const clock = (min: number) => { const v = ((Math.round(min) % 1440) + 1440) % 1440; return `${String(Math.floor(v / 60)).padStart(2, '0')}:${String(v % 60).padStart(2, '0')}`; };
const key = () => Math.random().toString(36).slice(2, 10);
export const newKey = key;

export const planFrom = (r: Ready, start: string): PlanItem[] => { const at0 = minutes(start || r.start)!; return r.steps.map(([day, at, title]) => ({ id: key(), day, at: typeof at === 'string' ? at : clock(at0 + at), title, place: bi(), by: '' })); };
export const inOrder = (plan: PlanItem[]) => [...plan].sort((a, b) => a.day - b.day || (a.at || '99').localeCompare(b.at || '99'));
/** The time the next moment probably starts: as long after the last one as that was after the one before. */
export function nextTime(plan: PlanItem[], day: number, start: string) {
  const at = inOrder(plan).filter(x => x.day === day && x.at).map(x => minutes(x.at)!);
  if (!at.length) return start || '10:00';
  const gap = at.length > 1 ? Math.min(60, Math.max(15, at.at(-1)! - at.at(-2)!)) : 30;
  return clock(at.at(-1)! + gap);
}

/** [days before the event, what] */
const TASKS: [number, Bi][] = [
  [30, bi('Book the venue', 'স্থান বুকিং দেওয়া')], [21, bi('Open the registration form', 'নিবন্ধন ফর্ম চালু করা')], [10, bi('Order the food', 'খাবারের অর্ডার দেওয়া')], [7, bi('Banner, sound and decoration', 'ব্যানার, সাউন্ড ও সাজসজ্জা')],
  [5, bi('Close registration and upload the Excel file', 'নিবন্ধন বন্ধ করে এক্সেল আপলোড করা')], [3, bi('Print and laminate the cards', 'কার্ড প্রিন্ট ও লেমিনেট করা')], [1, bi('Send the programme to all members', 'সব সদস্যকে অনুষ্ঠানসূচি পাঠানো')], [0, bi('Reception desk and cards at the gate', 'গেটে অভ্যর্থনা ও কার্ড বিতরণ')], [-3, bi('Pay all bills and close the accounts', 'সব বিল পরিশোধ ও হিসাব চূড়ান্ত করা')],
];
export const dayBefore = (date: string, days: number) => (date ? new Date(Date.parse(date) - days * 864e5).toISOString().slice(0, 10) : '');
/** What is going on at this moment, "2027-01-08T10:45". The last item of a day counts for two hours. */
export function goingOn(plan: PlanItem[], date: string, now: string) {
  if (!date || !now) return undefined;
  const clockNow = now.slice(11, 16), today = inOrder(plan).filter(x => x.at && dayBefore(date, -x.day) === now.slice(0, 10)), begun = today.filter(x => x.at <= clockNow), last = begun.at(-1);
  return last && (begun.length < today.length || minutes(clockNow)! - minutes(last.at)! < 120) ? last.id : undefined;
}
/** Nothing on a new list is late already: what should have been done earlier is due today. */
export const readyTasks = (date: string, today: string): Todo[] => TASKS.map(([d, text]) => { const due = dayBefore(date, d); return { id: key(), text, by: '', due: due && due < today ? today : due, done: false }; });

export const BUDGET: BudgetLine[] = [
  { id: 'venue', kind: 'out', label: bi('Venue', 'স্থান ভাড়া'), plan: 0 }, { id: 'food', kind: 'out', label: bi('Food', 'খাবার'), plan: 0, each: true }, { id: 'cards', kind: 'out', label: bi('Cards and printing', 'কার্ড ও প্রিন্ট'), plan: 0 },
  { id: 'gifts', kind: 'out', label: bi('Gifts and awards', 'উপহার ও সম্মাননা'), plan: 0 }, { id: 'decor', kind: 'out', label: bi('Sound, banner, decoration', 'সাউন্ড, ব্যানার, সাজসজ্জা'), plan: 0 }, { id: 'travel', kind: 'out', label: bi('Transport', 'যাতায়াত'), plan: 0 }, { id: 'other', kind: 'out', label: bi('Other costs', 'অন্যান্য খরচ'), plan: 0 },
  { id: 'sponsor', kind: 'in', label: bi('Sponsors', 'স্পনসর'), plan: 0 }, { id: 'gift', kind: 'in', label: bi('Donations', 'অনুদান'), plan: 0 }, { id: 'income', kind: 'in', label: bi('Other income', 'অন্যান্য আয়'), plan: 0 },
];
const WORDS: Record<string, RegExp> = {
  venue: /venue|\bhall\b|\brent|booking|convention|ভেন্যু|হল|ভাড়া|বুকিং/i, food: /food|lunch|dinner|breakfast|\btea\b|snack|buffet|water|cater|cook|biriy|খাবার|লাঞ্চ|নাস্তা|চা|পানি|বুফে|বাবুর্চি|বিরিয়ানি/i, cards: /card|print|laminat|paper|leaflet|কার্ড|প্রিন্ট|লেমিনে|কাগজ|ছাপা/i,
  gifts: /gift|crest|award|prize|shirt|\bcap\b|\bbag\b|medal|উপহার|ক্রেস্ট|পুরস্কার|শার্ট|ব্যাগ|মেডেল/i, decor: /sound|banner|decor|stage|flower|light|photo|video|camera|সাউন্ড|ব্যানার|মঞ্চ|ফুল|আলো|ক্যামেরা|ভিডিও|সাজ/i, travel: /\bbus\b|transport|fuel|\bcar\b|cng|rickshaw|travel|courier|বাস|গাড়ি|যাতায়াত|তেল|রিকশা|কুরিয়ার/i,
  sponsor: /sponsor|company|\bltd\b|advert|স্পনসর|বিজ্ঞাপন|কোম্পানি/i, gift: /donat|\bfund\b|অনুদান|দান|তহবিল/i,
};
/** The group a cost or income probably belongs to, from its words. */
export function lineFor(what: string, kind: 'in' | 'out', budget: BudgetLine[]) {
  const mine = budget.filter(b => b.kind === kind), text = what.normalize('NFC').toLowerCase();
  return (mine.find(b => WORDS[b.id]?.test(text)) ?? mine.find(b => [b.label.en, b.label.bn].some(w => w && text.includes(w.toLowerCase()))) ?? mine.at(-1))?.id ?? '';
}

/** What an event of an earlier version does not have yet. */
export const firstPlans = (): Pick<EventData, 'plan' | 'todo' | 'budget' | 'expected' | 'page' | 'look'> => ({ plan: [], todo: [], budget: BUDGET, expected: 0, page: { code: '', on: false }, look: '' });
/** The look that suits an event, until somebody chooses another one. */
export const lookFor = (title: Bi) => ({ reunion: 'plan-party', rover: 'plan-camp', festival: 'plan-festive', tech: 'plan-night' } as Record<string, string>)[kindFor(title)?.id ?? ''] ?? 'plan-hall';
