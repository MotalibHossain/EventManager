import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { bi, event, png, website } from './helper.mjs';

// Paying by hand with the registration form: what is asked, what is refused, who sees it, and what stays when the form goes.

const FIELDS = [['name', 'Name'], ['mobile', 'Mobile'], ['persons', 'Persons'], ['email', 'Email']].map(([key, en]) => ({ key, label: bi(en), list: true }));
const WAYS = [{ id: 'w1', name: bi('bKash', 'বিকাশ'), details: bi('01800000000'), instructions: bi('Use Send Money') }, { id: 'w2', name: bi('Cash', 'নগদ'), details: bi(), instructions: bi(), cash: true }, { id: 'w3', name: bi(), details: bi('Nameless'), instructions: bi() }];
const box = (key, more = {}) => ({ key, kind: 'text', label: bi(), hint: bi(), must: false, options: [], ...more });
const DESIGN = { title: bi(), intro: bi(), button: bi(), thanks: bi(), after: bi(), color: '', until: '', most: 0, again: true, pay: true, check: false, items: [box('name'), box('mobile'), box('persons')] };
const pdf = (n = 0) => Buffer.from(`%PDF-1.4\nreceipt ${n}\n%%EOF`);
let site, v, id, code;
const make = async (more = {}, design = {}) => { const e = await v.call('createEvent', event({ date: '2099-02-06', fields: FIELDS, paymentMethods: WAYS, ...more })); return [e, (await v.call('setRegForm', e, { on: true, design: { ...DESIGN, ...design } })).code]; };
before(async () => { site = await website(); v = await site.visitor().join('pay@example.com', 'Pay Club'); [id, code] = await make(); });
after(() => site.stop());
const send = (data, file, { to = `/r/${code}?l=en`, who = site.visitor(), ...more } = {}) => { const f = new FormData(); for (const [k, x] of Object.entries(data)) f.set(k, x); if (file) f.set('pay-proof', new Blob([file]), 'x'); return who.fetch(to, { method: 'POST', body: f, ...more }); };
const good = (n, more = {}) => ({ name: `Payer Number${n}`, mobile: `0181111${String(n).padStart(4, '0')}`, persons: '2', 'pay-method': 'w1', 'pay-ref': `TX${n}`, 'pay-amount': '1000', 'pay-date': '2026-01-05', ...more });
const bundle = (e = id) => v.call('bundle', e), text = async r => (await r).text();

