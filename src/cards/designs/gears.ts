import { cog, ellipse, polar } from '../path';
import type { Design } from '../types';
import { art, bi, box, disc, logo, lost, photo, qr, rows, signs, text, v } from './kit';

// Three gears turning together: the large one carries the photo, the small one the blood group.
const BIG = { x: 27, y: 36, r: 19.2 }, TEETH = 18, DEPTH = 2.4;
const mesh = (angle: number, r: number) => polar(BIG.x, BIG.y, BIG.r + r - DEPTH * 0.86, angle);
const [ax, ay] = mesh(-41, 8.4), [bx, by] = mesh(172, 10.4);
const holes = (cx: number, cy: number, r: number, size: number, n: number) => Array.from({ length: n }, (_, i) => ellipse(...polar(cx, cy, r, (360 / n) * i + 20), size)).join('');

export const gears: Design = {
  id: 'gears',
  name: bi('Gears', 'গিয়ার'),
  note: bi('Gears turning together, with the blood group in the small one', 'একসঙ্গে ঘোরা গিয়ার, ছোটটিতে রক্তের গ্রুপ'),
  w: 54, h: 86, font: 'baloo',
  colors: { c1: '#d8432b', c2: '#ffedd2', c3: '#f7ab25', c4: '#4a130b', white: '#ffffff' },
  front: [
    box('ground', -3, -3, 60, 92, 'c1', { bleed: true, name: bi('Background', 'পটভূমি') }),
    disc('logo-back', 9, 8.4, 5.1, 'white', { name: bi('Logo circle', 'লোগোর বৃত্ত') }),
    logo('logo', 4.5, 3.9, 9),
    text('event', 15.8, 3.4, 34.6, 7.8, [v('{{event}}', 3, 'white', { weight: 700, max: 2, second: 0.84, leading: 1.06 })], { valign: 'middle' }),
    art('gear-left', cog(bx, by, 10.4, 10, DEPTH, 172 + 180), { fill: 'c4', name: bi('Dark gear', 'গাঢ় গিয়ার') }),
    art('gear-left-holes', holes(bx, by, 5, 1.5, 5), { fill: 'c1', name: bi('Holes', 'ছিদ্র') }),
    art('gear', cog(BIG.x, BIG.y, BIG.r, TEETH, DEPTH, -41 + 10), { fill: 'c2', name: bi('Large gear', 'বড় গিয়ার') }),
    photo('photo', 13, 22, 28, 28, { mask: 'ellipse', fill: 'c3+45', figure: 'c1+18', stroke: 'c1', strokeWidth: 0.8 }),
    art('gear-small', cog(ax, ay, 8.4, 8, DEPTH, -41 + 180), { fill: 'c3', name: bi('Small gear', 'ছোট গিয়ার') }),
    text('blood', ax - 5, ay - 4, 10, 8, [v('{{blood}}', 5.2, 'c4', { weight: 800 }), v('{{sl}}', 5.2, 'c4', { weight: 800, unless: 'blood' })], { align: 'center', valign: 'middle' }),
    text('who', 4, 57, 46, 15, [
      v('{{name}}', 5.6, 'white', { weight: 800, max: 2, second: 0.78, leading: 1.02 }),
      v('{{department}}, {{year}}', 3, 'c2', { weight: 600, gap: 0.1 }),
    ], { align: 'center', valign: 'middle' }),
    box('foot', -3, 74.4, 60, 15, 'c4', { bleed: true, name: bi('Dark band', 'গাঢ় অংশ') }),
    text('id', 4, 75, 22, 8, [v('{{member_id}}', 3.7, 'c3', { weight: 700 }), v('SL {{sl}}', 3.7, 'c3', { weight: 700, unless: 'member_id' })], { valign: 'middle' }),
    box('pass-band', 27.8, 75.6, 22.4, 6.8, 'pass', { radius: 3.4, stroke: 'c2', strokeWidth: 0.4, name: bi('Pass type label', 'পাসের ধরন') }),
    text('pass', 29.4, 75.6, 19.2, 6.8, [v('{{pass}}', 3.2, 'onpass', { weight: 700 })], { align: 'center', valign: 'middle' }),
  ],
  back: [
    box('ground', -3, -3, 60, 92, 'c4', { bleed: true, name: bi('Background', 'পটভূমি') }),
    art('gear-a', cog(27, 20, 20.4, 20, 2.4), { fill: 'c1', name: bi('Large gear', 'বড় গিয়ার') }),
    disc('gear-face', 27, 20, 14.8, 'c2', { name: bi('Gear face', 'গিয়ারের তল') }),
    qr('qr', 17.4, 10.4, 19.2, 'c4'),
    rows('plan', 4, 42, 46, 16.6, { fields: ['date', 'time', 'venue', 'persons', 'contact'], layout: 'side', labelWidth: 13, gap: 0.4, valign: 'middle', label: { size: 2.4, weight: 500, color: 'c3' }, value: { size: 2.8, weight: 700, color: 'white', max: 2 } }),
    box('panel', 4, 60, 46, 13.4, 'c2', { radius: 1.4, name: bi('Signature panel', 'স্বাক্ষরের ঘর') }),
    ...signs(4, 60, 46, 13.4, 'c4'),
    lost(4, 74.4, 46, 8.6, 'white'),
  ],
};
