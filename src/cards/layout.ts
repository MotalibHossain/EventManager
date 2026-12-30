import qrcode from 'qrcode-generator';
import { canvasFont, FONTS, weightOf } from './fonts';
import { inkOn, rgb } from '@/lib/ink';
import { ellipse, line, mapPath, rect } from './path';
import { barWidths } from './barcode';
import type { Bi, CardData, Design, El, FontId, Gradient, Layer, Line, Op, Paint, Patches, PlanEl, PlanRow, RowsEl, Side } from './types';

const BANGLA = /[\u0980-\u09ff]/;

// ---- Measuring text ----

let ctx: CanvasRenderingContext2D | null = null;
const widths = new Map<string, number>();
type Face = { font: FontId; weight: number; width: number };

/** Width of a text at size 1. */
export function measure(s: string, f: Face, track = 0) {
  const font = canvasFont(f.font, f.weight, f.width, 100);
  const key = font + s;
  let w = widths.get(key);
  if (w === undefined) {
    ctx ??= document.createElement('canvas').getContext('2d')!;
    ctx.font = font;
    w = ctx.measureText(s).width / 100;
    if (widths.size > 20000) widths.clear();
    widths.set(key, w);
  }
  return w + track * s.length;
}

// Bangla has signs above and below the letters, so its rows need more air than English at the same setting.
const leadingOf = (s: string, l: Pick<Line, 'leading'>) => (BANGLA.test(s) ? Math.max(1.24, (l.leading ?? 1.16) * 1.15) : (l.leading ?? 1.16));

function wrap(s: string, f: Face, track: number, room: number) {
  const out: string[] = [];
  for (const part of s.split('\n')) {
    let row = '';
    // Only plain spaces break a row; a no-break space keeps "8 January" together.
    for (const word of part.split(/ +/).filter(Boolean)) {
      const next = row ? row + ' ' + word : word;
      if (row && measure(next, f, track) > room) { out.push(row); row = word; }
      else row = next;
    }
    out.push(row);
  }
  return out;
}

/** Below this many millimetres print gets hard to read. */
const SMALLEST = 2.3;

/**
 * Largest size, up to the wanted one, at which the text fits `width` in at most `max` rows. Text is never cut.
 * Fewer rows win when they cost little size, so a name is not broken for the sake of a slightly bigger letter,
 * but small print always takes the rows it needs to stay readable.
 */
function fit(s: string, f: Face, track: number, size: number, width: number, max: number) {
  const forced = s.split('\n').length;
  const best = (rows: number) => {
    const ok = (z: number) => { const r = wrap(s, f, track, width / z); return r.length <= rows && r.every(t => measure(t, f, track) * z <= width + 0.01); };
    if (ok(size)) return size;
    let lo = size * 0.25, hi = size;
    for (let i = 0; i < 14; i++) { const z = (lo + hi) / 2; if (ok(z)) lo = z; else hi = z; }
    return lo;
  };
  const most = Math.max(max, forced), top = best(most);
  let rows = forced;
  let z = best(rows);
  while (rows < most && z < top - 0.001 && (z < top * 0.88 || z < SMALLEST)) z = best(++rows);
  return { size: z, rows: balance(wrap(s, f, track, width / z), s, f, track, z, width) };
}

/** Even out the rows of a wrapped text so a single short word is not left alone. */
function balance(rows: string[], s: string, f: Face, track: number, size: number, width: number) {
  if (rows.length < 2 || s.includes('\n')) return rows;
  let lo = width * 0.4, hi = width;
  for (let i = 0; i < 10; i++) { const w = (lo + hi) / 2; const r = wrap(s, f, track, w / size); if (r.length <= rows.length && r.every(t => measure(t, f, track) * size <= w + 0.01)) hi = w; else lo = w; }
  return wrap(s, f, track, hi / size);
}

// ---- Filling in details ----

// Where a detail is missing, the comma, slash or dash that joined it goes too: "Power, " becomes "Power".
// A dash only counts as a joiner between spaces, so the blood group "AB-" keeps its sign.
const GAP = '\u0001', JOIN = '(?:\\s*[,|/]\\s*|\\s+[–-]\\s+|\\s+)*';
const close = (s: string) => s.replace(new RegExp(`(${JOIN})${GAP}(${JOIN})`, 'g'), (m, before: string, after: string, at: number) => (at === 0 || at + m.length === s.length ? '' : before || after)).replaceAll(GAP, '');

