import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { after, before, test } from 'node:test';
import { website } from './helper.mjs';

let site, v;
before(async () => { site = await website(); v = site.visitor(); });
after(() => site.stop());

test('the first page stands in the HTML, in both languages', async () => {
  const [en, bn] = await Promise.all(['/', '/bn/'].map(async p => (await v.fetch(p)).text()));
  assert.match(en, /<html lang="en"[ >]/); assert.match(en, /Organise every event from one place/); assert.match(en, /href="\/login"/); assert.match(en, /href="\/signup\?next=new"/); assert.match(bn, /<html lang="bn"[ >]/); assert.match(bn, /ইভেন্টম্যানেজার/); 
  // The number of designs in the text is the real one.
  const real = readFileSync(new URL('../src/cards/designs/index.ts', import.meta.url), 'utf8').split('BUILTIN: Design[] = [')[1].split(']')[0].split(',').filter(x => x.trim()).length; assert.match(en, new RegExp(`\\b${real} designs`));
});

test('the first page shows every part of the website and both languages in its bar', async () => {
  const en = await (await v.fetch('/')).text(); for (const part of ['Event setup', 'Participant records', 'Invitations and replies', 'Programme and tasks', 'Budget and accounts', 'ID cards and entry']) assert.match(en, new RegExp(`<h3[^>]*>${part}</h3>`));
  assert.equal((en.match(/data-lang="bn"/g) ?? []).length, 1, 'one language switch on the whole page');
  for (const [path, on, off] of [['/', 'en', 'bn'], ['/bn/', 'bn', 'en']]) { const bar = (await (await v.fetch(path)).text()).match(/<header [\s\S]*?<\/header>/)[0], link = l => bar.match(new RegExp(`<a [^>]*data-lang="${l}"[^>]*>`))[0]; assert.match(link(on), /aria-current="true"/); assert.doesNotMatch(link(off), /aria-current/); assert.match(link(off), new RegExp(`href="${off === 'bn' ? '/bn/' : '/'}"`)); }
  for (const p of ['hall', 'group', 'flowers', 'desk-event', 'desk-people', 'desk-invite', 'desk-plan', 'desk-money', 'desk-cards', 'desk-gate', 'help']) { const r = await v.fetch(`/art/${p}.svg`); assert.equal(r.status, 200, p); assert.doesNotMatch(await r.text(), /NaN|undefined/, p); }
});

test('every picture and file that a page names is there', async () => {
  for (const p of ['/', '/bn/', '/privacy', '/bn/terms', '/login', '/events/abc', '/e/nothing123', '/i/nothing123', '/r/nothing123', '/Club/i/nothing123']) { const html = await (await v.fetch(p)).text(); for (const [, u] of html.matchAll(/(?:src|href)="(\/[^"#?]*\.\w+)"/g)) { const r = await v.fetch(u); assert.equal(r.status, 200, `${u} on ${p}`); assert.doesNotMatch(r.headers.get('content-type'), /html/, u); } }
  const folder = new URL('../out/_next/static/', import.meta.url), css = readdirSync(folder, { recursive: true }).filter(f => f.endsWith('.css')).map(f => readFileSync(new URL(f.replaceAll('\\', '/'), folder), 'utf8')).join('') + readFileSync(new URL('../out/guest.css', import.meta.url), 'utf8');
  assert.match(css, /--ocean/);
  for (const u of new Set([...css.matchAll(/url\(['"]?(\/[^'")]+)/g)].map(m => m[1]))) assert.equal((await v.fetch(u)).status, 200, u);
});

test('addresses of the app open the app, anything else is not found', async () => {
  for (const p of ['/login', '/signup', '/forgot', '/reset?k=x', '/events', '/events/abc/money', '/settings', '/admin']) { const r = await v.fetch(p); assert.equal(r.status, 200, p); assert.match(await r.text(), /class="wait-ring"/, p); }
  for (const p of ['/wp-login.php', '/.env', '/.dev.vars', '/.git/config', '/wrangler.json', '/migrations/0001_start.sql', '/nothing', '/e/x', '/c/x', '/r/x', '/Club/c/x', '/Club/x/abc']) assert.equal((await v.fetch(p)).status, 404, p);
});

test('safety rules on every kind of answer', async () => {
  for (const p of ['/', '/privacy', '/app', '/login', '/nothing', '/e/nothing123', '/c/nothing123', '/i/nothing123', '/r/nothing123', '/Club/r/nothing123', '/files/x']) { const h = (await v.fetch(p)).headers; assert.match(h.get('content-security-policy') ?? '', /default-src/, p); assert.equal(h.get('x-content-type-options'), 'nosniff', p); assert.equal(h.get('x-frame-options'), 'DENY', p); assert.ok(h.get('strict-transport-security'), p); }
  assert.match((await v.fetch('/login')).headers.get('x-robots-tag'), /noindex/); for (const p of ['/', '/bn/', '/privacy', '/terms']) assert.equal((await v.fetch(p)).headers.get('x-robots-tag'), 'all', p);
});

test('the browser may run the lines that Next.js writes into a page, and no others', async () => {
  for (const p of ['/', '/bn/terms', '/login', '/events/abc']) {
    const r = await v.fetch(p), rules = r.headers.get('content-security-policy').match(/script-src ([^;]*)/)[1], html = await r.text(); assert.doesNotMatch(rules, /unsafe-inline/, p);
    const inline = [...html.matchAll(/<script(?![^>]*\bsrc=)(?![^>]*application\/json)[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]); assert.ok(inline.length > 0, p);
    for (const text of inline) assert.ok(rules.includes(createHash('sha256').update(text).digest('base64')), p);
  }
});

test('all events share one page, also while moving inside the app', async () => {
  const whole = await v.fetch('/events/abc123/money'); assert.equal(whole.status, 200); assert.match(await whole.text(), /<script type="application\/json" id="site">/);
  for (const p of ['/events/abc123.txt', '/events/abc123/money.txt', '/designs/desk/edit.txt', '/events.txt', '/bn/index.txt', '/login.txt']) { const r = await v.fetch(p); assert.equal(r.status, 200, p); assert.match(r.headers.get('content-type'), /text\/plain/, p); }
  // The parts that are fetched in advance stand under the names that the browser asks for.
  const files = readdirSync(new URL('../out/', import.meta.url), { recursive: true }).map(f => f.replaceAll('\\', '/')).filter(f => f.endsWith('__PAGE__.txt')); assert.ok(files.length > 10); for (const f of files) assert.match(f, /(^|\/)__next\.[^/]*\.__PAGE__\.txt$/);
  const list = await (await v.fetch('/events.txt')).text(), one = await (await v.fetch('/events/abc123.txt')).text(); assert.notEqual(list, one);
  for (const p of ['/nothing.txt', '/events/a/b/c/d.txt']) assert.equal((await v.fetch(p)).status, 404, p);
});
