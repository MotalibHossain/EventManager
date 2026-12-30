import type { Bi, PlanRow } from '@/cards/types';
import { bi, dateParts, digits, timeText, toBanglaDigits } from './text';
import type { EventData } from './types';

/** The programme as members see it: in order of time, with a heading for each day when there is more than one. */
export function planRows(e: Pick<EventData, 'plan' | 'date'>): PlanRow[] {
  const items = [...(e.plan ?? [])].filter(x => !x.hide && (x.title.en || x.title.bn)).sort((a, b) => a.day - b.day || (a.at || '99').localeCompare(b.at || '99')), days = [...new Set(items.map(x => x.day))];
  return days.flatMap(day => [
    ...(days.length > 1 ? [{ lead: bi(), text: dayName(e.date, day), head: true }] : []),
    ...items.filter(x => x.day === day).map(x => ({ lead: timeText(x.at), text: x.title, note: x.place })),
  ]);
}
/** "Day 2, Saturday 9 January" */
export function dayName(date: string, day: number): Bi {
  const d = date ? dateParts(new Date(Date.parse(date) + day * 864e5).toISOString().slice(0, 10)) : null;
  const n = digits(Number(d?.d.en));
  return bi(`Day ${day + 1}${d ? `, ${d.day.en} ${n.en} ${d.month.en}` : ''}`, `${toBanglaDigits(String(day + 1))}ম দিন`.replace('২ম', '২য়').replace('৩ম', '৩য়').replace('৪ম', '৪র্থ') + (d ? `, ${d.day.bn} ${n.bn} ${d.month.bn}` : ''));
}