/** Replace {{name}} style placeholders. Returns "" when the text is only placeholders and all are empty. */
export function fillText(text: Bi, data: CardData, lang: 'en' | 'bn') {
  let asked = 0, found = 0;
  const raw = text[lang] || text.en || text.bn || '';
  const s = raw.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (_, key: string) => {
    asked++;
    const v = key.startsWith('label.') ? data.labels[key.slice(6)] : data.values[key];
    const t = v ? v[lang] || v.en || v.bn : '';
    if (t) found++;
    return t || GAP;
  });
  return asked && !found ? '' : s.split('\n').map(close).join('\n').trim();
}

const has = (key: string | undefined, data: CardData) => !key || (key === 'photo' ? !!data.photo : !!(data.values[key]?.en || data.values[key]?.bn));

// ---- Colour ----

const hex2 = (v: number) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0');
export const mix = (a: string, b: string, t: number) => { const [x, y] = [rgb(a), rgb(b)]; return '#' + x.map((v, i) => hex2(v + (y[i] - v) * t)).join(''); };

function colour(name: string, colors: Record<string, string>, pass: string): string {
  if (name.startsWith('#')) return name;
  if (name === 'pass') return pass;
  if (name === 'onpass') return inkOn(pass);
  // "c1+30" is c1 mixed 30% towards white, "c1-20" is 20% towards black.
  const m = name.match(/^(\w+)([+-])(\d+)$/);
  if (m) return mix(colour(m[1], colors, pass), m[2] === '+' ? '#ffffff' : '#000000', +m[3] / 100);
  return colors[name] ?? '#1b1d36';
}

function paint(p: Paint | undefined, b: { x: number; y: number; w: number; h: number }, c: (n: string) => string): string | Gradient | undefined {
  if (!p) return undefined;
  if (typeof p === 'string') return c(p);
  const a = ((p.angle ?? 0) * Math.PI) / 180, cx = b.x + b.w / 2, cy = b.y + b.h / 2;
  const len = Math.abs(b.w * Math.cos(a)) / 2 + Math.abs(b.h * Math.sin(a)) / 2;
  const [dx, dy] = [Math.cos(a) * len, Math.sin(a) * len];
  return { x1: cx - dx, y1: cy - dy, x2: cx + dx, y2: cy + dy, stops: p.via ? [[0, c(p.from)], [0.5, c(p.via)], [1, c(p.to)]] : [[0, c(p.from)], [1, c(p.to)]] };
}

// ---- One person's changes on top of the shared design ----

export function applyEdit(design: Design, edit?: Patches | null): Design {
  if (!edit) return design;
  const side = (els: El[], patches: Record<string, Partial<El>> = {}) => {
    const known = new Set(els.map(e => e.id));
    const extra = Object.entries(patches).filter(([id, p]) => !known.has(id) && p.type).map(([id, p]) => ({ ...p, id }) as El);
    return [...els.map(e => (patches[e.id] ? ({ ...e, ...patches[e.id] } as El) : e)), ...extra];
  };
  return { ...design, colors: { ...design.colors, ...edit.colors }, front: side(design.front, edit.front), back: side(design.back, edit.back) };
}

// ---- Layout ----

type Box = { x: number; y: number; w: number; h: number };
type Block = { rows: string[]; size: number; face: Face; color: string; track: number; leading: number; gap: number };
type Tools = { data: CardData; font: FontId; c: (n: string) => string; k: number };

const face = (l: Omit<Line, 'text'>, font: FontId): Face => { const f = l.font ?? font; return { font: f, weight: weightOf(f, l.weight ?? 500), width: f === 'anek' ? (l.width ?? 100) : 100 }; };

