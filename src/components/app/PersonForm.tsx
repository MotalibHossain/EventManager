import { useEffect, useMemo, useRef, useState } from 'react';
import { knownPeople, savePerson } from '@/client/api';
import { imageUrl } from '@/cards/CardSvg';
import type { Crop, Photo } from '@/cards/types';
import { yearInId } from '@/excel/match';
import { reason, uploadPhoto } from '@/lib/photos';
import { TAKES } from '@/lib/joining';
import { digits, mobile, toLatinDigits } from '@/lib/text';
import type { Field as Detail, Known, Person, PersonData } from '@/lib/types';
import { useApp } from './app';
import { isEdited, useEvent } from './event';
import { Dialog, Field, Fold, Icon, Select, Stepper, TextField } from './ui';

const CENTRE: Crop = { x: 0.5, y: 0.42, z: 1 };
const BLOOD = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
/** Always on the form; everything else waits behind "More details". */
const MAIN = ['name', 'name_bn', 'mobile', 'member_id', 'department', 'year', 'blood'], HALF = 'sm:col-span-6', QUARTER = 'sm:col-span-3', SPAN: Record<string, string> = { mobile: HALF, member_id: HALF, department: `col-span-2 ${HALF}`, year: QUARTER };

/** Some IDs of eight digits carry the passing year in the middle: 26 8 04 123 is 2004. */
const yearOf = (id = '') => { const y = toLatinDigits(id).match(/^\d{3}(\d\d)\d{3}$/)?.[1]; return y && (+y > 60 ? '19' : '20') + y; };

