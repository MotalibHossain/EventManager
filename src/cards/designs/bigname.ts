import type { Design } from '../types';
import { bi, box, disc, logo, qr, rows, sign, t, text, v } from './kit';

// Read from across the room: the name fills the card, on the colour of the pass type. Needs no photo.
export const bigname: Design = {
  id: 'bigname',
  name: bi('Big name', 'বড় নাম'),
  note: bi('No photo needed. The colour shows the pass type', 'ছবি লাগে না। রং দেখেই পাসের ধরন বোঝা যায়'),
  w: 54, h: 86, font: 'anek',
  colors: { paper: '#ffffff', ink: '#1b1d36', soft: '#565a75' },
  front: [
    box('paper', -3, -3, 60, 92, 'paper', { bleed: true, name: bi('Background', 'পটভূমি') }),
    box('field', -3, -3, 60, 60, 'pass', { bleed: true, name: bi('Pass colour', 'পাসের রং') }),
    disc('logo-back', 9.2, 9.2, 5.4, '#ffffff', { name: bi('Logo circle', 'লোগোর বৃত্ত') }),
    logo('logo', 4.4, 4.4, 9.6),
    text('event', 16.6, 4, 33.4, 10.4, [v('{{event}}', 3.2, 'onpass', { weight: 600, max: 2, second: 0.86, leading: 1.14 })], { valign: 'middle' }),
    text('name', 4, 16.4, 46, 38, [v('{{name}}', 14.4, 'onpass', { weight: 800, max: 4, second: 0.56, leading: 0.92 })], { valign: 'bottom' }),
    text('pass', 4, 59.6, 46, 6.4, [v('{{pass}}', 5, 'pass', { weight: 800, leading: 1.1 })], { valign: 'middle' }),
    rows('facts', 4, 67.4, 46, 15, {
      fields: ['department', 'year', 'member_id', 'blood', 'sl'], layout: 'stack', cols: 2, gap: 0.9, valign: 'top',
      label: { size: 2, weight: 500, color: 'soft', leading: 1.05 }, value: { size: 3.2, weight: 700, color: 'ink', leading: 1.04 },
    }),
  ],
  back: [
    box('paper', -3, -3, 60, 92, 'paper', { bleed: true, name: bi('Background', 'পটভূমি') }),
    qr('qr', 4, 4, 22, 'ink'),
    text('org', 28.6, 4, 21.4, 22, [
      v('{{org_short}}', 5, 'pass', { weight: 800 }),
      v('{{event}}', 3, 'ink', { weight: 600, max: 4, gap: 0.5, leading: 1.14 }),
    ], { valign: 'middle' }),
    box('field', -3, 29, 60, 27.6, 'pass', { bleed: true, name: bi('Pass colour', 'পাসের রং') }),
    text('when', 4, 30.6, 46, 24.4, [
      v('{{date}}', 5.4, 'onpass', { weight: 800, width: 87.5, max: 2, leading: 1.04 }),
      v('{{time}}', 4.2, 'onpass', { weight: 700, width: 87.5, gap: 0.6 }),
      v('{{venue}}', 3, 'onpass', { weight: 500, max: 2, gap: 0.6 }),
      t('Contact {{contact}}', 'যোগাযোগ {{contact}}', 3, 'onpass', { weight: 700, gap: 0.4 }),
    ], { valign: 'middle' }),
    sign('sign1', 0, 4, 58.4, 21.6, 13.6, 'ink', 2.3),
    sign('sign2', 1, 28.4, 58.4, 21.6, 13.6, 'ink', 2.3),
    text('found', 4, 73.6, 46, 9, [
      v('{{found}}', 2.6, 'ink', { weight: 700, max: 2 }),
      v('{{address}}', 2.1, 'soft', { weight: 500, max: 2, gap: 0.3 }),
    ], { valign: 'middle' }),
  ],
};
