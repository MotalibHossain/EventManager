import { ellipse, line, poly, polar } from '../path';
import type { Pt } from '../path';
import type { Design } from '../types';
import { art, bi, box, disc, logo, lost, photo, qr, rows, signs, t, text, v } from './kit';

// An evening invitation in the manner of the 1920s: rays of gold behind the photo and a stepped double frame.
const rays = (cx: number, cy: number) => Array.from({ length: 36 }, (_, i) => poly([[cx, cy], polar(cx, cy, 95, i * 10 - 2.2), polar(cx, cy, 95, i * 10 + 2.2)])).join('');
/** A frame whose corners are cut into steps. */
const stepped = (m: number, s: number) => {
  const [l, t0, r, b] = [m, m, 54 - m, 86 - m];
  const p: Pt[] = [[l + 2 * s, t0], [r - 2 * s, t0], [r - 2 * s, t0 + s], [r - s, t0 + s], [r - s, t0 + 2 * s], [r, t0 + 2 * s], [r, b - 2 * s], [r - s, b - 2 * s], [r - s, b - s], [r - 2 * s, b - s], [r - 2 * s, b], [l + 2 * s, b], [l + 2 * s, b - s], [l + s, b - s], [l + s, b - 2 * s], [l, b - 2 * s], [l, t0 + 2 * s], [l + s, t0 + 2 * s], [l + s, t0 + s], [l + 2 * s, t0 + s]];
  return poly(p);
};
const frame = [
  art('frame', stepped(2.6, 2), { stroke: 'gold', strokeWidth: 0.55, name: bi('Gold frame', 'সোনালি ফ্রেম') }),
  art('frame2', stepped(3.7, 2), { stroke: 'gold', strokeWidth: 0.2, name: bi('Inner gold frame', 'ভেতরের সোনালি ফ্রেম') }),
];
const divider = (y: number) => art('divider', line([13, y], [24.6, y]) + line([29.4, y], [41, y]), { stroke: 'gold', strokeWidth: 0.25, name: bi('Gold line', 'সোনালি রেখা') });
const diamond = (y: number) => art('diamond', poly([[27, y - 1.3], [28.3, y], [27, y + 1.3], [25.7, y]]), { fill: 'gold', name: bi('Diamond', 'হীরক') });

export const gala: Design = {
  id: 'gala',
  name: bi('Gold evening', 'সোনালি সন্ধ্যা'),
  note: bi('Midnight blue and gold, for a formal yearly meeting', 'গাঢ় নীল ও সোনালি, আনুষ্ঠানিক বার্ষিক সভার জন্য'),
  w: 54, h: 86, font: 'notoserif',
  colors: { c1: '#0f1634', gold: '#e2bd6c', white: '#fffaf0', soft: '#cfd3e6' },
  front: [
    box('ground', -3, -3, 60, 92, 'c1', { bleed: true, name: bi('Night blue', 'গাঢ় নীল') }),
    art('rays', rays(27, 38), { fill: 'c1+9', name: bi('Rays', 'রশ্মি') }),
    ...frame,
    disc('logo-back', 27, 10.4, 5, 'white', { name: bi('Logo circle', 'লোগোর বৃত্ত') }),
    logo('logo', 22.6, 6, 8.8),
    text('event', 8, 15.8, 38, 7.4, [v('{{event}}', 3, 'gold', { weight: 600, max: 2, second: 0.82, leading: 1.14 })], { align: 'center', valign: 'middle' }),
    art('oval', ellipse(27, 40.4, 13.2, 15) + ellipse(27, 40.4, 14.4, 16.2), { stroke: 'gold', strokeWidth: 0.35, name: bi('Oval rings', 'ডিম্বাকার বৃত্ত') }),
    photo('photo', 14.8, 26.4, 24.4, 28, { mask: 'ellipse', fill: 'c1+20', figure: 'c1+45' }),
    text('who', 7, 57.4, 40, 13, [
      v('{{name}}', 4.8, 'white', { weight: 700, max: 2, second: 0.78, leading: 1.08 }),
      v('{{department}}, {{year}}', 2.7, 'soft', { weight: 500, gap: 0.4 }),
    ], { align: 'center', valign: 'middle' }),
    divider(72.4), diamond(72.4),
    text('id', 8.4, 73.6, 18, 6.4, [v('{{member_id}}', 2.9, 'gold', { weight: 700 }), t('SL {{sl}}', 'ক্রম {{sl}}', 2.9, 'gold', { weight: 700, unless: 'member_id' })], { valign: 'middle' }),
    text('pass', 27.6, 73.6, 18, 6.4, [v('{{pass}}', 2.9, 'gold', { weight: 700 })], { align: 'right', valign: 'middle' }),
  ],
  back: [
    box('ground', -3, -3, 60, 92, 'c1', { bleed: true, name: bi('Night blue', 'গাঢ় নীল') }),
    art('rays', rays(27, 24), { fill: 'c1+9', name: bi('Rays', 'রশ্মি') }),
    ...frame,
    text('org', 8.4, 6, 37.2, 7.4, [v('{{org}}', 2.6, 'gold', { weight: 600, max: 2, second: 0, leading: 1.14 })], { align: 'center', valign: 'middle' }),
    box('qr-back', 16.6, 14.8, 20.8, 20.8, 'white', { radius: 0.8, stroke: 'gold', strokeWidth: 0.6, name: bi('QR panel', 'কিউআরের ঘর') }),
    qr('qr', 18.6, 16.8, 16.8, 'c1'),
    rows('plan', 7.6, 37.6, 38.8, 16.4, { fields: ['date', 'time', 'venue', 'contact'], layout: 'side', labelWidth: 11.6, gap: 0.5, valign: 'middle', label: { size: 2.2, weight: 500, color: 'gold' }, value: { size: 2.4, weight: 600, color: 'white', max: 2 } }),
    box('panel', 6.2, 55.2, 41.6, 13, 'white', { radius: 0.8, name: bi('Signature panel', 'স্বাক্ষরের ঘর') }),
    ...signs(5.6, 55.2, 42.8, 13, 'c1', 2),
    lost(8.2, 69.2, 37.6, 11, 'gold', 'white'),
  ],
};
