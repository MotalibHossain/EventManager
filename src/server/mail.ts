import { connect } from 'cloudflare:sockets';
import { colorsOf, said, type Site } from '@/lib/site';
import { DAY, inFuture, type Env } from './env';

// Three free ways to send an email; the first one that is filled in is used:
//   Gmail with an app password (500 emails a day, no domain needed), Brevo, or Resend (needs your own domain).

type Mail = { to: string; /** The name of the website, as the sender. */ sender: string; subject: string; text: string; html: string };
export const canMail = (env: Env) => Boolean((env.GMAIL_USER && env.GMAIL_APP_PASSWORD) || (env.MAIL_FROM && (env.BREVO_API_KEY || env.RESEND_API_KEY)));

export async function sendMail(env: Env, m: Mail) {
  if (env.GMAIL_USER && env.GMAIL_APP_PASSWORD) return smtp(env as Env & { GMAIL_USER: string; GMAIL_APP_PASSWORD: string }, m);
  const from = env.MAIL_FROM!, post = async (url: string, headers: Record<string, string>, body: unknown) => {
    const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) });
    if (!r.ok) throw new Error(`The email service answered ${r.status}: ${(await r.text()).slice(0, 300)}`);
  };
  if (env.BREVO_API_KEY) return post('https://api.brevo.com/v3/smtp/email', { 'api-key': env.BREVO_API_KEY }, { sender: { name: m.sender, email: from }, to: [{ email: m.to }], subject: m.subject, htmlContent: m.html, textContent: m.text });
  return post('https://api.resend.com/emails', { authorization: `Bearer ${env.RESEND_API_KEY}` }, { from: `${quoted(m.sender)} <${from}>`, to: [m.to], subject: m.subject, html: m.html, text: m.text });
}

// ---- Gmail ----

const b64 = (s: string) => Buffer.from(s, 'utf8').toString('base64');
/** A name in front of an address. Signs with a meaning of their own only count inside quotation marks. */
const quoted = (s: string) => (/^[\w .-]*$/.test(s) ? s : `"${s.replace(/["\\]/g, '')}"`);
const rows = (s: string) => s.replace(/.{76}/g, '$&\r\n');
/** Header text may only hold plain letters, so Bangla travels in short coded words. */
const coded = (s: string) => (/^[\x20-\x7e]*$/.test(s) ? s : (s.match(/.{1,14}/gsu) ?? []).map(p => `=?UTF-8?B?${b64(p)}?=`).join('\r\n '));

function letter(from: string, m: Mail) {
  const edge = `em${crypto.randomUUID().replace(/-/g, '')}`, part = (type: string, body: string) => `--${edge}\r\nContent-Type: ${type}; charset=utf-8\r\nContent-Transfer-Encoding: base64\r\n\r\n${rows(b64(body))}\r\n`;
  return [`From: ${/^[\x20-\x7e]*$/.test(m.sender) ? quoted(m.sender) : coded(m.sender)} <${from}>`, `To: <${m.to}>`, `Subject: ${coded(m.subject)}`, `Date: ${new Date().toUTCString().replace('GMT', '+0000')}`, `Message-ID: <${crypto.randomUUID()}@${from.split('@')[1]}>`, 'MIME-Version: 1.0', 'Auto-Submitted: auto-generated', `Content-Type: multipart/alternative; boundary="${edge}"`, '', part('text/plain', m.text) + part('text/html', m.html) + `--${edge}--`, ''].join('\r\n');
}

