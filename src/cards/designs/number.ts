import type { Design } from '../types';
import { bi, box, disc, logo, lost, photo, qr, rows, signs, text, v } from './kit';

// The ID number is the design: as tall as the card, so it can be read from across a hall.
export const number: Design = {
  id: 'number',
  name: bi('Big number', 'বড় নম্বর'),
  note: bi('The ID number runs the whole height of the card', 'আইডি নম্বর কার্ডের পুরো উচ্চতা জুড়ে'),
  w: 54, h: 86, font: 'anek',
  colors: { c1: '#c9f155', ink: '#14200a', white: '#ffffff', soft: '#3c4a2a' },
  front: [
    box('ground', -3, -3, 60, 92, 'c1', { bleed: true, name: bi('Background', 'পটভূমি') }),
    text('number', -28.6, 33.8, 78, 18.4, [v('{{member_id}}', 25, 'ink', { weight: 800, width: 87.5, leading: 0.74 }), v('{{sl}}', 25, 'ink', { weight: 800, width: 125, leading: 0.74, unless: 'member_id' })], { align: 'center', valign: 'middle', rotate: -90, stick: 'left' }),
    text('event', 22, 3.6, 17.6, 9.6, [v('{{event}}', 2.7, 'ink', { weight: 700, width: 87.5, max: 3, second: 0 })], { valign: 'middle' }),
    disc('logo-back', 45.2, 8.4, 5, 'white', { name: bi('Logo circle', 'লোগোর বৃত্ত') }),
    logo('logo', 40.8, 4, 8.8),
    photo('photo', 22, 15.6, 28.2, 31.6, { mask: 'rect', fill: 'c1+55', figure: 'c1-22' }),
    text('who', 22, 48.8, 28.4, 21.6, [
      v('{{name}}', 5.3, 'ink', { weight: 800, width: 87.5, max: 3, second: 0.76, leading: 1.02 }),
      v('{{department}}, {{year}}', 2.8, 'soft', { weight: 600, width: 87.5, gap: 0.6, max: 2 }),
    ], { valign: 'middle' }),
    box('pass-band', 22, 73, 35, 16, 'pass', { bleed: true, name: bi('Pass type block', 'পাসের ধরনের ঘর') }),
    text('pass', 24, 73, 26, 5.8, [v('{{pass}}', 3.8, 'onpass', { weight: 700, width: 87.5 })], { valign: 'middle' }),
    text('small', 24, 77.8, 26, 4.8, [v('SL {{sl}}, {{blood}}', 2.7, 'onpass', { weight: 600, width: 87.5 })], { valign: 'middle' }),
  ],
  back: [
    box('ground', -3, -3, 60, 92, 'ink', { bleed: true, name: bi('Background', 'পটভূমি') }),
    text('org', 4, 3.6, 46, 9.4, [v('{{org}}', 3.1, 'c1', { weight: 700, width: 87.5, max: 2, second: 0.84, leading: 1.12 })], { valign: 'middle' }),
    text('day', 3.4, 13.6, 20, 17, [v('{{d}}', 21, 'c1', { weight: 800, width: 87.5, leading: 0.78 })], { valign: 'middle' }),
    text('month', 25.4, 14.4, 25, 15.4, [v('{{month}} {{y}}', 4, 'white', { weight: 700, width: 87.5, max: 2, leading: 1.06 }), v('{{day}}, {{time}}', 2.8, 'white', { weight: 600, width: 87.5, gap: 0.4, max: 2 })], { valign: 'middle' }),
    text('venue', 4, 31.6, 46, 6.4, [v('{{venue}}', 2.9, 'white', { weight: 600, width: 87.5, max: 2, second: 0 })], { valign: 'middle' }),
    box('qr-back', 4, 39.6, 21, 21, 'c1', { name: bi('Green square', 'সবুজ ঘর') }),
    qr('qr', 6, 41.6, 17, 'ink'),
    rows('plan', 27.4, 39.6, 23, 21, { fields: ['persons', 'paid', 'contact'], layout: 'stack', gap: 0.9, valign: 'middle', label: { size: 2.3, weight: 500, color: 'c1' }, value: { size: 3.2, weight: 700, width: 87.5, color: 'white', leading: 1.1 } }),
    box('panel', -3, 63.4, 60, 25.6, 'c1', { bleed: true, name: bi('Green panel', 'সবুজ অংশ') }),
    ...signs(2.6, 63.6, 48.8, 12.8, 'ink'),
    lost(4, 76.4, 46, 7.2, 'ink'),
  ],
};
