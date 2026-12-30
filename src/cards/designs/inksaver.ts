import { line, rect } from '../path';
import type { Design } from '../types';
import { art, bi, logo, photo, qr, rows, sign, box, text, v } from './kit';

// Only lines and type: prints cleanly on a plain black and white printer and uses very little ink.
export const inksaver: Design = {
  id: 'inksaver',
  name: bi('Ink saver', 'কম কালি'),
  note: bi('Black lines only, for a plain office printer', 'শুধু কালো রেখা, সাধারণ অফিস প্রিন্টারের জন্য'),
  w: 54, h: 86, font: 'hind',
  colors: { paper: '#ffffff', ink: '#000000', soft: '#3d3d3d' },
  front: [
    box('paper', -3, -3, 60, 92, 'paper', { bleed: true, name: bi('Background', 'পটভূমি') }),
    art('frame', rect(2.6, 2.6, 48.8, 80.8, 2.2) + rect(3.5, 3.5, 47, 79, 1.4), { stroke: 'ink', strokeWidth: 0.22, name: bi('Double frame', 'দ্বৈত ফ্রেম') }),
    logo('logo', 5.6, 5.4, 9.4),
    text('event', 16.6, 5.4, 32, 9.4, [v('{{event}}', 3.3, 'ink', { weight: 700, max: 2, second: 0.84, leading: 1.14 })], { valign: 'middle' }),
    art('rule1', line([5.6, 16.8], [48.4, 16.8]), { stroke: 'ink', strokeWidth: 0.35, name: bi('Rule, top', 'উপরের রেখা') }),
    photo('photo', 5.6, 19.2, 20, 24.4, { mask: 'rect', radius: 0.8, fill: '#ffffff', figure: '#d9d9d9', stroke: 'ink', strokeWidth: 0.35 }),
    text('sl', 28.6, 18.6, 19.8, 15.4, [v('{{label.sl}}', 2.4, 'soft', { weight: 500 }), v('{{sl}}', 11.4, 'ink', { weight: 700, leading: 0.94 })], { valign: 'top' }),
    text('pass', 28.6, 35.6, 19.8, 8, [v('{{pass}}', 4, 'ink', { weight: 700, max: 2, leading: 1.02 })], { valign: 'bottom' }),
    text('who', 5.6, 45.6, 42.8, 12.6, [v('{{name}}', 5.2, 'ink', { weight: 700, max: 2, second: 0.8, leading: 1.06 })], { valign: 'middle' }),
    rows('facts', 5.6, 59, 42.8, 22, {
      fields: ['member_id', 'department', 'year', 'blood', 'district'], layout: 'side', labelWidth: 18, gap: 1.1, rule: '#8a8a8a', valign: 'middle',
      label: { size: 2.5, weight: 500, color: 'soft' }, value: { size: 3, weight: 700, color: 'ink' },
    }),
  ],
  back: [
    box('paper', -3, -3, 60, 92, 'paper', { bleed: true, name: bi('Background', 'পটভূমি') }),
    art('frame', rect(2.6, 2.6, 48.8, 80.8, 2.2) + rect(3.5, 3.5, 47, 79, 1.4), { stroke: 'ink', strokeWidth: 0.22, name: bi('Double frame', 'দ্বৈত ফ্রেম') }),
    text('title', 5.6, 5, 42.8, 10.6, [v('{{org}}', 2.9, 'ink', { weight: 700, max: 2, leading: 1.16 })], { align: 'center', valign: 'middle' }),
    art('rule1', line([5.6, 16.8], [48.4, 16.8]), { stroke: 'ink', strokeWidth: 0.35, name: bi('Rule, top', 'উপরের রেখা') }),
    rows('plan', 5.6, 18, 42.8, 23, {
      fields: ['date', 'time', 'venue', 'persons', 'paid', 'contact'], layout: 'side', labelWidth: 13, gap: 0.8, rule: '#8a8a8a', valign: 'middle',
      label: { size: 2.4, weight: 500, color: 'soft' }, value: { size: 2.6, weight: 700, color: 'ink', max: 2 },
    }),
    qr('qr', 5.6, 43, 16.6, 'ink'),
    text('found', 24.4, 43, 24, 16.6, [
      v('{{found}}', 2.5, 'ink', { weight: 700, max: 3 }),
      v('{{address}}', 2.2, 'soft', { weight: 500, max: 4, gap: 0.5 }),
    ], { valign: 'middle' }),
    art('rule2', line([5.6, 61.4], [48.4, 61.4]), { stroke: 'ink', strokeWidth: 0.35, name: bi('Rule, bottom', 'নিচের রেখা') }),
    sign('sign1', 0, 5.6, 63.4, 20, 16.6, 'ink', 2.3),
    sign('sign2', 1, 28.4, 63.4, 20, 16.6, 'ink', 2.3),
  ],
};
