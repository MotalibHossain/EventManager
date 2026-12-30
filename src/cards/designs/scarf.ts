import { poly } from '../path';
import type { Pt } from '../path';
import type { Design } from '../types';
import { art, bi, box, disc, logo, photo, qr, sign, text, v } from './kit';

// A Rover neckerchief: rolled round the neck and drawn through the woggle on the front, spread across the back.
const flip = (p: Pt[]): Pt[] => p.map(([x, y]) => [54 - x, y]);
const ROLL: Pt[] = [[-3, -3], [15.4, -3], [30.6, 20.6], [25.6, 26.4], [-3, 8.6]];
const EDGE: Pt[] = [[-3, 5.4], [26.6, 24.3], [25.6, 26.4], [-3, 8.6]];
const TAIL: Pt[] = [[25.4, 26], [29.4, 26.4], [20.4, 47], [5.6, 41.4]];
const TAIL_EDGE: Pt[] = [[25.4, 26], [26.5, 26.1], [8.4, 42.5], [5.6, 41.4]];

export const scarf: Design = {
  id: 'scarf',
  name: bi('Scarf', 'স্কার্ফ'),
  note: bi('The Rover neckerchief, with the logo as its woggle', 'রোভার স্কার্ফ, ওয়াগলের জায়গায় লোগো'),
  w: 54, h: 86, font: 'baloo',
  colors: { paper: '#ffffff', c1: '#00713a', c2: '#ffc233', ink: '#14281d', soft: '#4f6157', c3: '#d3202a' },
  front: [
    box('paper', -3, -3, 60, 92, 'paper', { bleed: true, name: bi('Background', 'পটভূমি') }),
    art('tail-right', poly(flip(TAIL)), { fill: 'c1-14', name: bi('Right end', 'ডান প্রান্ত') }),
    art('tail-right-edge', poly(flip(TAIL_EDGE)), { fill: 'c2', name: bi('Right end border', 'ডান প্রান্তের পাড়') }),
    art('tail-left', poly(TAIL), { fill: 'c1', name: bi('Left end', 'বাম প্রান্ত') }),
    art('tail-left-edge', poly(TAIL_EDGE), { fill: 'c2', name: bi('Left end border', 'বাম প্রান্তের পাড়') }),
    art('roll-right', poly(flip(ROLL)), { bleed: true, fill: 'c1-14', name: bi('Right fold', 'ডান ভাঁজ') }),
    art('roll-right-edge', poly(flip(EDGE)), { bleed: true, fill: 'c2', name: bi('Right fold border', 'ডান ভাঁজের পাড়') }),
    art('roll-left', poly(ROLL), { bleed: true, fill: 'c1', name: bi('Left fold', 'বাম ভাঁজ') }),
    art('roll-left-edge', poly(EDGE), { bleed: true, fill: 'c2', name: bi('Left fold border', 'বাম ভাঁজের পাড়') }),
    photo('photo', 15.4, 32.2, 23.2, 26.6, { mask: 'rect', radius: 2.4, fill: 'c1+84', figure: 'c1+46', stroke: 'paper', strokeWidth: 1.3 }),
    disc('woggle', 27, 24.4, 6.9, 'c3', { name: bi('Woggle', 'ওয়াগল') }),
    disc('logo-back', 27, 24.4, 5.9, 'paper', { name: bi('Logo circle', 'লোগোর বৃত্ত') }),
    logo('logo', 21.8, 19.2, 10.4),
    text('who', 3.6, 60, 46.8, 15, [
      v('{{name}}', 5.6, 'ink', { weight: 800, max: 2, second: 0.8, leading: 1.02 }),
      v('{{department}}, {{year}}', 3, 'soft', { weight: 500, gap: 0.2 }),
    ], { align: 'center', valign: 'middle' }),
    text('id', 3.4, 47.4, 11, 9.4, [v('{{label.member_id}}', 2.1, 'soft', { weight: 500, showIf: 'member_id' }), v('{{member_id}}', 2.7, 'ink', { weight: 700, showIf: 'member_id' })], { align: 'center', valign: 'middle' }),
    text('blood', 39.6, 47.4, 11, 9.4, [v('{{label.blood}}', 2.1, 'soft', { weight: 500, showIf: 'blood' }), v('{{blood}}', 4, 'c3', { weight: 800, showIf: 'blood' })], { align: 'center', valign: 'middle' }),
    box('foot', -3, 76, 60, 13, 'c1', { bleed: true, name: bi('Green foot', 'সবুজ নিচের অংশ') }),
    box('foot-line', -3, 75.2, 60, 0.9, 'c2', { bleed: true, name: bi('Yellow line', 'হলুদ রেখা') }),
    text('event', 4, 76.6, 32, 8, [v('{{event}}', 2.9, '#ffffff', { weight: 700, max: 2, second: 0.86, leading: 1.08 })], { valign: 'middle' }),
    text('pass', 36, 76.6, 14, 8, [v('{{pass}}', 2.9, 'c2', { weight: 700, max: 2 })], { align: 'right', valign: 'middle' }),
  ],
  back: [
    box('paper', -3, -3, 60, 92, 'paper', { bleed: true, name: bi('Background', 'পটভূমি') }),
    art('spread-edge', poly([[-3, -3], [57, -3], [57, 9], [27, 36.6], [-3, 9]]), { bleed: true, fill: 'c2', name: bi('Scarf border', 'স্কার্ফের পাড়') }),
    art('spread', poly([[-3, -3], [57, -3], [57, 5.8], [27, 33.4], [-3, 5.8]]), { bleed: true, fill: 'c1', name: bi('Scarf', 'স্কার্ফ') }),
    text('title', 8, 4, 38, 10.6, [
      v('{{org_short}}', 4.4, 'c2', { weight: 800, leading: 1.05 }),
      v('{{event}}', 2.9, '#ffffff', { weight: 600, max: 2, leading: 1.1 }),
    ], { align: 'center', valign: 'middle' }),
    logo('logo', 21.4, 15.6, 11.2),
    qr('qr', 4, 38.4, 17.6, 'ink'),
    text('when', 24, 37.6, 26, 19.4, [
      v('{{date}}', 3, 'c1', { weight: 700, max: 2, leading: 1.08 }),
      v('{{time}}', 2.9, 'ink', { weight: 700, gap: 0.2 }),
      v('{{venue}}', 2.5, 'soft', { weight: 500, max: 2, gap: 0.2 }),
      v('{{contact}}', 2.7, 'ink', { weight: 700, gap: 0.2 }),
    ], { valign: 'middle' }),
    sign('sign1', 0, 4, 58.6, 21.6, 13.6, 'ink', 2.3),
    sign('sign2', 1, 28.4, 58.6, 21.6, 13.6, 'ink', 2.3),
    box('foot', -3, 74.4, 60, 15, 'c1', { bleed: true, name: bi('Green foot', 'সবুজ নিচের অংশ') }),
    text('found', 4, 75, 46, 9.4, [
      v('{{found}}', 2.4, '#ffffff', { weight: 700, max: 1 }),
      v('{{address}}', 2.2, '#ffffff', { weight: 500, max: 2 }),
    ], { align: 'center', valign: 'middle' }),
  ],
};
