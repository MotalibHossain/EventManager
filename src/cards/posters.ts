import { arcCurves, crescent, hill, polar, poly, turn } from './path';
import type { Pt } from './path';
import type { Design, El, FontId, Line, Paint } from './types';
import { art, bi, box, disc, logo, photo, plan, qr, text, v } from './designs/kit';
import { pieces } from '../art/draw';
import { GROUP } from '../art/scenes';
import { at } from '../art/people';
import { goldPaper } from './designs/golden';
import { compass, crowd, dotGrid, fir, hatch, leaf, tent, zigzag } from './designs/ornaments';

// Pictures to send to members: the programme of the day (or any list) and congratulations for one person.
// They are drawn by the same engine as the cards. 108 by 135 millimetres is a post of 1080 by 1350 dots.

export type Shape = { id: string; label: { en: string; bn: string }; w: number; h: number };
export const SHAPES: Shape[] = [
  { id: 'post', label: bi('Post', 'পোস্ট'), w: 108, h: 135 }, { id: 'square', label: bi('Square', 'বর্গাকার'), w: 108, h: 108 }, { id: 'story', label: bi('Story', 'স্টোরি'), w: 108, h: 192 }, { id: 'a4', label: bi('A4', 'এ৪'), w: 210, h: 297 },
];

const W = 108, H = 135;
type Look = { id: string; name: Design['name']; font: FontId; colors: Record<string, string>; art: El[]; over?: El[]; title: string; head: string; ink: string; soft: string; time: string; dot: string; script?: boolean; centre?: boolean; top?: number; low?: number; org?: number; /** The foot is the desk of EventManager, with members standing behind it. */ desk?: boolean };
/** The words and the list, the same on every look. */
function sheet(o: Look): Design {
  const top = o.top ?? 0, end = H - (o.desk ? -1.4 : (o.low ?? 0)), al = o.centre ? 'center' : 'left', x = o.centre ? 14 : 9, w = W - 2 * x;
  const say = (size: number, color: string, more: Partial<Line> = {}): Partial<Line> & { size: number; color: string } => ({ size, color, ...more });
  const head = say(o.script ? 9 : 5.2, o.head, o.script ? { font: 'galada' } : { weight: 700 });
  return {
    id: o.id, name: o.name, note: bi(''), w: W, h: H, font: o.font, colors: o.colors, back: [],
    front: [
      ...o.art,
      ...(o.centre
        ? [disc('logo-back', 54, top + 16, 8.6, '#ffffff'), logo('logo', 46.2, top + 8.2, 15.6)]
        : [disc('logo-back', 18, top + 17, 9, '#ffffff'), logo('logo', 9.9, top + 8.9, 16.2), text('org', 30, top + 8, o.org ?? 57, 18, [v('{{org}}', 4.2, o.ink, { weight: 700, max: 2, second: 0, leading: 1.12 })], { valign: 'middle' })]),
      text('heading', x, top + (o.centre ? 25.6 : 28.6), w, o.script ? 10.6 : 7, [v('{{heading}}', head.size, head.color, { ...head, second: 0 })], { align: al, valign: 'middle' }),
      text('title', x, top + (o.script ? 36.6 : 35.8), w, 17.4, [v('{{event}}', 9.4, o.title, { weight: 800, max: 2, second: 0, leading: 1.03 })], { align: al, valign: 'middle' }),
      text('facts', x, top + 54.4, w, 9.6, [v('{{date}}, {{time}}', 4.4, o.ink, { weight: 700, second: 0 }), v('{{venue}}', 3.9, o.soft, { weight: 600, second: 0, gap: 0.2 })], { align: al, valign: 'middle' }),
      ...(o.over ?? []),
      plan('plan', x, top + 67, w, end - top - 67 - (o.desk ? 35.2 : 19.4), { grow: true, lead: 26, end: 27, gap: 2.6, time: { size: 5, weight: 800, color: o.time }, text: { size: 5.6, weight: 700, color: o.ink, leading: 1.1 }, note: { size: 4, weight: 500, color: o.soft }, dot: o.dot, head: o.head }),
      text('foot', x, end - 14.4, w - 18, 9, [v('{{label.contact}}: {{contact}}', 3.7, o.desk ? 'white' : o.ink, { weight: 700, showIf: 'contact', second: 0 }), v('{{foot}}', 3.4, o.desk ? 'light' : o.soft, { weight: 600, second: 0 })], { valign: 'middle' }),
      box('qr-back', W - x - 14.2, end - (o.desk ? 17.6 : 18), 14.2, 14.2, '#ffffff', { radius: 1.4, showIf: 'page' }), qr('qr', W - x - 13.4, end - (o.desk ? 16.8 : 17.2), 12.6, '#15182c', { showIf: 'page' }),
    ],
  };
}

