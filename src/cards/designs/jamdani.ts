import { poly } from '../path';
import type { Pt } from '../path';
import type { Design } from '../types';
import { art, bars, bi, box, logo, lost, photo, qr, rows, signs, t, text, v } from './kit';
import { jamdaniFlower } from './ornaments';

// The diamonds of a jamdani sari, each with its flower. The photo sits in the largest one.
const S = 9.6; // half of a diamond
const at = (col: number, row: number): Pt => [27 + col * S, 27.6 + row * S];
const diamond = ([x, y]: Pt, r: number) => poly([[x, y - r], [x + r, y], [x, y + r], [x - r, y]]);
/** A diamond with soft corners, in a box of its own. */
const soft = (w: number, r: number) => { const h = w / 2, a = r * 0.72; return `M${h - a} ${a}Q${h} ${-r * 0.1} ${h + a} ${a}L${w - a} ${h - a}Q${w + r * 0.1} ${h} ${w - a} ${h + a}L${h + a} ${w - a}Q${h} ${w + r * 0.1} ${h - a} ${w - a}L${a} ${h + a}Q${-r * 0.1} ${h} ${a} ${h - a}Z`; };
const cells = (rows: [number, number]) => { const out: [Pt, number][] = []; for (let r = rows[0]; r <= rows[1]; r++) for (let c = -4; c <= 4; c++) if ((r + c) % 2 === 0) out.push([at(c, r), (Math.abs(r * 2 + c * 3) + 7) % 3]); return out; };
const cloth = (id: string, rows: [number, number]) => { const all = cells(rows); return [
  ...[0, 1, 2].map(k => art(`${id}-${k}`, all.filter(x => x[1] === k).map(x => diamond(x[0], S - 0.62)).join(''), { fill: ['c1', 'c2', 'c3'][k], name: bi('Diamonds', 'বরফি') })),
  art(`${id}-flowers`, all.map(x => jamdaniFlower(x[0][0], x[0][1], S * 0.6)).join(''), { fill: 'thread', opacity: 0.85, name: bi('Jamdani flowers', 'জামদানি ফুল') }),
]; };

export const jamdani: Design = {
  id: 'jamdani',
  name: bi('Jamdani', 'জামদানি'),
  note: bi('Diamonds and flowers of a jamdani sari', 'জামদানি শাড়ির বরফি ও ফুলের নকশা'),
  w: 54, h: 86, font: 'anek',
  colors: { c1: '#27337f', c2: '#4654a8', c3: '#7b88cf', thread: '#ffe9b0', paper: '#ffffff', ink: '#1b2144', soft: '#5b6078' },
  front: [
    box('paper', -3, -3, 60, 92, 'paper', { bleed: true, name: bi('Background', 'পটভূমি') }),
    ...cloth('cloth', [-4, 1]),
    { ...box('frame', 5.4, 6, 43.2, 43.2, 'paper', { name: bi('White frame', 'সাদা ফ্রেম') }), kind: 'path', d: soft(43.2, 6.6), box: [43.2, 43.2] },
    photo('photo', 8.2, 8.8, 37.6, 37.6, { mask: 'path', d: soft(37.6, 6), box: [37.6, 37.6], fill: 'c3+58', figure: 'c2+6' }),
    logo('logo', 42.4, 3.4, 8.6),
    text('who', 3.6, 50.4, 46.8, 13.4, [v('{{name}}', 6.2, 'ink', { weight: 800, width: 87.5, max: 2, second: 0.72, leading: 1.02 }), v('{{department}}, {{year}}', 2.9, 'soft', { weight: 500, gap: 0.3 })], { align: 'center', valign: 'middle' }),
    box('pass-band', 4, 65.4, 19.6, 5.6, 'pass', { radius: 2.8, name: bi('Pass type label', 'পাসের ধরন') }),
    text('pass', 5.2, 65.4, 17.2, 5.6, [v('{{pass}}', 3.1, 'onpass', { weight: 700 })], { align: 'center', valign: 'middle' }),
    text('sl', 4, 72.6, 19.6, 8, [t('SL {{sl}}', 'ক্রম {{sl}}', 3.2, 'c1', { weight: 700 }), t('Blood {{blood}}', 'রক্ত {{blood}}', 2.6, 'soft', { weight: 600, showIf: 'blood', gap: 0.2 })], { align: 'center', valign: 'middle' }),
    bars('bars', 26.6, 65.4, 23.4, 15, 'ink'),
  ],
  back: [
    box('paper', -3, -3, 60, 92, 'paper', { bleed: true, name: bi('Background', 'পটভূমি') }),
    ...cloth('cloth', [4, 7]),
    text('event', 4, 4, 46, 9.6, [v('{{event}}', 4.4, 'c1', { weight: 800, max: 2, second: 0.74, leading: 1.06 })], { align: 'center', valign: 'middle' }),
    rows('plan', 6, 15, 42, 15.4, { fields: ['date', 'time', 'venue', 'persons', 'paid'], layout: 'side', labelWidth: 13, gap: 0.5, valign: 'middle', label: { size: 2.4, weight: 500, color: 'soft' }, value: { size: 2.8, weight: 700, color: 'ink', max: 2, leading: 1.08 } }),
    ...signs(4, 31, 46, 13.6, 'ink', 2.2),
    art('frame', 'M27 46.6L50 67L27 87.4L4 67Z', { fill: 'paper', name: bi('White frame', 'সাদা ফ্রেম') }),
    qr('qr', 19.4, 58, 15.2, 'ink'),
    lost(4, 45.4, 46, 10, 'ink', 'soft'),
    text('site', 14, 74.4, 26, 4, [v('{{site}}', 2.3, 'soft', { weight: 600 })], { align: 'center', valign: 'middle' }),
  ],
};
