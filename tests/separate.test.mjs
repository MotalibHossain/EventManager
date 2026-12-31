import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { bi, design, event, png, website } from './helper.mjs';

// Two clubs use the same website. Whatever one of them asks for, it must never see or change anything of the other.

let site, a, b, ev, form, person, money, paid, photo, before_;
const all = () => Object.fromEntries(['spaces', 'events', 'people', 'payments', 'payment_submissions', 'event_designs', 'designs', 'files', 'forms', 'shorts'].map(t => [t, site.sql(`select * from ${t} where ${t === 'spaces' ? 'id' : 'space_id'} = ? order by 1, 2, 3`, a.space).map(r => ({ ...r }))]));

before(async () => {
  site = await website();
  a = await site.visitor().join('a@example.com', 'Club A'); b = await site.visitor().join('b@example.com', 'Club B');
  a.space = site.sql('select space_id as s from users where email = ?', 'a@example.com')[0].s;
  ev = await a.call('createEvent', event(), undefined, design());
  photo = await a.upload(png(1));
  person = await a.call('savePerson', ev, null, { data: { name: 'Secret Person', mobile: '01700000000', member_id: '77' }, photo: { id: photo.id, w: 2, h: 2 } });
  money = await a.call('saveMoney', ev, null, { kind: 'out', what: 'Secret cost', amount: 10, line: 'other', date: '2027-01-01', paid: true });
  paid = await a.call('savePaymentSubmission', ev, null, { personId: person.id, method: 'bkash', transactionId: 'Secret transaction', amount: 500, date: '2027-01-01', note: 'Secret note' });
  await a.call('saveLibraryDesign', design('own-1', 'Secret design')); await a.call('saveSettings', { greeting: bi('Secret greeting') });
  await a.call('saveList', ev, 'plan', [{ id: 'p1', day: 0, at: '10:00', title: bi('Secret plan'), place: bi(), by: '' }]);
  form = await a.call('setRegForm', ev, { on: true, ask: ['member_id'] }); await a.call('saveShorts', ev, { 'https://site.example/x/i/abc': 'https://is.gd/Club_abcdef' });
  before_ = await all();
});
after(() => site.stop());

test('club B gets nothing of club A, whatever it asks', async () => {
  const mine = await b.call('createEvent', event({ title: bi('Event of B') }), undefined, design()), P = { data: { name: 'Changed' } }, seen = [];
  const tries = [
    ['bundle', ev], ['home'], ['mySettings'], ['removedEvents'], ['listEventNames', ''], ['removedPeople', ev], ['knownPeople', mine, 'Secret'], ['knownPeople', mine, '01700000000'], ['knownPeople', ev, 'Secret'],
    ['saveEvent', ev, { title: bi('Taken') }], ['saveList', ev, 'plan', [], ['p1']], ['sharePage', ev, true], ['createEvent', { title: bi('Copy') }, ev], ['removeEvent', ev], ['removeEvent', ev, true],
    ['savePerson', ev, person.id, P], ['savePerson', mine, person.id, P], ['savePerson', ev, null, P], ['importPeople', ev, [{ data: { name: 'New' } }]], ['importPeople', mine, [{ id: person.id, data: { name: 'New' } }]],
    ['removePeople', ev, [person.id]], ['removePeople', mine, [person.id]], ['patchPeople', ev, [person.id], { paid: '1' }], ['patchPeople', mine, [person.id], { paid: '1' }], ['setPhotos', ev, [{ id: person.id, photo: null }]], ['setPhotos', mine, [{ id: person.id, photo: null }]],
    ['stampPeople', ev, [person.id], 'arrived'], ['stampPeople', mine, [person.id], 'made'], ['renumberPeople', ev, [person.id]], ['copyPeople', ev, mine], ['copyPeople', mine, ev], ['markArrived', person.code, true],
    ['saveMoney', ev, money.id, { amount: 1 }], ['saveMoney', mine, money.id, { amount: 1 }], ['saveMoney', ev, null, { what: 'x', amount: 1 }], ['removeMoney', ev, money.id], ['removeMoney', mine, money.id],
    ['paymentSubmissions', ev], ['paymentSubmissions', mine], ['savePaymentSubmission', ev, paid.id, { status: 'verified' }], ['savePaymentSubmission', mine, paid.id, { status: 'verified' }], ['savePaymentSubmission', ev, null, { personId: person.id, amount: 1 }], ['removePaymentSubmission', ev, paid.id], ['removePaymentSubmission', mine, paid.id],
    ['chooseDesign', ev, design('x')], ['saveEventDesign', ev, design('desk', 'Taken')], ['removeLibraryDesign', 'own-1'],
    ['regForm', ev], ['regForms', ev], ['removeRegForm', ev, form.code], ['removeRegForm', mine, form.code], ['setRegForm', ev, { on: false }, form.code], ['setRegForm', mine, { on: false }, form.code], ['setRegForm', ev, { on: true }, null], ['setRegForm', ev, { on: true, ask: ['paid'] }], ['shorts', ev], ['saveShorts', ev, { 'https://site.example/y': 'https://is.gd/Other_abc' }], ['makeShorts', ev, [{ long: 'https://site.example/z' }]], ['previewForm', ev, { items: [] }, 'en', 'open'],
    ['backupHead'], ['backupRows', 'events', ''], ['backupRows', 'people', ''], ['backupRows', 'payments', ''], ['backupRows', 'payment_submissions', ''], ['backupRows', 'designs', ''], ['backupRows', 'event_designs', ''], ['listTeam'],
  ];
  for (const [f, ...args] of tries) { const r = await b.ask(f, ...args); seen.push([f, r]); assert.doesNotMatch(JSON.stringify(r), /Secret|01700000000|a@example\.com|Club A/, `${f} told something`); }
  assert.deepEqual(await all(), before_, 'something of club A was changed');
  assert.equal(site.sql('select count(*) as n from payment_submissions')[0].n, 1, 'a payment was written into an event of club A');
  assert.ok(seen.filter(([, r]) => r.ok).length > 5, 'the test really asked');
});

