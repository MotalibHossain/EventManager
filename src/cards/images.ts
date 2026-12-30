import { imageUrl } from './CardSvg';

export type Loaded = { bitmap: ImageBitmap; blob: Blob };
const cache = new Map<string, Promise<Loaded>>();

/** Pictures for print, at full size. Kept for the session because a logo is on every card. */
export function loadPicture(src: string) {
  let p = cache.get(src);
  if (!p) {
    p = fetch(imageUrl(src)).then(async r => {
      if (!r.ok) throw new Error(`Picture ${src} could not be loaded`);
      const blob = await r.blob();
      return { blob, bitmap: await createImageBitmap(blob) };
    });
    p.catch(() => cache.delete(src));
    cache.set(src, p);
  }
  return p;
}

/** Free photo memory after a big export; the logo and signatures come back in a moment if needed. */
export function clearPictures() {
  cache.forEach(p => p.then(x => x.bitmap.close()).catch(() => {}));
  cache.clear();
}

/** Fit a picture inside a box without cropping or stretching. */
export function contain(o: { x: number; y: number; w: number; h: number }, iw: number, ih: number) {
  const z = Math.min(o.w / iw, o.h / ih), w = iw * z, h = ih * z;
  return { x: o.x + (o.w - w) / 2, y: o.y + (o.h - h) / 2, w, h };
}