/** Add a person or correct one. Somebody who came to an earlier event is filled in with one click. */
export function PersonForm({ person, onClose, onRemove, onOpen, onView }: { person: Person | null; onClose: () => void; onRemove: (p: Person) => void; onOpen: (p: Person) => void; onView: (p: Person) => void }) {
  const { t, say, lang, save, note } = useApp(), { event, settings, people, putPeople } = useEvent(), e = event.data;
  const blank = useMemo<PersonData>(() => ({ persons: '1', paid: e.fee ? String(e.fee) : '', pass: (e.passTypes.find(p => p.id === 'member') ?? e.passTypes[0])?.id ?? '' }), [e]), start = person?.data ?? blank;
  const [d, setD] = useState<PersonData>(start), [photo, setPhoto] = useState<Photo | null>(person?.photo ?? null), [crop, setCrop] = useState<Crop>(person?.crop ?? CENTRE);
  const [sl, setSl] = useState(person ? String(person.sl) : ''), [busy, setBusy] = useState(false), [known, setKnown] = useState<{ find: string; list: Known[] }>({ find: '', list: [] }), first = useRef<HTMLInputElement>(null);
  // Where the list keeps the name in both languages, the two boxes stand beside each other.
  const twoNames = e.fields.some(f => f.key === 'name_bn');
  const changed = JSON.stringify(d) !== JSON.stringify(start) || photo?.id !== person?.photo?.id;

  const idYears = useMemo(() => yearInId(people.map(p => p.data)), [people]), empty = !(d.name?.trim() || d.name_bn?.trim());
  const set = (k: string, v: string) => setD(old => {
    const next = { ...old, [k]: v };
    // The amount follows the number of persons until someone types a different amount.
    if (k === 'persons' && e.fee && (!old.paid || Number(old.paid) === (Number(old.persons) || 1) * e.fee)) next.paid = String((Number(v) || 1) * e.fee);
    // Whoever does not take part owes nothing. The amount that was only filled in by itself goes, and comes back.
    if (k === 'takesPart' && e.fee && !person) { const usual = String((Number(old.persons) || 1) * e.fee); if (v === 'no' && old.paid === usual) next.paid = ''; else if (v !== 'no' && !old.paid) next.paid = usual; }
    // Where the IDs of this list carry the year, it is filled in, and follows the ID until someone types another year.
    if (k === 'member_id' && idYears && (!old.year || old.year === yearOf(old.member_id))) next.year = yearOf(v) ?? old.year ?? '';
    return next;
  });
  const lists: Record<string, string[]> = { department: settings.departments.map(w => w[lang]), district: settings.districts.map(w => w[lang]) };

  // While a new person is typed in: is it somebody from an earlier event?
  const find = person ? '' : [d.member_id, d.mobile, d.name].find(v => (v ?? '').trim().length >= 3)?.trim() ?? '';
  useEffect(() => {
    if (!find) return;
    let on = true;
    const timer = setTimeout(() => knownPeople(event.id, toLatinDigits(find)).then(r => { if (on) setKnown({ find, list: r.ok ? r.data : [] }); }, () => {}), 350);
    return () => { on = false; clearTimeout(timer); };
  }, [find, event.id]);
  const here = (x: PersonData) => people.find(p => p.id !== person?.id && ((x.member_id && p.data.member_id === toLatinDigits(x.member_id)) || (x.mobile && p.data.mobile && p.data.mobile === mobile(x.mobile))));
  const twin = here(d), offers = find && known.find === find ? known.list.filter(k => !here(k.data) && k.data.member_id !== d.member_id) : [];
  const use = (k: Known) => {
    const own = Object.fromEntries(Object.entries(k.data).filter(([key, v]) => v && !['persons', 'paid', 'pass'].includes(key) && e.fields.some(f => f.key === key)));
    setD(old => ({ ...old, ...own, pass: e.passTypes.some(p => p.id === k.data.pass) ? k.data.pass : old.pass }));
    if (k.photo) { setPhoto(k.photo); setCrop(k.crop ?? CENTRE); }
    setKnown({ find: '', list: [] });
  };

  const submit = async (again: boolean) => {
    if (!(d.name?.trim() || d.name_bn?.trim())) { first.current?.focus(); return; }
    setBusy(true);
    const data = { ...d, mobile: mobile(d.mobile ?? ''), member_id: toLatinDigits((d.member_id ?? '').trim()), persons: toLatinDigits(d.persons ?? '') || '1' };
    const done = await save(savePerson(event.id, person?.id ?? null, { sl: Number(sl) || undefined, data, photo, crop: photo ? crop : null }));
    setBusy(false);
    if (!done) return;
    putPeople([done]);
    const name = say({ en: done.data.name || done.data.name_bn || '', bn: done.data.name_bn || done.data.name || '' });
    if (again) { setD(blank); setPhoto(null); setCrop(CENTRE); setSl(''); first.current?.focus(); note(t(`${name} added`, `${name} যোগ হয়েছে`)); return; }
    note(person ? t(`${name} saved`, `${name}-এর তথ্য সংরক্ষিত`) : t(`${name} added`, `${name} যোগ হয়েছে`), done.data.takesPart === 'no' ? undefined : { action: { label: t('View card', 'কার্ড দেখুন'), run: () => onView(done) } });
    onClose();
  };

  const input = (f: Detail) => {
    const name = f.key === 'name', key = f.key;
    return (
      <Field key={key} label={say(f.label)} className={/^name/.test(key) ? `col-span-2 ${twoNames ? HALF : 'sm:col-span-12'}` : SPAN[key]}>
        {id => (
          <>
            <input id={id} ref={name ? first : undefined} className="input" lang={key === 'name_bn' ? 'bn' : undefined} list={lists[f.key] ? `${id}-list` : undefined} value={d[key] ?? ''} onChange={x => set(key, x.target.value)} autoComplete="off"
              type={f.key === 'email' ? 'email' : 'text'} inputMode={['paid', 'mobile', 'member_id', 'year'].includes(f.key) ? 'numeric' : undefined} autoFocus={name && !person} />
            {lists[f.key] && <datalist id={`${id}-list`}>{lists[f.key].map(v => <option key={v} value={v} />)}</datalist>}
          </>
        )}
      </Field>
    );
  };
  const main = e.fields.filter(f => MAIN.includes(f.key)).sort((a, b) => MAIN.indexOf(a.key) - MAIN.indexOf(b.key)), rest = e.fields.filter(f => !MAIN.includes(f.key) && !['persons', 'paid'].includes(f.key)), label = (k: string) => say(e.fields.find(f => f.key === k)?.label);

  return (
    <Dialog size="l" ask={changed} title={person ? t('Edit person', 'তথ্য সম্পাদনা') : t('Add person', 'একজন যোগ করুন')} onClose={onClose} onSubmit={() => submit(false)}
      foot={<>
        {person ? <button type="button" className="btn btn-bare btn-red mr-auto" onClick={() => onRemove(person)}><Icon name="trash" />{t('Remove', 'মুছুন')}</button> : <button type="button" className="btn sm:mr-auto" disabled={busy || empty} onClick={() => submit(true)}>{t('Save and add another', 'সংরক্ষণ করে আরেকজন')}</button>}
        <button type="button" className="btn" onClick={onClose}>{t('Cancel', 'বাতিল')}</button>
        <button className="btn btn-main" disabled={busy || empty}>{busy ? t('Saving…', 'সংরক্ষণ হচ্ছে…') : t('Save', 'সংরক্ষণ')}</button>
      </>}>
      {twin && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl bg-amber-wash px-3.5 py-2 text-amber"><Icon name="warn" /><p className="min-w-0 flex-1 font-medium">{t(`${twin.data.name || twin.data.name_bn} (SL ${twin.sl}) already has this ID or mobile.`, `${twin.data.name_bn || twin.data.name} (ক্রম ${twin.sl})-এর একই আইডি বা মোবাইল আছে।`)}</p>
          <button type="button" className="btn btn-sm text-ink" onClick={() => onOpen(twin)}>{t('Open that person', 'তাকে খুলুন')}</button></div>
      )}
      {!twin && offers.length > 0 && (
        <div className="flex flex-col gap-1.5 rounded-xl bg-blue-wash p-3">
          <p className="px-0.5 font-semibold text-blue-deep">{t('Known from an earlier event. Select to fill in the details.', 'আগের অনুষ্ঠানে ছিলেন। তথ্য পূরণ করতে বেছে নিন।')}</p>
          {offers.map((k, i) => (
            <button key={i} type="button" className="flex min-h-10 items-center gap-2.5 rounded-lg border border-line bg-white px-2.5 py-1.5 text-left hover:border-blue" onClick={() => use(k)}>
              <span className="grid size-8 shrink-0 place-items-center overflow-hidden rounded-full bg-blue-tint font-semibold text-blue-deep">{k.photo ? <img src={imageUrl(k.photo.id, true)} alt="" className="size-full object-cover object-[50%_25%]" /> : [...(k.data.name || k.data.name_bn || '?')][0]}</span>
              <span className="min-w-0 flex-1 leading-snug"><span className="block font-semibold">{k.data.name || k.data.name_bn}</span><span className="hint">{[k.data.member_id && digits(k.data.member_id)[lang], k.data.department, k.data.year && digits(k.data.year)[lang], say(k.event)].filter(Boolean).join(', ')}</span></span>
              <span className="link">{t('Use', 'নিন')}</span>
            </button>
          ))}
        </div>
      )}

      <div className="grid gap-x-6 gap-y-4 sm:grid-cols-[6.9rem_minmax(0,1fr)]">
        <PhotoPick photo={photo} crop={crop} onCrop={setCrop} onRemove={() => setPhoto(null)} onPick={async f => {
          try { setPhoto(await uploadPhoto(f)); setCrop(CENTRE); } catch (x) { note(reason(x, say) || t('This photo could not be opened. Save it as JPG or PNG first.', 'ছবিটি খোলা যায়নি। আগে JPG বা PNG হিসেবে সেভ করুন।'), { bad: true }); }
        }} />
        <div className="flex min-w-0 flex-col gap-2.5">
          <div className="grid grid-cols-2 content-start gap-x-3 gap-y-3.5 sm:grid-cols-12">
            {main.filter(f => f.key !== 'blood').map(input)}
            <Select className={QUARTER} label={label('blood') || t('Blood group', 'রক্তের গ্রুপ')} value={d.blood ?? ''} onChange={v => set('blood', v)} options={[{ value: '', label: t('Not known', 'জানা নেই') }, ...[...new Set([...BLOOD, d.blood ?? ''])].filter(Boolean).map(b => ({ value: b, label: b }))]} />
            <Select className={`col-span-2 ${HALF}`} label={t('Pass type', 'পাসের ধরন')} value={d.pass ?? ''} onChange={v => set('pass', v)} options={e.passTypes.map(p => ({ value: p.id, label: say(p.label), color: p.color }))} />
            <Select className={`col-span-2 ${HALF}`} label={t('Status in this event', 'এই অনুষ্ঠানে অবস্থা')} value={d.takesPart === 'no' ? 'no' : 'yes'} onChange={v => set('takesPart', v)} options={[{ value: 'yes', label: say(TAKES.yes), color: '#12805c' }, { value: 'no', label: say(TAKES.no), color: '#9aa7b4' }]} />
            <Stepper className={QUARTER} label={label('persons') || t('Persons', 'মোট জন')} value={d.persons ?? '1'} onChange={v => set('persons', v)} />
            <Field className={QUARTER} label={label('paid') || t('Paid', 'পরিশোধ')}>{id => <div className="relative"><span className="pointer-events-none absolute inset-y-0 left-3 grid place-items-center text-soft">৳</span><input id={id} className="input !pl-7 tabular-nums" inputMode="numeric" autoComplete="off" value={d.paid ?? ''} title={e.fee ? t(`${e.fee} per person`, `জনপ্রতি ${e.fee}`) : undefined} onChange={x => set('paid', x.target.value)} /></div>}</Field>
          </div>
          <Fold title={t('More details', 'আরও তথ্য')} hint={rest.slice(0, 3).map(f => say(f.label)).join(', ')} open={Boolean(person && rest.some(f => f.own && d[f.key]))}>
            <div className="grid grid-cols-2 gap-x-3 gap-y-3.5">{rest.map(input)}<TextField label={t('Serial number (SL)', 'ক্রমিক নম্বর')} type="number" min={0} value={sl} onChange={setSl} placeholder={person ? undefined : t('The next number', 'পরের নম্বর')} /></div>
          </Fold>
        </div>
      </div>
      {person && isEdited(person) && <p className="hint">{t('This card has individual changes. They are kept.', 'এই কার্ডে আলাদা পরিবর্তন আছে। সেগুলো থাকবে।')}</p>}
    </Dialog>
  );
}

