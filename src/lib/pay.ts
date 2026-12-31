import { bi, toLatinDigits } from './text';
import type { EventData, FormDesign, PaymentMethod } from './types';

// Paying by hand on the registration form: who asks for it, and what the least amount is. The app and the Worker share these rules.

/** What every event starts with, until the committee changes the list. An empty list was emptied on purpose. */
export const FIRST_WAYS: PaymentMethod[] = [
  { id: 'cash', name: bi('Cash', 'নগদ'), details: bi(), instructions: bi(), cash: true }, { id: 'bkash', name: bi('bKash', 'বিকাশ'), details: bi(), instructions: bi() },
  { id: 'rocket', name: bi('Rocket', 'রকেট'), details: bi(), instructions: bi() }, { id: 'bank', name: bi('Bank Transfer', 'ব্যাংক ট্রান্সফার'), details: bi(), instructions: bi() },
];
/** The methods that can be chosen: those with a name. */
export const waysOf = (e: Pick<EventData, 'paymentMethods'>): PaymentMethod[] => (Array.isArray(e.paymentMethods) ? e.paymentMethods : FIRST_WAYS).filter(m => typeof m?.id === 'string' && Boolean((m.name?.en || m.name?.bn || '').trim()));
/** Methods that members send money to, but whose number or account is not written yet. */
export const unfinished = (e: Pick<EventData, 'paymentMethods'>) => waysOf(e).filter(m => !m.cash && ![m.details, m.instructions].some(x => (x?.en || x?.bn || '').trim()));
/** Every form of an event with a fee asks for the payment, unless that was turned off for the form. */
export const paysHere = (e: Pick<EventData, 'paymentMethods' | 'fee'>, d: Pick<FormDesign, 'pay'>) => d.pay && Number(e.fee) > 0 && waysOf(e).length > 0;
const round = (n: number) => Math.round(n * 100) / 100;
export const leastOf = (persons: number, fee: number) => round(Math.max(1, persons) * fee);
export const extraOf = (amount: number, persons: number, fee: number) => Math.max(0, round(amount - leastOf(persons, fee)));
export const MOST_PAID = 10_000_000;
/** "১,৫০০" to 1500. Null when it is not an amount somebody can have paid. */
export function amountTyped(s: string): number | null {
  const v = toLatinDigits(s).replace(/[৳,\s]/g, ''), n = /^\d{1,8}(\.\d{1,2})?$/.test(v) ? Number(v) : 0;
  return n > 0 && n <= MOST_PAID ? n : null;
}
