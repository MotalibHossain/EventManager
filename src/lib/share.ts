import { drawCard, toFile } from '@/cards/canvas';
import { loadCardFonts } from '@/cards/fonts';
import { layoutSide } from '@/cards/layout';
import { Pdf } from '@/cards/pdf';
import type { CardData, Design } from '@/cards/types';

type Size = { w: number; h: number };
/** The picture at 1080 dots for a post, and sharp enough to print for a page. */
export async function pictureFile(design: Design, data: CardData, size: Size, name: string) {
  await loadCardFonts();
  const dpi = size.w > 150 ? 200 : 254, canvas = await drawCard(layoutSide(design, 'front', data, size), size, dpi);
  return new File([toFile(canvas, 'png', dpi) as BlobPart], `${name}.png`, { type: 'image/png' });
}
/** The same as a page with real text and shapes. */
export async function pdfFile(design: Design, data: CardData, size: Size, name: string) {
  await loadCardFonts();
  const pdf = new Pdf(name), id = await pdf.stamp(layoutSide(design, 'front', data, size), size);
  pdf.page(size.w, size.h, [{ id, x: 0, y: 0 }]);
  return new File([await pdf.finish()], `${name}.pdf`, { type: 'application/pdf' });
}
