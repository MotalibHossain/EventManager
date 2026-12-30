import { hill, rect } from '../path';
import type { Design } from '../types';
import { art, bi, box, disc, logo, photo, qr, rows, sign, text, v } from './kit';

// An upright membership card: violet to magenta wave on top, blue wave below.
const waves = (deep: boolean) => [
  box('paper', -3, -3, 60, 92, 'paper', { bleed: true, name: bi('Background', 'পটভূমি') }),
  art('orange', hill([[-3, deep ? 29 : 24], [6, deep ? 23.4 : 18.4], [18, deep ? 20.6 : 15.6], [31, deep ? 20.4 : 15.4], [40, deep ? 20 : 15]], -3), { bleed: true, fill: 'c3', name: bi('Orange wave', 'কমলা ঢেউ') }),
  art('top', hill([[-3, deep ? 22 : 17], [8, deep ? 18.4 : 13.4], [21, deep ? 18.2 : 13.2], [35, deep ? 23 : 18], [46, deep ? 27 : 21.6], [57, deep ? 23.6 : 18.4]], -3), { bleed: true, fill: { from: 'c1', to: 'c2', angle: 0 }, name: bi('Violet wave', 'বেগুনি ঢেউ') }),
];
const foot = (y: number) => [
  art('pink', hill([[16, y + 9.4], [30, y + 8], [43, y + 4.6], [57, y - 1.6]], 89), { bleed: true, fill: 'c6', name: bi('Pink edge', 'গোলাপি ধার') }),
  art('sky', hill([[-3, y + 4], [9, y - 1.2], [22, y + 1.4], [34, y + 6.6], [46, y + 7.4], [57, y + 3.4]], 89), { bleed: true, fill: 'c5+38', name: bi('Light blue wave', 'হালকা নীল ঢেউ') }),
  art('blue', hill([[-3, y + 5.6], [7, y + 0.2], [17, y + 0.8], [28, y + 6.2], [42, y + 9], [57, y + 5]], 89), { bleed: true, fill: { from: 'c4', to: 'c5', angle: 0 }, name: bi('Blue wave', 'নীল ঢেউ') }),
];

export const wave: Design = {
  id: 'wave',
  name: bi('Wave', 'ঢেউ'),
  note: bi('Colourful waves above and below', 'ওপরে ও নিচে রঙিন ঢেউ'),
  w: 54, h: 86, font: 'hind',
  colors: { paper: '#ffffff', ink: '#17182b', soft: '#4d5067', c1: '#79509f', c2: '#c51c81', c3: '#f79323', c4: '#2766ad', c5: '#179ed5', c6: '#ec197a' },
  front: [
    ...waves(true),
    text('event', 4, 4.4, 31, 12, [v('{{event}}', 4.1, '#ffffff', { weight: 700, max: 3, second: 0.78, leading: 1.16 })], { valign: 'middle' }),
    disc('logo-back', 43.4, 17.4, 8.2, 'paper', { name: bi('Logo circle', 'লোগোর বৃত্ত') }),
    logo('logo', 36, 10, 14.8),
    photo('photo', 4, 28.4, 21.6, 26.4, { mask: 'rect', radius: 1.6, fill: 'c5+84', figure: 'c5+45', stroke: 'c4', strokeWidth: 0.5 }),
    rows('facts', 28.6, 29.4, 21.6, 25, {
      fields: ['member_id', 'blood', 'sl', 'pass'], layout: 'stack', gap: 1.1, valign: 'middle',
      label: { size: 2.1, weight: 500, color: 'soft' }, value: { size: 3.5, weight: 700, color: 'ink', leading: 1.05 },
    }),
    text('who', 4, 56, 46, 13.4, [
      v('{{name}}', 5.2, 'ink', { weight: 700, max: 2, second: 0.82, leading: 1.1 }),
      v('{{department}}, {{year}}', 3.1, 'soft', { weight: 500, gap: 0.5 }),
    ], { valign: 'middle' }),
    ...foot(72),
    text('org', 4, 79.8, 46, 4, [v('{{date}}', 2.7, '#ffffff', { weight: 600 })], { valign: 'middle' }),
  ],
  back: [
    ...waves(false),
    text('title', 4, 3.6, 46, 8, [v('{{org_short}} {{event}}', 3.1, '#ffffff', { weight: 700, max: 2 })], { align: 'center', valign: 'middle' }),
    text('when', 4, 23.4, 26, 21, [
      v('{{date}}', 3, 'ink', { weight: 700, max: 2 }),
      v('{{time}}', 3, 'c2', { weight: 700, gap: 0.6 }),
      v('{{venue}}', 2.5, 'soft', { weight: 500, max: 3, gap: 0.6 }),
      v('{{contact}}', 2.6, 'ink', { weight: 600, gap: 0.6 }),
    ], { valign: 'middle' }),
    art('qr-frame', rect(31.6, 24.4, 19, 19, 0.7), { stroke: 'c1', strokeWidth: 0.6, name: bi('QR frame', 'কিউআর ফ্রেম') }),
    qr('qr', 32.8, 25.6, 16.6, 'ink'),
    sign('sign1', 0, 4, 47, 21.6, 12.4, 'ink', 2.3),
    sign('sign2', 1, 28.4, 47, 21.6, 12.4, 'ink', 2.3),
    text('found', 4, 61.6, 46, 8.6, [
      v('{{found}}', 2.6, 'ink', { weight: 600, max: 2 }),
      v('{{address}}', 2.1, 'soft', { weight: 500, max: 2, gap: 0.3 }),
    ], { align: 'center', valign: 'middle' }),
    ...foot(71),
    text('site', 4, 79.8, 46, 4, [v('{{site}}', 2.7, '#ffffff', { weight: 600 })], { valign: 'middle' }),
  ],
};
