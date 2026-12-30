import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { ADMIN, bi, png, website } from './helper.mjs';

// The settings of the whole website: only the super admin may change them, and every page follows them.

let site, v, club, boss;
before(async () => { site = await website(); v = site.visitor(); club = await site.visitor().join('club@example.com'); boss = await site.visitor().login(ADMIN.email, ADMIN.word); });
after(() => site.stop());
const page = async (path, who = v) => (await who.fetch(path)).text();
const set = patch => boss.call('saveSite', patch);

test('nobody but the super admin can change the website', async () => {
  await v.refused('saveSite', /log in/i, { name: bi('Taken') }); await club.refused('saveSite', /super admin/, { name: bi('Taken') });
  assert.equal(site.sql(`select count(*) as n from site where key = 'look'`)[0].n, 0);
});

test('name, colours, contact and texts stand on every page', async () => {
  await set({ name: bi('Club & Desk'), main: '#6b1d36', accent: '#f0b44c', heads: 'serif', headline: bi('A headline of our own'), email: 'info@example.org', whatsapp: '01700000000', owner: bi('Lake Club') });
  const first = await page('/'); assert.match(first, /A headline of our own/); assert.match(first, /<title>Club &#38; Desk:/); assert.doesNotMatch(first.replace(/<script[\s\S]*?<\/script>/g, ''), /EventManager/); assert.match(first, /--ocean:#6b1d36/); assert.match(first, /font-family:'Noto Serif UI'/);
  assert.match(first, /href="mailto:info@example\.org"/); assert.match(first, /https:\/\/wa\.me\/8801700000000/); assert.doesNotMatch(first, /data-if="(phone|social|address|notice)"/);
  const policy = await page('/privacy'); assert.match(policy, /operated by <span data-s="owner">Lake Club<\/span>/); assert.doesNotMatch(policy.replace(/<script[\s\S]*?<\/script>/g, ''), /operated by the administrator/); assert.match(policy, /30.December.2026/);
  const app = await page('/login'); assert.match(app, /<script type="application\/json" id="site">\{"look":\{[^<]*"main":"#6b1d36"/); assert.match(app, /<style id="look">/);
  assert.match(await page('/i/nothing123'), /Club &amp; Desk/); assert.equal((await (await v.fetch('/manifest.webmanifest')).json()).name, 'Club & Desk');
  const drawing = await v.fetch('/t/6b1d36f0b44c-/art/hall.svg'), svg = await drawing.text(); assert.equal(drawing.status, 200); assert.match(svg, /#6b1d36/); assert.doesNotMatch(svg, /#0b3c6f|class="em"/i);
  for (const p of ['/t/6b1d36f0b44c/art/none.svg', '/t/zzz/art/hall.svg', '/t/6b1d36f0b44c/index.html']) assert.equal((await v.fetch(p)).status, 404, p);
});

test('only good values are kept, and nothing can break out of a text', async () => {
  const now = await set({ main: 'red', font: 'other', langs: ['xx'], corners: 'odd', facebook: 'javascript:alert(1)', email: 'not an address', signups: 'closed', lead: bi('</p><script>alert(1)</script>'), policyMore: bi('One\nTwo') });
  assert.equal(now.main, '#6b1d36'); for (const k of ['font', 'langs', 'corners', 'facebook', 'email', 'signups']) assert.equal(now[k], undefined, k);
  for (const p of ['/', '/login', '/privacy']) assert.doesNotMatch(await page(p), /<script>alert/, p);
  assert.match(await page('/privacy'), /One<br>Two/);
});

test('languages: one of them, or Bangla first', async () => {
  const to = async (p, who = site.visitor()) => { const r = await who.fetch(p); return r.status === 200 ? p : r.headers.get('location'); };
  await set({ langs: ['en'] }); assert.equal(await to('/bn/'), '/'); assert.equal(await to('/bn/privacy'), '/privacy'); assert.doesNotMatch(await page('/'), /data-lang="bn"/);
  await set({ langs: ['bn'] }); assert.equal(await to('/'), '/bn/'); assert.equal(await to('/terms'), '/bn/terms'); assert.match(await page('/i/nothing123?l=en'), /<html lang="bn">/);
  await set({ langs: ['bn', 'en'] }); assert.equal(await to('/'), '/bn/'); assert.equal(await to('/?en'), '/?en'); assert.match(await page('/bn/'), /href="\/\?en"/);
  const chosen = site.visitor(); chosen.jar.lang = 'en'; assert.equal(await to('/', chosen), '/');
  await set({ langs: ['en', 'bn'] }); assert.equal(await to('/'), '/'); assert.equal(await to('/bn/'), '/bn/');
});

test('hidden sections, closed sign-up and search engines', async () => {
  await set({ hide: ['uses', 'care', 'nonsense'], search: false }); await boss.call('adminSignups', false);
  const first = await page('/'); assert.doesNotMatch(first, /id="uses"|#uses"|id="care"/); assert.match(first, /id="features"/); assert.match(first, /href="\/login\?next=new"/); assert.doesNotMatch(first, /href="\/signup/); assert.match(first, /"signups":false/); assert.match((await v.fetch('/')).headers.get('x-robots-tag'), /noindex/);
  await set({ hide: [], search: true }); await boss.call('adminSignups', true); assert.match(await page('/'), /href="\/signup\?next=new"/);
});

test('the logo of the website is public, other pictures are not, and it survives the night', async () => {
  const logo = await boss.upload(png(1), 40, 20), other = await club.upload(png(2));
  await boss.refused('saveSite', /not found/, { logo: { id: other.id, w: 2, h: 2 } });
  await set({ logo: { id: logo.id, w: 40, h: 20 } }); assert.match(await page('/'), new RegExp(`/site/logo\\?v=${logo.id}`)); assert.equal((await v.fetch('/site/logo')).status, 200); assert.equal((await v.fetch(`/files/${logo.id}`)).status, 401);
  await site.night(); assert.equal((await v.fetch('/site/logo')).status, 200);
  await set({ logo: null }); assert.equal((await v.fetch('/site/logo')).status, 404);
});

test('a page that did not change is not sent again', async () => {
  const tag = (await v.fetch('/')).headers.get('etag'); assert.ok(tag); assert.equal((await v.fetch('/', { headers: { 'if-none-match': tag } })).status, 304);
  await set({ notice: bi('News') }); assert.equal((await v.fetch('/', { headers: { 'if-none-match': tag } })).status, 200);
});
