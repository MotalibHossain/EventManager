import type { BackupHead, BackupTable } from '@/lib/api';
import type { Settings } from '@/lib/types';
import { all, merge, parts, raw } from './data';
import { json, newCode, now, stop } from './env';
import type { Member } from './session';

// A backup holds everything of one organisation except its accounts. Backups of the first website (ARRP Events) fit too.
// Whatever a file claims, rows are only ever written into the space of the person who is signed in.

type Row = Record<string, unknown>;
/** What makes a row unique, its columns with JSON, its other columns, and how many rows travel at a time. */
const TABLES = {
  events: { key: ['id'], json: ['data'], rest: ['design_id', 'created_at', 'updated_at', 'deleted_at'], part: 50 },
  event_designs: { key: ['event_id', 'design_id'], json: ['data'], rest: ['updated_at'], part: 20 },
  designs: { key: ['id'], json: ['data'], rest: ['position', 'updated_at'], part: 20 },
  people: { key: ['event_id', 'id'], json: ['data', 'photo', 'crop', 'card'], rest: ['sl', 'code', 'made_at', 'printed_at', 'arrived_at', 'invited_at', 'answer', 'answered_at', 'created_at', 'updated_at', 'deleted_at'], part: 500 },
  payments: { key: ['event_id', 'id'], json: ['data'], rest: ['created_at', 'updated_at', 'deleted_at'], part: 500 },
  payment_submissions: { key: ['event_id', 'id'], json: ['data'], rest: ['person_id', 'proof_file', 'status', 'reject_reason', 'created_at', 'updated_at'], part: 500 },
} as const;
const tableOf = (name: string) => (Object.hasOwn(TABLES, name) ? TABLES[name as BackupTable] : stop('This backup file is not complete', 'ব্যাকআপ ফাইলটি সম্পূর্ণ নয়'));

export const backupHead = async (c: Member): Promise<BackupHead> => {
  const s = await c.env.DB.prepare('select settings from spaces where id = ?').bind(c.who.space).first<{ settings: string }>();
  const files = await all<BackupHead['files'][number]>(c.env.DB.prepare('select id, mime, width, height from files where space_id = ? order by id').bind(c.who.space));
  return raw(`{"kind":"eventmanager-backup","version":3,"madeAt":${json(now())},"settings":${s?.settings ?? '{}'},"files":${json(files)}}`);
};

/** The next part of a table, after the given row. An empty `next` means that was the last part. */
export const backupRows = async (c: Member, table: BackupTable, after: string): Promise<{ rows: Row[]; next: string }> => {
  const { key, json: texts, rest, part } = tableOf(table), at = key.join(` || '/' || `), cols = [...key, ...rest];
  const rows = await all<{ at: string; j: string }>(c.env.DB.prepare(`select ${at} as at, json_object(${[...cols.map(k => `'${k}', ${k}`), ...texts.map(k => `'${k}', json(${k})`)].join(', ')}) as j from ${table} where space_id = ? and ${at} > ? order by ${at} limit ${part}`).bind(c.who.space, after));
  return raw(`{"rows":[${rows.map(r => r.j).join(',')}],"next":${json(rows.length < part ? '' : rows.at(-1)!.at)}}`);
};

const text = (v: unknown, most = 60) => (typeof v === 'string' && v ? v.slice(0, most) : null);
const date = (v: unknown) => (typeof v === 'string' && !Number.isNaN(Date.parse(v)) ? new Date(v).toISOString() : null);
/** Put rows from a backup back. Rows with the same id are replaced; nothing else is touched. */
export const restoreRows = async (c: Member, table: BackupTable, rows: Row[]) => {
  const { key, json: texts, rest } = tableOf(table), t = now();
  if (!Array.isArray(rows) || rows.length > 500) stop('This backup file is not complete', 'ব্যাকআপ ফাইলটি সম্পূর্ণ নয়');
  const clean = rows.map(r => {
    const out: Row = {};
    for (const k of key) out[k] = text(r[k]) ?? stop('This backup file is not complete', 'ব্যাকআপ ফাইলটি সম্পূর্ণ নয়');
    for (const k of texts) out[k] = r[k] && typeof r[k] === 'object' ? JSON.stringify(r[k]) : k === 'data' ? '{}' : null;
    for (const k of rest) out[k] = k.endsWith('_at') ? (date(r[k]) ?? (k === 'created_at' || k === 'updated_at' ? t : null)) : k === 'sl' || k === 'position' ? Math.round(Number(r[k])) || 0 : k === 'answer' ? (r[k] === 'yes' || r[k] === 'no' ? r[k] : null) : k === 'status' ? (r[k] === 'verified' || r[k] === 'rejected' ? r[k] : 'pending') : k === 'reject_reason' ? text(r[k], 600) : k === 'proof_file' ? text(r[k]) : k === 'person_id' ? (text(r[k]) ?? '') : (text(r[k]) ?? (k === 'code' ? newCode() : 'arc'));
    return out;
  });
  const cols = [...key, ...texts, ...rest], others = cols.filter(k => !(key as readonly string[]).includes(k)), db = c.env.DB;
  await db.batch(parts(clean).map(p => db.prepare(`insert into ${table} (space_id, ${cols.join(', ')}) select ?1, ${cols.map(k => `json_extract(value, '$.${k}')`).join(', ')} from json_each(?2) where true
    on conflict (space_id, ${key.join(', ')}) do update set ${others.map(k => `${k} = excluded.${k}`).join(', ')}`).bind(c.who.space, p)));
};
export const restoreSettings = async (c: Member, s: Partial<Settings>) => {
  const m = merge('settings', s), name = (s.org?.en || s.org?.bn || '').slice(0, 140);
  await c.env.DB.prepare(`update spaces set settings = ${m.sql}${name ? ', name = ?' : ''}, tidy = 1 where id = ?`).bind(...m.args, ...(name ? [name] : []), c.who.space).run();
};