async function smtp(env: Env & { GMAIL_USER: string; GMAIL_APP_PASSWORD: string; SMTP_HOST?: string; SMTP_PORT?: string }, m: Mail) {
  const host = env.SMTP_HOST || 'smtp.gmail.com', port = Number(env.SMTP_PORT) || 465, from = env.GMAIL_USER.trim();
  // Nothing but a test on this computer may go without encryption.
  const socket = connect({ hostname: host, port }, { secureTransport: host === '127.0.0.1' ? 'off' : 'on', allowHalfOpen: false });
  const reader = socket.readable.getReader(), writer = socket.writable.getWriter(), read = new TextDecoder(), write = new TextEncoder();
  let buffer = '';
  const answer = async () => {
    for (;;) {
      const end = buffer.match(/^(?:\d{3}-.*\r?\n)*(\d{3})(?: .*)?\r?\n/);
      if (end) { const all = end[0]; buffer = buffer.slice(all.length); return { code: Number(end[1]), all: all.trim() }; }
      const { value, done } = await reader.read();
      if (done) throw new Error('The mail server closed the line');
      buffer += read.decode(value, { stream: true });
    }
  };
  const say = async (line: string, want: number) => {
    if (line) await writer.write(write.encode(line + '\r\n'));
    const a = await answer();
    if (a.code !== want) throw new Error(a.code === 535 ? 'Gmail did not accept GMAIL_USER and GMAIL_APP_PASSWORD. Use an app password, not the password of the account.' : `The mail server answered: ${a.all.slice(0, 200)}`);
  };
  const talk = async () => {
    await say('', 220);
    await say('EHLO eventmanager', 250);
    await say(`AUTH PLAIN ${b64(`\0${from}\0${env.GMAIL_APP_PASSWORD.replace(/\s+/g, '')}`)}`, 235);
    await say(`MAIL FROM:<${from}>`, 250);
    await say(`RCPT TO:<${m.to}>`, 250);
    await say('DATA', 354);
    await say(letter(from, m) + '\r\n.', 250);
    await writer.write(write.encode('QUIT\r\n')).catch(() => {});
  };
  let timer: ReturnType<typeof setTimeout> | undefined;
  try { await Promise.race([talk(), new Promise((_, no) => { timer = setTimeout(() => no(new Error('The mail server did not answer in time')), 20_000); })]); }
  finally { clearTimeout(timer); await socket.close().catch(() => {}); }
}

// ---- What the emails say ----

type Lang = 'en' | 'bn';
const safe = (s: string) => s.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
function page(site: Site, lang: Lang, hello: string, lines: string[], button: { text: string; url: string } | null, end: string[]) {
  const c = colorsOf(site), sender = said(site.name, lang), p = (s: string, more = '') => `<p style="margin:0 0 16px;${more}">${s}</p>`;
  const html = `<!doctype html><html lang="${lang}"><body style="margin:0;background:${c.ground};padding:32px 12px;font-family:'Plus Jakarta Sans','Segoe UI',Arial,sans-serif;font-size:16px;line-height:1.55;color:${c.heading}">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;background:#ffffff;border-radius:16px;overflow:hidden">
<tr><td style="background:${c.main};padding:20px 32px;font-size:20px;font-weight:700;color:#ffffff">${safe(sender)}</td></tr>
<tr><td style="padding:32px">${p(`<strong>${safe(hello)}</strong>`)}${lines.map(l => p(safe(l))).join('')}
${button ? `<p style="margin:24px 0"><a href="${safe(button.url)}" style="display:inline-block;background:${c.main};color:#ffffff;text-decoration:none;font-weight:700;padding:14px 26px;border-radius:10px">${safe(button.text)}</a></p>${p(safe(button.url), `font-size:13px;color:${c.text};word-break:break-all`)}` : ''}
${end.map(l => p(safe(l), `font-size:14px;color:${c.text}`)).join('')}</td></tr></table></td></tr></table></body></html>`;
  return { sender, html, text: [hello, '', ...lines, ...(button ? ['', button.url] : []), '', ...end].join('\n') };
}

export const LINK_LIVES = { reset: 60 * 60_000, verify: 7 * DAY };
export const endsAt = (kind: keyof typeof LINK_LIVES) => inFuture(LINK_LIVES[kind]);

