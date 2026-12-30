// Shared by the scripts: reads the .env file and starts Wrangler, the tool of Cloudflare.
import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { copyFileSync, existsSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import util from 'node:util';

export const root = fileURLToPath(new URL('..', import.meta.url));
const at = name => join(root, name), read = name => readFileSync(at(name), 'utf8').replace(/^\uFEFF/, '');

/** Ends a script with a sentence that says what to do. */
export function stop(text) { console.error(`\n${text}\n`); process.exit(1); }

export function checkNode() {
  const [major, minor] = process.versions.node.split('.').map(Number);
  if (major < 22 || (major === 22 && minor < 19)) stop(`This needs Node.js 22.19 or newer, and this computer has ${process.versions.node}.\nInstall the LTS version from https://nodejs.org and try again.`);
  if (!existsSync(at('node_modules/wrangler'))) stop('Run "npm install" first.');
}

// ---- The .env file ----

/** What the website may know. Anything else in the file stays on this computer. */
export const KEYS = ['ADMIN_NAME', 'ADMIN_EMAIL', 'ADMIN_PASSWORD', 'AUTH_SECRET', 'GMAIL_USER', 'GMAIL_APP_PASSWORD', 'BREVO_API_KEY', 'RESEND_API_KEY', 'MAIL_FROM', 'APP_URL', 'SPACE_MB'];
export const hasEnv = () => existsSync(at('.env'));
/** @returns {Record<string, string>} */
export const readEnv = () => (hasEnv() ? { ...util.parseEnv(read('.env')) } : {});
/** The password of the example file is known to everybody, so the website does not accept it. */
export const goodPassword = p => Boolean(p) && p.length >= 8 && !/^(at least 8 characters|change-?me.*|your-?password.*)$/i.test(p);

/** Writes one value and leaves everything else in the file as it is. */
export function setEnv(name, value) {
  const text = hasEnv() ? read('.env') : '', line = `${name}=${value}`, old = new RegExp(`^${name}=.*$`, 'm');
  writeFileSync(at('.env'), old.test(text) ? text.replace(old, () => line) : `${text.trimEnd()}\n${line}\n`, { mode: 0o600 });
}
/** Makes the file when there is none, and fills in AUTH_SECRET. Says whether the file is new. */
export function makeEnv() {
  const fresh = !hasEnv();
  if (fresh) copyFileSync(at('.env.example'), at('.env'));
  if (!readEnv().AUTH_SECRET) setEnv('AUTH_SECRET', randomBytes(32).toString('base64url'));
  return fresh;
}
/** The test website reads .dev.vars. Straight from .env, a password with a $ in it would arrive as something else. */
export function devVars() {
  if (!hasEnv()) return;
  const env = readEnv(), quoted = (name, v) => { const q = ["'", '"', '`'].find(c => !v.includes(c)); return q ? q + v + q : stop(`${name} in the file .env holds ', " and \` at once. Leave one of them out.`); };
  const text = `# Made from the file .env. Change it there, not here.\n${KEYS.filter(k => env[k]).map(k => `${k}=${quoted(k, env[k])}\n`).join('')}`;
  if (!existsSync(at('.dev.vars')) || read('.dev.vars') !== text) writeFileSync(at('.dev.vars'), text, { mode: 0o600 });
}

// ---- Wrangler ----

/** `show` lets it talk to the person; otherwise its words come back. */
export function wrangler(args, { show = false, env = {} } = {}) {
  const r = spawnSync(process.execPath, [at('node_modules/wrangler/bin/wrangler.js'), ...args], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28, stdio: show ? 'inherit' : ['ignore', 'pipe', 'pipe'], env: { ...process.env, WRANGLER_SEND_METRICS: 'false', WRANGLER_HIDE_BANNER: 'true', ...(show ? {} : { CI: '1', FORCE_COLOR: '0' }), ...env } });
  return { ok: r.status === 0, out: r.stdout ?? '', words: `${r.stdout ?? ''}\n${r.stderr ?? ''}`.trim() };
}
/** Lets Next.js make the pages, into the folder "out". */
export function next(args, { show = false, env = {} } = {}) {
  const r = spawnSync(process.execPath, [at('node_modules/next/dist/bin/next'), ...args], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28, stdio: show ? 'inherit' : ['ignore', 'pipe', 'pipe'], env: { ...process.env, NEXT_TELEMETRY_DISABLED: '1', ...env } });
  if (args[0] === 'build' && r.status === 0) nameParts(at('out'));
  return { ok: r.status === 0, words: `${r.stdout ?? ''}\n${r.stderr ?? ''}`.trim() };
}
/**
 * The browser fetches the parts of a page in advance under names such as login/__next.X.login.__PAGE__.txt. On Windows, Next.js
 * puts them into folders instead (login/__next.X/login/__PAGE__.txt), where nobody finds them. Elsewhere there is nothing to do.
 */
function nameParts(folder) {
  for (const f of readdirSync(folder, { withFileTypes: true })) {
    if (!f.isDirectory() || f.name === '_next') continue;
    const path = join(folder, f.name);
    if (!f.name.startsWith('__next.')) { nameParts(path); continue; }
    for (const part of readdirSync(path, { recursive: true, withFileTypes: true })) if (part.isFile()) renameSync(join(part.parentPath, part.name), join(folder, [f.name, ...relative(path, join(part.parentPath, part.name)).split(sep)].join('.')));
    rmSync(path, { recursive: true });
  }
}
/** A value of wrangler.jsonc. */
export const setting = name => read('wrangler.jsonc').match(new RegExp(`"${name}"\\s*:\\s*"([^"]*)"`))?.[1] ?? '';

/** The settings for sending the website: those of wrangler.jsonc, with what belongs to your account. Made anew by every deploy. */
export const live = at('wrangler.live.json');
export function writeLive({ database_id, domain }) {
  // Without the remarks and without a comma before a closing bracket, .jsonc is JSON. Texts in it, such as "https://…", stay whole.
  const s = JSON.parse(read('wrangler.jsonc').replace(/("(?:[^"\\]|\\.)*")|\/\/.*$/gm, (_, text) => text ?? '').replace(/,(?=\s*[}\]])/g, ''));
  s.d1_databases[0].database_id = database_id;
  s.workers_dev = true;
  if (domain) s.routes = [{ pattern: domain, custom_domain: true }];
  writeFileSync(live, JSON.stringify(s, null, 2));
}
