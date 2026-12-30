import { ellipse, hill, poly } from '../path';
import type { Pt } from '../path';
import type { Design } from '../types';
import { art, bi, box, disc, logo, photo, qr, rows, sign, t, text, v } from './kit';

// A Rover camp: night on the front with the member's photo as the moon, morning on the back with the QR in the sun.
const STARS: [number, number, number][] = [[5, 17, 0.3], [9.4, 24.6, 0.22], [4, 34, 0.26], [11, 42.4, 0.2], [7.2, 47.6, 0.28], [45, 16.6, 0.24], [49.6, 22.4, 0.32], [47.6, 31.6, 0.2], [50.6, 39.4, 0.26], [44.4, 45.6, 0.22], [14.8, 15.4, 0.2], [38.6, 14.2, 0.2], [2, 27, 0.18], [52.4, 29, 0.18], [30, 13.4, 0.16], [21.4, 13, 0.18]];
const sparkle = (x: number, y: number, r: number) => poly([[x, y - r], [x + r * 0.24, y - r * 0.24], [x + r, y], [x + r * 0.24, y + r * 0.24], [x, y + r], [x - r * 0.24, y + r * 0.24], [x - r, y], [x - r * 0.24, y - r * 0.24]]);
const tent = (x: number, y: number, w: number, h: number) => poly([[x, y], [x + w / 2, y - h], [x + w, y]]);
const flap = (x: number, y: number, w: number, h: number) => poly([[x + w * 0.36, y], [x + w / 2, y - h * 0.68], [x + w * 0.64, y]]);
const pine = (x: number, y: number, h: number) => { const w = h * 0.36; const p: Pt[] = [[x, y - h], [x + w * 0.6, y - h * 0.55], [x + w * 0.35, y - h * 0.55], [x + w, y - h * 0.12], [x + w * 0.16, y - h * 0.12], [x + w * 0.16, y + 0.6], [x - w * 0.16, y + 0.6], [x - w * 0.16, y - h * 0.12], [x - w, y - h * 0.12], [x - w * 0.35, y - h * 0.55], [x - w * 0.6, y - h * 0.55]]; return poly(p); };
const flame = (x: number, y: number, s: number) => `M${x} ${y}C${x - 1.5 * s} ${y - 0.2 * s} ${x - 1.7 * s} ${y - 1.9 * s} ${x - 0.6 * s} ${y - 2.8 * s}C${x - 0.5 * s} ${y - 2.1 * s} ${x - 0.1 * s} ${y - 2 * s} ${x + 0.1 * s} ${y - 3.9 * s}C${x + 1.1 * s} ${y - 2.9 * s} ${x + 1.8 * s} ${y - 0.5 * s} ${x} ${y}Z`;

const FAR: Pt[] = [[-3, 47], [6, 43.8], [15, 47.6], [25, 50.6], [36, 46.2], [46, 42.6], [57, 47]];
const MID: Pt[] = [[-3, 53], [8, 50], [20, 53.8], [32, 55.4], [44, 50.8], [57, 53]];
const NEAR: Pt[] = [[-3, 58.4], [10, 57], [24, 58.6], [40, 57], [57, 58.8]];
const down = (p: Pt[], by: number): Pt[] => p.map(([x, y]) => [x, y + by]);

