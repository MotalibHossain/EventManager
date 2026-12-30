import { around, line, poly } from '../path';
import type { Pt } from '../path';
import type { Design } from '../types';
import { art, bi, box, disc, logo, lost, plan, qr, rows, signs, t, text, v } from './kit';
import { pin, pinEye } from './ornaments';

// A posted invitation: big date in front of the sun, a stamp with the logo, and the guest's name on the address line.
const wave = (x: number, y: number) => [0, 1.5, 3].map(o => `M${x} ${y + o}C${x + 2.4} ${y + o - 1.4} ${x + 3.6} ${y + o + 1.4} ${x + 6} ${y + o}C${x + 8.4} ${y + o - 1.4} ${x + 9.6} ${y + o + 1.4} ${x + 12} ${y + o}`).join('');
const teeth = (() => { const p: Pt[] = [[-3, 41.6]]; for (let x = -3; x < 89; x += 4.6) p.push([x + 2.3, 39.6], [x + 4.6, 41.6]); return poly([...p, [89, 57], [-3, 57]]); })();
const stamp = (() => { const p: Pt[] = [], [x, y, w, h] = [68.4, 3.4, 13.6, 16], s = 1.36; for (let i = 0; i < 10; i++) p.push([x + i * s, y], [x + (i + 0.5) * s, y + 0.5]); for (let i = 0; i < 12; i++) p.push([x + w, y + i * (h / 12)], [x + w - 0.5, y + (i + 0.5) * (h / 12)]); for (let i = 0; i < 10; i++) p.push([x + w - i * s, y + h], [x + w - (i + 0.5) * s, y + h - 0.5]); for (let i = 0; i < 12; i++) p.push([x, y + h - i * (h / 12)], [x + 0.5, y + h - (i + 0.5) * (h / 12)]); return poly(p); })();
const rays = around(poly([[14.6, 2.6], [16.6, -0.4], [18.6, 2.6]]), 16.6, 15.8, 14);

