import { DAY, HOUR, fingerprint, inFuture, now, randomText, stop, type Env } from './env';

/** The person behind a request. `space` is the organisation; nothing outside it can be reached. */
export type Who = { id: string; name: string; email: string; role: 'owner' | 'editor'; verified: boolean; space: string; spaceName: string; admin: boolean; session: string };
export type Ctx = {
  env: Env; req: Request; url: URL; who: Who | null;
  /** Headers that go back with the answer, such as the sign-in cookie. */
  out: Headers;
  /** The organisation that stands in front of the address, when there is one: /iTechEys/i/CODE. */
  club?: string;
  /** Work that may go on after the answer was sent. */
  later: (work: Promise<unknown>) => void;
};
export type Member = Ctx & { who: Who };

/** The super admin is one fixed account. Its name, email and password come from the .env file, not from the database. */
export const SUPER = 'super';
const KEEP = 30 * DAY;

const safe = (url: URL) => url.protocol === 'https:';
const cookieName = (url: URL) => (safe(url) ? '__Host-em' : 'em');
const cookie = (url: URL, name: string, value: string, seconds: number, hidden = true) => `${name}=${value}; Path=/; Max-Age=${seconds}; SameSite=Lax${hidden ? '; HttpOnly' : ''}${safe(url) ? '; Secure' : ''}`;
export const readCookie = (req: Request, name: string) => req.headers.get('cookie')?.split(/;\s*/).find(c => c.startsWith(name + '='))?.slice(name.length + 1);

const adminEmail = (env: Env) => env.ADMIN_EMAIL?.trim().toLowerCase() || '';
/** The password that stands in the example file is known to everybody, so it does not open anything. */
export const adminReady = (env: Env) => Boolean(adminEmail(env) && env.ADMIN_PASSWORD && env.ADMIN_PASSWORD.length >= 8 && !/^(at least 8 characters|change-?me.*|your-?password.*)$/i.test(env.ADMIN_PASSWORD));
export const isAdminEmail = (env: Env, mail: string) => adminEmail(env) !== '' && adminEmail(env) === mail;
/** Changes when the email or password in the settings changes, which signs the super admin out everywhere. */
export const adminStamp = (env: Env) => fingerprint(`${adminEmail(env)}\n${env.ADMIN_PASSWORD}`);

export async function startSession(c: Ctx, userId: string, stamp = '') {
  const key = randomText(32), t = now();
  await c.env.DB.batch([
    c.env.DB.prepare('insert into sessions (id, user_id, stamp, created_at, seen_at, expires_at) values (?, ?, ?, ?, ?, ?)').bind(await fingerprint(key), userId, stamp, t, t, inFuture(KEEP)),
    c.env.DB.prepare('update users set seen_at = ? where id = ?').bind(t, userId),
  ]);
  c.out.append('set-cookie', cookie(c.url, cookieName(c.url), key, KEEP / 1000));
  // Only tells the first page to show "My events" instead of "Log in". It opens nothing.
  c.out.append('set-cookie', cookie(c.url, 'em_in', '1', KEEP / 1000, false));
}

export async function endSession(c: Ctx) {
  if (c.who) await c.env.DB.prepare('delete from sessions where id = ?').bind(c.who.session).run();
  c.out.append('set-cookie', cookie(c.url, cookieName(c.url), '', 0));
  c.out.append('set-cookie', cookie(c.url, 'em_in', '', 0, false));
}

type Row = { session: string; stamp: string; used: string; id: string; name: string; email: string; role: 'owner' | 'editor'; verified_at: string | null; space_id: string; space_name: string };
export async function whoIs(env: Env, req: Request, url: URL, later: Ctx['later']): Promise<Who | null> {
  const key = readCookie(req, cookieName(url));
  if (!key || key.length > 100) return null;
  const r = await env.DB.prepare(`select s.id as session, s.stamp, s.seen_at as used, u.id, u.name, u.email, u.role, u.verified_at, u.space_id, p.name as space_name
    from sessions s join users u on u.id = s.user_id join spaces p on p.id = u.space_id where s.id = ? and s.expires_at > ? and u.blocked_at is null`).bind(await fingerprint(key), now()).first<Row>();
  if (!r) return null;
  if (r.id === SUPER && (!adminReady(env) || r.stamp !== (await adminStamp(env)))) return null;
  // Whoever keeps coming back stays signed in. Written twice a day at most, as writing is counted.
  if (Date.now() - Date.parse(r.used) > 12 * HOUR) later(env.DB.batch([
    env.DB.prepare('update sessions set seen_at = ?, expires_at = ? where id = ?').bind(now(), inFuture(KEEP), r.session),
    env.DB.prepare('update users set seen_at = ? where id = ?').bind(now(), r.id),
  ]));
  return { id: r.id, name: r.name, email: r.email, role: r.role, verified: Boolean(r.verified_at), space: r.space_id, spaceName: r.space_name, admin: r.id === SUPER, session: r.session };
}

// ---- Not too often ----

/** Where a request comes from, as a fingerprint. For the newer long addresses, the part that belongs to one home. */
export async function place(c: Ctx) {
  const ip = c.req.headers.get('cf-connecting-ip') ?? 'here', home = ip.includes(':') ? ip.split(':').slice(0, 4).join(':') : ip;
  return (await fingerprint(`${c.env.AUTH_SECRET ?? ''}${home}`)).slice(0, 16);
}

// The first gate costs nothing: a count in the memory of this copy of the website.
const recent = new Map<string, number[]>();
export function calm(key: string, most: number, ms: number) {
  if (recent.size > 5000) recent.clear();
  const from = Date.now() - ms, list = (recent.get(key) ?? []).filter(t => t > from);
  recent.set(key, [...list, Date.now()]);
  if (list.length >= most) stop('Too many tries. Wait a minute and try again.', 'অনেকবার চেষ্টা হয়েছে। এক মিনিট পর আবার চেষ্টা করুন।', 429);
}

/** How often something was noted lately. With `starts`, everything whose key starts with this. */
export async function noted(env: Env, key: string, ms: number, starts = false) {
  const since = new Date(Date.now() - ms).toISOString();
  const r = await env.DB.prepare(`select count(*) as n from tries where ${starts ? 'key >= ?1 and key < ?1 || char(1114111)' : 'key = ?1'} and at > ?2`).bind(key, since).first<{ n: number }>();
  return r?.n ?? 0;
}
export const note = (env: Env, ...keys: string[]) => env.DB.batch(keys.map(k => env.DB.prepare('insert into tries (key, at) values (?, ?)').bind(k, now())));
