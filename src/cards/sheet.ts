import { breathe } from '@/lib/breathe';
import { line, rect } from './path';
import { Pdf } from './pdf';
import type { Layer, Op, PrintSettings } from './types';

export const PAPERS = { a4: [210, 297], a3: [297, 420], letter: [215.9, 279.4] } as const;

type Size = { w: number; h: number; r?: number };
export type Plan = { w: number; h: number; cols: number; rows: number; x0: number; y0: number; stepX: number; stepY: number; per: number };

/** Work out how many cards fit on a sheet, trying the paper both ways round. */
export function planSheet(size: Size, s: PrintSettings): Plan {
  if (s.paper === 'card') return { w: size.w + 2 * s.bleed, h: size.h + 2 * s.bleed, cols: 1, rows: 1, x0: s.bleed, y0: s.bleed, stepX: 0, stepY: 0, per: 1 };
  const [a, b] = s.paper === 'custom' ? [s.paperW, s.paperH] : PAPERS[s.paper];
  const [cw, ch] = [size.w + 2 * s.bleed, size.h + 2 * s.bleed];
  const lay = (w: number, h: number): Plan => {
    const cols = Math.max(0, Math.floor((w - 2 * s.margin + s.gap) / (cw + s.gap) + 1e-6)), rows = Math.max(0, Math.floor((h - 2 * s.margin + s.gap) / (ch + s.gap) + 1e-6));
    const [gw, gh] = [cols * (cw + s.gap) - s.gap, rows * (ch + s.gap) - s.gap];
    return { w, h, cols, rows, x0: (w - gw) / 2 + s.bleed, y0: (h - gh) / 2 + s.bleed, stepX: cw + s.gap, stepY: ch + s.gap, per: cols * rows };
  };
  const [up, side] = [lay(Math.min(a, b), Math.max(a, b)), lay(Math.max(a, b), Math.min(a, b))];
  return side.per > up.per ? side : up;
}

const layer = (ops: Op[]): Layer => ({ id: 'marks', box: { x: 0, y: 0, w: 0, h: 0 }, rotate: 0, opacity: 1, ops });

/** Cut lines around the block of cards, plus a ruler that shows at once whether the print came out at real size. */
function marks(p: Plan, size: Size, s: PrintSettings, used: number, note: string): Layer {
  const ops: Op[] = [], hair = { stroke: '#000000', sw: 0.1 };
  const rowsUsed = Math.ceil(used / p.cols), colsUsed = Math.min(used, p.cols);
  if (s.marks === 'cut') {
    const [x1, y1] = [p.x0 - s.bleed, p.y0 - s.bleed], x2 = p.x0 + (colsUsed - 1) * p.stepX + size.w + s.bleed, y2 = p.y0 + (rowsUsed - 1) * p.stepY + size.h + s.bleed;
    let d = '';
    for (let c = 0; c < colsUsed; c++) for (const x of [p.x0 + c * p.stepX, p.x0 + c * p.stepX + size.w]) d += line([x, y1 - 4], [x, y1 - 0.8]) + line([x, y2 + 0.8], [x, y2 + 4]);
    for (let r = 0; r < rowsUsed; r++) for (const y of [p.y0 + r * p.stepY, p.y0 + r * p.stepY + size.h]) d += line([x1 - 4, y], [x1 - 0.8, y]) + line([x2 + 0.8, y], [x2 + 4, y]);
    ops.push({ k: 'path', d, ...hair });
  }
  for (let i = 0; i < used; i++) {
    const [x, y] = [p.x0 + (i % p.cols) * p.stepX, p.y0 + Math.floor(i / p.cols) * p.stepY];
    if (s.marks === 'outline') ops.push({ k: 'path', d: rect(x, y, size.w, size.h, size.r ?? 0), stroke: '#9a9a9a', sw: 0.12 });
    if (s.punch) ops.push({ k: 'path', d: rect(x + size.w / 2 - 7, y + 3.5, 14, 3, 1.5), stroke: '#9a9a9a', sw: 0.12 });
  }
  const free = p.h - (p.y0 + (p.rows - 1) * p.stepY + size.h + s.bleed);
  if (s.paper !== 'card' && free > 9.5) {
    const y = p.h - 4.2, x = p.w / 2 - 25;
    ops.push({ k: 'path', d: line([x, y], [x + 50, y]) + line([x, y - 1], [x, y + 1]) + line([x + 50, y - 1], [x + 50, y + 1]), ...hair });
    ops.push({ k: 'text', s: note, x: p.w / 2, y: y - 0.9, size: 2, font: 'hind', weight: 500, width: 100, fill: '#444444', anchor: 'middle', track: 0 });
  }
  return layer(ops);
}