function block(s: string, l: Omit<Line, 'text'>, size: number, room: number, t: Tools): Block {
  if (l.upper && !BANGLA.test(s)) s = s.toUpperCase();
  const f = face(l, t.font), track = BANGLA.test(s) ? 0 : (l.track ?? 0);
  const r = fit(s, f, track, size, room, l.max ?? 1);
  return { rows: r.rows, size: r.size, face: f, color: t.c(l.color), track, leading: leadingOf(s, l), gap: (l.gap ?? 0) * t.k };
}

const heightOf = (bs: Block[]) => bs.reduce((h, b, i) => h + b.rows.length * b.size * b.leading + (i ? b.gap : 0), 0);

/** Draw text blocks from the top of a box. Capitals, not empty line boxes, are centred in each row. */
function drawBlocks(bs: Block[], x: number, y: number, w: number, align: 'left' | 'center' | 'right', shrink = 1): Op[] {
  const ops: Op[] = [];
  bs.forEach((b, i) => {
    if (i) y += b.gap * shrink;
    const size = b.size * shrink, step = size * b.leading;
    for (const s of b.rows) {
      const anchor = align === 'left' ? 'start' : align === 'right' ? 'end' : 'middle';
      ops.push({ k: 'text', s, x: align === 'left' ? x : align === 'right' ? x + w : x + w / 2, y: y + step / 2 + (FONTS[b.face.font].cap * size) / 2, size, ...b.face, fill: b.color, anchor, track: b.track });
      y += step;
    }
  });
  return ops;
}

const startY = (b: Box, h: number, v: 'top' | 'middle' | 'bottom' = 'top') => (v === 'top' ? b.y : v === 'bottom' ? b.y + b.h - h : b.y + (b.h - h) / 2);

function textOps(lines: Line[], b: Box, align: 'left' | 'center' | 'right', valign: 'top' | 'middle' | 'bottom' | undefined, t: Tools): Op[] {
  const { data } = t, main = data.lang === 'bn' ? 'bn' : 'en';
  const texts: [string, Line][] = [];
  for (const l of lines) {
    if (!has(l.showIf, data) || (l.unless && has(l.unless, data))) continue;
    const s = fillText(l.text, data, main);
    if (s) texts.push([s, l]);
    if (data.lang === 'both' && l.second) {
      const s2 = fillText(l.text, data, 'bn');
      if (s2 && s2 !== s) texts.push([s2, { ...l, size: l.size * l.second, leading: undefined, gap: 0.2 }]);
    }
  }
  if (!texts.length) return [];
  // When the texts do not fit under each other, fewer rows may leave bigger letters than shrinking everything.
  const attempt = (limit: number) => {
    const blocks = texts.map(([s, l]) => block(s, { ...l, max: Math.min(l.max ?? 1, limit) }, l.size * t.k, b.w, t));
    const h = heightOf(blocks), shrink = h > b.h ? b.h / h : 1;
    return { blocks, h, shrink, score: Math.min(...blocks.map((x, i) => (x.size * shrink) / texts[i][1].size)) };
  };
  let best = attempt(9);
  if (best.shrink < 1) for (const limit of [2, 1]) { const a = attempt(limit); if (a.score > best.score) best = a; }
  return drawBlocks(best.blocks, b.x, startY(b, best.h * best.shrink, valign), b.w, align, best.shrink);
}

