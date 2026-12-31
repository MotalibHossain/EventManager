import type { Photo } from '@/cards/types';
import { now, stop, type Env } from './env';
import type { Ctx, Member } from './session';

// Pictures live in the database, as base64 text: photos of members, logos, signatures and receipts.

const MOST = 1_300_000; // one row of the database holds at most 2 MB, and base64 makes a picture a third longer
export const usualRoom = (env: Env) => Math.max(1, Number(env.SPACE_MB) || 60);

/** Tell a picture by its first bytes, not by the name or type somebody claims. */
function kind(b: Uint8Array) {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if ([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((x, i) => b[i] === x)) return 'image/png';
  return null;
}
/** What may prove a payment: a picture or a PDF. */
export const proofKind = (b: Uint8Array) => kind(b) ?? (Buffer.from(b.slice(0, 5)).toString('latin1') === '%PDF-' ? 'application/pdf' : null);
/** The largest file that fits. */
export const MOST_FILE = MOST;
const b64 = (b: ArrayBuffer) => Buffer.from(b).toString('base64');

export async function saveFile(c: Member): Promise<Photo> {
  const tooLarge = () => stop('This picture is too large', 'চিত্রটি বেশি বড়', 413);
  if (Number(c.req.headers.get('content-length')) > 2 * MOST) tooLarge();
  const form = await c.req.formData(), file = form.get('file') as unknown, thumb = form.get('thumb') as unknown, width = Math.round(Number(form.get('width'))), height = Math.round(Number(form.get('height')));
  if (!(file instanceof Blob) || !(width > 0 && height > 0 && width < 20_000 && height < 20_000)) return stop('This is not a picture', 'এটি কোনো চিত্র নয়');
  if (file.size > MOST) tooLarge();
  const bytes = await file.arrayBuffer(), mime = (form.get('as') === 'proof' ? proofKind : kind)(new Uint8Array(bytes)) ?? stop('Only JPG and PNG pictures can be saved', 'শুধু JPG ও PNG চিত্র রাখা যায়');
  const small = thumb instanceof Blob && thumb.size < 200_000 ? await thumb.arrayBuffer() : null, little = small && kind(new Uint8Array(small)) ? b64(small) : null, data = b64(bytes);
  const id = await fileId(bytes), size = data.length + (little?.length ?? 0), db = c.env.DB;

  const s = await db.prepare('select used, mb, (select 1 from files where space_id = ?1 and id = ?2) as had from spaces where id = ?1').bind(c.who.space, id).first<{ used: number; mb: number | null; had: number | null }>();
  if (!s!.had) {
    const mb = s!.mb ?? usualRoom(c.env);
    if (s!.used + size > mb * 1_000_000) stop(`Your room for pictures is full (${mb} MB). Remove old events, or ask the owner of this website for more.`, `ছবির জায়গা শেষ (${mb} MB)। পুরোনো অনুষ্ঠান মুছুন, অথবা এই ওয়েবসাইটের মালিকের কাছে আরও জায়গা চান।`, 413);
    const [made] = await db.batch([db.prepare('insert into files (space_id, id, mime, width, height, size, thumb, created_at, data) values (?, ?, ?, ?, ?, ?, ?, ?, ?) on conflict do nothing returning id').bind(c.who.space, id, mime, width, height, size, little, now(), data)]);
    if (made.results.length) await db.prepare('update spaces set used = used + ?, tidy = 1 where id = ?').bind(size, c.who.space).run();
  }
  return { id, w: width, h: height };
}

const fileId = async (bytes: ArrayBuffer) => Buffer.from(await crypto.subtle.digest('SHA-256', bytes)).toString('hex').slice(0, 24);
/** The proof of a payment, sent by somebody without an account. Null when there is no room: strangers may fill only a part of it, so the organisation can always save its own pictures. */
export async function saveProof(env: Env, space: string, bytes: ArrayBuffer, mime: string): Promise<string | null> {
  const id = await fileId(bytes), data = b64(bytes), db = env.DB, s = await db.prepare('select used, mb, (select 1 from files where space_id = ?1 and id = ?2) as had from spaces where id = ?1').bind(space, id).first<{ used: number; mb: number | null; had: number | null }>();
  if (!s) return null;
  if (s.had) return id;
  if (s.used + data.length > (s.mb ?? usualRoom(env)) * 800_000) return null;
  // Its measures are never asked for, so they are not read from the file.
  const made = await db.prepare('insert into files (space_id, id, mime, width, height, size, thumb, created_at, data) values (?, ?, ?, 1, 1, ?, null, ?, ?) on conflict do nothing returning id').bind(space, id, mime, data.length, now(), data).first();
  if (made) await db.prepare('update spaces set used = used + ?, tidy = 1 where id = ?').bind(data.length, space).run();
  return id;
}

export const picture = (data: string, mime: string, cache: string) => {
  const bytes = Buffer.from(data, 'base64');
  return new Response(bytes, { headers: { 'content-type': bytes[0] === 0xff ? 'image/jpeg' : mime, 'cache-control': cache, 'content-security-policy': "default-src 'none'; sandbox", ...(mime === 'application/pdf' ? { 'content-disposition': 'attachment; filename="payment-proof.pdf"' } : {}) } });
};

/** Photos of members are personal: they are only shown to people of the same organisation who are signed in. */
export async function showFile(c: Ctx, id: string) {
  if (!c.who) return new Response('Please log in', { status: 401 });
  const small = c.url.searchParams.get('s') === 'thumb';
  const f = await c.env.DB.prepare(`select mime, ${small ? 'coalesce(thumb, data)' : 'data'} as data from files where space_id = ? and id = ?`).bind(c.who.space, id).first<{ mime: string; data: string }>();
  // The id is made from the picture itself, so what it points to can never change and may be kept for good.
  return f ? picture(f.data, f.mime, 'private, max-age=31536000, immutable') : new Response('Not found', { status: 404 });
}

/** Every night: things removed two months ago go for good, and with them the pictures nobody uses any more. */
export async function tidy(env: Env) {
  const db = env.DB, old = new Date(Date.now() - 60 * 864e5).toISOString(), week = new Date(Date.now() - 7 * 864e5).toISOString();
  await db.batch([
    db.prepare('update spaces set tidy = 1 where id in (select space_id from events where deleted_at < ?1)').bind(old),
    ...['payments', 'people', 'events'].map(t => db.prepare(`delete from ${t} where deleted_at < ?`).bind(old)),
  ]);
  const { results } = await db.prepare('select id from spaces where tidy = 1 limit 8').all<{ id: string }>();
  // Every place that can name a picture. D1 joins at most five questions into one, so each place is asked by itself.
  const inside = (table: string, column: string, key: string, own = 'space_id') => `select t.value from ${table} x, json_tree(x.${column}) t where x.${own} = ?1 and t.key = '${key}' and t.type = 'text'`;
  const places = [
    `select json_extract(photo, '$.id') from people where space_id = ?1 and json_extract(photo, '$.id') is not null`, `select json_extract(data, '$.receipt.id') from payments where space_id = ?1 and json_extract(data, '$.receipt.id') is not null`,
    'select proof_file from payment_submissions where space_id = ?1 and proof_file is not null',
    inside('events', 'data', 'id'), inside('people', 'card', 'src'), inside('event_designs', 'data', 'src'), inside('designs', 'data', 'src'), inside('spaces', 'settings', 'id', 'id'),
    // The logo of the website lies with the pictures of the super admin.
    `select json_extract(value, '$.logo.id') from site where key = 'look' and json_extract(value, '$.logo.id') is not null`,
  ];
  for (const { id } of results) await db.batch([
    db.prepare(`delete from files where space_id = ?1 and created_at < ?2 ${places.map(q => `and id not in (${q})`).join(' ')}`).bind(id, week),
    db.prepare('update spaces set tidy = 0, used = (select coalesce(sum(size), 0) from files where space_id = ?1) where id = ?1').bind(id),
  ]);
  return results.length;
}
export const roomOf = async (c: Member) => {
  const s = await c.env.DB.prepare('select used, mb from spaces where id = ?').bind(c.who.space).first<{ used: number; mb: number | null }>();
  return { used: s?.used ?? 0, mb: s?.mb ?? usualRoom(c.env) };
};
