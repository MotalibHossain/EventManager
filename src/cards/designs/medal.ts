import { cog, ellipse, line } from '../path';
import type { Pt } from '../path';
import type { Design } from '../types';
import { art, bi, box, disc, logo, lost, photo, qr, rows, sign, text, v } from './kit';
import { strip } from './ornaments';

// The photo as a gold medal on a ribbon in green and red.
const L: [Pt, Pt] = [[3, -6], [24.6, 26]], R: [Pt, Pt] = [[51, -6], [29.4, 26]];
const ribbon = [
  ...[['right', R], ['left', L]].flatMap(([side, [a, b]]) => [
    art(`ribbon-${side}`, strip(a as Pt, b as Pt, 13), { fill: 'green', name: bi('Ribbon', 'ফিতা') }),
    art(`ribbon-${side}-red`, strip(a as Pt, b as Pt, 4.6), { fill: 'red', name: bi('Red stripe', 'লাল ডোরা') }),
    art(`ribbon-${side}-line`, line(a as Pt, b as Pt), { stroke: 'gold', strokeWidth: 0.35, name: bi('Gold thread', 'সোনালি সুতা') }),
  ]),
];
const medalAt = (cx: number, cy: number, r: number) => [
  art('medal', cog(cx, cy, r, 28, r * 0.07), { fill: { from: 'gold+32', via: 'gold', to: 'gold-22', angle: 60 }, name: bi('Gold medal', 'সোনার পদক') }),
  art('medal-ring', ellipse(cx, cy, r * 0.88), { stroke: 'gold-34', strokeWidth: 0.35, name: bi('Ring', 'বলয়') }),
];

export const medal: Design = {
  id: 'medal',
  name: bi('Medal ribbon', 'পদকের ফিতা'),
  note: bi('Green and red ribbon, for Victory Day or an award', 'লাল-সবুজ ফিতা, বিজয় দিবস বা সম্মাননার জন্য'),
  w: 54, h: 86, font: 'anek',
  colors: { green: '#00674b', red: '#d9202f', gold: '#e3b23c', paper: '#ffffff', pale: '#eef6f2', ink: '#14271f', soft: '#53655d' },
  front: [
    box('paper', -3, -3, 60, 92, 'paper', { bleed: true, name: bi('Background', 'পটভূমি') }),
    ...ribbon,
    logo('logo', 22.4, 1.8, 9.2),
    ...medalAt(27, 33, 16.4),
    photo('photo', 14.8, 20.8, 24.4, 24.4, { mask: 'ellipse', fill: 'green+78', figure: 'green+42', stroke: 'paper', strokeWidth: 0.7 }),
    text('who', 3.6, 50.4, 46.8, 13, [v('{{name}}', 6, 'ink', { weight: 800, width: 87.5, max: 2, second: 0.72, leading: 1.02 }), v('{{department}}, {{year}}', 2.9, 'soft', { weight: 500, gap: 0.4 })], { align: 'center', valign: 'middle' }),
    rows('facts', 4, 64.6, 25, 14.4, { fields: ['pass', 'member_id', 'blood', 'sl'], layout: 'side', labelWidth: 12.4, gap: 0.6, valign: 'middle', label: { size: 2.3, weight: 500, color: 'soft' }, value: { size: 2.8, weight: 700, color: 'ink' } }),
    sign('sign2', 1, 30.6, 64.6, 19.4, 14, 'ink', 1.9),
    box('foot', -3, 81, 60, 8, 'green', { bleed: true, name: bi('Green band', 'সবুজ অংশ') }),
    text('event', 4, 81.2, 46, 4.2, [v('{{event}}', 2.7, 'paper', { weight: 700, second: 0 })], { align: 'center', valign: 'middle' }),
  ],
  back: [
    box('paper', -3, -3, 60, 92, 'paper', { bleed: true, name: bi('Background', 'পটভূমি') }),
    ...ribbon, ...medalAt(27, 26.6, 10.4),
    disc('logo-back', 27, 26.6, 7.7, 'paper', { name: bi('Logo circle', 'লোগোর বৃত্ত') }),
    logo('logo', 20.4, 20, 13.2),
    text('event', 4, 38.4, 46, 8.4, [v('{{event}}', 3.9, 'green', { weight: 800, max: 2, second: 0.74, leading: 1.06 })], { align: 'center', valign: 'middle' }),
    rows('plan', 4, 47.8, 27, 18.4, { fields: ['date', 'time', 'venue', 'persons'], layout: 'stack', gap: 0.5, valign: 'middle', label: { size: 2.2, weight: 500, color: 'soft' }, value: { size: 2.6, weight: 700, color: 'ink', max: 2, leading: 1.06 } }),
    qr('qr', 32, 48.4, 18, 'ink'),
    box('foot', -3, 68.6, 60, 20.4, 'green', { bleed: true, name: bi('Green band', 'সবুজ অংশ') }),
    lost(4, 70, 46, 13, 'paper'),
  ],
};
