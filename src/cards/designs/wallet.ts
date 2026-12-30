import { hill, rect } from '../path';
import type { Design } from '../types';
import { art, bi, box, disc, logo, photo, qr, rows, sign, text, v } from './kit';

// A membership card that lies sideways, for a card that lives in a wallet.
const waves = [
  box('paper', -3, -3, 92, 60, 'paper', { bleed: true, name: bi('Background', 'পটভূমি') }),
  art('orange', hill([[-3, 15.4], [6, 10.8], [17, 7.8], [29, 6.6], [40, 6.2]], -3), { bleed: true, fill: 'c3', name: bi('Orange wave', 'কমলা ঢেউ') }),
  art('top', hill([[-3, 9.2], [12, 6.6], [28, 5.4], [41, 6.6], [54, 10.4], [66, 13.4], [76, 13], [89, 6]], -3), { bleed: true, fill: { from: 'c1', to: 'c2', angle: 0 }, name: bi('Violet wave', 'বেগুনি ঢেউ') }),
];
const foot = [
  art('pink', hill([[48, 47.4], [62, 46.8], [76, 44.6], [89, 40.4]], 57), { bleed: true, fill: 'c6', name: bi('Pink edge', 'গোলাপি ধার') }),
  art('sky', hill([[-3, 44.6], [8, 38.6], [20, 37.4], [32, 42.4], [48, 46.6], [64, 47.4], [89, 44.4]], 57), { bleed: true, fill: 'c5+38', name: bi('Light blue wave', 'হালকা নীল ঢেউ') }),
  art('blue', hill([[-3, 46.4], [7, 39.6], [17, 37.8], [27, 40.6], [38, 46], [54, 48.4], [70, 47.8], [89, 45]], 57), { bleed: true, fill: { from: 'c4', to: 'c5', angle: 0 }, name: bi('Blue wave', 'নীল ঢেউ') }),
];

export const wallet: Design = {
  id: 'wallet',
  name: bi('Wallet card', 'মানিব্যাগ কার্ড'),
  note: bi('Lies sideways, for a wallet', 'আড়াআড়ি, মানিব্যাগে রাখার মতো'),
  w: 86, h: 54, font: 'hind',
  colors: { paper: '#ffffff', ink: '#17182b', soft: '#4d5067', c1: '#79509f', c2: '#c51c81', c3: '#f79323', c4: '#2766ad', c5: '#179ed5', c6: '#ec197a' },
  front: [
    ...waves,
    ...foot,
    text('event', 4, 0.8, 62, 5.4, [v('{{event}}', 3.6, '#ffffff', { weight: 700, second: 0 })], { valign: 'middle' }),
    disc('logo-back', 75.6, 11.4, 8.3, 'paper', { name: bi('Logo circle', 'লোগোর বৃত্ত') }),
    logo('logo', 68.1, 3.9, 15),
    photo('photo', 4, 13.4, 21, 25.6, { mask: 'rect', radius: 1.6, fill: 'c5+84', figure: 'c5+45', stroke: 'paper', strokeWidth: 1.1 }),
    text('who', 28, 14.6, 39, 13.2, [
      v('{{name}}', 5, 'ink', { weight: 700, max: 2, second: 0.8, leading: 1.06 }),
      v('{{department}}, {{year}}', 3, 'soft', { weight: 500, gap: 0.3 }),
    ], { valign: 'middle' }),
    rows('facts', 28, 29.4, 54, 9.4, {
      fields: ['member_id', 'blood', 'sl', 'pass'], layout: 'stack', cols: 4, valign: 'middle',
      label: { size: 2.1, weight: 500, color: 'soft' }, value: { size: 3.1, weight: 700, color: 'ink', leading: 1.1 },
    }),
    text('date', 40, 48.4, 42, 4, [v('{{date}}', 2.7, '#ffffff', { weight: 600 })], { align: 'right', valign: 'middle' }),
  ],
  back: [
    ...waves,
    ...foot,
    text('event', 4, 0.8, 62, 5.4, [v('{{org_short}} {{event}}', 3.4, '#ffffff', { weight: 700, second: 0 })], { valign: 'middle' }),
    disc('logo-back', 75.6, 11.4, 8.3, 'paper', { name: bi('Logo circle', 'লোগোর বৃত্ত') }),
    logo('logo', 68.1, 3.9, 15),
    sign('sign1', 0, 6, 11.4, 23, 13.4, 'ink', 2.4),
    sign('sign2', 1, 37, 11.4, 23, 13.4, 'ink', 2.4),
    text('found', 5, 26.6, 57, 9, [
      v('{{found}}', 2.8, 'ink', { weight: 600 }),
      v('{{address}}', 2.2, 'soft', { weight: 500, max: 2, gap: 0.3 }),
    ], { align: 'center', valign: 'middle' }),
    art('qr-frame', rect(64.4, 22.2, 19, 19, 0.6), { fill: 'paper', stroke: 'c1', strokeWidth: 0.6, name: bi('QR frame', 'কিউআর ফ্রেম') }),
    qr('qr', 65.6, 23.4, 16.6, 'ink'),
    text('when', 38, 48.4, 44, 4, [v('{{date}}, {{time}}', 2.7, '#ffffff', { weight: 600 })], { align: 'right', valign: 'middle' }),
  ],
};
