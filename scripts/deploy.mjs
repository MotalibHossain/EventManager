// "npm run deploy": puts the website on Cloudflare, or brings it up to date. You can start it again at any time.
//   1. checks the .env file            4. makes the database and its tables, when they are not there yet
//   2. logs in to Cloudflare           5. builds the pages and sends everything
//   3. looks what is there already     6. asks the website whether it works
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { checkNode, goodPassword, hasEnv, KEYS, live, makeEnv, next, readEnv, setEnv, setting, stop, wrangler, writeLive } from './tools.mjs';

/** Where the database lives. "apac" is Asia; see "npx wrangler d1 create --help" for the others. It cannot be moved later. */
const PLACE = 'apac';

checkNode();
// GitHub hands over values that are not set as empty texts.
for (const k of ['CLOUDFLARE_API_TOKEN', 'CLOUDFLARE_ACCOUNT_ID', 'APP_URL']) if (process.env[k] === '') delete process.env[k];
const person = Boolean(process.stdin.isTTY && process.stdout.isTTY && !process.env.CI), again = 'Then run "npm run deploy" again.';
const step = text => console.log(`\n> ${text}`);
const answer = r => { const i = r.out.search(/^[[{]/m); return JSON.parse(i < 0 ? 'null' : r.out.slice(i)); };
const need = (r, what) => (r.ok ? r : stop(`${r.words}\n\n${what} ${again}`));

// Secrets are written into a private folder for a moment. It goes away however the script ends.
const folder = mkdtempSync(join(tmpdir(), 'eventmanager-'));
process.on('exit', () => rmSync(folder, { recursive: true, force: true }));
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => process.exit(1));

// ---- 1. The .env file. A deploy by GitHub has none: what stands at Cloudflare stays as it is. ----

const alone = Boolean(process.env.CI) && !hasEnv();
if (!alone) {
  if (makeEnv()) stop(`Made the file .env. Open it and write the name, email and password of the super admin. ${again}`);
  const e = readEnv(), app = (e.GMAIL_APP_PASSWORD ?? '').replace(/\s/g, '');
  if (!e.ADMIN_NAME || e.ADMIN_NAME === 'Your name') stop(`Write your own ADMIN_NAME in the file .env. ${again}`);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e.ADMIN_EMAIL ?? '') || /@example\.com$/i.test(e.ADMIN_EMAIL)) stop(`Write your own ADMIN_EMAIL in the file .env. ${again}`);
  if (!goodPassword(e.ADMIN_PASSWORD)) stop(`Write your own ADMIN_PASSWORD in the file .env, at least 8 characters. ${again}`);
  if (Boolean(e.GMAIL_USER) !== Boolean(app)) stop(`For emails with Gmail, the file .env needs both GMAIL_USER and GMAIL_APP_PASSWORD. ${again}`);
  if (app && !/^[a-z]{16}$/i.test(app)) stop(`GMAIL_APP_PASSWORD in the file .env is not an app password: those have 16 letters. Never use the password of your Gmail account here. ${again}`);
  if ((e.BREVO_API_KEY || e.RESEND_API_KEY) && !app && !e.MAIL_FROM) stop(`For emails with Brevo or Resend, the file .env needs MAIL_FROM too: the address that sends them. ${again}`);
  if (e.APP_URL && !/^https:\/\/[^\s/]+\/?$/.test(e.APP_URL)) stop(`APP_URL in the file .env has to look like https://events.example.com, or stay empty. ${again}`);
}
const env = readEnv();
/** A domain of your own, as in events.example.com. Somebody may have copied it out of the browser. */
const domain = (env.DOMAIN ?? '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '');
if (domain && (!/^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z][a-z0-9-]*[a-z0-9]$/.test(domain) || domain.endsWith('.workers.dev'))) stop(`DOMAIN in the file .env has to look like events.example.com, or stay empty. ${again}`);

// ---- 2. The account ----

step('Your Cloudflare account');
const whoami = () => { const r = wrangler(['whoami', '--json']); return r.ok ? answer(r) : /"loggedIn":\s*false/.test(r.words) ? null : need(r, 'Cloudflare did not answer. Check your internet connection.'); };
let me = whoami();
if (!me) {
  if (!person) stop('Not logged in to Cloudflare. Without a browser, set CLOUDFLARE_API_TOKEN.');
  console.log('A page of Cloudflare opens in your browser. Log in, or make a free account, and choose "Allow".\n');
  wrangler(['login'], { show: true });
  me = whoami() ?? stop(`You are not logged in to Cloudflare yet. ${again}`);
}
let account = process.env.CLOUDFLARE_ACCOUNT_ID || env.CLOUDFLARE_ACCOUNT_ID;
if (!account && me.accounts.length > 1) {
  if (!person) stop('This login has more than one Cloudflare account. Set CLOUDFLARE_ACCOUNT_ID.');
  me.accounts.forEach((a, i) => console.log(`  ${i + 1}. ${a.name}`));
  const ask = createInterface({ input: process.stdin, output: process.stdout }), n = Number(await ask.question('Which one? Type its number: ')); ask.close();
  account = me.accounts[n - 1]?.id ?? stop(`There is no account with this number. ${again}`);
  setEnv('CLOUDFLARE_ACCOUNT_ID', account);
}
account ||= me.accounts[0]?.id;
if (account) process.env.CLOUDFLARE_ACCOUNT_ID = account;
console.log(me.accounts.find(a => a.id === account)?.name ?? account ?? me.email);

// ---- 3. What is there already ----

