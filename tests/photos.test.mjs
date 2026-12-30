// Whose photo is it? The names of the files decide, as in a folder that a club keeps beside its Excel list.
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';
import { root } from '../scripts/tools.mjs';

const home = mkdtempSync(join(tmpdir(), 'eventmanager-test-'));
let matchPhotos;
before(async () => { const outfile = join(home, 'photos.mjs'); await build({ entryPoints: [join(root, 'src/excel/photos.ts')], tsconfig: join(root, 'tsconfig.json'), bundle: true, format: 'esm', outfile, logLevel: 'error' }); ({ matchPhotos } = await import(pathToFileURL(outfile).href)); });
after(() => rmSync(home, { recursive: true, force: true }));

const people = [
  { id: 'a', sl: 1, data: { member_id: '26800001', name: 'Test Person One', mobile: '01700000001' } }, { id: 'b', sl: 2, data: { member_id: 'ARRP-0012', name: 'Test Person Two', mobile: '01700000002' } },
  { id: 'c', sl: 3, data: { member_id: '26800003', name: 'Nusrat Example', name_bn: 'নুসরাত উদাহরণ' } }, { id: 'd', sl: 4, data: { member_id: '26800009', name: 'Same Number A' } }, { id: 'e', sl: 5, data: { member_id: '26800009', name: 'Same Number B' } },
];
const who = (...names) => { const { hits, rest } = matchPhotos(names.map(name => ({ name })), people); return [Object.fromEntries(hits.map(h => [h.file.name, h.person.id])), rest.map(f => f.name)]; };

test('a photo finds its person by ID, mobile number, name or SL', () => {
  for (const [name, id] of [['26800001.jpg', 'a'], ['26800001.JPEG', 'a'], ['26800001 (1).jpg', 'a'], ['26800001 - Copy.png', 'a'], ['২৬৮০০০০১.jpg', 'a'], ['26800001_Test.jpg', 'a'], ['arrp 0012.png', 'b'], ['ARRP-0012.jpg', 'b'], ['8801700000002.jpg', 'b'], ['IMG_2041 - Nusrat Example.jpg', 'c'], ['নুসরাত উদাহরণ.jpg', 'c'], ['SL 3.jpg', 'c'], ['03.jpg', 'c']]) assert.deepEqual(who(name), [{ [name]: id }, []], name);
});
test('a photo of somebody unknown, or of two people with one ID, is left for a person to decide', () => {
  for (const name of ['26899999.jpg', '26800009.jpg', 'IMG_20270108_101500.jpg', 'group.jpg']) assert.deepEqual(who(name), [{}, [name]], name);
});
test('everybody gets one photo, and the file named exactly like the ID wins', () => {
  assert.deepEqual(who('26800001 (1).jpg', 'Test Person One.jpg', '26800001.jpg'), [{ '26800001.jpg': 'a' }, ['26800001 (1).jpg', 'Test Person One.jpg']]);
});
