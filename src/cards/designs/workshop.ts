import { ellipse, poly, polar } from '../path';
import type { Pt } from '../path';
import type { Design } from '../types';
import { art, bi, box, disc, logo, lost, photo, qr, rows, signs, text, v } from './kit';

// The workshop floor of a polytechnic: safety stripes, riveted steel, and the photo inside a hexagon nut.
const stripes = (y: number, h: number) => Array.from({ length: 10 }, (_, i) => { const x = -8 + i * 8; return poly([[x, y + h], [x + 4, y + h], [x + 4 + h, y], [x + h, y]]); }).join('');
const hazard = (id: string, y: number, h: number) => [
  box(`${id}-dark`, -3, y, 60, h, 'ink', { bleed: true, name: bi('Black band', 'কালো ফিতা') }),
  art(`${id}-stripes`, stripes(y, h), { bleed: true, fill: 'c1', name: bi('Safety stripes', 'সতর্কতার দাগ') }),
];
const rivets = (...at: Pt[]) => [
  art('rivets', at.map(([x, y]) => ellipse(x, y, 1.05)).join(''), { fill: 'steel-26', name: bi('Rivets', 'রিভেট') }),
  art('rivet-tops', at.map(([x, y]) => ellipse(x - 0.2, y - 0.2, 0.62)).join(''), { fill: 'steel+40', name: bi('Rivet tops', 'রিভেটের মাথা') }),
];
const hexagon = (r: number) => poly(Array.from({ length: 6 }, (_, i) => polar(27, 35.8, r, i * 60)));

export const workshop: Design = {
  id: 'workshop',
  name: bi('Workshop', 'ওয়ার্কশপ'),
  note: bi('Safety stripes, steel and a hexagon nut', 'সতর্কতার দাগ, ইস্পাত আর ষড়ভুজ নাট'),
  w: 54, h: 86, font: 'anek',
  colors: { steel: '#dfe3e8', c1: '#ffcf1a', ink: '#17191e', soft: '#4a4f59', white: '#ffffff' },
  front: [
    box('steel', -3, -3, 60, 92, 'steel', { bleed: true, name: bi('Steel plate', 'ইস্পাতের পাত') }),
    ...hazard('top', -3, 7),
    logo('logo', 4, 6, 10.4),
    text('event', 16.4, 6, 33.8, 10.4, [v('{{event}}', 3.4, 'ink', { weight: 700, width: 87.5, max: 2, second: 0.84, leading: 1.1 })], { valign: 'middle' }),
    ...rivets([5, 20.6], [49, 20.6], [5, 51], [49, 51]),
    art('nut', hexagon(20), { fill: 'ink', name: bi('Hexagon nut', 'ষড়ভুজ নাট') }),
    art('nut-face', hexagon(18.7), { fill: 'steel-30', name: bi('Nut face', 'নাটের তল') }),
    disc('bevel', 27, 35.8, 16.1, 'steel-6', { name: bi('Bevel', 'ঢালু কিনারা') }),
    disc('thread', 27, 35.8, 14.2, 'ink', { name: bi('Thread', 'প্যাঁচ') }),
    photo('photo', 13.8, 22.6, 26.4, 26.4, { mask: 'ellipse', fill: 'c1+45', figure: 'c1-28' }),
    text('who', 4, 53.6, 46, 11.8, [v('{{name}}', 6.2, 'ink', { weight: 800, width: 75, max: 2, second: 0.74, leading: 1.02 })], { align: 'center', valign: 'middle' }),
    box('dept-band', 4, 66.4, 46, 5.8, 'c1', { radius: 0.6, name: bi('Department label', 'বিভাগের লেবেল') }),
    text('dept', 5, 66.4, 44, 5.8, [v('{{department}}, {{year}}', 3.2, 'ink', { weight: 700, width: 87.5 })], { align: 'center', valign: 'middle' }),
    text('id', 4, 73, 23, 6.6, [v('{{member_id}}', 3.9, 'ink', { weight: 700, width: 87.5 }), v('SL {{sl}}', 3.9, 'ink', { weight: 700, width: 87.5, unless: 'member_id' })], { valign: 'middle' }),
    box('pass-band', 28.4, 73.4, 21.6, 5.8, 'pass', { radius: 0.6, name: bi('Pass type label', 'পাসের ধরন') }),
    text('pass', 29.2, 73.4, 20, 5.8, [v('{{pass}}', 3.2, 'onpass', { weight: 700, width: 87.5 })], { align: 'center', valign: 'middle' }),
    ...hazard('foot', 81, 8),
  ],
  back: [
    box('steel', -3, -3, 60, 92, 'steel', { bleed: true, name: bi('Steel plate', 'ইস্পাতের পাত') }),
    ...hazard('top', -3, 7),
    ...rivets([5, 8], [49, 8], [5, 31.4], [49, 31.4]),
    box('sign', 14, 6.6, 26, 26, 'c1', { radius: 2, stroke: 'ink', strokeWidth: 0.9, name: bi('Yellow sign', 'হলুদ সাইন') }),
    qr('qr', 17, 9.6, 20, 'ink'),
    rows('plan', 5, 34.6, 44, 22, { fields: ['date', 'time', 'venue', 'persons', 'paid', 'contact'], layout: 'side', labelWidth: 13.4, gap: 0.6, rule: 'steel-14', valign: 'middle', label: { size: 2.4, weight: 600, width: 87.5, color: 'soft' }, value: { size: 2.8, weight: 700, width: 87.5, color: 'ink', max: 2 } }),
    box('panel', 4, 58, 46, 12.8, 'white', { radius: 0.8, name: bi('Signature panel', 'স্বাক্ষরের ঘর') }),
    ...signs(4, 58, 46, 12.8, 'ink'),
    lost(4, 71.6, 46, 8.6, 'ink'),
    ...hazard('foot', 81, 8),
  ],
};
