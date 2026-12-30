import { hill, line, poly } from '../path';
import type { Pt } from '../path';
import type { Design } from '../types';
import { art, bi, box, disc, logo, lost, photo, qr, rows, signs, t, text, v } from './kit';

// Sunset over the Padma at Rajshahi: the photo is the sun, a sail boat crosses the water.
const boat = (x: number, y: number, z: number) => {
  const p = (a: number, b: number): Pt => [x + a * z, y + b * z];
  return {
    hull: `M${p(-10, -2.6).join(' ')}C${p(-6, 1.4).join(' ')} ${p(5, 1.6).join(' ')} ${p(10.6, -3.4).join(' ')}C${p(8.4, 1.6).join(' ')} ${p(4.4, 3).join(' ')} ${p(-1, 3).join(' ')}C${p(-6, 3).join(' ')} ${p(-9, 0.6).join(' ')} ${p(-10, -2.6).join(' ')}Z` + poly([p(-4.6, -0.6), p(-4, -3), p(1, -3), p(1.8, -0.4)]),
    sail: `M${p(2.4, -13.4).join(' ')}C${p(8.4, -11).join(' ')} ${p(9, -5.4).join(' ')} ${p(7.6, -2.6).join(' ')}C${p(5.6, -4.2).join(' ')} ${p(3.6, -4.2).join(' ')} ${p(2.4, -3.6).join(' ')}Z`,
    mast: line(p(2, -14.4), p(2, -0.4)),
  };
};
const { hull, sail, mast } = boat(70, 37.8, 0.74);
const bird = (x: number, y: number, s: number) => `M${x - s} ${y}C${x - s * 0.6} ${y - s * 0.6} ${x - s * 0.2} ${y - s * 0.4} ${x} ${y}C${x + s * 0.2} ${y - s * 0.4} ${x + s * 0.6} ${y - s * 0.6} ${x + s} ${y}`;
const glints = (cx: number, y: number) => [15, 11.6, 13, 8.4, 9.6, 5.4].map((w, i) => line([cx - w / 2 + (i % 2 ? 1 : -0.6), y + i * 2.1], [cx + w / 2 + (i % 2 ? 1 : -0.6), y + i * 2.1])).join('');
const BANK: Pt[] = [[-3, 34], [10, 32.6], [24, 33.6], [40, 32.2], [56, 33.4], [72, 32.4], [89, 33.4]];
const river = [
  box('sky', -3, -3, 92, 39.4, { from: 'c1', via: 'c2', to: 'c3', angle: 90 }, { bleed: true, name: bi('Evening sky', 'সন্ধ্যার আকাশ') }),
  art('bank', hill(BANK, 38), { bleed: true, fill: 'c1-20', name: bi('Far bank', 'ওপারের তীর') }),
  box('water', -3, 35.4, 92, 22, { from: 'c2-18', to: 'c1', angle: 90 }, { bleed: true, name: bi('River', 'নদী') }),
];

export const padma: Design = {
  id: 'padma',
  name: bi('Padma sunset', 'পদ্মার সূর্যাস্ত'),
  note: bi('The river at Rajshahi with the photo as the sun', 'রাজশাহীর পদ্মা, সূর্যের জায়গায় ছবি'),
  w: 86, h: 54, font: 'hind',
  colors: { c1: '#321a5e', c2: '#a7306b', c3: '#ff9d4a', sun: '#ffdc8a', white: '#ffffff', dark: '#1a0d36' },
  front: [
    ...river,
    disc('glow', 21, 20.6, 17.4, 'sun', { opacity: 0.26, name: bi('Sun glow', 'সূর্যের আভা') }),
    disc('sun', 21, 20.6, 14.2, 'sun', { name: bi('Sun', 'সূর্য') }),
    photo('photo', 8, 7.6, 26, 26, { mask: 'ellipse', fill: 'c3+45', figure: 'c2+18' }),
    art('glints', glints(21, 38.4), { stroke: 'sun', strokeWidth: 0.75, opacity: 0.8, name: bi('Light on the water', 'জলে আলো') }),
    art('birds', bird(46, 30.4, 1.6) + bird(50.6, 28.8, 1.2) + bird(42.4, 28.4, 1), { stroke: 'dark', strokeWidth: 0.3, name: bi('Birds', 'পাখি') }),
    art('hull', hull, { fill: 'dark', name: bi('Boat', 'নৌকা') }),
    art('sail', sail, { fill: 'white', name: bi('Sail', 'পাল') }),
    art('mast', mast, { stroke: 'dark', strokeWidth: 0.4, name: bi('Mast', 'মাস্তুল') }),
    disc('logo-back', 77.4, 8.6, 5.1, 'white', { name: bi('Logo circle', 'লোগোর বৃত্ত') }),
    logo('logo', 72.9, 4.1, 9),
    text('event', 40, 3.4, 30.4, 9, [v('{{event}}', 3.6, 'sun', { font: 'galada', max: 2, second: 0.8, leading: 1.1 })], { valign: 'middle' }),
    text('who', 40, 12.6, 42, 13, [
      v('{{name}}', 5.4, 'white', { weight: 700, max: 2, second: 0.78, leading: 1.06 }),
      v('{{department}}, {{year}}', 3, 'white', { weight: 600, gap: 0.2 }),
    ], { valign: 'middle' }),
    text('id', 40, 43, 21, 7, [v('{{member_id}}', 3.9, 'white', { weight: 700 }), t('SL {{sl}}', 'ক্রম {{sl}}', 3.9, 'white', { weight: 700, unless: 'member_id' })], { valign: 'middle' }),
    box('pass-band', 61, 43, 21, 7, 'pass', { radius: 3.5, stroke: 'white', strokeWidth: 0.4, name: bi('Pass type label', 'পাসের ধরন') }),
    text('pass', 62.4, 43, 18.2, 7, [v('{{pass}}', 3.3, 'onpass', { weight: 700 })], { align: 'center', valign: 'middle' }),
  ],
  back: [
    box('ground', -3, -3, 92, 60, { from: 'c1', to: 'c2-10', angle: 90 }, { bleed: true, name: bi('Evening sky', 'সন্ধ্যার আকাশ') }),
    box('water', -3, 43.8, 92, 14, 'c1-24', { bleed: true, name: bi('River', 'নদী') }),
    text('title', 4, 3.2, 52, 8, [v('{{event}}', 4.2, 'sun', { font: 'galada', max: 2, second: 0, leading: 1.08 })], { valign: 'middle' }),
    rows('plan', 4, 11.8, 52, 14.4, { fields: ['date', 'time', 'venue', 'contact'], layout: 'side', labelWidth: 13, gap: 0.5, valign: 'middle', label: { size: 2.4, weight: 500, color: 'sun' }, value: { size: 2.7, weight: 700, color: 'white' } }),
    disc('sun', 71, 20, 12.8, 'sun', { name: bi('Sun', 'সূর্য') }),
    qr('qr', 62.8, 11.8, 16.4, 'dark'),
    box('panel', 4, 28.2, 52, 14, 'white', { radius: 1.4, name: bi('Signature panel', 'স্বাক্ষরের ঘর') }),
    ...signs(4, 28.2, 52, 14, 'dark', 2.3),
    lost(4, 44.2, 78, 7, 'white'),
  ],
};
