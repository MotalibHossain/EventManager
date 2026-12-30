import { arcCurves, ellipse, mapPath } from '../cards/path';

// The pencil for the pictures of the website: shapes, limbs and soft outlines as plain paths.
// Every picture is a list of flat pieces, so the first page, the login, the app and the programme pictures can all draw it.

export type XY = [number, number];
/** One flat shape: its path, the colour inside (`f`) or of the line (`s`, `w` wide) and how much of it shows (`o`). */
export type Piece = { d: string; f?: string; s?: string; w?: number; o?: number };
/** Pieces that move together: `c` is the name for the movement and `at` the point they turn around. */
export type Group = { g: Pic; c: string; at?: XY; n?: number };
export type Pic = (Piece | Group)[];

const n = (v: number) => Math.round(v * 100) / 100;

/** Any path in the short way of writing, turned into M L C Q Z with absolute numbers. */
export function abs(d: string): string {
  let out = '', x = 0, y = 0, sx = 0, sy = 0, cx = 0, cy = 0, prev = '';
  // A number as small as 5.8e-16 is nothing.
  for (const [, c, rest] of d.replace(/-?\d*\.?\d+e-\d+/g, '0').matchAll(/([a-zA-Z])([^a-zA-Z]*)/g)) {
    const p = (rest.match(/-?\d*\.?\d+/g) ?? []).map(Number), k = c.toLowerCase(), rel = c === k, size = { m: 2, l: 2, h: 1, v: 1, c: 6, s: 4, q: 4, z: 0 }[k]!;
    if (!size) { out += 'Z'; x = sx; y = sy; continue; }
    for (let i = 0; i < p.length; i += size) {
      const q = p.slice(i, i + size), a = (j: number) => q[j] + (rel ? (j % 2 ? y : x) : 0);
      if (k === 'h') { x = q[0] + (rel ? x : 0); out += `L${n(x)} ${n(y)}`; } else if (k === 'v') { y = q[0] + (rel ? y : 0); out += `L${n(x)} ${n(y)}`; } else {
        const v = q.map((_, j) => a(j));
        if (k === 'm' || k === 'l') { out += `${k === 'm' && !i ? 'M' : 'L'}${n(v[0])} ${n(v[1])}`; if (k === 'm' && !i) { sx = v[0]; sy = v[1]; } } else if (k === 'c') { out += `C${v.map(n).join(' ')}`; cx = v[2]; cy = v[3]; } else if (k === 's') { const last = /[cs]/i.test(prev) ? [2 * x - cx, 2 * y - cy] : [x, y]; out += `C${[...last, ...v].map(n).join(' ')}`; cx = v[0]; cy = v[1]; } else out += `Q${v.map(n).join(' ')}`;
        x = v.at(-2)!; y = v.at(-1)!;
      }
      prev = k;
    }
  }
  return out;
}

/** Move, size, turn or mirror a picture. The numbers themselves change, so nothing depends on where it is drawn. */
export type Place = { x?: number; y?: number; s?: number; turn?: number; flip?: boolean };
export function put(pic: Pic, { x = 0, y = 0, s = 1, turn = 0, flip }: Place): Pic {
  const c = Math.cos((turn * Math.PI) / 180) * s, q = Math.sin((turn * Math.PI) / 180) * s, m = flip ? -1 : 1;
  const f = (a: number, b: number): XY => [n(a * m * c - b * q + x), n(a * m * q + b * c + y)];
  return pic.map(p => ('g' in p ? { ...p, g: put(p.g, { x, y, s, turn, flip }), at: p.at && f(...p.at) } : { ...p, d: mapPath(p.d, f), ...(p.w ? { w: n(p.w * s) } : {}) }));
}
export const fill = (f: string, ...d: string[]): Piece => ({ d: d.map(abs).join(''), f });
export const stroke = (s: string, w: number, ...d: string[]): Piece => ({ d: d.map(abs).join(''), s, w });
export const see = (o: number, p: Piece): Piece => ({ ...p, o });
export const move = (c: string, g: Pic, at?: XY, no?: number): Group => ({ g, c, at, n: no });

