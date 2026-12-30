import { ellipse, line } from '../path';
import type { Design } from '../types';
import { art, bi, box, disc, logo, photo, qr, rows, sign, text, v } from './kit';

// An entry ticket: the date is the loudest thing, and the tear line parts "which event" from "who may enter".
const tear = (y: number, ground: string, dash: string) => [
  art('notches', ellipse(-0.4, y, 2.9) + ellipse(54.4, y, 2.9), { fill: ground, bleed: true, name: bi('Notches', 'খাঁজ') }),
  art('tear', line([4.4, y], [49.6, y]), { stroke: dash, strokeWidth: 0.45, dash: [0.02, 1.7], name: bi('Tear line', 'ছেঁড়ার দাগ') }),
];

export const ticket: Design = {
  id: 'ticket',
  name: bi('Ticket', 'টিকিট'),
  note: bi('Big date, meal count and a QR for the gate', 'বড় তারিখ, খাবারের সংখ্যা ও গেটের জন্য কিউআর'),
  w: 54, h: 86, font: 'anek',
  colors: { paper: '#ffffff', ink: '#1b1d36', soft: '#565a75', c1: '#f8931f' },
  front: [
    box('paper', -3, -3, 60, 92, 'paper', { bleed: true, name: bi('Background', 'পটভূমি') }),
    box('head', -3, -3, 60, 39.4, 'c1', { bleed: true, name: bi('Orange part', 'কমলা অংশ') }),
    disc('logo-back', 9, 9, 5.3, 'paper', { name: bi('Logo circle', 'লোগোর বৃত্ত') }),
    logo('logo', 4.3, 4.3, 9.4),
    text('event', 16.4, 3.8, 33.6, 10.4, [v('{{event}}', 3.4, 'ink', { weight: 700, max: 2, second: 0.82, leading: 1.12 })], { valign: 'middle' }),
    text('day', 3.2, 14.6, 26, 20.4, [v('{{d}}', 25, 'ink', { weight: 800, width: 75, leading: 0.8 })], { valign: 'middle' }),
    text('month', 28.8, 16.2, 21.8, 17.4, [
      v('{{month}} {{y}}', 4.2, 'ink', { weight: 700, width: 87.5, max: 2, leading: 1.02 }),
      v('{{day}}', 3.1, 'ink', { weight: 600, gap: 0.5 }),
      v('{{time}}', 3.1, 'ink', { weight: 600 }),
    ], { valign: 'middle' }),
    ...tear(36.4, 'paper', 'paper'),
    photo('photo', 4, 41.4, 15.4, 18.8, { mask: 'rect', radius: 1.2, fill: 'c1+84', figure: 'c1+42' }),
    text('who', 21.8, 40.8, 28.4, 20, [
      v('{{name}}', 4.6, 'ink', { weight: 800, width: 87.5, max: 3, second: 0.8, leading: 1.04 }),
      v('{{department}}, {{year}}', 2.8, 'soft', { weight: 500, gap: 0.7, max: 2 }),
    ], { valign: 'middle' }),
    rows('facts', 4, 63.2, 26, 13.2, {
      fields: ['member_id', 'sl', 'blood', 'persons'], layout: 'stack', cols: 2, gap: 0.9, valign: 'middle',
      label: { size: 2, weight: 500, color: 'soft' }, value: { size: 3.5, weight: 700, width: 87.5, color: 'ink', leading: 1.04 },
    }),
    qr('qr', 32.6, 63, 17.4, 'ink'),
    box('pass-band', 4, 77.6, 26, 5, 'pass', { radius: 0.9, name: bi('Pass type label', 'পাসের ধরন') }),
    text('pass', 5, 77.6, 24, 5, [v('{{pass}}', 3.1, 'onpass', { weight: 700 })], { align: 'center', valign: 'middle' }),
  ],
  back: [
    box('paper', -3, -3, 60, 92, 'c1', { bleed: true, name: bi('Orange ground', 'কমলা পটভূমি') }),
    text('title', 4, 4.4, 46, 13.4, [
      v('{{org_short}}', 3.1, 'ink', { weight: 700 }),
      v('{{event}}', 5, 'ink', { weight: 800, width: 87.5, max: 2, leading: 1.02, gap: 0.4 }),
    ], { valign: 'middle' }),
    rows('plan', 4, 19.6, 46, 22.6, {
      fields: ['date', 'time', 'venue', 'persons', 'paid', 'contact'], layout: 'side', labelWidth: 14, gap: 0.8, rule: 'c1-24', valign: 'middle',
      label: { size: 2.4, weight: 500, color: 'ink' }, value: { size: 2.8, weight: 700, color: 'ink', max: 2 },
    }),
    ...tear(45.4, 'paper', 'ink'),
    box('panel', 4, 49.8, 46, 17.6, 'paper', { radius: 1.4, name: bi('Signature panel', 'স্বাক্ষরের ঘর') }),
    sign('sign1', 0, 6, 51.2, 20, 14.8, 'ink', 2.3),
    sign('sign2', 1, 28, 51.2, 20, 14.8, 'ink', 2.3),
    text('found', 4, 69.4, 46, 13, [
      v('{{found}}', 2.8, 'ink', { weight: 700, max: 2 }),
      v('{{address}}', 2.3, 'ink', { weight: 500, max: 3, gap: 0.4 }),
    ], { valign: 'middle' }),
  ],
};
