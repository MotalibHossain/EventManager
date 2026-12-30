import type { Design } from '../types';
import { art, bars, bi, box, disc, logo, lost, photo, qr, rows, signs, t, text, v } from './kit';

// Black and orange with two fast curves, like the shirt of a team.
const curves = [
  art('dark', 'M-3 -3L57 -3L57 24C45 42 21 44 -3 21Z', { bleed: true, fill: 'black', name: bi('Black curve', 'কালো অংশ') }),
  art('curve1', 'M-3 21C21 44 45 42 57 24L57 31C44 49 20 49 -3 26Z', { bleed: true, fill: { from: 'c1', to: 'c2', angle: 0 }, name: bi('Orange curve', 'কমলা রেখা') }),
  art('curve2', 'M-3 28.6C20 51.6 44 51.6 57 33.6L57 35C44 53.4 20 53.4 -3 30.6Z', { bleed: true, fill: 'c1', name: bi('Thin curve', 'সরু রেখা') }),
];
const foot = [art('low1', 'M-3 79C14 88 36 89 57 77L57 90L-3 90Z', { bleed: true, fill: { from: 'c1', to: 'c2', angle: 0 }, name: bi('Orange curve', 'কমলা রেখা') }), art('low2', 'M-3 82C16 90 38 90 57 80L57 90L-3 90Z', { bleed: true, fill: 'black', name: bi('Black curve', 'কালো অংশ') })];

export const swoosh: Design = {
  id: 'swoosh',
  name: bi('Swoosh', 'গতির রেখা'),
  note: bi('Black and orange curves, for sports or volunteers', 'কালো-কমলা বাঁক, খেলা বা স্বেচ্ছাসেবকদের জন্য'),
  w: 54, h: 86, font: 'anek',
  colors: { black: '#15181f', c1: '#ff7a1a', c2: '#ffb52e', paper: '#ffffff', ink: '#15181f', soft: '#5b606c' },
  front: [
    box('paper', -3, -3, 60, 92, 'paper', { bleed: true, name: bi('Background', 'পটভূমি') }),
    ...curves, ...foot,
    disc('logo-back', 8.6, 8.6, 5, 'paper', { name: bi('Logo circle', 'লোগোর বৃত্ত') }),
    logo('logo', 4.1, 4.1, 9),
    text('event', 15.4, 3.6, 34.8, 10, [v('{{event}}', 3.9, 'paper', { weight: 700, max: 2, second: 0.76, leading: 1.06 })], { valign: 'middle' }),
    disc('ring', 27, 32, 14.6, 'paper', { name: bi('White ring', 'সাদা বলয়') }),
    photo('photo', 13.8, 18.8, 26.4, 26.4, { mask: 'ellipse', fill: 'c2+62', figure: 'c1+8', stroke: 'c1', strokeWidth: 0.8 }),
    text('who', 3.6, 50, 46.8, 12.6, [v('{{name}}', 6.2, 'ink', { weight: 800, width: 87.5, max: 2, second: 0.72, leading: 1.02 }), v('{{department}}, {{year}}', 2.9, 'soft', { weight: 500, gap: 0.3 })], { align: 'center', valign: 'middle' }),
    box('pass-band', 4, 64, 20.4, 5.8, 'pass', { radius: 1.2, name: bi('Pass type label', 'পাসের ধরন') }),
    text('pass', 5, 64, 18.4, 5.8, [v('{{pass}}', 3.2, 'onpass', { weight: 700 })], { align: 'center', valign: 'middle' }),
    text('sl', 4, 71.2, 20.4, 4.6, [t('SL {{sl}}, {{blood}}', 'ক্রম {{sl}}, {{blood}}', 3.1, 'ink', { weight: 700 })], { align: 'center', valign: 'middle' }),
    bars('bars', 27, 64, 23, 12.4, 'ink'),
  ],
  back: [
    box('paper', -3, -3, 60, 92, 'paper', { bleed: true, name: bi('Background', 'পটভূমি') }),
    art('dark', 'M-3 -3L57 -3L57 10C45 21 21 22 -3 14Z', { bleed: true, fill: 'black', name: bi('Black curve', 'কালো অংশ') }),
    art('curve1', 'M-3 14C21 22 45 21 57 10L57 13.4C45 25 20 25.4 -3 16.8Z', { bleed: true, fill: { from: 'c1', to: 'c2', angle: 0 }, name: bi('Orange curve', 'কমলা রেখা') }), ...foot,
    text('event', 4, 2.8, 46, 10.4, [v('{{event}}', 4.2, 'paper', { weight: 800, max: 2, second: 0.74, leading: 1.04 })], { align: 'center', valign: 'middle' }),
    rows('plan', 4, 26, 25, 22, { fields: ['date', 'time', 'venue', 'persons'], layout: 'stack', gap: 0.8, valign: 'middle', label: { size: 2.3, weight: 500, color: 'soft' }, value: { size: 2.9, weight: 700, color: 'ink', max: 2, leading: 1.08 } }),
    qr('qr', 31, 27.4, 19, 'ink'),
    ...signs(4, 49.6, 46, 14.8, 'ink', 2.2),
    lost(4, 65.8, 46, 11, 'ink', 'soft'),
  ],
};
