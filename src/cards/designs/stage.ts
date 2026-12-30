import { poly } from '../path';
import type { Design } from '../types';
import { art, bi, box, disc, logo, lost, photo, qr, rows, signs, t, text, v } from './kit';
import { crowd } from './ornaments';

// A concert seen from the back of the hall: spotlights above, hands in the air below.
const BEAMS = [poly([[2, -3], [5, -3], [45, 60], [21, 64]]), poly([[17, -3], [19.6, -3], [25, 64], [2, 64]]), poly([[34.4, -3], [37, -3], [52, 64], [29, 64]]), poly([[49, -3], [52, -3], [33, 64], [9, 60]])];
const hall = [
  box('ground', -3, -3, 60, 92, { from: 'night', via: 'c1', to: 'c2', angle: 90 }, { bleed: true, name: bi('Hall', 'হলরুম') }),
  ...BEAMS.map((d, i) => art('beam' + i, d, { bleed: true, fill: 'light', opacity: 0.13, name: bi('Spotlight', 'আলো') })),
];
const people = (up = 0) => [art('crowd-far', crowd(7, 71.4 - up, 2.3, 90), { bleed: true, fill: 'c1-34', name: bi('Crowd', 'দর্শক') }), art('crowd', crowd(23, 75.6 - up, 3, 90), { bleed: true, fill: 'night', name: bi('Crowd', 'দর্শক') })];

export const stage: Design = {
  id: 'stage',
  name: bi('Stage lights', 'মঞ্চের আলো'),
  note: bi('Spotlights and a crowd, for a concert or cultural night', 'মঞ্চের আলো ও দর্শক, সাংস্কৃতিক সন্ধ্যার জন্য'),
  w: 54, h: 86, font: 'anek',
  colors: { night: '#180f3f', c1: '#76209f', c2: '#f22d83', light: '#ffe3f4', white: '#ffffff', ink: '#1d1147' },
  front: [
    ...hall, ...people(),
    text('org', 4, 2.9, 22, 3.8, [v('{{org_short}}', 2.6, 'white', { weight: 700 })], { valign: 'middle' }),
    text('date', 24, 2.9, 26, 3.8, [v('{{date_short}}', 2.6, 'white', { weight: 600 })], { align: 'right', valign: 'middle' }),
    text('event', 4, 7.3, 46, 9.6, [v('{{event}}', 5, 'white', { font: 'baloo', weight: 800, max: 2, second: 0.72, leading: 1 })], { align: 'center', valign: 'middle' }),
    disc('halo', 27, 33.6, 15.4, undefined, { stroke: 'light', strokeWidth: 0.55, dash: [1.5, 1.3], name: bi('Light ring', 'আলোর বলয়') }),
    photo('photo', 13.6, 20.2, 26.8, 26.8, { mask: 'ellipse', fill: 'c2+58', figure: 'c1+22', stroke: 'white', strokeWidth: 0.9 }),
    text('who', 3.4, 49.6, 47.2, 11.6, [v('{{name}}', 7, 'white', { weight: 800, width: 75, max: 2, second: 0.7, leading: 1 })], { align: 'center', valign: 'middle' }),
    box('pass-band', 14.6, 62, 24.8, 5.8, 'pass', { radius: 2.9, stroke: 'white', strokeWidth: 0.4, name: bi('Pass type label', 'পাসের ধরন') }),
    text('pass', 16, 62, 22, 5.8, [v('{{pass}}', 3.2, 'onpass', { weight: 700 })], { align: 'center', valign: 'middle' }),
    text('id', 4, 79, 30, 4.6, [t('ID {{member_id}}', 'আইডি {{member_id}}', 3.1, 'white', { weight: 700 })], { valign: 'middle' }),
    text('sl', 32, 79, 18, 4.6, [t('SL {{sl}}', 'ক্রম {{sl}}', 3.1, 'white', { weight: 700 })], { align: 'right', valign: 'middle' }),
  ],
  back: [
    ...hall, ...people(4.4),
    disc('logo-back', 8.6, 8.8, 5.2, 'white', { name: bi('Logo circle', 'লোগোর বৃত্ত') }),
    logo('logo', 4, 4.2, 9.2),
    text('event', 16, 3.6, 34, 10.6, [v('{{event}}', 4, 'white', { font: 'baloo', weight: 800, max: 2, second: 0.74, leading: 1 })], { valign: 'middle' }),
    rows('plan', 4, 17.2, 25, 28, { fields: ['date', 'time', 'venue', 'persons'], layout: 'stack', gap: 1, valign: 'middle', label: { size: 2.3, weight: 500, color: 'light' }, value: { size: 2.9, weight: 700, color: 'white', max: 2, leading: 1.08 } }),
    qr('qr', 30.6, 21, 19.6, 'ink', { back: 'white', pad: 1.3 }),
    box('panel', 4, 48, 46, 15.4, 'white', { radius: 1.8, name: bi('Signature panel', 'স্বাক্ষরের ঘর') }),
    ...signs(4, 48, 46, 15.4, 'ink', 2.2),
    lost(6, 75.4, 42, 8.4, 'white'),
  ],
};