export const dawat: Design = {
  id: 'dawat',
  name: bi('Dawat card', 'দাওয়াত পত্র'),
  note: bi('Like a posted invitation: big date, stamp and the name of the guest', 'ডাকে পাঠানো দাওয়াতের মতো: বড় তারিখ, ডাকটিকিট ও অতিথির নাম'),
  w: 86, h: 54, font: 'baloo',
  colors: { red: '#cf1f2e', deep: '#9a1220', sun: '#ffbf34', paper: '#fffaf0', white: '#ffffff', ink: '#3a1216', soft: '#7a5558' },
  front: [
    box('paper', -3, -3, 92, 60, 'paper', { bleed: true, name: bi('Paper', 'কাগজ') }),
    art('rays', rays, { fill: 'sun', name: bi('Sun rays', 'সূর্যের কিরণ') }),
    disc('sun', 16.6, 15.8, 11.4, 'sun', { name: bi('Sun', 'সূর্য') }),
    text('d', 4, 5.4, 25.2, 14.6, [v('{{d}}', 14.6, 'red', { weight: 800, second: 0 })], { align: 'center', valign: 'middle' }),
    text('month', 7.7, 18.4, 17.8, 5.4, [v('{{month}} {{y}}', 3.6, 'deep', { weight: 800, second: 0 })], { align: 'center', valign: 'middle' }),
    text('when', 3.6, 32, 26, 7.4, [v('{{day}}', 3, 'ink', { weight: 700, second: 0 }), v('{{time}}', 3, 'ink', { weight: 700, second: 0 })], { align: 'center', valign: 'middle' }),
    art('fold', line([31.4, 4], [31.4, 37.6]), { stroke: 'red', strokeWidth: 0.25, dash: [0.9, 0.9], name: bi('Fold line', 'ভাঁজের দাগ') }),
    text('word', 34, 2.6, 33, 8.6, [t('Invitation', 'দাওয়াত পত্র', 7.4, 'red', { font: 'galada', second: 0 })], { valign: 'middle' }),
    text('event', 34, 11.6, 33, 13.6, [v('{{event}}', 4.8, 'ink', { weight: 800, max: 3, second: 0.7, leading: 0.98 })], { valign: 'middle' }),
    art('stamp', stamp, { fill: 'white', stroke: 'red', strokeWidth: 0.25, stick: 'right', name: bi('Stamp', 'ডাকটিকিট') }),
    box('stamp-in', 69.8, 4.8, 10.8, 13.2, 'sun+66', { stick: 'right', name: bi('Stamp', 'ডাকটিকিট') }),
    logo('logo', 70.6, 5.4, 9.2, { stick: 'right' }),
    text('stamp-text', 69.8, 14.4, 10.8, 3.4, [v('{{org_short}}', 2.6, 'deep', { weight: 800 })], { align: 'center', valign: 'middle', stick: 'right' }),
    art('postmark', wave(61.6, 9), { stroke: 'soft', strokeWidth: 0.25, opacity: 0.7, name: bi('Postmark', 'ডাকের ছাপ') }),
    text('to', 34, 27, 48, 9.6, [t('To {{name}}', 'প্রাপক: {{name}}', 4.2, 'deep', { weight: 800, second: 0.76, leading: 1 }), v('{{department}}, {{year}}', 2.7, 'soft', { weight: 600 })], { valign: 'middle' }),
    art('address', line([34, 37.4], [82, 37.4]), { stroke: 'red', strokeWidth: 0.25, name: bi('Address line', 'ঠিকানার রেখা') }),
    art('band', teeth, { bleed: true, fill: 'red', name: bi('Red band', 'লাল অংশ') }),
    art('pin', pin(4.6, 43.4, 6.2), { stroke: 'sun', strokeWidth: 0.5, name: bi('Pin', 'স্থানের চিহ্ন') }), art('pin-eye', pinEye(4.6, 43.4, 6.2), { fill: 'sun', name: bi('Pin', 'স্থানের চিহ্ন') }),
    text('venue', 13, 42.4, 45, 8.4, [v('{{venue}}', 3.6, 'white', { weight: 700, max: 2, second: 0.8, leading: 1.02 })], { valign: 'middle' }),
    text('id', 58, 42.4, 24, 8.4, [v('{{pass}}', 3.2, 'sun', { weight: 800, second: 0 }), t('SL {{sl}}', 'ক্রম {{sl}}', 2.8, 'white', { weight: 700 })], { align: 'right', valign: 'middle', stick: 'right' }),
  ],
  back: [
    box('paper', -3, -3, 92, 60, 'paper', { bleed: true, name: bi('Paper', 'কাগজ') }),
    box('head', -3, -3, 92, 13, 'red', { bleed: true, name: bi('Red band', 'লাল অংশ') }),
    text('title', 4, 1, 55, 8, [t('Programme of the day', 'অনুষ্ঠানসূচি', 5.4, 'sun', { font: 'galada', showIf: 'plan', second: 0 }), t('You are invited', 'আপনি আমন্ত্রিত', 5.4, 'sun', { font: 'galada', unless: 'plan', second: 0 })], { valign: 'middle' }),
    text('org', 54, 1, 28, 8, [v('{{org_short}}', 3.4, 'white', { weight: 800 })], { align: 'right', valign: 'middle', stick: 'right' }),
    plan('plan', 4, 12.4, 53, 26.6, { lead: 14, gap: 0.8, time: { size: 2.6, weight: 800, color: 'red' }, text: { size: 2.8, weight: 600, color: 'ink' }, note: { size: 2.3, weight: 500, color: 'soft' }, dot: 'sun' }),
    rows('facts', 4, 12.4, 53, 26.6, { hideIf: 'plan', fields: ['date', 'time', 'venue', 'persons', 'contact'], layout: 'side', labelWidth: 14, gap: 1, valign: 'middle', label: { size: 2.6, weight: 500, color: 'soft' }, value: { size: 3.2, weight: 700, color: 'ink', max: 2, leading: 1.06 } }),
    qr('qr', 61.6, 13, 20.4, 'ink'),
    ...signs(4, 39.4, 40, 12.4, 'ink', 2),
    lost(46, 39.6, 36, 11.8, 'red', 'soft'),
  ],
};
