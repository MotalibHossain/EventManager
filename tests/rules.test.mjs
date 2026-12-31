// Rules that need no website: names in links, measures, the sheet for the printer, and a status column in an Excel file.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { build } from 'esbuild';
import { root } from '../scripts/tools.mjs';

const { outputFiles } = await build({ stdin: { resolveDir: root, contents: ['lib/link', 'lib/short', 'lib/measure', 'lib/joining', 'lib/money', 'lib/invite', 'excel/match', 'client/library', 'cards/sheet', 'lib/defaults', 'cards/types'].map(f => `export * from './src/${f}';`).join('\n') }, bundle: true, write: false, format: 'esm', platform: 'node', alias: { '@': `${root}/src` }, logLevel: 'silent', external: ['harfbuzzjs'] });
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString('base64')}`), bi = (en, bn = '') => ({ en, bn }), org = (en, short = '') => ({ org: bi(en), orgShort: bi(short) });

test('the organisation as a part of a link', () => {
  for (const [o, want] of [[org('iTechEys'), 'iTechEys'], [org('Green Valley Club'), 'Green-Valley-Club'], [org('The Very Long Name of an Alumni Association', 'VLA'), 'VLA'], [org('Café & Club’s'), 'Cafe-Clubs'], [org('', ''), ''], [org('আইটেক'), ''], [org('Events'), 'Events-club'], [org('C'), 'C-club'], [org('../../x'), 'x-club']]) assert.equal(m.clubIn(o), want);
  assert.equal(m.pathOf(org('iTechEys'), 'i', 'abc'), '/iTechEys/i/abc'); assert.equal(m.pathOf(org(''), 'c', 'abc'), '/c/abc');
  for (const [site, want] of [['https://itecheys.com', '/i/abc'], ['https://events.i-techeys.org', '/i/abc'], ['https://itecheys.example.workers.dev', '/i/abc'], ['https://eventmanager.example.workers.dev', '/iTechEys/i/abc'], ['http://127.0.0.1:8787', '/iTechEys/i/abc']]) assert.equal(m.pathOf(org('iTechEys'), 'i', 'abc', site), want, site);
  assert.deepEqual(m.splitClub('/iTechEys/i/abc/logo'), { club: 'iTechEys', path: '/i/abc/logo' }); for (const p of ['/i/abc', '/e/abc/calendar', '/api/i/x', '/events/c/x', '/a/b/c', '/%2e/i/x', '//i/x']) assert.equal(m.splitClub(p), null, p);
  const e = { ...org('iTechEys'), title: bi('Day'), date: '2027-01-08', time: '10:00', venue: bi('Hall') }; assert.match(m.inviteText(e, { data: { name: 'A' }, code: 'u7xdhF9uAb' }, 'en', 'https://site.example'), /\nhttps:\/\/site\.example\/iTechEys\/i\/u7xdhF9uAb\?l=en\n/);
});

test('short links carry the organisation and never lose the code', () => {
  const site = 'https://eventmanager.example.workers.dev', w = (o, lang) => m.wish(site, o, 'i', 'u7xdhF9uAb', lang);
  assert.deepEqual(w(org('iTechEys'), 'en'), { long: `${site}/iTechEys/i/u7xdhF9uAb?l=en`, name: 'iTechEys_u7xdhF9uAb' }); assert.equal(w(org('iTechEys'), 'bn').name, 'iTechEys_u7xdhF9uAb_bn'); assert.equal(m.wish(site, org('iTechEys'), 'c', 'u7xdhF9uAb').name, 'iTechEys_u7xdhF9uAb_id'); assert.equal(w(org('আইটেক'), 'en').name, 'u7xdhF9uAb');
  for (const name of ['Green Valley Alumni Club', 'A-B', 'The Very Long Name of an Association']) for (const l of ['en', 'bn', undefined]) { const { name: n } = w(org(name), l); assert.match(n, /^\w{5,30}$/); assert.ok(n.includes('_u7xdhF9uAb'), n); }
  for (const url of ['/s/u7xdhF9u', 'https://is.gd/iTechEys_u7xdhF9uAb']) assert.ok(m.isShort(url), url);
  for (const url of ['/s/abc', '/s/a/b/c/d', '//evil.example/s/u7xdhF9u', 'https://evil.example/s/u7xdhF9u', 'https://is.gd/x"><b>', '', null]) assert.ok(!m.isShort(url), String(url));
});

test('a short link only leads to a page of this website', () => {
  for (const [long, page] of [['https://a.example/iTechEys/i/abc?l=en', '/iTechEys/i/abc?l=en'], ['https://a.example/c/abc', '/c/abc'], ['http://a.example/Green-Valley/r/a_b?l=bn', '/Green-Valley/r/a_b?l=bn']]) assert.equal(m.pageIn(long), page, long);
  for (const long of ['https://evil.example/', 'https://evil.example/login', 'https://a.example//evil.example/i/x', 'https://a.example/i/x/../../login', 'https://a.example/\\evil.example/i/x', 'https://a.example/i/', 'javascript:alert(1)', '//evil.example/i/abc', '/i/abc', 'https://', '', null, undefined, {}]) assert.equal(m.pageIn(long), null, String(long));
});

test('measures can be typed in millimetres and inches', () => {
  for (const [text, n] of [['54', 54], ['5', 5], ['2.', 2], ['.5', 0.5], ['2,125', 2.125], ['২.৫', 2.5], ['3.4 in', 3.4], ['-1.5', -1.5], ['', null], ['.', null], ['abc', null], ['1.2.3', null]]) assert.equal(m.numberIn(text), n, text);
  assert.equal(m.toMm(2.125, 'in'), 53.975); for (const inch of [2.125, 3.375, 4, 1.19, 11.81]) assert.equal(Number(m.inUnit(m.toMm(inch, 'in'), 'in')), inch, 'an inch size comes back as it was typed');
  assert.deepEqual(m.limits(30, 300, 'in'), [1.19, 11.81]); assert.ok(m.toMm(1.19, 'in') >= 30 && m.toMm(11.81, 'in') <= 300);
});

test('cards stand apart, and as many fit on a sheet as before', () => {
  const s = m.PRINT_DEFAULTS; assert.ok(s.gap > 0);
  for (const c of m.CARD_SIZES) { const p = m.planSheet(c, s), tight = m.planSheet(c, { ...s, gap: 0 }); assert.equal(p.per, tight.per, c.id); assert.equal(p.stepX - c.w - 2 * s.bleed, s.gap); assert.ok(p.x0 - s.bleed >= s.margin && p.y0 - s.bleed >= s.margin); }
  const open = print => m.bundleOf({ event: { data: { print } }, people: [], money: [], own: [], designs: [], settings: {} }).event.data.print.gap;
  assert.equal(open({ ...s, gap: 0, spaced: undefined }), s.gap, 'an event from before'); assert.equal(open({ ...s, gap: 0, spaced: true }), 0, 'a 0 that was chosen'); assert.equal(open({ ...s, gap: 7, spaced: undefined }), 7);
});

const read = (...rows) => m.understand({ name: 'S', rows }, m.FIELDS), event = { passTypes: m.PASS_TYPES, fields: m.FIELDS, fee: 500, budget: [], expected: 0 }, options = { spelling: true, names: true, guests: 'total', joining: 'yes' };
test('a column of the sheet says who takes part', () => {
  const r = read(['Name', 'Mobile', 'Status'], ['Rahim Ali', '01700000001', 'Participating'], ['Karim Ali', '01700000002', 'Not participating'], ['Selim Ali', '01700000003', '']); assert.equal(r.columns[2].use, 'takesPart');
  const [a, b, c] = m.check(r, [], event, m.DEFAULT_SETTINGS, options).entries.map(x => x.data); assert.deepEqual([a.takesPart, b.takesPart, c.takesPart], [undefined, 'no', undefined]); assert.deepEqual([a.paid, b.paid], ['500', undefined]);
  const later = m.check(read(['Name', 'Mobile'], ['Rahim Ali', '01700000001']), [], event, m.DEFAULT_SETTINGS, { ...options, joining: 'no' }).entries[0].data; assert.equal(later.takesPart, 'no'); assert.equal(later.paid, undefined);
  // A number of guests is still a number of guests, and another kind of status stays a detail of its own.
  assert.equal(read(['Name', 'How many will attend'], ['Rahim', '3']).columns[1].use, 'persons'); assert.equal(read(['Name', 'Job status'], ['Rahim', 'Retired']).columns[1].use, '+');
  const people = [{ id: '1', sl: 1, data: { name: 'Karim Ali', mobile: '01700000002', takesPart: 'no' } }, { id: '2', sl: 2, data: { name: 'Rahim Ali', mobile: '01700000001' } }];
  const again = m.check(r, people, event, m.DEFAULT_SETTINGS, options).entries; assert.ok(!again[0].news.includes('takesPart') && !again[1].news.includes('takesPart'), 'nothing new'); assert.ok(!('takesPart' in m.check(read(['Name', 'Mobile'], ['Karim Ali', '01700000002']), people, event, m.DEFAULT_SETTINGS, options).entries[0].data), 'without the column nobody changes');
  for (const [t, want] of [['Yes', 'yes'], ['হ্যাঁ', 'yes'], ['অংশ নিচ্ছেন', 'yes'], ['অংশ নিচ্ছেন না', 'no'], ['Will not attend', 'no'], ['non-participant', 'no'], ['3', null], ['Active', null]]) assert.equal(m.takesOf(t), want, t);
});

test('the money is only about those who take part', () => {
  const people = [{ data: { persons: '2', paid: '1000' } }, { data: { persons: '1', paid: '500', takesPart: 'no' } }, { data: { persons: '1' } }], a = m.accounts(event, people.filter(m.joins), []); assert.deepEqual([a.feesIn, a.feesDue, a.heads], [1000, 500, 3]);
});
