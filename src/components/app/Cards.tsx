import { Link } from '@/client/router';
import { useMemo, useState } from 'react';
import { BUILTIN } from '@/cards/designs';
import { kindFor, KINDS, SORTS } from '@/cards/kinds';
import type { CardLang, Design } from '@/cards/types';
import { samplePerson } from '@/lib/card-data';
import { CARD_SIZES } from '@/lib/defaults';
import { inUnit, type Unit } from '@/lib/measure';
import { digits } from '@/lib/text';
import { useApp } from './app';
import { Face, isEdited, useEvent, WhenSeen } from './event';
import { statusOf } from './status';
import { Choice, Fold, Icon, Measure, Select } from './ui';

/** The designs sorted by kind of event. The committee's own designs get a group of their own. */
export function useGroups(designs: Design[]) {
  const { t, say } = useApp(), own = designs.filter(d => !BUILTIN.some(b => b.id === d.id));
  const groups = [{ value: '', label: t(`All (${designs.length})`, `সব (${designs.length})`), list: designs }, ...[...SORTS, ...KINDS].map(k => ({ value: k.id, label: say(k.label), list: k.designs.map(id => designs.find(d => d.id === id)).filter(d => !!d) })), ...(own.length ? [{ value: 'own', label: t(`Our own (${own.length})`, `নিজেদের (${own.length})`), list: own }] : [])];
  return groups;
}

export const Groups = ({ groups, value, onChange }: { groups: { value: string; label: string }[]; value: string; onChange: (v: string) => void }) => {
  const { t } = useApp();
  return <div role="group" aria-label={t('Kind of card', 'কার্ডের ধরন')} className="flex flex-wrap gap-2">{groups.map(g => <button key={g.value} className="chip" aria-pressed={g.value === value} onClick={() => onChange(g.value)}>{g.label}</button>)}</div>;
};

/** Choose the design for this event. The one in use stays in sight on the left and changes at once. */
export function Cards() {
  const { t, say, note } = useApp(), { event, joining: people, designs, design, change, pickDesign, dataFor, sizeFor } = useEvent(), e = event.data, groups = useGroups(designs);
  const [kind, setKind] = useState(() => kindFor(e.title)?.id ?? ''), group = groups.find(g => g.value === kind) ?? groups[0];
  // The designs are shown on somebody who will really wear one: the first person with a photo, or the first at all.
  const model = useMemo(() => people.find(p => p.photo && !isEdited(p)) ?? people.find(p => !isEdited(p)) ?? samplePerson(e), [people, e]);
  const data = useMemo(() => dataFor(model), [dataFor, model]), wide = design.w > design.h, now = sizeFor(design), left = people.filter(p => statusOf(p) === 'none').length;
  const pick = async (d: Design) => { await pickDesign(d.id); note(t(`${d.name.en} is now on every card of this event`, `এই অনুষ্ঠানের সব কার্ডে এখন “${say(d.name)}”`)); };

  return (
    <main className="mx-auto grid max-w-[92rem] gap-x-10 gap-y-8 px-4 pt-6 pb-16 sm:px-6 lg:grid-cols-[23rem_1fr] lg:items-start">
      <section aria-label={t('Design in use', 'ব্যবহৃত নকশা')} className="panel flex flex-col gap-4 p-5 lg:sticky lg:top-4">
        <div className="flex items-center justify-between gap-3"><h2>{say(design.name)}</h2><span className="tag bg-blue text-white">{t('In use', 'ব্যবহৃত')}</span></div>
        <div className={`flex justify-center gap-3.5 rounded-xl bg-ground p-4 ${wide ? 'flex-col items-center' : ''}`}>{(['front', 'back'] as const).map(s => <Face key={s} design={design} data={data} size={now} side={s} label={s === 'front' ? t('Front', 'সামনে') : t('Back', 'পেছনে')} className={`shadow-[0_2px_10px_rgb(7_44_84/0.25)] ${wide ? 'w-full max-w-[17rem]' : 'min-w-0 flex-1'}`} />)}</div>
        <Choice label={t('Card language', 'কার্ডের ভাষা')} small value={e.lang} onChange={v => change({ lang: v as CardLang })} options={[{ value: 'en', label: 'English' }, { value: 'bn', label: 'বাংলা' }, { value: 'both', label: t('Both', 'দুটোই') }]} />
        <Link className="btn" href={`/events/${event.id}/edit`}><Icon name="edit" size={18} />{t('Edit this design', 'এই নকশা সম্পাদনা')}</Link>
        <Fold title={t('Size and clip', 'মাপ ও ক্লিপ')} hint={sizeText(now, e.size.unit ?? 'mm', t)} className="-my-1">
          <CardSizes wide={wide} />
          <Select label={t('Space for a punched slot', 'ক্লিপের ছিদ্রের জায়গা')} value={String(e.top)} onChange={v => change({ top: +v })} options={[{ value: '0', label: t('None, I use a holder', 'লাগবে না, হোল্ডার আছে') }, { value: '7', label: e.size.unit === 'in' ? t('Keep 0.28 inch free on top', 'উপরে ০.২৮ ইঞ্চি ফাঁকা') : t('Keep 7 mm free on top', 'উপরে ৭ মিমি ফাঁকা') }]} />
        </Fold>
        {people.length > 0 && <Link className="btn btn-main" href={`/events/${event.id}?cards=${left ? 'make' : 'show'}`}><Icon name={left ? 'card' : 'view'} />{left ? t(`Generate ${left} cards`, `${left}টি কার্ড তৈরি করুন`) : t(`See the ${people.length} cards`, `${people.length}টি কার্ড দেখুন`)}</Link>}
        <Link className={`btn ${people.length ? '' : 'btn-main'}`} href={`/events/${event.id}`}><Icon name="people" />{t('Back to People', 'নামের তালিকায় ফিরুন')}</Link>
      </section>

      <section aria-label={t('All designs', 'সব নকশা')} className="flex min-w-0 flex-col gap-5">
        <h2>{t('Choose a design', 'নকশা বেছে নিন')}</h2>
        <Groups groups={groups} value={group.value} onChange={setKind} />
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(13.5rem,1fr))] gap-4">
          {group.list.map(d => <DesignTile key={d.id} d={d} on={d.id === design.id} data={data} size={sizeFor(d)} onPick={() => pick(d)} />)}
        </ul>
      </section>
    </main>
  );
}

