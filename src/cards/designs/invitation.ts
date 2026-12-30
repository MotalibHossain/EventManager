import { line, poly } from '../path';
import type { Pt } from '../path';
import type { Design } from '../types';
import { art, bi, box, logo, photo, qr, sign, t, text, v } from './kit';

// Green and gold, with the greeting set inside a pointed arch.
const archPath = (x: number, y: number, w: number, h: number, rise: number) => {
  const c = x + w / 2, s = y + rise;
  return `M${x} ${y + h}L${x} ${s}C${x} ${y + rise * 0.42} ${c - w * 0.17} ${y + rise * 0.26} ${c} ${y}C${c + w * 0.17} ${y + rise * 0.26} ${x + w} ${y + rise * 0.42} ${x + w} ${s}L${x + w} ${y + h}Z`;
};
/** Eight-point star, the building block of the corner lattice. */
const star = (cx: number, cy: number, r: number) => {
  const p: Pt[] = Array.from({ length: 16 }, (_, i) => { const a = (Math.PI / 8) * i, q = i % 2 ? r * 0.765 : r; return [cx + q * Math.cos(a), cy + q * Math.sin(a)]; });
  return poly(p);
};
/** `keep` can leave the middle free, so that no line runs behind words. */
const lattice = (x0: number, y0: number, cols: number, rowsN: number, keep: (i: number, j: number) => boolean = () => true, step = 6) => {
  let d = '';
  for (let i = 0; i < cols; i++) for (let j = 0; j < rowsN; j++) {
    if (!keep(i, j)) continue;
    const [cx, cy] = [x0 + i * step, y0 + j * step];
    d += star(cx, cy, 2.3);
    if (keep(i + 1, j)) d += line([cx + 2.3, cy], [cx + step - 2.3, cy]);
    if (keep(i, j + 1)) d += line([cx, cy + 2.3], [cx, cy + step - 2.3]);
  }
  return d;
};

export const invitation: Design = {
  id: 'invitation',
  name: bi('Invitation', 'আমন্ত্রণ'),
  note: bi('Formal green and gold, with the greeting inside an arch', 'সবুজ ও সোনালি, খিলানের ভেতরে সালাম ও আমন্ত্রণ'),
  w: 54, h: 86, font: 'notoserif',
  colors: { paper: '#fffdf8', ink: '#123a30', soft: '#4c635b', c1: '#075340', gold: '#c98a1b' },
  front: [
    box('paper', -3, -3, 60, 92, 'c1', { bleed: true, name: bi('Green ground', 'সবুজ পটভূমি') }),
    art('lattice', lattice(0, 0, 10, 15), { bleed: true, stroke: 'c1+30', strokeWidth: 0.16, name: bi('Star lattice', 'তারা নকশা') }),
    art('arch', archPath(4, 3.6, 46, 85.4, 21), { fill: 'paper', name: bi('Arch', 'খিলান') }),
    art('arch-line', archPath(5.2, 5.4, 43.6, 85, 20), { stroke: 'gold', strokeWidth: 0.35, name: bi('Gold line', 'সোনালি রেখা') }),
    logo('logo', 21.8, 11, 10.4),
    text('event', 8, 22.4, 38, 8.8, [v('{{event}}', 3.3, 'c1', { weight: 700, max: 2, second: 0.82, leading: 1.18 })], { align: 'center', valign: 'middle' }),
    photo('photo', 18.2, 32.6, 17.6, 21.6, { mask: 'path', d: archPath(0, 0, 17.6, 21.6, 7.4), box: [17.6, 21.6], fill: 'c1+88', figure: 'c1+58', stroke: 'gold', strokeWidth: 0.5 }),
    text('who', 7.4, 55.2, 39.2, 18, [
      v('{{name}}', 4.7, 'ink', { weight: 700, max: 2, second: 0.82, leading: 1.14 }),
      v('{{department}}, {{year}}', 2.8, 'soft', { weight: 500, gap: 0.5 }),
      v('{{label.member_id}} {{member_id}}', 3, 'c1', { weight: 700, gap: 0.6, showIf: 'member_id' }),
    ], { align: 'center', valign: 'middle' }),
    box('foot', -3, 75.4, 60, 14, 'gold', { bleed: true, name: bi('Gold band', 'সোনালি ফিতা') }),
    text('pass', 4, 76, 25, 9, [v('{{pass}}', 3.5, '#1c1503', { weight: 700 })], { valign: 'middle' }),
    text('sl', 30, 76, 20, 9, [t('SL {{sl}}', 'ক্রম {{sl}}', 2.9, '#1c1503', { weight: 700, leading: 1.2 }), t('Blood {{blood}}', 'রক্ত {{blood}}', 2.9, '#1c1503', { weight: 600, leading: 1.2, showIf: 'blood' })], { align: 'right', valign: 'middle' }),
  ],
  back: [
    box('paper', -3, -3, 60, 92, 'paper', { bleed: true, name: bi('Background', 'পটভূমি') }),
    box('head', -3, -3, 60, 30.6, 'c1', { bleed: true, name: bi('Green panel', 'সবুজ অংশ') }),
    art('lattice', lattice(0, 1.2, 10, 5, (i, j) => (i % 9 === 0 && j < 5) || (j % 4 === 0 && i < 10)), { bleed: true, stroke: 'c1+30', strokeWidth: 0.16, name: bi('Star lattice', 'তারা নকশা') }),
    text('greeting', 5, 4.4, 44, 19.4, [v('{{greeting}}', 3.1, '#ffffff', { weight: 500, max: 5, leading: 1.34 })], { align: 'center', valign: 'middle' }),
    box('gold-line', -3, 27.6, 60, 0.7, 'gold', { bleed: true, name: bi('Gold line', 'সোনালি রেখা') }),
    text('when', 4.4, 30.4, 27, 20.4, [
      v('{{date}}', 3, 'c1', { weight: 700, max: 2 }),
      v('{{time}}', 2.8, 'ink', { weight: 700, gap: 0.5 }),
      v('{{venue}}', 2.4, 'soft', { weight: 500, max: 3, gap: 0.5 }),
      v('{{contact}}', 2.5, 'ink', { weight: 600, gap: 0.5 }),
    ], { valign: 'middle' }),
    qr('qr', 33, 31.6, 17, 'c1'),
    sign('sign1', 0, 4.4, 53, 21.4, 13, 'ink', 2.2),
    sign('sign2', 1, 28.2, 53, 21.4, 13, 'ink', 2.2),
    text('quote', 4.4, 67.4, 45.2, 7.6, [v('{{quote}}', 2.3, 'c1', { weight: 600, max: 2, leading: 1.3 })], { align: 'center', valign: 'middle' }),
    box('foot', -3, 76.2, 60, 13, 'c1', { bleed: true, name: bi('Green foot', 'সবুজ নিচের অংশ') }),
    text('found', 4, 76.6, 46, 8.4, [
      v('{{found}}', 2.2, '#ffffff', { weight: 700, max: 1 }),
      v('{{address}}', 2, '#ffffff', { weight: 500, max: 2, gap: 0.2 }),
    ], { align: 'center', valign: 'middle' }),
  ],
};
