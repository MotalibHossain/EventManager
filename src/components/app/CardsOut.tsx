import { useState } from 'react';
import { stampPeople } from '@/client/api';
import { planSheet } from '@/cards/sheet';
import type { PrintSettings } from '@/cards/types';
import { wish } from '@/lib/short';
import type { Person } from '@/lib/types';
import { useApp } from './app';
import { PersonFace, useEvent, useOrigin } from './event';
import { useFolders, useMaker, type Files } from './maker';
import { ManyLinks } from './ShortLinks';
import { statusOf } from './status';
import { Choice, Dialog, Fold, Icon, Measure, Progress, Select, Tick } from './ui';

const Warn = ({ children }: { children: React.ReactNode }) => <p className="flex gap-2.5 rounded-lg bg-amber-wash px-3.5 py-2.5 font-medium text-amber"><Icon name="warn" size={19} className="mt-0.5" /><span>{children}</span></p>;

/** Print cards on paper, or save them as files. For everyone, for the people who were ticked, or for one person. */
export function CardsOut({ people: given, all, start, onClose }: { people: Person[]; all: boolean; start: 'print' | 'save'; onClose: () => void }) {
  const { t, say, save } = useApp(), { event, joining: people, designFor, sizeFor, change, putPeople, settings } = useEvent(), e = event.data, p = e.print, unit = e.size.unit ?? 'mm', origin = useOrigin(), canPick = useFolders();
  const { work, stop, printFile, exportTo, label } = useMaker();
  const [mode, setMode] = useState(start), [who, setWho] = useState('all'), [face, setFace] = useState<'front' | 'back'>('front'), [sheet, setSheet] = useState(0), [printed, setPrinted] = useState<string[] | null>(null);
  const [files, setFiles] = useState<'pictures' | 'sheet' | 'both'>('both'), [dpi, setDpi] = useState('300'), [type, setType] = useState<Files['type']>('png');

  // Always the newest details, also when they were changed while this window is open.
  const ids = new Set(given.map(x => x.id)), chosen = people.filter(x => ids.has(x.id) && (who === 'all' ? true : who === 'new' ? statusOf(x) !== 'printed' : x.data.pass === who.slice(5)));
  const lies = (x: Person) => { const d = designFor(x); return d.w > d.h; }, wide = chosen.filter(lies), up = chosen.filter(x => !lies(x)), mixed = wide.length > 0 && up.length > 0, [way, setWay] = useState<'up' | 'wide' | ''>('');
  // Upright and sideways cards cannot share a sheet; they are printed one kind after the other.
  const list = mode === 'save' || !mixed ? chosen : (way || (up.length >= wide.length ? 'up' : 'wide')) === 'up' ? up : wide;
  const size = list.length ? sizeFor(designFor(list[0])) : { w: 54, h: 86, r: 3 }, plan = planSheet(size, p), sheets = Math.ceil(list.length / Math.max(1, plan.per)), n = Math.min(sheet, Math.max(0, sheets - 1)), page = list.slice(n * plan.per, (n + 1) * plan.per);
  const set = (patch: Partial<PrintSettings>) => change({ print: { ...p, ...patch } }), none = list.filter(x => !x.photo).length, local = e.qr.includes('{{link}}') && /localhost|127\.0\.0\.1/.test(settings.publicUrl || origin);
  const num = (text: string, k: 'bleed' | 'gap' | 'margin' | 'shiftX' | 'shiftY' | 'paperW' | 'paperH', min = -20, max = 20) => <Measure key={k + unit} label={text} unit={unit} min={min} max={max} value={p[k]} onChange={v => set({ [k]: v, ...(k === 'gap' ? { spaced: true } : {}) })} />;
  const go = async (open: boolean) => { const now = list.map(x => x.id); if (await printFile(list, open)) setPrinted(now); };
  const out = (where: 'folder' | 'zip') => exportTo(list, where, { pictures: files !== 'sheet', sheet: files !== 'pictures', dpi: +dpi, type, sides: p.sides });
  const passes = e.passTypes.filter(x => given.some(y => y.data.pass === x.id)), off = !list.length || !!work;

  return (
    <Dialog size="xl" flush onClose={onClose} title={mode === 'print' ? t('Print cards', 'কার্ড প্রিন্ট') : t('Download cards', 'কার্ড ডাউনলোড')}
      sub={given.length === 1 ? say({ en: given[0].data.name || given[0].data.name_bn || '', bn: given[0].data.name_bn || given[0].data.name || '' }) : all ? undefined : t(`${given.length} selected people`, `বাছাই করা ${given.length} জন`)}
      foot={work ? <div className="flex w-full items-center gap-5"><div className="flex-1"><Progress done={work.done} total={work.total} text={`${work.text}: ${work.done} / ${work.total}`} /></div><button className="btn" onClick={stop}>{t('Stop', 'থামান')}</button></div>
        : printed && mode === 'print' ? <><p className="mr-auto max-w-prose font-medium">{t('In the print window choose “Actual size” or 100%. Did the cards come out well?', 'প্রিন্ট উইন্ডোতে “Actual size” বা ১০০% বেছে নিন। কার্ড ঠিকমতো প্রিন্ট হয়েছে?')}</p>
            <button className="btn" onClick={() => setPrinted(null)}>{t('Print again', 'আবার প্রিন্ট')}</button>
            <button className="btn btn-main" onClick={async () => { const r = await save(stampPeople(event.id, printed, 'printed')); if (r) { putPeople(r); onClose(); } }}><Icon name="check" size={19} />{t(`Yes, mark ${printed.length} as printed`, `হ্যাঁ, ${printed.length}টি প্রিন্ট হয়েছে`)}</button></>
        : mode === 'print' ? <><button className="btn" disabled={off || !plan.per} onClick={() => go(false)}><Icon name="download" size={19} />{t('Save as PDF', 'PDF হিসেবে রাখুন')}</button><button className="btn btn-main" disabled={off || !plan.per} onClick={() => go(true)}><Icon name="print" size={19} />{t(`Print ${list.length} cards`, `${list.length}টি কার্ড প্রিন্ট করুন`)}</button></>
        : <><button className={`btn ${canPick ? '' : 'btn-main'}`} disabled={off} onClick={() => out('zip')}><Icon name="download" size={19} />{t('Download as ZIP', 'ZIP হিসেবে নামান')}</button>{canPick && <button className="btn btn-main" disabled={off} onClick={() => out('folder')}><Icon name="folder" size={19} />{t(`Save ${list.length} cards in a folder`, `${list.length}টি কার্ড ফোল্ডারে রাখুন`)}</button>}</>}>
      <div className="grid lg:min-h-0 lg:flex-1 lg:grid-cols-[25rem_1fr] lg:overflow-hidden">
        <div className="flex flex-col gap-5 px-5 py-5 sm:px-7 sm:py-6 lg:overflow-y-auto">
          <Choice label={t('What to do', 'কী করবেন')} hideLabel value={mode} onChange={m => { setMode(m); setPrinted(null); setSheet(0); }} options={[{ value: 'print', label: t('Print on paper', 'কাগজে প্রিন্ট') }, { value: 'save', label: t('Save as files', 'ফাইল হিসেবে রাখুন') }]} />
          {given.length > 1 && <Select label={t('Which cards', 'কোন কার্ড')} value={who} onChange={v => { setWho(v); setSheet(0); setPrinted(null); }} options={[
            { value: 'all', label: all ? t(`Everyone (${given.length})`, `সবার (${given.length})`) : t(`The ${given.length} you selected`, `বাছাই করা ${given.length}টি`) }, { value: 'new', label: t(`Not printed, or changed since (${given.filter(x => statusOf(x) !== 'printed').length})`, `প্রিন্ট হয়নি বা পরে বদলেছে (${given.filter(x => statusOf(x) !== 'printed').length})`) },
            ...(passes.length > 1 ? passes.map(x => ({ value: 'pass:' + x.id, label: `${say(x.label)} (${given.filter(y => y.data.pass === x.id).length})` })) : [])]} />}
          {mode === 'print' && mixed && <Choice small label={t('Portrait and landscape cards are printed separately', 'লম্বালম্বি ও আড়াআড়ি কার্ড আলাদা ছাপা হয়')} value={list === up ? 'up' : 'wide'} onChange={v => { setWay(v); setSheet(0); setPrinted(null); }} options={[{ value: 'up', label: t(`Upright (${up.length})`, `খাড়া (${up.length})`) }, { value: 'wide', label: t(`Sideways (${wide.length})`, `শোয়ানো (${wide.length})`) }]} />}
          {none > 0 && <Warn>{given.length === 1 ? t('This person has no photo yet.', 'এর ছবি এখনো দেওয়া হয়নি।') : t(`${none} of these people have no photo.`, `এর মধ্যে ${none} জনের ছবি নেই।`)}</Warn>}
          {e.qr.includes('{{link}}') && <ManyLinks list={list.map(x => wish(settings.publicUrl || origin, e, 'c', x.code))} text={n => t(`${n} QR codes still hold the full address of the website. Make short links before you print, because a printed code cannot be changed.`, `${n}টি কিউআর কোডে এখনো ওয়েবসাইটের পুরো ঠিকানা আছে। প্রিন্টের আগে ছোট লিংক তৈরি করুন, কারণ ছাপা কোড আর বদলানো যায় না।`)} action={t('Make short links', 'ছোট লিংক তৈরি করুন')} />}
          {local && <Warn>{t('The QR codes open on this computer only. For phones, enter the address of the online site in Settings, or choose “Plain text” in Event details.', 'কিউআর কোড শুধু এই কম্পিউটারে খুলবে। ফোনের জন্য সেটিংসে অনলাইন সাইটের ঠিকানা দিন, অথবা অনুষ্ঠানের তথ্যে “সাধারণ লেখা” বাছুন।')}</Warn>}

          {mode === 'print' ? (
            <>
              {p.sides === 'both' && (
                <Select label={t('How the printer does the back', 'প্রিন্টার যেভাবে পেছনে ছাপবে')} value={p.order === 'stacks' ? 'hand' : p.flip} onChange={v => set(v === 'hand' ? { order: 'stacks', flip: 'long' } : { order: 'pairs', flip: v as 'long' })}
                  options={[{ value: 'long', label: t('Both sides, flip on long edge', 'দুই পাশে, লম্বা দিকে উল্টানো') }, { value: 'short', label: t('Both sides, flip on short edge', 'দুই পাশে, খাটো দিকে উল্টানো') }, { value: 'hand', label: t('I turn the paper by hand', 'আমি হাতে কাগজ উল্টাব') }]} />
              )}
              <Fold title={t('Paper and cutting', 'কাগজ ও কাটা')}>
                <div className="grid grid-cols-2 gap-3">
                  <Select label={t('Paper', 'কাগজ')} value={p.paper} onChange={v => set({ paper: v as PrintSettings['paper'] })} options={[{ value: 'a4', label: 'A4' }, { value: 'a3', label: 'A3' }, { value: 'letter', label: 'Letter' }, { value: 'custom', label: t('Other size', 'অন্য মাপ') }, { value: 'card', label: t('One card a page', 'প্রতি পাতায় ১টি') }]} />
                  <Select label={t('Sides', 'পাশ')} value={p.sides} onChange={v => set({ sides: v as PrintSettings['sides'] })} options={[{ value: 'both', label: t('Front and back', 'সামনে ও পেছনে') }, { value: 'front', label: t('Fronts only', 'শুধু সামনে') }, { value: 'back', label: t('Backs only', 'শুধু পেছনে') }]} />
                  {p.paper === 'custom' && <>{num(t('Width', 'প্রস্থ'), 'paperW', 50, 1500)}{num(t('Height', 'উচ্চতা'), 'paperH', 50, 1500)}</>}
                </div>
                <Select label={t('Cutting guide', 'কাটার দাগ')} value={p.marks} onChange={v => set({ marks: v as PrintSettings['marks'] })} options={[{ value: 'cut', label: t('Marks at the edge, for a paper cutter', 'কিনারায় দাগ, কাটার মেশিনের জন্য') }, { value: 'outline', label: t('Thin line around each, for scissors', 'চারপাশে পাতলা রেখা, কাঁচির জন্য') }, { value: 'none', label: t('None', 'লাগবে না') }]} />
                <div className="grid grid-cols-3 gap-3">{num(t('Extra edge', 'বাড়তি কিনারা'), 'bleed', 0, 20)}{num(t('Gap between', 'মাঝের ফাঁক'), 'gap', 0, 50)}{num(t('Margin', 'মার্জিন'), 'margin', 0, 50)}</div>
                <p className="hint">{t('The gap is the white space between two cards. The extra edge is colour that is cut away, so no white line shows if a cut is slightly off.', 'মাঝের ফাঁক হলো দুই কার্ডের মাঝের সাদা জায়গা। বাড়তি কিনারা কেটে ফেলা হয়, তাই কাটা একটু সরে গেলেও সাদা দাগ দেখা যায় না।')}</p>
                {p.sides === 'both' && <><div className="grid grid-cols-2 gap-3">{num(t('Move backs right', 'পেছন ডানে সরান'), 'shiftX')}{num(t('Move backs down', 'পেছন নিচে সরান'), 'shiftY')}</div><p className="hint">{t('Example: if the back is printed 1 mm too far left, enter 1.', 'যেমন: পেছনের দিক ১ মিমি বাঁয়ে ছাপা হলে ১ লিখুন।')}</p></>}
                <Tick label={t('Show where to punch the clip slot', 'ক্লিপের ছিদ্রের জায়গা দেখান')} checked={p.punch} onChange={v => set({ punch: v })} />
              </Fold>
              <Fold title={t('Tips for good lamination', 'ভালো ল্যামিনেশনের পরামর্শ')}>
                <ul className="flex list-disc flex-col gap-1.5 pl-5">
                  <li>{t('Use thick matt paper, 200 to 300 gsm, and the best quality setting of the printer.', 'মোটা ম্যাট কাগজ (২০০ থেকে ৩০০ জিএসএম) ও প্রিন্টারের সেরা মান ব্যবহার করুন।')}</li>
                  <li>{t('Print one test sheet first and check against the light that front and back align.', 'আগে একটি পাতা ছেপে আলোর দিকে ধরে দেখুন, সামনে ও পেছন মিলছে কি না।')}</li>
                  <li>{t('Let the ink dry fully, cut the cards, then laminate each with at least 3 mm of clear film around it.', 'কালি পুরোপুরি শুকাতে দিন, কার্ড কাটুন, তারপর প্রতিটির চারপাশে অন্তত ৩ মিমি স্বচ্ছ ফিল্ম রেখে ল্যামিনেট করুন।')}</li>
                </ul>
              </Fold>
            </>
          ) : (
            <>
              <fieldset className="flex flex-col gap-2.5">
                <legend className="mb-2.5 label">{t('Which files', 'কোন ফাইল')}</legend>
                {([['both', t('Pictures and print file', 'ছবি ও প্রিন্ট ফাইল'), t('Everything in one folder', 'সব এক ফোল্ডারে')], ['pictures', t('Pictures only', 'শুধু ছবি'), t('Front and back of each card, named by SL, ID and name', 'প্রতি কার্ডের সামনে ও পেছনে, ক্রম, আইডি ও নাম দিয়ে')], ['sheet', t('Print file only (PDF)', 'শুধু প্রিন্ট ফাইল (PDF)'), t('Sheets ready for a print shop', 'প্রিন্টের দোকানের জন্য তৈরি পাতা')]] as const).map(([v, a, b]) => (
                  <label key={v} className={`flex items-start gap-3 rounded-xl border p-3.5 ${files === v ? 'border-blue bg-blue-wash' : 'border-edge hover:border-blue'}`}><input type="radio" name="files" className="mt-0.5" checked={files === v} onChange={() => setFiles(v)} /><span className="flex flex-col"><span className="font-semibold">{a}</span><span className="hint">{b}</span></span></label>
                ))}
              </fieldset>
              {files !== 'sheet' && <Fold title={t('Picture quality', 'ছবির মান')}>
                <Choice small label={t('Quality', 'মান')} value={dpi} onChange={setDpi} options={[{ value: '300', label: t('Good, 300 dpi', 'ভালো, ৩০০ dpi') }, { value: '600', label: t('Best, 600 dpi', 'সেরা, ৬০০ dpi') }]} />
                <Choice small label={t('File type', 'ফাইলের ধরন')} value={type} onChange={setType} options={[{ value: 'png', label: 'PNG' }, { value: 'jpg', label: 'JPG' }]} />
              </Fold>}
            </>
          )}
        </div>

        <div className="flex min-w-0 flex-col gap-4 bg-ground px-5 py-5 max-lg:border-t max-lg:border-line sm:px-7 sm:py-6 lg:overflow-y-auto lg:border-l lg:border-line">
          {mode === 'print' ? (
            <>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2.5">
                <Choice label={t('Side', 'পাশ')} hideLabel small value={face} onChange={setFace} options={[{ value: 'front', label: t('Fronts', 'সামনে') }, { value: 'back', label: t('Backs', 'পেছনে') }]} />
                <p className="font-medium">{plan.per ? t(`${list.length} cards on ${sheets} sheets`, `${sheets}টি পাতায় ${list.length}টি কার্ড`) : t('This card is larger than the paper.', 'কার্ডটি কাগজের চেয়ে বড়।')}</p>
                {sheets > 1 && <div className="ml-auto flex items-center gap-1.5"><button className="btn btn-sm btn-icon" aria-label={t('Previous sheet', 'আগের পাতা')} disabled={!n} onClick={() => setSheet(n - 1)}><Icon name="left" size={18} /></button><span className="min-w-14 text-center tabular-nums">{t(`${n + 1} / ${sheets}`, `${n + 1} / ${sheets}`)}</span><button className="btn btn-sm btn-icon" aria-label={t('Next sheet', 'পরের পাতা')} disabled={n >= sheets - 1} onClick={() => setSheet(n + 1)}><Icon name="right" size={18} /></button></div>}
              </div>
              {plan.per > 0 && list.length > 0 && (
                <div className="relative mx-auto w-full bg-white shadow-[0_2px_16px_rgb(7_44_84/0.2)]" style={{ aspectRatio: `${plan.w} / ${plan.h}`, maxWidth: p.paper === 'card' ? '20rem' : plan.w > plan.h ? '46rem' : `max(18rem, calc((100dvh - 19rem) * ${(plan.w / plan.h).toFixed(3)}))` }}>
                  {page.map((x, i) => {
                    const col = face === 'back' && p.sides === 'both' ? plan.cols - 1 - (i % plan.cols) : i % plan.cols, left = plan.x0 + col * plan.stepX - p.bleed, top = plan.y0 + Math.floor(i / plan.cols) * plan.stepY - p.bleed;
                    return <div key={x.id} className="absolute" style={{ left: `${(left / plan.w) * 100}%`, top: `${(top / plan.h) * 100}%`, width: `${((size.w + 2 * p.bleed) / plan.w) * 100}%`, padding: `${(p.bleed / plan.w) * 100}%` }}><PersonFace person={x} side={face} thumb className="w-full outline outline-line" style={{ borderRadius: 0 }} /></div>;
                  })}
                </div>
              )}
            </>
          ) : (
            <>
              <p className="font-medium">{t(`${list.length} cards`, `${list.length}টি কার্ড`)}{files !== 'sheet' && p.sides === 'both' && <span className="font-normal text-soft">{t(`, ${list.length * 2} pictures`, `, ${list.length * 2}টি ছবি`)}</span>}</p>
              <ul className="grid grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] gap-3">
                {list.slice(0, 8).map(x => (
                  <li key={x.id} className="flex min-w-0 items-center gap-3.5 rounded-xl border border-line bg-white p-3">
                    <PersonFace person={x} side="front" thumb className={`shrink-0 shadow-sm ${lies(x) ? 'w-20' : 'w-12'}`} /><span className="min-w-0 text-[0.95rem] leading-snug break-words">{label(x)}</span>
                  </li>
                ))}
              </ul>
              {list.length > 8 && <p className="hint">{t(`and ${list.length - 8} more`, `এবং আরও ${list.length - 8}টি`)}</p>}
            </>
          )}
        </div>
      </div>
    </Dialog>
  );
}