export const disc = (x: number, y: number, r: number, ry = r) => ellipse(x, y, r, ry);
/** A bone: round at both ends, and thinner towards one of them. Two of them share their joint and make a limb. */
export function bone([ax, ay]: XY, [bx, by]: XY, ra: number, rb = ra) {
  const d = Math.hypot(bx - ax, by - ay);
  if (d <= Math.abs(ra - rb)) return ra > rb ? disc(ax, ay, ra) : disc(bx, by, rb);
  const t = (Math.atan2(by - ay, bx - ax) * 180) / Math.PI, k = (Math.acos((ra - rb) / d) * 180) / Math.PI, on = (x: number, y: number, r: number, a: number) => `${n(x + r * Math.cos((a * Math.PI) / 180))} ${n(y + r * Math.sin((a * Math.PI) / 180))}`;
  return `M${on(ax, ay, ra, t + k)}${arcCurves(ax, ay, ra, t + k, t + 360 - k)}L${on(bx, by, rb, t - k)}${arcCurves(bx, by, rb, t - k, t + k)}Z`;
}
/** A soft closed outline through points. `k` says how round it runs. */
export function soft(p: XY[], k = 1) {
  const l = p.length, at = (i: number) => p[(i + l) % l]; let d = `M${n(p[0][0])} ${n(p[0][1])}`;
  for (let i = 0; i < l; i++) { const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)], t = k / 6; d += `C${n(b[0] + (c[0] - a[0]) * t)} ${n(b[1] + (c[1] - a[1]) * t)} ${n(c[0] - (e[0] - b[0]) * t)} ${n(c[1] - (e[1] - b[1]) * t)} ${n(c[0])} ${n(c[1])}`; }
  return d + 'Z';
}
/** The same for an open line. */
export function curve(p: XY[], k = 1) {
  const at = (i: number) => p[Math.max(0, Math.min(p.length - 1, i))]; let d = `M${n(p[0][0])} ${n(p[0][1])}`;
  for (let i = 0; i < p.length - 1; i++) { const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)], t = k / 6; d += `C${n(b[0] + (c[0] - a[0]) * t)} ${n(b[1] + (c[1] - a[1]) * t)} ${n(c[0] - (e[0] - b[0]) * t)} ${n(c[1] - (e[1] - b[1]) * t)} ${n(c[0])} ${n(c[1])}`; }
  return d;
}
export const flat = (...p: XY[]) => `M${p.map(q => `${n(q[0])} ${n(q[1])}`).join('L')}Z`;
export function box(x: number, y: number, w: number, h: number, r = 0) {
  r = Math.min(r, w / 2, h / 2);
  if (!r) return flat([x, y], [x + w, y], [x + w, y + h], [x, y + h]);
  const k = r * 0.448;
  return `M${n(x + r)} ${n(y)}L${n(x + w - r)} ${n(y)}C${n(x + w - k)} ${n(y)} ${n(x + w)} ${n(y + k)} ${n(x + w)} ${n(y + r)}L${n(x + w)} ${n(y + h - r)}C${n(x + w)} ${n(y + h - k)} ${n(x + w - k)} ${n(y + h)} ${n(x + w - r)} ${n(y + h)}L${n(x + r)} ${n(y + h)}C${n(x + k)} ${n(y + h)} ${n(x)} ${n(y + h - k)} ${n(x)} ${n(y + h - r)}L${n(x)} ${n(y + r)}C${n(x)} ${n(y + k)} ${n(x + k)} ${n(y)} ${n(x + r)} ${n(y)}Z`;
}
/** Many shapes of one colour as a single path. All of them run the same way round, or one would cut a hole into the other. */
export function union(...ds: string[]) {
  const size = { M: 2, L: 2, C: 6, Q: 4 } as Record<string, number>;
  return ds.flatMap(d => d.split(/(?=M)/)).filter(Boolean).map(part => {
    const steps: number[][] = [], start: XY = [0, 0];
    for (const [, c, rest] of part.matchAll(/([MLCQ])([^MLCQZ]*)/g)) { const v = (rest.match(/-?\d*\.?\d+(?:e-?\d+)?/g) ?? []).map(Number); if (c === 'M') { start[0] = v[0]; start[1] = v[1]; } else for (let i = 0; i < v.length; i += size[c]) steps.push(v.slice(i, i + size[c])); }
    const points: XY[] = [start, ...steps.flatMap(v => Array.from({ length: v.length / 2 }, (_, i): XY => [v[i * 2], v[i * 2 + 1]]))];
    const area = points.reduce((sum, [x, y], i) => { const [a, b] = points[(i + 1) % points.length]; return sum + x * b - a * y; }, 0);
    if (area >= 0) return part;
    const ends: XY[] = [start, ...steps.map((v): XY => [v.at(-2)!, v.at(-1)!])]; let back = `M${ends.at(-1)!.join(' ')}`;
    for (let i = steps.length - 1; i >= 0; i--) { const v = steps[i], to = ends[i]; back += v.length === 6 ? `C${v[2]} ${v[3]} ${v[0]} ${v[1]} ${to[0]} ${to[1]}` : v.length === 4 ? `Q${v[0]} ${v[1]} ${to[0]} ${to[1]}` : `L${to[0]} ${to[1]}`; }
    return back + 'Z';
  }).join('');
}
/** The pieces of a picture without its groups. */
export const pieces = (pic: Pic): Piece[] => pic.flatMap(p => ('g' in p ? pieces(p.g) : [p]));
/** A colour made darker (below 0) or lighter (above 0). */
export function shade(hex: string, by: number) {
  const v = parseInt(hex.slice(1), 16), to = by < 0 ? 0 : 255, k = Math.abs(by);
  return '#' + [16, 8, 0].map(s => Math.round(((v >> s) & 255) * (1 - k) + to * k).toString(16).padStart(2, '0')).join('');
}
/** Numbers that look random and are always the same. */
export const dice = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

/** Numbers with one decimal are fine enough on a screen, and a third shorter. */
const short = (d: string) => d.replace(/-?\d+\.\d+/g, v => String(Math.round(+v * 10) / 10)).replace(/ -/g, '-');
/** The picture as text, for the first page and for files. */
export function markup(pic: Pic): string {
  return pic.map(p => {
    if ('g' in p) return `<g class="${p.c}"${p.at || p.n !== undefined ? ` style="${[p.at && `transform-origin:${Math.round(p.at[0])}px ${Math.round(p.at[1])}px`, p.n !== undefined && `--n:${p.n}`].filter(Boolean).join(';')}"` : ''}>${markup(p.g)}</g>`;
    return `<path d="${short(p.d)}"${p.f ? ` fill="${p.f}"` : ' fill="none"'}${p.s ? ` stroke="${p.s}" stroke-width="${p.w}" stroke-linecap="round" stroke-linejoin="round"` : ''}${p.o !== undefined ? ` opacity="${p.o}"` : ''}/>`;
  }).join('');
}