const field = (id: string, fill: Paint) => box(id, -3, -3, W + 6, H + 6, fill, { bleed: true });
const beams = [[4, 88, 30], [36, 48, 2], [70, 104, 58], [98, 66, 18]].map(([a, b, c], i) => art('beam' + i, poly([[a - 3, -3], [a + 3, -3], [b, 104], [c, 104]]), { bleed: true, fill: 'light', opacity: 0.1 }));
const FAR: Pt[] = [[-3, 116], [14, 107], [30, 114], [50, 104], [70, 113], [90, 105], [111, 112]], NEAR: Pt[] = [[-3, 124], [22, 120], [48, 124.6], [78, 119.6], [111, 123]];
const camping = (dy: number, c: { far: string; mid: string; near: string; cloth: string; door: string }) => {
  const d = (p: Pt[]): Pt[] => p.map(([x, y]) => [x, y + dy]), a = tent(66, 122 + dy, 21), b = tent(88, 121 + dy, 15);
  return [
    art('far', hill(d(FAR), H + 4), { bleed: true, fill: c.far }),
    art('firs', [[5, 121, 17], [12, 122, 12], [19, 122.4, 15], [46, 123, 10], [52, 123.4, 14], [104, 121, 18], [98, 121.4, 12]].map(([x, y, h]) => fir(x, y + dy, h)).join(''), { fill: c.mid }),
    art('tents', a.cloth + b.cloth, { fill: c.cloth }), art('doors', a.door + b.door, { fill: c.door }), art('poles', a.poles + b.poles, { stroke: c.door, strokeWidth: 0.6 }),
    art('near', hill(d(NEAR), H + 4), { bleed: true, fill: c.near }),
  ];
};
/** Members side by side, as on a group photo, down to where the desk hides them. `y` is the top of the desk. */
const TEAM = [7, 12, 1, 2, 4, 10, 5, 8, 3];
const team = (y: number) => TEAM.flatMap((who, i) => pieces(at({ ...GROUP[who].p, left: undefined, right: undefined, long: 96 }, { x: 5.6 + i * 12.1, y: y - (i % 2 ? 4.7 : 3.6), s: 0.137 })).map((p, k) => art(`team${i}-${k}`, p.d, { fill: p.f, stroke: p.s, strokeWidth: p.w, opacity: p.o, stand: y })));
const teeth = (y: number, up: boolean) => { const p: Pt[] = []; for (let x = -3; x < W + 3; x += 6) p.push([x, y], [x + 3, y + (up ? -3 : 3)]); return poly(up ? [...p, [W + 6, y], [W + 6, H + 3], [-3, H + 3]] : [...p, [W + 6, y], [W + 6, -3], [-3, -3]]); };
const pill = (id: string, x: number, y: number, w: number, h: number, c: string) => box(id, x, y, w, h, c, { stick: 'right', radius: h / 2, rotate: -45 });

