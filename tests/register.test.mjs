import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { bi, event, png, website } from './helper.mjs';

// Links with the name of the organisation, who takes part in an event, and the registration form.

const FIELDS = [['member_id', 'ID'], ['name', 'Name'], ['name_bn', 'Name in Bangla'], ['department', 'Department'], ['mobile', 'Mobile'], ['email', 'Email'], ['persons', 'Persons'], ['paid', 'Paid']].map(([key, en]) => ({ key, label: bi(en), list: true })).concat({ key: 'shirt', label: bi('Shirt size'), list: false, own: true });
let site, v, id;
before(async () => { site = await website(); v = await site.visitor().join('club@example.com', 'iTechEys'); id = await v.call('createEvent', event({ title: bi('Tech Day 2099'), date: '2099-02-06', org: bi('iTechEys'), orgShort: bi('ITE'), fields: FIELDS, payment: bi('bKash 01800000000') })); });
after(() => site.stop());
const people = async (e = id) => (await v.call('bundle', e)).people;
const send = (code, data, who = site.visitor(), more = {}) => who.fetch(`/iTechEys/r/${code}?l=en`, { method: 'POST', body: new URLSearchParams(data), ...more });

test('the name of the organisation stands in every link, and old links keep working', async () => {
  const p = await v.call('savePerson', id, null, { data: { name: 'Link Person', mobile: '01700000001' } }), page = await v.call('sharePage', id, true), g = site.visitor();
  for (const [kind, code, words] of [['i', p.code, /Dear Link Person/], ['c', p.code, /This card is valid/], ['e', page.code, /Tech Day 2099/]]) {
    for (const path of [`/iTechEys/${kind}/${code}`, `/${kind}/${code}`]) { const r = await g.fetch(`${path}?l=en`); assert.equal(r.status, 200, path); assert.match(await r.text(), words); }
    const old = await g.fetch(`/Another-Name/${kind}/${code}?l=bn`); assert.equal(old.status, 302); assert.equal(old.headers.get('location'), `/iTechEys/${kind}/${code}?l=bn`);
  }
  const html = await (await g.fetch(`/i/${p.code}?l=en`)).text(); assert.match(html, new RegExp(`href="/iTechEys/i/${p.code}/calendar`)); assert.match(html, /og:site_name" content="iTechEys"/); assert.doesNotMatch(html, /brand\/share\.png/, 'the preview does not show the picture of this website');
  const yes = await g.fetch(`/iTechEys/i/${p.code}?l=en`, { method: 'POST', body: new URLSearchParams({ answer: 'yes' }) }); assert.equal(yes.headers.get('location'), `/iTechEys/i/${p.code}?l=en`);
  const mark = await v.fetch(`/iTechEys/c/${p.code}`, { method: 'POST', body: new URLSearchParams({ on: '1' }) }); assert.equal(mark.headers.get('location'), `/iTechEys/c/${p.code}`); assert.match(await (await v.fetch(`/iTechEys/c/${p.code}`)).text(), /Arrived at/);
  assert.equal((await g.fetch(`/iTechEys/c/${p.code}`, { method: 'POST', body: new URLSearchParams({ on: '1' }) })).status, 401);
  assert.match((await g.fetch(`/iTechEys/i/${p.code}/logo`)).headers.get('content-type'), /svg/); assert.match((await g.fetch(`/iTechEys/i/${p.code}/calendar`)).headers.get('content-type'), /calendar/);
  const f = await v.upload(png(9)); await v.call('saveEvent', id, { logo: { id: f.id, w: 2, h: 2 } }); assert.match(await (await g.fetch(`/i/${p.code}`)).text(), new RegExp(`og:image" content="[^"]*/iTechEys/i/${p.code}/logo"`)); await v.call('saveEvent', id, { logo: null });
  // Without a name in Latin letters the address stays short.
  await v.call('saveEvent', id, { org: bi('', 'আইটেক'), orgShort: bi() }); assert.match(await (await g.fetch(`/i/${p.code}`)).text(), new RegExp(`href="/i/${p.code}/calendar`)); await v.call('saveEvent', id, { org: bi('iTechEys'), orgShort: bi('ITE') });
});

test('whoever does not take part has no card and no invitation, and is not counted', async () => {
  const e = await v.call('createEvent', event({ org: bi('iTechEys') })), { people: list } = await v.call('importPeople', e, [{ data: { name: 'Comes', mobile: '01700000011' } }, { data: { name: 'Stays', mobile: '01700000012', takesPart: 'no' } }]), stays = list.find(p => p.data.name === 'Stays'), g = site.visitor();
  await v.call('stampPeople', e, list.map(p => p.id), 'made');
  const row = async () => { const x = (await v.call('home')).events.find(x => x.id === e); return [x.people, x.out, x.made]; };
  assert.deepEqual(await row(), [2, 1, 1]);
  assert.equal((await g.fetch(`/i/${stays.code}`)).status, 404); assert.equal((await g.fetch(`/c/${stays.code}`)).status, 404); await v.refused('markArrived', /removed/, stays.code, true);
  const [now] = await v.call('patchPeople', e, [stays.id], { takesPart: 'yes' }, true); assert.equal(now.updatedAt, stays.updatedAt, 'a printed card stays printed'); assert.deepEqual(await row(), [2, 0, 2]); assert.equal((await g.fetch(`/i/${stays.code}`)).status, 200);
  // The next event asks anew.
  await v.call('patchPeople', e, [stays.id], { takesPart: 'no' }, true); const next = await v.call('createEvent', event()); const { people: copy } = await v.call('copyPeople', e, next); assert.equal(copy.length, 2); assert.ok(copy.every(p => !('takesPart' in p.data)));
});

test('the form is closed at first, asks what the committee chose, and keeps its address', async () => {
  const first = await v.call('regForm', id); assert.deepEqual(first, { code: '', on: false, ask: ['member_id', 'department', 'persons'] });
  const f = await v.call('setRegForm', id, { on: true, ask: ['member_id', 'persons', 'shirt', 'paid', 'made_up'] }); assert.match(f.code, /^\w{10}$/);
  const r = await site.visitor().fetch(`/iTechEys/r/${f.code}?l=en`), html = await r.text(); assert.equal(r.status, 200);
  assert.match(html, /name="name"/); assert.match(html, /name="mobile"/); assert.match(html, /name="shirt"/); assert.match(html, /৳500/); assert.match(html, /bKash 01800000000/); assert.doesNotMatch(html, /name="paid"|name="department"|made_up|Link Person|01700000001/); assert.match(r.headers.get('x-robots-tag'), /noindex/); assert.match(r.headers.get('content-security-policy'), /form-action 'self'/);
  await v.call('setRegForm', id, { on: false }); assert.equal((await site.visitor().fetch(`/r/${f.code}`)).status, 404); assert.equal((await send(f.code, { name: 'Too Late', mobile: '01700000099' })).status, 404);
  const again = await v.call('setRegForm', id, { on: true }); assert.equal(again.code, f.code); assert.deepEqual(again.ask, ['member_id', 'persons', 'shirt', 'paid', 'made_up']);
  await v.refused('regForm', /removed/, 'nothing');
});

test('somebody registers and stands in the list', async () => {
  const { code } = await v.call('regForm', id), r = await send(code, { name: 'MD NEW PERSON', mobile: '+88 01711-111111', persons: '3', shirt: '<b>XL</b>', paid: '9999', takesPart: 'no', pass: 'guest' });
  assert.equal(r.status, 303); assert.equal(r.headers.get('location'), `/iTechEys/r/${code}?l=en&ok=1`); assert.match(await (await site.visitor().fetch(r.headers.get('location'))).text(), /Your registration has been received/);
  const p = (await people()).find(x => x.data.mobile === '01711111111'); assert.deepEqual(p.data, { name: 'Md. New Person', mobile: '01711111111', persons: '3', shirt: '<b>XL</b>', pass: 'member', viaForm: 'yes' }); assert.ok(p.sl > 1); assert.match(p.code, /^\w{10}$/);
  // The same form twice at the same moment, and once more later.
  await Promise.all([1, 2, 3].map(() => send(code, { name: 'Twice Pressed', mobile: '01711111112' }))); await send(code, { name: 'twice pressed', mobile: '01711111112' }); assert.equal((await people()).filter(x => x.data.mobile === '01711111112').length, 1);
  // A family shares a number.
  await send(code, { name: 'Another Relative', mobile: '01711111112' }); assert.equal((await people()).filter(x => x.data.mobile === '01711111112').length, 2);
});

test('a member of the list who registers takes part from then on, and what the committee wrote stays', async () => {
  const { code } = await v.call('regForm', id), had = await v.call('savePerson', id, null, { data: { name: 'Old Member', mobile: '01722222222', member_id: '55', persons: '1', paid: '100', takesPart: 'no' } });
  const r = await send(code, { name: 'old member', mobile: '01722222222', member_id: '66', persons: '2' }); assert.equal(r.status, 303);
  const all = (await people()).filter(x => x.data.mobile === '01722222222'); assert.equal(all.length, 1); assert.equal(all[0].id, had.id); assert.deepEqual([all[0].data.takesPart, all[0].data.persons, all[0].data.member_id, all[0].data.paid, all[0].data.name], ['yes', '2', '55', '100', 'Old Member']);
  // Only a number that is known, with another name, does not touch the person who has it.
  await send(code, { name: 'Somebody Else', mobile: '01722222222', persons: '9' }); assert.equal((await people()).find(x => x.id === had.id).data.persons, '2');
});

test('what is not right is asked again, and nothing gets through that should not', async () => {
  const { code } = await v.call('regForm', id), n = (await people()).length;
  const bad = await send(code, { name: 'Kept "Text" <i>', mobile: '12' }), html = await bad.text(); assert.equal(bad.status, 400); assert.match(html, /Please check the mobile number/); assert.match(html, /value="Kept &quot;Text&quot; &lt;i&gt;"/);
  assert.equal((await send(code, { name: '', mobile: '01733333333' })).status, 400); assert.equal((await send(code, { name: 'Far Away', mobile: '01733333333' }, site.visitor(), { headers: { origin: 'https://evil.example' } })).status, 403);
  const robot = await send(code, { name: 'Robot One', mobile: '01733333333', website: 'http://spam.example' }); assert.equal(robot.status, 303, 'a program is told that all went well'); assert.equal((await send(code, { name: 'Long', mobile: '01733333333', shirt: 'x'.repeat(60_000) })).status, 413);
  assert.equal((await people()).length, n);
  await send(code, { name: 'Line\u202e\nBreak', mobile: '01733333334', persons: '900', shirt: 'y'.repeat(500) }); const p = (await people()).find(x => x.data.mobile === '01733333334'); assert.deepEqual([p.data.name, p.data.persons, p.data.shirt.length], ['Line Break', '20', 120]);
  assert.equal((await site.visitor().fetch(`/r/${code}`, { method: 'PUT' })).status, 405);
});

test('too many from one place have to wait, others do not', async () => {
  const { code } = await v.call('regForm', id), one = site.visitor(), got = [];
  for (let i = 0; i < 24; i++) got.push((await send(code, { name: 'Same Visitor', mobile: '01744444444' }, one)).status);
  assert.equal(got[0], 303); assert.equal(got.at(-1), 429); assert.equal((await send(code, { name: 'Same Visitor', mobile: '01744444444' })).status, 303);
});

test('nobody registers after the event, and a removed event takes its form along', async () => {
  const { code } = await v.call('regForm', id), n = (await people()).length;
  await v.call('saveEvent', id, { date: '2020-02-06' }); await send(code, { name: 'Too Late', mobile: '01755555555' }); assert.equal((await people()).length, n); assert.match(await (await site.visitor().fetch(`/r/${code}?l=en`)).text(), /Registration has ended/); await v.call('saveEvent', id, { date: '2099-02-06' });
  await v.call('removeEvent', id); assert.equal((await site.visitor().fetch(`/r/${code}`)).status, 404); await v.call('removeEvent', id, true); assert.equal((await site.visitor().fetch(`/r/${code}`)).status, 200);
});
