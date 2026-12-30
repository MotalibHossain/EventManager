import { crescent } from '../path';
import type { Design } from '../types';
import { art, bi, box, disc, logo, photo, qr, sign, t, text, v } from './kit';

// A person held by two hands, under a pink arc.
const held = (cy: number, p: string) => [
  art(p + 'arc', crescent(27, cy, 19.6, 160, 380, 2.2), { name: bi('Pink arc', 'গোলাপি বৃত্তচাপ'), fill: 'c1' }),
  art(p + 'left', crescent(27, cy, 17, 93, 203, 3.7), { name: bi('Left hand', 'বাম হাত'), fill: { from: 'c2', to: 'c3', angle: 20 } }),
  art(p + 'right', crescent(27, cy, 17, -23, 87, 3.7), { name: bi('Right hand', 'ডান হাত'), fill: { from: 'c4', to: 'c5', angle: -20 } }),
];

export const arc: Design = {
  id: 'arc',
  name: bi('Arc', 'বৃত্ত'),
  note: bi('The member held in two hands, under a pink arc', 'দুই হাতের মাঝে সদস্যের ছবি, ওপরে গোলাপি বৃত্তচাপ'),
  w: 54, h: 86, font: 'anek',
  colors: { paper: '#ffffff', ink: '#1b1d36', soft: '#565a75', c1: '#ed1e79', c2: '#7152a2', c3: '#cc1981', c4: '#03add1', c5: '#2d53a4' },
  front: [
    box('paper', -3, -3, 60, 92, 'paper', { bleed: true, name: bi('Background', 'পটভূমি') }),
    logo('logo', 4, 3.8, 8.4),
    text('event', 14, 3.8, 36, 8.4, [v('{{event}}', 3.1, 'ink', { weight: 700, max: 2, second: 0.86, leading: 1.12 })], { valign: 'middle' }),
    ...held(34.6, ''),
    photo('photo', 14.2, 21.8, 25.6, 25.6, { mask: 'ellipse', fill: 'c5+86', figure: 'c5+55' }),
    disc('blood-dot', 40.2, 45.6, 4.5, 'c1-12', { stroke: 'paper', strokeWidth: 0.9, showIf: 'blood', name: bi('Blood group circle', 'রক্তের গ্রুপের বৃত্ত') }),
    text('blood', 36, 42.4, 8.4, 6.4, [v('{{blood}}', 3.6, '#ffffff', { weight: 800 })], { align: 'center', valign: 'middle' }),
    text('who', 3.5, 55.2, 47, 20.6, [
      v('{{name}}', 5.7, 'ink', { weight: 800, max: 2, second: 0.8, leading: 1.08 }),
      v('{{department}}, {{year}}', 3.2, 'soft', { weight: 500, gap: 0.6 }),
      v('{{label.member_id}} {{member_id}}', 3.6, 'c1-20', { weight: 700, gap: 0.5, showIf: 'member_id' }),
    ], { align: 'center', valign: 'middle' }),
    box('foot-left', -3, 78, 30, 11, 'c3', { bleed: true, name: bi('Foot, left', 'নিচের বাম অংশ') }),
    box('foot-right', 27, 78, 30, 11, 'c5', { bleed: true, name: bi('Foot, right', 'নিচের ডান অংশ') }),
    text('pass', 3, 78, 21, 8, [v('{{pass}}', 3.4, '#ffffff', { weight: 700 })], { align: 'center', valign: 'middle' }),
    text('sl', 30, 78, 21, 8, [t('SL {{sl}}', 'ক্রম {{sl}}', 3.4, '#ffffff', { weight: 700 })], { align: 'center', valign: 'middle' }),
  ],
  back: [
    box('paper', -3, -3, 60, 92, 'paper', { bleed: true, name: bi('Background', 'পটভূমি') }),
    ...held(23.4, ''),
    qr('qr', 18.6, 15, 16.8, 'ink'),
    text('when', 4, 43.6, 46, 15.4, [
      v('{{date}}', 3.7, 'ink', { weight: 700, second: 0.86 }),
      v('{{time}}, {{venue}}', 2.8, 'soft', { weight: 500, max: 2, gap: 0.5, second: 0.9 }),
      t('Contact {{contact}}', 'যোগাযোগ {{contact}}', 2.8, 'c1-20', { weight: 700, gap: 0.7 }),
    ], { align: 'center', valign: 'middle' }),
    sign('sign1', 0, 4, 59.4, 21, 12.4, 'ink', 2.3),
    sign('sign2', 1, 29, 59.4, 21, 12.4, 'ink', 2.3),
    box('foot', -3, 74.4, 60, 15, 'c5', { bleed: true, name: bi('Foot', 'নিচের অংশ') }),
    text('found', 3.5, 75.4, 47, 9.4, [
      v('{{found}}', 2.3, '#ffffff', { weight: 700, max: 2 }),
      v('{{address}}', 2.1, '#ffffff', { weight: 500, max: 2, gap: 0.3 }),
    ], { align: 'center', valign: 'middle' }),
  ],
};
