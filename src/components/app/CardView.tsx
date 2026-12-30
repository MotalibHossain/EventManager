import { Link } from '@/client/router';
import { useEffect } from 'react';
import type { Person } from '@/lib/types';
import { useApp } from './app';
import { PersonFace, useEvent } from './event';
import { useMaker } from './maker';
import { StatusTag } from './status';
import { Dialog, Icon, Menu, MenuItem } from './ui';

/** One card, both sides, with everything that can be done with it. The arrows go through the list as it is shown. */
export function CardView({ id, list, onGo, onClose, onEdit, onPrint, onCongrats }: { id: string; list: Person[]; onGo: (id: string) => void; onClose: () => void; onEdit: (p: Person) => void; onPrint: (p: Person) => void; onCongrats: (p: Person) => void }) {
  const { t, say, lang } = useApp(), { event, people, designFor } = useEvent(), { work, generate, single } = useMaker();
  const p = people.find(x => x.id === id), at = list.findIndex(x => x.id === id), n = list.length;
  useEffect(() => {
    const key = (e: KeyboardEvent) => { const by = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (by && n > 1 && at >= 0 && !(e.target instanceof HTMLInputElement)) onGo(list[(at + by + n) % n].id); };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, [list, at, n, onGo]);
  if (!p) return null;
  const design = designFor(p), wide = design.w > design.h, pass = event.data.passTypes.find(x => x.id === p.data.pass);
  return (
    <Dialog size="l" flush onClose={onClose} title={say({ en: p.data.name || p.data.name_bn || '', bn: p.data.name_bn || p.data.name || '' }) || t('No name', 'নাম নেই')}
      sub={<span className="flex flex-wrap items-center gap-x-3 gap-y-1"><span className="tabular-nums">{t(`SL ${String(p.sl).padStart(2, '0')}`, `ক্রম ${String(p.sl).padStart(2, '0')}`)}</span><span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full" style={{ background: pass?.color ?? '#999' }} />{say(pass?.label)}</span><StatusTag p={p} /></span>}
      foot={<>
        <button className="btn" onClick={() => onEdit(p)}><Icon name="edit" size={18} />{t('Edit details', 'তথ্য সম্পাদনা')}</button>
        <Link className="btn sm:mr-auto" href={`/events/${event.id}/edit?person=${p.id}`}><Icon name="palette" size={19} />{t('Edit card', 'কার্ড সম্পাদনা')}</Link>
        <Menu up className="btn" label={<><Icon name="download" size={19} />{t('Download', 'ডাউনলোড')}</>}>
          <MenuItem icon="photo" disabled={!!work} onClick={() => single(p, 'picture')}>{t('Picture with both sides', 'দুই পাশসহ একটি ছবি')}</MenuItem>
          <MenuItem icon="sheet" disabled={!!work} onClick={() => single(p, 'pdf')}>{t('PDF, front and back', 'PDF, সামনে ও পেছনে')}</MenuItem>
          <hr className="my-1.5 border-line" /><MenuItem icon="award" onClick={() => onCongrats(p)}>{t('Congratulations picture', 'অভিনন্দনের ছবি')}</MenuItem>
        </Menu>
        {p.madeAt || p.printedAt ? <button className="btn btn-main" onClick={() => onPrint(p)}><Icon name="print" size={19} />{t('Print', 'প্রিন্ট')}</button> : <button className="btn btn-main" disabled={!!work} onClick={() => generate([p])}><Icon name="card" size={19} />{t('Generate card', 'কার্ড তৈরি করুন')}</button>}
      </>}>
      <div className="flex items-center gap-1 bg-ground px-2 py-6 sm:gap-3 sm:px-4" key={lang}>
        <button className="btn btn-icon btn-bare" aria-label={t('Previous person', 'আগের জন')} title={t('Previous person', 'আগের জন')} disabled={n < 2 || at < 0} onClick={() => onGo(list[(at - 1 + n) % n].id)}><Icon name="left" size={26} /></button>
        <div className="flex min-w-0 flex-1 flex-col items-center gap-4">
          <div className={`flex w-full flex-wrap justify-center gap-5 ${wide ? 'flex-col items-center' : ''}`}>
            {(['front', 'back'] as const).map(s => (
              <PersonFace key={s} person={p} side={s} label={s === 'front' ? t('Front', 'সামনে') : t('Back', 'পেছনে')} className="shadow-[0_3px_14px_rgb(7_44_84/0.28)]" style={{ width: wide ? 'min(100%, 25rem, calc((100dvh - 19rem) * 0.78))' : 'min(100%, 18.5rem, max(12rem, calc((100dvh - 17rem) * 0.62)))' }} />
            ))}
          </div>
          {n > 1 && at >= 0 && <p className="hint tabular-nums">{t(`${at + 1} of ${n}`, `${n} জনের মধ্যে ${at + 1}`)}</p>}
        </div>
        <button className="btn btn-icon btn-bare" aria-label={t('Next person', 'পরের জন')} title={t('Next person', 'পরের জন')} disabled={n < 2 || at < 0} onClick={() => onGo(list[(at + 1) % n].id)}><Icon name="right" size={26} /></button>
      </div>
    </Dialog>
  );
}
