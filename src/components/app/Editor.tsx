import { Link } from '@/client/router';
import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { CardSvg } from '@/cards/CardSvg';
import { applyEdit, layoutSide } from '@/cards/layout';
import type { CardData, CardLang, Design, El, Layer, Patches, Side } from '@/cards/types';
import type { Field } from '@/lib/types';
import { SaveState, useApp } from './app';
import { AddPart, ColoursPanel, PartsList, Properties } from './EditorPanels';
import { useCardFonts } from './event';
import { Choice, Icon, Tick } from './ui';

/** What is being edited: a design for everyone, or the differences on one person's card. */
type Doc = { design: Design; patches: Patches | null };
type History = { past: Doc[]; now: Doc; next: Doc[]; mark: string };
type Step = { type: 'set'; doc: Doc; mark?: string } | { type: 'undo' } | { type: 'redo' } | { type: 'load'; doc: Doc };

function history(h: History, s: Step): History {
  if (s.type === 'load') return { past: [], now: s.doc, next: [], mark: '' };
  if (s.type === 'undo') return h.past.length ? { past: h.past.slice(0, -1), now: h.past.at(-1)!, next: [h.now, ...h.next], mark: '' } : h;
  if (s.type === 'redo') return h.next.length ? { past: [...h.past, h.now], now: h.next[0], next: h.next.slice(1), mark: '' } : h;
  // One drag, or typing in one box, is one step back.
  const same = s.mark && s.mark === h.mark;
  return { past: same ? h.past : [...h.past.slice(-79), h.now], now: s.doc, next: [], mark: s.mark ?? '' };
}

export type EditorProps = {
  design: Design;
  patches?: Patches | null;
  data: CardData;
  fields: Field[];
  back: string;
  title: string;
  /** Changes when another card is opened, so the editor starts afresh. */
  card: string;
  onSave: (doc: Doc) => Promise<unknown>;
  /** `doc` is the card as it is now; `flush` sends what is still waiting; `restart` forgets it and opens the given card instead. */
  tools?: (now: { doc: Doc; flush: () => void; restart: (doc: Doc) => void }) => React.ReactNode;
  top?: React.ReactNode;
};
type Box = { x: number; y: number; w: number; h: number };
const HANDLES = [[0, 0], [0.5, 0], [1, 0], [1, 0.5], [1, 1], [0.5, 1], [0, 1], [0, 0.5]] as const;
const round = (v: number) => Math.round(v * 100) / 100;