const sizeText = (s: { w: number; h: number }, unit: Unit, t: (en: string, bn: string) => string) => { const n = digits(`${inUnit(s.w, unit, unit === 'in' ? 2 : 1)} × ${inUnit(s.h, unit, unit === 'in' ? 2 : 1)}`); return unit === 'in' ? t(`${n.en} inch`, `${n.bn} ইঞ্চি`) : t(`${n.en} mm`, `${n.bn} মিমি`); };

/** The usual sizes and one of your own, in millimetres or inches. */
function CardSizes({ wide }: { wide: boolean }) {
  const { t, say } = useApp(), { event, change } = useEvent(), s = event.data.size, unit = s.unit ?? 'mm', [fresh, setFresh] = useState(false);
  const own = s.id === 'own' || !CARD_SIZES.some(x => x.w === s.w && x.h === s.h), put = (p: Partial<typeof s>) => change({ size: { ...s, ...p } });
  const tile = (on: boolean) => `flex min-h-14 items-center gap-2.5 rounded-xl border px-3 py-2 text-left leading-tight ${on ? 'border-blue bg-blue-wash ring-1 ring-blue' : 'border-edge bg-white hover:border-blue'}`;
  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between gap-3"><span className="label">{t('Card size', 'কার্ডের মাপ')}</span>
        <Choice small hideLabel label={t('Measure in', 'মাপের একক')} value={unit} onChange={u => put({ unit: u })} options={[{ value: 'mm', label: t('mm', 'মিমি') }, { value: 'in', label: t('Inch', 'ইঞ্চি') }]} /></div>
      <div role="group" aria-label={t('Card size', 'কার্ডের মাপ')} className="grid grid-cols-2 gap-2">
        {CARD_SIZES.map(x => { const on = !own && x.w === s.w && x.h === s.h; return (
          <button key={x.id} type="button" aria-pressed={on} className={tile(on)} onClick={() => { setFresh(false); change({ size: { id: x.id, w: x.w, h: x.h, r: x.r, unit } }); }}>
            <span className={`shrink-0 rounded-[2px] border-2 ${on ? 'border-blue' : 'border-edge'}`} style={{ width: (wide ? x.h : x.w) / 5, height: (wide ? x.w : x.h) / 5 }} aria-hidden />
            <span className="min-w-0"><span className="block font-semibold">{say(x.name)}</span><span className="hint block text-[0.84rem] tabular-nums">{sizeText(wide ? { w: x.h, h: x.w } : x, unit, t)}</span></span>
          </button>); })}
        <button type="button" aria-pressed={own} className={`col-span-2 ${tile(own)}`} onClick={() => { if (!own) { setFresh(true); put({ id: 'own' }); } }}>
          <Icon name="edit" size={20} className={own ? 'text-blue' : 'text-soft'} /><span><span className="block font-semibold">{t('Custom size', 'নিজের মাপ')}</span><span className="hint block text-[0.84rem]">{t('Type any width and height you like', 'যেকোনো প্রস্থ ও উচ্চতা লিখুন')}</span></span>
        </button>
      </div>
      {own && (
        <div className="flex flex-col gap-2 rounded-xl bg-ground p-3">
          <div className="grid grid-cols-2 gap-2.5">
            <Measure key={`w${unit}`} autoFocus={fresh} label={t('Width', 'প্রস্থ')} unit={unit} min={30} max={300} value={s.w} onChange={w => put({ id: 'own', w })} />
            <Measure key={`h${unit}`} label={t('Height', 'উচ্চতা')} unit={unit} min={30} max={300} value={s.h} onChange={h => put({ id: 'own', h })} />
            <Measure key={`r${unit}`} label={t('Rounded corner', 'গোল কোণা')} unit={unit} min={0} max={Math.min(s.w, s.h) / 2} value={s.r} onChange={r => put({ id: 'own', r })} />
          </div>
          {s.w !== s.h && s.w > s.h !== wide && <p className="hint">{wide ? t('This design lies sideways, so the longer side becomes the width.', 'এই নকশা আড়াআড়ি, তাই লম্বা দিকটি প্রস্থ হয়।') : t('This design stands upright, so the shorter side becomes the width.', 'এই নকশা খাড়া, তাই ছোট দিকটি প্রস্থ হয়।')}</p>}
        </div>
      )}
    </div>
  );
}

