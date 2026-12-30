import { joins } from '@/lib/joining';
import { timeText } from '@/lib/text';
import type { Person } from '@/lib/types';
import { useApp } from './app';
import { Icon } from './icons';

export type Status = 'none' | 'made' | 'printed' | 'changed';
/** Where a card stands. "changed" means the printed card no longer matches the list. */
export const statusOf = (p: Person): Status => (p.printedAt ? (p.updatedAt > p.printedAt ? 'changed' : 'printed') : p.madeAt ? 'made' : 'none');

/** The time in Bangladesh, six hours ahead of UTC all year. */
const timeHere = (iso: string) => timeText(new Date(Date.parse(iso) + 6 * 36e5).toISOString().slice(11, 16));

export function StatusTag({ p }: { p: Person }) {
  const { t, say } = useApp(), s = statusOf(p);
  if (!joins(p)) return <span className="tag bg-ground text-soft">{t('No card', 'কার্ড নেই')}</span>;
  // Once somebody has come through the gate, that is what everybody wants to know.
  if (p.arrivedAt) return <span className="tag bg-aqua-wash text-[#0a5c55]" title={t('Arrived', 'উপস্থিত')}><Icon name="check" size={13} />{say(timeHere(p.arrivedAt))}</span>;
  const look = { none: ['bg-ground text-soft', t('Not made', 'তৈরি হয়নি')], made: ['bg-blue-wash text-blue-deep', t('Ready', 'তৈরি')], printed: ['bg-green-wash text-green', t('Printed', 'প্রিন্ট হয়েছে')], changed: ['bg-amber-wash text-amber', t('Print again', 'আবার প্রিন্ট')] }[s];
  return <span className={`tag ${look[0]}`} title={s === 'changed' ? t('The details changed after this card was printed', 'কার্ড প্রিন্টের পর তথ্য বদলেছে') : undefined}>{look[1]}</span>;
}
