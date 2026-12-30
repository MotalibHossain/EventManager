// Writes a database into a file that Cloudflare takes back. It reads no line longer than 100 KB, and a photo is longer than
// that, so a plain export could never be put back. Here long texts are cut into parts.
import { createHash } from 'node:crypto';
import { closeSync, openSync, writeSync } from 'node:fs';

const own = "name not like 'sqlite\\_%' escape '\\' and name not like '\\_cf\\_%' escape '\\'";
const tables = db => db.prepare(`select name, sql from sqlite_master where type = 'table' and ${own} order by rowid`).all();
const value = v => (v === null ? 'null' : typeof v === 'string' ? `'${v.replace(/'/g, "''")}'` : v instanceof Uint8Array ? `x'${Buffer.from(v).toString('hex')}'` : String(v));

/** Parts of a long text. A letter of Bangla takes three bytes, so only plain texts, such as photos, are cut into long parts. */
function parts(s) {
  const most = /^[\x20-\x26\x28-\x7e]*$/.test(s) ? 80_000 : 25_000, all = [];
  for (let i = 0; i < s.length;) { let end = Math.min(i + most, s.length); if (end < s.length && /[\ud800-\udbff]/.test(s[end - 1])) end--; all.push(s.slice(i, end)); i = end; }
  return all;
}

export function save(db, path, head) {
  const out = openSync(path, 'w', 0o600), write = s => writeSync(out, s + '\n'), all = tables(db);
  write(`${head.map(h => `-- ${h}`).join('\n')}\npragma defer_foreign_keys = true;`);
  for (const t of all.toReversed()) write(`drop table if exists "${t.name}";`);
  for (const t of all) {
    write(`${t.sql};`);
    const keys = db.prepare('select name from pragma_table_info(?) where pk > 0').all(t.name).map(k => k.name);
    for (const row of db.prepare(`select * from "${t.name}"`).iterate()) {
      const columns = Object.keys(row), long = columns.filter(c => typeof row[c] === 'string' && row[c].length > 4000);
      write(`insert into "${t.name}" (${columns.map(c => `"${c}"`).join(', ')}) values (${columns.map(c => (long.includes(c) ? "''" : value(row[c]))).join(', ')});`);
      for (const c of long) for (const part of parts(row[c])) write(`update "${t.name}" set "${c}" = "${c}" || ${value(part)} where ${keys.map(k => `"${k}" = ${value(row[k])}`).join(' and ')};`);
    }
  }
  for (const x of db.prepare(`select sql from sqlite_master where type <> 'table' and sql is not null and ${own} order by rowid`).all()) write(`${x.sql};`);
  closeSync(out);
}

/** For every table: how many rows it has, and a fingerprint of all that stands in them. */
export const prints = db => Object.fromEntries(tables(db).map(t => {
  const h = createHash('sha256'); let rows = 0;
  for (const row of db.prepare(`select * from "${t.name}"`).iterate()) { h.update(JSON.stringify(Object.values(row))); rows++; }
  return [t.name, { rows, print: h.digest('hex') }];
}));
