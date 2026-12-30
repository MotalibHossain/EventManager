import { ellipse, line, rect } from '../path';
import type { Pt } from '../path';
import type { Design } from '../types';
import { art, bi, box, disc, logo, lost, photo, qr, rows, signs, t, text, v } from './kit';

// A circuit board: the photo is the chip, copper runs from its pins to the edge, and gold contacts close the card.
const CX = 27, CY = 33, HALF = 13.2, PITCH = 2.4;
const pins = Array.from({ length: 9 }, (_, i) => (i - 4) * PITCH);
const legs = pins.map(p => rect(CX - HALF - 2.1, CY + p - 0.6, 3, 1.2, 0.2) + rect(CX + HALF - 0.9, CY + p - 0.6, 3, 1.2, 0.2) + rect(CX + p - 0.6, CY - HALF - 2.1, 1.2, 3, 0.2) + rect(CX + p - 0.6, CY + HALF - 0.9, 1.2, 3, 0.2)).join('');
/** Copper from the pins on the left: four turn up, one goes straight, four turn down. Bends are staggered so the runs stay parallel. */
const runs: { pts: Pt[]; via: boolean }[] = pins.map((p, i) => {
  const start: Pt = [CX - HALF - 2, CY + p];
  if (!p) return { pts: [start, [-3, CY]], via: false };
  const up = p < 0, k = up ? 3 - i : i - 5, x = 7.2 + k * 0.994, to = k * PITCH, end = [-3, 17, 19, 17][k];
  const y = CY + p + (up ? -(x - to) : x - to);
  return { pts: [start, [x, CY + p], [to, y], [to, up ? end : k === 0 ? 89 : 2 * CY - end + 2]], via: k > 0 };
});
const flip = ([x, y]: Pt): Pt => [54 - x, y];
const copper = [...runs, ...runs.map(r => ({ ...r, pts: r.pts.map(flip) }))];
const vias = copper.filter(r => r.via).map(r => r.pts.at(-1)!), dots = (spots: Pt[]) => spots.map(([x, y]) => ellipse(x, y, 0.85)).join('');
const fingers = Array.from({ length: 23 }, (_, i) => rect(-2.4 + i * 2.6, 81.4, 1.7, 9, 0.3)).join('');
const board = (id: string) => box(id, -3, -3, 60, 92, 'c1', { bleed: true, name: bi('Board', 'বোর্ড') });
const contacts = art('fingers', fingers, { bleed: true, fill: 'c3', name: bi('Gold contacts', 'সোনালি সংযোগ') });

export const circuit: Design = {
  id: 'circuit',
  name: bi('Circuit board', 'সার্কিট বোর্ড'),
  note: bi('The photo is the chip, wired to the edge of the card', 'ছবিটিই চিপ, তার গিয়েছে কার্ডের কিনারায়'),
  w: 54, h: 86, font: 'anek',
  colors: { c1: '#0b4a3d', c2: '#14171c', c3: '#ebbd52', silver: '#d5dbe1', line: '#ffffff', dim: '#b5d9cd' },
  front: [
    board('board'),
    art('copper', copper.map(r => line(...r.pts)).join('') + pins.map(p => line([CX + p, CY - HALF - 2], [CX + p, 13])).join(''), { stroke: 'c1+20', strokeWidth: 0.6, name: bi('Copper runs', 'তামার পথ') }),
    art('vias', dots(vias), { fill: 'c1-40', stroke: 'c3', strokeWidth: 0.45, name: bi('Solder points', 'ঝালাই বিন্দু') }),
    art('legs', legs, { fill: 'silver', name: bi('Chip legs', 'চিপের পা') }),
    box('chip', CX - HALF, CY - HALF, HALF * 2, HALF * 2, 'c2', { radius: 1.2, name: bi('Chip', 'চিপ') }),
    photo('photo', CX - 11.2, CY - 11.2, 22.4, 22.4, { mask: 'rect', radius: 0.8, fill: 'c2+24', figure: 'c2+52' }),
    box('head', -3, -3, 60, 16.6, 'c1-34', { bleed: true, name: bi('Top band', 'উপরের অংশ') }),
    disc('logo-back', 9, 7.2, 5, 'line', { name: bi('Logo circle', 'লোগোর বৃত্ত') }),
    logo('logo', 4.6, 2.8, 8.8),
    text('event', 16, 2.8, 34.4, 8.8, [v('{{event}}', 3.2, 'line', { weight: 700, width: 87.5, max: 2, second: 0.84, leading: 1.12 })], { valign: 'middle' }),
    text('who', 5, 52.6, 44, 16.4, [
      v('{{name}}', 5.8, 'line', { weight: 800, width: 87.5, max: 2, second: 0.78, leading: 1.04 }),
      v('{{department}}, {{year}}', 3.1, 'c3', { weight: 600, width: 87.5, gap: 0.3 }),
    ], { align: 'center', valign: 'middle' }),
    text('id', 5, 71, 20, 7.6, [v('{{member_id}}', 3.9, 'line', { weight: 700, width: 87.5 }), t('SL {{sl}}', 'ক্রম {{sl}}', 3.9, 'line', { weight: 700, unless: 'member_id' })], { valign: 'middle' }),
    box('pass-band', 27.4, 71, 21.8, 7.6, 'pass', { radius: 0.8, name: bi('Pass type label', 'পাসের ধরন') }),
    text('pass', 28.6, 71, 19.4, 7.6, [v('{{pass}}', 3.6, 'onpass', { weight: 700, width: 87.5 })], { align: 'center', valign: 'middle' }),
    contacts,
  ],
  back: [
    board('board'),
    art('copper', copper.map(r => line(...r.pts)).join(''), { stroke: 'c1+20', strokeWidth: 0.6, name: bi('Copper runs', 'তামার পথ') }),
    art('vias', dots(vias.filter(([, y]) => y < CY)), { fill: 'c1-40', stroke: 'c3', strokeWidth: 0.45, name: bi('Solder points', 'ঝালাই বিন্দু') }),
    box('head', -3, -3, 60, 16.6, 'c1-34', { bleed: true, name: bi('Top band', 'উপরের অংশ') }),
    text('title', 4, 2.4, 46, 9.6, [v('{{org}}', 3, 'line', { weight: 700, width: 87.5, max: 2, second: 0.84, leading: 1.1 })], { align: 'center', valign: 'middle' }),
    art('legs', legs, { fill: 'silver', name: bi('Chip legs', 'চিপের পা') }),
    box('chip', CX - HALF, CY - HALF, HALF * 2, HALF * 2, 'line', { radius: 1.2, name: bi('White square', 'সাদা ঘর') }),
    qr('qr', CX - 11, CY - 11, 22, 'c2'),
    box('shade', 3, 49.8, 48, 30.2, 'c1-34', { radius: 1.2, name: bi('Dark panel', 'গাঢ় অংশ') }),
    rows('plan', 5, 50.6, 44, 9.6, { fields: ['date', 'time', 'venue'], layout: 'side', labelWidth: 9.6, gap: 0.3, valign: 'middle', label: { size: 2.3, weight: 500, color: 'dim' }, value: { size: 2.7, weight: 700, width: 87.5, color: 'line', max: 1 } }),
    box('panel', 4.4, 61, 45.2, 11.6, 'line', { radius: 0.8, name: bi('Signature panel', 'স্বাক্ষরের ঘর') }),
    ...signs(4.4, 61, 45.2, 11.6, 'c2', 2.1),
    lost(5, 73, 44, 6.6, 'line'),
    contacts,
  ],
};
