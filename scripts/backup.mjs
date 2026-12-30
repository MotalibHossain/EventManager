// "npm run backup": saves everything of all organisations into one file in the folder "backups", and checks the file.
// "npm run backup -- --local" does the same with the test website on this computer.
import { mkdirSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { prints, save } from './copy.mjs';
import { checkNode, root, stop, wrangler } from './tools.mjs';

checkNode();
process.removeAllListeners('warning'); // Node calls its own database "experimental"
const { DatabaseSync } = await import('node:sqlite');
const local = process.argv.includes('--local'), folder = mkdtempSync(join(tmpdir(), 'eventmanager-')), raw = join(folder, 'raw.sql');
process.on('exit', () => rmSync(folder, { recursive: true, force: true }));
const load = file => { const db = new DatabaseSync(':memory:'); db.exec(readFileSync(file, 'utf8')); return db; };

console.log(`Reading the database ${local ? 'on this computer' : 'at Cloudflare'} ...`);
const r = wrangler(['d1', 'export', 'DB', ...(local ? ['--local'] : ['--remote', '--skip-confirmation']), '--output', raw, '--config', 'wrangler.jsonc']);
if (!r.ok) stop(`${r.words}\n\nThe database could not be read. Is the website online already, and are you logged in ("npx wrangler login")?`);

const time = new Date().toLocaleString('sv').slice(0, 16).replace(' ', '-').replace(':', ''), name = `backups/eventmanager-${time}${local ? '-local' : ''}.sql`, back = `npx wrangler d1 execute DB --remote --file=${name}`;
mkdirSync(join(root, 'backups'), { recursive: true });
const db = load(raw);
save(db, join(root, name), ['EventManager: everything of all organisations. This file holds personal data, so keep it private.', `To put it back, which replaces what is there: ${back}`]);
const a = prints(db), b = prints(load(join(root, name)));
if (JSON.stringify(a) !== JSON.stringify(b)) { rmSync(join(root, name)); stop('The copy was not complete, so it was removed. Please try again.'); }
console.log(`
Saved and checked: ${name}, ${(statSync(join(root, name)).size / 1e6).toFixed(1)} MB
Organisations: ${a.spaces.rows}, events: ${a.events.rows}, people: ${a.people.rows}, pictures: ${a.files.rows}

The file holds personal data. Keep it in a private place, and not in Git.
To put it back, which replaces what is online then:
  ${back}
`);
