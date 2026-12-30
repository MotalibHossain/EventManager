import type { Env } from './env';

// Small helpers for the database (SQLite). On Cloudflare's free plan a request may compute for about 10 milliseconds and
// ask the database 50 questions, so long lists are put together inside the database and passed on as they are.

/** JSON that is ready to be sent. */
export class Raw { constructor(public text: string) {} }
/** Text from the database that already is JSON, treated as what it will be once the browser has read it. */
export const raw = <T>(text: string) => new Raw(text) as unknown as T;
export const textOf = (v: unknown): string => (v instanceof Raw ? v.text : JSON.stringify(v) ?? 'true');

const path = (key: string) => `$."${key.replace(/["\\]/g, '')}"`;
/**
 * Replace or add single entries of a JSON column and leave the others as they are, in one step, so two people who change
 * different things at the same moment never undo each other. At most 15 entries fit in one call of json_set.
 */
export function merge(column: string, patch: Record<string, unknown>) {
  const entries = Object.entries(patch).filter(([, v]) => v !== undefined);
  let sql = column;
  for (let i = 0; i < entries.length; i += 15) sql = `json_set(${sql}, ${entries.slice(i, i + 15).map(() => '?, json(?)').join(', ')})`;
  return { sql, args: entries.flatMap(([k, v]) => [path(k), JSON.stringify(v)]) };
}

/** One person as the pages expect it, made by the database. */
export const PERSON = `json_object('id', id, 'sl', sl, 'data', json(data), 'photo', json(photo), 'crop', json(crop), 'card', json(card), 'code', code, 'madeAt', made_at, 'printedAt', printed_at, 'arrivedAt', arrived_at, 'invitedAt', invited_at, 'answer', answer, 'updatedAt', updated_at) as j`;
/** Rows with one JSON text each, as one JSON list. */
export const list = (rows: { j: string }[]) => `[${rows.map(r => r.j).join(',')}]`;

export const all = async <T>(s: D1PreparedStatement) => (await s.all<T>()).results;
export const people = async (env: Env, space: string, event: string) =>
  list(await all<{ j: string }>(env.DB.prepare(`select ${PERSON} from people where space_id = ? and event_id = ? and deleted_at is null order by sl, created_at`).bind(space, event)));

/** Lists travel into a question as one JSON text. The database takes at most 2 MB in one, so long lists go in parts. */
export function parts<T>(rows: T[], most = 900_000) {
  const out: string[] = [];
  let now: string[] = [], size = 0;
  for (const r of rows) {
    const s = JSON.stringify(r);
    if (now.length && size + s.length > most) { out.push(`[${now.join(',')}]`); now = []; size = 0; }
    now.push(s); size += s.length + 1;
  }
  if (now.length) out.push(`[${now.join(',')}]`);
  return out;
}
