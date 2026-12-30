import { ellipse, gear, line, poly, rect } from '../path';
import type { Design } from '../types';
import { art, bi, box, logo, photo, qr, rows, sign, text, v } from './kit';

// A polytechnic engineering drawing: grid paper, the logo's gear as the part being drawn, and a title block for the details.
const grid = (step: number) => {
  let d = '';
  for (let x = -3; x <= 57.01; x += step) d += line([x, -3], [x, 89]);
  for (let y = -1; y <= 89.01; y += step) d += line([-3, y], [57, y]);
  return d;
};
const sheet = [
  box('paper', -3, -3, 60, 92, 'c1', { bleed: true, name: bi('Blue paper', 'নীল কাগজ') }),
  art('grid', grid(2), { bleed: true, stroke: 'c1+14', strokeWidth: 0.08, name: bi('Small grid', 'ছোট ঘর') }),
  art('grid10', grid(10), { bleed: true, stroke: 'c1+26', strokeWidth: 0.12, name: bi('Large grid', 'বড় ঘর') }),
  art('frame', rect(3, 3, 48, 80), { stroke: 'line', strokeWidth: 0.35, name: bi('Drawing frame', 'নকশার ফ্রেম') }),
];
const label = { size: 1.9, weight: 500, color: 'dim' };
const arrow = (x: number, y: number, s: number) => poly([[x, y], [x + s * 1.6, y - 0.55], [x + s * 1.6, y + 0.55]]);
const cells = (...d: string[]) => d.join('');

export const blueprint: Design = {
  id: 'blueprint',
  name: bi('Blueprint', 'নকশা'),
  note: bi('An engineering drawing sheet, for a polytechnic family', 'পলিটেকনিকের প্রকৌশল নকশার পাতার আদলে'),
  w: 54, h: 86, font: 'anek',
  colors: { c1: '#1f4392', line: '#ffffff', dim: '#c3d2f5', c2: '#ffc24a' },
  front: [
    ...sheet,
    logo('logo', 5, 5, 8),
    text('event', 14.6, 5, 34.6, 8, [v('{{event}}', 3, 'line', { weight: 600, width: 87.5, max: 2, second: 0.86, leading: 1.14 })], { valign: 'middle' }),
    art('axes', line([5, 33], [49, 33]) + line([27, 15.4], [27, 52]), { stroke: 'dim', strokeWidth: 0.16, dash: [2.4, 0.8, 0.5, 0.8], name: bi('Centre lines', 'কেন্দ্র রেখা') }),
    art('gear', gear(27, 33, 17, 11, 2.35, -90), { stroke: 'line', strokeWidth: 0.4, name: bi('Gear', 'গিয়ার') }),
    art('gear-ring', ellipse(27, 33, 13.3), { stroke: 'line', strokeWidth: 0.25, name: bi('Gear ring', 'গিয়ারের বৃত্ত') }),
    photo('photo', 14.8, 20.8, 24.4, 24.4, { mask: 'ellipse', fill: 'c1+12', figure: 'c1+38' }),
    art('dimension', line([10, 46], [10, 53.6]) + line([44, 46], [44, 53.6]) + line([10, 52.6], [44, 52.6]), { stroke: 'line', strokeWidth: 0.2, name: bi('Measure line', 'মাপের রেখা') }),
    art('arrows', arrow(10, 52.6, 1) + arrow(44, 52.6, -1), { fill: 'line', name: bi('Measure arrows', 'মাপের তীর') }),
    box('dimension-gap', 14.4, 50.6, 25.2, 4, 'c1', { name: bi('Gap in measure line', 'মাপের রেখার ফাঁক') }),
    text('dept', 15.6, 50.6, 22.8, 4, [v('{{department}} {{year}}', 3, 'c2', { weight: 600, width: 87.5 })], { align: 'center', valign: 'middle' }),
    art('block', cells(rect(3, 57, 48, 26), line([3, 69.6], [51, 69.6]), line([3, 76.4], [51, 76.4]), line([25, 69.6], [25, 83]), line([39, 69.6], [39, 76.4])), { stroke: 'line', strokeWidth: 0.35, name: bi('Title block', 'তথ্যের ছক') }),
    text('name-label', 4.4, 57.8, 30, 2.6, [{ ...label, text: bi('{{label.name}}') }]),
    text('name', 4.4, 60.2, 45.2, 9, [v('{{name}}', 5.6, 'line', { weight: 700, width: 87.5, max: 2, second: 0.72, leading: 1.02 })], { valign: 'middle' }),
    rows('id', 4.4, 70.2, 19.6, 5.8, { fields: ['member_id'], layout: 'stack', label, value: { size: 3.1, weight: 700, color: 'line', leading: 1.1 } }),
    rows('blood', 26.4, 70.2, 11.6, 5.8, { fields: ['blood'], layout: 'stack', label, value: { size: 3.1, weight: 700, color: 'line', leading: 1.1 } }),
    rows('sl', 40.4, 70.2, 9.6, 5.8, { fields: ['sl'], layout: 'stack', label, value: { size: 3.1, weight: 700, color: 'line', leading: 1.1 } }),
    text('pass', 4.4, 76.6, 19.6, 6.2, [v('{{pass}}', 3.3, 'c2', { weight: 700, width: 87.5 })], { valign: 'middle' }),
    text('date', 26.4, 76.6, 23.4, 6.2, [v('{{date_short}}', 3.3, 'line', { weight: 600, width: 87.5 })], { valign: 'middle' }),
  ],
  back: [
    ...sheet,
    art('corners', line([16.4, 9.4], [16.4, 7], [18.8, 7]) + line([35.2, 7], [37.6, 7], [37.6, 9.4]) + line([37.6, 25.8], [37.6, 28.2], [35.2, 28.2]) + line([18.8, 28.2], [16.4, 28.2], [16.4, 25.8]), { stroke: 'line', strokeWidth: 0.4, name: bi('QR corners', 'কিউআর কোণ') }),
    qr('qr', 17.9, 8.5, 18.2, 'c1', { back: 'line', pad: 1 }),
    rows('plan', 5.4, 31.4, 43.2, 24.6, {
      fields: ['date', 'time', 'venue', 'contact', 'persons', 'paid'], layout: 'side', labelWidth: 13, gap: 0.9, rule: 'c1+26', valign: 'middle',
      label: { size: 2.3, weight: 500, color: 'dim' }, value: { size: 2.6, weight: 600, color: 'line', max: 2 },
    }),
    art('block', cells(rect(3, 57.4, 48, 25.6), line([3, 72.6], [51, 72.6]), line([27, 57.4], [27, 72.6])), { stroke: 'line', strokeWidth: 0.35, name: bi('Title block', 'তথ্যের ছক') }),
    box('sign-back', 3.2, 57.6, 47.6, 14.8, 'line', { name: bi('Signature panel', 'স্বাক্ষরের ঘর') }),
    art('sign-rule', line([27, 57.4], [27, 72.6]), { stroke: 'c1', strokeWidth: 0.3, name: bi('Panel divider', 'ঘরের বিভাজক') }),
    sign('sign1', 0, 5, 58.6, 20, 13, 'c1', 2.2),
    sign('sign2', 1, 29, 58.6, 20, 13, 'c1', 2.2),
    text('found', 4.6, 73.2, 44.8, 9.2, [
      v('{{found}}', 2.4, 'c2', { weight: 600, max: 2 }),
      v('{{address}}', 2.1, 'line', { weight: 500, max: 2, gap: 0.3 }),
    ], { align: 'center', valign: 'middle' }),
  ],
};
