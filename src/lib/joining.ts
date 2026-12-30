import { bi } from './text';
import type { Person, PersonData } from './types';

// A list often holds all members, but not all of them take part in this event. Whoever does not stays in the list and is left
// out everywhere else: no card, no invitation, no fee. It is kept with the details of the person; nothing written = takes part.

export const joins = (p: Pick<Person, 'data'>) => p.data.takesPart !== 'no';
export const TAKES = { yes: bi('Participating', 'অংশ নিচ্ছেন'), no: bi('Not participating', 'অংশ নিচ্ছেন না') };

const YES = /^(yes|y|true|✓|✔|participa(te|tes|ting|ted|nt)|attend(s|ing)?|going|coming|join(s|ing|ed)?|confirmed|registered|present|will (come|attend|join|participate)|হ্যাঁ|হ্যা|জি|অংশগ্রহণকারী|অংশ নিচ্ছেন|অংশ নেবেন|অংশগ্রহণ কর(ছেন|বেন)|আসবেন|উপস্থিত)$/i;
const NO = /^(no|n|false|✗|✘|×|x|not? .+|non[- ]?participa\w*|absent|cancel(l?ed)?|declined|will not .+|won'?t .+|can ?not .+|can'?t .+|না|অংশ নিচ্ছেন না|অংশ নেবেন না|অংশগ্রহণ কর(ছেন|বেন) না|আসবেন না|অনুপস্থিত)$/i;
/** What a cell of a sheet says about taking part. Null when it speaks of something else. */
export function takesOf(text: string): 'yes' | 'no' | null {
  const s = text.normalize('NFC').replace(/\s+/g, ' ').trim();
  return new RegExp(NO.source.normalize('NFC'), 'i').test(s) ? 'no' : new RegExp(YES.source.normalize('NFC'), 'i').test(s) ? 'yes' : null;
}

/** Marks of the program itself. They are not details of the person, so a search does not look at them. */
const OWN = new Set(['takesPart', 'viaForm']);
export const saysText = (d: PersonData, q: string) => Object.entries(d).some(([k, v]) => !OWN.has(k) && v?.toLowerCase().includes(q));