export const camp: Design = {
  id: 'camp',
  name: bi('Camp', 'ক্যাম্প'),
  note: bi('Camp night on the front, camp morning on the back', 'সামনে ক্যাম্পের রাত, পেছনে ক্যাম্পের সকাল'),
  w: 54, h: 86, font: 'baloo',
  colors: { c1: '#1a1f5c', c2: '#43408f', c3: '#0f1238', cream: '#fff3d6', c4: '#f8931f', c5: '#0c6b43', sun: '#ffc64a', ink: '#12321f' },
  front: [
    box('sky', -3, -3, 60, 92, { from: 'c1', to: 'c2', angle: 90 }, { bleed: true, name: bi('Night sky', 'রাতের আকাশ') }),
    art('stars', STARS.map(([x, y, r]) => ellipse(x, y, r)).join('') + sparkle(7, 29.4, 1.1) + sparkle(48.4, 26.6, 0.9) + sparkle(44, 37.6, 0.7), { fill: 'cream', name: bi('Stars', 'তারা') }),
    disc('halo', 27, 29.6, 17.4, 'cream', { opacity: 0.13, name: bi('Moon glow', 'চাঁদের আভা') }),
    disc('moon', 27, 29.6, 14.6, 'cream', { name: bi('Moon', 'চাঁদ') }),
    photo('photo', 13.6, 16.2, 26.8, 26.8, { mask: 'ellipse', fill: 'c2+76', figure: 'c2+34' }),
    art('far', hill(FAR, 89), { bleed: true, fill: 'c2-14', name: bi('Far hills', 'দূরের পাহাড়') }),
    art('pines', [pine(3.4, 51.6, 6.4), pine(7, 51, 4.8), pine(47.4, 51.4, 6.8), pine(51.4, 52.2, 5), pine(43.6, 52, 4.2)].join(''), { fill: 'c1-20', name: bi('Pine trees', 'পাইন গাছ') }),
    art('mid', hill(MID, 89), { bleed: true, fill: 'c1-18', name: bi('Middle hills', 'মাঝের পাহাড়') }),
    art('tents', tent(9.4, 58.6, 11, 7.4) + tent(36.6, 58.2, 8.6, 5.8), { fill: 'c4', name: bi('Tents', 'তাঁবু') }),
    art('flaps', flap(9.4, 58.6, 11, 7.4) + flap(36.6, 58.2, 8.6, 5.8), { fill: 'c3', name: bi('Tent doors', 'তাঁবুর দরজা') }),
    art('fire', flame(28.6, 58.9, 1.05), { fill: 'sun', name: bi('Campfire', 'ক্যাম্পফায়ার') }),
    art('near', hill(NEAR, 89), { bleed: true, fill: 'c3', name: bi('Ground', 'মাটি') }),
    logo('logo', 4, 3.8, 8),
    text('event', 13.8, 3.8, 36.2, 8, [v('{{event}}', 3.1, 'cream', { weight: 600, max: 2, second: 0.86, leading: 1.1 })], { valign: 'middle' }),
    text('who', 3.6, 60.6, 46.8, 15.4, [
      v('{{name}}', 5.6, 'cream', { weight: 800, max: 2, second: 0.8, leading: 1.04 }),
      v('{{department}}, {{year}}', 3, 'cream', { weight: 500, gap: 0.3 }),
    ], { align: 'center', valign: 'middle' }),
    text('id', 4, 76.8, 24, 6, [v('{{member_id}}', 3.4, 'sun', { weight: 700 }), t('SL {{sl}}', 'ক্রম {{sl}}', 3.4, 'sun', { weight: 700, unless: 'member_id' })], { valign: 'middle' }),
    text('pass', 26, 76.8, 24, 6, [v('{{pass}}', 3.4, 'sun', { weight: 700 })], { align: 'right', valign: 'middle' }),
  ],
  back: [
    box('sky', -3, -3, 60, 92, { from: '#9fd6ee', to: '#fff0c4', angle: 90 }, { bleed: true, name: bi('Morning sky', 'সকালের আকাশ') }),
    disc('glow', 27, 20.4, 18, '#ffffff', { opacity: 0.4, name: bi('Sun glow', 'সূর্যের আভা') }),
    disc('sun', 27, 20.4, 14.6, 'sun', { name: bi('Sun', 'সূর্য') }),
    qr('qr', 17.8, 11.2, 18.4, 'ink'),
    art('far', hill(down(FAR, -10.4), 89), { bleed: true, fill: 'c5+52', name: bi('Far hills', 'দূরের পাহাড়') }),
    art('pines', [pine(3.4, 41.2, 6.4), pine(7, 40.6, 4.8), pine(47.4, 41, 6.8), pine(51.4, 41.8, 5), pine(43.6, 41.6, 4.2)].join(''), { fill: 'c5+16', name: bi('Pine trees', 'পাইন গাছ') }),
    art('mid', hill(down(MID, -10.4), 89), { bleed: true, fill: 'c5+28', name: bi('Middle hills', 'মাঝের পাহাড়') }),
    art('tents', tent(9.4, 48, 11, 7.4) + tent(36.6, 47.6, 8.6, 5.8), { fill: 'c4', name: bi('Tents', 'তাঁবু') }),
    art('flaps', flap(9.4, 48, 11, 7.4) + flap(36.6, 47.6, 8.6, 5.8), { fill: 'c5-40', name: bi('Tent doors', 'তাঁবুর দরজা') }),
    art('near', hill(down(NEAR, -10.6), 89), { bleed: true, fill: 'c5', name: bi('Ground', 'মাটি') }),
    rows('plan', 4, 49.4, 46, 11.8, {
      fields: ['date', 'time', 'venue', 'contact'], layout: 'side', labelWidth: 12.4, gap: 0.3, valign: 'middle',
      label: { size: 2.2, weight: 500, color: '#d6f0df' }, value: { size: 2.5, weight: 700, color: '#ffffff', max: 1 },
    }),
    box('panel', 4, 62.2, 46, 13.4, 'cream', { radius: 1.6, name: bi('Signature panel', 'স্বাক্ষরের ঘর') }),
    sign('sign1', 0, 5.6, 62.8, 20.4, 12.2, 'ink', 2.2),
    sign('sign2', 1, 28, 62.8, 20.4, 12.2, 'ink', 2.2),
    text('found', 4, 76.4, 46, 7.6, [
      v('{{found}}', 2.3, '#ffffff', { weight: 700, max: 1 }),
      v('{{address}}', 2, '#ffffff', { weight: 500, max: 2 }),
    ], { align: 'center', valign: 'middle' }),
  ],
};