export const PLANS: Design[] = [
  sheet({
    id: 'plan-hall', name: bi('All together', 'সবাই একসঙ্গে'), font: 'anek', title: 'ocean', head: 'sky', ink: 'ocean', soft: 'soft', time: 'sky', dot: 'aqua', desk: true,
    colors: { paper: '#ffffff', ocean: '#0b3c6f', soft: '#48627d', aqua: '#3cc4b5', sky: '#2f70b5', deep: '#124a85', white: '#ffffff', light: '#ebf5f9' },
    art: [
      field('paper', 'paper'), disc('light', 108, 2, 34, 'light', { stick: 'right' }), disc('ring', 108, 2, 25, undefined, { stick: 'right', stroke: 'aqua', strokeWidth: 1.6 }),
      // The blue front goes up behind the aqua top, so no thin line of the people shows between the two.
      ...team(H - 18), box('desk', -3, H - 16.8, W + 6, 20.2, 'ocean', { bleed: true }), box('desk-top', -3, H - 18, W + 6, 2.4, 'aqua', { bleed: true }),
    ],
  }),
  sheet({
    id: 'plan-night', name: bi('Stage lights', 'মঞ্চের আলো'), font: 'anek', title: 'white', head: 'gold', ink: 'white', soft: 'light', time: 'gold', dot: 'c2+30', low: 9,
    colors: { night: '#180f3f', c1: '#76209f', c2: '#f22d83', light: '#ffdcf0', white: '#ffffff', gold: '#ffd166' },
    art: [field('ground', { from: 'night', via: 'c1', to: 'c2', angle: 90 }), ...beams, art('crowd-far', crowd(7, 125.6, 2.9, H + 4, 114), { bleed: true, fill: 'c1-34' }), art('crowd', crowd(23, 129.4, 3.7, H + 4, 114), { bleed: true, fill: 'night' })],
  }),
  sheet({
    id: 'plan-gold', name: bi('Golden', 'সোনালি'), font: 'notoserif', title: 'ink', head: 'gold-18', ink: 'ink', soft: 'soft', time: 'gold-24', dot: 'gold', script: true, centre: true, low: 6,
    colors: { ivory: '#fbf6e9', black: '#19130c', gold: '#c4942f', ink: '#3d2c10', soft: '#6d5a36' },
    art: goldPaper(W, H, 1.15),
  }),
  sheet({
    id: 'plan-camp', name: bi('Camp', 'ক্যাম্প'), font: 'anek', title: 'c1', head: 'c4', ink: 'ink', soft: 'soft', time: 'c1', dot: 'c4', low: 14, org: 49,
    colors: { sky: '#e8f4ee', sun: '#ffd98a', c1: '#0c4f3d', c2: '#8cc2a2', c3: '#2c7a55', c4: '#e2611c', ink: '#14312a', soft: '#4c665c', white: '#ffffff' },
    art: [
      field('sky', { from: 'sky', to: 'white', angle: 90 }), disc('sun', 92, 15, 11, 'sun', { stick: 'right', opacity: 0.85 }), art('compass-ring', compass(92, 15, 9).ring, { stick: 'right', stroke: 'c4', strokeWidth: 0.4 }), art('compass', compass(92, 15, 9).star, { stick: 'right', fill: 'c4' }),
      ...camping(9.6, { far: 'c2+30', mid: 'c3', near: 'c1', cloth: 'c4', door: 'c1' }),
    ],
  }),
  sheet({
    id: 'plan-festive', name: bi('Festive', 'উৎসব'), font: 'baloo', title: 'red', head: 'sun', ink: 'ink', soft: 'soft', time: 'red', dot: 'sun', script: true, centre: true, low: 6,
    colors: { red: '#cf1f2e', deep: '#9a1220', sun: '#f0a417', paper: '#fffaf0', ink: '#3a1216', soft: '#7a5558' },
    art: [
      field('paper', 'paper'), disc('halo', 54, 2, 40, 'sun', { opacity: 0.16 }), art('teeth-top', teeth(3, false), { bleed: true, fill: 'red' }), art('teeth-low', teeth(H - 4, true), { bleed: true, fill: 'red' }),
      ...[[-2, 14], [110, 14]].flatMap(([x, y], i) => [art('fan' + i, Array.from({ length: 5 }, (_, k) => turn(leaf(x, y, 22, 7, 0, 3).blade, x, y, (i ? 180 : 0) + (k - 2) * 24 + (i ? -16 : 16))).join(''), { stick: i ? 'right' : 'left', fill: 'red', opacity: 0.92 }), disc('fan-dot' + i, x, y, 4.4, 'sun', { stick: i ? 'right' : 'left' })]),
    ],
  }),
  sheet({
    id: 'plan-party', name: bi('Confetti', 'কনফেটি'), font: 'baloo', title: 'white', head: 'yellow', ink: 'white', soft: 'mint', time: 'yellow', dot: 'coral',
    colors: { c1: '#05445c', c2: '#0c8a86', coral: '#ff6f59', yellow: '#ffd449', mint: '#b9f3da', white: '#ffffff' },
    art: [
      field('ground', { from: 'c1', to: 'c2', angle: 70 }), disc('ring', 99, 14, 8, undefined, { stick: 'right', stroke: 'coral', strokeWidth: 4.6 }), disc('ring2', 88, 5, 2.6, undefined, { stick: 'right', stroke: 'yellow', strokeWidth: 1.6 }), art('zig', zigzag(84, 29, 9, 3, 3), { stick: 'right', stroke: 'yellow', strokeWidth: 1.4 }),
      art('dots', dotGrid(86, 115.4, 8, 7, 3.4, 0.6), { stick: 'right', fill: 'mint', opacity: 0.4 }), art('hatch', hatch(104, 64, 9, 1.8, -45), { stick: 'right', stroke: 'mint', strokeWidth: 0.4, opacity: 0.6 }), pill('pill1', 88, 128, 32, 8, 'coral'), pill('pill2', 99, 132, 26, 7, 'yellow'),
    ],
  }),
];

