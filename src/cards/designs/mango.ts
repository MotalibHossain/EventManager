import { line, polar, turn } from '../path';
import type { Design } from '../types';
import { art, bi, box, disc, logo, lost, photo, qr, rows, signs, text, v } from './kit';

// Rajshahi is mango country: a wreath of its leaves and fruit around the photo, for a picnic or a festival.
const LEAF = 'M0 0C1.6 -2 5.6 -2.4 9.4 0C5.8 1.8 1.8 1.9 0 0Z', VEIN = 'M0.4 0L8.2 0';
const FRUIT = 'M0.4 -4.4C3.4 -4.6 4.9 -1.6 4 1.4C3.2 4.2 0.2 5.3 -2 4C-4.7 2.4 -4.6 -1.6 -2.6 -3.5C-1.7 -4.2 -0.6 -4.5 0.4 -4.4Z';
const put = (d: string, x: number, y: number, deg: number, z = 1) => turn(d, 0, 0, deg, x, y, z);
type Spot = [number, number, number];
/** Leaves in two rings, each leaning along the circle. */
const wreath = (cx: number, cy: number, r: number, n: number, lean: number, z: number): Spot[] => Array.from({ length: n }, (_, i) => { const a = (360 / n) * i, [x, y] = polar(cx, cy, r, a); return [x, y, a + lean] as Spot; }).map(([x, y, d]) => [x, y, d + z * 0] as Spot);
const draw = (d: string, spots: Spot[], z: number) => spots.map(([x, y, a]) => put(d, x, y, a, z)).join('');
const leaves = (cx: number, cy: number, r: number) => {
  const out = wreath(cx, cy, r, 18, 58, 0), inner = wreath(cx, cy, r - 1.2, 18, -52, 0).map(([, , a], i) => { const [nx, ny] = polar(cx, cy, r - 1.2, 20 * i + 10); return [nx, ny, a + 10] as Spot; });
  return [
    art('leaves-dark', draw(LEAF, out, 0.98), { fill: 'c2', name: bi('Dark leaves', 'গাঢ় পাতা') }),
    art('leaves-light', draw(LEAF, inner, 0.86), { fill: 'c2+26', name: bi('Light leaves', 'হালকা পাতা') }),
    art('veins', draw(VEIN, out, 0.98) + draw(VEIN, inner, 0.86), { stroke: 'c1', strokeWidth: 0.2, name: bi('Leaf veins', 'পাতার শিরা') }),
  ];
};
const bunch = (id: string, spots: Spot[], z: number) => [
  art(`${id}-stems`, spots.map(([x, y, a]) => { const [tx, ty] = polar(x, y, 4.3 * z, a - 86); return line([tx, ty], polar(tx, ty, 2.6 * z, a - 80)); }).join(''), { stroke: 'c2-20', strokeWidth: 0.5, name: bi('Stems', 'বোঁটা') }),
  ...spots.map(([x, y, a], i) => art(`${id}${i + 1}`, put(FRUIT, x, y, a, z), { fill: { from: 'c3', to: 'c4', angle: 60 }, name: bi('Mango', 'আম') })),
];

export const mango: Design = {
  id: 'mango',
  name: bi('Mango season', 'আমের মৌসুম'),
  note: bi('Rajshahi mangoes around the photo, for a picnic or festival', 'ছবির চারপাশে রাজশাহীর আম, পিকনিক বা উৎসবের জন্য'),
  w: 54, h: 86, font: 'hind',
  colors: { c1: '#0c3f27', c2: '#2f8a4a', c3: '#ffd34a', c4: '#f07f1f', cream: '#fff6df', ink: '#0c2f1e', soft: '#48604f' },
  front: [
    box('ground', -3, -3, 60, 92, 'c1', { bleed: true, name: bi('Background', 'পটভূমি') }),
    disc('logo-back', 9, 8.2, 5.1, 'cream', { name: bi('Logo circle', 'লোগোর বৃত্ত') }),
    logo('logo', 4.5, 3.7, 9),
    text('event', 16, 3, 34.6, 10.6, [v('{{event}}', 4, 'c3', { font: 'galada', max: 2, second: 0.8, leading: 1.1 })], { valign: 'middle' }),
    ...leaves(27, 37, 14.4),
    photo('photo', 12.8, 22.8, 28.4, 28.4, { mask: 'ellipse', fill: 'cream', figure: 'c2+30', stroke: 'cream', strokeWidth: 1 }),
    ...bunch('left', [[9.4, 48.4, 14], [15.6, 52, -16]], 0.92),
    ...bunch('right', [[43.6, 23.6, 12], [47.4, 30, -10]], 0.82),
    box('panel', -3, 58.4, 60, 31, 'cream', { bleed: true, name: bi('Light panel', 'হালকা অংশ') }),
    text('who', 4, 59.4, 46, 13.6, [
      v('{{name}}', 5.3, 'ink', { weight: 700, max: 2, second: 0.8, leading: 1.06 }),
      v('{{department}}, {{year}}', 3, 'soft', { weight: 500, gap: 0.3 }),
    ], { align: 'center', valign: 'middle' }),
    text('id', 4, 74.6, 23, 7.8, [v('{{member_id}}', 3.7, 'ink', { weight: 700 }), v('SL {{sl}}', 3.7, 'ink', { weight: 700, unless: 'member_id' })], { valign: 'middle' }),
    box('pass-band', 28, 74.6, 22.2, 7.8, 'pass', { radius: 3.9, name: bi('Pass type label', 'পাসের ধরন') }),
    text('pass', 29.6, 74.6, 19, 7.8, [v('{{pass}}', 3.3, 'onpass', { weight: 700 })], { align: 'center', valign: 'middle' }),
  ],
  back: [
    box('ground', -3, -3, 60, 92, 'c1', { bleed: true, name: bi('Background', 'পটভূমি') }),
    ...leaves(27, 22.4, 14.6),
    disc('plate', 27, 22.4, 14.4, 'cream', { name: bi('Light circle', 'হালকা বৃত্ত') }),
    qr('qr', 17.6, 13, 18.8, 'ink'),
    ...bunch('left', [[7.4, 36.6, 14], [13.4, 39.6, -16]], 0.8),
    ...bunch('right', [[44.2, 8, 12], [48, 14, -10]], 0.76),
    rows('plan', 4, 44.4, 46, 14.4, { fields: ['date', 'time', 'venue', 'contact'], layout: 'side', labelWidth: 13, gap: 0.5, valign: 'middle', label: { size: 2.4, weight: 500, color: 'c3' }, value: { size: 2.7, weight: 700, color: 'cream', max: 2 } }),
    box('panel', 4, 60, 46, 13.6, 'cream', { radius: 1.6, name: bi('Signature panel', 'স্বাক্ষরের ঘর') }),
    ...signs(4, 60, 46, 13.6, 'ink', 2.3),
    lost(4, 74.6, 46, 8.4, 'cream'),
  ],
};
