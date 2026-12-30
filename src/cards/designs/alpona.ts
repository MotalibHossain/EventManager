import { around, ellipse, ring } from '../path';
import type { Design } from '../types';
import { art, bi, box, logo, photo, qr, rows, sign, t, text, v } from './kit';

// Alpona, the rice-paste circle painted on Bangla New Year courtyards, drawn around the member.
const petal = (cx: number, cy: number, from: number, to: number, half: number) => {
  const l = to - from;
  return `M${cx + from} ${cy}C${cx + from + l * 0.25} ${cy - half * 1.5} ${cx + from + l * 0.72} ${cy - half * 0.9} ${cx + to} ${cy}C${cx + from + l * 0.72} ${cy + half * 0.9} ${cx + from + l * 0.25} ${cy + half * 1.5} ${cx + from} ${cy}Z`;
};
const dots = (cx: number, cy: number, r: number, size: number, times: number, start = 0) => around(ellipse(cx + r, cy, size), cx, cy, times, start);
const motif = (cx: number, cy: number) => ({
  white: ring(cx, cy, 13.4, 14, 0, 359.9) + dots(cx, cy, 15.2, 0.36, 40) + around(petal(cx, cy, 16.2, 21, 1.55), cx, cy, 16) + ring(cx, cy, 21.9, 22.3, 0, 359.9) + around(petal(cx, cy, 22.9, 26.6, 0.95), cx, cy, 32, 5.6),
  slit: around(petal(cx, cy, 17, 19.6, 0.5), cx, cy, 16),
  gold: dots(cx, cy, 20.2, 0.62, 16, 11.25) + dots(cx, cy, 24.9, 0.34, 32),
});
const M = motif(27, 31.4), A = motif(54, 2), B = motif(-2, 88);

export const alpona: Design = {
  id: 'alpona',
  name: bi('Alpona', 'আলপনা'),
  note: bi('Red and white alpona around the photo, for festive days', 'ছবির চারপাশে লাল-সাদা আলপনা, উৎসবের দিনের জন্য'),
  w: 54, h: 86, font: 'hind',
  colors: { c1: '#a8142e', paper: '#ffffff', c2: '#ffbd3e', ink: '#2b1014', soft: '#6b4a4f' },
  front: [
    box('paper', -3, -3, 60, 92, 'c1', { bleed: true, name: bi('Red ground', 'লাল পটভূমি') }),
    art('alpona', M.white, { fill: 'paper', name: bi('Alpona', 'আলপনা') }),
    art('alpona-slit', M.slit, { fill: 'c1', name: bi('Petal centres', 'পাপড়ির মাঝখান') }),
    art('alpona-dots', M.gold, { fill: 'c2', name: bi('Gold dots', 'সোনালি ফোঁটা') }),
    photo('photo', 14.2, 18.6, 25.6, 25.6, { mask: 'ellipse', fill: 'c1+88', figure: 'c1+52' }),
    text('who', 3.6, 58.6, 46.8, 15.6, [
      v('{{name}}', 5.6, 'paper', { font: 'tiro', max: 2, second: 0.88, leading: 1.1 }),
      v('{{department}}, {{year}}', 3, 'paper', { weight: 500, gap: 0.6 }),
    ], { align: 'center', valign: 'middle' }),
    box('foot', -3, 75.4, 60, 14, 'paper', { bleed: true, name: bi('White foot', 'সাদা নিচের অংশ') }),
    logo('logo', 4, 76.6, 8),
    text('event', 13.6, 76.4, 23, 8.4, [v('{{event}}', 2.6, 'c1', { weight: 700, max: 2, second: 0.9, leading: 1.14 })], { valign: 'middle' }),
    text('sl', 37, 76.4, 13, 8.4, [v('{{pass}}', 2.6, 'ink', { weight: 700 }), t('SL {{sl}}', 'ক্রম {{sl}}', 2.6, 'ink', { weight: 500 })], { align: 'right', valign: 'middle' }),
  ],
  back: [
    box('paper', -3, -3, 60, 92, 'paper', { bleed: true, name: bi('Background', 'পটভূমি') }),
    art('alpona1', A.white, { fill: 'c1', bleed: true, name: bi('Alpona, top', 'উপরের আলপনা') }),
    art('alpona1-slit', A.slit, { fill: 'paper', bleed: true, name: bi('Petal centres, top', 'উপরের পাপড়ির মাঝখান') }),
    art('alpona1-dots', A.gold, { fill: 'c2', bleed: true, name: bi('Gold dots, top', 'উপরের সোনালি ফোঁটা') }),
    art('alpona2', B.white, { fill: 'c1', bleed: true, name: bi('Alpona, bottom', 'নিচের আলপনা') }),
    art('alpona2-slit', B.slit, { fill: 'paper', bleed: true, name: bi('Petal centres, bottom', 'নিচের পাপড়ির মাঝখান') }),
    art('alpona2-dots', B.gold, { fill: 'c2', bleed: true, name: bi('Gold dots, bottom', 'নিচের সোনালি ফোঁটা') }),
    qr('qr', 5, 5, 19.4, 'ink'),
    text('when', 5, 26.6, 31, 20, [
      v('{{date}}', 3.7, 'c1', { font: 'tiro', max: 2, leading: 1.12 }),
      v('{{time}}', 3, 'ink', { weight: 700, gap: 0.6 }),
      v('{{venue}}', 2.6, 'soft', { weight: 500, max: 3, gap: 0.4 }),
      v('{{contact}}', 2.7, 'ink', { weight: 600, gap: 0.5 }),
    ], { valign: 'top' }),
    rows('facts', 38, 29.6, 12.4, 17, {
      fields: ['member_id', 'blood', 'persons'], layout: 'stack', gap: 0.9, align: 'left', valign: 'top',
      label: { size: 2, weight: 500, color: 'soft' }, value: { size: 2.9, weight: 700, color: 'ink' },
    }),
    sign('sign1', 0, 5, 47.2, 20.4, 12.6, 'ink', 2.2),
    sign('sign2', 1, 28.6, 47.2, 20.4, 12.6, 'ink', 2.2),
    text('found', 28.4, 63.6, 22, 19, [
      v('{{found}}', 2.4, 'c1', { weight: 700, max: 3 }),
      v('{{address}}', 2.1, 'soft', { weight: 500, max: 4, gap: 0.4 }),
    ], { align: 'right', valign: 'bottom' }),
  ],
};
