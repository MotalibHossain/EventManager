import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { bi, event, website } from './helper.mjs';

let site, v, id, p;
before(async () => {
  site = await website(); v = await site.visitor().join('club@example.com', 'Lake Club');
  id = await v.call('createEvent', event({ title: bi('Lake Day 2099', 'লেক দিবস ২০৯৯'), date: '2099-02-06', time: '10:00', venue: bi('Old Pier', 'পুরোনো ঘাট') }));
  p = await v.call('savePerson', id, null, { data: { name: 'Sample Rahman', name_bn: 'নমুনা রহমান', mobile: '01700000000', paid: '500', member_id: '77' } });
});
after(() => site.stop());
const mine = async () => (await v.call('bundle', id)).people.find(x => x.id === p.id);
const say = (who, answer, more = {}) => who.fetch(`/i/${p.code}`, { method: 'POST', body: new URLSearchParams({ answer }), ...more });

test('an invitation shows what it is about, in both languages, and nothing private', async () => {
  const guest = site.visitor(), en = await (await guest.fetch(`/i/${p.code}?l=en`)).text(), bn = await (await guest.fetch(`/i/${p.code}?l=bn`)).text();
  assert.match(en, /Dear Sample Rahman/); assert.match(en, /Lake Day 2099/); assert.match(en, /Friday\s6\sFebruary\s2099,\s10:00\sAM/); assert.match(en, /Old Pier/); assert.match(en, /Yes, I will attend/); assert.match(bn, /নমুনা রহমান/); assert.match(bn, /লেক দিবস ২০৯৯/);
  assert.doesNotMatch(en, /01700000000|500|>77</);
  assert.equal((await guest.fetch('/i/nothing123')).status, 404);
  const day = await guest.fetch(`/i/${p.code}/calendar?l=en`); assert.match(day.headers.get('content-type'), /calendar/); assert.match(await day.text(), /SUMMARY:Lake Day 2099/);
  assert.match((await guest.fetch(`/i/${p.code}/logo`)).headers.get('content-type'), /svg/);
});

test('sent, answered, changed: the club sees it, and a printed card stays printed', async () => {
  const guest = site.visitor(); assert.deepEqual([(await mine()).invitedAt, (await mine()).answer], [null, null]);
  await v.call('stampPeople', id, [p.id], 'invited'); const at = (await mine()).updatedAt; assert.ok((await mine()).invitedAt);
  const r = await say(guest, 'yes'); assert.equal(r.status, 303); assert.equal((await mine()).answer, 'yes'); assert.match(await (await guest.fetch(`/i/${p.code}?l=en`)).text(), /You have confirmed that you will attend/);
  await say(guest, 'no'); assert.equal((await mine()).answer, 'no'); await say(guest, 'perhaps'); assert.equal((await mine()).answer, 'no'); await say(guest, ''); assert.equal((await mine()).answer, null);
  assert.equal((await mine()).updatedAt, at, 'the details of the card did not change');
  await v.call('stampPeople', id, [p.id], 'invited', false); assert.equal((await mine()).invitedAt, null);
});

test('another website cannot answer for a guest, and nobody answers after the event', async () => {
  assert.equal((await say(site.visitor(), 'yes', { headers: { origin: 'https://evil.example' } })).status, 403); assert.equal((await mine()).answer, null);
  await v.call('saveEvent', id, { date: '2020-02-06' }); await say(site.visitor(), 'yes'); assert.equal((await mine()).answer, null); assert.match(await (await site.visitor().fetch(`/i/${p.code}?l=en`)).text(), /This event has taken place/);
  await v.call('saveEvent', id, { date: '2099-02-06' });
});

test('a removed person or event takes the invitation along', async () => {
  const open = async () => (await site.visitor().fetch(`/i/${p.code}`)).status;
  await v.call('removePeople', id, [p.id]); assert.equal(await open(), 404); await v.call('removePeople', id, [p.id], true); assert.equal(await open(), 200);
  await v.call('removeEvent', id); assert.equal(await open(), 404); await v.call('removeEvent', id, true); assert.equal(await open(), 200);
});

test('the answers are part of a backup', async () => {
  await say(site.visitor(), 'yes'); const { rows } = await v.call('backupRows', 'people', ''); assert.equal(rows[0].answer, 'yes'); assert.ok(rows[0].answered_at);
  await v.call('restoreRows', 'people', [{ ...rows[0], answer: 'drop table' }]); assert.equal((await mine()).answer, null); await v.call('restoreRows', 'people', rows); assert.equal((await mine()).answer, 'yes');
});