function rowsOps(el: RowsEl, b: Box, t: Tools): Op[] {
  const { data, k } = t, main = data.lang === 'bn' ? 'bn' : 'en';
  const cols = el.cols ?? 1, gapX = 2 * k, colW = (b.w - gapX * (cols - 1)) / cols, gap = (el.gap ?? 0.6) * k;
  const items = el.fields.filter(f => has(f, data)).map(f => {
    const l = data.labels[f] ?? { en: f, bn: f }, one = l[main] || l.en || l.bn, two = `${l.en} / ${l.bn}`;
    // Both languages in a label only where they fit at full size.
    const pair = data.lang === 'both' && el.layout === 'stack' && l.en && l.bn && l.en !== l.bn && measure(two, face(el.label, t.font)) * el.label.size * k <= colW;
    return { label: pair ? two : one, value: fillText({ en: `{{${f}}}`, bn: `{{${f}}}` }, data, main) };
  });
  if (!items.length) return [];
  const lw = el.layout === 'side' ? (el.labelWidth ?? colW * 0.42 / k) * k : 0;
  const cells = items.map(it => {
    const label = it.label ? block(it.label, el.label, el.label.size * k, el.layout === 'side' ? lw - k : colW, t) : null;
    const value = block(it.value, el.value, el.value.size * k, el.layout === 'side' ? colW - lw : colW, t);
    const [lh, vh] = [label ? heightOf([label]) : 0, heightOf([value])];
    return { label, value, lh, vh, h: el.layout === 'side' ? Math.max(lh, vh) : lh + vh };
  });
  const rows: (typeof cells)[] = [];
  for (let i = 0; i < cells.length; i += cols) rows.push(cells.slice(i, i + cols));
  const total = rows.reduce((h, r, i) => h + Math.max(...r.map(c => c.h)) + (i ? gap : 0), 0);
  const z = total > b.h ? b.h / total : 1;
  const ops: Op[] = [];
  let y = startY(b, total * z, el.valign);
  rows.forEach((r, i) => {
    const h = Math.max(...r.map(c => c.h)) * z;
    if (i) {
      if (el.rule) ops.push({ k: 'path', d: line([b.x, y + (gap * z) / 2], [b.x + b.w, y + (gap * z) / 2]), stroke: t.c(el.rule), sw: 0.15 * k });
      y += gap * z;
    }
    r.forEach((c, j) => {
      const x = b.x + j * (colW + gapX), al = el.align ?? 'left';
      if (el.layout === 'side') {
        if (c.label) ops.push(...drawBlocks([c.label], x, y + (h - c.lh * z) / 2, lw, 'left', z));
        ops.push(...drawBlocks([c.value], x + lw, y + (h - c.vh * z) / 2, colW - lw, 'left', z));
      } else {
        if (c.label) ops.push(...drawBlocks([c.label], x, y, colW, al, z));
        ops.push(...drawBlocks([c.value], x, y + c.lh * z, colW, al, z));
      }
    });
    y += h;
  });
  return ops;
}