/** A design with both its sides, to choose from. */
export function DesignTile({ d, on, data, size, onPick, children }: { d: Design; on?: boolean; data: React.ComponentProps<typeof Face>['data']; size: React.ComponentProps<typeof Face>['size']; onPick?: () => void; children?: React.ReactNode }) {
  const { t, say } = useApp(), wide = d.w > d.h;
  return (
    <li className={`relative flex flex-col gap-3 rounded-[0.9rem] border p-3.5 ${on ? 'border-blue bg-blue-wash ring-2 ring-blue/40' : 'border-line bg-white'} ${onPick && !on ? 'hover:border-blue hover:shadow-[0_4px_16px_rgb(7_44_84/0.12)]' : ''}`}>
      <WhenSeen className="grid aspect-[5/4] w-full place-items-center">
        <div className={`flex size-full items-center justify-center gap-2.5 ${wide ? 'flex-col' : ''}`}>{(['front', 'back'] as const).map(s => <Face key={s} design={d} data={data} size={size} side={s} thumb className={`shadow-[0_1px_4px_rgb(7_44_84/0.28)] ${wide ? 'h-[47%]' : 'h-full max-w-[48%]'}`} />)}</div>
      </WhenSeen>
      <div>
        <div className="flex items-center justify-between gap-2"><strong className="leading-snug">{onPick ? <button className="rounded text-left after:absolute after:inset-0 after:rounded-[0.9rem]" aria-pressed={on} aria-label={t(`Use ${d.name.en}`, `${say(d.name)} ব্যবহার করুন`)} onClick={onPick}>{say(d.name)}</button> : say(d.name)}</strong>{on && <span className="tag shrink-0 bg-blue text-white">{t('In use', 'ব্যবহৃত')}</span>}</div>
        <p className="hint mt-0.5 leading-snug">{say(d.note)}</p>
      </div>
      {children}
    </li>
  );
}
