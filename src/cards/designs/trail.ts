import { ellipse, line, loop, polar, poly, rect, smooth } from '../path';
import type { Pt } from '../path';
import type { Design } from '../types';
import { art, bi, box, disc, logo, lost, photo, qr, rows, signs, text, v } from './kit';

// A hiking map: height lines climb to the member, the red route leads there, and the QR on the back sits in the compass.
const rad = (d: number) => (d * Math.PI) / 180;
const height = (cx: number, cy: number, r: number) => loop(Array.from({ length: 16 }, (_, i) => polar(cx, cy, r * (1 + 0.075 * Math.sin(rad(i * 45) + r * 0.045) + 0.06 * Math.sin(rad(i * 67.5) + r * 0.07)), i * 22.5)));
const heights = (cx: number, cy: number, from: number, bold: boolean) => Array.from({ length: 15 }, (_, i) => i).filter(i => (i % 4 === 1) === bold).map(i => height(cx, cy, from + i * 3.1)).join('');
const ground = (cx: number, cy: number, from: number) => [
  box('paper', -3, -3, 60, 92, 'paper', { bleed: true, name: bi('Map paper', 'মানচিত্রের কাগজ') }),
  art('lines', heights(cx, cy, from, false), { stroke: 'c1+30', strokeWidth: 0.2, name: bi('Height lines', 'উচ্চতার রেখা') }),
  art('lines-bold', heights(cx, cy, from, true), { stroke: 'c1', strokeWidth: 0.34, name: bi('Main height lines', 'মূল উচ্চতার রেখা') }),
];
const ROUTE: Pt[] = [[5.6, 53.4], [10.6, 49.4], [7.2, 42.6], [11, 36.4], [7.6, 29], [13.4, 22.2], [22, 18.8], [31.4, 18.4]];
const NEEDLE = (a: number, tip: number, half: number, side: 1 | -1) => poly([polar(27, 26.6, tip, a), polar(27, 26.6, 12.6, a), polar(27, 26.6, 12.6, a + side * half)]);
const needles = (side: 1 | -1) => [0, 90, 180, 270].map(a => NEEDLE(a, 20.8, 17, side)).join('') + [45, 135, 225, 315].map(a => NEEDLE(a, 17.4, 10, side)).join('');

export const trail: Design = {
  id: 'trail',
  name: bi('Trail map', 'পথের মানচিত্র'),
  note: bi('A hiking map with the route leading to the member', 'হাইকিং মানচিত্র, পথ গিয়েছে সদস্যের কাছে'),
  w: 54, h: 86, font: 'hind',
  colors: { paper: '#edf1df', c1: '#93b07f', c2: '#a8d5e2', c3: '#d23f27', ink: '#1f3021', soft: '#4c5b47', card: '#ffffff' },
  front: [
    ...ground(28, 36, 16.4),
    art('river', `M58 31${smooth([[58, 31], [50.4, 36], [51.6, 43], [45.4, 48.4], [41, 58]])}L46.6 58${smooth([[46.6, 58], [49.6, 51.4], [55.4, 47], [55.4, 40.6], [58, 37.4]])}Z`, { fill: 'c2', bleed: true, name: bi('River', 'নদী') }),
    art('route', `M${ROUTE[0].join(' ')}${smooth(ROUTE)}`, { stroke: 'c3', strokeWidth: 0.75, dash: [1.5, 1.5], name: bi('Route', 'পথ') }),
    disc('start', 5.6, 53.4, 1.3, 'c3', { stroke: 'card', strokeWidth: 0.5, name: bi('Start', 'শুরু') }),
    photo('photo', 14.6, 22.6, 26.8, 26.8, { mask: 'ellipse', fill: 'c1+52', figure: 'c1-12', stroke: 'card', strokeWidth: 1.4 }),
    art('flag', poly([[32, 16.2], [38.4, 18.3], [32, 20.4]]), { fill: 'c3', name: bi('Flag', 'পতাকা') }),
    art('pole', line([32, 16.2], [32, 23.4]), { stroke: 'ink', strokeWidth: 0.5, name: bi('Flag pole', 'পতাকার খুঁটি') }),
    box('head', -3, -3, 60, 17, 'ink', { bleed: true, name: bi('Top band', 'উপরের অংশ') }),
    disc('logo-back', 8.6, 7, 4.9, 'card', { name: bi('Logo circle', 'লোগোর বৃত্ত') }),
    logo('logo', 4.3, 2.7, 8.6),
    text('event', 15.4, 2.6, 35, 8.8, [v('{{event}}', 3.1, 'card', { weight: 600, max: 2, second: 0.84, leading: 1.14 })], { valign: 'middle' }),
    box('legend', -3, 55.4, 60, 34, 'card', { bleed: true, name: bi('White panel', 'সাদা অংশ') }),
    text('who', 4, 56.6, 46, 15, [
      v('{{name}}', 5.4, 'ink', { weight: 700, max: 2, second: 0.8, leading: 1.06 }),
      v('{{department}}, {{year}}', 3, 'soft', { weight: 500, gap: 0.3 }),
    ], { valign: 'middle' }),
    art('signpost', poly([[4, 74], [27, 74], [30.6, 78], [27, 82], [4, 82]]), { fill: 'pass', name: bi('Signpost', 'পথনির্দেশক') }),
    text('pass', 5.6, 74, 21.6, 8, [v('{{pass}}', 3.5, 'onpass', { weight: 700 })], { valign: 'middle' }),
    rows('facts', 33, 73.2, 17.4, 9.6, { fields: ['member_id', 'sl'], layout: 'side', labelWidth: 5, gap: 0.5, valign: 'middle', label: { size: 2.2, weight: 500, color: 'soft' }, value: { size: 2.9, weight: 700, color: 'ink' } }),
  ],
  back: [
    ...ground(27, 26.6, 23.6),
    art('ring', ellipse(27, 26.6, 15.6), { stroke: 'ink', strokeWidth: 0.9, dash: [0.01, 1.52], name: bi('Compass ring', 'কম্পাসের বৃত্ত') }),
    art('needles', needles(1), { fill: 'ink', name: bi('Compass points, dark', 'কম্পাসের কাঁটা, গাঢ়') }),
    art('needles2', needles(-1), { fill: 'c3', name: bi('Compass points, red', 'কম্পাসের কাঁটা, লাল') }),
    disc('dial', 27, 26.6, 13, 'card', { name: bi('Compass dial', 'কম্পাসের ডায়াল') }),
    qr('qr', 18.4, 18, 17.2, 'ink'),
    box('legend', -3, 50.6, 60, 39, 'ink', { bleed: true, name: bi('Dark panel', 'গাঢ় অংশ') }),
    rows('plan', 4, 51.6, 46, 11.6, { fields: ['date', 'time', 'venue', 'contact'], layout: 'side', labelWidth: 12.4, gap: 0.3, valign: 'middle', label: { size: 2.2, weight: 500, color: 'c1+45' }, value: { size: 2.5, weight: 700, color: 'card', max: 1 } }),
    art('panel', rect(4, 64, 46, 12.6, 1), { fill: 'card', name: bi('Signature panel', 'স্বাক্ষরের ঘর') }),
    ...signs(4, 64, 46, 12.6, 'ink'),
    lost(4, 77.2, 46, 6.6, 'card'),
  ],
};