/** Choose a photo, then drag and zoom it so the face sits right. The same framing is used on every design. */
export function PhotoPick({ photo, crop, onCrop, onPick, onRemove }: { photo: Photo | null; crop: Crop; onCrop: (c: Crop) => void; onPick: (f: File) => Promise<void>; onRemove: () => void }) {
  const { t } = useApp(), pick = useRef<HTMLInputElement>(null), drag = useRef<{ x: number; y: number; c: Crop } | null>(null), [busy, setBusy] = useState(false);
  const W = 100, H = 121, z = photo ? Math.max(W / photo.w, H / photo.h) * crop.z : 1, iw = (photo?.w ?? 0) * z, ih = (photo?.h ?? 0) * z;
  const place = (room: number, len: number, at: number) => Math.min(0, Math.max(room - len, room / 2 - at * len));
  const hold = (c: Crop): Crop => { const [hx, hy] = [W / 2 / (photo!.w * Math.max(W / photo!.w, H / photo!.h) * c.z), H / 2 / (photo!.h * Math.max(W / photo!.w, H / photo!.h) * c.z)]; return { z: c.z, x: Math.min(1 - hx, Math.max(hx, c.x)), y: Math.min(1 - hy, Math.max(hy, c.y)) }; };
  const take = async (f?: File) => { if (!f) return; setBusy(true); await onPick(f); setBusy(false); };
  return (
    <div className="flex gap-3.5 sm:w-[100px] sm:flex-col sm:gap-2" onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); take(e.dataTransfer.files[0]); }}>
      <div className={`relative shrink-0 touch-none overflow-hidden rounded-xl border border-edge bg-blue-wash ${photo ? 'cursor-grab active:cursor-grabbing' : ''}`} style={{ width: W, height: H }}
        onPointerDown={e => { if (!photo) return; e.currentTarget.setPointerCapture(e.pointerId); drag.current = { x: e.clientX, y: e.clientY, c: hold(crop) }; }}
        onPointerMove={e => { const s = drag.current; if (s) onCrop(hold({ z: crop.z, x: s.c.x - (e.clientX - s.x) / iw, y: s.c.y - (e.clientY - s.y) / ih })); }}
        onPointerUp={() => { drag.current = null; }}>
        {photo
          /* eslint-disable-next-line @next/next/no-img-element */
          ? <img src={imageUrl(photo.id)} alt="" draggable={false} className="absolute max-w-none" style={{ width: iw, height: ih, left: place(W, iw, crop.x), top: place(H, ih, crop.y) }} />
          : <button type="button" className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-center text-[0.92rem] font-semibold text-blue-deep hover:bg-blue-tint" onClick={() => pick.current!.click()} disabled={busy}><Icon name="photo" size={24} />{busy ? t('Saving…', 'সংরক্ষণ…') : t('Add photo', 'ছবি দিন')}</button>}
      </div>
      <div className="flex min-w-0 flex-col items-start justify-center gap-1.5 sm:w-full">
        {photo && (
          <div className="flex w-full gap-1">
            <button type="button" className="btn btn-sm flex-1 !px-1.5" disabled={busy} onClick={() => pick.current!.click()}>{t('Change', 'বদলান')}</button>
            <button type="button" className="btn btn-sm btn-icon btn-red" aria-label={t('Remove photo', 'ছবি মুছুন')} title={t('Remove photo', 'ছবি মুছুন')} onClick={onRemove}><Icon name="trash" /></button>
          </div>
        )}
        <input ref={pick} type="file" accept="image/*" className="hidden" onChange={e => { take(e.target.files?.[0]); e.target.value = ''; }} />
        {photo && (
          <label className="flex w-full items-center gap-1.5"><span className="hint">{t('Zoom', 'জুম')}</span>
            <input type="range" className="min-w-0 flex-1" min={1} max={3} step={0.02} value={crop.z} onChange={e => onCrop(hold({ ...crop, z: +e.target.value }))} />
          </label>
        )}
        <p className="hint text-[0.86rem] leading-snug">{photo ? t('Drag the photo to move the face.', 'মুখ ঠিক জায়গায় আনতে ছবিটি টেনে সরান।') : t('Click, or drop a photo here.', 'ক্লিক করুন বা ছবি এখানে ছাড়ুন।')}</p>
      </div>
    </div>
  );
}