export function resetMail(site: Site, lang: Lang, name: string, url: string) {
  return lang === 'bn'
    ? { subject: 'নতুন পাসওয়ার্ড নির্ধারণ করুন', ...page(site, lang, `${name},`, [`আপনার ${said(site.name, 'bn')} অ্যাকাউন্টের পাসওয়ার্ড পরিবর্তনের একটি অনুরোধ আমরা পেয়েছি। নতুন পাসওয়ার্ড নির্ধারণ করতে নিচের বোতামটি ব্যবহার করুন।`], { text: 'নতুন পাসওয়ার্ড দিন', url }, ['লিংকটি এক ঘণ্টা কার্যকর থাকবে এবং একবারই ব্যবহার করা যাবে।', 'আপনি অনুরোধটি না করে থাকলে এই ইমেইল উপেক্ষা করুন। আপনার পাসওয়ার্ড অপরিবর্তিত থাকবে।']) }
    : { subject: 'Choose a new password', ...page(site, lang, `Hello ${name},`, [`We received a request to reset the password of your ${said(site.name, 'en')} account. Use the button below to choose a new one.`], { text: 'Choose a new password', url }, ['This link is valid for one hour and can be used once.', 'If you did not make this request, please ignore this email. Your password will not change.']) };
}
export function verifyMail(site: Site, lang: Lang, name: string, url: string) {
  return lang === 'bn'
    ? { subject: 'আপনার ইমেইল ঠিকানা নিশ্চিত করুন', ...page(site, lang, `স্বাগতম, ${name}।`, [`${said(site.name, 'bn')}-এ অ্যাকাউন্ট খোলার জন্য ধন্যবাদ। আপনার ইমেইল ঠিকানাটি নিশ্চিত করুন, যাতে পাসওয়ার্ড ভুলে গেলেও অ্যাকাউন্টে ফিরতে পারেন।`], { text: 'ইমেইল ঠিকানা নিশ্চিত করুন', url }, ['লিংকটি সাত দিন কার্যকর থাকবে। আপনি অ্যাকাউন্ট না খুলে থাকলে এই ইমেইল উপেক্ষা করুন।']) }
    : { subject: 'Confirm your email address', ...page(site, lang, `Welcome, ${name}.`, [`Thank you for creating a ${said(site.name, 'en')} account. Please confirm your email address, so that you can always recover your account if you forget the password.`], { text: 'Confirm email address', url }, ['This link is valid for seven days. If you did not create an account, please ignore this email.']) };
}
export function changedMail(site: Site, lang: Lang, name: string, url: string) {
  return lang === 'bn'
    ? { subject: 'আপনার পাসওয়ার্ড পরিবর্তন করা হয়েছে', ...page(site, lang, `${name},`, [`আপনার ${said(site.name, 'bn')} অ্যাকাউন্টের পাসওয়ার্ড এইমাত্র পরিবর্তন করা হয়েছে। অন্য সব ডিভাইস থেকে লগ আউট করা হয়েছে।`], { text: 'পরিবর্তনটি আমি করিনি', url }, ['পরিবর্তনটি আপনি নিজে করে থাকলে আর কিছু করতে হবে না।']) }
    : { subject: 'Your password was changed', ...page(site, lang, `Hello ${name},`, [`The password of your ${said(site.name, 'en')} account has just been changed, and all other devices have been logged out.`], { text: 'This was not me', url }, ['If you made this change yourself, no further action is needed.']) };
}
export function adminMail(site: Site, lang: Lang, name: string) {
  return lang === 'bn'
    ? { subject: 'সুপার অ্যাডমিনের পাসওয়ার্ড', ...page(site, lang, `${name},`, ['এটি সুপার অ্যাডমিন অ্যাকাউন্ট। এর পাসওয়ার্ড ওয়েবসাইটের .env ফাইলে ADMIN_PASSWORD নামে রাখা আছে।', 'পাসওয়ার্ড পরিবর্তন করতে .env ফাইলে নতুনটি লিখে আবার "npm run deploy" চালান।'], null, ['আপনি অনুরোধটি না করে থাকলে এই ইমেইল উপেক্ষা করুন।']) }
    : { subject: 'Super admin password', ...page(site, lang, `Hello ${name},`, ['This is the super admin account. Its password is kept in the .env file of the website, as ADMIN_PASSWORD.', 'To change it, enter a new one in that file and run "npm run deploy" again.'], null, ['If you did not make this request, please ignore this email.']) };
}
export function testMail(site: Site) {
  return { subject: `${said(site.name, 'en')}: email test`, ...page(site, 'en', 'Your email settings work.', ['This message confirms that the website can send emails. Links for forgotten passwords now reach your users directly.'], null, []) };
}
