import { useRouter } from '@/client/router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { importPeople } from '@/client/api';
import { check, understand, type Column, type Entry, type Options, type Read } from '@/excel/match';
import { isPicture, matchPhotos } from '@/excel/photos';
import { readTable } from '@/excel/read';
import { writeXlsx } from '@/excel/write';
import { TAKES } from '@/lib/joining';
import { download } from '@/lib/photos';
import { bi } from '@/lib/text';
import type { Field, Person, PersonData } from '@/lib/types';
import { useApp } from './app';
import { useEvent, WhenSeen } from './event';
import type { Chosen } from './PhotoMatch';
import { Choice, Dialog, Fold, Icon, Select, Tick } from './ui';

/** Of several lists in one file, the one that tells most about people; of equals, the longest. */
const best = (all: Read[]) => all.reduce((a, r, i) => { const known = (x: Read) => new Set(x.columns.filter(c => c.use && c.use !== '+').map(c => c.use)).size; return known(r) > known(all[a]) || (known(r) === known(all[a]) && r.count > all[a].count) ? i : a; }, 0);

/** What tells one person of a list from another. */
const mark = (d: PersonData) => ['member_id', 'mobile', 'name', 'name_bn'].map(k => d[k] ?? '').join('\n');

/** From an Excel file to saved people in one window: choose the file, add the folder with the photos, look at what was found, save. */
export function UploadExcel({ onClose, onPhotos }: { onClose: () => void; onPhotos: (photos: Chosen) => void }) {
  const { t, say, lang, save, note } = useApp(), { event, people, settings, putPeople } = useEvent(), router = useRouter(), e = event.data;
  const [file, setFile] = useState(''), [sheets, setSheets] = useState<Read[]>([]), [at, setAt] = useState(0), [error, setError] = useState(''), [over, setOver] = useState(false), [busy, setBusy] = useState(false);
  const [options, setOptions] = useState<Options>({ spelling: true, names: true, guests: 'total', joining: 'yes' }), [skip, setSkip] = useState<Set<number>>(new Set()), [show, setShow] = useState<'all' | 'new' | 'update' | 'check' | 'nophoto'>('all');
  const [photos, setPhotos] = useState<File[]>([]), [noPicture, setNoPicture] = useState(false);
  const pick = useRef<HTMLInputElement>(null), pickPhotos = useRef<HTMLInputElement>(null), pickFolder = useRef<HTMLInputElement>(null);

  const open = async (f?: File) => {
    if (!f) return;
    setError(''); setBusy(true);
    try {
      const found = (await readTable(f)).map(s => understand(s, e.fields)).filter(r => r.count > 0);
      if (!found.length) throw new Error('empty');
      setFile(f.name); setSheets(found); setAt(best(found)); setSkip(new Set()); setShow('all');
    } catch (x) {
      setSheets([]);
      setError(x instanceof Error && x.message === 'old' ? t('This is an old .xls file. Open it in Excel and save it as .xlsx.', 'এটি পুরোনো .xls ফাইল। এক্সেলে খুলে .xlsx হিসেবে সেভ করুন।')
        : t('No participant list was found in this file. The first row must contain headings such as Name and Mobile.', 'ফাইলটিতে কোনো তালিকা পাওয়া যায়নি। প্রথম সারিতে নাম, মোবাইল ইত্যাদি শিরোনাম থাকতে হবে।'));
    }
    setBusy(false);
  };
  const choosePhotos = (list: FileList | null) => { if (!list?.length) return; const found = Array.from(list).filter(isPicture); setPhotos(found); setNoPicture(!found.length); setShow('all'); };
  const sample = () => download(t('People, example.xlsx', 'নামের তালিকা, নমুনা.xlsx'), writeXlsx('People', [['SL', ...e.fields.map(f => f.label.en || f.label.bn), 'Pass type', 'Participating (yes or no)']]));

  const read = sheets[at], result = useMemo(() => (read ? check(read, people, e, settings, options) : null), [read, people, e, settings, options]);
  // The SL of a file name is the one of this sheet. People who are not in the sheet are only found by ID, number or name.
  const matched = useMemo(() => {
    if (!result || !photos.length) return null;
    const inSheet = new Set(result.entries.map(x => x.match?.id)), rows = result.entries.map(x => ({ id: `row ${x.row}`, sl: x.sl, data: { ...x.match?.data, ...x.data } })), others = people.filter(p => !inSheet.has(p.id)).map(p => ({ id: p.id, data: p.data }));
    const { hits, rest } = matchPhotos(photos, [...rows, ...others]);
    return { files: new Map(hits.map(h => [h.person.id, h.file])), rest };
  }, [photos, result, people]);
  const input = <input ref={pick} type="file" accept=".xlsx,.xlsm,.csv,.xls" hidden onChange={x => { open(x.target.files?.[0]); x.target.value = ''; }} />;
  const drop = { onDragOver: (x: React.DragEvent) => { x.preventDefault(); setOver(true); }, onDragLeave: () => setOver(false), onDrop: (x: React.DragEvent) => { x.preventDefault(); setOver(false); open(x.dataTransfer.files[0]); } };

  if (!read || !result)
    return (
      <Dialog title={t('Upload Excel', 'এক্সেল আপলোড')} onClose={onClose}>
        <button type="button" {...drop} onClick={() => pick.current!.click()} disabled={busy} className={`flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed px-6 py-10 text-center ${over ? 'border-blue bg-blue-wash' : 'border-edge hover:border-blue hover:bg-pale'}`}>
          <span className="grid size-16 place-items-center rounded-full bg-blue-wash text-blue"><Icon name="sheet" size={32} /></span>
          <span className="text-[1.15rem] font-bold">{busy ? t('Reading the file…', 'ফাইল পড়া হচ্ছে…') : t('Choose the Excel file', 'এক্সেল ফাইলটি বাছুন')}</span>
          <span className="text-soft">{t('or drop it here', 'অথবা এখানে ছেড়ে দিন')}</span>
        </button>
        {error && <p role="alert" className="flex gap-2.5 rounded-lg bg-red-wash px-3.5 py-2.5 font-medium text-red"><Icon name="warn" size={19} className="mt-0.5" />{error}</p>}
        <div>
          <Fold title={t('How to get the file from Google Forms', 'গুগল ফর্ম থেকে ফাইল কীভাবে পাবেন')}>
            <ol className="flex list-decimal flex-col gap-1.5 pl-5">
              <li>{t('Open your form and press “Responses”.', 'আপনার ফর্ম খুলে “Responses” চাপুন।')}</li>
              <li>{t('Press “View in Sheets”.', '“View in Sheets” চাপুন।')}</li>
              <li>{t('Press File, then Download, then “Microsoft Excel (.xlsx)”.', 'File, তারপর Download, তারপর “Microsoft Excel (.xlsx)” চাপুন।')}</li>
            </ol>
          </Fold>
          <button type="button" className="flex min-h-11 items-center gap-2 rounded-lg font-semibold text-blue-deep hover:underline" onClick={sample}><Icon name="download" size={18} />{t('Download an Excel template', 'এক্সেল টেমপ্লেট নামান')}</button>
          <p className="hint flex items-center gap-2"><Icon name="photo" size={18} />{t('Photos in a folder of their own can be added in the next step.', 'আলাদা ফোল্ডারে রাখা ছবি পরের ধাপে যোগ করা যাবে।')}</p>
        </div>
        {input}
      </Dialog>
    );

  const { entries, changes, empty } = result, going = entries.filter(x => !skip.has(x.row));
  const photoOf = (x: Entry) => matched?.files.get(`row ${x.row}`), withPhoto = going.filter(photoOf), otherPhotos = people.filter(p => matched?.files.has(p.id)), pictures = withPhoto.length + otherPhotos.length, noPhoto = entries.filter(x => !photoOf(x) && !x.match?.photo).length;
  const isNew = going.filter(x => !x.match), updates = going.filter(x => x.match && x.news.length), same = entries.filter(x => x.match && !x.news.length), odd = entries.filter(x => x.problems.length), total = isNew.length + updates.length;
  const shown = entries.filter(x => (show === 'all' ? true : show === 'new' ? !x.match : show === 'update' ? x.match && x.news.length : show === 'nophoto' ? !photoOf(x) && !x.match?.photo : x.problems.length));
  const setColumn = (c: Column, use: string) => setSheets(s => s.map((r, i) => (i !== at ? r : { ...r, columns: r.columns.map(x => (x.at === c.at ? { ...x, use } : use && use !== '+' && x.use === use ? { ...x, use: '' } : x)) })));
  const uses = [{ value: '', label: t('Leave out', 'বাদ দিন') }, { value: 'sl', label: t('SL', 'ক্রম') }, ...e.fields.map(f => ({ value: f.key, label: say(f.label) })), { value: 'pass', label: t('Pass type', 'পাসের ধরন') }, { value: 'takesPart', label: t('Participating, yes or no', 'অংশ নিচ্ছেন কি না') }, { value: '+', label: t('Keep as a new detail', 'নতুন তথ্য হিসেবে রাখুন') }];
  const spelled = groups(changes.filter(c => c.kind === 'department' || c.kind === 'district')), named = groups(changes.filter(c => c.kind === 'name')), zero = changes.filter(c => c.kind === 'mobile').length, extra = read.columns.filter(c => c.use === '+'), said = read.columns.find(c => c.use === 'takesPart');
  const fieldName = (k: string) => (k === 'pass' ? t('Pass type', 'পাসের ধরন') : k === 'takesPart' ? t('Status', 'অবস্থা') : k.startsWith('+') ? (read.columns.find(c => '+' + c.at === k)?.title ?? '') : (say(e.fields.find(f => f.key === k)?.label) || k));
  const sampleId = entries.find(x => x.data.member_id)?.data.member_id ?? '26800123';
  const line = (x: Entry) => { const d = { ...x.match?.data, ...x.data }; return [d.department, d.year, d.blood].filter(Boolean).join(', '); };

  const send = async () => {
    setBusy(true);
    // New columns become details of this event, with their own label, ready to be shown in the list or on a card.
    const keys = new Map<string, string>(), fields: Field[] = [...e.fields];
    for (const c of extra) {
      const base = c.title.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || `detail_${c.at + 1}`;
      let key = base;
      for (let i = 2; fields.some(f => f.key === key) || key === 'pass' || key === 'sl'; i++) key = `${base}_${i}`;
      const title = c.title === c.title.toUpperCase() ? c.title[0] + c.title.slice(1).toLowerCase() : c.title;
      fields.push({ key, label: bi(title, title), list: false, own: true });
      keys.set('+' + c.at, key);
    }
    // The sheet's own numbers are kept for a first list; later lists carry on from the last number.
    const own = !people.length && isNew.every(x => x.sl) && new Set(isNew.map(x => x.sl)).size === isNew.length;
    const rename = (d: Record<string, string>) => Object.fromEntries(Object.entries(d).map(([k, v]) => [keys.get(k) ?? k, v]));
    const rows = [...isNew, ...updates].map(x => ({ id: x.match?.id, sl: !x.match && own ? x.sl : undefined, data: rename(x.data) }));
    const done = rows.length ? await save(importPeople(event.id, rows, fields.length > e.fields.length ? fields : undefined)) : { people, added: 0, updated: 0, reused: 0 };
    setBusy(false);
    if (!done) return;
    // New people have got their number in the database just now. In the order of the sheet, each row finds its own person.
    const before = new Set(people.map(p => p.id)), fresh = new Map<string, Person[]>();
    for (const p of done.people) if (!before.has(p.id)) fresh.set(mark(p.data), [...(fresh.get(mark(p.data)) ?? []), p]);
    const ids = new Map(isNew.map(x => [x.row, fresh.get(mark(x.data))?.shift()?.id])), hits: Chosen['hits'] = [], rest = [...(matched?.rest ?? [])];
    for (const x of withPhoto) { const id = x.match?.id ?? ids.get(x.row), file = photoOf(x)!; if (id) hits.push({ id, file }); else rest.push(file); }
    for (const p of otherPhotos) hits.push({ id: p.id, file: matched!.files.get(p.id)! });
    if (rows.length) putPeople(done.people, true);
    if (rows.length) note([done.added && t(`${done.added} people added`, `${done.added} জন যোগ হয়েছে`), done.updated && t(`${done.updated} people updated`, `${done.updated} জনের তথ্য হালনাগাদ`), done.reused && t(`${done.reused} photos found from earlier events`, `আগের অনুষ্ঠান থেকে ${done.reused}টি ছবি পাওয়া গেছে`)].filter(Boolean).join(', '));
    // Asking for the new columns waits until the photos are saved, so neither overwrites the other.
    const after = rows.length && keys.size ? router.refresh : undefined;
    if (hits.length || rest.length) { onPhotos({ hits, rest, after }); return; }
    after?.();
    onClose();
  };

  return (
    <Dialog size="l" title={t('Upload Excel', 'এক্সেল আপলোড')} onClose={onClose} ask
      foot={<><button className="btn sm:mr-auto" onClick={() => pick.current!.click()}>{t('Choose another file', 'অন্য ফাইল বাছুন')}</button><button className="btn" onClick={onClose}>{t('Cancel', 'বাতিল')}</button>
        <button className="btn btn-main" disabled={busy || !(total || pictures)} onClick={send}><Icon name="check" size={19} />{busy ? t('Saving…', 'সংরক্ষণ হচ্ছে…') : total && pictures ? t(`Save ${total} people and ${pictures} photos`, `${total} জন ও ${pictures}টি ছবি সংরক্ষণ করুন`) : pictures ? t(`Save ${pictures} photos`, `${pictures}টি ছবি সংরক্ষণ করুন`) : total ? t(`Save ${total} people`, `${total} জন সংরক্ষণ করুন`) : t('Nothing new to save', 'নতুন কিছু নেই')}</button></>}>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-xl bg-ground px-4 py-3.5">
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-green-wash text-green"><Icon name="check" size={24} /></span>
        <div className="min-w-0 flex-1"><p className="text-[1.15rem] font-bold">{t(`${entries.length} people found`, `${entries.length} জন পাওয়া গেছে`)}</p><p className="hint truncate">{file}</p></div>
        {sheets.length > 1 && <Select className="w-64 max-w-full" quiet label={t(`List (this file has ${sheets.length})`, `তালিকা (ফাইলে ${sheets.length}টি আছে)`)} value={String(at)} onChange={v => { setAt(+v); setSkip(new Set()); setShow('all'); }} options={sheets.map((s, i) => ({ value: String(i), label: t(`${s.sheet.name} (${s.count})`, `${s.sheet.name} (${s.count})`) }))} />}
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-xl border border-line px-4 py-3.5">
        <span className={`grid size-11 shrink-0 place-items-center rounded-full ${pictures ? 'bg-green-wash text-green' : 'bg-blue-wash text-blue'}`}><Icon name={pictures ? 'check' : 'photo'} size={24} /></span>
        <div className="min-w-48 flex-1" role="status">
          <p className="font-bold">{matched ? t(`${pictures} of ${photos.length} photos found their person`, `${photos.length}টির মধ্যে ${pictures}টি ছবি মিলেছে`) : t('Photos of these people (optional)', 'এই মানুষদের ছবি (ঐচ্ছিক)')}</p>
          <p className={`hint ${noPicture ? '!text-red' : ''}`}>{noPicture ? t('There are no pictures in this folder.', 'এই ফোল্ডারে কোনো ছবি নেই।') : matched ? (matched.rest.length ? t(`${matched.rest.length} without a match. After saving you can say whose they are.`, `${matched.rest.length}টি মেলেনি। সংরক্ষণের পর বলে দিতে পারবেন কার ছবি।`) : t('They are saved together with the list.', 'তালিকার সঙ্গে সংরক্ষণ হবে।')) : t(`Choose the folder. Each photo is named after the ID number, for example ${sampleId}.jpg`, `ফোল্ডারটি বাছুন। প্রতিটি ছবির নাম আইডি নম্বর দিয়ে, যেমন ${sampleId}.jpg`)}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button className={`btn btn-sm ${matched ? '' : 'btn-soft'}`} disabled={busy} onClick={() => pickFolder.current!.click()}><Icon name="folder" />{matched ? t('Another folder', 'অন্য ফোল্ডার') : t('Choose the photo folder', 'ছবির ফোল্ডার বাছুন')}</button>
          {matched ? <button className="btn btn-sm" disabled={busy} onClick={() => { setPhotos([]); setShow('all'); }}>{t('Without photos', 'ছবি ছাড়া')}</button> : <button className="btn btn-sm" disabled={busy} onClick={() => pickPhotos.current!.click()}>{t('Choose photos', 'ছবি বাছুন')}</button>}
        </div>
        <input ref={pickPhotos} type="file" accept="image/*" multiple hidden onChange={x => { choosePhotos(x.target.files); x.target.value = ''; }} />
        <input ref={r => { pickFolder.current = r; r?.setAttribute('webkitdirectory', ''); }} type="file" hidden onChange={x => { choosePhotos(x.target.files); x.target.value = ''; }} />
      </div>

      <div className="flex flex-col gap-3">
        <Choice label={t('Show', 'দেখান')} hideLabel small value={show} onChange={setShow} options={[
          { value: 'all', label: t(`All (${entries.length})`, `সব (${entries.length})`) }, { value: 'new', label: t(`New (${entries.filter(x => !x.match).length})`, `নতুন (${entries.filter(x => !x.match).length})`) },
          ...(people.length ? [{ value: 'update' as const, label: t(`Changed (${entries.filter(x => x.match && x.news.length).length})`, `বদলেছে (${entries.filter(x => x.match && x.news.length).length})`) }] : []), { value: 'check', label: t(`Please check (${odd.length})`, `যাচাই দরকার (${odd.length})`) }, ...(matched ? [{ value: 'nophoto' as const, label: t(`No photo (${noPhoto})`, `ছবি নেই (${noPhoto})`) }] : [])]} />
        <div className="max-h-[19rem] overflow-auto rounded-xl border border-line">
          <table className="w-full border-separate border-spacing-0">
            <thead className="sticky top-0 z-10"><tr>{[t('Save', 'নিন'), ...(matched ? [t('Photo', 'ছবি')] : []), t('Name', 'নাম'), t('Department, year', 'বিভাগ, সাল'), t('Mobile', 'মোবাইল'), t('Result', 'ফল')].map((h, i) => <th key={i} scope="col" className="border-b border-line bg-white px-3 py-2.5 text-left label whitespace-nowrap text-soft first:pl-4">{h}</th>)}</tr></thead>
            <tbody>
              {shown.map(x => {
                const off = skip.has(x.row), td = `border-b border-line/70 px-3 py-2.5 align-top ${off ? 'opacity-45' : ''}`, d = { ...x.match?.data, ...x.data };
                return (
                  <tr key={x.row}>
                    <td className={`${td} pl-4`}><input type="checkbox" aria-label={t(`Save ${d.name || d.name_bn}`, `${d.name_bn || d.name} নিন`)} checked={!off} onChange={() => setSkip(s => { const n = new Set(s); if (!n.delete(x.row)) n.add(x.row); return n; })} /></td>
                    {matched && <td className={`${td} !py-1.5`}>{photoOf(x) ? <Face file={photoOf(x)!} /> : <span className="hint block py-1 whitespace-nowrap">{x.match?.photo ? t('Has one', 'আগেই আছে') : t('None', 'নেই')}</span>}</td>}
                    <td className={`${td} min-w-52`}><span className="block font-semibold">{d.name || d.name_bn}</span>{d.member_id && <span className="hint tabular-nums">{d.member_id}</span>}</td>
                    <td className={td}>{line(x)}</td>
                    <td className={`${td} whitespace-nowrap tabular-nums`}>{d.mobile}</td>
                    <td className={`${td} min-w-28`}>
                      <span className={`tag ${x.match ? (x.news.length ? 'bg-blue-wash text-blue-deep' : 'bg-ground text-soft') : 'bg-green-wash text-green'}`}>{x.match ? (x.news.length ? t('Changed', 'বদলেছে') : t('Already here', 'আগেই আছে')) : t('New', 'নতুন')}</span>
                      {d.takesPart === 'no' && <span className="tag ml-1.5 bg-ground text-soft">{say(TAKES.no)}</span>}
                      {x.match && x.news.length > 0 && <span className="hint ml-2">{x.news.map(fieldName).join(', ')}</span>}
                      {x.problems.map((p, i) => <span key={i} className="mt-1 block text-[0.94rem] font-medium text-amber">{say(p)}</span>)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!shown.length && <p className="px-5 py-8 text-soft">{t('Nothing here.', 'এখানে কিছু নেই।')}</p>}
        </div>
        {(same.length > 0 || empty > 0) && <p className="hint">{[same.length && t(`${same.length} people are already here with the same details.`, `${same.length} জনের তথ্য আগের মতোই আছে।`), empty && t(`${empty} rows without a name are left out.`, `নাম নেই এমন ${empty}টি সারি বাদ গেছে।`)].filter(Boolean).join(' ')}</p>}
      </div>

      {(isNew.length > 0 || said) && (
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2.5 rounded-xl border border-line px-4 py-3.5">
          <div className="min-w-52 flex-1"><p className="font-bold">{t('Do they all take part?', 'সবাই কি অংশ নিচ্ছেন?')}</p>
            <p className="hint">{said ? t(`The column “${said.title}” says it: ${going.filter(x => x.data.takesPart === 'no').length} do not take part.`, `“${said.title}” কলাম থেকে নেওয়া: ${going.filter(x => x.data.takesPart === 'no').length} জন অংশ নিচ্ছেন না।`) : t('Whoever does not gets no card, no invitation and no fee. You can change it for each person in the list.', 'যিনি অংশ নিচ্ছেন না তাঁর কার্ড, আমন্ত্রণ বা ফি হয় না। তালিকায় প্রত্যেকের জন্য এটি বদলানো যায়।')}</p></div>
          {!said && <Choice small hideLabel label={t('New people', 'নতুন মানুষ')} value={options.joining} onChange={v => setOptions({ ...options, joining: v })} options={[{ value: 'yes', label: t('All take part', 'সবাই অংশ নিচ্ছেন') }, { value: 'no', label: t('I choose later', 'পরে বেছে নেব') }]} />}
        </div>
      )}

      <div>
        <Fold title={t('Columns and spelling', 'কলাম ও বানান')} hint={extra.length ? t(`${extra.length} extra columns: ${extra.map(c => c.title).join(', ')}`, `${extra.length}টি বাড়তি কলাম: ${extra.map(c => c.title).join(', ')}`) : t('only if something looks wrong', 'কিছু ভুল মনে হলে')}>
          <div className="grid gap-x-5 gap-y-3 sm:grid-cols-3">{read.columns.filter(c => c.filled && (c.title || c.use)).map(c => <Select key={c.at} small quiet label={c.title || t(`Column ${c.at + 1}`, `কলাম ${c.at + 1}`)} value={c.use} onChange={v => setColumn(c, v)} options={uses} />)}</div>
          <div className="flex flex-col gap-3.5 border-t border-line pt-4">
            <Tick checked={options.spelling} onChange={v => setOptions({ ...options, spelling: v })} label={t('Same spelling for departments and districts', 'বিভাগ ও জেলার বানান একরকম')} hint={spelled.length ? <Samples list={spelled} /> : t('Nothing to change', 'বদলানোর কিছু নেই')} />
            <Tick checked={options.names} onChange={v => setOptions({ ...options, names: v })} label={t('Names in normal letters', 'নাম স্বাভাবিক অক্ষরে')} hint={named.length ? <Samples list={named} /> : t('Nothing to change', 'বদলানোর কিছু নেই')} />
            {zero > 0 && <p className="hint">{t(`The first 0 was put back in ${zero} mobile numbers.`, `${zero}টি মোবাইল নম্বরে শুরুর ০ ফিরিয়ে দেওয়া হয়েছে।`)}</p>}
            {read.columns.some(c => c.use === 'persons') && <Choice small label={t('The guest column counts', 'অতিথির কলামে গণনা')} value={options.guests} onChange={v => setOptions({ ...options, guests: v })} options={[{ value: 'total', label: t('Everyone', 'নিজেসহ সবাই') }, { value: 'extra', label: t('Extra guests only', 'শুধু বাড়তি অতিথি') }]} />}
          </div>
        </Fold>
      </div>
      {input}
      <span className="sr-only" lang={lang} />
    </Dialog>
  );
}

/** A small look at a photo that is still on this computer. It is opened only when its row comes into sight. */
const Face = ({ file }: { file: File }) => <WhenSeen className="h-12 w-10 overflow-hidden rounded-md bg-ground"><Local file={file} /></WhenSeen>;
function Local({ file }: { file: File }) {
  const [url, setUrl] = useState('');
  useEffect(() => { const u = URL.createObjectURL(file); setUrl(u); return () => URL.revokeObjectURL(u); }, [file]);
  return url ? <img src={url} alt={file.name} title={file.name} decoding="async" className="size-full object-cover" /> : null;
}

const groups = (list: { from: string; to: string }[]) => {
  const m = new Map<string, number>();
  list.forEach(c => m.set(`${c.from}\n${c.to}`, (m.get(`${c.from}\n${c.to}`) ?? 0) + 1));
  return [...m].map(([k, n]) => { const [from, to] = k.split('\n'); return { from, to, n }; }).sort((a, b) => b.n - a.n);
};

function Samples({ list }: { list: { from: string; to: string; n: number }[] }) {
  const { t } = useApp(), [more, setMore] = useState(false);
  return (
    <>
      {(more ? list : list.slice(0, 4)).map(c => <span key={c.from + c.to} className="block"><s>{c.from}</s> <span className="font-medium text-ink">{c.to}</span>{c.n > 1 && ` × ${c.n}`}</span>)}
      {list.length > 4 && <button type="button" className="link mt-0.5" onClick={e => { e.preventDefault(); setMore(!more); }}>{more ? t('Show less', 'কম দেখান') : t(`Show all ${list.length}`, `সব ${list.length}টি দেখান`)}</button>}
    </>
  );
}