// ---- Congratulations: a square, with the photo of the person ----

const laurel = (cx: number, cy: number, r: number) => { let blades = '', veins = ''; for (const side of [-1, 1]) for (let i = 0; i < 9; i++) { const a = 90 + side * (14 + i * 15.5), rad = (a * Math.PI) / 180, x = cx + r * Math.cos(rad), y = cy + r * Math.sin(rad), size = 11.4 - i * 0.55; for (const out of [28, -34]) { const l = leaf(x, y, size, size * 0.42, a + side * (90 + out), 2); blades += l.blade; veins += l.veins; } } return { blades, veins, stems: [[104, 228], [76, -48]].map(([from, to]) => { const [x, y] = polar(cx, cy, r, from); return `M${x} ${y}${arcCurves(cx, cy, r, from, to)}`; }).join('') }; };
const wreath = laurel(54, 46, 25.4);
/** A dry brush: a broad stroke with ragged ends. */
const brush = (x: number, y: number, w: number, h: number) => { const a: Pt[] = [[0, 0.2], [0.05, 0.02], [0.3, 0.06], [0.62, 0], [0.97, 0.05], [0.93, 0.16], [1, 0.22], [0.95, 0.36], [0.99, 0.5], [0.94, 0.62], [1, 0.74], [0.92, 0.86], [0.7, 0.95], [0.4, 0.93], [0.12, 1], [0.03, 0.9], [0.07, 0.76], [0.01, 0.66], [0.05, 0.5], [-0.01, 0.38], [0.04, 0.3]]; return poly(a.map(([p, q]): Pt => [x + p * w, y + q * h])); };