/** The programme: as large as it can be, and spread out when there is room to spare. */
function planOps(el: PlanEl, b: Box, t: Tools): Op[] {
  const { data, k } = t, main = data.lang === 'bn' ? 'bn' : 'en', say = (x?: Bi) => (x ? x[main] || x.en || x.bn : '');
  if (!data.plan?.length) return [];
  const lw = data.plan.some(r => !r.head && say(r.lead)) ? el.lead * k : 0, ew = data.plan.some(r => say(r.end)) ? (el.end ?? el.lead) * k : 0;
  const at = lw + (lw && el.dot ? 3.4 * k : 0), room = b.w - at - ew, gap0 = (el.gap ?? 1.4) * k;
  // All rows in one size: the longest text decides, unless that would make the others small; then it takes two rows.
  const even = (pick: (r: PlanRow) => string, l: Omit<Line, 'text'>, w: number, z: number) => { const want = l.size * k * z; return Math.max(want * 0.76, Math.min(want, ...data.plan.filter(r => !r.head && pick(r)).map(r => fit(pick(r), face(l, t.font), 0, want, w, 1).size))); };
  const make = (z: number) => { const [ts, ls, es] = [even(r => say(r.text), { ...el.text, weight: 800 }, room, z), lw ? even(r => say(r.lead), el.time, lw - 1.2 * k, z) : 0, ew ? even(r => say(r.end), { ...el.time, weight: 800 }, ew - k, z) : 0]; return data.plan.map(r => {
    const one = (s: string, l: Omit<Line, 'text'>, w: number, max: number, size = l.size * k * z) => (s ? block(s, { ...l, max: l.max ?? max }, size, w, t) : null);
    if (r.head) { const h = block(say(r.text), { ...el.text, weight: 800, color: el.head ?? el.time.color, max: 2 }, el.text.size * k * z * 1.06, b.w, t); return { r, lead: null, text: [h], end: null, h: heightOf([h]) }; }
    const second = data.lang === 'both' && r.text.bn && r.text.bn !== r.text.en ? r.text.bn : '', bold = r.strong ? { weight: 800 } : {};
    const text = [one(say(r.text), { ...el.text, ...bold }, room, 3, ts), one(second, el.note, room, 2), one(say(r.note), el.note, room, 2)].filter(x => x !== null);
    const lead = lw ? one(say(r.lead), el.time, lw - 1.2 * k, 1, ls) : null, end = ew ? one(say(r.end), { ...el.time, ...bold }, ew - k, 1, es) : null;
    return { r, lead, text, end, h: Math.max(heightOf(text), lead ? heightOf([lead]) : 0, end ? heightOf([end]) : 0) };
  }); };
  const total = (list: ReturnType<typeof make>, z: number) => list.reduce((h, x) => h + x.h, 0) + gap0 * z * (list.length - 1);
  let z = 1, list = make(1);
  if (total(list, 1) > b.h) { let lo = 0.2, hi = 1; for (let i = 0; i < 9; i++) { z = (lo + hi) / 2; if (total(make(z), z) <= b.h) lo = z; else hi = z; } z = lo; list = make(z); }
  const spare = Math.max(0, b.h - total(list, z)), more = list.length > 1 ? Math.min(spare / (list.length - 1), gap0 * 1.7) : 0, gap = gap0 * z + more;
  let y = b.y + (spare - more * (list.length - 1)) / 2;
  const ops: Op[] = [], dots: number[][] = [[]];
  list.forEach((x, i) => {
    if (x.r.head) dots.push([]);
    if (i) { if (el.rule && !x.r.head && !list[i - 1].r.head) ops.push({ k: 'path', d: line([b.x + at, y + gap / 2], [b.x + b.w, y + gap / 2]), stroke: t.c(el.rule), sw: 0.18 * k }); y += gap; }
    // The time stands beside the first row of the text, not in the middle of a long one.
    const first = x.text[0].size * x.text[0].leading, mid = y + first / 2;
    if (x.lead) ops.push(...drawBlocks([x.lead], b.x, mid - heightOf([x.lead]) / 2, lw - 1.2 * k, 'left'));
    if (x.end) ops.push(...drawBlocks([x.end], b.x + b.w - ew, mid - heightOf([x.end]) / 2, ew, 'right'));
    ops.push(...drawBlocks(x.text, x.r.head ? b.x : b.x + at, y, x.r.head ? b.w : room, 'left'));
    if (!x.r.head && lw && el.dot) dots.at(-1)!.push(mid);
    y += x.h;
  });
  // A line for each day, so it does not run through the headings.
  for (const part of dots) if (part.length && el.dot) {
    const cx = b.x + lw + 0.6 * k;
    ops.unshift({ k: 'path', d: line([cx, part[0]], [cx, part.at(-1)!]), stroke: t.c(el.dot), sw: 0.35 * k }, { k: 'path', d: part.map(v => ellipse(cx, v, 0.95 * k)).join(''), fill: t.c(el.dot) });
  }
  return ops;
}

function qrPath(text: string, b: Box) {
  const q = qrcode(0, 'M');
  // The library takes one character per byte, so Bangla has to go in as UTF-8 bytes.
  q.addData(String.fromCharCode(...new TextEncoder().encode(text)), 'Byte');
  q.make();
  const count = q.getModuleCount(), s = b.w / count;
  let d = '';
  for (let r = 0; r < count; r++)
    for (let c = 0; c < count; c++) {
      if (!q.isDark(r, c)) continue;
      const from = c;
      while (c + 1 < count && q.isDark(r, c + 1)) c++;
      // A hair of overlap hides the white lines some printers leave between squares.
      d += rect(b.x + from * s - 0.01, b.y + r * s - 0.01, (c - from + 1) * s + 0.02, s + 0.02);
    }
  return d;
}

