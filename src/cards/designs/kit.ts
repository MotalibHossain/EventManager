import { mapPath, parsePath, polar } from '../path';
import type { BarcodeEl, Bi, El, ImageEl, Line, Paint, PhotoEl, PlanEl, QrEl, RowsEl, ShapeEl, SignEl, TextEl } from '../types';

// Short helpers so a design reads like a list of parts: (id, x, y, width, height, settings), in millimetres.

export const bi = (en: string, bn = en): Bi => ({ en, bn });
type Rest<T extends El> = Omit<T, 'id' | 'type' | 'x' | 'y' | 'w' | 'h'>;

export const box = (id: string, x: number, y: number, w: number, h: number, fill: Paint | undefined, more: Partial<ShapeEl> = {}): ShapeEl => ({ id, type: 'shape', kind: 'rect', x, y, w, h, fill, ...more });
export const disc = (id: string, cx: number, cy: number, r: number, fill: Paint | undefined, more: Partial<ShapeEl> = {}): ShapeEl => ({ id, type: 'shape', kind: 'ellipse', x: cx - r, y: cy - r, w: 2 * r, h: 2 * r, fill, ...more });

/** A shape drawn in card coordinates. Its own box is worked out, so it can be moved and resized like any part. */
export function art(id: string, d: string, more: Partial<ShapeEl>): ShapeEl {
  const p = parsePath(d).flatMap(s => s.p), xs = p.filter((_, i) => !(i % 2)), ys = p.filter((_, i) => i % 2);
  const x = Math.min(...xs), y = Math.min(...ys), w = Math.max(...xs) - x || 0.01, h = Math.max(...ys) - y || 0.01;
  const r = (v: number) => Math.round(v * 100) / 100;
  return { id, type: 'shape', kind: 'path', x: r(x), y: r(y), w: r(w), h: r(h), box: [r(w), r(h)], d: mapPath(d, (a, b) => [a - x, b - y]), ...more };
}

export const text = (id: string, x: number, y: number, w: number, h: number, lines: Line[], more: Partial<Rest<TextEl>> = {}): TextEl => ({ id, type: 'text', x, y, w, h, lines, ...more });
export const t = (en: string, bn: string, size: number, color: string, more: Partial<Line> = {}): Line => ({ text: { en, bn }, size, color, ...more });
/** A line that is only details, so it reads the same way in both languages. */
export const v = (key: string, size: number, color: string, more: Partial<Line> = {}): Line => t(key, key, size, color, more);

export const rows = (id: string, x: number, y: number, w: number, h: number, more: Rest<RowsEl>): RowsEl => ({ id, type: 'rows', x, y, w, h, ...more });
export const photo = (id: string, x: number, y: number, w: number, h: number, more: Rest<PhotoEl>): PhotoEl => ({ id, type: 'photo', x, y, w, h, ...more });
export const logo = (id: string, x: number, y: number, size: number, more: Partial<ImageEl> = {}): ImageEl => ({ id, type: 'image', src: 'logo', x, y, w: size, h: size, fit: 'contain', ...more });
export const qr = (id: string, x: number, y: number, size: number, color: string, more: Partial<QrEl> = {}): QrEl => ({ id, type: 'qr', x, y, w: size, h: size, color, ...more });
/** The ID as bars. People without an ID get their serial number. */
export const bars = (id: string, x: number, y: number, w: number, h: number, color: string, more: Partial<BarcodeEl> = {}): BarcodeEl => ({ id, type: 'barcode', field: 'member_id', x, y, w, h, color, digits: 2.4, ...more });
export const plan = (id: string, x: number, y: number, w: number, h: number, more: Rest<PlanEl>): PlanEl => ({ id, type: 'plan', x, y, w, h, ...more });
export const sign = (id: string, index: number, x: number, y: number, w: number, h: number, color: string, size = 2.1, more: Partial<SignEl> = {}): SignEl => ({ id, type: 'sign', index, x, y, w, h, color, size, ...more });

/** Both signatures side by side in a panel. */
export const signs = (x: number, y: number, w: number, h: number, color: string, size = 2.2) => {
  const each = (w - 6.4) / 2;
  return [sign('sign1', 0, x + 1.6, y + 0.6, each, h - 1.4, color, size), sign('sign2', 1, x + w - 1.6 - each, y + 0.6, each, h - 1.4, color, size)];
};
/** What to do with a lost card, and where it belongs. */
export const lost = (x: number, y: number, w: number, h: number, strong: string, soft = strong, more: Partial<Rest<TextEl>> = {}) =>
  text('found', x, y, w, h, [v('{{found}}', 2.4, strong, { weight: 700, max: 2 }), v('{{address}}', 2.1, soft, { weight: 500, max: 3, gap: 0.25 })], { align: 'center', valign: 'middle', ...more });

/** Lean a group of parts to one side together, as one thing lying askew. */
export const tilt = <T extends El>(els: T[], cx: number, cy: number, deg: number): T[] =>
  els.map(e => { const [mx, my] = [e.x + e.w / 2, e.y + e.h / 2], r = Math.hypot(mx - cx, my - cy), a = (Math.atan2(my - cy, mx - cx) * 180) / Math.PI, [x, y] = polar(cx, cy, r, a + deg); return { ...e, x: x - e.w / 2, y: y - e.h / 2, rotate: (e.rotate ?? 0) + deg }; });