test('the form shows the fee, the methods and the boxes of the payment, only when there is something to pay', async () => {
  const html = await text(site.visitor().fetch(`/r/${code}?l=en`));
  for (const x of [/multipart\/form-data/, /name="pay-method"/, /name="pay-ref"/, /name="pay-amount"/, /name="pay-date"/, /name="pay-proof"/, />bKash</, /01800000000/, /Use Send Money/, /৳500/, /src="\/register\.js"/]) assert.match(html, x);
  assert.doesNotMatch(html, /Nameless/); assert.equal((await site.visitor().fetch('/register.js')).status, 200); assert.match(await text(site.visitor().fetch(`/r/${code}?l=bn`)), /বিকাশ/);
  for (const [more, design] of [[{ fee: 0 }, {}], [{ paymentMethods: [] }, {}], [{}, { pay: false }]]) {
    const [e, c] = await make(more, design); assert.doesNotMatch(await text(site.visitor().fetch(`/r/${c}?l=en`)), /name="pay-/);
    if (more.paymentMethods) assert.match(await text(site.visitor().fetch(`/r/${c}?l=en`)), /Total to pay[\s\S]*data-sum="total">৳500/, 'the total shows also without methods');
    const r = await site.visitor().fetch(`/r/${c}?l=en`, { method: 'POST', body: new URLSearchParams({ name: 'Without Payment', mobile: '01811110099' }) }); assert.equal(r.status, 303); assert.doesNotMatch(r.headers.get('location'), /p=/); assert.equal((await bundle(e)).paymentSubmissions.length, 0);
  }
  assert.match(await v.call('previewForm', id, DESIGN, 'en', 'open'), /name="pay-method"/);
});

test('a payment with its proof reaches the committee, and nobody else', async () => {
  const r = await send(good(1, { 'pay-amount': '১,২৫০' }), png(1)); assert.equal(r.status, 303);
  const b = await bundle(), p = b.people.find(x => x.data.mobile === '01811110001'), [s] = b.paymentSubmissions;
  assert.deepEqual([s.personId, s.method, s.transactionId, s.amount, s.date, s.persons, s.fee, s.status, s.pdf], [p.id, 'bKash', 'TX1', 1250, '2026-01-05', 2, 500, 'pending', false]); assert.ok(!Object.keys(p.data).some(k => k.startsWith('pay')));
  assert.match((await v.fetch(`/files/${s.proofFile}`)).headers.get('content-type'), /image\/png/); assert.equal((await site.visitor().fetch(`/files/${s.proofFile}`)).status, 401);
  const other = await site.visitor().join('other@example.com', 'Other Club'); assert.equal((await other.fetch(`/files/${s.proofFile}`)).status, 404);
  const page = await text(site.visitor().fetch(r.headers.get('location'))); assert.match(page, /Your registration has been received/); assert.match(page, /waiting to be checked/); assert.match(page, /৳1,250/); assert.doesNotMatch(page, /Payer|01811110001/);
  await send(good(2), pdf()); const q = (await bundle()).paymentSubmissions.find(x => x.transactionId === 'TX2'), file = await v.fetch(`/files/${q.proofFile}`); assert.equal(q.pdf, true); assert.match(file.headers.get('content-type'), /pdf/); assert.match(file.headers.get('content-disposition'), /attachment/);
  // Cash needs no transaction ID, and no proof is needed.
  assert.equal((await send(good(3, { 'pay-method': 'w2', 'pay-ref': '' }))).status, 303);
});

test('too little, changed or wrong is refused, and nobody is put into the list', async () => {
  const before_ = await bundle();
  for (const [more, file, words] of [
    [{ 'pay-amount': '999' }, null, /at least ৳1,000/], [{ 'pay-amount': '0' }], [{ 'pay-amount': '-5000' }], [{ 'pay-amount': '' }], [{ 'pay-amount': '1e9' }], [{ 'pay-amount': '99999999' }], [{ 'pay-amount': 'NaN' }],
    [{ persons: '3' }, null, /at least ৳1,500/], [{ persons: '1', 'pay-amount': '499.99', fee: '1' }], [{ 'pay-method': '' }], [{ 'pay-method': 'w3' }], [{ 'pay-method': 'PayPal' }], [{ 'pay-ref': '  ' }], [{ 'pay-date': '2999-01-01' }], [{ 'pay-date': 'soon' }],
    [{}, Buffer.from('<script>alert(1)</script>'), /JPG, PNG or PDF/], [{}, Buffer.concat([png(2), Buffer.alloc(1_400_000)]), /JPG, PNG or PDF/],
  ]) { const r = await send(good(50, more), file ?? undefined), html = await r.text(); assert.equal(r.status, 400, JSON.stringify(more)); assert.match(html, /value="Payer Number50"/); if (words) assert.match(html, words); }
  assert.equal((await send(good(50), null, { headers: { origin: 'https://evil.example' } })).status, 403); assert.equal((await send(good(50), Buffer.alloc(12_500_000))).status, 413); assert.equal((await send(good(50, { note: 'x'.repeat(60_000) }))).status, 413);
  const now = await bundle(); assert.equal(now.people.length, before_.people.length); assert.equal(now.paymentSubmissions.length, before_.paymentSubmissions.length);
  // A form without the question about persons is for one person, whatever is sent.
  const [e, c] = await make({}, { items: [box('name'), box('mobile')] }); assert.equal((await send(good(51, { 'pay-amount': '500', persons: '9' }), null, { to: `/r/${c}?l=en` })).status, 303); assert.equal((await bundle(e)).paymentSubmissions[0].persons, 1);
});

test('pressing the button twice pays once', async () => {
  const all = await Promise.all([1, 2, 3].map(() => send(good(60), png(60)))), to = new Set(all.map(r => r.headers.get('location'))); assert.equal(to.size, 1); assert.ok(all.every(r => r.status === 303));
  const b = await bundle(); assert.equal(b.people.filter(p => p.data.mobile === '01811110060').length, 1); assert.equal(b.paymentSubmissions.filter(s => s.transactionId === 'TX60').length, 1);
});

test('rejected with a reason, corrected by the member, then verified', async () => {
  const link = (await send(good(70), png(70))).headers.get('location').replace('&ok=1', ''), find = async () => (await bundle()).paymentSubmissions.find(s => s.id === one.id); const one = (await bundle()).paymentSubmissions.find(s => s.transactionId === 'TX70');
  const fix = (more = {}, file) => send({ 'pay-method': 'w1', 'pay-ref': 'TX70-new', 'pay-amount': '1100', 'pay-date': '', ...more }, file, { to: link });
  assert.equal((await fix()).status, 303); assert.equal((await find()).transactionId, 'TX70', 'what waits cannot be changed');
  await v.call('savePaymentSubmission', id, one.id, { status: 'rejected', rejectReason: 'Wrong <number>' });
  // Also after the form was closed.
  await v.call('setRegForm', id, { on: false }); const page = await text(site.visitor().fetch(link)); assert.match(page, /Wrong &lt;number&gt;/); assert.match(page, /name="pay-ref"/);
  assert.equal((await fix({ 'pay-amount': '900' })).status, 400); assert.equal((await find()).status, 'rejected');
  assert.equal((await fix({}, pdf(70))).status, 303); const s = await find(); assert.deepEqual([s.status, s.transactionId, s.amount, s.rejectReason, s.pdf, s.personId], ['pending', 'TX70-new', 1100, '', true, one.personId]);
  await v.call('savePaymentSubmission', id, one.id, { status: 'verified' }); assert.match(await text(site.visitor().fetch(link)), /Payment verified/); await fix({ 'pay-ref': 'again' }); assert.equal((await find()).transactionId, 'TX70-new');
  assert.equal((await site.visitor().fetch(link.replace(/p=.*/, 'p=wrongwrong12'))).status, 404); await v.call('setRegForm', id, { on: true });
  await v.refused('savePaymentSubmission', /amount/, id, one.id, { amount: -5 }); await v.refused('savePaymentSubmission', /status/, id, one.id, { status: 'paid' }); await v.refused('savePaymentSubmission', /amount/, id, null, { personId: one.personId, amount: 0 }); await v.refused('savePaymentSubmission', /removed/, id, null, { personId: 'nobody', amount: 5 });
});

test('a proof survives the night, and goes when its payment is removed', async () => {
  const s = (await bundle()).paymentSubmissions.find(x => x.transactionId === 'TX1'), look = async () => (await v.fetch(`/files/${s.proofFile}`)).status;
  site.sql(`update files set created_at = '2020-01-01T00:00:00.000Z'`); site.sql('update spaces set tidy = 1'); await site.night(); assert.equal(await look(), 200);
  await v.call('removePaymentSubmission', id, s.id); await site.night(); assert.equal(await look(), 404);
});

test('strangers cannot fill all the room for pictures', async () => {
  const w = await site.visitor().join('full@example.com', 'Full Club'), e = await w.call('createEvent', event({ date: '2099-02-06', fields: FIELDS, paymentMethods: WAYS })), f = await w.call('setRegForm', e, { on: true, design: DESIGN });
  site.sql(`update spaces set used = 50000000, mb = 60 where name = 'Full Club'`); const r = await send(good(80), png(80), { to: `/r/${f.code}?l=en` }); assert.equal(r.status, 400); assert.match(await r.text(), /no room/); assert.equal((await w.call('bundle', e)).people.length, 0);
  assert.equal((await send(good(80), null, { to: `/r/${f.code}?l=en` })).status, 303); assert.equal((await w.upload(png(81))).status, 200);
});

test('columns: what was chosen is saved, and every class of the page stands in its style sheet', async () => {
  const css = await text(site.visitor().fetch('/guest.css'));
  for (const n of [1, 2, 3, 4]) {
    const [e, c] = await make({}, { columns: n, items: [box('name', { cols: 1 }), box('mobile', { cols: n }), box('persons')] }), { design } = await v.call('regForm', e); assert.equal(design.columns, n); assert.deepEqual(design.items.map(x => x.cols), [1, n, undefined]);
    const html = await text(site.visitor().fetch(`/r/${c}?l=en`)); if (n > 1) assert.match(html, new RegExp(n === 2 ? 'sm:grid-cols-2' : `lg:grid-cols-${n}`));
    for (const x of new Set(html.match(/(?:sm|lg):(?:grid-cols|col-span)-\d/g))) assert.ok(css.includes(x.replace(':', '\\:')), `${x} is not in guest.css`);
  }
  const [e] = await make({}, { columns: 9, items: [box('name', { cols: 7 })] }), { design } = await v.call('regForm', e); assert.ok(!design.columns && !design.items[0].cols);
});

test('a deleted form takes its link along; people and payments stay', async () => {
  const b = await bundle(); assert.ok(b.people.length && b.paymentSubmissions.length); await v.call('removeRegForm', id, code);
  assert.deepEqual(await v.call('regForm', id).then(f => [f.code, f.on, f.design]), ['', false, null]); assert.equal((await site.visitor().fetch(`/r/${code}`)).status, 404); assert.equal((await send(good(90))).status, 404);
  const now = await bundle(); assert.deepEqual([now.people, now.paymentSubmissions], [b.people, b.paymentSubmissions]);
  const next = await v.call('setRegForm', id, { on: true, design: DESIGN }); assert.notEqual(next.code, code); assert.equal((await site.visitor().fetch(`/r/${next.code}`)).status, 200);
});

test('an event has several forms, each with its own link, settings and places', async () => {
  const [e, one] = await make({ fee: 0 }, { title: bi('For members'), most: 1 }), two = await v.call('setRegForm', e, { on: true, design: { ...DESIGN, title: bi('For guests'), most: 1 } }, null); assert.notEqual(two.code, one);
  const reg = (c, n) => site.visitor().fetch(`/r/${c}?l=en`, { method: 'POST', body: new URLSearchParams({ name: `Guest Number${n}`, mobile: `0191111${1000 + n}` }) }), list = () => v.call('regForms', e), look = async c => text(site.visitor().fetch(`/r/${c}?l=en`));
  assert.match(await look(one), /For members/); assert.match(await look(two.code), /For guests/);
  // One full form does not close the other.
  assert.equal((await reg(one, 1)).status, 303); assert.match(await look(one), /The list is full/); assert.doesNotMatch(await look(two.code), /The list is full/); assert.equal((await reg(one, 2)).status, 200); assert.equal((await reg(two.code, 2)).status, 303);
  assert.deepEqual((await list()).map(f => [f.code, f.design.title.en, f.on, f.count]), [[one, 'For members', true, 1], [two.code, 'For guests', true, 1]]); assert.equal((await bundle(e)).people.length, 2);
  // A change or a removal touches only the form it is meant for.
  await v.call('setRegForm', e, { on: false }, two.code); assert.deepEqual((await list()).map(f => f.on), [true, false]);
  await v.call('removeRegForm', e, one); assert.deepEqual((await list()).map(f => f.code), [two.code]); assert.equal((await site.visitor().fetch(`/r/${one}`)).status, 404); assert.equal((await bundle(e)).people.length, 2);
  await v.refused('setRegForm', /removed/, e, { on: true }, one); assert.equal((await list()).length, 1);
});

test('every form of an event with a fee collects the payment by itself, until that is turned off for the form', async () => {
  const [e, c] = await make({ paymentMethods: undefined, payment: bi('Send to 01900000000') }), html = await text(site.visitor().fetch(`/r/${c}?l=en`)); assert.equal('paymentMethods' in (await bundle(e)).event.data, false);
  for (const x of [/>Cash</, />bKash</, />Rocket</, />Bank Transfer</, /name="pay-ref"/, /name="pay-proof"/, /Send to 01900000000/]) assert.match(html, x);
  assert.equal((await send({ name: 'No Payment', mobile: '01811110200' }, null, { to: `/r/${c}?l=en` })).status, 400); assert.equal((await send(good(201, { 'pay-method': 'bkash' }), null, { to: `/r/${c}?l=en` })).status, 303); assert.equal((await bundle(e)).paymentSubmissions[0].method, 'bKash');
  const free = await v.call('setRegForm', e, { on: true, design: { ...DESIGN, pay: false } }, null), page = await text(site.visitor().fetch(`/r/${free.code}?l=en`)); assert.doesNotMatch(page, /name="pay-|৳500/);
  assert.equal((await site.visitor().fetch(`/r/${free.code}?l=en`, { method: 'POST', body: new URLSearchParams({ name: 'Free Guest', mobile: '01811110202' }) })).status, 303); assert.match(await text(site.visitor().fetch(`/r/${c}?l=en`)), /name="pay-ref"/, 'the other form still asks');
  const [, bare] = await make({ paymentMethods: undefined }); assert.match(await text(site.visitor().fetch(`/r/${bare}?l=en`)), /Ask the organisers where to send the money/);
});
