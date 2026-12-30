import type { Bi, Photo } from '@/cards/types';

const blobOf = (c: HTMLCanvasElement, type: string, q?: number) => new Promise<Blob>((ok, no) => c.toBlob(b => (b ? ok(b) : no(new Error('picture'))), type, q));

function draw(src: CanvasImageSource, w: number, h: number, white: boolean) {
  const c = Object.assign(document.createElement('canvas'), { width: Math.round(w), height: Math.round(h) }), x = c.getContext('2d', { willReadFrequently: !white })!;
  x.imageSmoothingQuality = 'high';
  if (white) { x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); }
  x.drawImage(src, 0, 0, c.width, c.height);
  return c;
}

async function send(file: Blob, thumb: Blob, w: number, h: number): Promise<Photo> {
  const form = new FormData();
  form.set('file', file); form.set('thumb', thumb); form.set('width', String(w)); form.set('height', String(h));
  const r = await fetch('/api/files', { method: 'POST', headers: { 'x-em': '1' }, body: form }).catch(() => null), answer = await r?.json().catch(() => null) as (Photo & { ok?: false; error?: Bi }) | null;
  // The server says why, for example that the room for pictures is full. No answer at all means that the connection broke.
  if (!answer?.id) throw Object.assign(new Error('upload'), { status: r?.status ?? 0, say: answer?.error ?? { en: 'The picture did not arrive. Check the internet and try again.', bn: 'ছবিটি পৌঁছায়নি। ইন্টারনেট দেখে আবার চেষ্টা করুন।' } });
  return answer;
}

/** The number of the server's answer, 0 without any answer, and undefined when the picture could not even be opened. */
export const statusOfError = (e: unknown) => (e as { status?: number }).status;
const wait = (ms: number) => new Promise(done => setTimeout(done, ms));
/** Does something again when the connection broke or the server had a short trouble. Only for what may happen twice. */
export async function steady<T>(work: () => Promise<T>, worth: (e: unknown) => boolean = () => true): Promise<T> {
  for (let tries = 1; ; tries++) try { return await work(); } catch (e) { if (tries > 3 || !worth(e)) throw e; await wait(800 * 2 ** tries); }
}

/** What the server said when it did not take a picture. Empty when the picture itself was the trouble. */
export const reason = (e: unknown, say: (b: Bi | undefined) => string) => say((e as { say?: Bi }).say);

/**
 * Shrink a photo and save it. 840 x 1050 dots print sharply (over 500 dots per inch) on the largest photo of a card,
 * and keep each photo near 120 KB, so thousands fit in the free database. A receipt is kept larger, to stay readable.
 */
export async function uploadPhoto(file: Blob, receipt = false): Promise<Photo> {
  const b = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const z = Math.min(1, (receipt ? 1200 : 840) / b.width, (receipt ? 1600 : 1050) / b.height), w = Math.round(b.width * z), h = Math.round(b.height * z), s = Math.min(1, 260 / b.width);
  const picture = await blobOf(draw(b, w, h, true), 'image/jpeg', receipt ? 0.72 : 0.85), thumb = await blobOf(draw(b, b.width * s, b.height * s, true), 'image/jpeg', 0.8);
  b.close();
  return steady(() => send(picture, thumb, w, h), e => { const n = statusOfError(e) ?? 0; return n === 0 || n === 429 || n >= 500; });
}

/** Save a logo with its transparent background. */
export async function uploadLogo(file: Blob): Promise<Photo> {
  const b = await createImageBitmap(file), z = Math.min(1, 900 / Math.max(b.width, b.height));
  const c = draw(b, b.width * z, b.height * z, false), s = Math.min(1, 240 / Math.max(b.width, b.height));
  return send(await blobOf(c, 'image/png'), await blobOf(draw(b, b.width * s, b.height * s, false), 'image/png'), c.width, c.height);
}

/**
 * How bright the paper is around each dot. A photo is rarely lit evenly, so this is measured in small squares
 * (paper is the light tone most of a square has) and blended between them.
 */