const listed = wrangler(['secret', 'list', '--config', 'wrangler.jsonc']);
// Only when Cloudflare says that there is no such website may the script believe that this is the first time.
if (!listed.ok && !/not found|does not exist|10007/i.test(listed.words)) need(listed, 'Cloudflare did not say which secrets it has. Wait a moment.');
const there = listed.ok ? answer(listed).map(s => s.name) : [];
if (alone && !there.includes('AUTH_SECRET')) stop('This website is not at Cloudflare yet. The first time, run "npm run deploy" on your own computer.');
// AUTH_SECRET belongs to every stored password. Once it is at Cloudflare it is never replaced, not even from a new .env file.
const secrets = Object.fromEntries(KEYS.filter(k => env[k] && !(k === 'AUTH_SECRET' && there.includes(k))).map(k => [k, env[k]]));
const emptied = alone ? [] : KEYS.filter(k => !env[k] && there.includes(k) && k !== 'AUTH_SECRET');

// ---- 4. The database ----

const database = setting('database_name');
step(`The database "${database}"`);
const find = () => answer(need(wrangler(['d1', 'list', '--json']), 'The databases could not be listed.')).find(d => d.name === database)?.uuid;
let id = find();
if (!id) {
  need(wrangler(['d1', 'create', database, '--location', PLACE]), 'The database could not be made.');
  id = find() ?? stop(`The new database could not be found. ${again}`);
}
console.log(id);

// ---- 5. The pages and the program ----

const file = (name, value) => { const f = join(folder, name); writeFileSync(f, JSON.stringify(value), { mode: 0o600 }); return f; };
function build(address) {
  step('Building the pages');
  need(next(['build'], address ? { env: { APP_URL: address } } : {}), 'The pages could not be built.');
  // The settings for sending hold the number of the database. wrangler.jsonc stays the same for everybody who uses this project.
  // The free address stays open beside your own domain, so QR codes and links that are already out keep working.
  // Without somebody at the keyboard Wrangler would replace a DNS record that is in the way without asking. So only a person connects a domain; afterwards it stays connected.
  writeLive({ database_id: id, domain: person ? domain : '' });
}
/** The first time Cloudflare may have questions, for example which address you want, so it talks to you directly. */
function send(values, show) {
  step('Sending everything to Cloudflare');
  const told = join(folder, 'told.txt'); rmSync(told, { force: true });
  const r = wrangler(['deploy', '--config', live, ...(Object.keys(values).length ? ['--secrets-file', file('secrets.json', values)] : [])], { show, env: { WRANGLER_OUTPUT_FILE_PATH: told } });
  if (!r.ok) stop(`${r.words}\n\nNot everything arrived at Cloudflare. The reason stands above. ${domain && person ? `If it is about "${domain}": at dash.cloudflare.com, under Domains, this domain has to stand there as "Active", in the account "${me.accounts.find(a => a.id === account)?.name ?? account}". A new domain can need up to a day. Until then leave DOMAIN and APP_URL empty in the file .env.\n` : ''}${again}`);
  const lines = existsSync(told) ? readFileSync(told, 'utf8').trim().split('\n').map(l => JSON.parse(l)) : [];
  return lines.findLast(l => l.type === 'deploy')?.targets?.find(t => /^https:\/\/\S+$/.test(t)) ?? '';
}

// With a domain of your own, that is the address in links, QR codes and invitations.
let address = (domain && person ? `https://${domain}` : process.env.APP_URL || env.APP_URL || '').replace(/\/+$/, '');
if (domain && person && env.APP_URL !== address) { setEnv('APP_URL', address); secrets.APP_URL = address; }
build(address);
need(wrangler(['d1', 'migrations', 'apply', 'DB', '--remote', '--config', live]), 'The tables of the database could not be brought up to date.');
if (emptied.length) need(wrangler(['secret', 'bulk', file('emptied.json', Object.fromEntries(emptied.map(k => [k, null]))), '--config', 'wrangler.jsonc']), `Values that are empty in the file .env could not be removed at Cloudflare (${emptied.join(', ')}).`);
const first = send(secrets, person);
if (!address && first) {
  // Links that WhatsApp and Facebook show with a picture need the full address. It is known only now, so the pages are made once more.
  address = first;
  if (!alone) { setEnv('APP_URL', address); secrets.APP_URL = address; }
  build(address);
  send(secrets, false);
}

// ---- 6. Does it work? ----

step('Asking the website whether it works');
const ask = () => fetch(`${address}/api/me`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-em': '1', origin: address }, body: '[]', signal: AbortSignal.timeout(10_000) }).then(r => r.json()).then(r => (r.ok ? r.data : null), () => null);
let works = null;
for (let i = 0; address && !works && i < 12; i++) { if (i) await new Promise(r => setTimeout(r, 5000)); works = await ask(); }
if (works) console.log('It answers, and the database works.');
else console.log(domain ? 'No answer yet. A domain that was just connected needs a few minutes for its certificate. If it still does not open then, look under Workers & Pages at dash.cloudflare.com.' : 'No answer yet. A new address can need a few minutes. If it still does not open then, look under Workers & Pages at dash.cloudflare.com.');

console.log(`
Your website: ${address || 'see the address above'}${domain && person && first ? `\nThe free address keeps working too: ${first}` : ''}
${alone ? '' : `
Log in there with ADMIN_EMAIL and ADMIN_PASSWORD from the file .env. That is the super admin.
Keep a copy of the file .env in a safe place, but not in Git. AUTH_SECRET in it belongs to all passwords.
`}${works && !works.mail ? `
Emails are not set up yet, so you send the links for forgotten passwords yourself, from the page "Super admin".
How to set them up stands in README.md, under "Email for forgotten passwords".
` : ''}`);
