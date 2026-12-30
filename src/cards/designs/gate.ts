import { hill, line, rect } from '../path';
import type { Pt } from '../path';
import type { Design } from '../types';
import { art, bi, box, disc, logo, lost, photo, qr, rows, signs, t, text, v } from './kit';

// The gateway Rovers build from poles and rope at the entrance of a camp. The photo and the name hang from its beam.
const strands = (pts: [Pt, Pt][]) => pts.map(p => line(...p)).join('');
/** Square lashing where a pole of width `w` at `x` crosses a beam from `y` down to `y + h`. */
const lash = (x: number, w: number, y: number, h: number) => strands([
  ...[0, 1, 2].flatMap((i): [Pt, Pt][] => [[[x - 0.1, y - 0.55 - i], [x + w + 0.1, y - 0.55 - i]], [[x - 0.1, y + h + 0.55 + i], [x + w + 0.1, y + h + 0.55 + i]]]),
  ...[0, 1, 2].flatMap((i): [Pt, Pt][] => [[[x - 0.55 - i, y - 0.1], [x - 0.55 - i, y + h + 0.1]], [[x + w + 0.55 + i, y - 0.1], [x + w + 0.55 + i, y + h + 0.1]]]),
]);
const grain = (x: number) => line([x + 1.1, 23], [x + 1.1, 44]) + line([x + 2.7, 26], [x + 2.7, 66]) + line([x + 1.5, 50], [x + 1.5, 71]);
const LEFT = 4.4, RIGHT = 45.6, POLE = 4, BEAM = 15.4;
const gateway = [
  box('sky', -3, -3, 60, 92, { from: 'c1', to: 'c1+64', angle: 90 }, { bleed: true, name: bi('Sky', 'আকাশ') }),
  art('far', hill([[-3, 64], [8, 59], [20, 62.6], [33, 58], [45, 62], [57, 58.4]], 89), { bleed: true, fill: 'c2+34', name: bi('Far trees', 'দূরের গাছ') }),
  art('ground', hill([[-3, 71.4], [14, 69.6], [30, 71.2], [46, 69.4], [57, 71]], 89), { bleed: true, fill: 'c2', name: bi('Ground', 'মাটি') }),
  art('beam', rect(-3, BEAM, 60, 4), { bleed: true, fill: 'c3', name: bi('Beam', 'আড়া') }),
  art('poles', rect(LEFT, 5, POLE, 69, 1.4) + rect(RIGHT, 5, POLE, 69, 1.4), { fill: 'c3-14', name: bi('Poles', 'খুঁটি') }),
  art('grain', grain(LEFT) + grain(RIGHT), { stroke: 'c3-34', strokeWidth: 0.18, name: bi('Wood grain', 'কাঠের দাগ') }),
  art('rope-shade', lash(LEFT, POLE, BEAM, 4) + lash(RIGHT, POLE, BEAM, 4), { stroke: 'c3-48', strokeWidth: 1.16, name: bi('Rope shade', 'দড়ির ছায়া') }),
  art('rope', lash(LEFT, POLE, BEAM, 4) + lash(RIGHT, POLE, BEAM, 4), { stroke: 'rope', strokeWidth: 0.78, name: bi('Rope', 'দড়ি') }),
];
const board = { fill: 'c3+12', stroke: 'c3-30', strokeWidth: 0.4 };

export const gate: Design = {
  id: 'gate',
  name: bi('Camp gate', 'ক্যাম্প গেট'),
  note: bi('The pole and rope gateway of a Rover camp', 'রোভার ক্যাম্পের খুঁটি ও দড়ির তোরণ'),
  w: 54, h: 86, font: 'baloo',
  colors: { c1: '#8ccbe0', c2: '#3f7a3a', c3: '#a9713c', rope: '#f1d9a4', cream: '#fff8e6', ink: '#2c1a0b' },
  front: [
    ...gateway,
    logo('logo', 9.8, 3.6, 9),
    text('event', 19.6, 3.4, 25.2, 9.6, [v('{{event}}', 2.9, 'ink', { weight: 700, max: 3, second: 0.84, leading: 1.06 })], { valign: 'middle' }),
    art('hang', strands([[[17.6, 19.6], [17.6, 27]], [[36.4, 19.6], [36.4, 27]], [[15.4, 44], [15.4, 51]], [[38.6, 44], [38.6, 51]]]), { stroke: 'rope', strokeWidth: 0.7, name: bi('Hanging rope', 'ঝোলানো দড়ি') }),
    disc('plate', 27, 35.4, 14.4, 'c3-10', { stroke: 'c3-40', strokeWidth: 0.4, name: bi('Round board', 'গোল তক্তা') }),
    photo('photo', 14.2, 22.6, 25.6, 25.6, { mask: 'ellipse', fill: 'cream', figure: 'c3+34' }),
    art('board', rect(5.8, 51, 42.4, 16.2, 1.2), { ...board, fill: 'cream', name: bi('Name board', 'নামের তক্তা') }),
    text('who', 7.4, 51.8, 39.2, 14.6, [
      v('{{name}}', 5.2, 'ink', { weight: 800, max: 2, second: 0.78, leading: 1.02 }),
      v('{{department}}, {{year}}', 2.9, 'ink', { weight: 600, gap: 0.2 }),
    ], { align: 'center', valign: 'middle' }),
    text('id', 4, 74, 24, 8, [v('{{member_id}}', 3.7, '#ffffff', { weight: 700 }), t('SL {{sl}}', 'ক্রম {{sl}}', 3.7, '#ffffff', { weight: 700, unless: 'member_id' })], { valign: 'middle' }),
    art('pass-board', rect(28.6, 74.2, 21.8, 7.6, 3.8), { fill: 'pass', name: bi('Pass type label', 'পাসের ধরন') }),
    text('pass', 30, 74.2, 19, 7.6, [v('{{pass}}', 3.4, 'onpass', { weight: 700 })], { align: 'center', valign: 'middle' }),
  ],
  back: [
    ...gateway,
    art('hang', strands([[[19.4, 19.6], [19.4, 24]], [[34.6, 19.6], [34.6, 24]]]), { stroke: 'rope', strokeWidth: 0.7, name: bi('Hanging rope', 'ঝোলানো দড়ি') }),
    text('title', 9.6, 3.4, 34.8, 10.6, [v('{{org_short}}', 5, 'ink', { weight: 800, second: 0 }), v('{{day}} {{date_plain}}', 2.8, 'ink', { weight: 700 })], { align: 'center', valign: 'middle' }),
    art('qr-board', rect(15.6, 23.6, 22.8, 22.8, 1.2), { ...board, fill: 'cream', name: bi('QR board', 'কিউআর তক্তা') }),
    qr('qr', 18, 26, 18, 'ink'),
    rows('plan', 10.4, 47.4, 33.4, 11.8, { fields: ['time', 'venue', 'contact'], layout: 'side', labelWidth: 9.4, gap: 0.3, valign: 'middle', label: { size: 2.2, weight: 600, color: 'ink' }, value: { size: 2.5, weight: 700, color: 'ink', max: 2 } }),
    art('board', rect(4, 60, 46, 13.4, 1.2), { ...board, fill: 'cream', name: bi('Signature panel', 'স্বাক্ষরের ঘর') }),
    ...signs(4, 60, 46, 13.4, 'ink'),
    lost(4, 74.6, 46, 8.4, '#ffffff'),
  ],
};
