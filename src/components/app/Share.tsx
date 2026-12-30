import { useMemo, useState, useSyncExternalStore } from 'react';
import { CardSvg } from '@/cards/CardSvg';
import { layoutSide } from '@/cards/layout';
import { SHAPES } from '@/cards/posters';
import type { CardData, Design, Lang } from '@/cards/types';
import { download, fileName } from '@/lib/photos';
import { pdfFile, pictureFile } from '@/lib/share';
import { useSite } from '@/client/site';
import { useApp } from './app';
import { useCardFonts } from './event';
import { Choice, Dialog, Icon, Select } from './ui';

/** A picture for sharing as it will be sent. */
export function Poster({ design, data, size, className = '', style }: { design: Design; data: CardData; size: { w: number; h: number }; className?: string; style?: React.CSSProperties }) {
  const ready = useCardFonts(), layers = useMemo(() => (ready ? layoutSide(design, 'front', data, size) : []), [ready, design, data, size]);
  return <CardSvg layers={layers} w={size.w} h={size.h} className={`block bg-white ${className}`} style={{ aspectRatio: `${size.w} / ${size.h}`, ...style }} />;
}

const never = () => () => {};
/** Phones can hand a file straight to WhatsApp, Messenger and other apps. */
const canSend = () => { try { return Boolean(navigator.canShare?.({ files: [new File([''], 'a.png', { type: 'image/png' })] })); } catch { return false; } };

