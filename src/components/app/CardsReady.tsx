import { useEffect, useRef, useState } from 'react';
import type { Side } from '@/cards/types';
import { nameOf } from '@/lib/invite';
import type { Person } from '@/lib/types';
import { useApp } from './app';
import { PersonFace, useEvent, WhenSeen } from './event';
import { useMaker } from './maker';
import { statusOf } from './status';
import { Choice, Dialog, Icon } from './ui';

/**
 * What happens after "Generate cards": the cards appear one after the other, and when they are finished this window says so and
 * offers what comes next. `make` are the people whose cards are still to be made; with none, it only shows the finished cards.
 */
export function CardsReady({ people: given, make, onClose, onOut, onView, onNoPhoto }: { people: Person[]; make: Person[]; onClose: () => void; onOut: (people: Person[], start: 'print' | 'save') => void; onView: (id: string) => void; onNoPhoto: () => void }) {
  const { t, say, lang } = useApp(), { event, people, designFor } = useEvent(), { work, stop, generate } = useMaker();
  const [state, setState] = useState<'making' | 'ready' | 'stopped'>(make.length ? 'making' : 'ready'), [side, setSide] = useState<Side>('front'), [lost, setLost] = useState<string[]>([]), begun = useRef(false);
  const begin = async () => { setState('making'); const r = await generate(make, true); setLost(r?.lost ?? []); setState(r ? 'ready' : 'stopped'); };
  useEffect(() => { if (make.length && !begun.current) { begun.current = true; begin(); } }, []);

  const ids = new Set(given.map(p => p.id)), now = people.filter(p => ids.has(p.id)), making = state === 'making', order = new Map(make.map((p, i) => [p.id, i])), none = now.filter(p => !p.photo).length, n = now.length;
  // While they are being made, a card shows as soon as its turn has come.
  const seen = (p: Person) => { const at = order.get(p.id); return !making || at === undefined || at < (work?.done ?? 0); };
  return (
    <Dialog size="xl" flush onClose={() => { stop(); onClose(); }}
      title={making ? t('Making the cards…', 'কার্ড তৈরি হচ্ছে…') : state === 'stopped' ? t('The cards are not finished', 'কার্ড তৈরি শেষ হয়নি') : (
        <span className="flex items-center gap-2.5"><span className="grid size-7 shrink-0 place-items-center rounded-full bg-green-wash text-green"><Icon name="check" size={17} /></span>{n === 1 ? t('The card is ready', 'কার্ডটি তৈরি') : t(`${n} cards are ready`, `${n}টি কার্ড তৈরি`)}</span>
      )}
      sub={making ? undefined : say(event.data.title)}
      foot={making ? <><p className="mr-auto tabular-nums" role="status">{t(`${work?.done ?? 0} of ${make.length}`, `${make.length}টির মধ্যে ${work?.done ?? 0}`)}</p><button className="btn" onClick={stop}>{t('Stop', 'থামান')}</button></>
        : state === 'stopped' ? <><button className="btn" onClick={onClose}>{t('Close', 'বন্ধ করুন')}</button><button className="btn btn-main" onClick={begin}>{t('Try again', 'আবার চেষ্টা করুন')}</button></>
        : <>
            <button className="btn btn-bare sm:mr-auto" onClick={onClose}>{t('Back to the list', 'তালিকায় ফিরুন')}</button>
            <button className="btn" onClick={() => onOut(now, 'save')}><Icon name="download" />{t('Download', 'ডাউনলোড')}</button>
            <button className="btn btn-main" onClick={() => onOut(now, 'print')}><Icon name="print" />{n === 1 ? t('Print the card', 'কার্ড প্রিন্ট করুন') : t(`Print ${n} cards`, `${n}টি কার্ড প্রিন্ট করুন`)}</button>
          </>}>
      <div className="flex min-h-full flex-col bg-ground">
      <div className="sticky top-0 z-10 h-1 shrink-0 bg-line" aria-hidden><div className={`h-full transition-[width] duration-200 ${making ? 'bg-aqua' : state === 'ready' ? 'bg-green' : 'bg-red'}`} style={{ width: `${making ? ((work?.done ?? 0) / Math.max(1, make.length)) * 100 : 100}%` }} /></div>
      <div className="flex flex-col gap-3.5 px-4 py-4 sm:min-h-[min(34rem,calc(100dvh-13rem))] sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
          <p className="text-soft">{making ? t('Each card is laid out and its photo is checked.', 'প্রতিটি কার্ড সাজানো হচ্ছে আর ছবি যাচাই হচ্ছে।') : t('Click a card to see both sides, or to change it.', 'দুই পিঠ দেখতে বা বদলাতে কার্ডে ক্লিক করুন।')}</p>
          <Choice small hideLabel label={t('Side of the cards', 'কার্ডের দিক')} value={side} onChange={setSide} options={[{ value: 'front', label: t('Front', 'সামনে') }, { value: 'back', label: t('Back', 'পেছনে') }]} />
        </div>
        {!making && (lost.length > 0 || none > 0) && (
          <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1 rounded-lg bg-amber-wash px-3.5 py-2 font-medium text-amber"><Icon name="warn" size={17} />{lost.length ? t(`Photos could not be loaded for: ${lost.join(', ')}`, `যাদের ছবি লোড হয়নি: ${lost.join(', ')}`) : t(`${none} people have no photo yet.`, `${none} জনের ছবি এখনো নেই।`)}{none > 0 && <button className="font-bold underline underline-offset-4 hover:no-underline" onClick={onNoPhoto}>{t('Show who', 'কারা, দেখুন')}</button>}</p>
        )}
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-[repeat(auto-fill,minmax(9.6rem,1fr))] sm:gap-4">
          {now.map(p => {
            const d = designFor(p), wide = d.w > d.h, name = nameOf(p, lang) || t('No name', 'নাম নেই');
            return (
              <li key={p.id} className="flex flex-col gap-1.5">
                <button className="grid aspect-[4/5] place-items-center rounded-lg p-1 hover:bg-blue-tint" disabled={making} onClick={() => onView(p.id)} aria-label={t(`View the card of ${name}`, `${name}-এর কার্ড দেখুন`)}>
                  {seen(p) ? <WhenSeen className="card-in grid size-full place-items-center"><PersonFace person={p} side={side} thumb className={`shadow-[0_2px_8px_rgb(7_44_84/0.24)] ${wide ? 'w-full' : 'h-full'}`} /></WhenSeen> : <span className={`rounded-lg border-2 border-dashed border-edge ${wide ? 'aspect-[8/5] w-full' : 'aspect-[5/8] h-full'}`} />}
                </button>
                <span className="truncate text-center text-[0.9rem] font-semibold">{name}</span>
                {statusOf(p) === 'printed' && <span className="hint -mt-1.5 text-center text-[0.84rem]">{t('Printed', 'প্রিন্ট হয়েছে')}</span>}
              </li>
            );
          })}
        </ul>
      </div>
      </div>
    </Dialog>
  );
}
