import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { bi, design, event, png, website } from './helper.mjs';

let site, v, other;
before(async () => { site = await website(); v = await site.visitor().join('club@example.com', 'Club'); other = await site.visitor().login('club@example.com'); });
after(() => site.stop());
const row = (name, more = {}) => ({ data: { name, ...more } });

test('make, change, copy, remove and bring back an event', async () => {
  const id = await v.call('createEvent', event({ plan: [{ id: 'p1', day: 0, at: '10:00', title: bi('Tea'), place: bi(), by: '' }], todo: [{ id: 't1', text: bi('Book'), by: '', due: '2027-01-01', done: true }] }), undefined, design('batch', 'Batch'));
  let b = await v.call('bundle', id);
  assert.equal(b.event.designId, 'batch'); assert.equal(b.own[0].name.en, 'Batch'); assert.equal(b.event.data.title.bn, 'বার্ষিক পুনর্মিলনী ২০২৭');
  const saved = await v.call('saveEvent', id, { title: bi('New name'), fee: 700, page: { code: 'STOLEN', on: true } });
  assert.equal(saved.data.title.en, 'New name'); assert.equal(saved.data.venue.en, 'Community Hall'); assert.deepEqual(saved.data.page, { code: '', on: false });
  await v.call('savePerson', id, null, row('Guest'));
  const copy = await v.call('createEvent', { title: bi('Next year'), date: '2028-01-07', time: '11:00' }, id);
  b = await v.call('bundle', copy);
  assert.equal(b.people.length, 0); assert.equal(b.event.data.fee, 700); assert.equal(b.event.designId, 'batch'); assert.equal(b.own.length, 1);
  assert.equal(b.event.data.plan[0].at, '11:00'); assert.deepEqual([b.event.data.todo[0].done, b.event.data.todo[0].due], [false, '2027-12-31']);
  await v.call('removeEvent', copy); assert.equal((await v.ask('bundle', copy)).status, 404);
  assert.equal((await v.call('removedEvents'))[0].id, copy); await v.call('removeEvent', copy, true); assert.equal((await v.call('home')).events.length, 2);
  const h = (await v.call('home')).events.find(e => e.id === id); assert.equal(h.people, 1); assert.equal(h.data.plan, undefined);
});

test('two people work on the same lists at the same time and lose nothing', async () => {
  const id = await v.call('createEvent', event()), item = n => ({ id: `x${n}`, day: 0, at: '', title: bi(`Item ${n}`), place: bi(), by: '' });
  await Promise.all(Array.from({ length: 12 }, (_, n) => (n % 2 ? v : other).call('saveList', id, 'plan', [item(n)])));
  assert.equal((await v.call('bundle', id)).event.data.plan.length, 12);
  await Promise.all([v.call('saveList', id, 'plan', [], ['x1', 'x2']), other.call('saveList', id, 'plan', [{ ...item(3), by: 'Asha' }]), v.call('saveEvent', id, { fee: 5 }), other.call('saveEvent', id, { contact: '1' })]);
  const { data } = (await v.call('bundle', id)).event;
  assert.equal(data.plan.length, 10); assert.equal(data.plan.find(x => x.id === 'x3').by, 'Asha'); assert.deepEqual([data.fee, data.contact], [5, '1']);
});

test('people: upload, correct, number, print, remove', async () => {
  const id = await v.call('createEvent', event()), r = await v.call('importPeople', id, [row('Asha', { mobile: '01700000001', member_id: '11' }), row('Bina', { mobile: '01700000002' }), { ...row('Chitra'), sl: 9 }], [{ key: 'name', label: bi('Name'), list: true }]);
  assert.deepEqual([r.added, r.updated], [3, 0]);
  const [asha, bina, chitra] = r.people; assert.deepEqual([asha.sl, bina.sl, chitra.sl], [1, 2, 9]); assert.match(asha.code, /^\w{10}$/);
  const u = await v.call('importPeople', id, [{ id: asha.id, data: { paid: '500' } }, row('Dola')]);
  assert.deepEqual([u.added, u.updated, u.people.length], [1, 1, 4]); assert.deepEqual(u.people[0].data, { name: 'Asha', mobile: '01700000001', member_id: '11', paid: '500' }); assert.equal(u.people[3].sl, 10);
  const p = await v.call('savePerson', id, asha.id, { data: { name: 'Asha B', paid: '' } }); assert.equal(p.data.name, 'Asha B');
  const s = await v.call('stampPeople', id, [asha.id, bina.id], 'made'); assert.ok(s.every(x => x.madeAt)); assert.equal((await v.call('home')).events.find(e => e.id === id).made, 2);
  assert.equal((await v.call('patchPeople', id, [asha.id, bina.id], { paid: '1000' })).every(x => x.data.paid === '1000'), true);
  assert.deepEqual((await v.call('renumberPeople', id, [chitra.id, bina.id, asha.id])).map(x => [x.data.name, x.sl]).sort((a, b) => a[1] - b[1]).slice(0, 3), [['Chitra', 1], ['Bina', 2], ['Asha B', 3]]);
  await v.call('removePeople', id, [bina.id]); assert.equal((await v.call('removedPeople', id))[0].data.name, 'Bina'); await v.call('removePeople', id, [bina.id], true); assert.equal((await v.call('bundle', id)).people.length, 4);
  assert.equal((await v.call('knownPeople', (await v.call('createEvent', event())), '0170000000')).length > 0, true);
  const to = await v.call('createEvent', event({ title: bi('Copy to') })); assert.equal((await v.call('copyPeople', id, to)).added, 4); assert.equal((await v.call('copyPeople', id, to)).added, 0);
});

