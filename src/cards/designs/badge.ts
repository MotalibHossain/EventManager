import { around, ellipse, line, rect } from '../path';
import type { Design, Paint } from '../types';
import { art, bi, box, logo, lost, photo, qr, rows, signs, text, v } from './kit';

// Patches sewn on a uniform shirt: a round merit badge for the photo and a name tape under it, all with visible stitches.
const cloth = [
  box('cloth', -3, -3, 60, 92, 'c1', { bleed: true, name: bi('Shirt cloth', 'শার্টের কাপড়') }),
  art('weave', Array.from({ length: 103 }, (_, i) => line([-94 + i * 1.5, 89], [-2 + i * 1.5, -3])).join(''), { bleed: true, stroke: 'c1-9', strokeWidth: 0.35, opacity: 0.55, name: bi('Weave', 'বুনন') }),
];
const patch = (id: string, x: number, y: number, w: number, h: number, fill: Paint, thread: string, r = 1.2) => [
  art(`${id}-patch`, rect(x, y, w, h, r), { fill, stroke: `${String(fill)}-22`, strokeWidth: 0.5, name: bi('Patch', 'প্যাচ') }),
  art(`${id}-stitch`, rect(x + 0.9, y + 0.9, w - 1.8, h - 1.8, r * 0.7), { stroke: thread, strokeWidth: 0.28, dash: [0.9, 0.85], name: bi('Stitches', 'সেলাই') }),
];

export const badge: Design = {
  id: 'badge',
  name: bi('Merit badge', 'পারদর্শিতা ব্যাজ'),
  note: bi('Patches sewn on a uniform shirt, stitches and all', 'ইউনিফর্মে সেলাই করা ব্যাজের আদলে'),
  w: 54, h: 86, font: 'baloo',
  colors: { c1: '#c8b488', c2: '#1d4f38', c3: '#8d1f2f', gold: '#f3bd4a', cream: '#fff7e2', ink: '#26211a', soft: '#5b5142' },
  front: [
    ...cloth,
    ...patch('top', 3.6, 3.8, 46.8, 11, 'c2', 'gold'),
    logo('logo', 5.6, 5, 8.6),
    text('event', 15.6, 5, 33, 8.6, [v('{{event}}', 3.1, 'cream', { weight: 600, max: 2, second: 0.84, leading: 1.1 })], { valign: 'middle' }),
    art('round', ellipse(27, 37.2, 19.2), { fill: 'c3', name: bi('Round badge', 'গোল ব্যাজ') }),
    art('edge', around(line([44.5, 37.2], [46, 37.2]), 27, 37.2, 120), { stroke: 'c3+22', strokeWidth: 0.5, name: bi('Sewn edge', 'সেলাই করা কিনারা') }),
    art('gold-ring', ellipse(27, 37.2, 16.6), { stroke: 'gold', strokeWidth: 0.7, name: bi('Gold ring', 'সোনালি বৃত্ত') }),
    photo('photo', 12, 22.2, 30, 30, { mask: 'ellipse', fill: 'gold+58', figure: 'c3+30' }),
    ...patch('name', 3.6, 58.2, 46.8, 14, 'cream', 'c3'),
    text('who', 5.4, 59, 43.2, 12.4, [
      v('{{name}}', 5, 'ink', { weight: 800, max: 2, second: 0.78, leading: 1.02 }),
      v('{{department}}, {{year}}', 2.8, 'soft', { weight: 600, gap: 0.1 }),
    ], { align: 'center', valign: 'middle' }),
    ...patch('id', 3.6, 74, 24.6, 8.4, 'c2', 'gold'),
    text('id', 5.2, 74.6, 21.4, 7.2, [v('{{member_id}}', 3.4, 'cream', { weight: 700 }), v('SL {{sl}}', 3.4, 'cream', { weight: 700, unless: 'member_id' })], { align: 'center', valign: 'middle' }),
    ...patch('pass', 30, 74, 20.4, 8.4, 'pass', 'onpass'),
    text('pass', 31.4, 74.6, 17.6, 7.2, [v('{{pass}}', 3.2, 'onpass', { weight: 700 })], { align: 'center', valign: 'middle' }),
  ],
  back: [
    ...cloth,
    ...patch('qr', 14.6, 4, 24.8, 24.8, 'cream', 'c3', 1.6),
    qr('qr', 17.6, 7, 18.8, 'ink'),
    ...patch('plan', 3.6, 31, 46.8, 26, 'c2', 'gold'),
    rows('plan', 6.4, 32.8, 41.2, 22.4, { fields: ['date', 'time', 'venue', 'persons', 'paid', 'contact'], layout: 'side', labelWidth: 13, gap: 0.5, valign: 'middle', label: { size: 2.4, weight: 500, color: 'gold+35' }, value: { size: 2.8, weight: 700, color: 'cream', max: 2 } }),
    ...patch('sign', 3.6, 59.2, 46.8, 14, 'cream', 'c3'),
    ...signs(4.6, 59.8, 44.8, 12.8, 'ink'),
    lost(4, 74.2, 46, 8.8, 'ink'),
  ],
};
