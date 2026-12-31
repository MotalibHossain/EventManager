import { toLatinDigits } from './text';
import type { EventData, FormDesign, PaymentMethod } from './types';

// Paying by hand on the registration form: who asks for it, and what the least amount is. The app and the Worker share these rules.

/** The methods that can be chosen: those with a name. */
export const waysOf = (e: Pick<EventData, 'paymentMethods'>): PaymentMethod[] => (Array.isArray(e.paymentMethods) ? e.paymentMethods : []).filter(m => typeof m?.id === 'string' && Boolean((m.name?.en || m.name?.bn || '').trim()));
/** The form asks for the payment when it shows the fee, there is one, and the committee has said how to pay it. */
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