test('a list of 1,000 people', async () => {
  const id = await v.call('createEvent', event()), rows = Array.from({ length: 1000 }, (_, i) => row(`সদস্য ${i}`, { mobile: `0171${String(i).padStart(7, '0')}`, department: 'Computer', year: '2012', blood: 'B+', paid: '500' }));
  assert.equal((await v.call('importPeople', id, rows)).people.length, 1000); assert.equal((await v.call('stampPeople', id, (await v.call('bundle', id)).people.map(p => p.id), 'printed')).length, 1000);
  const [part, rest] = [await v.call('importPeople', id, [row('Part one')], undefined, true), await v.call('importPeople', id, [row('Part two')])]; assert.deepEqual([part.people.length, part.added, rest.people.length], [0, 1, 1002]); assert.deepEqual(rest.people.slice(-2).map(p => p.sl), [1001, 1002]);
  await v.refused('importPeople', /5,000/, id, Array.from({ length: 5001 }, () => row('x')));
});

test('photos: saved once, shown small and large, thrown away when nobody uses them', async () => {
  const id = await v.call('createEvent', event()), a = await v.upload(png(1)), again = await v.upload(png(1)), b = await v.upload(png(2)), old = await v.upload(png(3));
  assert.equal(a.id, again.id); assert.notEqual(a.id, b.id);
  const r = await v.fetch(`/files/${a.id}`); assert.equal(r.headers.get('content-type'), 'image/png'); assert.match(r.headers.get('cache-control'), /private/); assert.deepEqual(Buffer.from(await r.arrayBuffer()), png(1));
  const { people: [p] } = await v.call('importPeople', id, [row('With photo')]); assert.equal((await v.call('setPhotos', id, [{ id: p.id, photo: { id: a.id, w: 1, h: 1 } }]))[0].photo.id, a.id);
  await v.call('saveSettings', { logo: { id: b.id, w: 1, h: 1 } });
  // Every place that can hold a picture: receipt, logo and signature of an event, a design, and the card of one person.
  const kept = []; for (let i = 10; i < 16; i++) kept.push(await v.upload(png(i)));
  await v.call('saveMoney', id, null, { kind: 'out', what: 'x', amount: 1, receipt: { id: kept[0].id, w: 1, h: 1 } }); await v.call('saveEvent', id, { logo: { id: kept[1].id, w: 1, h: 1 }, signers: [{ name: bi(), title: bi(), file: { id: kept[2].id, w: 1, h: 1 } }] });
  const pic = k => ({ ...design(), front: [{ id: 'extra', type: 'image', src: kept[k].id, x: 0, y: 0, w: 5, h: 5 }] }); await v.call('saveEventDesign', id, pic(3)); await v.call('saveLibraryDesign', { ...pic(4), id: 'own-9' }); await v.call('savePerson', id, p.id, { card: { parts: { desk: { front: { extra: { src: kept[5].id } } } } } });
  assert.ok((await v.call('roomOf')).used > 0);
  site.sql(`update files set created_at = '2020-01-01T00:00:00.000Z'`); await site.night(); await new Promise(r => setTimeout(r, 300));
  assert.deepEqual((await Promise.all([a, b, old, ...kept].map(f => v.fetch(`/files/${f.id}`)))).map(r => r.status), [200, 200, 404, 200, 200, 200, 200, 200, 200]);
  // Removed people keep their photo for 60 days, then both go.
  await v.call('removePeople', id, [p.id]); site.sql(`update spaces set tidy = 1`); await site.night(); assert.equal((await v.fetch(`/files/${a.id}`)).status, 200);
  site.sql(`update people set deleted_at = '2020-01-01T00:00:00.000Z' where id = ?`, p.id); site.sql(`update spaces set tidy = 1`); await site.night(); assert.equal((await v.fetch(`/files/${a.id}`)).status, 404);
  assert.equal((await v.call('removedPeople', id)).length, 0);
});

