import type { Design } from '../types';
import { bi, box, disc, logo, lost, photo, qr, rows, signs, t, text, v } from './kit';

// A college jacket: the passing year stands on it like a player's number, because at a reunion the first question is "which batch?".
const bands = (y: number) => [
  box('band1', -3, y, 60, 2.2, 'c2', { bleed: true, name: bi('Red stripe', 'লাল দাগ') }),
  box('band2', -3, y + 3, 60, 1, 'cream', { bleed: true, name: bi('Light stripe', 'হালকা দাগ') }),
  box('band3', -3, y + 4.8, 60, 2.2, 'c2', { bleed: true, name: bi('Red stripe', 'লাল দাগ') }),
];
const big = (color: string) => [v('{{year}}', 26, color, { weight: 800, width: 87.5, leading: 0.76 }), v('{{org_short}}', 18, color, { weight: 800, leading: 0.8, unless: 'year' })];

export const batch: Design = {
  id: 'batch',
  name: bi('Batch year', 'ব্যাচের সাল'),
  note: bi('The passing year as large as a player number, for a reunion', 'পাসের সাল খেলোয়াড়ের জার্সির মতো বড়, পুনর্মিলনীর জন্য'),
  w: 54, h: 86, font: 'anek',
  colors: { c1: '#14244d', c2: '#d62a40', cream: '#fff0d6', gold: '#f6b73c', white: '#ffffff' },
  front: [
    box('ground', -3, -3, 60, 92, 'c1', { bleed: true, name: bi('Jacket', 'জ্যাকেট') }),
    disc('logo-back', 9, 8, 5, 'white', { name: bi('Logo circle', 'লোগোর বৃত্ত') }),
    logo('logo', 4.6, 3.6, 8.8),
    text('event', 15.8, 3.4, 34.6, 9.2, [v('{{event}}', 3.1, 'cream', { weight: 700, width: 87.5, max: 2, second: 0.84, leading: 1.12 })], { valign: 'middle' }),
    text('year-shade', 4, 14.8, 48, 18, big('c2'), { align: 'center', valign: 'middle' }),
    text('year', 3, 13.8, 48, 18, big('cream'), { align: 'center', valign: 'middle' }),
    photo('photo', 14.4, 33.4, 25.2, 25.2, { mask: 'ellipse', fill: 'c1+72', figure: 'c1+40', stroke: 'gold', strokeWidth: 1.1 }),
    text('who', 4, 59.4, 46, 12.6, [
      v('{{name}}', 5.5, 'white', { weight: 800, width: 87.5, max: 2, second: 0.76, leading: 1.04 }),
      v('{{department}}', 3.1, 'gold', { weight: 600, width: 87.5, gap: 0.2 }),
    ], { align: 'center', valign: 'middle' }),
    ...bands(72.6),
    text('id', 4, 79.8, 22, 3.6, [v('{{member_id}}', 3, 'cream', { weight: 700, width: 87.5 }), t('SL {{sl}}', 'ক্রম {{sl}}', 3, 'cream', { weight: 700, unless: 'member_id' })], { valign: 'middle' }),
    text('pass', 27, 79.8, 23, 3.6, [v('{{pass}}', 3, 'cream', { weight: 700, width: 87.5 })], { align: 'right', valign: 'middle' }),
  ],
  back: [
    box('ground', -3, -3, 60, 92, 'cream', { bleed: true, name: bi('Background', 'পটভূমি') }),
    box('head', -3, -3, 60, 18.4, 'c1', { bleed: true, name: bi('Top part', 'উপরের অংশ') }),
    text('title', 4, 2.6, 46, 11.4, [v('{{greeting}}', 3.6, 'cream', { weight: 700, width: 87.5, max: 3, second: 0, leading: 1.1 })], { align: 'center', valign: 'middle' }),
    ...bands(17),
    qr('qr', 4, 27.4, 20, 'c1'),
    rows('plan', 26.6, 26.4, 24, 22, { fields: ['date', 'time', 'venue'], layout: 'stack', gap: 0.7, valign: 'middle', label: { size: 2.2, weight: 600, color: 'c2' }, value: { size: 2.8, weight: 700, width: 87.5, color: 'c1', max: 2, leading: 1.08 } }),
    box('panel', 4, 51, 46, 14, 'white', { radius: 1.2, name: bi('Signature panel', 'স্বাক্ষরের ঘর') }),
    ...signs(4, 51, 46, 14, 'c1'),
    lost(4, 66.2, 46, 8.4, 'c1'),
    box('foot', -3, 76.4, 60, 13, 'c1', { bleed: true, name: bi('Bottom part', 'নিচের অংশ') }),
    rows('money', 4, 77, 46, 6.4, { fields: ['persons', 'paid', 'contact'], layout: 'stack', cols: 3, valign: 'middle', label: { size: 2.1, weight: 500, color: 'gold' }, value: { size: 2.8, weight: 700, width: 87.5, color: 'cream', leading: 1.05 } }),
  ],
};
