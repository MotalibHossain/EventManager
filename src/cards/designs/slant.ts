import { poly } from '../path';
import type { Design } from '../types';
import { art, bars, bi, box, logo, lost, photo, qr, rows, signs, t, text, v } from './kit';

// A sideways office card: the photo leans between slanted stripes.
const lean = (x: number, w: number, y1 = -3, y2 = 57) => poly([[x + (57 - y1) * 0.42, y1], [x + w + (57 - y1) * 0.42, y1], [x + w + (57 - y2) * 0.42, y2], [x + (57 - y2) * 0.42, y2]]);
const PHOTO = [37, 43] as const;

export const slant: Design = {
  id: 'slant',
  name: bi('Slanted stripes', 'হেলানো ডোরা'),
  note: bi('Sideways office card with a barcode', 'আড়াআড়ি অফিস কার্ড, বারকোডসহ'),
  w: 86, h: 54, font: 'anek',
  colors: { c1: '#0b6f73', c2: '#ff7657', c3: '#ffc845', paper: '#ffffff', pale: '#eef6f5', ink: '#122e30', soft: '#52696a' },
  front: [
    box('paper', -3, -3, 92, 60, 'paper', { bleed: true, name: bi('Background', 'পটভূমি') }),
    art('stripe1', lean(39.4, 3.4), { bleed: true, fill: 'c3', name: bi('Yellow stripe', 'হলুদ ডোরা') }),
    art('stripe2', lean(44.4, 5.4), { bleed: true, fill: 'c2', name: bi('Orange stripe', 'কমলা ডোরা') }),
    art('stripe3', lean(51.4, 60), { bleed: true, fill: 'c1', name: bi('Green area', 'সবুজ অংশ') }),
    photo('photo', 53.4, 5.5, PHOTO[0], PHOTO[1], { mask: 'path', d: poly([[18.06, 0], [37, 0], [37, 43], [0, 43]]), box: [37, 43], stick: 'right', fill: 'c1+68', figure: 'c1+30', stroke: 'paper', strokeWidth: 0.7 }),
    logo('logo', 4, 3.8, 9.4),
    text('org', 15, 3.6, 41, 9.8, [v('{{org}}', 2.9, 'c1', { weight: 700, max: 2, second: 0.86, leading: 1.1 })], { valign: 'middle' }),
    text('who', 4, 15.4, 46.4, 12.4, [v('{{name}}', 5.6, 'ink', { weight: 800, width: 87.5, max: 2, second: 0.74, leading: 1.02 }), v('{{department}}, {{year}}', 2.9, 'soft', { weight: 500, gap: 0.3 })], { valign: 'middle' }),
    box('pass-band', 4, 29.4, 22, 5.6, 'pass', { radius: 1, name: bi('Pass type label', 'পাসের ধরন') }),
    text('pass', 5, 29.4, 20, 5.6, [v('{{pass}}', 3.1, 'onpass', { weight: 700 })], { align: 'center', valign: 'middle' }),
    text('sl', 28, 29.4, 18, 5.6, [t('SL {{sl}}, {{blood}}', 'ক্রম {{sl}}, {{blood}}', 3, 'ink', { weight: 700 })], { valign: 'middle' }),
    bars('bars', 4, 37, 34, 12.8, 'ink'),
  ],
  back: [
    box('paper', -3, -3, 92, 60, 'paper', { bleed: true, name: bi('Background', 'পটভূমি') }),
    art('stripe3', lean(-32, 22), { bleed: true, fill: 'c1', name: bi('Green area', 'সবুজ অংশ') }),
    art('stripe2', lean(-8.6, 3.4), { bleed: true, fill: 'c2', name: bi('Orange stripe', 'কমলা ডোরা') }),
    art('stripe1', lean(-3.8, 1.8), { bleed: true, fill: 'c3', name: bi('Yellow stripe', 'হলুদ ডোরা') }),
    text('event', 27, 3.6, 55, 8.6, [v('{{event}}', 4.2, 'c1', { weight: 800, max: 2, second: 0.74, leading: 1.04 })], { valign: 'middle' }),
    rows('plan', 24, 13.6, 38, 15.6, { fields: ['date', 'time', 'venue', 'persons', 'contact'], layout: 'side', labelWidth: 12, gap: 0.5, valign: 'middle', label: { size: 2.4, weight: 500, color: 'soft' }, value: { size: 2.7, weight: 700, color: 'ink', max: 2, leading: 1.08 } }),
    qr('qr', 64, 13.4, 18, 'ink'),
    ...signs(18.6, 31, 63.4, 12.8, 'ink', 2.2),
    lost(16, 44.8, 66, 6.4, 'ink', 'soft'),
  ],
};
