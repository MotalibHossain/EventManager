import { around, dice, ellipse, line, poly, turn } from '../path';
import type { Pt } from '../path';

// Small drawings that more than one design uses. All coordinates are millimetres on the card.
const n = (v: number) => Math.round(v * 100) / 100;

export const dotGrid = (x: number, y: number, cols: number, rows: number, step: number, r: number) => Array.from({ length: cols * rows }, (_, i) => ellipse(n(x + (i % cols) * step), n(y + Math.floor(i / cols) * step), r)).join('');
export const zigzag = (x: number, y: number, count: number, step: number, h: number) => line(...Array.from({ length: count + 1 }, (_, i): Pt => [n(x + i * step), n(y + (i % 2 ? h : 0))]));
/** A circle filled with slanted lines. */
export const hatch = (cx: number, cy: number, r: number, step: number, deg: number) => {
  let d = '';
  for (let o = -r + step / 2; o < r; o += step) { const half = Math.sqrt(r * r - o * o); d += turn(line([cx - half, cy + o], [cx + half, cy + o]), cx, cy, deg); }
  return d;
};
/** A leaf from its stem to its tip, and the veins to draw over it. */
export function leaf(x: number, y: number, len: number, wide: number, deg: number, veins = 5) {
  const w = wide / 2, blade = `M${x} ${y}C${n(x + len * 0.22)} ${n(y - w * 1.25)} ${n(x + len * 0.7)} ${n(y - w * 1.15)} ${n(x + len)} ${y}C${n(x + len * 0.7)} ${n(y + w * 1.15)} ${n(x + len * 0.22)} ${n(y + w * 1.25)} ${x} ${y}Z`;
  let v = line([x + len * 0.02, y], [n(x + len * 0.94), y]);
  for (let i = 1; i <= veins; i++) { const a = x + (len * i) / (veins + 1.4), r = w * 0.74 * Math.sin((Math.PI * i) / (veins + 1)); v += line([n(a), y], [n(a + r * 0.75), n(y - r)]) + line([n(a), y], [n(a + r * 0.75), n(y + r)]); }
  return { blade: turn(blade, x, y, deg), veins: turn(v, x, y, deg) };
}
/** A strip of the given width between two points. */
export function strip([x1, y1]: Pt, [x2, y2]: Pt, w: number, off = 0) {
  const l = Math.hypot(x2 - x1, y2 - y1), [nx, ny] = [-(y2 - y1) / l, (x2 - x1) / l], p = (x: number, y: number, o: number): Pt => [n(x + nx * o), n(y + ny * o)];
  return poly([p(x1, y1, off - w / 2), p(x2, y2, off - w / 2), p(x2, y2, off + w / 2), p(x1, y1, off + w / 2)]);
}
/** Heads, shoulders and raised hands along the bottom of a stage. */
export function crowd(seed: number, y: number, size: number, base: number, to = 60) {
  const roll = dice(seed);
  let d = '';
  for (let x = -5; x < to; x += size * (1.7 + roll() * 0.5)) {
    const top = y + roll() * size * 0.9, r = size * (0.62 + roll() * 0.12), s = size * 1.35;
    d += ellipse(n(x), n(top), n(r), n(r * 1.15)) + `M${n(x - s)} ${base}L${n(x - s)} ${n(top + size * 2)}C${n(x - s * 0.9)} ${n(top + size)} ${n(x + s * 0.9)} ${n(top + size)} ${n(x + s)} ${n(top + size * 2)}L${n(x + s)} ${base}Z`;
    if (roll() > 0.55) { const side = roll() > 0.5 ? 1 : -1, hx = x + side * size * (1.1 + roll() * 0.5), hy = top - size * (1.2 + roll() * 0.9); d += poly([[n(x + side * s * 0.62), n(top + size * 1.7)], [n(hx - size * 0.2), n(hy)], [n(hx + size * 0.24), n(hy)], [n(x + side * s * 1.02), n(top + size * 1.8)]]) + ellipse(n(hx), n(hy - size * 0.24), n(size * 0.32), n(size * 0.4)); }
  }
  return d;
}
/** Lines of a calendar, a clock and a map pin in a box of `s`. */
export const calendar = (x: number, y: number, s: number) => `M${x} ${n(y + s * 0.16)}L${x + s} ${n(y + s * 0.16)}L${x + s} ${y + s}L${x} ${y + s}Z` + line([x, n(y + s * 0.4)], [x + s, n(y + s * 0.4)]) + line([n(x + s * 0.28), y], [n(x + s * 0.28), n(y + s * 0.27)]) + line([n(x + s * 0.72), y], [n(x + s * 0.72), n(y + s * 0.27)]);
export const calendarDots = (x: number, y: number, s: number) => dotGrid(n(x + s * 0.26), n(y + s * 0.57), 3, 2, n(s * 0.24), n(s * 0.055));
export const clockFace = (x: number, y: number, s: number) => ellipse(x + s / 2, y + s / 2, s / 2) + line([x + s / 2, n(y + s * 0.2)], [x + s / 2, y + s / 2], [n(x + s * 0.72), n(y + s * 0.62)]);
export const pin = (x: number, y: number, s: number) => `M${x + s / 2} ${y + s}C${n(x + s * 0.2)} ${n(y + s * 0.62)} ${n(x + s * 0.12)} ${n(y + s * 0.5)} ${n(x + s * 0.12)} ${n(y + s * 0.37)}C${n(x + s * 0.12)} ${n(y + s * 0.15)} ${n(x + s * 0.29)} ${y} ${x + s / 2} ${y}C${n(x + s * 0.71)} ${y} ${n(x + s * 0.88)} ${n(y + s * 0.15)} ${n(x + s * 0.88)} ${n(y + s * 0.37)}C${n(x + s * 0.88)} ${n(y + s * 0.5)} ${n(x + s * 0.8)} ${n(y + s * 0.62)} ${x + s / 2} ${y + s}Z`;
export const pinEye = (x: number, y: number, s: number) => ellipse(x + s / 2, n(y + s * 0.37), n(s * 0.15));
/** A water lily, the national flower: petals in three rows. */
export function lily(cx: number, cy: number, r: number) {
  const petal = (len: number, w: number) => `M${cx} ${cy}C${n(cx - w)} ${n(cy - len * 0.45)} ${n(cx - w * 0.7)} ${n(cy - len * 0.82)} ${cx} ${n(cy - len)}C${n(cx + w * 0.7)} ${n(cy - len * 0.82)} ${n(cx + w)} ${n(cy - len * 0.45)} ${cx} ${cy}Z`;
  return [-78, -52, -26, 0, 26, 52, 78].map(a => turn(petal(r * (1 - Math.abs(a) / 420), r * 0.24), cx, cy, a)).join('');
}
/** The flower of a jamdani sari: eight long petals and a ring of drops. */
export const jamdaniFlower = (cx: number, cy: number, r: number) =>
  around(`M${cx} ${n(cy - r * 0.16)}C${n(cx - r * 0.24)} ${n(cy - r * 0.42)} ${n(cx - r * 0.13)} ${n(cy - r * 0.62)} ${cx} ${n(cy - r * 0.7)}C${n(cx + r * 0.13)} ${n(cy - r * 0.62)} ${n(cx + r * 0.24)} ${n(cy - r * 0.42)} ${cx} ${n(cy - r * 0.16)}Z`, cx, cy, 8) + around(ellipse(cx, n(cy - r * 0.9), n(r * 0.075)), cx, cy, 8, 22.5) + ellipse(cx, cy, n(r * 0.1));
