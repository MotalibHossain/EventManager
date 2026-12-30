import type { Bi, Lang } from '@/cards/types';
import { pathOf } from './link';
import { bi, dateParts, digits, mobile, say, timeText } from './text';
import type { EventData, Person } from './types';

// The words of an invitation. {{name}} and the other marks are filled in for each person.

export const INVITE: Bi = bi(
  'Dear {{name}},\n\nYou are warmly invited to {{event}} on {{date}} at {{time}}.\nVenue: {{venue}}\n\nPlease let us know here whether you can attend:\n{{link}}\n\n{{club}}',
  'প্রিয় {{name}},\n\n{{event}} অনুষ্ঠানে আপনাকে আন্তরিক আমন্ত্রণ।\nতারিখ: {{date}}, {{time}}\nস্থান: {{venue}}\n\nআসতে পারবেন কি না, এখানে জানান:\n{{link}}\n\n{{club}}',
);
/** What can stand in the text, with its name for the buttons. */
export const MARKS: [string, Bi][] = [['name', bi('Name', 'নাম')], ['event', bi('Event', 'অনুষ্ঠান')], ['date', bi('Date', 'তারিখ')], ['time', bi('Time', 'সময়')], ['venue', bi('Venue', 'স্থান')], ['link', bi('Link to answer', 'জানানোর লিংক')], ['club', bi('Organisation', 'সংগঠন')]];

export const nameOf = (p: Pick<Person, 'data'>, lang: Lang) => (lang === 'bn' ? p.data.name_bn || p.data.name : p.data.name || p.data.name_bn) || '';
export const inviteLink = (site: string, e: EventData, p: Pick<Person, 'code'>, lang: Lang) => `${site}${pathOf(e, 'i', p.code, site)}?l=${lang}`;

/** The message for one person. A line whose details are not known yet, such as an empty venue, is left out. */
export function inviteText(e: EventData, p: Pick<Person, 'data' | 'code'>, lang: Lang, site: string, text = e.invite?.[lang] || INVITE[lang], link = inviteLink(site, e, p, lang)) {
  const values: Record<string, string> = {
    name: nameOf(p, lang), event: say(e.title, lang), date: say(dateParts(e.date)?.full, lang).replace(/\u00a0/g, ' '), time: say(timeText(e.time), lang), venue: say(e.venue, lang), link, club: say(e.org, lang) || say(e.orgShort, lang),
  };
  const known = (k: string) => Boolean(values[k]);
  return text.split('\n').flatMap(line => {
    const marks = [...line.matchAll(/\{\{\s*(\w+)\s*\}\}/g)].map(m => m[1]);
    if (marks.length && !marks.some(known)) return [];
    // " at {{time}}" and ", {{time}}" go together with the time, when there is none.
    const clean = line.replace(/(?:,| at| on)?\s*\{\{\s*(\w+)\s*\}\}/g, (all, k: string) => (known(k) || !(k in values) ? all : ''));
    return [clean.replace(/\{\{\s*(\w+)\s*\}\}/g, (all, k: string) => values[k] ?? all).replace(/:,\s*/, ': ')];
  }).join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

/** A number the way WhatsApp wants it: with the country and without a plus. Numbers without a country are from Bangladesh. */
export function international(raw: string) {
  const typed = digits(raw ?? '').en.trim(), n = mobile(typed).replace(/\D/g, '');
  if (typed.startsWith('+') || typed.startsWith('00')) return typed.replace(/\D/g, '').replace(/^00/, '');
  return /^01\d{9}$/.test(n) ? `88${n}` : n.length > 10 && !n.startsWith('0') ? n : '';
}
export const whatsApp = (raw: string, text: string) => `https://wa.me/${international(raw)}?text=${encodeURIComponent(text)}`;
