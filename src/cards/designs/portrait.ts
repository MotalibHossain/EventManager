import type { Design } from '../types';
import { bi, box, disc, logo, photo, qr, rows, sign, text, v } from './kit';

// The photo runs to the edges of the card; everything else stays out of its way.
export const portrait: Design = {
  id: 'portrait',
  name: bi('Portrait', 'প্রতিকৃতি'),
  note: bi('Largest photo of all, edge to edge', 'সবচেয়ে বড় ছবি, কার্ডের কিনারা পর্যন্ত'),
  w: 54, h: 86, font: 'hind',
  colors: { paper: '#ffffff', ink: '#17182b', soft: '#565a75', c1: '#2d53a4' },
  front: [
    box('paper', -3, -3, 60, 92, 'paper', { bleed: true, name: bi('Background', 'পটভূমি') }),
    photo('photo', -3, -3, 60, 57.6, { mask: 'rect', bleed: true, fill: 'c1+80', figure: 'c1+45' }),
    disc('logo-back', 10, 10, 6.4, 'paper', { name: bi('Logo circle', 'লোগোর বৃত্ত') }),
    logo('logo', 4.4, 4.4, 11.2),
    box('strip', -3, 50, 60, 6, 'ink', { bleed: true, name: bi('Event strip', 'অনুষ্ঠানের ফিতা') }),
    text('event', 4, 50, 46, 6, [v('{{event}}', 2.7, '#ffffff', { weight: 600, second: 0 })], { valign: 'middle' }),
    text('who', 4, 57.4, 37, 14.2, [
      v('{{name}}', 5.2, 'ink', { weight: 700, max: 2, second: 0.8, leading: 1.06 }),
      v('{{department}}, {{year}}', 2.9, 'soft', { weight: 500, gap: 0.4 }),
    ], { valign: 'middle' }),
    rows('facts', 4, 73, 37, 9.6, {
      fields: ['member_id', 'blood', 'sl'], layout: 'stack', cols: 3, valign: 'middle',
      label: { size: 2, weight: 500, color: 'soft' }, value: { size: 3, weight: 700, color: 'ink', leading: 1.1 },
    }),
    box('pass-bar', 43.4, 56, 14, 33, 'pass', { bleed: true, name: bi('Pass type bar', 'পাসের ধরনের ফিতা') }),
    text('pass', 34.9, 65.8, 27.6, 8, [v('{{pass}}', 5, 'onpass', { weight: 700 })], { align: 'center', valign: 'middle', rotate: -90, stick: 'right' }),
  ],
  back: [
    box('paper', -3, -3, 60, 92, 'c1', { bleed: true, name: bi('Blue ground', 'নীল পটভূমি') }),
    text('title', 4, 4, 46, 13, [v('{{event}}', 5.4, '#ffffff', { weight: 700, max: 2, second: 0.7, leading: 1.08 })], { valign: 'middle' }),
    rows('plan', 4, 19, 46, 24.4, {
      fields: ['date', 'time', 'venue', 'persons', 'paid', 'contact'], layout: 'side', labelWidth: 14, gap: 1, rule: 'c1+30', valign: 'middle',
      label: { size: 2.4, weight: 500, color: 'c1+78' }, value: { size: 2.8, weight: 700, color: '#ffffff', max: 2 },
    }),
    box('panel', -3, 46, 60, 43, 'paper', { bleed: true, name: bi('White panel', 'সাদা অংশ') }),
    sign('sign1', 0, 4, 47.4, 21.6, 13.4, 'ink', 2.3),
    sign('sign2', 1, 28.4, 47.4, 21.6, 13.4, 'ink', 2.3),
    qr('qr', 32.8, 64.6, 17.2, 'ink'),
    text('found', 4, 64.6, 26.6, 17.2, [
      v('{{found}}', 2.7, 'ink', { weight: 700, max: 3 }),
      v('{{address}}', 2.2, 'soft', { weight: 500, max: 4, gap: 0.5 }),
    ], { valign: 'middle' }),
  ],
};
