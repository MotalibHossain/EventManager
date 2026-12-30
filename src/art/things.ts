import { box, curve, dice, disc, fill, flat, move, put, see, shade, soft, stroke } from './draw';
import type { Pic, XY } from './draw';
import { C } from './people';
import parts from './symbol.json';

// What stands on and around the desk of EventManager.

export const TAKA = 'M1.700 50Q-13.200 50 -21.600 43.400Q-30 36.900 -30 23V-21.900H-9.700V22.800Q-9.700 28.600 -6.600 31.200Q-3.600 33.800 1.700 33.800Q5.400 33.800 8 32.500Q10.700 31.300 12.600 29.300Q13.600 28.200 14.300 27Q15 25.700 15.400 24.400Q15.700 23.100 15.700 21.900Q15.700 19.200 14 18Q12.200 16.700 8.100 16.700Q5.900 16.700 3.600 16.900Q1.200 17 -1.200 17.200L0 1.700Q2.700 1.500 5.300 1.400Q7.900 1.300 10.900 1.300Q23.100 1.300 29.300 6Q35.500 10.800 35.500 20.400Q35.500 22.600 35 25.300Q34.500 27.900 33.500 30.700Q32.500 33.400 30.800 36Q26.700 42.500 19.300 46.200Q11.900 50 1.700 50ZM-39.500 -7.800L-40.500 -23.200H40.300L41.400 -7.800ZM-30 -21V-28.300Q-30 -31.100 -31.400 -32.700Q-32.700 -34.300 -35.800 -34.300H-40.300L-41.400 -50H-35.900Q-23.100 -50 -16.400 -44.900Q-9.700 -39.800 -9.700 -28.300V-21Z';
export const taka = (x: number, y: number, h: number, color = C.ocean): Pic => put([fill(color, TAKA)], { x, y, s: h / 100 });

/** The desk of the brand with its microphone, in a box of 200 by 200. */
export const desk = (letters = C.ocean): Pic => [fill(C.aqua, parts.top, parts.desk), move('em', [fill(letters, parts.letters)])];
/** The figure of the brand with its microphone, without the desk. */
export const figure = (): Pic => [fill(C.ocean, parts.head, parts.body), ...mic()];
export const mic = (): Pic => [fill(C.aqua, parts.mic)];

/** Marigolds on a string between points, sagging in between. */
export function garland(from: XY, to: XY, sag: number, r = 7, seed = 3): Pic {
  const roll = dice(seed), long = Math.hypot(to[0] - from[0], to[1] - from[1]) + sag * 1.300, count = Math.max(4, Math.round(long / (r * 1.550))), deep: string[] = [], bright: string[] = [], eye: string[] = [];
  for (let i = 0; i <= count; i++) { const t = i / count, x = from[0] + (to[0] - from[0]) * t, y = from[1] + (to[1] - from[1]) * t + sag * 4 * t * (1 - t), q = r * (0.920 + roll() * 0.200); (i % 2 ? deep : bright).push(flower(x, y, q)); eye.push(disc(x + (roll() - 0.500) * 2, y + (roll() - 0.500) * 2, q * 0.340)); }
  return [fill(C.orange, ...deep), fill(C.gold, ...bright), see(0.380, fill('#c9571b', ...eye))];
}
/** A flower with a wavy edge. */
export function flower(x: number, y: number, r: number, petals = 7) {
  const p: XY[] = []; for (let i = 0; i < petals * 2; i++) { const a = (i / (petals * 2)) * Math.PI * 2, q = i % 2 ? r * 0.840 : r * 1.080; p.push([x + Math.cos(a) * q, y + Math.sin(a) * q]); }
  return soft(p, 1.100);
}
/** Mango leaves on a string, as over every festive door. */
export function leaves(from: XY, to: XY, sag: number, size = 26, step = 20): Pic {
  const count = Math.round(Math.hypot(to[0] - from[0], to[1] - from[1]) / step), a: string[] = [], b: string[] = [], p = (t: number): XY => [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t + sag * 4 * t * (1 - t)];
  for (let i = 0; i < count; i++) { const [x, y] = p((i + 0.500) / count); (i % 2 ? a : b).push(`M${x} ${y}C${x - size * 0.320} ${y + size * 0.300} ${x - size * 0.260} ${y + size * 0.720} ${x} ${y + size}C${x + size * 0.260} ${y + size * 0.720} ${x + size * 0.320} ${y + size * 0.300} ${x} ${y}Z`); }
  return [stroke('#7c4a22', 1.600, curve(Array.from({ length: 13 }, (_, i) => p(i / 12)))), fill('#2f8a5f', ...a), fill('#49a877', ...b)];
}
/** A pot with flowers. */
export const pot = (x: number, y: number, s = 1): Pic => put([
  ...[[-16, -46, -14], [-7, -58, -5], [4, -62, 4], [13, -52, 10], [20, -40, 16]].map(([a, b, c]) => stroke('#2f8a5f', 2.600, `M${c * 0.300} -20Q${c} -34 ${a} ${b}`)),
  fill('#49a877', 'M-4 -22C-22 -26-26 -40-24 -46C-12 -44-4 -36-4 -22z', 'M4 -22C20 -24 28 -32 28 -42C14 -42 4 -34 4 -22z'),
  fill(C.gold, flower(-16, -48, 9), flower(4, -64, 10), flower(21, -42, 8)), fill(C.orange, flower(-7, -60, 8), flower(14, -53, 9)), see(0.400, fill('#c9571b', disc(-16, -48, 3), disc(4, -64, 3.300), disc(21, -42, 2.700), disc(-7, -60, 2.700), disc(14, -53, 3))),
  fill(C.ocean, 'M-17 -24h34l-5 22c-.500 2-2 3-4 3h-16c-2 0-3.500-1-4-3z'), fill(C.sky, box(-19, -27, 38, 7, 2)),
], { x, y, s });

