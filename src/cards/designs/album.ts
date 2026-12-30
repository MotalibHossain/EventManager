import { dice, ellipse, line, poly } from '../path';
import type { Pt } from '../path';
import type { Design, El } from '../types';
import { art, bi, box, logo, lost, photo, qr, rows, signs, text, tilt, v } from './kit';

// A page of an old photo album: an instant photo held by tape, a stamp with the logo, and a postcard on the other side.
const roll = dice(11);
const fibres = Array.from({ length: 90 }, () => { const x = -3 + roll() * 60, y = -3 + roll() * 92, a = roll() * 3; return line([x, y], [x + 0.8 + roll() * 1.4, y + a * 0.3 - 0.4]); }).join('');
/** Holes along the edge of a postage stamp. */
const perforation = (x: number, y: number, w: number, h: number) => { const nx = Math.round(w / 1.6), ny = Math.round(h / 1.6), p: Pt[] = []; for (let i = 0; i <= nx; i++) p.push([x + (w * i) / nx, y], [x + (w * i) / nx, y + h]); for (let i = 1; i < ny; i++) p.push([x, y + (h * i) / ny], [x + w, y + (h * i) / ny]); return p.map(([a, b]) => ellipse(a, b, 0.42)).join(''); };
const airmail = (colour: number) => {
  let d = '';
  for (let i = 0; i < 12; i++) if (i % 2 === colour) { const x = -3 + i * 5; d += poly([[x + 1, -3], [x + 4, -3], [x + 2.6, 2.4], [x - 0.4, 2.4]]) + poly([[x + 1, 83.6], [x + 4, 83.6], [x + 2.6, 89], [x - 0.4, 89]]); }
  for (let i = 0; i < 17; i++) if (i % 2 === colour) { const y = 3 + i * 4.8; d += poly([[-3, y + 1.4], [2.2, y], [2.2, y + 2.8], [-3, y + 4.2]]) + poly([[51.8, y + 1.4], [57, y], [57, y + 2.8], [51.8, y + 4.2]]); }
  return d;
};
const polaroid: El[] = tilt<El>([
  box('shade', 8.2, 15.4, 39, 49, 'c1-34', { opacity: 0.45, name: bi('Shadow', 'ছায়া') }),
  box('print', 7.5, 14.6, 39, 49, 'white', { radius: 0.5, name: bi('Photo paper', 'ছবির কাগজ') }),
  photo('photo', 10, 17.2, 34, 32.6, { mask: 'rect', fill: 'c1+58', figure: 'c1+18' }),
  text('who', 9.4, 50.4, 35.2, 12.6, [v('{{name}}', 5.6, 'ink', { font: 'galada', max: 2, second: 0, leading: 1.08 })], { align: 'center', valign: 'middle' }),
], 27, 39, -2.4);

export const album: Design = {
  id: 'album',
  name: bi('Photo album', 'ছবির অ্যালবাম'),
  note: bi('An instant photo in an old album, for a reunion', 'পুরোনো অ্যালবামের পাতায় ছবি, পুনর্মিলনীর জন্য'),
  w: 54, h: 86, font: 'hind',
  colors: { c1: '#c59a6d', white: '#fffdf8', ink: '#2b1f16', red: '#c8352b', blue: '#23539a', tape: '#f6e7ab' },
  front: [
    box('ground', -3, -3, 60, 92, 'c1', { bleed: true, name: bi('Album page', 'অ্যালবামের পাতা') }),
    art('fibres', fibres, { stroke: 'c1-16', strokeWidth: 0.2, name: bi('Paper fibres', 'কাগজের আঁশ') }),
    text('event', 4, 3, 33.6, 8.2, [v('{{event}}', 3.6, 'ink', { weight: 700, max: 2, second: 0.82, leading: 1.1 })], { valign: 'middle' }),
    ...polaroid,
    art('tape', poly([[17.6, 12.8], [35.2, 11.6], [35.6, 16.6], [18, 17.8]]), { fill: 'tape', opacity: 0.86, name: bi('Tape', 'টেপ') }),
    box('stamp', 40.2, 3, 10.4, 12, 'white', { rotate: 4, name: bi('Stamp', 'ডাকটিকিট') }),
    art('stamp-holes', perforation(40.2, 3, 10.4, 12), { fill: 'c1', rotate: 4, name: bi('Stamp edge', 'টিকিটের কিনারা') }),
    logo('logo', 41.2, 4.8, 8.4, { rotate: 4 }),
    text('dept', 4, 65.6, 46, 5, [v('{{department}}, {{year}}', 3.4, 'ink', { weight: 700 })], { align: 'center', valign: 'middle' }),
    box('label', 4, 72.2, 23, 9.4, 'white', { rotate: -1.4, radius: 0.4, name: bi('Paper label', 'কাগজের লেবেল') }),
    text('id', 5, 72.2, 21, 9.4, [v('{{member_id}}', 3.9, 'ink', { weight: 700 }), v('SL {{sl}}', 3.9, 'ink', { weight: 700, unless: 'member_id' })], { align: 'center', valign: 'middle', rotate: -1.4 }),
    box('pass-band', 29.6, 72, 20.6, 9.4, 'pass', { rotate: 3, radius: 1.2, stroke: 'white', strokeWidth: 0.5, name: bi('Pass type sticker', 'পাসের স্টিকার') }),
    text('pass', 30.6, 72, 18.6, 9.4, [v('{{pass}}', 3.5, 'onpass', { weight: 700 })], { align: 'center', valign: 'middle', rotate: 3 }),
  ],
  back: [
    box('ground', -3, -3, 60, 92, 'white', { bleed: true, name: bi('Postcard', 'পোস্টকার্ড') }),
    art('mail-red', airmail(0), { bleed: true, fill: 'red', name: bi('Red edge marks', 'লাল কিনারা') }),
    art('mail-blue', airmail(1), { bleed: true, fill: 'blue', name: bi('Blue edge marks', 'নীল কিনারা') }),
    text('greeting', 5.4, 5.6, 20.4, 23.4, [v('{{greeting}}', 3.4, 'ink', { font: 'galada', max: 6, second: 0, leading: 1.16 })], { valign: 'middle' }),
    box('stamp', 27.6, 6, 21, 23, 'red+82', { name: bi('Stamp', 'ডাকটিকিট') }),
    art('stamp-holes', perforation(27.6, 6, 21, 23), { fill: 'white', name: bi('Stamp edge', 'টিকিটের কিনারা') }),
    qr('qr', 29.6, 9, 17, 'ink'),
    rows('plan', 5.4, 31, 43.2, 22, { fields: ['date', 'time', 'venue', 'persons', 'paid', 'contact'], layout: 'side', labelWidth: 13, gap: 0.9, rule: 'c1+30', valign: 'middle', label: { size: 2.3, weight: 500, color: 'c1-52' }, value: { size: 2.7, weight: 700, color: 'ink', max: 2 } }),
    ...signs(4.4, 55, 45.2, 14.6, 'ink'),
    lost(5.4, 71, 43.2, 11, 'ink'),
  ],
};
