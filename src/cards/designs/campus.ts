import { hill, smooth } from '../path';
import type { Pt } from '../path';
import type { Design } from '../types';
import { art, bi, box, disc, logo, lost, photo, qr, rows, signs, text, v } from './kit';

// The student ID everybody knows: institute on top, portrait in the middle, a ruled list of details under the name.
const EDGE: Pt[] = [[-3, 29], [12, 32.4], [27, 33.4], [42, 32.4], [57, 29]];
const label = { size: 2.3, weight: 500, color: 'soft' };

export const campus: Design = {
  id: 'campus',
  name: bi('Student ID', 'স্টুডেন্ট আইডি'),
  note: bi('The familiar student card with a list of details', 'পরিচিত স্টুডেন্ট কার্ড, নিচে তথ্যের তালিকা'),
  w: 54, h: 86, font: 'hind',
  colors: { paper: '#ffffff', c1: '#7c1736', gold: '#e8b84f', ink: '#1d161a', soft: '#5e5258', line: '#e6dade' },
  front: [
    box('paper', -3, -3, 60, 92, 'paper', { bleed: true, name: bi('Background', 'পটভূমি') }),
    art('head-gold', hill(EDGE.map(([x, y]): Pt => [x, y + 1.3]), -3), { bleed: true, fill: 'gold', name: bi('Gold edge', 'সোনালি ধার') }),
    art('head', hill(EDGE, -3), { bleed: true, fill: 'c1', name: bi('Top part', 'উপরের অংশ') }),
    disc('logo-back', 9.4, 9.2, 5.7, 'paper', { name: bi('Logo circle', 'লোগোর বৃত্ত') }),
    logo('logo', 4.4, 4.2, 10),
    text('org', 16.8, 3.6, 33.6, 11.4, [v('{{org}}', 3.1, 'paper', { weight: 700, max: 3, second: 0.86, leading: 1.14 })], { valign: 'middle' }),
    photo('photo', 15.8, 18, 22.4, 27, { mask: 'rect', radius: 1.2, fill: 'c1+86', figure: 'c1+52', stroke: 'paper', strokeWidth: 1.5 }),
    text('who', 4, 46.4, 46, 11.4, [v('{{name}}', 5.4, 'c1', { weight: 700, max: 2, second: 0.8, leading: 1.06 })], { align: 'center', valign: 'middle' }),
    rows('facts', 6, 58.8, 42, 18.6, { fields: ['member_id', 'department', 'year', 'blood'], layout: 'side', labelWidth: 17, gap: 1.1, rule: 'line', valign: 'middle', label, value: { size: 2.9, weight: 700, color: 'ink', max: 2 } }),
    box('pass-band', -3, 79, 60, 10, 'pass', { bleed: true, name: bi('Pass type band', 'পাসের ধরনের ফিতা') }),
    text('pass', 4, 79, 46, 6.8, [v('{{pass}}', 3.8, 'onpass', { weight: 700 })], { align: 'center', valign: 'middle' }),
  ],
  back: [
    box('paper', -3, -3, 60, 92, 'paper', { bleed: true, name: bi('Background', 'পটভূমি') }),
    box('head-gold', -3, 13, 60, 1.3, 'gold', { bleed: true, name: bi('Gold line', 'সোনালি রেখা') }),
    box('head', -3, -3, 60, 16, 'c1', { bleed: true, name: bi('Top part', 'উপরের অংশ') }),
    text('event', 4, 2, 46, 10, [v('{{event}}', 3.8, 'paper', { weight: 700, max: 2, second: 0.8, leading: 1.1 })], { align: 'center', valign: 'middle' }),
    rows('plan', 5, 16, 44, 15.6, { fields: ['date', 'time', 'venue', 'contact'], layout: 'side', labelWidth: 13, gap: 0.5, valign: 'middle', label, value: { size: 2.6, weight: 700, color: 'ink', max: 2 } }),
    qr('qr', 17.6, 32.6, 18.8, 'ink'),
    ...signs(4, 53.6, 46, 14, 'ink', 2.3),
    art('foot-gold', `M-3 71.4${smooth([[-3, 71.4], [12, 69.4], [27, 68.8], [42, 69.4], [57, 71.4]])}L57 89L-3 89Z`, { bleed: true, fill: 'gold', name: bi('Gold edge', 'সোনালি ধার') }),
    art('foot', `M-3 72.6${smooth([[-3, 72.6], [12, 70.6], [27, 70], [42, 70.6], [57, 72.6]])}L57 89L-3 89Z`, { bleed: true, fill: 'c1', name: bi('Bottom part', 'নিচের অংশ') }),
    lost(5, 72.4, 44, 10.6, 'paper'),
  ],
};