/** Choose a look and a size, then send the picture, the page, the text or the link. */
export function ShareWindow({ title, name, looks, look, onLook, shapes = SHAPES, make, text, link, onClose, children, extra }: {
  title: string; name: string; looks: Design[]; look: string; onLook: (id: string) => void; shapes?: typeof SHAPES; make: (lang: Lang) => CardData; text: (lang: Lang) => string; link?: (lang: Lang) => string; onClose: () => void; /** What belongs to this picture only, above the looks. */ children?: React.ReactNode; /** One more way to share, below the looks. */ extra?: React.ReactNode;
}) {
  const { langs } = useSite(), { t, say, lang, note } = useApp(), sends = useSyncExternalStore(never, canSend, () => false);
  const [inLang, setInLang] = useState<Lang>(lang), [shape, setShape] = useState(shapes[0].id), [busy, setBusy] = useState('');
  const size = shapes.find(s => s.id === shape) ?? shapes[0], design = looks.find(d => d.id === look) ?? looks[0], data = useMemo(() => make(inLang), [make, inLang]), file = fileName(name), words = [text(inLang), link?.(inLang)].filter(Boolean).join('\n\n');
  const run = async (what: string, job: () => Promise<unknown>) => {
    setBusy(what);
    try { await job(); } catch (x) { if ((x as Error).name !== 'AbortError') { console.error(x); note(t('This did not work. Try the download instead.', 'এটি হয়নি। বরং ডাউনলোড করে দেখুন।'), { bad: true }); } }
    setBusy('');
  };
  const picture = () => pictureFile(design, data, size, file);
  const send = () => run('send', async () => navigator.share({ files: [await picture()], text: words }));
  const save = () => run('save', async () => { download(`${file}.png`, await picture()); note(t('Saved in Downloads', 'Downloads ফোল্ডারে রাখা হয়েছে')); });
  const page = () => run('pdf', async () => { download(`${file}.pdf`, await pdfFile(design, data, size, file)); note(t('Saved in Downloads', 'Downloads ফোল্ডারে রাখা হয়েছে')); });
  const copyPicture = () => run('copy', async () => { await navigator.clipboard.write([new ClipboardItem({ 'image/png': picture() })]); note(t('Picture copied. Paste it in WhatsApp or Messenger.', 'ছবি কপি হয়েছে। হোয়াটসঅ্যাপ বা মেসেঞ্জারে পেস্ট করুন।')); });
  const copyText = () => run('text', async () => { await navigator.clipboard.writeText(words); note(t('Text copied', 'লেখা কপি হয়েছে')); });
  const small = 'btn btn-sm justify-start';
  return (
    <Dialog size="xl" flush title={title} onClose={onClose}
      foot={<>
        <button className="btn" disabled={!!busy} onClick={page}><Icon name="sheet" size={19} />{busy === 'pdf' ? t('Preparing…', 'তৈরি হচ্ছে…') : 'PDF'}</button>
        <button className={`btn ${sends ? '' : 'btn-main'}`} disabled={!!busy} onClick={save}><Icon name="download" size={19} />{busy === 'save' ? t('Preparing…', 'তৈরি হচ্ছে…') : t('Download picture', 'ছবি ডাউনলোড')}</button>
        {sends && <button className="btn btn-main" disabled={!!busy} onClick={send}><Icon name="share" size={19} />{t('Share picture', 'ছবি পাঠান')}</button>}
      </>}>
      <div className="flex max-lg:flex-col-reverse lg:min-h-0 lg:flex-1">
        <div className="flex shrink-0 flex-col gap-5 px-5 py-5 sm:px-7 lg:w-[22rem] lg:overflow-y-auto lg:border-r lg:border-line">
          {children}
          <div className="flex flex-col gap-2">
            <span className="label">{t('Look', 'চেহারা')}</span>
            <div role="group" aria-label={t('Look', 'চেহারা')} className="grid grid-cols-3 gap-2">
              {looks.map(d => (
                <button key={d.id} type="button" aria-pressed={d === design} onClick={() => onLook(d.id)} className={`flex flex-col gap-1 rounded-lg border-2 p-1 text-center text-[0.86rem] leading-tight font-semibold ${d === design ? 'border-blue bg-blue-wash' : 'border-transparent hover:border-edge'}`}>
                  <Poster design={d} data={data} size={{ w: d.w, h: d.h }} className="w-full rounded shadow-sm" />{say(d.name)}
                </button>
              ))}
            </div>
          </div>
          {extra}
          <div className="flex flex-col gap-2">
            <span className="label">{t('Other ways to send it', 'অন্যভাবে পাঠান')}</span>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" className={small} disabled={!!busy} onClick={copyPicture}><Icon name="photo" size={17} />{t('Copy picture', 'ছবি কপি')}</button>
              <button type="button" className={small} onClick={copyText}><Icon name="copy" size={17} />{t('Copy text', 'লেখা কপি')}</button>
              <a className={small} href={`https://wa.me/?text=${encodeURIComponent(words)}`} target="_blank" rel="noreferrer"><Icon name="whatsapp" size={17} />{t('WhatsApp', 'হোয়াটসঅ্যাপ')}</a>
              <a className={small} href={`mailto:?subject=${encodeURIComponent(name)}&body=${encodeURIComponent(words)}`}><Icon name="mail" size={17} />{t('Email', 'ইমেইল')}</a>
            </div>
          </div>
        </div>
        <div className="flex shrink-0 flex-col bg-ground lg:min-h-0 lg:flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 pt-4 sm:px-6">
            {shapes.length > 1 ? <Choice small hideLabel label={t('Size', 'মাপ')} value={shape} onChange={setShape} options={shapes.map(s => ({ value: s.id, label: say(s.label) }))} /> : <span />}
            {langs.length > 1 && <Select small hideLabel className="w-28" label={t('Language of the picture', 'ছবির ভাষা')} value={inLang} onChange={l => setInLang(l as Lang)} options={[{ value: 'en', label: 'English' }, { value: 'bn', label: 'বাংলা' }]} />}
          </div>
          <div className="grid min-h-0 flex-1 place-items-center px-4 py-5 sm:px-6"><Poster design={design} data={data} size={size} className="shadow-[0_4px_20px_rgb(7_44_84/0.25)]" style={{ width: `min(100%, calc((100dvh - 17.5rem) * ${size.w / size.h}))` }} /></div>
        </div>
      </div>
    </Dialog>
  );
}
