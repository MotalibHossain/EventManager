import type { Design } from '../types';
import { bi, box, disc, logo, lost, photo, qr, rows, signs, text, v } from './kit';

// A student ID lying sideways, the shape of a bank card: portrait on a dark side panel, details beside it.
export const campuswide: Design = {
  id: 'campuswide',
  name: bi('Student ID, wide', 'স্টুডেন্ট আইডি, আড়াআড়ি'),
  note: bi('Shaped like a bank card, with the QR on the front', 'ব্যাংক কার্ডের মতো আড়াআড়ি, সামনেই কিউআর'),
  w: 86, h: 54, font: 'anek',
  colors: { paper: '#ffffff', c1: '#12385f', c2: '#2c97d3', ink: '#131b26', soft: '#4c5a6b', pale: '#e8f1f8' },
  front: [
    box('paper', -3, -3, 92, 60, 'paper', { bleed: true, name: bi('Background', 'পটভূমি') }),
    box('side', -3, -3, 31, 60, 'c1', { bleed: true, name: bi('Side panel', 'পাশের অংশ') }),
    box('side-line', 28, -3, 1.2, 60, 'c2', { bleed: true, name: bi('Blue line', 'নীল রেখা') }),
    photo('photo', 4, 4, 20.6, 25.4, { mask: 'rect', radius: 1.2, fill: 'c1+72', figure: 'c1+38' }),
    text('id', 3.4, 30.6, 21.8, 8.6, [v('{{label.member_id}}', 2.2, 'c2+55', { weight: 500, showIf: 'member_id' }), v('{{member_id}}', 4.4, 'paper', { weight: 700, width: 87.5 }), v('SL {{sl}}', 4.4, 'paper', { weight: 700, unless: 'member_id' })], { align: 'center', valign: 'middle' }),
    box('pass-band', 4, 41.4, 20.6, 7.6, 'pass', { radius: 1, stroke: 'paper', strokeWidth: 0.35, name: bi('Pass type label', 'পাসের ধরন') }),
    text('pass', 5, 41.4, 18.6, 7.6, [v('{{pass}}', 3.4, 'onpass', { weight: 700, width: 87.5 })], { align: 'center', valign: 'middle' }),
    logo('logo', 32, 3.6, 9.6),
    text('org', 43.4, 3.4, 38.8, 10, [v('{{org}}', 3.1, 'c1', { weight: 700, width: 87.5, max: 2, second: 0.86, leading: 1.12 })], { valign: 'middle' }),
    text('who', 32.4, 15.4, 49.6, 12, [v('{{name}}', 6, 'ink', { weight: 800, width: 87.5, max: 2, second: 0.76, leading: 1.04 })], { valign: 'middle' }),
    rows('facts', 32.4, 28.4, 33, 17, { fields: ['department', 'year', 'blood', 'sl'], layout: 'stack', cols: 2, gap: 1, valign: 'middle', label: { size: 2.2, weight: 500, color: 'soft' }, value: { size: 3.3, weight: 700, width: 87.5, color: 'ink', leading: 1.1, max: 2 } }),
    qr('qr', 67.4, 29, 14.6, 'ink'),
    text('event', 32.4, 46.6, 49.6, 4.6, [v('{{event}}', 2.6, 'soft', { weight: 600, width: 87.5, second: 0 })], { valign: 'middle' }),
  ],
  back: [
    box('paper', -3, -3, 92, 60, 'paper', { bleed: true, name: bi('Background', 'পটভূমি') }),
    box('head', -3, -3, 92, 15, 'c1', { bleed: true, name: bi('Top band', 'উপরের অংশ') }),
    box('head-line', -3, 12, 92, 1.2, 'c2', { bleed: true, name: bi('Blue line', 'নীল রেখা') }),
    disc('logo-back', 76.4, 6, 4.4, 'paper', { name: bi('Logo circle', 'লোগোর বৃত্ত') }),
    logo('logo', 72.5, 2.1, 7.8),
    text('event', 4, 1.6, 65, 8.8, [v('{{event}}', 4.2, 'paper', { weight: 700, width: 87.5, max: 2, second: 0.76, leading: 1.06 })], { valign: 'middle' }),
    rows('plan', 4, 15, 55, 13.6, { fields: ['date', 'time', 'venue', 'contact'], layout: 'side', labelWidth: 13, gap: 0.5, valign: 'middle', label: { size: 2.4, weight: 500, color: 'soft' }, value: { size: 2.8, weight: 700, width: 87.5, color: 'ink' } }),
    qr('qr', 62.4, 15.8, 19.6, 'ink'),
    ...signs(4, 29.6, 55, 13.8, 'ink', 2.3),
    box('foot', -3, 45, 92, 12, 'pale', { bleed: true, name: bi('Pale band', 'হালকা অংশ') }),
    lost(4, 45.4, 78, 6.6, 'ink', 'soft'),
  ],
};