export type CardSides = { front: Layer[]; back: Layer[]; /** Backs with the same key are identical and are stored once. */ backKey: string };

/** Build the print file. Cards are asked for one at a time, so hundreds of photos are never in memory together. */
export async function sheetPdf(title: string, count: number, card: (i: number) => CardSides, size: Size, s: PrintSettings, words: { front: string; back: string; ruler: string }, progress?: (done: number) => void, stop?: AbortSignal) {
  const pdf = new Pdf(title), plan = planSheet(size, s), sheets = Math.ceil(count / Math.max(1, plan.per)), backs = new Map<string, number>();
  if (!plan.per) throw new Error('This card is larger than the paper');
  const pages: { front: { id: number; x: number; y: number }[]; back: { id: number; x: number; y: number }[] }[] = [];
  for (let n = 0; n < sheets; n++) {
    const page: (typeof pages)[number] = { front: [], back: [] }, used = Math.min(plan.per, count - n * plan.per);
    for (let i = 0; i < used; i++) {
      stop?.throwIfAborted();
      const c = card(n * plan.per + i), col = i % plan.cols, y = plan.y0 + Math.floor(i / plan.cols) * plan.stepY;
      if (s.sides !== 'back') page.front.push({ id: await pdf.stamp(c.front, size, s.bleed), x: plan.x0 + col * plan.stepX, y });
      if (s.sides !== 'front') {
        let id = backs.get(c.backKey);
        if (!id) backs.set(c.backKey, (id = await pdf.stamp(c.back, size, s.bleed)));
        // Turning the sheet swaps left and right, so the backs run in the opposite order.
        const mirrored = s.sides === 'both' ? plan.cols - 1 - col : col;
        page.back.push({ id, x: plan.x0 + mirrored * plan.stepX + s.shiftX, y: y + s.shiftY });
      }
      progress?.(n * plan.per + i + 1);
      // Let the page breathe, so the progress bar moves and Cancel works.
      await breathe();
    }
    if (s.paper !== 'card' || s.marks === 'outline' || s.punch) {
      const area = { w: plan.w, h: plan.h };
      const add = async (side: 'front' | 'back') => page[side].push({ id: await pdf.stamp([marks(plan, size, s, side === 'back' && s.sides === 'both' ? Math.min(plan.per, Math.ceil(used / plan.cols) * plan.cols) : used, `${words[side]} ${n + 1}/${sheets}. ${words.ruler}`)], area), x: 0, y: 0 });
      if (page.front.length) await add('front');
      if (page.back.length && s.sides !== 'both') await add('back');
    }
    pages.push(page);
  }
  const turn = s.flip === 'short' && s.sides === 'both';
  if (s.order === 'pairs') for (const p of pages) { if (p.front.length) pdf.page(plan.w, plan.h, p.front); if (p.back.length) pdf.page(plan.w, plan.h, p.back, turn); }
  else { for (const p of pages) if (p.front.length) pdf.page(plan.w, plan.h, p.front); for (const p of pages) if (p.back.length) pdf.page(plan.w, plan.h, p.back, turn); }
  return { file: pdf.finish(s.sides === 'both' && s.order === 'pairs' ? s.flip : undefined), sheets, plan };
}
