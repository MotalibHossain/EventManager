import type { Mate, Me, Pass, SignUp } from '@/lib/api';
import { cleanEmail } from '@/lib/passkey';
import { adminReady, adminStamp, calm, endSession, isAdminEmail, note, noted, place, startSession, SUPER, type Ctx, type Member } from './session';
import { DAY, fingerprint, HOUR, json, MINUTE, newId, now, randomText, same, stop, type Env } from './env';
import { adminMail, canMail, changedMail, endsAt, resetMail, sendMail, verifyMail } from './mail';
import { checkKey, hashKey, isOld, keyOf } from './passwords';
import { theSite } from './site';

type Lang = 'en' | 'bn';
const BANGLA = /[\u0980-\u09ff]/;

// ---- Checks ----

const line = (s: unknown, most: number) => String(s ?? '').normalize('NFC').replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, most);
const emailOf = (s: unknown) => { const e = cleanEmail(line(s, 200)); return /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']{2,}$/.test(e) ? e : stop('This email address is not complete', 'ইমেইল ঠিকানাটি সম্পূর্ণ নয়'); };
const nameOf = (s: unknown) => line(s, 80) || stop('Please write your name', 'আপনার নাম লিখুন');
const EASY = new Set(['password', 'password1', 'password123', 'passw0rd', '12345678', '123456789', '1234567890', '87654321', '11111111', '00000000', 'qwertyui', 'qwerty123', 'qwertyuiop', 'abcd1234', 'abc12345', 'iloveyou', 'bangladesh', 'bangladesh1', 'eventmanager', 'admin123', 'admin1234', 'at least 8 characters']);
/** Is this new password good enough? Gives back what is stored of it. */
async function newHash(c: Ctx, mail: string, pass: Pass) {
  const s = String(pass?.word ?? '');
  if (s.length < 8) stop('Use at least 8 characters in the password', 'পাসওয়ার্ডে অন্তত ৮টি অক্ষর দিন');
  if (s.length > 200) stop('This password is too long', 'পাসওয়ার্ডটি বেশি লম্বা');
  if (EASY.has(s.toLowerCase()) || /^(.)\1+$/.test(s) || [mail, mail.split('@')[0]].includes(s.toLowerCase())) stop('This password is too easy to guess. Try three words, for example.', 'পাসওয়ার্ডটি সহজেই অনুমান করা যায়। যেমন, তিনটি শব্দ দিন।');
  return hashKey(c.env, await keyOf(mail, pass, c.url));
}

// ---- The whole website ----

const siteValue = async (env: Env, key: string) => (await env.DB.prepare('select value from site where key = ?').bind(key).first<{ value: string }>())?.value;
export const signupsOpen = async (env: Env) => (await siteValue(env, 'signups')) !== 'closed';
/** Links in emails lead to the address of the website. A test website on a computer has no https and keeps its own address. */
const origin = (c: Ctx) => ((c.url.protocol === 'https:' && c.env.APP_URL) || c.url.origin).replace(/\/+$/, '');

export const me = async (c: Ctx): Promise<Me> => {
  const { who } = c, open = who ? true : await signupsOpen(c.env);
  return { user: who && { id: who.id, name: who.name, email: who.email, role: who.role, verified: who.verified, admin: who.admin, space: who.spaceName }, signups: open, mail: canMail(c.env), adminReady: adminReady(c.env) };
};

// ---- Signing in ----

export const signIn = async (c: Ctx, email: string, pass: Pass) => {
  const mail = emailOf(email), from = await place(c), key = `in|${mail}|${from}`;
  // Many phones in Bangladesh share one address of their provider, so the limits for an address are wide and those for an account are tight.
  calm(`in|${from}`, 40, MINUTE);
  const [mine, here, all] = await Promise.all([noted(c.env, key, 15 * MINUTE), noted(c.env, `from|${from}`, 15 * MINUTE), noted(c.env, `in|${mail}|`, HOUR, true)]);
  if (mine >= 8 || here >= 100 || all >= 100) stop('Too many wrong tries. Wait 15 minutes, or choose “Forgot password”.', 'অনেকবার ভুল হয়েছে। ১৫ মিনিট অপেক্ষা করুন, অথবা “পাসওয়ার্ড ভুলে গেছি” বেছে নিন।', 429);
  const wrong = async () => { await note(c.env, key, `from|${from}`); return stop('The email or password is not right', 'ইমেইল বা পাসওয়ার্ড ঠিক নয়', 401); };

  if (isAdminEmail(c.env, mail)) {
    if (!adminReady(c.env)) stop('The super admin has no password yet. Write your own ADMIN_PASSWORD in the .env file.', 'সুপার অ্যাডমিনের পাসওয়ার্ড এখনো দেওয়া হয়নি। .env ফাইলে নিজের ADMIN_PASSWORD লিখুন।');
    if (!(await same(String(pass?.word ?? ''), c.env.ADMIN_PASSWORD!))) await wrong();
    await makeSuper(c.env, mail);
    await startSession(c, SUPER, await adminStamp(c.env));
    return;
  }
  const u = await c.env.DB.prepare('select id, password, blocked_at from users where email = ?').bind(mail).first<{ id: string; password: string; blocked_at: string | null }>();
  const typed = await keyOf(mail, pass, c.url);
  if (!(await checkKey(c.env, typed, u?.id === SUPER ? undefined : u?.password)) || !u) return wrong();
  if (u.blocked_at) stop('This account is paused. Please ask the owner of this website.', 'এই অ্যাকাউন্টটি বন্ধ রাখা হয়েছে। এই ওয়েবসাইটের মালিকের সঙ্গে যোগাযোগ করুন।', 403);
  if (isOld(c.env, u.password)) await c.env.DB.prepare('update users set password = ? where id = ?').bind(await hashKey(c.env, typed), u.id).run();
  await startSession(c, u.id);
};

/** The account of the super admin, made at the first sign-in and kept in step with the .env file. */
async function makeSuper(env: Env, mail: string) {
  const name = line(env.ADMIN_NAME, 80) || 'Super admin', t = now();
  await env.DB.batch([
    env.DB.prepare(`insert into spaces (id, name, settings, created_at) values ('super', ?, '{}', ?) on conflict do nothing`).bind(name, t),
    env.DB.prepare(`insert into users (id, space_id, name, email, role, verified_at, created_at) values (?, 'super', ?, ?, 'owner', ?, ?) on conflict (id) do update set name = excluded.name, email = excluded.email`).bind(SUPER, name, mail, t, t),
  ]).catch(e => { if (/UNIQUE/.test(String(e))) stop('This email already belongs to another account. Use another ADMIN_EMAIL.', 'এই ইমেইলে আগেই অন্য অ্যাকাউন্ট আছে। অন্য ADMIN_EMAIL দিন।'); throw e; });
}

export const signOut = async (c: Ctx) => endSession(c);

/** "Association of Rovers from Rajshahi Polytechnic" becomes "ARRP"; a short name stays as it is. */
function shortName(club: string) {
  if (club.length <= 14 || BANGLA.test(club)) return club;
  const inside = club.match(/\(([A-Z0-9]{2,8})\)/)?.[1], first = club.split(/[\s\-&,.()]+/).filter(w => /^[A-Z0-9]/.test(w)).map(w => w[0]).join('');
  return inside ?? (first.length >= 2 ? first.slice(0, 8) : club);
}

export const signUp = async (c: Ctx, f: SignUp) => {
  if (!(await signupsOpen(c.env))) stop('New accounts are closed at the moment. Please ask the owner of this website.', 'এখন নতুন অ্যাকাউন্ট খোলা বন্ধ আছে। এই ওয়েবসাইটের মালিকের সঙ্গে যোগাযোগ করুন।', 403);
  const name = nameOf(f.name), mail = emailOf(f.email), password = await newHash(c, mail, f.pass), club = line(f.club, 140) || stop('Please write the name of your organisation', 'আপনার সংগঠনের নাম লিখুন'), from = await place(c);
  if (f.trap) stop('This could not be saved. Try again in a moment.', 'সংরক্ষণ করা যায়নি। একটু পরে আবার চেষ্টা করুন।');
  calm(`up|${from}`, 10, MINUTE);
  if ((await noted(c.env, `up|${from}`, HOUR)) >= 30) stop('Many accounts were made from here just now. Try again in an hour.', 'এখান থেকে অনেক অ্যাকাউন্ট খোলা হয়েছে। এক ঘণ্টা পর আবার চেষ্টা করুন।', 429);
  const taken = () => stop('There is already an account with this email. Log in instead.', 'এই ইমেইলে আগেই অ্যাকাউন্ট আছে। লগ ইন করুন।', 409);
  if (isAdminEmail(c.env, mail)) taken();
  const id = newId(), space = newId(), t = now(), both = (s: string) => (BANGLA.test(s) ? { en: '', bn: s } : { en: s, bn: '' });
  const settings = { org: both(club), orgShort: both(shortName(club)) };
  await c.env.DB.batch([
    c.env.DB.prepare('insert into spaces (id, name, settings, created_at) values (?, ?, ?, ?)').bind(space, club, json(settings), t),
    c.env.DB.prepare('insert into users (id, space_id, name, email, password, role, created_at) values (?, ?, ?, ?, ?, ?, ?)').bind(id, space, name, mail, password, 'owner', t),
  ]).catch(e => { if (/UNIQUE/.test(String(e))) taken(); throw e; });
  await note(c.env, `up|${from}`);
  await startSession(c, id);
  if (canMail(c.env)) c.later(sendVerify(c, { id, name, email: mail }, f.lang));
};

// ---- Links by email ----

type Person = { id: string; name: string; email: string };
/** A new link of one kind. The old ones of the same kind stop working. */
export async function makeLink(c: Ctx, user: string, kind: 'reset' | 'verify', mailed: boolean) {
  const key = randomText(32);
  await c.env.DB.batch([
    c.env.DB.prepare('delete from links where user_id = ? and kind = ?').bind(user, kind),
    c.env.DB.prepare('insert into links (id, user_id, kind, mailed, created_at, expires_at) values (?, ?, ?, ?, ?, ?)').bind(await fingerprint(key), user, kind, mailed ? 1 : 0, now(), endsAt(kind)),
  ]);
  return `${origin(c)}/${kind}?k=${key}`;
}
const linkRow = async (c: Ctx, key: string, kind: 'reset' | 'verify') =>
  c.env.DB.prepare('select l.id as link, l.mailed, u.id, u.name, u.email from links l join users u on u.id = l.user_id where l.id = ? and l.kind = ? and l.expires_at > ? and u.blocked_at is null').bind(await fingerprint(String(key).slice(0, 100)), kind, now()).first<Person & { link: string; mailed: number }>();
const oldLink = () => stop('This link is too old or was used before. Ask for a new one.', 'লিংকটি পুরোনো বা আগে ব্যবহার করা হয়েছে। নতুন লিংক চান।', 410);

/** Word about a changed password goes to the address itself, in case it was somebody else. */
const tellChanged = (c: Ctx, u: { name: string; email: string }, lang: Lang) => { if (canMail(c.env)) c.later(theSite(c.env).then(({ site }) => sendMail(c.env, { to: u.email, ...changedMail(site, lang, u.name, `${origin(c)}/forgot`) }))); };
const sendVerify = async (c: Ctx, u: Person, lang: Lang) => sendMail(c.env, { to: u.email, ...verifyMail((await theSite(c.env)).site, lang, u.name, await makeLink(c, u.id, 'verify', true)) });
export const askVerify = async (c: Member, lang: Lang) => {
  if (c.who.verified || c.who.admin) return;
  if (!canMail(c.env)) stop('This website cannot send emails yet.', 'এই ওয়েবসাইট এখনো ইমেইল পাঠাতে পারে না।');
  if ((await noted(c.env, `mail|${c.who.email}`, HOUR)) >= 3) stop('We have sent it already. Look in the spam folder too, or try again in an hour.', 'আগেই পাঠানো হয়েছে। স্প্যাম ফোল্ডারেও দেখুন, অথবা এক ঘণ্টা পর আবার চেষ্টা করুন।', 429);
  await note(c.env, `mail|${c.who.email}`);
  await sendVerify(c, c.who, lang);
};
export const verify = async (c: Ctx, key: string) => {
  const u = (await linkRow(c, key, 'verify')) ?? oldLink();
  await c.env.DB.batch([c.env.DB.prepare('update users set verified_at = coalesce(verified_at, ?) where id = ?').bind(now(), u.id), c.env.DB.prepare('delete from links where id = ?').bind(u.link)]);
  return { email: u.email };
};

/** The answer is the same whether the address has an account or not, so nobody can find out who uses this website. */
export const forgot = async (c: Ctx, email: string, lang: Lang) => {
  const mail = emailOf(email), from = await place(c), mailing = canMail(c.env);
  calm(`forgot|${from}`, 10, MINUTE);
  if ((await noted(c.env, `forgot|${from}`, HOUR)) >= 30) stop('Too many tries. Wait an hour and try again.', 'অনেকবার চেষ্টা হয়েছে। এক ঘণ্টা পর আবার চেষ্টা করুন।', 429);
  await note(c.env, `forgot|${from}`);
  // The slow part runs after the answer, as its length would tell whether the account exists.
  c.later((async () => {
    if ((await noted(c.env, `mail|${mail}`, HOUR)) >= 3) return;
    const u = await c.env.DB.prepare('select id, name, email from users where email = ? and blocked_at is null').bind(mail).first<Person>();
    const admin = isAdminEmail(c.env, mail);
    if (!u && !admin) return;
    if (!mailing) return void (u && !admin && await c.env.DB.prepare('update users set asked_at = ? where id = ?').bind(now(), u.id).run());
    await note(c.env, `mail|${mail}`);
    const { site } = await theSite(c.env);
    await sendMail(c.env, { to: mail, ...(admin ? adminMail(site, lang, line(c.env.ADMIN_NAME, 80) || 'admin') : resetMail(site, lang, u!.name, await makeLink(c, u!.id, 'reset', true))) });
  })());
  return { mail: mailing };
};
export const resetInfo = async (c: Ctx, key: string) => { const u = (await linkRow(c, key, 'reset')) ?? oldLink(); return { name: u.name, email: u.email }; };
export const reset = async (c: Ctx, key: string, pass: Pass, lang: Lang) => {
  calm(`reset|${await place(c)}`, 10, MINUTE);
  const u = (await linkRow(c, key, 'reset')) ?? oldLink(), hash = await newHash(c, u.email, pass);
  // The link is removed first. Two quick clicks cannot both use it.
  const [gone] = await c.env.DB.batch([c.env.DB.prepare('delete from links where id = ? returning id').bind(u.link)]);
  if (!gone.results.length) oldLink();
  await c.env.DB.batch([
    c.env.DB.prepare(`update users set password = ?, asked_at = null${u.mailed ? ', verified_at = coalesce(verified_at, ?3)' : ''} where id = ?2`).bind(...(u.mailed ? [hash, u.id, now()] : [hash, u.id])),
    c.env.DB.prepare('delete from sessions where user_id = ?').bind(u.id),
    c.env.DB.prepare('delete from links where user_id = ? and kind = ?').bind(u.id, 'reset'),
  ]);
  await startSession(c, u.id);
  tellChanged(c, u, lang);
};

// ---- My account ----

const mustKnow = async (c: Member, pass: Pass) => {
  calm(`know|${c.who.id}`, 6, MINUTE);
  const u = await c.env.DB.prepare('select password from users where id = ?').bind(c.who.id).first<{ password: string }>();
  if (!(await checkKey(c.env, await keyOf(c.who.email, pass, c.url), u?.password))) stop('Your present password is not right', 'আপনার বর্তমান পাসওয়ার্ড ঠিক নয়');
};
const notSuper = (c: Member) => { if (c.who.admin) stop('The super admin is changed in the .env file, not here.', 'সুপার অ্যাডমিনের তথ্য .env ফাইলে বদলাতে হয়, এখানে নয়।'); };

export const saveName = async (c: Member, name: string) => { notSuper(c); await c.env.DB.prepare('update users set name = ? where id = ?').bind(nameOf(name), c.who.id).run(); };
export const newPassword = async (c: Member, old: Pass, fresh: Pass, lang: Lang) => {
  notSuper(c);
  await mustKnow(c, old);
  await c.env.DB.batch([
    c.env.DB.prepare('update users set password = ? where id = ?').bind(await newHash(c, c.who.email, fresh), c.who.id),
    c.env.DB.prepare('delete from sessions where user_id = ? and id <> ?').bind(c.who.id, c.who.session),
  ]);
  tellChanged(c, c.who, lang);
};
export const signOutOthers = async (c: Member) => { const r = await c.env.DB.prepare('delete from sessions where user_id = ? and id <> ?').bind(c.who.id, c.who.session).run(); return r.meta.changes; };
/** The owner takes everything of the organisation along; a helper only their own account. */
export const removeMe = async (c: Member, pass: Pass) => {
  notSuper(c);
  await mustKnow(c, pass);
  if (c.who.role === 'owner') {
    const other = await c.env.DB.prepare(`select 1 from users where space_id = ? and role = 'owner' and id <> ?`).bind(c.who.space, c.who.id).first();
    await (other ? c.env.DB.prepare('delete from users where id = ?').bind(c.who.id) : c.env.DB.prepare('delete from spaces where id = ?').bind(c.who.space)).run();
  } else await c.env.DB.prepare('delete from users where id = ?').bind(c.who.id).run();
  c.who = null as never;
  await endSession(c);
};

// ---- People of the same organisation who also sign in ----

export const listTeam = async (c: Member) => (await c.env.DB.prepare('select id, name, email, role, seen_at as seen from users where space_id = ? order by created_at').bind(c.who.space).all<Mate>()).results;
export const addMate = async (c: Member, f: { name: string; email: string; pass: Pass; role: 'owner' | 'editor' }): Promise<Mate> => {
  const name = nameOf(f.name), mail = emailOf(f.email), id = newId(), role = f.role === 'owner' ? 'owner' : 'editor';
  if ((await listTeam(c)).length >= 30) stop('An organisation can have 30 accounts', 'একটি সংগঠনে ৩০টি অ্যাকাউন্ট রাখা যায়');
  const made = isAdminEmail(c.env, mail) ? null : await c.env.DB.prepare('insert into users (id, space_id, name, email, password, role, created_at) values (?, ?, ?, ?, ?, ?, ?) on conflict (email) do nothing returning id').bind(id, c.who.space, name, mail, await newHash(c, mail, f.pass), role, now()).first();
  if (!made) stop('Someone already uses this email', 'এই ইমেইলে আগেই অ্যাকাউন্ট আছে', 409);
  return { id, name, email: mail, role, seen: null };
};
const mate = async (c: Member, id: string) => (id === SUPER ? null : await c.env.DB.prepare('select id, email from users where id = ? and space_id = ?').bind(id, c.who.space).first<{ id: string; email: string }>()) ?? stop('This account was not found', 'অ্যাকাউন্টটি পাওয়া যায়নি', 404);
export const removeMate = async (c: Member, id: string) => {
  if (id === c.who.id) stop('Your own account is removed under “My account”', 'নিজের অ্যাকাউন্ট “আমার অ্যাকাউন্ট” থেকে মুছতে হয়');
  await mate(c, id);
  await c.env.DB.prepare('delete from users where id = ? and space_id = ?').bind(id, c.who.space).run();
};
export const mateAccess = async (c: Member, id: string, pass: Pass) => {
  const u = await mate(c, id);
  await c.env.DB.batch([c.env.DB.prepare('update users set password = ?, asked_at = null where id = ?').bind(await newHash(c, u.email, pass), id), c.env.DB.prepare('delete from sessions where user_id = ?').bind(id)]);
};

/** Every night: what is too old to be of use. */
export const clean = (env: Env) => env.DB.batch([
  env.DB.prepare('delete from sessions where expires_at < ?').bind(now()),
  env.DB.prepare('delete from links where expires_at < ?').bind(now()),
  env.DB.prepare('delete from tries where at < ?').bind(new Date(Date.now() - DAY).toISOString()),
]);
