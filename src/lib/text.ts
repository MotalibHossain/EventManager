import type { Bi, Lang, PlanRow } from '@/cards/types';
import type { Word } from './types';

export const BANGLA = /[\u0980-\u09ff]/;
export const bi = (en = '', bn = ''): Bi => ({ en, bn });

/** Which language a text is written in. Numbers and signs belong to both, so then it stays with `other`. */
export const langOfText = (s: string, other: Lang): Lang => (BANGLA.test(s) ? 'bn' : /[A-Za-z]/.test(s) ? 'en' : other);
/** A text that was typed over the one on the screen. Its letters say which language it is; written in another one, it replaces both. */
export const typedOver = (old: Bi, text: string, shown: Lang): Bi => { const l = langOfText(text, shown); return !text ? bi() : l === shown ? { ...old, [l]: text } : { ...bi(), [l]: text }; };

/** The text in this language, or in the other one when it has not been written yet. */
export const say = (b: Bi | undefined, lang: Lang) => (b ? b[lang] || b.en || b.bn : '');

const DIGITS = '০১২৩৪৫৬৭৮৯';
export const toBanglaDigits = (s: string) => s.replace(/\d/g, d => DIGITS[+d]);
export const toLatinDigits = (s: string) => s.replace(/[০-৯]/g, d => String(DIGITS.indexOf(d)));
/** A number, ID or phone in both languages. */
export const digits = (s: string | number): Bi => ({ en: toLatinDigits(String(s)), bn: toBanglaDigits(String(s)) });

const DAYS: Bi[] = [bi('Sunday', 'রবিবার'), bi('Monday', 'সোমবার'), bi('Tuesday', 'মঙ্গলবার'), bi('Wednesday', 'বুধবার'), bi('Thursday', 'বৃহস্পতিবার'), bi('Friday', 'শুক্রবার'), bi('Saturday', 'শনিবার')];
const MONTHS: Bi[] = [bi('January', 'জানুয়ারি'), bi('February', 'ফেব্রুয়ারি'), bi('March', 'মার্চ'), bi('April', 'এপ্রিল'), bi('May', 'মে'), bi('June', 'জুন'), bi('July', 'জুলাই'), bi('August', 'আগস্ট'), bi('September', 'সেপ্টেম্বর'), bi('October', 'অক্টোবর'), bi('November', 'নভেম্বর'), bi('December', 'ডিসেম্বর')];
const NB = '\u00a0'; // no-break space, so "8 January 2027" stays on one row

/** The parts of a date that cards and pages use. The date is plain text, so no time zone can move it by a day. */
export function dateParts(iso: string) {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return null;
  const month = MONTHS[m - 1], day = DAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  const short = bi(month.en.slice(0, 3), month.bn.length > 5 ? month.bn.slice(0, 4) : month.bn);
  const num = digits(d), two = digits(String(d).padStart(2, '0')), year = digits(y);
  const join = (mo: Bi, n: Bi): Bi => bi(`${n.en}${NB}${mo.en}${NB}${year.en}`, `${n.bn}${NB}${mo.bn}${NB}${year.bn}`);
  const plain = join(month, num);
  return { day, month, mon: short, d: two, y: year, plain, short: join(short, two), full: bi(`${day.en} ${plain.en}`, `${day.bn}, ${plain.bn}`) };
}

export function timeText(hhmm: string): Bi {
  const [h, m] = hhmm.split(':').map(Number);
  if (!hhmm || Number.isNaN(h)) return bi();
  const h12 = h % 12 || 12, mm = String(m || 0).padStart(2, '0');
  const part = h < 4 ? 'রাত' : h < 6 ? 'ভোর' : h < 12 ? 'সকাল' : h < 15 ? 'দুপুর' : h < 18 ? 'বিকেল' : h < 20 ? 'সন্ধ্যা' : 'রাত';
  return bi(`${h12}:${mm}${NB}${h < 12 ? 'AM' : 'PM'}`, `${part}${NB}${toBanglaDigits(`${h12}:${mm}`)}`);
}