/** The first letters of the organisation in a circle, where its logo will be. */
function badgeOps(letters: string, b: Box, t: Tools): Op[] {
  const s = Math.min(b.w, b.h), [cx, cy] = [b.x + b.w / 2, b.y + b.h / 2], n = [...letters].length, room = { x: cx - s * 0.41, y: cy - s * 0.3, w: s * 0.82, h: s * 0.6 };
  const ops: Op[] = [{ k: 'path', d: ellipse(cx, cy, s / 2, s / 2), fill: '#0b3c6f' }, { k: 'path', d: ellipse(cx, cy, s * 0.455, s * 0.455), stroke: '#3cc4b5', sw: s * 0.028 }];
  const star = Array.from({ length: 10 }, (_, i) => { const r = s * (i % 2 ? 0.115 : 0.27), a = (i * Math.PI) / 5; return `${i ? 'L' : 'M'}${cx + r * Math.sin(a)} ${cy - r * Math.cos(a)}`; }).join('') + 'Z';
  if (!letters) ops.push({ k: 'path', d: star, fill: '#ffffff' });
  if (letters) ops.push(...textOps([{ text: { en: letters, bn: letters }, size: (s / t.k) * (n < 3 ? 0.42 : n < 4 ? 0.34 : 0.27), weight: 800, color: '#ffffff', second: 0 }], room, 'center', 'middle', { ...t, font: 'anek' }));
  return ops;
}

// Head and shoulders in a 100 by 100 box, for a person without a photo.
const FIGURE = ellipse(50, 40, 17.5, 20) + 'M12 104C12 78 26 67 50 67C74 67 88 78 88 104Z';

export type CardSize = { w: number; h: number; /** Millimetres kept clear at the top for a punched slot. */ top?: number };

