import type { Design } from '../types';
import { art, bars, bi, box, disc, logo, lost, photo, qr, rows, signs, text, v } from './kit';
import { dotGrid, hatch, zigzag } from './ornaments';

// Loose confetti shapes: rings, dots, zigzags and pills.
const pill = (id: string, x: number, y: number, w: number, h: number, c: string) => box(id, x, y, w, h, c, { radius: h / 2, rotate: -45, name: bi('Pill', 'ক্যাপসুল') });
const ground = box('ground', -3, -3, 60, 92, { from: 'c1', to: 'c2', angle: 70 }, { bleed: true, name: bi('Background', 'পটভূমি') });

export const party: Design = {
  id: 'party',
  name: bi('Confetti', 'কনফেটি'),
  note: bi('Playful shapes, for a reunion, picnic or young crowd', 'রঙিন আকৃতি, পুনর্মিলনী বা পিকনিকের জন্য'),
  w: 54, h: 86, font: 'baloo',
  colors: { c1: '#05445c', c2: '#0c8a86', coral: '#ff6f59', yellow: '#ffd449', mint: '#a8f0d1', white: '#ffffff', ink: '#06303f' },
  front: [
    ground,
    art('dots', dotGrid(2.4, 2.6, 6, 7, 2.5, 0.42), { fill: 'mint', opacity: 0.55, name: bi('Dots', 'ফোঁটা') }),
    art('dots2', dotGrid(43, 31, 4, 6, 2.5, 0.42), { fill: 'mint', opacity: 0.55, name: bi('Dots', 'ফোঁটা') }),
    disc('ring', 46, 19.2, 4.2, undefined, { stroke: 'coral', strokeWidth: 2.5, name: bi('Ring', 'বলয়') }),
    disc('ring2', 50.4, 10.6, 1.7, undefined, { stroke: 'yellow', strokeWidth: 1, name: bi('Ring', 'বলয়') }),
    art('zig', zigzag(-1, 36, 7, 1.5, 1.7), { stroke: 'yellow', strokeWidth: 0.8, name: bi('Zigzag', 'আঁকাবাঁকা রেখা') }),
    art('hatch', hatch(49.6, 62.6, 4.9, 1.1, -45), { stroke: 'mint', strokeWidth: 0.26, opacity: 0.8, name: bi('Striped circle', 'ডোরা বৃত্ত') }),
    pill('pill1', -5, 72, 19, 5, 'coral'), pill('pill2', 0, 80, 17, 5, 'yellow'), pill('pill3', 44, 79.4, 15, 4.4, 'coral'),
    disc('logo-back', 8.6, 8.4, 5.2, 'white', { name: bi('Logo circle', 'লোগোর বৃত্ত') }),
    logo('logo', 4, 3.8, 9.2),
    text('event', 15.6, 2.2, 28, 12.4, [v('{{event}}', 3.9, 'white', { weight: 700, max: 3, second: 0.72, leading: 1 })], { valign: 'middle' }),
    photo('photo', 14.6, 18.2, 24.8, 24.8, { mask: 'ellipse', fill: 'mint', figure: 'c2+20', stroke: 'white', strokeWidth: 1 }),
    text('who', 4, 44.6, 46, 14.4, [v('{{name}}', 6.2, 'white', { weight: 800, max: 2, second: 0.74, leading: 0.98 }), v('{{department}}, {{year}}', 3, 'mint', { weight: 600, gap: 0.2 })], { align: 'center', valign: 'middle' }),
    box('pass-band', 14.6, 60, 24.8, 6, 'pass', { radius: 3, stroke: 'white', strokeWidth: 0.4, name: bi('Pass type label', 'পাসের ধরন') }),
    text('pass', 16, 60, 22, 6, [v('{{pass}}', 3.3, 'onpass', { weight: 700 })], { align: 'center', valign: 'middle' }),
    bars('bars', 12.6, 68.4, 28.8, 13.6, 'ink', { back: 'white', pad: 1.3, digits: 2.5 }),
  ],
  back: [
    ground,
    disc('ring', 47.6, 7.4, 4.4, undefined, { stroke: 'coral', strokeWidth: 2.5, name: bi('Ring', 'বলয়') }),
    art('zig', zigzag(43, 15.4, 8, 1.4, 1.6), { stroke: 'yellow', strokeWidth: 0.8, name: bi('Zigzag', 'আঁকাবাঁকা রেখা') }),
    pill('pill1', -9, 78, 19, 5, 'yellow'), pill('pill3', 44, 80, 19, 5, 'coral'),
    art('swell', 'M-3 41C10 37 20 47 32 45C42 43.4 49 37 57 38.6L57 66L-3 66Z', { bleed: true, fill: 'white', name: bi('White wave', 'সাদা ঢেউ') }),
    text('event', 4, 4, 37, 10, [v('{{event}}', 4.2, 'white', { weight: 800, max: 2, second: 0.74, leading: 1 })], { valign: 'middle' }),
    rows('plan', 4, 16, 27, 22, { fields: ['date', 'time', 'venue', 'persons'], layout: 'stack', gap: 0.6, valign: 'middle', label: { size: 2.3, weight: 500, color: 'mint' }, value: { size: 2.9, weight: 700, color: 'white', max: 2, leading: 1.04 } }),
    qr('qr', 32.6, 19.6, 17.4, 'ink', { back: 'white', pad: 1.2 }),
    ...signs(4, 48, 46, 15.4, 'ink', 2.2),
    lost(9, 68, 36, 13.4, 'white'),
  ],
};