/** Fir tree, tent and a compass rose, for anything about camping. */
export const fir = (x: number, y: number, h: number) => { const w = h * 0.34; return poly(([[0, -1], [0.62, -0.56], [0.34, -0.56], [0.86, -0.28], [0.5, -0.28], [1, 0], [-1, 0], [-0.5, -0.28], [-0.86, -0.28], [-0.34, -0.56], [-0.62, -0.56]] as Pt[]).map(([a, b]): Pt => [n(x + a * w), n(y + b * h)])); };
export const tent = (x: number, y: number, w: number) => ({ cloth: poly([[x, y], [n(x + w * 0.42), n(y - w * 0.62)], [x + w, y]]), door: poly([[n(x + w * 0.24), y], [n(x + w * 0.42), n(y - w * 0.5)], [n(x + w * 0.52), y]]), poles: line([n(x + w * 0.36), n(y - w * 0.7)], [n(x + w * 0.42), n(y - w * 0.62)], [n(x + w * 0.49), n(y - w * 0.71)]) });
export const compass = (cx: number, cy: number, r: number) => ({ star: around(poly([[cx, n(cy - r)], [n(cx + r * 0.16), n(cy - r * 0.16)], [cx, cy], [n(cx - r * 0.16), n(cy - r * 0.16)]]), cx, cy, 4) + around(poly([[cx, n(cy - r * 0.56)], [n(cx + r * 0.1), n(cy - r * 0.1)], [cx, cy], [n(cx - r * 0.1), n(cy - r * 0.1)]]), cx, cy, 4, 45), ring: ellipse(cx, cy, n(r * 0.72)) + ellipse(cx, cy, n(r * 0.8)) });
