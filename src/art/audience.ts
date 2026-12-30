import { markup } from './draw';
import { guest, mono, type Seat } from './scenes';

const TINTS = ['#124a85', '#1a5794', '#0f4479'];
/** The rows of an audience. Every person is drawn once and then used wherever somebody like that sits. */
export function audience(list: Seat[], prefix = 'g') {
  const used = new Map<string, string>();
  for (const s of list) { const id = `${prefix}${s.who}${s.far ? 'f' : ''}`; if (!used.has(id)) used.set(id, `<g id="${id}">${markup(s.far ? mono(guest(s.who), 'currentColor') : guest(s.who))}</g>`); }
  return `<defs>${[...used.values()].join('')}</defs>${list.map((s, i) => `<g transform="translate(${s.x} ${s.y}) scale(${s.flip ? -s.s : s.s} ${s.s})"${s.far ? ` color="${TINTS[i % 3]}"` : ''}><g class="g" style="--n:${i % 7}"><use href="#${prefix}${s.who}${s.far ? 'f' : ''}"/></g></g>`).join('')}`;
}
