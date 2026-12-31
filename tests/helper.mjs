// Starts the finished website (npm run build) with an empty database of its own, and gives each test a "browser".
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { root } from '../scripts/tools.mjs';

const wrangler = join(root, 'node_modules/wrangler/bin/wrangler.js');
export const ADMIN = { email: 'owner@example.com', word: 'three quiet lamps' };
const quiet = { ...process.env, CI: '1', WRANGLER_SEND_METRICS: 'false', FORCE_COLOR: '0' };
const freePort = () => new Promise(done => { const s = createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => done(port)); }); });

/** Windows lets go of the files of a stopped program a little later, so this waits for it. What is left after that is only a temporary folder. */
async function sweep(home) { for (let i = 0; i < 40; i++) { try { return rmSync(home, { recursive: true, force: true }); } catch { await new Promise(r => setTimeout(r, 250)); } } console.warn(`Could not remove ${home}`); }

export async function website(more = {}) {
  if (!existsSync(join(root, 'out/index.html'))) throw new Error('Run "npm run build" first.');
  const home = mkdtempSync(join(tmpdir(), 'eventmanager-test-')), port = await freePort(), url = `http://127.0.0.1:${port}`;
  const made = spawnSync(process.execPath, [wrangler, 'd1', 'migrations', 'apply', 'DB', '--local', '--persist-to', home], { cwd: root, env: quiet, encoding: 'utf8' });
  if (made.status) throw new Error(made.stdout + made.stderr);
  const vars = { ADMIN_NAME: 'Site Owner', ADMIN_EMAIL: ADMIN.email, ADMIN_PASSWORD: ADMIN.word, AUTH_SECRET: 'only-for-tests', GMAIL_USER: '', GMAIL_APP_PASSWORD: '', BREVO_API_KEY: '', RESEND_API_KEY: '', MAIL_FROM: '', APP_URL: '', SPACE_MB: '', ...more };
  writeFileSync(join(home, 'test.env'), Object.entries(vars).map(([k, v]) => `${k}='${v}'`).join('\n'));
  const run = spawn(process.execPath, [wrangler, 'dev', '--ip', '127.0.0.1', '--port', String(port), '--inspector-port', '0', '--persist-to', home, '--env-file', join(home, 'test.env'), '--show-interactive-dev-session=false'], { cwd: root, env: quiet, stdio: ['ignore', 'pipe', 'pipe'], detached: process.platform !== 'win32' });
  let log = '', over = false;
  run.stdout.on('data', x => { log += x; }); run.stderr.on('data', x => { log += x; }); run.on('exit', () => { over = true; });
  for (let i = 0; ; i++) {
    if (await fetch(url + '/robots.txt').then(r => r.ok, () => false)) break;
    if (over || i > 300) throw new Error(`The website did not start:\n${log}`);
    await new Promise(r => setTimeout(r, 100));
  }
  const files = join(home, 'v3/d1/miniflare-D1DatabaseObject'), file = () => join(files, readdirSync(files).find(f => /^[0-9a-f]{20,}\.sqlite$/.test(f)));
  /** Look into the database, past the website. */
  const sql = (q, ...args) => { const d = new DatabaseSync(file()); try { d.exec('pragma busy_timeout = 3000'); return d.prepare(q).all(...args); } finally { d.close(); } };
  return {
    url, sql, visitor: () => new Visitor(url), log: () => log,
    /** What Cloudflare starts every night. */
    night: async () => { const r = await fetch(`${url}/cdn-cgi/handler/scheduled?cron=17+20+*+*+*`); assert.ok(r.ok); },
    stop: async () => { if (!over) { const gone = new Promise(r => run.once('exit', r)); try { if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(run.pid), '/T', '/F']); else process.kill(-run.pid, 'SIGTERM'); } catch { run.kill(); } await Promise.race([gone, new Promise(r => setTimeout(r, 4000))]); } run.stdout.destroy(); run.stderr.destroy(); await sweep(home); },
  };
}

/** The browser makes a slow key of a password (src/lib/passkey.ts). For the website it is only a text, so the tests take a quick one. */
export const pass = (email, word) => ({ word, key: createHash('sha256').update(`${email.toLowerCase()}\n${word}`).digest('base64url') });

