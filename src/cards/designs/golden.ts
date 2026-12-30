import { line, poly, rect, star, turn } from '../path';
import type { Pt } from '../path';
import type { Design } from '../types';
import { art, bi, box, logo, lost, plan, qr, rows, signs, t, text, v } from './kit';
import { calendar, calendarDots, clockFace, leaf, pin, pinEye } from './ornaments';

// A formal invitation on ivory paper: black corners with a lattice of gold stars, a gold frame and leafy sprays.
const GOLD = { from: 'gold-14', via: 'gold+46', to: 'gold-8', angle: 40 };
const inside = ([x, y]: Pt) => x + y < 22.6;
const cells: Pt[] = Array.from({ length: 100 }, (_, i): Pt => [(i % 10) * 4.6 - 1.4, Math.floor(i / 10) * 4.6 - 1.4]).filter(inside);
const lattice = cells.map(([x, y]) => star(x, y, 2.25, 1.55, 8, 0)).join('') + cells.map(([x, y]) => star(x, y, 1, 0.42, 8, 0)).join('');
const corner = poly([[-3, -3], [31, -3], [-3, 31]]), band = poly([[28.8, -3], [33, -3], [-3, 33], [-3, 28.8]]);
const spray = (() => {
  const parts = [leaf(66, 4, 9, 4.6, 118, 3), leaf(66, 4, 9, 4.6, 152, 3), leaf(61, 6.4, 7.4, 3.6, 166, 3), leaf(63.6, 9, 7.4, 3.6, 104, 3), leaf(55, 6.8, 6.2, 3, 190, 2), leaf(63.2, 15, 6.2, 3, 80, 2), leaf(50, 6, 5, 2.4, 172, 2), leaf(64, 20.4, 5, 2.4, 98, 2)];
  return { fill: parts.map(p => p.blade).join(''), veins: parts.map(p => p.veins).join('') + 'M66 4C60 7 54 7 45 6M66 4C63 10 63 16 64 25' };
})();
/** Ivory paper with the frame and all four corners, for a page of any size. */
export const goldPaper = (w = 70, h = 100, z = 1) => { const flip = (d: string) => turn(d, w / 2, h / 2, 180), big = (d: string) => (z === 1 ? d : turn(d, 0, 0, 0, 0, 0, z)), side = (d: string) => (z === 1 && w === 70 ? d : turn(d, 70, 0, 0, w - 70, 0, z)); return [
  box('paper', -3, -3, w + 6, h + 6, 'ivory', { bleed: true, name: bi('Ivory paper', 'ঘিয়ে কাগজ') }),
  art('frame', rect(4 * z, 4 * z, w - 8 * z, h - 8 * z) + rect(5.2 * z, 5.2 * z, w - 10.4 * z, h - 10.4 * z), { bleed: true, stroke: 'gold', strokeWidth: 0.32 * z, name: bi('Gold frame', 'সোনালি ফ্রেম') }),
  ...([['top', (d: string) => d], ['low', flip]] as const).flatMap(([k, f]) => [
    art(`${k}-corner`, f(big(corner)), { bleed: true, fill: 'black', name: bi('Black corner', 'কালো কোণ') }),
    art(`${k}-stars`, f(big(lattice)), { bleed: true, stroke: 'gold+18', strokeWidth: 0.2 * z, name: bi('Gold stars', 'সোনালি তারা') }),
    art(`${k}-band`, f(big(band)), { bleed: true, fill: GOLD, name: bi('Gold band', 'সোনালি ফিতা') }),
    art(`${k}-leaves`, f(side(spray.fill)), { fill: GOLD, name: bi('Gold leaves', 'সোনালি পাতা') }),
    art(`${k}-veins`, f(side(spray.veins)), { stroke: 'ivory', strokeWidth: 0.16 * z, name: bi('Veins', 'শিরা') }),
  ]),
]; };
const divider = (y: number) => line([12, y], [31, y]) + line([39, y], [58, y]) + star(35, y, 1.5, 0.5, 4) + star(32.4, y, 0.6, 0.25, 4) + star(37.6, y, 0.6, 0.25, 4);