test('a backup file cannot write into another club, not even with its ids', async () => {
  await b.call('restoreRows', 'events', [{ id: ev, space_id: a.space, data: event({ title: bi('From a file') }), design_id: 'desk' }]);
  await b.call('restoreRows', 'people', [{ id: person.id, event_id: ev, space_id: a.space, data: { name: 'From a file' }, sl: 1, code: person.code }]);
  await b.call('restoreSettings', { greeting: bi('From a file') });
  assert.deepEqual(await all(), before_);
  assert.equal((await b.call('bundle', ev)).people[0].data.name, 'From a file');
  // Both clubs now have a card with this code. Club A still opens its own.
  assert.match(await (await a.fetch(`/c/${person.code}`)).text(), /Secret Person/);
});

test('photos show only to the club they belong to', async () => {
  assert.equal((await a.fetch(`/files/${photo.id}`)).status, 200);
  assert.equal((await b.fetch(`/files/${photo.id}`)).status, 404); assert.equal((await site.visitor().fetch(`/files/${photo.id}`)).status, 401);
  assert.equal((await site.visitor().upload(png(2))).status, 401);
  const text = await a.upload(Buffer.from('<script>alert(1)</script>')); assert.equal(text.ok, false);
});

test('a scanned card tells strangers only that it is valid', async () => {
  const stranger = await (await site.visitor().fetch(`/c/${person.code}`)).text(), member = await (await a.fetch(`/c/${person.code}`)).text();
  assert.match(stranger, /This card is valid/); assert.doesNotMatch(stranger, /77|01700000000|Mark as arrived/); assert.match(member, /77/); assert.match(member, /Mark as arrived/); assert.doesNotMatch(member, /01700000000/);
  assert.equal((await site.visitor().fetch(`/c/${person.code}`, { method: 'POST', body: new URLSearchParams({ on: '1' }) })).status, 401);
});

test('no function was forgotten in this file', async () => {
  const { readFileSync } = await import('node:fs'), api = readFileSync(new URL('../src/lib/api.ts', import.meta.url), 'utf8'), here = readFileSync(new URL(import.meta.url), 'utf8') + readFileSync(new URL('accounts.test.mjs', import.meta.url), 'utf8') + readFileSync(new URL('site.test.mjs', import.meta.url), 'utf8');
  const names = [...api.slice(api.indexOf('export type Api = {')).matchAll(/^  (\w+)(?:<[^>]*>)?\(/gm)].map(m => m[1]), safe = ['askVerify', 'roomOf', 'saveSettings', 'saveLibraryDesign'];
  assert.ok(names.length > 50); for (const n of names) assert.ok(safe.includes(n) || here.includes(`'${n}'`), `${n} is not tested`);
});
