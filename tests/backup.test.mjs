import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { bi, design, event, png, website } from './helper.mjs';

let site;
before(async () => { site = await website(); });
after(() => site.stop());
const TABLES = ['events', 'designs', 'event_designs', 'people', 'payments', 'payment_submissions'];
const take = async v => { const out = { ...(await v.call('backupHead')), tables: {} }; for (const t of TABLES) { out.tables[t] = []; for (let at = ''; ;) { const { rows, next } = await v.call('backupRows', t, at); out.tables[t].push(...rows); if (!next) break; at = next; } } return out; };
const put = async (v, b) => { await v.call('restoreSettings', b.settings); for (const t of TABLES) for (let i = 0; i < (b.tables[t] ?? []).length; i += 200) await v.call('restoreRows', t, b.tables[t].slice(i, i + 200)); };

test('everything comes back in another account, twice the same', async () => {
  const a = await site.visitor().join('from@example.com', 'From Club'), id = await a.call('createEvent', event(), undefined, design()), f = await a.upload(png(5));
  await a.call('importPeople', id, Array.from({ length: 700 }, (_, i) => ({ data: { name: `Member ${i}` } }))); await a.call('savePerson', id, null, { data: { name: 'Edited' }, photo: { id: f.id, w: 1, h: 1 }, crop: { x: 0.4, y: 0.5, z: 2 }, card: { design: 'orbit' } });
  await a.call('saveMoney', id, null, { kind: 'in', what: 'Sponsor', amount: 100 }); const payer = (await a.call('bundle', id)).people[0], sub = await a.call('savePaymentSubmission', id, null, { personId: payer.id, method: 'bKash', transactionId: 'T1', amount: 500 }); await a.call('savePaymentSubmission', id, sub.id, { status: 'rejected', rejectReason: 'x'.repeat(200) }); await a.call('savePaymentSubmission', id, null, { personId: payer.id, method: 'Cash', amount: 5, proofFile: f.id }); await a.call('saveLibraryDesign', design('own-1', 'Own')); await a.call('saveSettings', { greeting: bi('Hello') });
  const file = await take(a); assert.equal(file.kind, 'eventmanager-backup'); assert.equal(file.tables.people.length, 701); assert.equal(file.files.length, 1); assert.ok(!/@example\.com|password/.test(JSON.stringify(file)), 'accounts are not in a backup');
  const b = await site.visitor().join('to@example.com', 'To Club'); await put(b, file); await put(b, file);
  const [x, y] = [await a.call('bundle', id), await b.call('bundle', id)]; assert.deepEqual(y, x); assert.equal(y.paymentSubmissions.length, 2); assert.equal((await b.call('mySettings')).greeting.en, 'Hello'); assert.equal((await b.call('home')).designs.length, 1);
});

test('a backup of the first website, ARRP Events, still fits', async () => {
  const v = await site.visitor().join('arrp@example.com', 'ARRP'), old = {
    kind: 'arrp-events-backup', version: 2, settings: { org: bi('Association'), signers: [], publicUrl: '' }, files: [], tables: {
      events: [{ id: 'e1', data: event({ title: bi('Old event') }), design_id: 'arc', created_at: '2026-12-01T10:00:00.000Z', updated_at: '2026-12-02T10:00:00.000Z', deleted_at: null }], designs: [], event_designs: [{ event_id: 'e1', design_id: 'arc', data: design('arc', 'Arc'), updated_at: '2026-12-01T10:00:00.000Z' }],
      people: [{ id: 'p1', event_id: 'e1', sl: 1, data: { name: 'Old member' }, photo: null, crop: null, card: null, code: 'oldcode123', made_at: '2026-12-03T10:00:00.000Z', printed_at: null, arrived_at: null, created_at: '2026-12-01T10:00:00.000Z', updated_at: '2026-12-01T10:00:00.000Z', deleted_at: null }],
      payments: [{ id: 'm1', event_id: 'e1', data: { kind: 'out', what: 'Hall', amount: 100 }, created_at: '2026-12-01T10:00:00.000Z', updated_at: '2026-12-01T10:00:00.000Z', deleted_at: null }],
    },
  };
  await put(v, old); const b = await v.call('bundle', 'e1');
  assert.deepEqual([b.event.data.title.en, b.event.designId, b.people[0].data.name, b.people[0].code, b.money[0].amount, b.own[0].name.en], ['Old event', 'arc', 'Old member', 'oldcode123', 100, 'Arc']);
});

test('a broken file is refused and changes nothing', async () => {
  const v = await site.visitor().join('broken@example.com', 'Broken');
  await v.refused('restoreRows', /not complete/, 'users', [{ id: 'x' }]); await v.refused('restoreRows', /not complete/, 'events', [{ data: {} }]); await v.refused('restoreRows', /not complete/, 'events', 'text'); await v.refused('restoreRows', null, 'people', [{ id: 'p', event_id: 'none', data: {} }]);
  assert.equal((await v.call('home')).events.length, 0);
});
