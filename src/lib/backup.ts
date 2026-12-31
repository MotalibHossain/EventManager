import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import { backupHead, backupRows, restoreRows, restoreSettings, type Backup, type BackupTable, type Result } from '@/client/api';

type Report = (done: number, total: number) => void;
type Row = Backup['tables']['people'][number];
/** In this order, so that every row finds the event it belongs to. */
const ORDER: BackupTable[] = ['events', 'designs', 'event_designs', 'people', 'payments', 'payment_submissions'];
async function must<T>(r: Promise<Result<T>>) { const x = await r; if (!x.ok) throw new Error(x.error.en); return x.data; }
/** Do the same for every item, a few at a time. */
async function each<T>(list: T[], work: (x: T) => Promise<void>, report: (done: number) => void, atOnce = 5) {
  let next = 0, done = 0;
  await Promise.all(Array.from({ length: atOnce }, async () => { while (next < list.length) { await work(list[next++]); report(++done); } }));
}

/** Everything of an organisation except its accounts, as one file: events, people, designs, settings and all pictures. */
export async function makeBackup(report: Report) {
  const head = await must(backupHead()), tables = {} as Backup['tables'], files: Record<string, [Uint8Array, { level: 0 | 6 }]> = {};
  for (const table of ORDER) {
    tables[table] = [];
    for (let at = ''; ;) { const { rows, next } = await must(backupRows(table, at)); tables[table].push(...rows); if (!next) break; at = next; }
  }
  files['data.json'] = [strToU8(JSON.stringify({ ...head, tables })), { level: 6 }];
  await each(head.files, async f => {
    for (const [name, url] of [[`files/${f.id}`, `/files/${f.id}`], [`thumbs/${f.id}`, `/files/${f.id}?s=thumb`]]) {
      const r = await fetch(url);
      if (!r.ok) throw new Error(`picture ${f.id}`);
      files[name] = [new Uint8Array(await r.arrayBuffer()), { level: 0 }];
    }
  }, done => report(done, head.files.length));
  return new Blob([zipSync(files) as BlobPart], { type: 'application/zip' });
}

/** Rows in parcels that the server accepts: at most about 1 MB each. */
function parcels(rows: Row[]) {
  const out: Row[][] = [];
  let size = Infinity;
  for (const r of rows) {
    const n = JSON.stringify(r).length;
    if (size + n > 1_000_000 || out.at(-1)!.length >= 200) { out.push([]); size = 0; }
    out.at(-1)!.push(r); size += n;
  }
  return out;
}

/** Put a backup into this account. What the backup holds replaces the same items here; anything else stays. */
export async function restoreBackup(file: File, report: Report) {
  const zip = unzipSync(new Uint8Array(await file.arrayBuffer()));
  if (!zip['data.json']) throw new Error('not a backup');
  const b = JSON.parse(strFromU8(zip['data.json'])) as Backup;
  // The first website was made for one organisation, ARRP. Its backups still fit.
  if (!['eventmanager-backup', 'arrp-events-backup'].includes(b.kind)) throw new Error('not a backup');
  const total = b.files.length + ORDER.reduce((n, t) => n + (b.tables[t]?.length ?? 0), 0);
  // Pictures first, so no card is ever without its photo.
  await each(b.files, async f => {
    const data = zip[`files/${f.id}`], thumb = zip[`thumbs/${f.id}`];
    if (!data) return;
    const form = new FormData();
    form.set('file', new Blob([data as BlobPart])); form.set('width', String(f.width)); form.set('height', String(f.height)); if (f.mime === 'application/pdf') form.set('as', 'proof');
    if (thumb && thumb.length !== data.length) form.set('thumb', new Blob([thumb as BlobPart]));
    const r = await fetch('/api/files', { method: 'POST', headers: { 'x-em': '1' }, body: form });
    if (!r.ok) throw new Error((await r.json().catch(() => null) as { error?: { en: string } } | null)?.error?.en ?? `picture ${f.id}`);
  }, done => report(done, total), 3);
  await must(restoreSettings(b.settings));
  let done = b.files.length;
  for (const table of ORDER) for (const rows of parcels(b.tables[table] ?? [])) { await must(restoreRows(table, rows)); done += rows.length; report(done, total); }
  return { events: b.tables.events.length, people: b.tables.people.length, pictures: b.files.length };
}
