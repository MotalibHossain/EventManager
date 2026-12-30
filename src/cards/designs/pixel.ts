import { dice, poly, rect } from '../path';
import type { Pt } from '../path';
import type { Design } from '../types';
import { art, bi, box, logo, lost, photo, qr, rows, signs, t, text, v } from './kit';

// An old video game: everything is built from 2 mm squares, and the card breaks up into them at the bottom.
const U = 2;
/** Squares that get denser from one row to the next. Returns one path per colour. */
function dissolve(from: number, to: number, seed: number, colours: number) {
  const roll = dice(seed), out = Array.from({ length: colours }, () => ''), down = to > from, rows = Math.abs(to - from) / U;
  for (let r = 0; r < rows; r++) for (let x = -3; x < 57; x += U) {
    // The last rows lie outside the cut, so the pattern is already full before the edge.
    const full = Math.min(1, (r + 1) / (rows - 2)) ** 1.5, pick = Math.floor(roll() * colours);
    if (roll() < full * 1.12) out[pick] += rect(x - 0.01, (down ? from + r * U : from - (r + 1) * U) - 0.01, U + 0.02, U + 0.02);
  }
  return out;
}
/** A box whose corners are stairs. */
const steps = (x: number, y: number, w: number, h: number, n = 2): string => {
  const corner = (cx: number, cy: number, sx: number, sy: number, turn: boolean): Pt[] => { const p: Pt[] = []; for (let i = 0; i <= n; i++) { p.push([cx + sx * U * (n - i), cy + sy * U * i]); if (i < n) p.push([cx + sx * U * (n - i), cy + sy * U * (i + 1)]); } return turn ? p.reverse() : p; };
  return poly([...corner(x, y, 1, 1, true), ...corner(x + w, y, -1, 1, false), ...corner(x + w, y + h, -1, -1, true), ...corner(x, y + h, 1, -1, false)]);
};
/** A small picture from rows of # and spaces. */
const sprite = (x: number, y: number, s: number, map: string[]) => map.flatMap((row, j) => [...row].map((c, i) => (c === '#' ? rect(x + i * s - 0.01, y + j * s - 0.01, s + 0.02, s + 0.02) : ''))).join('');
const HEART = [' ## ## ', '#######', '#######', ' ##### ', '  ###  ', '   #   '];
const [low1, low2, low3] = dissolve(73, 89, 7, 3), [high1, high2] = dissolve(13, -3, 21, 2);

export const pixel: Design = {
  id: 'pixel',
  name: bi('Pixel game', 'পিক্সেল গেম'),
  note: bi('Old video game squares, for a hackathon or gaming day', 'পুরোনো ভিডিও গেমের আদলে, হ্যাকাথন বা গেমিং দিনের জন্য'),
  w: 54, h: 86, font: 'anek',
  colors: { c1: '#2a1259', c2: '#ff4a8b', c3: '#ffd23f', c4: '#25d5c8', white: '#ffffff', soft: '#d5c8f5' },
  front: [
    box('ground', -3, -3, 60, 92, 'c1', { bleed: true, name: bi('Background', 'পটভূমি') }),
    art('low1', low1, { bleed: true, fill: 'c2', name: bi('Pink squares', 'গোলাপি ঘর') }),
    art('low2', low2, { bleed: true, fill: 'c3', name: bi('Yellow squares', 'হলুদ ঘর') }),
    art('low3', low3, { bleed: true, fill: 'c4', name: bi('Blue squares', 'ফিরোজা ঘর') }),
    art('logo-back', steps(4, 3.6, 12, 12, 1), { fill: 'white', name: bi('Logo square', 'লোগোর ঘর') }),
    logo('logo', 5.2, 4.8, 9.6),
    text('event', 18.4, 3.6, 32, 12, [v('{{event}}', 3.3, 'white', { weight: 700, max: 3, second: 0.82, leading: 1.1 })], { valign: 'middle' }),
    art('ghost1', steps(10, 20, 30, 30), { fill: 'c4', name: bi('Blue shadow', 'ফিরোজা ছায়া') }),
    art('ghost2', steps(14, 22, 30, 30), { fill: 'c2', name: bi('Pink shadow', 'গোলাপি ছায়া') }),
    photo('photo', 12, 21, 30, 30, { mask: 'path', d: steps(0, 0, 30, 30), box: [30, 30], fill: 'c1+72', figure: 'c1+38' }),
    text('who', 4, 53.4, 46, 13.4, [
      v('{{name}}', 5.4, 'c3', { weight: 800, width: 112.5, max: 2, second: 0.76, leading: 1.02 }),
      v('{{department}}, {{year}}', 3, 'white', { weight: 600, gap: 0.3 }),
    ], { align: 'center', valign: 'middle' }),
    art('heart', sprite(4, 68.6, 0.8, HEART), { fill: 'c2', name: bi('Heart', 'হৃদয়') }),
    text('id', 11.4, 67.6, 17, 6.6, [v('{{member_id}}', 3.5, 'white', { weight: 700 }), t('SL {{sl}}', 'ক্রম {{sl}}', 3.5, 'white', { weight: 700, unless: 'member_id' })], { valign: 'middle' }),
    art('pass-box', steps(29.4, 67, 20.8, 7.4, 0), { fill: 'pass', name: bi('Pass type label', 'পাসের ধরন') }),
    text('pass', 30.4, 67, 18.8, 7.4, [v('{{pass}}', 3.4, 'onpass', { weight: 700 })], { align: 'center', valign: 'middle' }),
  ],
  back: [
    box('ground', -3, -3, 60, 92, 'c1', { bleed: true, name: bi('Background', 'পটভূমি') }),
    art('high1', high1, { bleed: true, fill: 'c4', name: bi('Blue squares', 'ফিরোজা ঘর') }),
    art('high2', high2, { bleed: true, fill: 'c2', name: bi('Pink squares', 'গোলাপি ঘর') }),
    art('qr-shade', steps(16, 13, 26, 26, 1), { fill: 'c3', name: bi('Yellow shadow', 'হলুদ ছায়া') }),
    art('qr-back', steps(14, 11, 26, 26, 1), { fill: 'white', name: bi('White square', 'সাদা ঘর') }),
    qr('qr', 16.4, 13.4, 21.2, 'c1'),
    rows('plan', 4, 41.4, 46, 17.4, { fields: ['date', 'time', 'venue', 'persons', 'contact'], layout: 'side', labelWidth: 13, gap: 0.5, valign: 'middle', label: { size: 2.4, weight: 600, color: 'soft' }, value: { size: 2.8, weight: 700, color: 'white', max: 2 } }),
    art('panel', steps(4, 60.6, 46, 13.4, 0), { fill: 'white', name: bi('Signature panel', 'স্বাক্ষরের ঘর') }),
    ...signs(4, 60.6, 46, 13.4, 'c1'),
    lost(4, 75, 46, 8, 'white'),
  ],
};
