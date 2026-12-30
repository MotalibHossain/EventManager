import { canvasFont } from './fonts';
import { contain, loadPicture } from './images';
import type { Layer, Op } from './types';

type Ctx = CanvasRenderingContext2D;

export function drawText(ctx: Ctx, op: Extract<Op, { k: 'text' }>) {
  // Set the font large and scale down: browsers refuse or round very small font sizes.
  const z = op.size / 100;
  ctx.save();
  ctx.translate(op.x, op.y);
  ctx.scale(z, z);
  ctx.font = canvasFont(op.font, op.weight, op.width, 100);
  ctx.fillStyle = op.fill;
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = op.anchor === 'middle' ? 'center' : op.anchor === 'end' ? 'right' : 'left';
  if (op.track) ctx.letterSpacing = op.track * 100 + 'px';
  ctx.fillText(op.s, 0, 0);
  ctx.restore();
}

/** Draw one side of a card as a picture. `dpi` 600 is what good printers use; 300 is plenty for sharing. */
export async function drawCard(layers: Layer[], size: { w: number; h: number }, dpi: number, bleed = 0) {
  const z = dpi / 25.4;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round((size.w + 2 * bleed) * z);
  canvas.height = Math.round((size.h + 2 * bleed) * z);
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingQuality = 'high';
  ctx.scale(z, z);
  ctx.translate(bleed, bleed);
  ctx.lineCap = ctx.lineJoin = 'round';

  for (const l of layers) {
    ctx.save();
    ctx.globalAlpha = l.opacity;
    if (l.rotate) {
      const [cx, cy] = [l.box.x + l.box.w / 2, l.box.y + l.box.h / 2];
      ctx.translate(cx, cy); ctx.rotate((l.rotate * Math.PI) / 180); ctx.translate(-cx, -cy);
    }
    for (const op of l.ops) {
      if (op.k === 'text') { drawText(ctx, op); continue; }
      ctx.save();
      if (op.clip) ctx.clip(new Path2D(op.clip));
      if (op.k === 'image') {
        const { bitmap } = await loadPicture(op.src);
        const b = op.fit ? contain(op, bitmap.width, bitmap.height) : op;
        ctx.drawImage(bitmap, b.x, b.y, b.w, b.h);
      } else {
        const p = new Path2D(op.d);
        if (op.fill) {
          if (typeof op.fill === 'string') ctx.fillStyle = op.fill;
          else {
            const g = ctx.createLinearGradient(op.fill.x1, op.fill.y1, op.fill.x2, op.fill.y2);
            op.fill.stops.forEach(([at, c]) => g.addColorStop(at, c));
            ctx.fillStyle = g;
          }
          ctx.fill(p);
        }
        if (op.stroke) { ctx.strokeStyle = op.stroke; ctx.lineWidth = op.sw ?? 0.3; ctx.setLineDash(op.dash ?? []); ctx.stroke(p); }
      }
      ctx.restore();
    }
    ctx.restore();
  }
  return canvas;
}

const crcTable = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc = (b: Uint8Array) => { let c = 0xffffffff; for (const v of b) c = crcTable[(c ^ v) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };

/** The picture's bytes, at once. `toBlob` waits until the browser is idle, which is a second for every picture when the tab is not on screen. */
export function bytesOf(canvas: HTMLCanvasElement, type: 'png' | 'jpg', quality = 0.96) {
  const url = canvas.toDataURL(type === 'png' ? 'image/png' : 'image/jpeg', quality), raw = atob(url.slice(url.indexOf(',') + 1)), b = new Uint8Array(raw.length);
  if (!raw.length) throw new Error('The picture could not be made');
  for (let i = 0; i < raw.length; i++) b[i] = raw.charCodeAt(i);
  return b;
}

/** Save a canvas with its real printing size written in the file, so it opens at the right size in Word or Photoshop. */
export function toFile(canvas: HTMLCanvasElement, type: 'png' | 'jpg', dpi: number) {
  const b = bytesOf(canvas, type);
  if (type === 'jpg') {
    if (b[6] === 0x4a && b[7] === 0x46) { b[13] = 1; b[14] = b[16] = dpi >> 8; b[15] = b[17] = dpi & 255; }
    return b;
  }
  const chunk = new Uint8Array(21), v = new DataView(chunk.buffer), ppm = Math.round(dpi / 0.0254);
  v.setUint32(0, 9); chunk.set([0x70, 0x48, 0x59, 0x73], 4); v.setUint32(8, ppm); v.setUint32(12, ppm); chunk[16] = 1;
  v.setUint32(17, crc(chunk.subarray(4, 17)));
  const out = new Uint8Array(b.length + 21);
  out.set(b.subarray(0, 33)); out.set(chunk, 33); out.set(b.subarray(33), 54);
  return out;
}
