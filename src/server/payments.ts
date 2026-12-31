import { amountTyped, leastOf, waysOf } from '@/lib/pay';
import { toLatinDigits, today } from '@/lib/text';
import type { EventData, PaymentSubmission } from '@/lib/types';
import { json, newId, now, type Env } from './env';
import { toPayment, type PaymentRow } from './events';
import { MOST_FILE, proofKind, saveProof } from './files';

// What somebody without an account says about a payment made by hand. Nothing here is taken as true: the committee looks at it
// under Money. The boxes: src/components/guest/PayBox.tsx.

type Place = { space: string; event: string };
type Said = { method: string; ref: string; amount: number; date: string; persons: number; fee: number; proof: { bytes: ArrayBuffer; mime: string } | null };

/** What was typed about the payment. Adds what is not right to `wrong`, and what goes back into the boxes to `typed`. */
export async function saidOf(form: FormData, e: EventData, persons: number, fee: number, typed: Record<string, string>, wrong: string[]): Promise<Said> {
  const word = (key: string, most: number) => { const v = form.get(key); return (typed[key] = (typeof v === 'string' ? v : '').normalize('NFC').replace(/[\u0000-\u001f\u007f\u200b\u202a-\u202e\u2066-\u2069\ufeff]+/g, ' ').trim().slice(0, most)); };
  const way = waysOf(e).find(m => m.id === word('pay-method', 80)), ref = word('pay-ref', 80), amount = amountTyped(word('pay-amount', 20)), date = toLatinDigits(word('pay-date', 10)), file = form.get('pay-proof') as unknown;
  if (!way) wrong.push('pay-method');
  if (way && !way.cash && !ref) wrong.push('pay-ref');
  if (amount === null || amount < leastOf(persons, fee)) wrong.push('pay-amount');
  if (date && !(/^\d{4}-\d\d-\d\d$/.test(date) && !Number.isNaN(Date.parse(date)) && date <= today())) wrong.push('pay-date');
  let proof: Said['proof'] = null;
  if (file instanceof Blob && file.size > 0) {
    const bytes = file.size <= MOST_FILE ? await file.arrayBuffer() : null, mime = bytes && proofKind(new Uint8Array(bytes));
    if (bytes && mime) proof = { bytes, mime }; else wrong.push('pay-proof');
  }
  return { method: (way?.name.en || way?.name.bn || '').trim(), ref: way?.cash ? '' : ref, amount: amount ?? 0, date, persons, fee, proof };
}

const dataOf = (s: Said) => json({ method: s.method, transaction_id: s.ref, amount: s.amount, date: s.date, note: '', persons: s.persons, fee: s.fee, pdf: s.proof?.mime === 'application/pdf' });
/** Keep the picture first, so that no payment is written down without the proof that came with it. False when there is no room. */
export const keepProof = async (env: Env, f: Place, s: Said) => (s.proof ? ((await saveProof(env, f.space, s.proof.bytes, s.proof.mime)) ?? false) : null);

/** Write a payment down for a person. Pressing the button twice gives the same payment, not a second one. */
export async function addPayment(env: Env, f: Place, person: string, s: Said, file: string | null): Promise<string> {
  const t = now(), id = newId(), twin = `from payment_submissions where space_id = ?1 and event_id = ?2 and person_id = ?3 and status <> 'rejected' and json_extract(data, '$.method') = ?4 and json_extract(data, '$.transaction_id') = ?5 and json_extract(data, '$.amount') = ?6 and (?5 <> '' or status = 'pending')`, same = [f.space, f.event, person, s.method, s.ref, s.amount];
  const made = await env.DB.prepare(`insert into payment_submissions (space_id, event_id, id, person_id, data, proof_file, status, created_at, updated_at) select ?1, ?2, ?7, ?3, ?8, ?9, 'pending', ?10, ?10 where not exists (select 1 ${twin})`).bind(...same, id, dataOf(s), file, t).run();
  return made.meta.changes ? id : ((await env.DB.prepare(`select id ${twin} limit 1`).bind(...same).first<{ id: string }>())?.id ?? id);
}
/** The payment behind the private link that the sender got. */
export async function paymentOf(env: Env, f: Place, id: string): Promise<PaymentSubmission | null> {
  if (!/^\w{8,20}$/.test(id)) return null;
  const r = await env.DB.prepare('select * from payment_submissions where space_id = ? and event_id = ? and id = ?').bind(f.space, f.event, id).first<PaymentRow>();
  return r && toPayment(r);
}
/** A payment that was turned down, sent again with corrections. Only then may the sender change it. */
export const correctPayment = async (env: Env, f: Place, id: string, s: Said, file: string | null) => {
  await env.DB.prepare(`update payment_submissions set data = ?, proof_file = coalesce(?, proof_file), status = 'pending', reject_reason = null, updated_at = ? where space_id = ? and event_id = ? and id = ? and status = 'rejected'`).bind(dataOf(s), file, now(), f.space, f.event, id).run();
};
