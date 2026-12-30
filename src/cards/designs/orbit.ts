import { ellipse, turn } from '../path';
import type { Pt } from '../path';
import type { Design } from '../types';
import { art, bars, bi, box, disc, logo, lost, photo, qr, rows, signs, t, text, v } from './kit';

// Planets around the photo, on an evening sky that runs from indigo to pink.
const CX = 27, CY = 28.6;
const on = (rx: number, ry: number, deg: number, at: number): Pt => { const [a, d] = [(at * Math.PI) / 180, (deg * Math.PI) / 180], [x, y] = [rx * Math.cos(a), ry * Math.sin(a)]; return [CX + x * Math.cos(d) - y * Math.sin(d), CY + x * Math.sin(d) + y * Math.cos(d)]; };
const [p1, p2, p3] = [on(22, 8.6, -26, 196), on(20.4, 7.4, 40, -18), on(22, 8.6, -26, 338)];
const sky = [
  box('ground', -3, -3, 60, 92, { from: 'c3', via: 'c2', to: 'c1', angle: 90 }, { bleed: true, name: bi('Evening sky', 'সন্ধ্যার আকাশ') }),
  ...[41, 31.5, 23].map((r, i) => disc('ring' + i, CX, CY, r, 'white', { opacity: 0.075, name: bi('Ring', 'বলয়') })),
];

export const orbit: Design = {
  id: 'orbit',
  name: bi('Orbit', 'কক্ষপথ'),
  note: bi('Bright event badge with planets around the photo', 'ছবির চারপাশে গ্রহ, উজ্জ্বল ইভেন্ট ব্যাজ'),
  w: 54, h: 86, font: 'anek',
  colors: { c1: '#ff4d7e', c2: '#9a24ad', c3: '#2c1c6e', sun: '#ffd05c', aqua: '#4be0e6', white: '#ffffff', ink: '#221650' },
  front: [
    ...sky,
    art('orbit1', turn(ellipse(CX, CY, 22, 8.6), CX, CY, -26), { stroke: 'sun', strokeWidth: 0.4, opacity: 0.95, name: bi('Orbit', 'কক্ষপথ') }),
    art('orbit2', turn(ellipse(CX, CY, 20.4, 7.4), CX, CY, 40), { stroke: 'white', strokeWidth: 0.28, opacity: 0.7, name: bi('Orbit', 'কক্ষপথ') }),
    photo('photo', CX - 12.6, CY - 12.6, 25.2, 25.2, { mask: 'ellipse', fill: 'c2+62', figure: 'c2+24', stroke: 'white', strokeWidth: 1.1 }),
    disc('planet1', ...p1, 2.3, 'sun', { name: bi('Planet', 'গ্রহ') }),
    disc('planet2', ...p2, 1.5, 'aqua', { name: bi('Planet', 'গ্রহ') }),
    disc('planet3', ...p3, 1.05, 'white', { name: bi('Planet', 'গ্রহ') }),
    disc('logo-back', 8.4, 8.2, 4.9, 'white', { name: bi('Logo circle', 'লোগোর বৃত্ত') }),
    logo('logo', 4.1, 3.9, 8.6),
    text('event', 15, 3.5, 35, 9.4, [v('{{event}}', 3.8, 'white', { weight: 700, max: 2, second: 0.76, leading: 1.08 })], { valign: 'middle' }),
    text('who', 3.6, 43, 46.8, 15.6, [v('{{name}}', 6.6, 'white', { weight: 800, width: 87.5, max: 2, second: 0.72, leading: 1.02 }), v('{{department}}, {{year}}', 3.1, 'white', { weight: 500, gap: 0.5 })], { align: 'center', valign: 'middle' }),
    box('pass-band', 14, 60, 26, 5.8, 'pass', { radius: 2.9, stroke: 'white', strokeWidth: 0.4, name: bi('Pass type label', 'পাসের ধরন') }),
    text('pass', 15.6, 60, 22.8, 5.8, [v('{{pass}}', 3.2, 'onpass', { weight: 700 })], { align: 'center', valign: 'middle' }),
    text('id', 3.6, 69, 15, 12, [t('ID', 'আইডি', 2.4, 'white', { weight: 500, showIf: 'member_id' }), v('{{member_id}}', 3.7, 'white', { weight: 700, width: 87.5 })], { valign: 'middle' }),
    qr('qr', 19.8, 67.8, 14.4, 'ink', { back: 'white', pad: 1.1 }),
    text('sl', 35.4, 69, 15, 12, [t('SL', 'ক্রম', 2.4, 'white', { weight: 500 }), v('{{sl}}', 3.7, 'white', { weight: 700 })], { align: 'right', valign: 'middle' }),
  ],
  back: [
    ...sky,
    text('event', 4, 4, 46, 10, [v('{{event}}', 4.4, 'white', { weight: 800, max: 2, second: 0.74, leading: 1.06 })], { align: 'center', valign: 'middle' }),
    box('panel', 4, 16, 46, 50, 'white', { radius: 2.4, name: bi('White panel', 'সাদা অংশ') }),
    rows('plan', 7.4, 18.4, 39.2, 17.4, { fields: ['date', 'time', 'venue', 'persons', 'paid'], layout: 'side', labelWidth: 11.6, gap: 0.6, valign: 'middle', label: { size: 2.4, weight: 500, color: 'c2' }, value: { size: 2.8, weight: 700, color: 'ink', max: 2, leading: 1.08 } }),
    bars('bars', 8.4, 37.2, 37.2, 11.4, 'ink'),
    ...signs(5.4, 49.6, 43.2, 15.4, 'ink', 2.2),
    lost(4, 68, 46, 13.6, 'white'),
  ],
};