export const CONGRATS: Design[] = [
  {
    id: 'congrats-laurel', name: bi('Laurel', 'লরেল মালা'), note: bi(''), w: 108, h: 108, font: 'anek', back: [],
    colors: { c1: '#0c5b46', c2: '#e9f5ec', gold: '#e0a92e', yellow: '#ffd75e', violet: '#5b2a86', ink: '#1d2333', white: '#ffffff', green: '#2f8f5b' },
    front: [
      box('ground', -3, -3, 114, 114, { from: 'c2', to: 'white', angle: 60 }, { bleed: true }),
      art('brush', brush(-5, 62, 118, 34), { bleed: true, fill: 'yellow' }), art('brush2', brush(-5, 58, 90, 9), { bleed: true, fill: 'yellow', opacity: 0.55 }),
      logo('logo', 5, 4.6, 13), text('org', 9, 101, 90, 4.6, [v('{{org}}', 3.1, 'c1', { weight: 700, second: 0 })], { align: 'center', valign: 'middle' }),
      art('stems', wreath.stems, { stroke: 'c1', strokeWidth: 0.7 }), art('laurel', wreath.blades, { fill: 'green' }), art('laurel-veins', wreath.veins, { stroke: 'c2', strokeWidth: 0.25 }),
      photo('photo', 33.4, 25.4, 41.2, 41.2, { mask: 'ellipse', fill: 'green+66', figure: 'green+20', stroke: 'gold', strokeWidth: 1.6 }),
      text('heading', 18, 4, 86, 14.6, [v('{{heading}}', 12.6, 'violet', { font: 'galada', second: 0 })], { align: 'center', valign: 'middle' }),
      art('plate', 'M14 77.6L96 75.4L94 87.4L12 89.6Z', { fill: 'violet' }),
      text('name', 17, 76.4, 74, 12.2, [v('{{name}}', 8.2, 'white', { weight: 800, width: 87.5, second: 0 })], { align: 'center', valign: 'middle', rotate: -1.5 }),
      text('reason', 9, 89.6, 90, 11.2, [v('{{reason}}', 4.7, 'ink', { weight: 700, max: 2, second: 0, leading: 1.14 })], { align: 'center', valign: 'middle' }),
    ],
  },
  {
    id: 'congrats-camp', name: bi('Camp', 'ক্যাম্প'), note: bi(''), w: 108, h: 108, font: 'anek', back: [],
    colors: { c1: '#22327e', c2: '#d3156a', c3: '#f0932b', sky: '#eef1fb', far: '#c5cce8', mid: '#8f9bcd', ink: '#1a2150', white: '#ffffff' },
    front: [
      box('ground', -3, -3, 114, 114, { from: 'white', to: 'sky', angle: 90 }, { bleed: true }),
      art('compass-ring', compass(92, 44, 14).ring, { stroke: 'far', strokeWidth: 0.5 }), art('compass', compass(92, 44, 14).star, { fill: 'far' }),
      ...camping(-44, { far: 'far', mid: 'mid', near: 'c1', cloth: 'c3', door: 'c1' }),
      box('low', -3, 96, 114, 15, 'c1', { bleed: true }),
      logo('logo', 6, 5, 15),
      box('ribbon-back', 27, 5.4, 75, 13.6, 'c2', { radius: 4, rotate: 0 }), box('ribbon', 25.6, 4.2, 75, 13.6, 'c1', { radius: 4 }),
      text('heading', 28, 4.2, 70, 13.6, [v('{{heading}}', 8.4, 'white', { weight: 800, upper: true, second: 0 })], { align: 'center', valign: 'middle' }),
      text('reason', 12, 19.8, 84, 11, [v('{{reason}}', 4.6, 'ink', { weight: 700, max: 2, second: 0, leading: 1.12 })], { align: 'center', valign: 'middle' }),
      box('frame', 34.4, 31.4, 39.2, 41.2, 'white', { radius: 4, stroke: 'c3', strokeWidth: 1 }), photo('photo', 36, 33, 36, 38, { mask: 'rect', radius: 3, fill: 'far', figure: 'mid', stroke: 'c1', strokeWidth: 1 }),
      art('plate', poly([[12, 81.6], [18, 75.4], [90, 75.4], [96, 81.6], [90, 87.8], [18, 87.8]]), { fill: 'white', stroke: 'c1', strokeWidth: 1.2 }),
      text('name', 19, 75.8, 70, 11.6, [v('{{name}}', 7.8, 'c1', { weight: 800, width: 87.5, second: 0 })], { align: 'center', valign: 'middle' }),
      text('org', 8, 97.4, 92, 8.4, [v('{{org}}', 4.2, 'white', { weight: 700, second: 0, max: 2 })], { align: 'center', valign: 'middle' }),
    ],
  },
];

