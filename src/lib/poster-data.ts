import type { Bi, CardData, Lang, PlanRow } from '@/cards/types';
import { cardData, samplePerson } from './card-data';
import { bi } from './text';
import type { EventData, Person, Settings } from './types';

/** What a picture for sharing says: the event as on a card, with a heading, a list and a line at the bottom of its own. */
export function posterData(e: EventData, s: Settings, site: string, lang: Lang, o: { heading: Bi; rows?: PlanRow[]; foot?: Bi; reason?: Bi; page?: string; person?: Person }): CardData {
  const d = cardData(o.person ?? samplePerson(e), e, s, site);
  return { ...d, lang, plan: o.rows ?? [], qr: o.page ?? '', values: { ...d.values, heading: o.heading, foot: o.foot ?? e.org, reason: o.reason ?? bi(), page: bi(o.page, o.page) } };
}
