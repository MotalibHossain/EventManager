// Small path toolkit. Paths use absolute M L C Q Z only, so every writer (screen, picture, PDF) can draw them.

const n = (v: number) => String(Math.round(v * 1000) / 1000);
const K = 0.5522847498;

export type Pt = [number, number];
export type Seg = { c: 'M' | 'L' | 'C' | 'Q' | 'Z'; p: number[] };

export function parsePath(d: string): Seg[] {
  const out: Seg[] = [];
  for (const [, c, nums] of d.matchAll(/([MLCQZ])([^MLCQZ]*)/g)) {
    const p = (nums.match(/-?\d*\.?\d+(?:e-?\d+)?/g) ?? []).map(Number);
    const step = { M: 2, L: 2, C: 6, Q: 4, Z: 0 }[c as Seg['c']];
    if (!step) out.push({ c: 'Z', p: [] });
    // Extra pairs after M are lines, as in SVG.
    else for (let i = 0; i < p.length; i += step) out.push({ c: c === 'M' && i ? 'L' : (c as Seg['c']), p: p.slice(i, i + step) });
  }
  return out;
}

export function mapPath(d: string, f: (x: number, y: number) => Pt) {
  return parsePath(d)
    .map(({ c, p }) => {
      const q: string[] = [];
      for (let i = 0; i < p.length; i += 2) q.push(...f(p[i], p[i + 1]).map(n));
      return c + q.join(' ');
    })
    .join('');
}

export const rect = (x: number, y: number, w: number, h: number, r = 0) => {
  r = Math.min(r, w / 2, h / 2);
  if (r <= 0) return `M${n(x)} ${n(y)}L${n(x + w)} ${n(y)}L${n(x + w)} ${n(y + h)}L${n(x)} ${n(y + h)}Z`;
  const k = r * (1 - K), R = x + w, B = y + h;
  return `M${n(x + r)} ${n(y)}L${n(R - r)} ${n(y)}C${n(R - k)} ${n(y)} ${n(R)} ${n(y + k)} ${n(R)} ${n(y + r)}L${n(R)} ${n(B - r)}C${n(R)} ${n(B - k)} ${n(R - k)} ${n(B)} ${n(R - r)} ${n(B)}L${n(x + r)} ${n(B)}C${n(x + k)} ${n(B)} ${n(x)} ${n(B - k)} ${n(x)} ${n(B - r)}L${n(x)} ${n(y + r)}C${n(x)} ${n(y + k)} ${n(x + k)} ${n(y)} ${n(x + r)} ${n(y)}Z`;
};

export const ellipse = (cx: number, cy: number, rx: number, ry = rx) =>
  `M${n(cx + rx)} ${n(cy)}C${n(cx + rx)} ${n(cy + ry * K)} ${n(cx + rx * K)} ${n(cy + ry)} ${n(cx)} ${n(cy + ry)}C${n(cx - rx * K)} ${n(cy + ry)} ${n(cx - rx)} ${n(cy + ry * K)} ${n(cx - rx)} ${n(cy)}C${n(cx - rx)} ${n(cy - ry * K)} ${n(cx - rx * K)} ${n(cy - ry)} ${n(cx)} ${n(cy - ry)}C${n(cx + rx * K)} ${n(cy - ry)} ${n(cx + rx)} ${n(cy - ry * K)} ${n(cx + rx)} ${n(cy)}Z`;

/** Circle arc as curves, angles in degrees clockwise from 3 o'clock. Returns only the C parts. */
export function arcCurves(cx: number, cy: number, r: number, from: number, to: number) {
  const steps = Math.max(1, Math.ceil(Math.abs(to - from) / 45));
  const a = ((to - from) / steps) * (Math.PI / 180);
  const k = (4 / 3) * Math.tan(a / 4) * r;
  let t = (from * Math.PI) / 180, out = '';
  for (let i = 0; i < steps; i++, t += a) {
    const [c0, s0, c1, s1] = [Math.cos(t), Math.sin(t), Math.cos(t + a), Math.sin(t + a)];
    out += `C${n(cx + r * c0 - k * s0)} ${n(cy + r * s0 + k * c0)} ${n(cx + r * c1 + k * s1)} ${n(cy + r * s1 - k * c1)} ${n(cx + r * c1)} ${n(cy + r * s1)}`;
  }
  return out;
}

export const polar = (cx: number, cy: number, r: number, deg: number): Pt => [cx + r * Math.cos((deg * Math.PI) / 180), cy + r * Math.sin((deg * Math.PI) / 180)];
const at = ([x, y]: Pt) => `${n(x)} ${n(y)}`;

/** Ring segment between two radii. */
export const ring = (cx: number, cy: number, inner: number, outer: number, from: number, to: number) =>
  `M${at(polar(cx, cy, outer, from))}${arcCurves(cx, cy, outer, from, to)}L${at(polar(cx, cy, inner, to))}${arcCurves(cx, cy, inner, to, from)}Z`;

