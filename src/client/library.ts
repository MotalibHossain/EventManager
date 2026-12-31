import { BUILTIN } from '@/cards/designs';
import { kindOf } from '@/cards/kinds';
import { PRINT_DEFAULTS, type Design, type PrintSettings } from '@/cards/types';
import type { Bundle, Home } from '@/lib/api';
import { DEFAULT_SETTINGS } from '@/lib/defaults';
import { firstPlans } from '@/lib/plans';
import type { EventBundle, EventData, EventRow, Settings } from '@/lib/types';

// The database holds only what an organisation has changed. Here it is laid over the first values and the original designs.

export type EventItem = EventRow & { people: number; out: number; made: number; printed: number; design: Design };

export const settingsOf = (saved: Partial<Settings>): Settings => ({ ...DEFAULT_SETTINGS, ...saved });
/** The original designs, with edited ones in their place and the organisation's own ones after them. */
export function libraryOf(saved: Design[]): Design[] {
  const byId = new Map(saved.map(d => [d.id, d]));
  return [...BUILTIN.map(d => byId.get(d.id) ?? d), ...saved.filter(d => !BUILTIN.some(b => b.id === d.id))];
}
/** Cards of older events touched each other on the sheet. They get the usual gap too, unless somebody has chosen the 0 since. */
const apart = (p: PrintSettings | undefined): PrintSettings => (!p ? PRINT_DEFAULTS : p.gap === 0 && !p.spaced ? { ...p, gap: PRINT_DEFAULTS.gap, spaced: true } : p);
/** Events of the first version kept their type as one word of a fixed list, or do not have a programme yet. */
const whole = (data: EventData & { kind?: string }): EventData => ({ ...firstPlans(), ...data, print: apart(data.print), type: data.type ?? kindOf(data.kind)?.label ?? { en: '', bn: '' } });

export function homeOf(h: Home) {
  const designs = libraryOf(h.designs);
  return {
    designs, settings: settingsOf(h.settings), edited: h.designs.map(d => d.id),
    events: h.events.map(({ face, ...e }): EventItem => ({ ...e, data: whole(e.data), design: h.faces[face] ?? designs.find(d => d.id === e.designId) ?? designs[0] })),
  };
}
export function bundleOf(b: Bundle): EventBundle {
  const library = libraryOf(b.designs), mine = new Map(b.own.map(d => [d.id, d]));
  return {
    event: { ...b.event, data: whole(b.event.data) }, people: b.people, money: b.money, settings: settingsOf(b.settings),
    designs: [...library.map(d => mine.get(d.id) ?? d), ...b.own.filter(d => !library.some(l => l.id === d.id))],
    paymentSubmissions: b.paymentSubmissions ?? [],
  };
}
