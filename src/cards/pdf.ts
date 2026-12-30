import { zlibSync } from 'fflate';
import { drawText } from './canvas';
import { FONTS } from './fonts';
import { contain, loadPicture } from './images';
import { measure } from './layout';
import { rgb } from '@/lib/ink';
import { parsePath, type Seg } from './path';
import type { FontId, Gradient, Layer, Op } from './types';

// A small PDF writer for print. Shapes stay vector and text is turned into outlines with HarfBuzz, so Bangla joins
// correctly, no font is missing at the print shop, and every edge is as sharp as the printer allows.

const MM = 72 / 25.4;
const f = (v: number) => { const s = v.toFixed(3); return s.includes('.') ? s.replace(/\.?0+$/, '') || '0' : s; };
const color = (hex: string) => rgb(hex).map(v => f(v / 255)).join(' ');
const bytes = (s: string) => { const b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b; };

// ---- Text to outlines ----

type Hb = typeof import('harfbuzzjs');
type HbFont = InstanceType<Hb['Font']>;
let hb: Promise<Hb> | null = null, tries = 0;
const faces = new Map<string, Promise<{ font: HbFont; upem: number; glyphs: Map<number, Seg[]>; words: Map<string, Glyph[]> }>>();

function loadHb() {
  // With the full address, the browser fetches the file as it is. After a failed try some browsers want a new address.
  const url = `${location.origin}/vendor/harfbuzz/index.mjs${tries ? `?${tries}` : ''}`;
  return (hb ??= (import(/* turbopackIgnore: true */ url) as Promise<Hb>).catch(e => { hb = null; tries++; throw e; }));
}

function loadFace(font: FontId, weight: number, width: number) {
  const key = `${font}-${weight}-${width}`;
  let p = faces.get(key);
  if (!p) {
    p = (async () => {
      const lib = await loadHb();
      const res = await fetch(`/fonts/${FONTS[font].file(weight)}.ttf`);
      if (!res.ok) throw new Error('A print font could not be loaded');
      const face = new lib.Face(new lib.Blob(await res.arrayBuffer()));
      const out = new lib.Font(face);
      if (FONTS[font].variable) out.setVariations([new lib.Variation('wght', weight), ...(font === 'anek' ? [new lib.Variation('wdth', width)] : [])]);
      return { font: out, upem: face.upem, glyphs: new Map(), words: new Map() };
    })();
    p.catch(() => faces.delete(key));
    faces.set(key, p);
  }
  return p;
}

type Glyph = { id: number; cluster: number; ax: number; ay: number; dx: number; dy: number };

/** Browsers set a line word by word and each script by its own rules. In one go, Bangla after an English word would be joined as if it were English. */
const pieces = (s: string) => s.split(/( )/).flatMap(w => w.match(/[^A-Za-z\u0980-\u09ff]*(?:[A-Za-z][^\u0980-\u09ff]*|[\u0980-\u09ff][^A-Za-z]*|$)/g) ?? []).filter(Boolean);

/** Outline of a text as PDF drawing commands, or null when the font lacks a letter. */
async function outline(op: Extract<Op, { k: 'text' }>) {
  const lib = await loadHb(), { font, upem, glyphs, words } = await loadFace(op.font, op.weight, op.width), run: Glyph[] = [];
  let at = 0;
  for (const s of pieces(op.s)) {
    let word = words.get(s);
    if (!word) {
      const buffer = new lib.Buffer();
      buffer.addText(s);
      buffer.guessSegmentProperties();
      lib.shape(font, buffer);
      words.set(s, (word = buffer.getGlyphInfosAndPositions().map(g => ({ id: g.codepoint, cluster: g.cluster, ax: g.xAdvance ?? 0, ay: g.yAdvance ?? 0, dx: g.xOffset ?? 0, dy: g.yOffset ?? 0 }))));
    }
    for (const g of word) run.push({ ...g, cluster: g.cluster + at });
    at += s.length;
  }
  if (run.some(g => g.id === 0)) return null;
  // Texts were fitted to the widths this browser gave them. What is left of a difference goes into the spaces.
  const spaces = run.filter(g => op.s[g.cluster] === ' ');
  const off = spaces.length ? (measure(op.s, op) * upem - run.reduce((sum, g) => sum + g.ax, 0)) / spaces.length : 0;
  if (Math.abs(off) < upem * 0.2) for (const g of spaces) g.ax += off;

  const z = op.size / upem, track = op.track * upem;
  let total = 0;
  run.forEach((g, i) => { total += g.ax + (run[i + 1]?.cluster !== g.cluster ? track : 0); });
  let x = op.anchor === 'middle' ? -total / 2 : op.anchor === 'end' ? -total : 0, y = 0, out = '';
  run.forEach((g, i) => {
    let path = glyphs.get(g.id);
    if (!path) glyphs.set(g.id, (path = parsePath(font.glyphToPath(g.id))));
    const [ox, oy] = [x + g.dx, y + g.dy];
    out += pathOps(path, (px, py) => [op.x + (px + ox) * z, op.y - (py + oy) * z]);
    x += g.ax + (run[i + 1]?.cluster !== g.cluster ? track : 0);
    y += g.ay;
  });
  return out;
}