/** Moon shape: thick in the middle, pointed at both ends. A thick, short one becomes a leaf. */
export function crescent(cx: number, cy: number, r: number, from: number, to: number, thick: number) {
  const mid = (from + to) / 2, half = ((to - from) / 2) * (Math.PI / 180);
  // The inner edge runs through both ends and through a point `thick` inside the middle of the arc.
  const chord = r * Math.sin(half), sag = r - r * Math.cos(half) - thick, bulge = Math.max(Math.abs(sag), 0.001);
  const r2 = (chord * chord + bulge * bulge) / (2 * bulge), h2 = (Math.atan2(chord, r2 - bulge) * 180) / Math.PI;
  const outer = `M${at(polar(cx, cy, r, from))}${arcCurves(cx, cy, r, from, to)}`;
  const [x2, y2] = polar(cx, cy, r - thick + (sag > 0 ? -r2 : r2), mid);
  return outer + (sag > 0 ? arcCurves(x2, y2, r2, mid + h2, mid - h2) : arcCurves(x2, y2, r2, mid + 180 - h2, mid + 180 + h2)) + 'Z';
}

/** Closed shape through straight points. */
export const poly = (pts: Pt[]) => 'M' + pts.map(at).join('L') + 'Z';
export const line = (...pts: Pt[]) => 'M' + pts.map(at).join('L');

/** Turn a path around a point. */
export function turn(d: string, cx: number, cy: number, deg: number, dx = 0, dy = 0, scale = 1) {
  const c = Math.cos((deg * Math.PI) / 180) * scale, s = Math.sin((deg * Math.PI) / 180) * scale;
  return mapPath(d, (x, y) => [cx + (x - cx) * c - (y - cy) * s + dx, cy + (x - cx) * s + (y - cy) * c + dy]);
}

/** Repeat a path around a centre. */
export const around = (d: string, cx: number, cy: number, times: number, start = 0) =>
  Array.from({ length: times }, (_, i) => turn(d, cx, cy, start + (360 / times) * i)).join('');

/** Gear outline: a ring with round bites taken out of its rim. */
export function gear(cx: number, cy: number, r: number, teeth: number, bite: number, start = 0) {
  const step = 360 / teeth, half = (2 * Math.asin(bite / (2 * r)) * 180) / Math.PI;
  let d = '';
  for (let i = 0; i < teeth; i++) {
    const mid = start + i * step, from = mid + half, to = mid + step - half;
    const c = polar(cx, cy, r, mid), a = polar(cx, cy, r, mid - half), b = polar(cx, cy, r, from);
    const ang = (p: Pt) => (Math.atan2(p[1] - c[1], p[0] - c[0]) * 180) / Math.PI;
    const s = ang(a);
    let e = ang(b);
    while (e > s) e -= 360;
    d += (i ? 'L' : 'M') + at(a) + arcCurves(c[0], c[1], bite, s, e) + arcCurves(cx, cy, r, from, to);
  }
  return d + 'Z';
}

/** Smooth curve through points, for hills and waves. Returns the curve only, without M or Z. */
export function smooth(pts: Pt[], tension = 1 / 6) {
  let d = '';
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] ?? p2;
    d += `C${at([p1[0] + (p2[0] - p0[0]) * tension, p1[1] + (p2[1] - p0[1]) * tension])} ${at([p2[0] - (p3[0] - p1[0]) * tension, p2[1] - (p3[1] - p1[1]) * tension])} ${at(p2)}`;
  }
  return d;
}

/** Area under (or over) a smooth line, closed along `base`. */
export const hill = (pts: Pt[], base: number) => `M${at(pts[0])}${smooth(pts)}L${at([pts.at(-1)![0], base])}L${at([pts[0][0], base])}Z`;

/** Smooth closed shape through points. */
export function loop(pts: Pt[], tension = 1 / 6) {
  const n = pts.length, p = (i: number) => pts[(i + n) % n];
  let d = `M${at(p(0))}`;
  for (let i = 0; i < n; i++) {
    const [a, b, c, e] = [p(i - 1), p(i), p(i + 1), p(i + 2)];
    d += `C${at([b[0] + (c[0] - a[0]) * tension, b[1] + (c[1] - a[1]) * tension])} ${at([c[0] - (e[0] - b[0]) * tension, c[1] - (e[1] - b[1]) * tension])} ${at(c)}`;
  }
  return d + 'Z';
}

/** Star, or with many points a sunburst. */
export const star = (cx: number, cy: number, outer: number, inner: number, points: number, start = -90) =>
  poly(Array.from({ length: points * 2 }, (_, i) => polar(cx, cy, i % 2 ? inner : outer, start + (180 / points) * i)));

/** Machine gear with straight teeth. */
export function cog(cx: number, cy: number, r: number, teeth: number, depth: number, start = 0) {
  const step = 360 / teeth;
  return poly(Array.from({ length: teeth }, (_, i) => { const a = start + i * step; return [polar(cx, cy, r - depth, a - step * 0.34), polar(cx, cy, r, a - step * 0.19), polar(cx, cy, r, a + step * 0.19), polar(cx, cy, r - depth, a + step * 0.34)]; }).flat());
}

/** The same "random" numbers every time, so a pattern never changes between the screen and the printer. */
export function dice(seed: number) {
  return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
}