export const money = (n: number | string): Bi => {
  const v = Number(String(n).replace(/[^\d.-]/g, ''));
  if (!Number.isFinite(v) || String(n).trim() === '') return bi();
  const s = '৳' + v.toLocaleString('en-IN');
  return bi(s, toBanglaDigits(s));
};

/** Bangladesh mobile numbers in one form: 01XXXXXXXXX. Anything else is left as typed. */
export function mobile(raw: string) {
  const s = toLatinDigits(raw).trim(), n = s.replace(/\D/g, '').replace(/^(00)?88(?=01\d{9}$)/, '');
  return /^1[3-9]\d{8}$/.test(n) ? '0' + n : /^01[3-9]\d{8}$/.test(n) ? n : s;
}
export const isMobile = (s: string) => /^01[3-9]\d{8}$/.test(s);

// ---- Same word, many spellings ----

// NFC: some keyboards write য় and ড় as one sign, others as two. This makes them equal.
const NOISE = new RegExp('\\b(technology|engineering|engg?|department|dept|district|zilla|zila)\\b|টেকনোলজি|ইঞ্জিনিয়ারিং|বিভাগ|জেলা'.normalize('NFC'), 'gi');
const core = (s: string) => s.normalize('NFC').toLowerCase().replace(NOISE, ' ').replace(/[^a-z\u0980-\u09ff0-9]/g, '');

function distance(a: string, b: string) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}

/** Find the listed word a person meant: "Electical", "CIVIL " and "সিভিল ইঞ্জিনিয়ারিং" all find their department. */
export function findWord(raw: string, words: Word[]): Word | null {
  const s = core(raw);
  if (!s) return null;
  const forms = (w: Word) => [w.en, w.bn, ...(w.also ?? [])].map(core).filter(Boolean);
  const exact = words.find(w => forms(w).includes(s));
  if (exact) return exact;
  // "Station Road, Natore": the last part names the district.
  const last = core(raw.split(',').at(-1) ?? '');
  if (last && last !== s) { const w = words.find(x => forms(x).includes(last)); if (w) return w; }
  const allowed = s.length >= 9 ? 2 : s.length >= 5 ? 1 : 0;
  if (!allowed) return null;
  const near = words.map(w => ({ w, d: Math.min(...forms(w).map(f => distance(s, f))) })).sort((a, b) => a.d - b.d);
  return near[0]?.d <= allowed && near[0].d < (near[1]?.d ?? 99) ? near[0].w : null;
}

/** "MD KARIM UDDIN" to "Md. Karim Uddin". Names typed normally are not touched. */
export function tidyName(raw: string) {
  const s = raw.normalize('NFC').replace(/\s+/g, ' ').trim(), letters = s.replace(/[^A-Za-z]/g, '');
  if (BANGLA.test(s) || letters.length < 4) return s;
  const shout = letters === letters.toUpperCase() || letters === letters.toLowerCase();
  const out = shout ? s.toLowerCase().replace(/(^|[\s.\-(])([a-z])/g, (_, a, b) => a + b.toUpperCase()) : s;
  return out.replace(/^(md|mst|mrs|mr|dr|engr|prof)\.?\s*(?=[A-Z])/i, (_, t: string) => t[0].toUpperCase() + t.slice(1).toLowerCase() + '. ');
}

// ---- Messages ----

/** The list as a message. *Stars* make bold letters in WhatsApp. */
export function asText(head: string[], rows: PlanRow[], tail: string[], lang: Lang) {
  const line = (r: PlanRow) => (r.head ? `\n*${say(r.text, lang)}*` : [say(r.lead, lang) && `${say(r.lead, lang)}: `, r.strong ? `*${say(r.text, lang)}*` : say(r.text, lang), say(r.note, lang) && ` (${say(r.note, lang)})`, say(r.end, lang) && `: ${say(r.end, lang)}`].filter(Boolean).join(''));
  return [...head.filter(Boolean), '', ...rows.map(line), ...(tail.some(Boolean) ? ['', ...tail.filter(Boolean)] : [])].join('\n').replace(/\n{3,}/g, '\n\n').replace(/\u00a0/g, ' ').trim();
}

/** The date in Bangladesh, whatever clock the computer shows. */
export const today = () => new Date(Date.now() + 6 * 36e5).toISOString().slice(0, 10);