const same = (x: number, y: number): [number, number] => [x, y];
/** Path to PDF commands. PDF has no quadratic curves, so those become cubic ones. */
function pathOps(segs: Seg[], m: (x: number, y: number) => [number, number] = same) {
  let out = '', cx = 0, cy = 0;
  for (const { c, p } of segs) {
    if (c === 'Z') { out += 'h\n'; continue; }
    let q = p;
    if (c === 'Q') q = [cx + (2 / 3) * (p[0] - cx), cy + (2 / 3) * (p[1] - cy), p[2] + (2 / 3) * (p[0] - p[2]), p[3] + (2 / 3) * (p[1] - p[3]), p[2], p[3]];
    const pts: string[] = [];
    for (let i = 0; i < q.length; i += 2) pts.push(...m(q[i], q[i + 1]).map(f));
    out += pts.join(' ') + (c === 'M' ? ' m\n' : c === 'L' ? ' l\n' : ' c\n');
    [cx, cy] = q.slice(-2);
  }
  return out;
}

// ---- The file ----

export class Pdf {
  private parts: Uint8Array[] = [];
  private offsets: number[] = [];
  private length = 0;
  private pages: number[] = [];
  private pictures = new Map<string, Promise<{ id: number; w: number; h: number }>>();
  private clear = new Map<number, number>();
  private readonly tree: number;

  constructor(private title: string) {
    this.push(bytes('%PDF-1.7\n%\xe2\xe3\xcf\xd3\n'));
    this.tree = this.reserve();
  }

  private push(b: Uint8Array) { this.parts.push(b); this.length += b.length; }
  private reserve() { this.offsets.push(0); return this.offsets.length; }
  private write(id: number, dict: string, stream?: Uint8Array) {
    this.offsets[id - 1] = this.length;
    this.push(bytes(`${id} 0 obj\n${stream ? dict.replace(/>>$/, `/Length ${stream.length}>>`) : dict}\n`));
    if (stream) { this.push(bytes('stream\n')); this.push(stream); this.push(bytes('\nendstream\n')); }
    this.push(bytes('endobj\n'));
    return id;
  }
  private add(dict: string, stream?: Uint8Array) { return this.write(this.reserve(), dict, stream); }
  private flate(dict: string, data: Uint8Array) { return this.add(dict.replace(/>>$/, '/Filter/FlateDecode>>'), zlibSync(data, { level: 6 })); }