/** Lay out one side of a card. `size` may differ from the size the design was drawn at. */
export function layoutSide(design: Design, side: Side, data: CardData, size: CardSize = design): Layer[] {
  const { w: W0, h: H0 } = design, top = size.top ?? 0, sy = (size.h - top) / H0;
  const k = Math.min(size.w / W0, sy), dx = (size.w - W0 * k) / 2;
  const c = (n: string) => colour(n, design.colors, data.pass);
  const t: Tools = { data, font: design.font, c, k };
  // Edges that already run off the card stay off it; everything else moves down with the content.
  const edgeX = (x: number) => (x <= 0 ? x : x >= W0 ? size.w + x - W0 : (x * size.w) / W0);
  const edgeY = (y: number) => (y <= 0 ? y : y >= H0 ? size.h + y - H0 : top + y * sy);

  return design[side].filter(el => !el.hidden && has(el.showIf, data) && !(el.hideIf && has(el.hideIf, data))).flatMap((el): Layer[] => {
    const b: Box = el.bleed
      ? { x: edgeX(el.x), y: edgeY(el.y), w: edgeX(el.x + el.w) - edgeX(el.x), h: edgeY(el.y + el.h) - edgeY(el.y) }
      : { x: el.stick === 'left' ? el.x * k : el.stick === 'right' ? size.w - (W0 - el.x) * k : dx + el.x * k, y: el.grow ? top + el.y * sy : el.stand !== undefined ? top + el.stand * sy - (el.stand - el.y) * k : top + (el.y + el.h / 2) * sy - (el.h * k) / 2, w: el.w * k, h: el.h * (el.grow ? sy : k) };
    const into = (d: string, [bw, bh]: [number, number]) => mapPath(d, (x, y) => [b.x + (x * b.w) / bw, b.y + (y * b.h) / bh]);
    const outline = (kind: string, radius = 0, d?: string, box?: [number, number]) =>
      kind === 'ellipse' ? ellipse(b.x + b.w / 2, b.y + b.h / 2, b.w / 2, b.h / 2) : kind === 'path' && d ? into(d, box ?? [el.w, el.h]) : rect(b.x, b.y, b.w, b.h, radius * k);
    const ops: Op[] = [];

    if (el.type === 'shape') {
      ops.push({ k: 'path', d: outline(el.kind, el.radius, el.d, el.box), fill: paint(el.fill, b, c), stroke: el.stroke && c(el.stroke), sw: (el.strokeWidth ?? 0.3) * k, dash: el.dash?.map(v => v * k) });
    } else if (el.type === 'text') {
      ops.push(...textOps(el.lines, b, el.align ?? 'left', el.valign, t));
    } else if (el.type === 'rows') {
      ops.push(...rowsOps(el, b, t));
    } else if (el.type === 'photo') {
      const mask = outline(el.mask, el.radius, el.d, el.box);
      ops.push({ k: 'path', d: mask, fill: paint(el.fill, b, c) });
      if (data.photo) {
        const { w, h, id } = data.photo, z = Math.max(b.w / w, b.h / h) * data.crop.z, iw = w * z, ih = h * z;
        const place = (from: number, room: number, len: number, at: number) => Math.min(from, Math.max(from + room - len, from + room / 2 - at * len));
        ops.push({ k: 'image', src: id, x: place(b.x, b.w, iw, data.crop.x), y: place(b.y, b.h, ih, data.crop.y), w: iw, h: ih, clip: mask });
      } else {
        const f = Math.min(b.w, b.h), fx = b.x + (b.w - f) / 2, fy = b.y + b.h - f;
        ops.push({ k: 'path', d: mapPath(FIGURE, (x, y) => [fx + (x * f) / 100, fy + (y * f) / 100]), fill: c(el.figure), clip: mask });
      }
      if (el.stroke) ops.push({ k: 'path', d: mask, stroke: c(el.stroke), sw: (el.strokeWidth ?? 0.5) * k });
    } else if (el.type === 'image') {
      const src = el.src === 'logo' ? data.logo : el.src;
      if (src.startsWith('badge:')) ops.push(...badgeOps(src.slice(6), b, t));
      else if (src) ops.push({ k: 'image', src, ...b, fit: 'contain' });
    } else if (el.type === 'qr') {
      const pad = (el.pad ?? 0) * k, s = Math.min(b.w, b.h);
      if (el.back) ops.push({ k: 'path', d: rect(b.x, b.y, s, s, 0.8 * k), fill: c(el.back) });
      if (data.qr) ops.push({ k: 'path', d: qrPath(data.qr, { x: b.x + pad, y: b.y + pad, w: s - 2 * pad, h: s - 2 * pad }), fill: c(el.color) });
    } else if (el.type === 'barcode') {
      const pad = (el.pad ?? 0) * k, number = data.values[el.field]?.en || data.values.sl?.en || '', dh = (el.digits ?? 0) * k * 1.25;
      if (!number) return [];
      if (el.back) ops.push({ k: 'path', d: rect(b.x, b.y, b.w, b.h, 0.8 * k), fill: c(el.back) });
      const all = barWidths(number), step = (b.w - 2 * pad) / all.reduce((n, v) => n + v, 0);
      let x = b.x + pad, d = '';
      all.forEach((v, i) => { if (i % 2 === 0) d += rect(x, b.y + pad, v * step, b.h - 2 * pad - dh); x += v * step; });
      ops.push({ k: 'path', d, fill: c(el.color) });
      if (dh) ops.push(...textOps([{ text: { en: number, bn: number }, size: el.digits!, weight: 600, color: el.color, track: 0.16 }], { x: b.x + pad, y: b.y + b.h - pad - dh + 0.2 * k, w: b.w - 2 * pad, h: dh }, 'center', 'middle', t));
    } else if (el.type === 'plan') {
      ops.push(...planOps(el, b, t));
    } else if (el.type === 'sign') {
      const s = data.signers[el.index];
      if (!s) return [];
      const lines: Line[] = [
        { text: s.name, size: el.size, weight: 700, font: el.font, color: el.color, second: 0 },
        { text: s.title, size: el.size * 0.86, weight: 500, font: el.font, color: el.color, second: 0 },
      ];
      const tb = { x: b.x, y: b.y + b.h - el.size * 2.7 * k, w: b.w, h: el.size * 2.7 * k };
      if (s.file) ops.push({ k: 'image', src: s.file.id, x: b.x, y: b.y, w: b.w, h: tb.y - b.y - 0.2 * k, fit: 'contain' });
      ops.push({ k: 'path', d: line([b.x, tb.y - 0.2 * k], [b.x + b.w, tb.y - 0.2 * k]), stroke: c(el.color), sw: 0.2 * k });
      ops.push(...textOps(lines, tb, el.align ?? 'center', 'top', t));
    }
    return [{ id: el.id, box: b, rotate: el.rotate ?? 0, opacity: el.opacity ?? 1, ops }];
  });
}