test('money', async () => {
  const id = await v.call('createEvent', event()), m = await v.call('saveMoney', id, null, { kind: 'out', what: 'Hall', amount: 3000, line: 'venue', date: '2027-01-01', paid: true });
  assert.equal((await v.call('saveMoney', id, m.id, { amount: 3500 })).amount, 3500); assert.equal((await v.call('bundle', id)).money[0].what, 'Hall');
  await v.refused('saveMoney', /in numbers/, id, null, { what: 'x', amount: -1 }); await v.refused('saveMoney', /in numbers/, id, null, { what: 'x', amount: 'many' });
  await v.call('removeMoney', id, m.id); assert.equal((await v.call('bundle', id)).money.length, 0); await v.call('removeMoney', id, m.id, true); assert.equal((await v.call('bundle', id)).money.length, 1);
});

test('card designs: an event keeps its own copy', async () => {
  const id = await v.call('createEvent', event(), undefined, design('desk', 'First'));
  await v.call('saveLibraryDesign', design('desk', 'Changed in the library')); assert.equal((await v.call('bundle', id)).own[0].name.en, 'First');
  await v.call('saveEventDesign', id, design('desk', 'Changed in the event')); assert.equal((await v.call('bundle', id)).own[0].name.en, 'Changed in the event'); assert.equal((await v.call('home')).designs.find(d => d.id === 'desk').name.en, 'Changed in the library');
  await v.call('chooseDesign', id, design('orbit', 'Orbit')); await v.call('chooseDesign', id, design('desk', 'Not taken again')); assert.equal((await v.call('bundle', id)).own.find(d => d.id === 'desk').name.en, 'Changed in the event');
  await v.call('removeLibraryDesign', 'desk'); assert.equal((await v.call('home')).designs.some(d => d.id === 'desk'), false);
});

test('the page for members: open, closed, in both languages, without anything private', async () => {
  const plan = [{ id: 'a', day: 0, at: '10:00', title: bi('Tea', 'চা'), place: bi('Garden'), by: 'Secret helper' }, { id: 'b', day: 0, at: '09:00', title: bi('Secret meeting'), place: bi(), by: '', hide: true }], id = await v.call('createEvent', event({ title: bi('<b>Reunion</b> & more'), plan, contact: '01700-000000' })), guest = site.visitor();
  await v.call('savePerson', id, null, row('Secret member')); const { code } = await v.call('sharePage', id, true); assert.match(code, /^\w{10}$/);
  const r = await guest.fetch(`/e/${code}?l=en`), html = await r.text(); assert.equal(r.status, 200);
  assert.match(html, /&lt;b&gt;Reunion&lt;\/b&gt; &amp; more/); assert.match(html, /Tea/); assert.match(html, /Garden/); assert.doesNotMatch(html, /Secret/); assert.match(await (await guest.fetch(`/e/${code}?l=bn`)).text(), /চা/);
  const ics = await (await guest.fetch(`/e/${code}/calendar`)).text(); assert.match(ics, /DTSTART:20270108T040000Z/); assert.ok(ics.split('\r\n').every(l => Buffer.byteLength(l) <= 75)); assert.doesNotMatch(ics, /Secret/);
  assert.equal((await guest.fetch(`/e/${code}/logo`)).headers.get('content-type'), 'image/svg+xml');
  await v.call('sharePage', id, false); assert.equal((await guest.fetch(`/e/${code}`)).status, 404); assert.equal((await v.call('sharePage', id, true)).code, code);
});

test('at the gate: a scan marks the arrival', async () => {
  const id = await v.call('createEvent', event()), { people: [p] } = await v.call('importPeople', id, [row('Arriving', { pass: 'guest' })]);
  const r = await v.fetch(`/c/${p.code}`, { method: 'POST', body: new URLSearchParams({ on: '1' }) }); assert.equal(r.status, 303);
  assert.match(await (await v.fetch(`/c/${p.code}`)).text(), /Arrived at/); assert.ok((await v.call('bundle', id)).people[0].arrivedAt);
  await v.call('markArrived', p.code, false); assert.equal((await v.call('bundle', id)).people[0].arrivedAt, null);
  await v.call('removePeople', id, [p.id]); assert.equal((await v.fetch(`/c/${p.code}`)).status, 404);
});
