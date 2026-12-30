import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { ADMIN, mailServer, pass, website } from './helper.mjs';

let site, post;
before(async () => { post = await mailServer(); site = await website({ GMAIL_USER: 'club@example.com', GMAIL_APP_PASSWORD: 'abcd efgh ijkl mnop', SMTP_HOST: '127.0.0.1', SMTP_PORT: String(post.port) }); });
after(async () => { await site.stop(); post.stop(); });

test('sign up, log out and log in again', async () => {
  const v = site.visitor();
  assert.equal((await v.call('me')).user, null);
  await v.join('Asha@Example.com', 'Green Valley Alumni Club');
  const { user } = await v.call('me');
  assert.deepEqual([user.email, user.role, user.space, user.verified, user.admin], ['asha@example.com', 'owner', 'Green Valley Alumni Club', false, false]);
  const s = await v.call('mySettings');
  assert.equal(s.org.en, 'Green Valley Alumni Club'); assert.equal(s.orgShort.en, 'GVAC');
  await v.call('signOut');
  assert.equal((await v.ask('home')).status, 401);
  await v.login('asha@example.com'); assert.ok((await v.call('me')).user);
});

test('weak or wrong details are refused in plain words', async () => {
  const v = site.visitor(), form = (email, word, more = {}) => ({ name: 'A', email, club: 'Club', lang: 'en', pass: pass(email, word), ...more });
  await v.refused('signUp', /at least 8/, form('b@example.com', 'short'));
  await v.refused('signUp', /too easy/, form('b@example.com', 'password123'));
  await v.refused('signUp', /too easy/, form('bello@example.com', 'bello@example.com'));
  await v.refused('signUp', /email address is not complete/, form('nobody', 'green boat river'));
  await v.refused('signUp', /name of your organisation/, form('b@example.com', 'green boat river', { club: ' ' }));
  await v.refused('signUp', null, form('b@example.com', 'green boat river', { trap: 'x' }));
  await v.refused('signUp', /already an account/, form('asha@example.com', 'green boat river'));
  await v.refused('signUp', /already an account/, form(ADMIN.email, 'green boat river'));
  await v.refused('signIn', /not right/, 'asha@example.com', pass('asha@example.com', 'something else'));
  await v.refused('signIn', /not right/, 'stranger@example.com', pass('stranger@example.com', 'something else'));
});

test('the database holds no password and no key', async () => {
  const { password } = site.sql('select password from users where email = ?', 'asha@example.com')[0];
  assert.doesNotMatch(password, /green boat river/); assert.ok(!password.includes(pass('asha@example.com', 'green boat river').key));
  const { id } = site.sql('select id from sessions limit 1')[0], v = await site.visitor().login('asha@example.com');
  assert.notEqual(v.jar.em, id);
});

test('confirm the email address', async () => {
  const v = site.visitor(), n = post.letters.length;
  await v.join('bina@example.com', 'Bina Club');
  const l = await post.next('bina@example.com', n);
  assert.match(l.text, /Welcome, Person of Bina Club/);
  const key = new URL(l.link).searchParams.get('k');
  assert.equal((await site.visitor().call('verify', key)).email, 'bina@example.com');
  assert.equal((await v.call('me')).user.verified, true);
  await v.refused('verify', /too old or was used/, key);
});

test('forgot password: same answer for everybody, link works once, other devices are logged out', async () => {
  const phone = await site.visitor().login('bina@example.com'), v = site.visitor(), n = post.letters.length;
  assert.deepEqual(await v.call('forgot', 'nobody-here@example.com', 'en'), await v.call('forgot', 'bina@example.com', 'bn'));
  const l = await post.next('bina@example.com', n), key = new URL(l.link).searchParams.get('k');
  assert.match(l.raw, /Subject: =\?UTF-8\?B\?/); assert.match(l.text, /নতুন পাসওয়ার্ড/);
  assert.equal(post.letters.slice(n).some(x => x.to === 'nobody-here@example.com'), false);
  assert.equal((await v.call('resetInfo', key)).email, 'bina@example.com');
  await v.refused('reset', /at least 8/, key, pass('bina@example.com', 'x'), 'en');
  await v.call('reset', key, pass('bina@example.com', 'new river boat'), 'en');
  assert.ok((await v.call('me')).user); assert.equal((await phone.call('me')).user, null);
  await v.refused('reset', /too old or was used/, key, pass('bina@example.com', 'new river boat'), 'en');
  await site.visitor().refused('signIn', /not right/, 'bina@example.com', pass('bina@example.com', 'green boat river'));
  await site.visitor().login('bina@example.com', 'new river boat');
});

