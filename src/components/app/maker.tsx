import { zipSync } from 'fflate';
import { useCallback, useRef, useState, useSyncExternalStore } from 'react';
import { noLine, stampPeople } from '@/client/api';
import { drawCard, toFile } from '@/cards/canvas';
import { imageUrl } from '@/cards/CardSvg';
import { loadCardFonts } from '@/cards/fonts';
import { clearPictures } from '@/cards/images';
import { layoutSide } from '@/cards/layout';
import { sheetPdf } from '@/cards/sheet';
import type { PrintSettings } from '@/cards/types';
import { breathe } from '@/lib/breathe';
import { download, fileName } from '@/lib/photos';
import type { Person } from '@/lib/types';
import { useApp } from './app';
import { useEvent } from './event';

export type Work = { text: string; done: number; total: number };
type FolderPicker = { showDirectoryPicker?: (o: object) => Promise<FileSystemDirectoryHandle> };
/** Chrome and Edge can write straight into a folder; other browsers get a ZIP file. */
export const useFolders = () => useSyncExternalStore(() => () => {}, () => 'showDirectoryPicker' in window, () => false);

export type Files = { pictures: boolean; sheet: boolean; dpi: number; type: 'png' | 'jpg'; sides: PrintSettings['sides'] };

/** Everything that turns people into cards: checking them, pictures, print files and folders. */
export function useMaker() {
  const { t, say, save, note, waiting } = useApp(), { event, designFor, dataFor, sizeFor, putPeople } = useEvent(), print = event.data.print;
  const [work, setWork] = useState<Work | null>(null), stopper = useRef<AbortController | null>(null), name = fileName(say(event.data.title) || 'cards');

  const run = useCallback(async (job: (signal: AbortSignal) => Promise<void>) => {
    const signal = (stopper.current = new AbortController()).signal;
    waiting(true);
    try { await loadCardFonts(); await job(signal); return true; }
    catch (x) {
      if (!signal.aborted && (x as Error).name !== 'AbortError') { console.error(x); note(noLine(x) ? t('This stopped halfway because the connection broke. Try again.', 'সংযোগ কেটে যাওয়ায় মাঝপথে থেমে গেছে। আবার চেষ্টা করুন।') : t(`This stopped halfway: ${(x as Error).message}`, `মাঝপথে থেমে গেছে: ${(x as Error).message}`), { bad: true }); }
      return false;
    } finally { setWork(null); clearPictures(); waiting(false); }
  }, [note, t, waiting]);

  const both = useCallback((p: Person) => { const d = designFor(p), data = dataFor(p), size = sizeFor(d); return { size, front: layoutSide(d, 'front', data, size), back: layoutSide(d, 'back', data, size) }; }, [designFor, dataFor, sizeFor]);
  const label = (p: Person) => fileName([String(p.sl).padStart(3, '0'), p.data.member_id, p.data.name || p.data.name_bn].filter(Boolean).join(' '));
  const stamp = async (list: Person[]) => { const fresh = list.filter(p => !p.madeAt).map(p => p.id); if (!fresh.length) return true; const done = await save(stampPeople(event.id, fresh, 'made')); if (done) putPeople(done); return Boolean(done); };

  /** Lay out every card once and fetch every photo, so anything that would fail does so now and not at the printer. */
  const generate = async (list: Person[], quiet = false): Promise<{ lost: string[] } | null> => { let done = null; await run(async signal => {
    const lost: string[] = [], text = t('Making cards', 'কার্ড তৈরি হচ্ছে');
    setWork({ text, done: 0, total: list.length });
    for (const [i, p] of list.entries()) {
      signal.throwIfAborted();
      both(p);
      if (p.photo && !(await fetch(imageUrl(p.photo.id, true)).then(r => r.ok, () => false))) lost.push(p.data.name || p.data.name_bn);
      if (i % 3 === 2 || i === list.length - 1) { setWork({ text, done: i + 1, total: list.length }); await breathe(); }
    }
    if (!(await stamp(list))) return;
    done = { lost };
    if (quiet) return;
    const none = list.filter(p => !p.photo).length;
    if (lost.length) note(t(`Photos could not be loaded for: ${lost.join(', ')}`, `যাদের ছবি লোড হয়নি: ${lost.join(', ')}`), { bad: true });
    else note(t(`${list.length} cards are ready${none ? `. ${none} have no photo` : ''}`, `${list.length}টি কার্ড তৈরি${none ? `। ${none} জনের ছবি নেই` : ''}`));
  }); return done; };

  const sheets = (list: Person[], s: PrintSettings, signal: AbortSignal, text: string) => sheetPdf(name, list.length, i => { const c = both(list[i]); return { front: c.front, back: c.back, backKey: JSON.stringify(c.back) }; }, both(list[0]).size, s,
    { front: t('Front', 'সামনে'), back: t('Back', 'পেছনে'), ruler: t('Print at 100%. This line must measure 50 mm.', '১০০% মাপে প্রিন্ট করুন। এই রেখা ঠিক ৫০ মিমি হবে।') }, done => setWork({ text, done, total: list.length }), signal);

  /** The sheets for the printer, opened in a new tab or saved. Cards in one list must lie the same way. */
  const printFile = (list: Person[], open: boolean) => run(async signal => {
    // The window is opened by the click itself, otherwise the browser would block it as a pop-up.
    const tab = open ? window.open('', '_blank') : null;
    if (tab) tab.document.title = name;
    try {
      const { file } = await sheets(list, print, signal, t('Preparing the print file', 'প্রিন্ট ফাইল তৈরি হচ্ছে'));
      if (tab) tab.location.href = URL.createObjectURL(file); else download(`${list.length === 1 ? label(list[0]) : name}.pdf`, file);
      await stamp(list);
    } catch (x) { tab?.close(); throw x; }
  });

  /** One card as a file to send to its owner: a picture with both sides, or a PDF with a page for each side. */
  const single = (p: Person, as: 'picture' | 'pdf') => run(async signal => {
    if (as === 'pdf') { const { file } = await sheets([p], { ...print, paper: 'card', sides: 'both', order: 'pairs', bleed: 0, gap: 0, margin: 0, marks: 'none', shiftX: 0, shiftY: 0, punch: false }, signal, t('Preparing the card', 'কার্ড তৈরি হচ্ছে')); download(`${label(p)}.pdf`, file); }
    else {
      const c = both(p), [front, back] = [await drawCard(c.front, c.size, 300), await drawCard(c.back, c.size, 300)], gap = 60, side = c.size.w < c.size.h, r = ((c.size.r ?? 3) / 25.4) * 300;
      const out = Object.assign(document.createElement('canvas'), side ? { width: front.width * 2 + gap * 3, height: front.height + gap * 2 } : { width: front.width + gap * 2, height: front.height * 2 + gap * 3 }), x = out.getContext('2d')!;
      x.fillStyle = '#d5e5ee'; x.fillRect(0, 0, out.width, out.height);
      for (const [i, face] of [front, back].entries()) {
        const [left, top] = side ? [gap + i * (front.width + gap), gap] : [gap, gap + i * (front.height + gap)];
        x.save(); x.beginPath(); x.roundRect(left, top, face.width, face.height, r); x.clip(); x.drawImage(face, left, top); x.restore();
      }
      download(`${label(p)}.png`, new Blob([toFile(out, 'png', 300) as BlobPart], { type: 'image/png' }));
    }
    if (await stamp([p])) note(t('Saved in Downloads', 'Downloads ফোল্ডারে রাখা হয়েছে'));
  });

  /** All cards as separate files, straight into a folder or as one ZIP file. */
  const exportTo = (list: Person[], where: 'folder' | 'zip', o: Files) => run(async signal => {
    const pick = (window as unknown as FolderPicker).showDirectoryPicker, folder = where === 'zip' || !pick ? null : await pick.call(window, { mode: 'readwrite', id: 'event-cards' });
    const inside = folder ? await folder.getDirectoryHandle(`${name} - cards`, { create: true }) : null, files: Record<string, [Uint8Array, { level: 0 }]> = {};
    const put = async (file: string, bytes: Uint8Array) => {
      if (!inside) { files[`${name} - cards/${file}`] = [bytes, { level: 0 }]; return; }
      const w = await (await inside.getFileHandle(file, { create: true })).createWritable();
      await w.write(bytes as BufferSource); await w.close();
    };
    if (o.pictures) for (const [i, p] of list.entries()) {
      signal.throwIfAborted();
      setWork({ text: t('Saving cards', 'কার্ড সংরক্ষণ হচ্ছে'), done: i, total: list.length });
      const c = both(p), base = label(p);
      for (const k of o.sides === 'both' ? (['front', 'back'] as const) : [o.sides]) await put(`${base} - ${k}.${o.type}`, toFile(await drawCard(c[k], c.size, o.dpi, 0), o.type, o.dpi));
      await breathe();
    }
    if (o.sheet) {
      // Upright and sideways cards cannot share a sheet, so each kind gets a print file of its own.
      const lies = (p: Person) => { const d = designFor(p); return d.w > d.h; }, up = list.filter(p => !lies(p)), wide = list.filter(lies), text = t('Adding the print file', 'প্রিন্ট ফাইল যোগ হচ্ছে');
      for (const [part, end] of [[up, ''], [wide, up.length ? ' sideways' : '']] as const) if (part.length) await put(`${name} - print${end}.pdf`, new Uint8Array(await (await sheets(part, print, signal, text)).file.arrayBuffer()));
    }
    if (!inside) download(`${name} - cards.zip`, new Blob([zipSync(files) as BlobPart], { type: 'application/zip' }));
    if (await stamp(list)) note(inside ? t(`${list.length} cards saved in “${folder!.name}”`, `${list.length}টি কার্ড “${folder!.name}” ফোল্ডারে রাখা হয়েছে`) : t(`${list.length} cards saved as a ZIP file in Downloads`, `${list.length}টি কার্ড ZIP ফাইলে Downloads-এ রাখা হয়েছে`));
  });

  return { work, stop: () => stopper.current?.abort(), generate, printFile, single, exportTo, label };
}
