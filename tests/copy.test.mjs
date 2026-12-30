// The file of "npm run backup" has to go back into Cloudflare's database, also with photos and long Bangla texts.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { prints, save } from '../scripts/copy.mjs';
import { root } from '../scripts/tools.mjs';

test('a backup goes back into the database of Cloudflare, letter for letter', () => {
  const home = mkdtempSync(join(tmpdir(), 'eventmanager-test-')), file = join(home, 'copy.sql'), db = new DatabaseSync(':memory:'), t = '2027-01-08T10:00:00.000Z';
  try {
    for (const f of readdirSync(join(root, 'migrations')).sort()) db.exec(readFileSync(join(root, 'migrations', f), 'utf8'));
    const photo = Buffer.alloc(900_000, 'photo').toString('base64'), words = JSON.stringify({ name: { en: "Rover's camp; 'one'", bn: 'বার্ষিক পুনর্মিলনী 🎉 ' .repeat(4000) }, page: { on: true, code: 'abcdefghij' } }) + '\r\n-- not a remark\n\\n';
    db.prepare('insert into spaces (id, name, settings, used, created_at) values (?, ?, ?, ?, ?)').run('s1', "Men's club", '{}', photo.length, t);
    db.prepare('insert into users (id, space_id, name, email, password, role, created_at) values (?, ?, ?, ?, ?, ?, ?)').run('u1', 's1', 'রহমান', 'a@example.com', '1.a.b.1', 'owner', t);
    db.prepare('insert into designs (space_id, id, data, position, updated_at) values (?, ?, ?, ?, ?)').run('s1', 'd1', words, 3, t);
    db.prepare('insert into files (space_id, id, mime, width, height, size, thumb, created_at, data) values (?, ?, ?, ?, ?, ?, ?, ?, ?)').run('s1', 'f1', 'image/jpeg', 840, 1050, 900_000, photo.slice(0, 9000), t, photo);
    db.prepare('insert into files (space_id, id, mime, width, height, size, thumb, created_at, data) values (?, ?, ?, ?, ?, ?, ?, ?, ?)').run('s1', "f'2", 'image/png', 1, 1, 1, null, t, 'AA==');
    save(db, file, ['test']);
    assert.ok(Math.max(...readFileSync(file, 'utf8').split(';\n').map(l => Buffer.byteLength(l))) < 100_000, 'no line is too long for Cloudflare');
    // The second time there is something to replace already.
    for (const round of [1, 2]) {
      const r = spawnSync(process.execPath, [join(root, 'node_modules/wrangler/bin/wrangler.js'), 'd1', 'execute', 'DB', '--local', '--persist-to', home, '--file', file], { cwd: root, encoding: 'utf8', env: { ...process.env, CI: '1', WRANGLER_SEND_METRICS: 'false' } });
      assert.equal(r.status, 0, r.stdout + r.stderr);
      const folder = join(home, 'v3/d1/miniflare-D1DatabaseObject'), back = new DatabaseSync(join(folder, readdirSync(folder).find(f => /^[0-9a-f]{20,}\.sqlite$/.test(f))));
      try { assert.deepEqual(prints(back), prints(db), `round ${round}`); } finally { back.close(); }
    }
  } finally { rmSync(home, { recursive: true, force: true, maxRetries: 5 }); }
});
