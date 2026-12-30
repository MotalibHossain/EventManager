import { createEvent, importPeople, saveMoney } from '@/client/api';
import type { Design } from '@/cards/types';
import type { Result } from '@/lib/api';
import { newEvent } from '@/lib/defaults';
import { BUDGET, planFrom, READY, readyTasks } from '@/lib/plans';
import { bi, toBanglaDigits } from '@/lib/text';
import type { Settings } from '@/lib/types';

// A finished event to look around in. Everybody in it is made up, and the numbers cannot be called.

const PEOPLE: [string, string, string, string, string, string, string][] = [
  ['Sample Rahman', 'নমুনা রহমান', 'Computer', '2012', 'B+', 'committee', '1'], ['Farzana Akter', 'ফারজানা আক্তার', 'Electronics', '2015', 'O+', 'committee', '2'], ['Imran Kabir', 'ইমরান কবির', 'Civil', '2009', 'A+', 'member', '1'],
  ['Shirin Sultana', 'শিরিন সুলতানা', 'Power', '2018', 'AB+', 'member', '1'], ['Tareq Aziz', 'তারেক আজিজ', 'Mechanical', '2006', 'O-', 'speaker', '1'], ['Nadia Islam', 'নাদিয়া ইসলাম', 'Computer', '2020', 'A-', 'volunteer', '1'],
  ['Mahfuz Alam', 'মাহফুজ আলম', 'Electrical', '2011', 'B+', 'member', '3'], ['Ruma Khatun', 'রুমা খাতুন', 'Electronics', '2017', 'O+', 'volunteer', '1'], ['Sabbir Hossain', 'সাব্বির হোসেন', 'Computer', '2022', 'A+', 'participant', '1'],
  ['Lamia Chowdhury', 'লামিয়া চৌধুরী', 'Civil', '2019', 'B-', 'member', '2'], ['Anwar Parvez', 'আনোয়ার পারভেজ', 'Mechanical', '2003', 'O+', 'guest', '1'], ['Jesmin Ara', 'জেসমিন আরা', 'Power', '2014', 'AB-', 'member', '1'],
];
const FEE = 500;

export async function makeSample(settings: Settings, today: string, design: Design): Promise<Result<string>> {
  // The first Friday that is at least five weeks away: enough time for the to-do list to make sense.
  const day = new Date(Date.parse(today) + 35 * 864e5);
  day.setUTCDate(day.getUTCDate() + ((5 - day.getUTCDay() + 7) % 7));
  const date = day.toISOString().slice(0, 10), year = date.slice(0, 4), ready = READY.find(r => r.id === 'meeting')!, tasks = readyTasks(date, today);
  const made = await createEvent({
    ...newEvent(settings), title: bi(`Sample Reunion ${year}`, `নমুনা পুনর্মিলনী ${toBanglaDigits(year)}`), type: bi('Reunion', 'পুনর্মিলনী'), venue: bi('Community Hall, Dhaka', 'কমিউনিটি হল, ঢাকা'), date, time: '10:00', fee: FEE,
    plan: planFrom(ready, '10:00'), todo: tasks.map((x, i) => ({ ...x, done: i < 2 })), expected: 60,
    budget: BUDGET.map(b => ({ ...b, plan: ({ venue: 8000, food: 220, cards: 2400, gifts: 3500, decor: 4000, sponsor: 5000 } as Record<string, number>)[b.id] ?? 0 })),
  }, undefined, design);
  if (!made.ok) return made;
  const id = made.data, now = today;
  const people = await importPeople(id, PEOPLE.map(([name, name_bn, department, passed, blood, pass, persons], i) => ({ sl: i + 1, data: { name, name_bn, department, year: passed, blood, pass, persons, member_id: String(2601 + i * 7), mobile: '', paid: i % 5 === 3 ? '' : String(FEE * Number(persons)) } })));
  if (!people.ok) return people;
  const money = [['out', 'Advance for the hall', 3000, 'venue'], ['out', 'Banner', 1800, 'decor'], ['in', 'Sponsor', 5000, 'sponsor']] as const;
  for (const [kind, what, amount, line] of money) await saveMoney(id, null, { kind, what, amount, line, date: now, paid: true, who: '', method: '', note: '', receipt: null });
  return made;
}
