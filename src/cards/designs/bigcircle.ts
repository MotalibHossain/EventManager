import { ellipse, poly } from '../path';
import type { Design } from '../types';
import { art, bi, box, disc, logo, lost, photo, qr, rows, signs, t, text, v } from './kit';

// Flat shapes and one big round photo that runs off the edge. The pass type is the loudest word on the card.
const balls = (cy: number) => ['teal', 'yellow', 'coral', 'navy', 'teal'].map((c, i) => art('ball' + i, ellipse(1 + i * 13, cy, 6.7), { bleed: true, fill: c, name: bi('Half circle', 'অর্ধবৃত্ত') }));

export const bigcircle: Design = {
  id: 'bigcircle',
  name: bi('Big circle', 'বড় বৃত্ত'),
  note: bi('Conference badge with a very large pass type', 'সম্মেলনের ব্যাজ, পাসের ধরন সবচেয়ে বড় লেখায়'),
  w: 54, h: 86, font: 'anek',
  colors: { navy: '#17264d', coral: '#f4573b', teal: '#00a08f', yellow: '#ffc53a', paper: '#fffaf1', white: '#ffffff', soft: '#5a6176' },
  front: [
    box('paper', -3, -3, 60, 92, 'paper', { bleed: true, name: bi('Background', 'পটভূমি') }),
    art('block', poly([[-3, -3], [57, -3], [57, 43], [-3, 53]]), { bleed: true, fill: 'navy', name: bi('Blue block', 'নীল অংশ') }),
    disc('quarter', -1, -1, 14.4, 'coral', { stick: 'left', name: bi('Quarter circle', 'বৃত্তের অংশ') }),
    disc('quarter-in', -1, -1, 8, 'yellow', { stick: 'left', name: bi('Quarter circle', 'বৃত্তের অংশ') }),
    disc('sun', 39, 34.4, 18.4, 'yellow', { stick: 'right', name: bi('Yellow circle', 'হলুদ বৃত্ত') }),
    photo('photo', 23.4, 17.6, 34.6, 34.6, { mask: 'ellipse', stick: 'right', fill: 'teal+66', figure: 'teal+16' }),
    disc('logo-back', 45.4, 8, 5.2, 'white', { stick: 'right', name: bi('Logo circle', 'লোগোর বৃত্ত') }),
    logo('logo', 40.8, 3.4, 9.2, { stick: 'right' }),
    text('event', 4, 16, 14.8, 29, [v('{{event}}', 4.5, 'white', { weight: 800, width: 75, max: 6, second: 0.66, leading: 1.02 }), v('{{date_short}}', 2.7, 'yellow', { weight: 700, width: 87.5, gap: 1.2, max: 2 })], { valign: 'middle' }),
    text('who', 4, 54.4, 46, 9, [v('{{name}}', 5.4, 'navy', { weight: 600, max: 2, second: 0.72, leading: 1.02 })], { valign: 'bottom' }),
    text('pass', 4, 63.4, 46, 10, [v('{{pass}}', 10, 'coral', { weight: 800, width: 75, upper: true, second: 0.5 })], { valign: 'middle' }),
    text('from', 4, 73, 23, 5.6, [v('{{department}}, {{year}}', 2.9, 'soft', { weight: 600, max: 2, leading: 1.04 })], { valign: 'middle' }),
    text('id', 28, 73.6, 22, 4.4, [t('ID {{member_id}}', 'আইডি {{member_id}}', 2.9, 'navy', { weight: 700 }), t('SL {{sl}}', 'ক্রম {{sl}}', 2.9, 'navy', { weight: 700, unless: 'member_id' })], { align: 'right', valign: 'middle' }),
    ...balls(87),
  ],
  back: [
    box('paper', -3, -3, 60, 92, 'paper', { bleed: true, name: bi('Background', 'পটভূমি') }),
    art('block', poly([[-3, -3], [57, -3], [57, 18.6], [-3, 25]]), { bleed: true, fill: 'navy', name: bi('Blue block', 'নীল অংশ') }),
    disc('quarter', 55, -1, 13, 'coral', { stick: 'right', name: bi('Quarter circle', 'বৃত্তের অংশ') }),
    disc('quarter-in', 55, -1, 7, 'yellow', { stick: 'right', name: bi('Quarter circle', 'বৃত্তের অংশ') }),
    text('event', 4, 3.6, 36, 13, [v('{{event}}', 4.6, 'white', { weight: 800, width: 87.5, max: 2, second: 0.72, leading: 1.04 })], { valign: 'middle' }),
    rows('plan', 4, 27, 24, 22.6, { fields: ['date', 'time', 'venue', 'persons'], layout: 'stack', gap: 0.9, valign: 'middle', label: { size: 2.3, weight: 500, color: 'soft' }, value: { size: 2.9, weight: 700, color: 'navy', max: 2, leading: 1.08 } }),
    qr('qr', 30, 28, 20, 'navy', { back: 'white', pad: 1 }),
    box('panel', 4, 51, 46, 14.4, 'white', { radius: 1.8, name: bi('Signature panel', 'স্বাক্ষরের ঘর') }),
    ...signs(4, 51, 46, 14.4, 'navy', 2.2),
    lost(4, 66.6, 46, 11.6, 'navy', 'soft'),
    ...balls(87),
  ],
};