test('an old link does not work any more', async () => {
  const v = site.visitor(), n = post.letters.length;
  await v.call('forgot', 'asha@example.com', 'en');
  const key = new URL((await post.next('asha@example.com', n)).link).searchParams.get('k');
  site.sql(`update links set expires_at = '2020-01-01T00:00:00.000Z' where kind = 'reset'`);
  await v.refused('resetInfo', /too old/, key);
});

test('guessing a password is stopped, and only for the one who guesses', async () => {
  const v = site.visitor(); await v.join('target@example.com', 'Target');
  const thief = site.visitor(); let last;
  for (let i = 0; i < 9; i++) last = await thief.ask('signIn', 'target@example.com', pass('target@example.com', `guess number ${i}`));
  assert.equal(last.status, 429); assert.match(last.error.en, /Too many/);
  assert.equal((await v.call('me')).user.email, 'target@example.com');
  site.sql('delete from tries');
});

test('change the password and the name, log out elsewhere', async () => {
  const a = await site.visitor().login('asha@example.com'), b = await site.visitor().login('asha@example.com');
  await a.refused('newPassword', /present password/, pass('asha@example.com', 'wrong one here'), pass('asha@example.com', 'river green boat'), 'en');
  await a.call('newPassword', pass('asha@example.com', 'green boat river'), pass('asha@example.com', 'river green boat'), 'en');
  assert.equal((await b.call('me')).user, null); assert.ok((await a.call('me')).user);
  await a.call('saveName', 'Asha Begum'); assert.equal((await a.call('me')).user.name, 'Asha Begum');
  await b.login('asha@example.com', 'river green boat'); assert.equal(await a.call('signOutOthers') >= 1, true); assert.equal((await b.call('me')).user, null);
});

test('a team: editors work on events but do not manage accounts', async () => {
  const owner = await site.visitor().login('asha@example.com', 'river green boat');
  const m = await owner.call('addMate', { name: 'Helper', email: 'helper@example.com', role: 'editor', pass: pass('helper@example.com', 'blue paper kite') });
  await owner.refused('addMate', /already uses/, { name: 'Helper', email: 'bina@example.com', role: 'editor', pass: pass('bina@example.com', 'blue paper kite') });
  const helper = await site.visitor().login('helper@example.com', 'blue paper kite');
  assert.equal((await helper.call('me')).user.space, 'Green Valley Alumni Club');
  for (const [f, ...args] of [['addMate', { name: 'X', email: 'x@example.com', role: 'owner', pass: pass('x@example.com', 'blue paper kite') }], ['removeMate', m.id], ['mateAccess', m.id, pass('helper@example.com', 'blue paper kite')], ['backupHead'], ['backupRows', 'people', ''], ['restoreSettings', {}]]) assert.equal((await helper.ask(f, ...args)).status, 403, f);
  assert.equal((await helper.call('listTeam')).length, 2);
  await owner.call('mateAccess', m.id, pass('helper@example.com', 'red paper kite')); assert.equal((await helper.call('me')).user, null);
  await helper.login('helper@example.com', 'red paper kite');
  await owner.call('removeMate', m.id); assert.equal((await helper.call('me')).user, null);
});