export function Editor({ design, patches = null, data, fields, back, title, card, onSave, tools, top }: EditorProps) {
  const { t, waiting } = useApp(), ready = useCardFonts();
  const [h, step] = useReducer(history, { past: [], now: { design, patches }, next: [], mark: '' }), doc = h.now, one = doc.patches !== null;
  const [side, setSide] = useState<Side>('front'), [picked, setPicked] = useState<string | null>(null), [zoom, setZoom] = useState(1), [edges, setEdges] = useState(false), [lang, setLang] = useState<CardLang>(data.lang), [tab, setTab] = useState<'parts' | 'colours'>('parts');
  const [guides, setGuides] = useState<{ x?: number; y?: number }>({}), frame = useRef<HTMLDivElement>(null), svg = useRef<HTMLDivElement>(null);

  const [open, setOpen] = useState(card);
  if (open !== card) { setOpen(card); step({ type: 'load', doc: { design, patches } }); setPicked(null); }

  // Save a moment after the last change, and at once when leaving.
  const unsent = useRef<{ doc: Doc; timer: ReturnType<typeof setTimeout>; send: EditorProps['onSave'] } | null>(null), first = useRef(true);
  const flush = useCallback(() => { const u = unsent.current; if (!u) return; clearTimeout(u.timer); unsent.current = null; u.send(u.doc).finally(() => waiting(false)); }, [waiting]);
  const restart = useCallback((d: Doc) => { if (unsent.current) { clearTimeout(unsent.current.timer); unsent.current = null; waiting(false); } step({ type: 'load', doc: d }); setPicked(null); }, [waiting]);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (!h.past.length && !h.next.length) return;
    if (unsent.current) clearTimeout(unsent.current.timer); else waiting(true);
    unsent.current = { doc: h.now, send: onSave, timer: setTimeout(flush, 800) };
  }, [h]);
  useEffect(() => flush, [card, flush]);

  const shown = useMemo(() => applyEdit(doc.design, doc.patches), [doc]), parts = shown[side], part = parts.find(p => p.id === picked) ?? null;
  const shownData = useMemo(() => ({ ...data, lang }), [data, lang]);
  const layers = useMemo(() => (ready ? layoutSide(shown, side, shownData) : []), [ready, shown, side, shownData]);
  const boxes = useMemo(() => new Map(layers.map(l => [l.id, l.box])), [layers]);

  // ---- Changing things ----
  const change = (id: string, patch: Partial<El>, mark?: string) => {
    const next: Doc = one
      ? { ...doc, patches: { ...doc.patches, [side]: { ...doc.patches![side], [id]: { ...doc.patches![side]?.[id], ...patch } } } }
      : { ...doc, design: { ...doc.design, [side]: doc.design[side].map(p => (p.id === id ? ({ ...p, ...patch } as El) : p)) } };
    step({ type: 'set', doc: next, mark });
  };
  const add = (el: Omit<El, 'id'>) => {
    const id = `own-${Date.now().toString(36)}`, whole = { ...el, id } as El;
    step({ type: 'set', doc: one ? { ...doc, patches: { ...doc.patches, [side]: { ...doc.patches![side], [id]: whole } } } : { ...doc, design: { ...doc.design, [side]: [...doc.design[side], whole] } } });
    setPicked(id);
  };
  const remove = (id: string) => {
    if (!id.startsWith('own-')) change(id, { hidden: true }); // parts that came with the design are hidden, so they can come back
    else if (one) { const rest = { ...doc.patches![side] }; delete rest[id]; step({ type: 'set', doc: { ...doc, patches: { ...doc.patches, [side]: rest } } }); }
    else step({ type: 'set', doc: { ...doc, design: { ...doc.design, [side]: doc.design[side].filter(p => p.id !== id) } } });
    setPicked(null);
  };
  const reorder = (id: string, by: number) => {
    const list = [...doc.design[side]], i = list.findIndex(p => p.id === id), j = Math.max(0, Math.min(list.length - 1, i + by));
    list.splice(j, 0, ...list.splice(i, 1));
    step({ type: 'set', doc: { ...doc, design: { ...doc.design, [side]: list } } });
  };
  const colour = (name: string, hex: string) => step({ type: 'set', mark: 'c-' + name, doc: one ? { ...doc, patches: { ...doc.patches, colors: { ...doc.patches!.colors, [name]: hex } } } : { ...doc, design: { ...doc.design, colors: { ...doc.design.colors, [name]: hex } } } });

  // ---- Mouse and touch ----
  const drag = useRef<{ x: number; y: number; start: Box; id: string; hx: number | null; hy: number | null; mark: string; scale: number } | null>(null);
  const at = (e: React.PointerEvent) => { const r = svg.current!.getBoundingClientRect(), k = shown.w / r.width; return { x: (e.clientX - r.left) * k, y: (e.clientY - r.top) * k, k }; };
  const hit = (e: React.PointerEvent) => {
    const painted = (e.target as Element).closest?.('[data-part]')?.getAttribute('data-part'), p = at(e), el = parts.find(x => x.id === painted);
    if (el && !el.bleed) return el.id;
    // An empty spot inside a text or photo box still belongs to it; otherwise the background was meant.
    const inside = [...layers].reverse().find(l => { const q = parts.find(x => x.id === l.id); return q && !q.bleed && q.type !== 'shape' && p.x >= l.box.x && p.x <= l.box.x + l.box.w && p.y >= l.box.y && p.y <= l.box.y + l.box.h; });
    return inside?.id ?? painted ?? null;
  };
  const down = (e: React.PointerEvent, hx: number | null = null, hy: number | null = null) => {
    if (e.button) return;
    const id = hx === null ? hit(e) : picked, el = parts.find(p => p.id === id);
    frame.current?.focus({ preventScroll: true });
    // A background is only picked by the first click, so it is not dragged away by accident.
    const movable = el && (hx !== null || !el.bleed || id === picked);
    setPicked(id);
    if (!el || !movable) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = at(e);
    drag.current = { x: p.x, y: p.y, start: { x: el.x, y: el.y, w: el.w, h: el.h }, id: el.id, hx, hy, mark: 'drag' + Date.now(), scale: p.k };
  };
  const move = (e: React.PointerEvent) => {
    const g = drag.current;
    if (!g) return;
    const p = at(e), el = parts.find(x => x.id === g.id);
    if (!el) return;
    let [dx, dy] = [p.x - g.x, p.y - g.y];
    const { start: s } = g, near = 7 * g.scale;
    if (g.hx === null) {
      if (Math.hypot(dx, dy) < 2 * g.scale) return;
      if (e.shiftKey) { if (Math.abs(dx) > Math.abs(dy)) dy = 0; else dx = 0; }
      const others = parts.filter(x => x.id !== g.id && !x.hidden && !x.bleed);
      const snap = (v: number, len: number, lines: number[]) => { let best: { by: number; line: number } | null = null; for (const line of lines) for (const q of [v, v + len / 2, v + len]) if (Math.abs(line - q) < near && (!best || Math.abs(line - q) < Math.abs(best.by))) best = { by: line - q, line }; return best; };
      const sx = e.altKey ? null : snap(s.x + dx, s.w, [shown.w / 2, 4, shown.w - 4, ...others.flatMap(o => [o.x, o.x + o.w / 2, o.x + o.w])]), sy = e.altKey ? null : snap(s.y + dy, s.h, [shown.h / 2, 4, shown.h - 4, ...others.flatMap(o => [o.y, o.y + o.h / 2, o.y + o.h])]);
      setGuides({ x: sx?.line, y: sy?.line });
      change(g.id, { x: round(s.x + dx + (sx?.by ?? 0)), y: round(s.y + dy + (sy?.by ?? 0)) }, g.mark);
      return;
    }
    const n = { ...s };
    if (g.hx === 0) { n.x = Math.min(s.x + dx, s.x + s.w - 1); n.w = s.w - (n.x - s.x); } else if (g.hx === 1) n.w = Math.max(1, s.w + dx);
    if (g.hy === 0) { n.y = Math.min(s.y + dy, s.y + s.h - 1); n.h = s.h - (n.y - s.y); } else if (g.hy === 1) n.h = Math.max(1, s.h + dy);
    // Pictures, circles and codes keep their shape when pulled by a corner.
    const keep = g.hx !== 0.5 && g.hy !== 0.5 && !e.shiftKey && (el.type === 'image' || el.type === 'qr' || el.type === 'photo' || (el.type === 'shape' && el.kind !== 'rect'));
    if (keep) { const z = Math.max(n.w / s.w, n.h / s.h); n.w = s.w * z; n.h = s.h * z; if (g.hx === 0) n.x = s.x + s.w - n.w; if (g.hy === 0) n.y = s.y + s.h - n.h; }
    change(g.id, { x: round(n.x), y: round(n.y), w: round(n.w), h: round(n.h) }, g.mark);
  };
  const up = () => { drag.current = null; setGuides({}); };

  const keys = (e: React.KeyboardEvent) => {
    const mod = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
    if (mod && k === 'z') { e.preventDefault(); step({ type: e.shiftKey ? 'redo' : 'undo' }); return; }
    if (mod && k === 'y') { e.preventDefault(); step({ type: 'redo' }); return; }
    if ((e.target as Element).closest('input, textarea, select')) return;
    if (!part) return;
    const d = e.shiftKey ? 2 : 0.25, by = { arrowleft: [-d, 0], arrowright: [d, 0], arrowup: [0, -d], arrowdown: [0, d] }[k];
    if (by) { e.preventDefault(); change(part.id, { x: round(part.x + by[0]), y: round(part.y + by[1]) }, 'keys-' + part.id); }
    else if (k === 'delete' || k === 'backspace') { e.preventDefault(); remove(part.id); }
    else if (k === 'escape') setPicked(null);
  };

  const box = part && (boxes.get(part.id) ?? part), bleed = edges ? 3 : 0, handle = 2.2 / (zoom * 1.6);
  return (
    <div className="flex h-dvh flex-col bg-ground" onKeyDown={keys}>
      <header className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line bg-white px-4 py-2.5">
        <Link href={back} className="btn btn-sm">{t('Done', 'হয়েছে')}</Link>
        <h1 className="!text-lg">{title}</h1>
        {top}
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <SaveState />
          <button className="btn btn-sm !px-2.5" disabled={!h.past.length} onClick={() => step({ type: 'undo' })} aria-label={t('Undo', 'আগের অবস্থায়')} title={t('Undo', 'আগের অবস্থায়')}><Icon size={18} d="M7 4L3 8l4 4M3 8h8a5 5 0 0 1 0 10H8" /></button>
          <button className="btn btn-sm !px-2.5" disabled={!h.next.length} onClick={() => step({ type: 'redo' })} aria-label={t('Redo', 'আবার করুন')} title={t('Redo', 'আবার করুন')}><Icon size={18} d="M13 4l4 4-4 4M17 8H9a5 5 0 0 0 0 10h3" /></button>
          {tools?.({ doc, flush, restart })}
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto lg:flex-row lg:overflow-hidden">
        <aside className="order-2 flex shrink-0 flex-col gap-4 border-line bg-white p-4 lg:order-1 lg:w-64 lg:overflow-y-auto lg:border-r">
          <Choice label={t('Panel', 'প্যানেল')} hideLabel small value={tab} onChange={setTab} options={[{ value: 'parts', label: t('Parts', 'অংশ') }, { value: 'colours', label: t('Colours, font', 'রং ও ফন্ট') }]} />
          {tab === 'parts' ? (
            <>
              <AddPart onAdd={add} w={shown.w} h={shown.h} />
              <PartsList parts={parts} fields={fields} picked={picked} onPick={setPicked} onShow={(id, on) => change(id, { hidden: !on })} changed={one ? new Set(Object.keys(doc.patches?.[side] ?? {})) : undefined} />
            </>
          ) : <ColoursPanel design={shown} onColour={colour} onFont={one ? undefined : font => step({ type: 'set', doc: { ...doc, design: { ...doc.design, font } } })} />}
        </aside>

        <main ref={frame} tabIndex={0} aria-label={t('Card. Click a part, then drag it or use the arrow keys.', 'কার্ড। কোনো অংশে ক্লিক করে টেনে বা তীর চিহ্ন দিয়ে সরান।')} className="order-1 flex min-w-0 shrink-0 flex-col !outline-none lg:order-2 lg:min-h-0 lg:flex-1" onPointerDown={() => setPicked(null)}>
          <div className="flex flex-wrap items-center justify-center gap-3 px-4 pt-4" onPointerDown={e => e.stopPropagation()}>
            <Choice label={t('Side', 'পাশ')} hideLabel small value={side} onChange={s => { setSide(s); setPicked(null); }} options={[{ value: 'front', label: t('Front', 'সামনে') }, { value: 'back', label: t('Back', 'পেছনে') }]} />
            <Choice label={t('Preview language', 'নমুনার ভাষা')} hideLabel small value={lang} onChange={setLang} options={[{ value: 'en', label: 'English' }, { value: 'bn', label: 'বাংলা' }, { value: 'both', label: t('Both', 'দুটোই') }]} />
            <label className="flex items-center gap-2"><span className="hint">{t('Zoom', 'জুম')}</span><input type="range" min={0.6} max={2.6} step={0.05} value={zoom} onChange={e => setZoom(+e.target.value)} /></label>
            <Tick label={t('Print edges', 'প্রিন্টের কিনারা')} checked={edges} onChange={setEdges} />
          </div>
          <div className="flex min-h-0 flex-1 overflow-auto p-6">
            <div className="relative m-auto shrink-0" style={{ width: `calc(${shown.w > shown.h ? 'min(46rem, 88vw)' : 'min(24.5rem, 80vw, (100dvh - 11rem) * ' + (shown.w / shown.h).toFixed(3) + ')'} * ${zoom})` }}>
              {edges && <CardSvg layers={layers} w={shown.w} h={shown.h} bleed={bleed} className="pointer-events-none absolute opacity-35" style={{ left: `${(-bleed / shown.w) * 100}%`, top: `${(-bleed / shown.h) * 100}%`, width: `${((shown.w + 2 * bleed) / shown.w) * 100}%` }} />}
              <div ref={svg} className="relative touch-none shadow-[0_4px_24px_rgb(7_44_84/0.25)]" onPointerDown={e => { e.stopPropagation(); down(e); }} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
                <CardSvg layers={layers} w={shown.w} h={shown.h} className="block w-full cursor-default bg-white">
                  {edges && <rect x={3} y={3} width={shown.w - 6} height={shown.h - 6} fill="none" stroke="#ed1e79" strokeWidth={0.18} strokeDasharray="1 0.8" pointerEvents="none" />}
                  {guides.x !== undefined && <path d={`M${guides.x} 0V${shown.h}`} stroke="#ed1e79" strokeWidth={0.15} />}
                  {guides.y !== undefined && <path d={`M0 ${guides.y}H${shown.w}`} stroke="#ed1e79" strokeWidth={0.15} />}
                  {part && box && !part.hidden && (
                    <g transform={part.rotate ? `rotate(${part.rotate} ${box.x + box.w / 2} ${box.y + box.h / 2})` : undefined}>
                      <rect x={box.x} y={box.y} width={box.w} height={box.h} fill="none" stroke="#fff" strokeWidth={0.7 / zoom} pointerEvents="none" />
                      <rect x={box.x} y={box.y} width={box.w} height={box.h} fill="none" stroke="var(--sky)" strokeWidth={0.34 / zoom} pointerEvents="none" />
                      {!part.rotate && HANDLES.map(([hx, hy]) => (
                        <rect key={`${hx}-${hy}`} x={box.x + box.w * hx - handle / 2} y={box.y + box.h * hy - handle / 2} width={handle} height={handle} rx={handle * 0.25} fill="#fff" stroke="var(--sky)" strokeWidth={0.3 / zoom}
                          style={{ cursor: hx === 0.5 ? 'ns-resize' : hy === 0.5 ? 'ew-resize' : hx === hy ? 'nwse-resize' : 'nesw-resize' }} onPointerDown={e => down(e, hx, hy)} onPointerMove={move} onPointerUp={up} />
                      ))}
                    </g>
                  )}
                </CardSvg>
              </div>
            </div>
          </div>
        </main>

        <aside className="order-3 shrink-0 border-line bg-white p-4 lg:w-80 lg:overflow-y-auto lg:border-l">
          {part ? <Properties key={part.id} part={part} one={one} design={shown} data={shownData} fields={fields} onChange={(p, mark) => change(part.id, p, mark)} onRemove={() => remove(part.id)} onOrder={one ? undefined : by => reorder(part.id, by)} onCopy={() => add({ ...part, x: part.x + 2, y: part.y + 2, bleed: undefined })} />
            : <p className="hint">{t('Click a part of the card to change its text, size or colour. Drag it to move it.', 'কার্ডের কোনো অংশে ক্লিক করে লেখা, মাপ বা রং বদলান। টেনে সরানোও যায়।')}</p>}
        </aside>
      </div>
    </div>
  );
}
export type { Doc, Layer };
