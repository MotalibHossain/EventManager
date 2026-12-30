import type { Bi, PlanRow } from '@/cards/types';
import { bi, money as taka, toLatinDigits } from './text';
import type { BudgetLine, EventData, MoneyItem, Person } from './types';

/** "৳ ১২,৫০০" to 12500. */
export const amountOf = (s: string | undefined) => Number(toLatinDigits(String(s ?? '')).replace(/[^\d.]/g, '')) || 0;
export const personsOf = (p: Person) => Math.max(1, amountOf(p.data.persons));
/** What one person has paid and still owes. Pass types marked as free owe nothing. */
export function feeOf(p: Person, e: EventData) {
  const paid = amountOf(p.data.paid), free = Boolean(e.passTypes.find(x => x.id === p.data.pass)?.free), owed = free ? 0 : personsOf(p) * (e.fee || 0);
  return { paid, owed, free, due: Math.max(0, owed - paid) };
}

export type Line = { line: BudgetLine; plan: number; done: number; open: number; /** What it will come to: the plan, or more when more was already spent. */ expect: number };
/** All sums of an event, worked out in one place. */
export function accounts(e: EventData, people: Person[], items: MoneyItem[]) {
  const sum = (list: MoneyItem[]) => list.reduce((n, x) => n + (x.amount || 0), 0), of = (kind: 'in' | 'out', paid: boolean) => items.filter(x => x.kind === kind && x.paid === paid);
  const fees = people.map(p => ({ p, ...feeOf(p, e) })), feesIn = fees.reduce((n, x) => n + x.paid, 0), feesDue = fees.reduce((n, x) => n + x.due, 0), heads = people.reduce((n, p) => n + personsOf(p), 0), planned = e.expected || heads;
  // Those who pay nothing still eat, so the others share the costs.
  const guests = fees.reduce((n, x) => n + (x.free ? personsOf(x.p) : 0), 0), payers = Math.max(0, planned - guests);
  const lines: Line[] = e.budget.map(line => { const mine = items.filter(x => x.kind === line.kind && x.line === line.id), plan = line.each ? line.plan * planned : line.plan, done = sum(mine.filter(x => x.paid)), open = sum(mine.filter(x => !x.paid)); return { line, plan, done, open, expect: Math.max(plan, done + open) }; });
  // Entries whose group was removed later are still counted.
  const known = new Set(e.budget.map(x => x.id)), stray = items.filter(x => !known.has(x.line));
  const came = feesIn + sum(of('in', true)), went = sum(of('out', true)), toGet = feesDue + sum(of('in', false)), toPay = sum(of('out', false));
  const total = (kind: 'in' | 'out') => lines.filter(x => x.line.kind === kind).reduce((n, x) => n + x.expect, 0) + sum(stray.filter(x => x.kind === kind)), cost = total('out'), other = total('in');
  const over = cost - lines.filter(x => x.line.kind === 'out').reduce((n, x) => n + x.plan, 0);
  return { fees, feesIn, feesDue, heads, planned, lines, stray, came, went, left: came - went, toGet, toPay, end: came - went + toGet - toPay, cost, over, other, guests, payers, need: payers ? Math.ceil(Math.max(0, cost - other) / payers) : 0 };
}
export type Accounts = ReturnType<typeof accounts>;

/** The accounts as a short list, for a picture or a message to all members. */
export function accountRows(a: Accounts): PlanRow[] {
  const row = (text: Bi, n: number, more: Partial<PlanRow> = {}): PlanRow => ({ lead: bi(), text, end: taka(n), ...more }), side = (kind: 'in' | 'out') => a.lines.filter(x => x.line.kind === kind && x.done).map(x => row(x.line.label, x.done));
  const lost = (kind: 'in' | 'out') => a.stray.filter(x => x.kind === kind && x.paid).reduce((n, x) => n + x.amount, 0);
  return [
    { lead: bi(), text: bi('Income', 'আয়'), head: true }, ...(a.feesIn ? [row(bi('Registration fees', 'নিবন্ধন ফি'), a.feesIn)] : []), ...side('in'), ...(lost('in') ? [row(bi('Other income', 'অন্যান্য আয়'), lost('in'))] : []), row(bi('Total income', 'মোট আয়'), a.came, { strong: true }),
    { lead: bi(), text: bi('Costs', 'খরচ'), head: true }, ...side('out'), ...(lost('out') ? [row(bi('Other costs', 'অন্যান্য খরচ'), lost('out'))] : []), row(bi('Total costs', 'মোট খরচ'), a.went, { strong: true }),
    { lead: bi(), text: a.left < 0 ? bi('Short by', 'ঘাটতি') : bi('Left in hand', 'হাতে আছে'), head: true }, row(a.left < 0 ? bi('More was spent than came in', 'আয়ের চেয়ে বেশি খরচ হয়েছে') : bi('After all paid costs', 'সব পরিশোধিত খরচের পর'), Math.abs(a.left), { strong: true }),
  ];
}