export const golden: Design = {
  id: 'golden',
  name: bi('Golden invitation', 'সোনালি আমন্ত্রণ'),
  note: bi('Formal invitation with the programme on the back. Best at A6', 'আনুষ্ঠানিক দাওয়াতপত্র, পেছনে অনুষ্ঠানসূচি, এ৬ মাপে সেরা'),
  w: 70, h: 100, font: 'notoserif',
  colors: { ivory: '#fbf6e9', black: '#19130c', gold: '#c4942f', ink: '#3d2c10', soft: '#6d5a36' },
  front: [
    ...goldPaper(),
    logo('logo', 29, 9.4, 12),
    text('invite', 12, 23, 46, 4.6, [t('You are cordially invited to', 'আপনাকে সাদর আমন্ত্রণ', 2.9, 'soft', { weight: 500 })], { align: 'center', valign: 'middle' }),
    text('event', 8.4, 28, 53.2, 16.6, [v('{{event}}', 7.2, 'ink', { weight: 700, max: 3, second: 0.72, leading: 1.04 })], { align: 'center', valign: 'middle' }),
    text('word', 12, 44.6, 46, 8.6, [t('Invitation', 'আমন্ত্রণপত্র', 7.6, 'gold-18', { font: 'galada', second: 0 })], { align: 'center', valign: 'middle' }),
    art('line1', divider(55.6), { stroke: 'gold', fill: 'gold', strokeWidth: 0.2, name: bi('Divider', 'রেখা') }),
    text('who', 8.4, 57, 53.2, 9, [t('Dear', 'প্রিয়', 2.6, 'soft', { weight: 500 }), v('{{name}}', 4.8, 'ink', { weight: 700, second: 0.76, leading: 1.02 })], { align: 'center', valign: 'middle' }),
    art('icons', calendar(15, 68.6, 5.6) + clockFace(31, 68.6, 5.6) + pin(46.4, 68.4, 6), { stroke: 'gold-18', strokeWidth: 0.42, name: bi('Icons', 'চিহ্ন') }),
    art('icon-dots', calendarDots(15, 68.6, 5.6) + pinEye(46.4, 68.4, 6), { fill: 'gold-18', name: bi('Icons', 'চিহ্ন') }),
    text('date', 9.2, 75.4, 17.4, 8.6, [v('{{date_plain}}', 2.8, 'ink', { weight: 700, max: 2 }), v('{{day}}', 2.5, 'soft', { weight: 500 })], { align: 'center' }),
    text('time', 26.6, 75.4, 14.4, 8.6, [t('Starts at', 'শুরু', 2.5, 'soft', { weight: 500, showIf: 'time' }), v('{{time}}', 2.8, 'ink', { weight: 700 })], { align: 'center' }),
    text('venue', 41, 75.4, 17.4, 9.6, [v('{{venue}}', 2.7, 'ink', { weight: 700, max: 3, leading: 1.1 })], { align: 'center' }),
    text('contact', 14, 86.6, 30, 6, [v('{{label.contact}}: {{contact}}', 2.5, 'soft', { weight: 600, showIf: 'contact' }), t('SL {{sl}}', 'ক্রম {{sl}}', 2.5, 'soft', { weight: 600 })], { align: 'center', valign: 'middle' }),
  ],
  back: [
    ...goldPaper().filter(e => !/^low-(leaves|veins)$/.test(e.id)), // the QR code needs that corner
    text('title', 12, 10, 46, 8, [t('Programme', 'অনুষ্ঠানসূচি', 7, 'gold-18', { font: 'galada', showIf: 'plan' }), v('{{org_short}}', 7, 'gold-18', { font: 'galada', unless: 'plan' })], { align: 'center', valign: 'middle' }),
    text('event', 13, 18.6, 44, 6, [v('{{event}}', 3, 'soft', { weight: 600, max: 2, second: 0 })], { align: 'center', valign: 'middle' }),
    plan('plan', 11, 27.6, 48, 34.4, { lead: 14.6, gap: 1.1, time: { size: 2.8, weight: 700, color: 'gold-24' }, text: { size: 3, weight: 600, color: 'ink' }, note: { size: 2.4, weight: 500, color: 'soft' }, dot: 'gold' }),
    rows('facts', 11, 27.6, 48, 34.4, { hideIf: 'plan', fields: ['date', 'time', 'venue', 'persons', 'contact'], layout: 'side', labelWidth: 15, gap: 1.4, valign: 'middle', label: { size: 2.8, weight: 500, color: 'soft' }, value: { size: 3.4, weight: 700, color: 'ink', max: 2, leading: 1.12 } }),
    art('line1', divider(64.4), { stroke: 'gold', fill: 'gold', strokeWidth: 0.2, name: bi('Divider', 'রেখা') }),
    ...signs(8, 65.4, 54, 13, 'ink', 2.2),
    qr('qr', 9.4, 79.6, 13.4, 'ink'),
    lost(23.6, 79.4, 22, 13.6, 'ink', 'soft', { align: 'left' }),
  ],
};
