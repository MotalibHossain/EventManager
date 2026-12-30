import { strFromU8, unzipSync } from 'fflate';

export type Sheet = { name: string; rows: string[][] };

/** Read an Excel or CSV file in the browser. The file itself is never uploaded; only the checked list is saved. */
export async function readTable(file: File): Promise<Sheet[]> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (bytes[0] === 0x50 && bytes[1] === 0x4b) return readXlsx(bytes);
  if (bytes[0] === 0xd0 && bytes[1] === 0xcf) throw new Error('old');
  return [{ name: file.name.replace(/\.\w+$/, ''), rows: readCsv(new TextDecoder().decode(bytes)) }];
}

const xml = (s: string) => new DOMParser().parseFromString(s, 'application/xml');
const all = (n: Document | Element, tag: string) => [...n.getElementsByTagNameNS('*', tag)];

function readXlsx(bytes: Uint8Array): Sheet[] {
  const zip = unzipSync(bytes, { filter: f => /\.(xml|rels)$/.test(f.name) });
  const part = (name: string) => (zip[name] ? xml(strFromU8(zip[name])) : null);
  const book = part('xl/workbook.xml');
  if (!book) throw new Error('not a workbook');

  // Text of a cell may be split into styled runs; phonetic guides (rPh) are not part of it.
  const textOf = (n: Element) => all(n, 't').filter(t => t.parentElement?.localName !== 'rPh').map(t => t.textContent ?? '').join('');
  const strings = (s => (s ? all(s, 'si').map(textOf) : []))(part('xl/sharedStrings.xml'));

  // Dates are stored as day numbers. Only the cell's number format tells them apart from ordinary numbers.
  const styles = part('xl/styles.xml');
  const custom = new Map((styles ? all(styles, 'numFmt') : []).map(f => [f.getAttribute('numFmtId'), (f.getAttribute('formatCode') ?? '').replace(/"[^"]*"|\[[^\]]*\]|\\./g, '')]));
  const xfs = styles ? all(styles, 'cellXfs')[0] : undefined;
  const isDate = (xfs ? all(xfs, 'xf') : []).map(x => { const id = x.getAttribute('numFmtId') ?? '0', n = +id; return (n >= 14 && n <= 22) || (n >= 27 && n <= 36) || (n >= 45 && n <= 58) || /[ymdh]/i.test(custom.get(id) ?? ''); });
  const early = all(book, 'workbookPr')[0]?.getAttribute('date1904') === '1' ? 1462 : 0;
  const date = (n: number) => { const s = new Date(Math.round((n + early - 25569) * 86400) * 1000).toISOString(); return n % 1 ? s.slice(0, 16).replace('T', ' ') : s.slice(0, 10); };

  const rels = part('xl/_rels/workbook.xml.rels');
  const target = new Map((rels ? all(rels, 'Relationship') : []).map(r => [r.getAttribute('Id'), (r.getAttribute('Target') ?? '').replace(/^\/?(xl\/)?/, 'xl/')]));

  return all(book, 'sheet').filter(s => s.getAttribute('state') !== 'veryHidden').flatMap(s => {
    const id = s.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id') ?? s.getAttribute('r:id'), sheet = part(target.get(id) ?? '');
    if (!sheet) return [];
    const rows: string[][] = [];
    all(sheet, 'row').forEach((r, i) => {
      const row: string[] = [];
      all(r, 'c').forEach((c, j) => {
        const col = (c.getAttribute('r') ?? '').match(/^[A-Z]+/)?.[0], at = col ? [...col].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0) - 1 : j;
        const type = c.getAttribute('t'), raw = all(c, 'v')[0]?.textContent ?? '';
        let v = raw;
        if (type === 's') v = strings[+raw] ?? '';
        else if (type === 'inlineStr') v = textOf(c);
        else if (type === 'e') v = ''; // #N/A and friends mean "nothing here"
        else if (!type || type === 'n') { const n = Number(raw); if (raw && Number.isFinite(n)) v = isDate[+(c.getAttribute('s') ?? 0)] && n > 1 ? date(n) : String(n); }
        row[at] = v.replace(/\r\n?/g, '\n').trim();
      });
      rows[+(r.getAttribute('r') ?? i + 1) - 1] = Array.from(row, x => x ?? '');
    });
    return [{ name: s.getAttribute('name') ?? '', rows: Array.from(rows, r => r ?? []) }];
  });
}

export function readCsv(text: string) {
  const s = text.replace(/^\ufeff/, ''), first = s.slice(0, s.indexOf('\n') + 1 || undefined);
  const mark = [',', ';', '\t'].sort((a, b) => first.split(b).length - first.split(a).length)[0];
  const rows: string[][] = [];
  let row: string[] = [], cell = '', quoted = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (quoted) { if (c === '"') { if (s[i + 1] === '"') { cell += c; i++; } else quoted = false; } else cell += c; }
    else if (c === '"') quoted = true;
    else if (c === mark) { row.push(cell.trim()); cell = ''; }
    else if (c === '\n') { row.push(cell.trim()); rows.push(row); row = []; cell = ''; }
    else if (c !== '\r') cell += c;
  }
  if (cell || row.length) { row.push(cell.trim()); rows.push(row); }
  return rows;
}
