import { useEffect, useRef, useState } from 'react';
import { setPhotos } from '@/client/api';
import type { Photo } from '@/cards/types';
import { isPicture, matchPhotos } from '@/excel/photos';
import { reason, statusOfError, steady, uploadPhoto } from '@/lib/photos';
import { useApp } from './app';
import { useEvent } from './event';
import { Dialog, Icon, Progress } from './ui';

type Job = { id: string; file: File };
type Left = { file: File; url: string };
/** Photos that were chosen together with an Excel file. `after` runs once they are saved. */
export type Chosen = { hits: Job[]; rest: File[]; after?: () => void };

/** So many photos are written to their people at once. What is saved stays saved, also when the connection breaks later. */
const PART = 20, FIRST_LEFT = 24;
const named = (files: File[]) => `${files.slice(0, 3).map(f => f.name).join(', ')}${files.length > 3 ? ' …' : ''}`;

export function PhotoMatch({ first, onClose, onNoPhoto }: { first?: Chosen; onClose: () => void; onNoPhoto: () => void }) {
  const { t, say, save, waiting } = useApp(), { event, people, putPeople } = useEvent();
  const [work, setWork] = useState<{ done: number; total: number } | null>(null), [left, setLeft] = useState<Left[]>([]), [most, setMost] = useState(FIRST_LEFT), [placed, setPlaced] = useState(0);
  const [failed, setFailed] = useState<{ jobs: Job[]; why: string }>({ jobs: [], why: '' }), [broken, setBroken] = useState<File[]>([]);
  const files = useRef<HTMLInputElement>(null), folder = useRef<HTMLInputElement>(null), begun = useRef(false), closed = useRef(false), urls = useRef<string[]>([]), latest = useRef(people);
  latest.current = people;

  const attach = async (jobs: Job[]) => {
    if (!jobs.length) return;
    const queue = [...jobs], ready: (Job & { photo: Photo })[] = [], again: Job[] = [], bad: File[] = [];
    let done = 0, why = '', stop = false, line = Promise.resolve();
    const write = () => {
      const part = ready.splice(0);
      if (part.length) line = line.then(async () => {
        // The same photo once more changes nothing, so the card of this person stays as it is.
        const rows = part.filter(x => latest.current.find(p => p.id === x.id)?.photo?.id !== x.photo.id).map(({ id, photo }) => ({ id, photo }));
        const r = rows.length ? await save(steady(() => setPhotos(event.id, rows))) : [];
        if (!r) { again.push(...part.map(({ id, file }) => ({ id, file }))); return; }
        if (r.length) putPeople(r);
        setPlaced(n => n + part.length);
      });
    };
    setFailed({ jobs: [], why: '' }); setBroken([]); setWork({ done, total: jobs.length }); waiting(true);
    // Four at a time keeps a phone connection busy without choking it.
    await Promise.all(Array.from({ length: 4 }, async () => {
      for (let x = queue.shift(); x; x = queue.shift()) {
        if (stop || closed.current) { again.push(x); continue; }
        try { ready.push({ ...x, photo: await uploadPhoto(x.file) }); if (ready.length >= PART) write(); } catch (e) {
          const status = statusOfError(e);
          if (status === undefined) bad.push(x.file); else { again.push(x); why ||= reason(e, say); }
          // No room left, or logged out: every other photo would fail in the same way.
          if (status === 401 || status === 413) stop = true;
        }
        setWork({ done: ++done, total: jobs.length });
      }
    }));
    write();
    await line;
    setFailed({ jobs: again, why }); setBroken(bad); setWork(null); waiting(false);
  };
  const keepLeft = (rest: File[]) => {
    urls.current.forEach(u => URL.revokeObjectURL(u));
    const list = rest.map(file => ({ file, url: URL.createObjectURL(file) }));
    urls.current = list.map(l => l.url); setLeft(list); setMost(FIRST_LEFT);
  };
  const take = (chosen: FileList | null) => {
    const { hits, rest } = matchPhotos(Array.from(chosen ?? []).filter(isPicture), people);
    keepLeft(rest);
    attach(hits.map(h => ({ id: h.person.id, file: h.file })));
  };
  useEffect(() => {
    closed.current = false;
    if (first && !begun.current) { begun.current = true; keepLeft(first.rest); attach(first.hits).then(first.after); }
    return () => { closed.current = true; urls.current.forEach(u => URL.revokeObjectURL(u)); };
  }, []);
  const missing = people.filter(p => !p.photo).length;

  return (
    <Dialog title={t('Add photos', 'ছবি যোগ করুন')} onClose={onClose} size={left.length ? 'l' : 'm'} ask={Boolean(work)} foot={placed > 0 && !work ? <button className="btn btn-main" onClick={onClose}>{t('Done', 'শেষ')}</button> : undefined}>
      {!first && <p className="max-w-prose">{t('Choose all photos at once. Each one goes to the right person when its file name has their ID, mobile number, SL or name, for example 26800123.jpg.', 'সব ছবি একসঙ্গে বেছে নিন। ফাইলের নামে আইডি, মোবাইল, ক্রম বা নাম থাকলে ছবি নিজেই সঠিক মানুষের কাছে যাবে। যেমন: 26800123.jpg')}</p>}
      {work ? <><Progress done={work.done} total={work.total} text={t(`Saving photo ${work.done} of ${work.total}`, `${work.total}টির মধ্যে ${work.done}টি ছবি সংরক্ষিত`)} /><p className="hint">{t('Please keep this window open until all photos are saved.', 'সব ছবি সংরক্ষণ হওয়া পর্যন্ত এই উইন্ডোটি খোলা রাখুন।')}</p></> : (
        <>
          {placed > 0 && <p className="font-medium text-green" role="status">{t(`${placed} photos added.`, `${placed}টি ছবি যোগ হয়েছে।`)}</p>}
          {failed.jobs.length > 0 && (
            <div role="alert" className="flex flex-wrap items-center gap-3 rounded-lg bg-red-wash px-3.5 py-2.5 font-medium text-red">
              <Icon name="warn" size={19} /><span className="min-w-0 flex-1 break-words">{t(`${failed.jobs.length} photos not saved: ${named(failed.jobs.map(j => j.file))}`, `${failed.jobs.length}টি ছবি সংরক্ষণ হয়নি: ${named(failed.jobs.map(j => j.file))}`)}{failed.why && <span className="block">{failed.why}</span>}</span>
              <button className="btn btn-sm" onClick={() => attach(failed.jobs)}>{t('Try again', 'আবার চেষ্টা করুন')}</button>
            </div>
          )}
          {broken.length > 0 && <p role="alert" className="flex gap-2.5 rounded-lg bg-amber-wash px-3.5 py-2.5 font-medium text-amber"><Icon name="warn" size={19} className="mt-0.5 shrink-0" /><span className="min-w-0 break-words">{t(`Could not open: ${named(broken)}. Save them as JPG or PNG and choose them again.`, `খোলা যায়নি: ${named(broken)}। JPG বা PNG হিসেবে সেভ করে আবার বাছুন।`)}</span></p>}
          {placed > 0 && missing > 0 && <p>{t(`${missing} people still without a photo.`, `${missing} জনের এখনো ছবি নেই।`)} <button className="link" onClick={onNoPhoto}>{t('Show them', 'দেখুন')}</button></p>}
          <div className="flex flex-wrap gap-2">
            <button className={`btn ${placed ? '' : 'btn-main'}`} onClick={() => files.current!.click()}>{t('Choose photos', 'ছবি বাছুন')}</button>
            <button className="btn" onClick={() => folder.current!.click()}>{t('Choose a whole folder', 'পুরো ফোল্ডার বাছুন')}</button>
          </div>
        </>
      )}
      <input ref={files} type="file" accept="image/*" multiple hidden onChange={e => { take(e.target.files); e.target.value = ''; }} />
      <input ref={r => { folder.current = r; r?.setAttribute('webkitdirectory', ''); }} type="file" hidden onChange={e => { take(e.target.files); e.target.value = ''; }} />
      {left.length > 0 && !work && (
        <div className="flex flex-col gap-3">
          <h3>{t(`Whose photos are these? (${left.length})`, `এই ছবিগুলো কার? (${left.length})`)}</h3>
          <ul className="grid gap-3 sm:grid-cols-2">
            {left.slice(0, most).map(l => (
              <li key={l.url} className="flex items-center gap-3 rounded-xl border border-line p-2.5">
                <img src={l.url} alt="" loading="lazy" decoding="async" className="h-20 w-16 shrink-0 rounded-md object-cover" />
                <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <span className="truncate text-[0.92rem] text-soft" title={l.file.name}>{l.file.name}</span>
                  <select className="input input-sm" aria-label={t(`Person in ${l.file.name}`, `${l.file.name} কার ছবি`)} defaultValue="" onChange={async e => {
                    const person = people.find(p => p.id === e.target.value);
                    if (!person) return;
                    setLeft(x => x.filter(y => y !== l));
                    await attach([{ id: person.id, file: l.file }]);
                  }}>
                    <option value="" disabled>{t('Choose a person', 'নাম বাছুন')}</option>
                    {people.map(p => <option key={p.id} value={p.id}>{p.sl}. {p.data.name || p.data.name_bn}{p.photo ? ' ✓' : ''}</option>)}
                  </select>
                </div>
              </li>
            ))}
          </ul>
          {left.length > most && <button className="btn self-start" onClick={() => setMost(n => n + FIRST_LEFT)}>{t('Show more', 'আরও দেখান')}</button>}
        </div>
      )}
    </Dialog>
  );
}