let homes = 0;
export class Visitor {
  // Everybody comes from another address. Cloudflare writes this header itself, so on the real website nobody can choose it.
  constructor(url) { this.url = url; this.jar = {}; this.ip = `10.1.${homes >> 8}.${homes++ & 255}`; }
  get cookie() { return Object.entries(this.jar).map(([k, v]) => `${k}=${v}`).join('; '); }
  async fetch(path, { headers, ...o } = {}) {
    const r = await fetch(this.url + path, { redirect: 'manual', ...o, headers: { cookie: this.cookie, origin: this.url, 'cf-connecting-ip': this.ip, ...headers } });
    for (const c of r.headers.getSetCookie()) { const [pair, ...rest] = c.split(';'), i = pair.indexOf('='), name = pair.slice(0, i); if (rest.some(x => /max-age=0\b/i.test(x))) delete this.jar[name]; else this.jar[name] = pair.slice(i + 1); }
    return r;
  }
  /** The whole answer, also when something was refused. */
  async ask(name, ...args) { const r = await this.fetch(`/api/${name}`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-em': '1' }, body: JSON.stringify(args) }); return { status: r.status, ...(await r.json()) }; }
  /** What was asked for; anything else fails the test. */
  async call(name, ...args) { const r = await this.ask(name, ...args); assert.ok(r.ok, `${name}: ${r.error?.en}`); return r.data; }
  async refused(name, words, ...args) { const r = await this.ask(name, ...args); assert.equal(r.ok, false, `${name} should have been refused`); if (words) assert.match(r.error.en, words); assert.ok(r.error.bn, 'also says it in Bangla'); return r; }
  async join(email, club = 'Green Valley Alumni Club', word = 'green boat river') { await this.call('signUp', { name: `Person of ${club}`, email, club, lang: 'en', pass: pass(email, word) }); return this; }
  async login(email, word = 'green boat river') { await this.call('signIn', email, pass(email, word)); return this; }
  async upload(bytes, width = 2, height = 2) { const f = new FormData(); f.set('file', new Blob([bytes])); f.set('width', width); f.set('height', height); const r = await this.fetch('/api/files', { method: 'POST', headers: { 'x-em': '1' }, body: f }); return { status: r.status, ...(await r.json().catch(() => ({}))) }; }
}

/** A very small but real PNG picture. `n` makes each one different. */
export const png = (n = 0) => Buffer.concat([Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64'), Buffer.from(`n${n}`)]);
export const bi = (en, bn = '') => ({ en, bn });
export const design = (id = 'desk', name = 'Front desk') => ({ id, name: bi(name), note: bi(''), w: 54, h: 86, font: 'anek', colors: {}, front: [], back: [] });
export const passes = [{ id: 'member', label: bi('Member', 'সদস্য'), color: '#2f70b5' }, { id: 'guest', label: bi('Guest', 'অতিথি'), color: '#7152a2', free: true }];
export const event = (more = {}) => ({ title: bi('Annual Reunion 2027', 'বার্ষিক পুনর্মিলনী ২০২৭'), type: bi('Reunion'), date: '2027-01-08', time: '10:00', venue: bi('Community Hall', 'কমিউনিটি হল'), fee: 500, org: bi('Green Valley Alumni Club'), orgShort: bi('GVA'), contact: '', logo: null, passTypes: passes, plan: [], todo: [], budget: [], page: { code: '', on: false }, /* Emptied on purpose: these events do not collect payments. */ paymentMethods: [], ...more });

/** A mail server that only listens. Every letter it was given stands in `letters`. */
export function mailServer() {
  const letters = [], server = createServer(s => {
    let text = '', data = false, to = '';
    s.write('220 test\r\n');
    s.on('data', chunk => {
      text += chunk;
      for (;;) {
        if (data) { const end = text.indexOf('\r\n.\r\n'); if (end < 0) return; letters.push({ to, raw: text.slice(0, end) }); text = text.slice(end + 5); data = false; s.write('250 taken\r\n'); continue; }
        const end = text.indexOf('\r\n'); if (end < 0) return;
        const line = text.slice(0, end); text = text.slice(end + 2);
        if (/^EHLO/.test(line)) s.write('250-test\r\n250 AUTH PLAIN\r\n');
        else if (/^AUTH PLAIN/.test(line)) s.write(Buffer.from(line.split(' ')[2], 'base64').toString() === '\0club@example.com\0abcdefghijklmnop' ? '235 ok\r\n' : '535 no\r\n');
        else if (/^RCPT/.test(line)) { to = line.match(/<(.*)>/)[1]; s.write('250 ok\r\n'); }
        else if (line === 'DATA') { data = true; s.write('354 go\r\n'); }
        else if (line === 'QUIT') { s.write('221 bye\r\n'); s.end(); } else s.write('250 ok\r\n');
      }
    });
    s.on('error', () => {});
  });
  const plain = raw => Buffer.from(raw.split('text/plain')[1].split('\r\n\r\n')[1].split('--')[0].replace(/\s/g, ''), 'base64').toString();
  return new Promise(done => server.listen(0, '127.0.0.1', () => done({
    port: server.address().port, letters, stop: () => server.close(),
    /** Wait for the next letter to somebody and give its words. */
    async next(to, after = 0) { for (let i = 0; i < 100; i++) { const l = letters.slice(after).find(x => x.to === to); if (l) return { ...l, text: plain(l.raw), link: plain(l.raw).match(/https?:\S+/)?.[0] }; await new Promise(r => setTimeout(r, 50)); } throw new Error(`No letter for ${to}`); },
  })));
}