/** A sheet of the calendar with one day ringed. */
export function calendar(w = 120, h = 116, ring = 14): Pic {
  const out: Pic = [fill('#c2d7e4', box(3, 5, w, h, 9)), fill(C.white, box(0, 0, w, h, 9)), fill(C.ocean, `M9 0H${w - 9}C${w - 4} 0 ${w} 4 ${w} 9V27H0V9C0 4 4 0 9 0Z`), fill(C.aqua, box(w / 2 - 26, 10, 52, 7, 3.500)), fill('#9fb7c8', box(24, -7, 6, 16, 3), box(w - 30, -7, 6, 16, 3))], cols = 6, gx = (w - 20) / cols, gy = (h - 40) / 4, cells: string[] = [];
  for (let i = 0; i < 24; i++) { const x = 10 + (i % cols) * gx + gx / 2, y = 34 + Math.floor(i / cols) * gy + gy / 2; if (i < 2 || i > 21) continue; if (i === ring) out.push(move('d-day', [fill(C.gold, disc(x, y, 8.500)), stroke(C.orange, 2.400, disc(x, y, 11.500)), stroke(C.white, 2.600, `M${x - 3.600} ${y + 0.300}l2.800 2.800 5-5.600`)], [x, y])); else cells.push(box(x - 4.500, y - 3.500, 9, 7, 2)); }
  return [...out, fill('#c9deea', ...cells)];
}
/** A laptop from behind, open towards the person at the desk. */
export const laptop = (w = 118): Pic => { const h = w * 0.640; return [fill(C.night, box(-w / 2, -h, w, h, 8)), fill('#123f70', box(-w / 2 + 3, -h + 3, w - 6, h - 6, 6)), fill(C.white, disc(0, -h * 0.520, w * 0.120)), ...put([fill(C.ocean, parts.head, parts.body), fill(C.aqua, parts.top, parts.desk)], { x: -w * 0.080, y: -h * 0.520 - w * 0.085, s: w * 0.00080 }), fill('#9fb7c8', box(-w / 2 - 10, -4, w + 20, 6, 3))]; };
/** A letter: closed with a seal, or as a paper that says what is on. */
export const letter = (w = 64, seal = C.aqua): Pic => { const h = w * 0.680; return [fill(C.white, box(-w / 2, -h / 2, w, h, 4)), fill('#d9e8f1', `M${-w / 2 + 1} ${h / 2 - 2}L0 ${-h * 0.020}L${w / 2 - 1} ${h / 2 - 2}C${w / 2 - 2} ${h / 2} ${w / 2 - 3} ${h / 2} ${w / 2 - 4} ${h / 2}H${-w / 2 + 4}C${-w / 2 + 3} ${h / 2} ${-w / 2 + 2} ${h / 2} ${-w / 2 + 1} ${h / 2 - 2}Z`), fill('#eaf3f8', `M${-w / 2 + 2} ${-h / 2 + 1}H${w / 2 - 2}L4 ${h * 0.140}Q0 ${h * 0.220} -4 ${h * 0.140}Z`), stroke('#b9d0de', 1.400, `M${-w / 2 + 2} ${-h / 2 + 2}L-4 ${h * 0.140}Q0 ${h * 0.220} 4 ${h * 0.140}L${w / 2 - 2} ${-h / 2 + 2}`), fill(seal, disc(0, h * 0.130, w * 0.090))]; };
export const plane = (s = 1, color = C.white): Pic => put([fill(color, flat([-34, 6], [40, -20], [8, 22], [-4, 10])), fill(shade(color, -0.140), flat([40, -20], [-4, 10], [-6, 28])), fill(shade(color, -0.060), flat([40, -20], [-34, 6], [-14, 9]))], { s });
/** A round clock on a wall. */
export const clock = (r = 34, hour = 10, minute = 10): Pic => { const p = (deg: number, l: number): XY => [Math.sin((deg * Math.PI) / 180) * l, -Math.cos((deg * Math.PI) / 180) * l], [hx, hy] = p((hour % 12) * 30 + minute / 2, r * 0.480), [mx, my] = p(minute * 6, r * 0.700); return [fill(C.ocean, disc(0, 0, r)), fill(C.white, disc(0, 0, r * 0.840)), stroke('#a8c1d1', 2.400, ...Array.from({ length: 12 }, (_, i) => { const a = p(i * 30, r * 0.740), b = p(i * 30, r * (i % 3 ? 0.680 : 0.600)); return `M${a[0]} ${a[1]}L${b[0]} ${b[1]}`; })), stroke(C.ocean, 4, `M0 0L${hx} ${hy}`), move('d-hand', [stroke(C.aqua, 3.400, `M0 0L${mx} ${my}`)], [0, 0]), fill(C.ocean, disc(0, 0, 3.600))]; };
/** A board on a stand with the programme of the day. */
export function board(w = 116, h = 132, now = 2): Pic {
  const out: Pic = [stroke('#9a6a3f', 6, `M${w * 0.200} ${h - 4}L${w * 0.060} ${h + 60}`, `M${w * 0.800} ${h - 4}L${w * 0.940} ${h + 60}`), fill('#b88452', box(-5, -5, w + 10, h + 10, 6)), fill(C.white, box(0, 0, w, h, 3)), fill(C.ocean, box(12, 12, w * 0.500, 8, 4))];
  for (let i = 0; i < 5; i++) { const y = 33 + i * 19; if (i === now) out.push(fill(C.aqua, box(6, y - 7, w - 12, 18, 5))); out.push(fill(i === now ? C.ocean : C.sky, box(13, y, 18, 5, 2.500)), fill(i === now ? C.ocean : '#c2d7e4', box(40, y, [54, 40, 58, 46, 34][i], 5, 2.500))); }
  return out;
}
/** A pile of coins, a note, a slip from the till. */
export const coins = (x: number, y: number, n = 4, r = 15): Pic => Array.from({ length: n }, (_, i) => { const cx = x + (i % 2 ? 1.500 : -1), cy = y - i * 6.400; return [fill('#cf7a22', `M${cx - r} ${cy - 5}V${cy}C${cx - r} ${cy + 5} ${cx + r} ${cy + 5} ${cx + r} ${cy}V${cy - 5}Z`), fill(C.gold, disc(cx, cy - 5, r, r * 0.360)), stroke('#e59a2b', 1.300, disc(cx, cy - 5, r * 0.680, r * 0.220))]; }).flat();
export const note = (w = 74, color = '#49a877'): Pic => { const h = w * 0.480; return [fill(color, box(-w / 2, -h / 2, w, h, 4)), stroke(shade(color, 0.450), 1.600, box(-w / 2 + 4, -h / 2 + 4, w - 8, h - 8, 2)), fill(shade(color, 0.550), disc(0, 0, h * 0.310)), ...taka(0, 0, h * 0.380, shade(color, -0.320))]; };
export const slip = (w = 56, rows = 6): Pic => { const h = 30 + rows * 11; let edge = `M0 0H${w}V${h}`; for (let i = 0; i < 7; i++) edge += `L${w - (w / 7) * (i + 0.500)} ${h - 5}L${w - (w / 7) * (i + 1)} ${h}`; return [fill(C.white, `${edge}Z`), fill(C.ocean, box(8, 9, w * 0.420, 5, 2.500)), ...Array.from({ length: rows }, (_, i) => [fill('#c2d7e4', box(8, 22 + i * 10, [22, 17, 24, 15, 20, 18][i % 6], 4, 2)), fill(i === rows - 1 ? C.aqua : C.sky, box(w - 20, 22 + i * 10, 12, 4, 2))]).flat()]; };
/** A printer; the sheet that comes out is a piece of its own, so it can move. */
export const printer = (w = 128): { behind: Pic; before: Pic } => ({ behind: [fill('#d9e8f1', flat([-w * 0.300, -w * 0.420], [-w * 0.240, -w * 0.720], [w * 0.240, -w * 0.720], [w * 0.300, -w * 0.420])), fill(C.sky, box(-w * 0.440, -w * 0.500, w * 0.880, w * 0.180, 8))], before: [fill(C.night, box(-w / 2, -w * 0.420, w, w * 0.420, 10)), fill('#123f70', box(-w / 2, -w * 0.420, w, w * 0.170, 10)), fill(C.aqua, disc(w * 0.380, -w * 0.330, 4)), fill(C.gold, disc(w * 0.290, -w * 0.330, 4)), fill('#04203f', box(-w * 0.360, -w * 0.210, w * 0.720, w * 0.070, 4))] });
export const eventCard = (w = 44, face: Pic = []): Pic => { const h = w * 1.590; return [fill(C.white, box(-w / 2, 0, w, h, w * 0.080)), fill(C.ocean, `M${-w / 2} ${w * 0.080}C${-w / 2} ${w * 0.030} ${-w * 0.470} 0 ${-w * 0.420} 0H${w * 0.420}C${w * 0.470} 0 ${w / 2} ${w * 0.030} ${w / 2} ${w * 0.080}V${h * 0.360}H${-w / 2}Z`), fill('#ffffff', box(-w * 0.110, w * 0.060, w * 0.220, w * 0.050, w * 0.025)), fill(C.aqua, disc(0, h * 0.380, w * 0.260)), fill('#d6ecf3', disc(0, h * 0.380, w * 0.220)), ...face, fill('#c2d7e4', box(-w * 0.300, h * 0.660, w * 0.600, w * 0.080, w * 0.040)), fill(C.aqua, box(-w * 0.200, h * 0.770, w * 0.400, w * 0.110, w * 0.055))]; };
export const phone = (w = 40, tick = true): Pic => { const h = w * 1.950; return [fill(C.night, box(-w / 2, -h / 2, w, h, w * 0.160)), fill(C.white, box(-w * 0.430, -h * 0.450, w * 0.860, h * 0.900, w * 0.090)), ...(tick ? [move('d-ok', [fill(C.aqua, disc(0, -h * 0.080, w * 0.260)), stroke(C.white, w * 0.075, `M${-w * 0.110} ${-h * 0.075}l${w * 0.080} ${w * 0.080} ${w * 0.150}-${w * 0.170}`)], [0, -h * 0.080]), fill('#c2d7e4', box(-w * 0.260, h * 0.140, w * 0.520, w * 0.070, w * 0.035), box(-w * 0.180, h * 0.220, w * 0.360, w * 0.070, w * 0.035))] : [])]; };
/** A list with faces and ticks: who is coming. */
export function roll(w = 112, rows = 4, faces: string[] = ['#e3b08a', '#9c6242', '#d0956b', '#b97c55']): Pic {
  const h = 24 + rows * 25, out: Pic = [fill('#c2d7e4', box(3, 4, w, h, 8)), fill(C.white, box(0, 0, w, h, 8)), fill(C.ocean, box(12, 10, 40, 6, 3))];
  for (let i = 0; i < rows; i++) { const y = 36 + i * 24; out.push(fill(faces[i % faces.length], disc(20, y, 8)), fill(C.ocean, `M${12} ${y + 8}c0-7 16-7 16 0z`), fill('#c2d7e4', box(35, y - 6, [38, 30, 42, 34][i % 4], 5, 2.500), box(35, y + 2, [24, 28, 20, 26][i % 4], 4, 2)), move('d-tick', [fill(i === 2 ? C.gold : C.aqua, disc(w - 16, y, 7)), i === 2 ? stroke(C.white, 2.400, `M${w - 16} ${y - 3}v3.500`, `M${w - 16} ${y + 3.200}v.1`) : stroke(C.white, 2.400, `M${w - 19} ${y}l2.300 2.300 4-4.600`)], [w - 16, y], i)); }
  return out;
}
/** A loudspeaker on its stand. */
export const speaker = (h = 200): Pic => [stroke(C.night, 6, `M0 ${-h * 0.500}V0`, 'M-22 0L0 -26L22 0'), fill(C.night, box(-24, -h, 48, h * 0.560, 6)), fill('#123f70', disc(0, -h * 0.830, 11), disc(0, -h * 0.610, 18)), fill(C.aqua, disc(0, -h * 0.610, 6), disc(0, -h * 0.830, 4))];
