import type { Design } from '../types';
import { art, bi, box, logo, lost, photo, qr, rows, sign, signs, t, text, v } from './kit';
import { leaf as blade } from './ornaments';

// Broad green leaves grow out of a dark strip that carries the pass type from bottom to top.
const TOP = [blade(8, 15, 34, 14, -34), blade(8, 12, 22, 9, 6), blade(9, 17, 26, 10, -70)], LOW = [blade(52, 91, 22, 10, -128), blade(55, 88, 19, 8.4, -166), blade(56, 92, 21, 9, -98)];
const leaves = (name: string, set: typeof TOP, fills: string[]) => set.flatMap((l, i) => [art(`${name}${i}`, l.blade, { fill: fills[i], name: bi('Leaf', 'পাতা') }), art(`${name}${i}-vein`, l.veins, { stroke: 'vein', strokeWidth: 0.24, opacity: 0.75, name: bi('Veins', 'শিরা') })]);

export const greenleaf: Design = {
  id: 'greenleaf',
  name: bi('Green leaf', 'সবুজ পাতা'),
  note: bi('Calm staff card with a signature on the front', 'শান্ত রঙের কার্ড, সামনেই স্বাক্ষর'),
  w: 54, h: 86, font: 'anek',
  colors: { c1: '#0e5a45', c2: '#2f8f5b', c3: '#a9d158', vein: '#e9f6d2', paper: '#ffffff', ink: '#13312a', soft: '#51685f' },
  front: [
    box('paper', -3, -3, 60, 92, 'paper', { bleed: true, name: bi('Background', 'পটভূমি') }),
    ...leaves('top', [TOP[2], TOP[0], TOP[1]], ['c3', 'c2', 'c1+16']), ...leaves('low', [LOW[2], LOW[0], LOW[1]], ['c3', 'c1+10', 'c2']),
    box('strip', -3, -3, 12.4, 92, 'c1', { bleed: true, name: bi('Green strip', 'সবুজ অংশ') }),
    text('pass', -26.3, 39.4, 62, 7.2, [v('{{pass}}', 5.4, 'paper', { weight: 700, upper: true, track: 0.12 })], { rotate: -90, valign: 'middle' }),
    logo('logo', 38.6, 3.6, 11.4),
    photo('photo', 18.4, 19, 25.6, 25.6, { mask: 'ellipse', fill: 'c2+70', figure: 'c2+28', stroke: 'paper', strokeWidth: 1.2 }),
    text('who', 11.6, 46, 39.6, 14, [v('{{name}}', 5.6, 'ink', { weight: 800, width: 87.5, max: 2, second: 0.74, leading: 1.04 }), v('{{department}}, {{year}}', 2.9, 'soft', { weight: 500, gap: 0.5 })], { align: 'center', valign: 'middle' }),
    text('id', 11.6, 60.6, 39.6, 4.6, [t('ID {{member_id}}', 'আইডি {{member_id}}', 3.6, 'c2', { weight: 800 }), t('SL {{sl}}', 'ক্রম {{sl}}', 3.6, 'c2', { weight: 800, unless: 'member_id' })], { align: 'center', valign: 'middle' }),
    sign('sign2', 1, 13, 67, 22, 14.4, 'ink', 2),
  ],
  back: [
    box('paper', -3, -3, 60, 92, 'paper', { bleed: true, name: bi('Background', 'পটভূমি') }),
    ...leaves('low', [LOW[2], LOW[0], LOW[1]], ['c3', 'c1+10', 'c2']),
    box('strip', -3, -3, 12.4, 92, 'c1', { bleed: true, name: bi('Green strip', 'সবুজ অংশ') }),
    text('org', -30.3, 39.4, 70, 7.2, [v('{{org}}', 3.2, 'paper', { weight: 600, max: 2 })], { rotate: -90, valign: 'middle' }),
    text('event', 12.4, 4, 38, 10.6, [v('{{event}}', 4.2, 'c1', { weight: 800, max: 2, second: 0.74, leading: 1.06 })], { valign: 'middle' }),
    rows('plan', 12.4, 16, 38, 17, { fields: ['date', 'time', 'venue', 'persons', 'contact'], layout: 'side', labelWidth: 11, gap: 0.6, valign: 'middle', label: { size: 2.3, weight: 500, color: 'soft' }, value: { size: 2.7, weight: 700, color: 'ink', max: 2, leading: 1.08 } }),
    qr('qr', 12.4, 35.4, 19, 'ink'),
    ...signs(10.8, 56, 40, 12.6, 'ink', 1.9),
    lost(33, 35.4, 18, 19, 'ink', 'soft', { align: 'left' }),
  ],
};
