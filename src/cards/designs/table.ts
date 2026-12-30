import { ellipse, rect, turn } from '../path';
import type { Design } from '../types';
import { art, bi, box, disc, logo, lost, photo, qr, rows, signs, t, text, v } from './kit';

// A meeting seen from above: a round table with twelve chairs, one of them in the colour of the member's pass.
const chair = (cx: number, cy: number, r: number, deg: number) => turn(rect(cx - 2.7, cy - r - 2.6, 5.4, 4.6, 1.5), cx, cy, deg);
const back = (cx: number, cy: number, r: number, deg: number) => turn(rect(cx - 2.9, cy - r - 3.3, 5.8, 1.5, 0.75), cx, cy, deg);
const seats = (cx: number, cy: number, r: number, f: typeof chair) => Array.from({ length: 11 }, (_, i) => f(cx, cy, r, 30 * (i + 1))).join('');
const table = (cx: number, cy: number, r: number, own: string) => [
  art('chairs', seats(cx, cy, r + 2.6, chair), { fill: 'c2', name: bi('Chairs', 'চেয়ার') }),
  art('chair-backs', seats(cx, cy, r + 2.6, back), { fill: 'c2-22', name: bi('Chair backs', 'চেয়ারের পিঠ') }),
  art('own-chair', chair(cx, cy, r + 2.6, 0), { fill: own, name: bi('Coloured chair', 'রঙিন চেয়ার') }),
  art('own-back', back(cx, cy, r + 2.6, 0), { fill: `${own}-24`, name: bi('Coloured chair back', 'রঙিন চেয়ারের পিঠ') }),
  disc('table', cx, cy, r, 'c1', { name: bi('Table', 'টেবিল') }),
  art('table-edge', ellipse(cx, cy, r - 0.8), { stroke: 'c1+38', strokeWidth: 0.35, name: bi('Table edge', 'টেবিলের কিনারা') }),
];

export const table12: Design = {
  id: 'table',
  name: bi('Round table', 'গোলটেবিল'),
  note: bi('A meeting table from above, one chair in the pass colour', 'উপর থেকে দেখা সভার টেবিল, একটি চেয়ার পাসের রঙে'),
  w: 54, h: 86, font: 'hind',
  colors: { ground: '#ece7fb', c1: '#4a32b0', c2: '#a898ea', ink: '#1c1440', soft: '#544b7c', white: '#ffffff' },
  front: [
    box('ground', -3, -3, 60, 92, 'ground', { bleed: true, name: bi('Floor', 'মেঝে') }),
    logo('logo', 4, 3.8, 9.4),
    text('event', 15.4, 3.6, 35, 9.8, [v('{{event}}', 3.3, 'ink', { weight: 700, max: 2, second: 0.84, leading: 1.12 })], { valign: 'middle' }),
    ...table(27, 36.6, 14.6, 'pass'),
    photo('photo', 14.8, 24.4, 24.4, 24.4, { mask: 'ellipse', fill: 'c1+78', figure: 'c1+45' }),
    box('panel', -3, 57.6, 60, 32, 'c1', { bleed: true, name: bi('Violet panel', 'বেগুনি অংশ') }),
    text('who', 4, 58.6, 46, 14.6, [
      v('{{name}}', 5.4, 'white', { weight: 700, max: 2, second: 0.78, leading: 1.06 }),
      v('{{department}}, {{year}}', 3, 'c2+45', { weight: 500, gap: 0.3 }),
    ], { align: 'center', valign: 'middle' }),
    text('id', 4, 75, 23, 7.6, [v('{{member_id}}', 3.6, 'white', { weight: 700 }), t('SL {{sl}}', 'ক্রম {{sl}}', 3.6, 'white', { weight: 700, unless: 'member_id' })], { valign: 'middle' }),
    box('pass-band', 28, 75, 22.2, 7.6, 'pass', { radius: 1.6, stroke: 'white', strokeWidth: 0.4, name: bi('Pass type label', 'পাসের ধরন') }),
    text('pass', 29.4, 75, 19.4, 7.6, [v('{{pass}}', 3.3, 'onpass', { weight: 700 })], { align: 'center', valign: 'middle' }),
  ],
  back: [
    box('ground', -3, -3, 60, 92, 'ground', { bleed: true, name: bi('Floor', 'মেঝে') }),
    ...table(27, 23.4, 14.6, 'c1'),
    disc('cloth', 27, 23.4, 12.9, 'white', { name: bi('White table top', 'সাদা টেবিলের উপর') }),
    qr('qr', 18.4, 14.8, 17.2, 'ink'),
    rows('plan', 4, 44.6, 46, 14.6, { fields: ['date', 'time', 'venue', 'contact'], layout: 'side', labelWidth: 13, gap: 0.6, valign: 'middle', label: { size: 2.4, weight: 500, color: 'soft' }, value: { size: 2.7, weight: 700, color: 'ink', max: 2 } }),
    box('panel', 4, 60.4, 46, 13.6, 'white', { radius: 1.6, name: bi('Signature panel', 'স্বাক্ষরের ঘর') }),
    ...signs(4, 60.4, 46, 13.6, 'ink', 2.3),
    lost(4, 75, 46, 8.2, 'ink'),
  ],
};
