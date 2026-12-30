import { useCallback, useState } from 'react';
import { CONGRATS, type Shape } from '@/cards/posters';
import type { Bi, Lang } from '@/cards/types';
import { posterData } from '@/lib/poster-data';
import { bi, say as sayIn } from '@/lib/text';
import type { Person } from '@/lib/types';
import { useApp } from './app';
import { useEvent, useOrigin } from './event';
import { ShareWindow } from './Share';
import { BiField } from './ui';

const HEADING = bi('Congratulations', 'অভিনন্দন');
/** What people are congratulated for most often. Each fills in both languages. */
const REASONS: [Bi, Bi][] = [
  [bi('Award', 'পুরস্কার'), bi("on receiving the President's Rover Scout Award", 'প্রেসিডেন্টস রোভার স্কাউট অ্যাওয়ার্ড অর্জন করায়')],
  [bi('New job', 'নতুন চাকরি'), bi('on the new job', 'নতুন কর্মস্থলে যোগদান করায়')],
  [bi('Committee', 'কমিটি'), bi('on being elected to the committee', 'কমিটিতে নির্বাচিত হওয়ায়')],
  [bi('Result', 'ফলাফল'), bi('on the excellent result', 'কৃতিত্বপূর্ণ ফলাফল অর্জন করায়')],
];
const SQUARE: Shape[] = [{ id: 'square', label: bi('Square', 'বর্গাকার'), w: 108, h: 108 }];

/** A picture that congratulates one person, with the photo from the list. */
export function Congrats({ person, onClose }: { person: Person; onClose: () => void }) {
  const { t, say } = useApp(), { event, settings } = useEvent(), e = event.data, origin = useOrigin(), [reason, setReason] = useState<Bi>(REASONS[0][1]), [look, setLook] = useState(CONGRATS[0].id);
  const name = (l: Lang) => (l === 'bn' ? person.data.name_bn || person.data.name : person.data.name || person.data.name_bn) || '';
  const make = useCallback((l: Lang) => posterData(e, settings, settings.publicUrl || origin, l, { heading: HEADING, reason, person }), [e, settings, origin, reason, person]);
  const text = (l: Lang) => (l === 'bn' ? `*অভিনন্দন ${name(l)}!*\n${sayIn(reason, l)}${sayIn(reason, l) ? ' ' : ''}আপনাকে আন্তরিক অভিনন্দন।\n${sayIn(e.org, l)}` : `*Congratulations, ${name(l)}*${sayIn(reason, l) ? `\n${sayIn(reason, l)}!` : '!'}\n${sayIn(e.org, l)}`);
  return (
    <ShareWindow title={t('Congratulations picture', 'অভিনন্দনের ছবি')} name={`${say(HEADING)} - ${say(bi(name('en'), name('bn')))}`} looks={CONGRATS} shapes={SQUARE} look={look} onLook={setLook} make={make} text={text} onClose={onClose}>
      <div className="flex flex-col gap-2.5">
        <BiField label={t('What for', 'কী কারণে')} value={reason} onChange={setReason} />
        <div className="flex flex-wrap gap-1.5">{REASONS.map(([label, r]) => <button key={label.en} type="button" className="chip !min-h-8 !px-3 text-[0.94rem]" aria-pressed={r.en === reason.en} onClick={() => setReason(r)}>{say(label)}</button>)}</div>
        {!person.photo && <p className="hint">{t('Add a photo of this person first. It then fills the frame.', 'আগে এই ব্যক্তির ছবি যোগ করুন। ছবিটি ফ্রেমে বসে যাবে।')}</p>}
      </div>
    </ShareWindow>
  );
}