function paperTone(grey: Uint8ClampedArray, w: number, h: number) {
  const cell = Math.max(12, Math.round(Math.max(w, h) / 24)), gw = Math.ceil(w / cell), gh = Math.ceil(h / cell), grid = new Float32Array(gw * gh);
  for (let gy = 0; gy < gh; gy++) for (let gx = 0; gx < gw; gx++) {
    const tones = new Uint32Array(256), [right, bottom] = [Math.min(w, (gx + 1) * cell), Math.min(h, (gy + 1) * cell)], enough = (right - gx * cell) * (bottom - gy * cell) * 0.3;
    for (let y = gy * cell; y < bottom; y++) for (let x = gx * cell; x < right; x++) tones[grey[y * w + x]]++;
    let tone = 255;
    for (let seen = tones[255]; tone > 0 && seen < enough; seen += tones[tone]) tone--;
    grid[gy * gw + gx] = tone;
  }
  const at = (x: number, y: number) => grid[Math.min(gh - 1, Math.max(0, y)) * gw + Math.min(gw - 1, Math.max(0, x))];
  return (x: number, y: number) => {
    const fx = x / cell - 0.5, fy = y / cell - 0.5, ix = Math.floor(fx), iy = Math.floor(fy), u = fx - ix, v = fy - iy;
    return (at(ix, iy) * (1 - u) + at(ix + 1, iy) * u) * (1 - v) + (at(ix, iy + 1) * (1 - u) + at(ix + 1, iy + 1) * u) * v;
  };
}

/** Turn a photo of a signature on paper into clean ink on nothing: the paper is removed and the empty edges are cut off. */
export async function inkOf(file: Blob): Promise<HTMLCanvasElement> {
  const b = await createImageBitmap(file, { imageOrientation: 'from-image' }), z = Math.min(1.5, 1400 / b.width);
  const c = draw(b, b.width * z, b.height * z, false), x = c.getContext('2d')!, img = x.getImageData(0, 0, c.width, c.height), p = img.data;
  const grey = new Uint8ClampedArray(p.length / 4);
  let clear = 0;
  for (let i = 0; i < grey.length; i++) { if (p[i * 4 + 3] < 128) clear++; grey[i] = p[i * 4] * 0.3 + p[i * 4 + 1] * 0.59 + p[i * 4 + 2] * 0.11; }
  // A picture that already has a clear background is kept as it is.
  if (clear < grey.length / 40) {
    const paper = paperTone(grey, c.width, c.height);
    for (let y = 0, i = 0; y < c.height; y++) for (let q = 0; q < c.width; q++, i++) { const tone = paper(q, y); p[i * 4 + 3] = Math.max(0, Math.min(255, ((tone * 0.86 - grey[i]) / (tone * 0.36)) * 255)); }
  }
  let left = c.width, top = c.height, right = 0, bottom = 0;
  for (let y = 0; y < c.height; y++) for (let q = 0; q < c.width; q++) if (p[(y * c.width + q) * 4 + 3] > 60) { left = Math.min(left, q); right = Math.max(right, q); top = Math.min(top, y); bottom = Math.max(bottom, y); }
  if (right <= left || bottom <= top) throw new Error('empty');
  x.putImageData(img, 0, 0);
  const [w, h] = [right - left + 1, bottom - top + 1], cut = Object.assign(document.createElement('canvas'), { width: w, height: h });
  cut.getContext('2d')!.drawImage(c, left, top, w, h, 0, 0, w, h);
  b.close();
  return cut;
}

export async function uploadSignature(file: Blob): Promise<Photo> {
  const c = await inkOf(file), s = Math.min(1, 260 / c.width);
  return send(await blobOf(c, 'image/png'), await blobOf(draw(c, c.width * s, c.height * s, false), 'image/png'), c.width, c.height);
}

/** Save a file to the Downloads folder. */
export function download(name: string, file: Blob) {
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30_000);
}

/** A name that every computer accepts as a file name. Bangla letters are fine. */
export const fileName = (s: string) => s.normalize('NFC').replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().replace(/\.+$/, '').slice(0, 80) || 'card';
