import type { Account, AdminHome } from '@/lib/api';
import { makeLink } from './accounts';
import { now, stop } from './env';
import { usualRoom } from './files';
import { canMail, sendMail, testMail } from './mail';
import { SUPER, type Member } from './session';
import { forgetSite, theSite } from './site';

// The page of the super admin: who uses the website and how much of the free room is taken. It shows numbers only.
// Names, phone numbers and photos of the members of a club are never sent here.

export const adminHome = async (c: Member): Promise<AdminHome> => {
  const usual = usualRoom(c.env), db = c.env.DB;
  const answer = await db.prepare(`select u.id, u.name, u.email, u.role, u.space_id as space, p.name as club, u.created_at as made, u.seen_at as seen, u.blocked_at is not null as blocked, u.verified_at is not null as verified, u.asked_at as asked,
      coalesce(e.n, 0) as events, coalesce(m.n, 0) as people, p.used, coalesce(p.mb, ?) as mb
    from users u join spaces p on p.id = u.space_id
      left join (select space_id, count(*) as n from events where deleted_at is null group by space_id) e on e.space_id = p.id
      left join (select space_id, count(*) as n from people where deleted_at is null group by space_id) m on m.space_id = p.id
    order by u.asked_at is null, u.created_at desc limit 1000`).bind(usual).all<Account>();
  const accounts = answer.results.map(a => ({ ...a, blocked: Boolean(a.blocked), verified: Boolean(a.verified) })), spaces = [...new Map(accounts.map(a => [a.space, a])).values()], sum = (k: 'events' | 'people' | 'used') => spaces.reduce((n, a) => n + a[k], 0);
  const signups = (await db.prepare(`select value from site where key = 'signups'`).first<{ value: string }>())?.value !== 'closed';
  return { accounts, clubs: spaces.length, events: sum('events'), people: sum('people'), pictures: sum('used'), database: answer.meta.size_after ?? 0, signups, mail: canMail(c.env), room: usual };
};

const other = async (c: Member, id: string) => {
  if (id === SUPER) stop('This is your own account', 'এটি আপনার নিজের অ্যাকাউন্ট');
  return (await c.env.DB.prepare('select id, space_id from users where id = ?').bind(id).first<{ id: string; space_id: string }>()) ?? stop('This account was not found', 'অ্যাকাউন্টটি পাওয়া যায়নি', 404);
};
/** A paused account keeps its data, but nobody can log in with it. */
export const adminPause = async (c: Member, id: string, on: boolean) => {
  await other(c, id);
  await c.env.DB.batch([c.env.DB.prepare('update users set blocked_at = ? where id = ?').bind(on ? now() : null, id), ...(on ? [c.env.DB.prepare('delete from sessions where user_id = ?').bind(id)] : [])]);
};
/** A link for a new password, to send by hand when the website cannot send emails. It works for one hour. */
export const adminLink = async (c: Member, id: string) => {
  await other(c, id);
  const link = await makeLink(c, id, 'reset', false);
  await c.env.DB.prepare('update users set asked_at = null where id = ?').bind(id).run();
  return link;
};
/** Remove an organisation with everything in it, for good. */
export const adminRemove = async (c: Member, space: string) => {
  if (space === 'super' || space === c.who.space) stop('This is your own account', 'এটি আপনার নিজের অ্যাকাউন্ট');
  await c.env.DB.prepare('delete from spaces where id = ?').bind(space).run();
};
export const adminRoom = async (c: Member, space: string, mb: number) => {
  if (!(mb >= 1 && mb <= 450)) stop('Write a number from 1 to 450', '১ থেকে ৪৫০-এর মধ্যে সংখ্যা দিন');
  await c.env.DB.prepare('update spaces set mb = ? where id = ?').bind(Math.round(mb), space).run();
};
export const adminSignups = async (c: Member, open: boolean) => {
  await c.env.DB.prepare(`insert into site (key, value) values ('signups', ?) on conflict (key) do update set value = excluded.value`).bind(open ? 'open' : 'closed').run();
  forgetSite();
};
/** Send a letter to yourself, to see whether the email settings are right. */
export const adminMailTest = async (c: Member) => {
  if (!canMail(c.env)) stop('No email service is filled in yet. See README.md, “Email for forgotten passwords”.', 'ইমেইল সেবা এখনো দেওয়া হয়নি। README.md-এর “Email for forgotten passwords” অংশ দেখুন।');
  await sendMail(c.env, { to: c.who.email, ...testMail((await theSite(c.env)).site) })
    .catch(e => stop(`The email was not sent. ${(e as Error).message}`, `ইমেইল পাঠানো যায়নি। ${(e as Error).message}`));
  return c.who.email;
};