test('the super admin of the .env file', async () => {
  const v = site.visitor(), other = await site.visitor().login('bina@example.com', 'new river boat');
  for (const f of ['adminHome', 'adminPause', 'adminLink', 'adminRemove', 'adminRoom', 'adminSignups', 'adminMailTest']) assert.equal((await other.ask(f)).status, 403, f);
  await v.refused('signIn', /not right/, ADMIN.email, pass(ADMIN.email, 'three loud lamps'));
  await v.login(ADMIN.email, ADMIN.word);
  assert.deepEqual([(await v.call('me')).user.admin, (await v.call('me')).user.name], [true, 'Site Owner']);
  const h = await v.call('adminHome'), bina = h.accounts.find(a => a.email === 'bina@example.com');
  assert.ok(h.accounts.length >= 3); assert.equal(bina.club, 'Bina Club'); assert.ok(!JSON.stringify(h).includes('password'));
  await v.call('adminPause', bina.id, true); assert.equal((await other.call('me')).user, null);
  await other.refused('signIn', /paused/, 'bina@example.com', pass('bina@example.com', 'new river boat'));
  await v.call('adminPause', bina.id, false); await other.login('bina@example.com', 'new river boat');
  const link = await v.call('adminLink', bina.id); assert.match(link, /\/reset\?k=/);
  await site.visitor().call('reset', new URL(link).searchParams.get('k'), pass('bina@example.com', 'kite paper blue'), 'en');
  await v.call('adminRoom', bina.space, 5); assert.equal((await other.login('bina@example.com', 'kite paper blue')).call && (await other.call('roomOf')).mb, 5);
  await v.call('adminSignups', false); await site.visitor().refused('signUp', /closed/, { name: 'A', email: 'late@example.com', club: 'C', lang: 'en', pass: pass('late@example.com', 'green boat river') });
  await v.call('adminSignups', true);
  const n = post.letters.length; assert.equal(await v.call('adminMailTest'), ADMIN.email); assert.equal((await post.next(ADMIN.email, n)).to, ADMIN.email);
  await v.refused('removeMe', /\.env/, pass(ADMIN.email, ADMIN.word)); await v.refused('newPassword', /\.env/, pass('a', 'b'), pass('a', 'b'), 'en');
  await v.refused('adminRemove', /your own/, 'super'); await v.refused('adminPause', /your own/, 'super', true);
  await v.call('adminRemove', bina.space); assert.equal((await other.call('me')).user, null);
  assert.equal(site.sql('select count(*) as n from users where email = ?', 'bina@example.com')[0].n, 0);
});

test('remove an account with everything in it', async () => {
  const v = site.visitor(); await v.join('leaving@example.com', 'Leaving Club');
  const { space_id } = site.sql('select space_id from users where email = ?', 'leaving@example.com')[0];
  await v.call('createEvent', { title: { en: 'X', bn: '' }, date: '2027-01-01' });
  await v.refused('removeMe', /present password/, pass('leaving@example.com', 'not this one'));
  await v.call('removeMe', pass('leaving@example.com', 'green boat river'));
  assert.equal((await v.call('me')).user, null);
  for (const t of ['users', 'events', 'people', 'files']) assert.equal(site.sql(`select count(*) as n from ${t} where space_id = ?`, space_id)[0].n, 0, t);
});

test('nothing goes in from another website', async () => {
  const v = await site.visitor().login('asha@example.com', 'river green boat'), body = '[]';
  assert.equal((await v.fetch('/api/home', { method: 'POST', body })).status, 403, 'without the header');
  assert.equal((await v.fetch('/api/home', { method: 'POST', headers: { 'x-em': '1', origin: 'https://evil.example' }, body })).status, 403, 'from another address');
  assert.equal((await v.fetch('/api/home', { method: 'POST', headers: { 'x-em': '1', 'sec-fetch-site': 'cross-site' }, body })).status, 403);
  assert.equal((await v.fetch('/api/home', { headers: { 'x-em': '1' } })).status, 403, 'as a link');
  for (const name of ['constructor', '__proto__', 'toString', 'makeSuper', 'startSession', 'hashKey']) assert.equal((await v.ask(name)).status, 404, name);
});