  private picture(src: string) {
    let p = this.pictures.get(src);
    if (!p) this.pictures.set(src, (p = loadPicture(src).then(async ({ bitmap, blob }) => {
      const { width: w, height: h } = bitmap, head = `<</Type/XObject/Subtype/Image/Width ${w}/Height ${h}/ColorSpace/DeviceRGB/BitsPerComponent 8`;
      // A photo is already a JPEG, so its own bytes go in untouched.
      if (blob.type === 'image/jpeg') return { id: this.add(`${head}/Filter/DCTDecode>>`, new Uint8Array(await blob.arrayBuffer())), w, h };
      const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), x = c.getContext('2d')!;
      x.drawImage(bitmap, 0, 0);
      const px = x.getImageData(0, 0, w, h).data, colors = new Uint8Array(w * h * 3), alpha = new Uint8Array(w * h);
      for (let i = 0; i < w * h; i++) { colors.set(px.subarray(i * 4, i * 4 + 3), i * 3); alpha[i] = px[i * 4 + 3]; }
      const mask = this.flate(`<</Type/XObject/Subtype/Image/Width ${w}/Height ${h}/ColorSpace/DeviceGray/BitsPerComponent 8>>`, alpha);
      return { id: this.flate(`${head}/SMask ${mask} 0 R>>`, colors), w, h };
    })));
    return p;
  }

  private opacity(v: number) {
    const key = Math.round(v * 100);
    if (!this.clear.has(key)) this.clear.set(key, this.add(`<</Type/ExtGState/ca ${v}/CA ${v}>>`));
    return this.clear.get(key)!;
  }

  private shading(g: Gradient) {
    const piece = (a: string, b: string) => `<</FunctionType 2/Domain[0 1]/C0[${color(a)}]/C1[${color(b)}]/N 1>>`, s = g.stops;
    const fn = s.length === 2 ? piece(s[0][1], s[1][1]) : `<</FunctionType 3/Domain[0 1]/Functions[${s.slice(1).map((x, i) => piece(s[i][1], x[1])).join('')}]/Bounds[${s.slice(1, -1).map(x => x[0]).join(' ')}]/Encode[${s.slice(1).map(() => '0 1').join(' ')}]>>`;
    return this.add(`<</ShadingType 2/ColorSpace/DeviceRGB/Coords[${[g.x1, g.y1, g.x2, g.y2].map(f).join(' ')}]/Function ${fn}/Extend[true true]>>`);
  }

  /** A text in a letter the print font does not have, drawn by the browser at 900 dots per inch instead. */
  private textPicture(op: Extract<Op, { k: 'text' }>) {
    const z = 36, w = Math.ceil((op.s.length + 2) * op.size * 1.2 * z), h = Math.ceil(op.size * 2.4 * z);
    const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), x = c.getContext('2d')!;
    x.scale(z, z);
    const left = op.anchor === 'middle' ? w / z / 2 : op.anchor === 'end' ? w / z - op.size : op.size, base = op.size * 1.6;
    drawText(x, { ...op, x: left, y: base, fill: '#000' });
    const px = x.getImageData(0, 0, w, h).data, alpha = new Uint8Array(w * h);
    for (let i = 0; i < alpha.length; i++) alpha[i] = px[i * 4 + 3];
    const mask = this.flate(`<</Type/XObject/Subtype/Image/Width ${w}/Height ${h}/ColorSpace/DeviceGray/BitsPerComponent 8>>`, alpha);
    const id = this.flate(`<</Type/XObject/Subtype/Image/Width 1/Height 1/ColorSpace/DeviceRGB/BitsPerComponent 8/SMask ${mask} 0 R>>`, new Uint8Array(rgb(op.fill)));
    return { id, x: op.x - left, y: op.y - base, w: w / z, h: h / z };
  }

  /** Turn a drawing into a reusable stamp, so the same back is stored once however often it is printed. */
  async stamp(layers: Layer[], size: { w: number; h: number }, bleed = 0) {
    const use = { XObject: new Map<number, string>(), Shading: new Map<number, string>(), ExtGState: new Map<number, string>() };
    const name = (kind: keyof typeof use, id: number) => { const m = use[kind]; if (!m.has(id)) m.set(id, kind[0] + id); return '/' + m.get(id); };
    let s = '1 J 1 j\n';
    for (const l of layers) {
      s += 'q\n';
      if (l.opacity < 1) s += name('ExtGState', this.opacity(l.opacity)) + ' gs\n';
      if (l.rotate) {
        const a = (l.rotate * Math.PI) / 180, [c, n] = [Math.cos(a), Math.sin(a)], [cx, cy] = [l.box.x + l.box.w / 2, l.box.y + l.box.h / 2];
        s += [c, n, -n, c, cx - cx * c + cy * n, cy - cx * n - cy * c].map(v => v.toFixed(6)).join(' ') + ' cm\n';
      }
      for (const op of l.ops) {
        if (op.k === 'text') {
          const d = await outline(op);
          if (d) s += `${color(op.fill)} rg\n${d}f\n`;
          else { const p = this.textPicture(op); s += `q ${f(p.w)} 0 0 ${f(-p.h)} ${f(p.x)} ${f(p.y + p.h)} cm ${name('XObject', p.id)} Do Q\n`; }
          continue;
        }
        const clip = op.clip ? pathOps(parsePath(op.clip)) + 'W n\n' : '';
        if (op.k === 'image') {
          const p = await this.picture(op.src), b = op.fit ? contain(op, p.w, p.h) : op;
          s += `q\n${clip}${f(b.w)} 0 0 ${f(-b.h)} ${f(b.x)} ${f(b.y + b.h)} cm ${name('XObject', p.id)} Do\nQ\n`;
          continue;
        }
        const d = pathOps(parsePath(op.d));
        if (clip) s += 'q\n' + clip;
        if (typeof op.fill === 'string') s += `${color(op.fill)} rg\n${d}f\n`;
        else if (op.fill) s += `q\n${d}W n\n${name('Shading', this.shading(op.fill))} sh\nQ\n`;
        if (op.stroke) s += `${color(op.stroke)} RG ${f(op.sw ?? 0.3)} w [${(op.dash ?? []).map(f).join(' ')}] 0 d\n${d}S\n`;
        if (clip) s += 'Q\n';
      }
      s += 'Q\n';
    }
    const res = Object.entries(use).filter(([, m]) => m.size).map(([k, m]) => `/${k}<<${[...m].map(([id, n]) => `/${n} ${id} 0 R`).join('')}>>`).join('');
    return this.flate(`<</Type/XObject/Subtype/Form/BBox[${[-bleed, -bleed, size.w + bleed, size.h + bleed].map(f).join(' ')}]/Resources<<${res}>>>>`, bytes(s));
  }

  /** Add a page of stamps. Positions are millimetres from the top left; `turn` rotates the whole page by half. */
  page(w: number, h: number, stamps: { id: number; x: number; y: number }[], turn = false) {
    const ids = [...new Set(stamps.map(s => s.id))];
    const base = turn ? [-MM, 0, 0, MM, w * MM, 0] : [MM, 0, 0, -MM, 0, h * MM];
    const s = base.map(f).join(' ') + ' cm\n' + stamps.map(p => `q 1 0 0 1 ${f(p.x)} ${f(p.y)} cm /X${p.id} Do Q\n`).join('');
    const body = this.flate('<<>>', bytes(s));
    this.pages.push(this.add(`<</Type/Page/Parent ${this.tree} 0 R/MediaBox[0 0 ${f(w * MM)} ${f(h * MM)}]/Contents ${body} 0 R/Resources<</XObject<<${ids.map(id => `/X${id} ${id} 0 R`).join('')}>>>>>>`));
  }

  finish(duplex?: 'long' | 'short') {
    this.write(this.tree, `<</Type/Pages/Count ${this.pages.length}/Kids[${this.pages.map(p => p + ' 0 R').join(' ')}]>>`);
    // Ask the print window for real size and the right two-sided setting, so nobody has to remember them.
    const prefs = `/ViewerPreferences<</PrintScaling/None${duplex ? `/Duplex/${duplex === 'long' ? 'DuplexFlipLongEdge' : 'DuplexFlipShortEdge'}` : ''}>>`;
    const root = this.add(`<</Type/Catalog/Pages ${this.tree} 0 R${prefs}>>`);
    const name = [...this.title].map(c => c.charCodeAt(0).toString(16).padStart(4, '0')).join('');
    const info = this.add(`<</Title<feff${name}>/Producer(EventManager)>>`);
    const at = this.length, n = this.offsets.length + 1;
    this.push(bytes(`xref\n0 ${n}\n0000000000 65535 f \n${this.offsets.map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<</Size ${n}/Root ${root} 0 R/Info ${info} 0 R>>\nstartxref\n${at}\n%%EOF`));
    return new Blob(this.parts as BlobPart[], { type: 'application/pdf' });
  }
}
