import { BANGLA, toLatinDigits } from '@/lib/text';
import type { PersonData } from '@/lib/types';

// Whose photo is this? The name of the file decides. Nothing is opened or saved here.

type Someone = { id: string; sl?: number; data: PersonData };

/** Folders also hold lists and hidden files of the computer; only pictures count. */
export const isPicture = (f: File) => !f.name.startsWith('.') && (/^image\//.test(f.type) || /\.(jpe?g|jfif|png|webp|bmp)$/i.test(f.name));

const squeeze = (s: string) => s.normalize('NFC').toLowerCase().replace(/\b(md|mst|mrs?|dr|engr)\b\.?|মোঃ|মো:|মোছাঃ/g, '').replace(/[^a-z\u0980-\u09ff]/g, '');
/** An ID without its dashes and spaces, so "ARRP-0012" and "arrp 0012" are the same. */
const plainId = (s: string) => toLatinDigits(s).toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu, '');
/** "26800123 (1).jpg" and "26800123 - Copy.jpg" are copies that a computer has made. */
const stem = (file: string) => file.normalize('NFC').replace(/\.\w+$/, '').replace(/(\s*\(\d+\)|\s*-\s*copy)+$/i, '').trim();

/**
 * Finds the person for the name of a file: an ID, a mobile number, a name, or "SL 12".
 * Google Forms adds the sender's name at the end ("IMG_2041 - Nusrat Jahan.jpg"), so that part is tried too.
 * When two people have the same ID, number or name, nobody is chosen: a person has to decide that.
 */
export function ownerFinder<P extends Someone>(people: P[]): (file: string) => P | null {
  const ids = new Map<string, P | null>(), mobiles = new Map<string, P | null>(), names = new Map<string, P | null>(), sls = new Map<number, P | null>();
  const put = <K,>(m: Map<K, P | null>, k: K, p: P) => m.set(k, m.has(k) && m.get(k) !== p ? null : p);
  for (const p of people) {
    const d = p.data, id = plainId(d.member_id ?? ''), mobile = (d.mobile ?? '').replace(/\D/g, '');
    if (id) put(ids, id, p);
    if (mobile.length >= 10) put(mobiles, mobile.slice(-10), p);
    for (const n of [d.name, d.name_bn]) if (n && squeeze(n)) put(names, squeeze(n), p);
    if (p.sl) put(sls, p.sl, p);
  }
  return file => {
    const base = toLatinDigits(stem(file)), whole = plainId(base);
    if (ids.has(whole)) return ids.get(whole)!;
    for (const n of base.match(/\d+/g) ?? []) {
      if (ids.has(n)) return ids.get(n)!;
      if (n.length >= 10 && mobiles.has(n.slice(-10))) return mobiles.get(n.slice(-10))!;
    }
    for (const part of [base, base.split(' - ').at(-1)!, base.replace(/^[\d_.\s-]+/, '')]) {
      const s = squeeze(part), hit = s.length >= (BANGLA.test(s) ? 3 : 5) && names.get(s);
      if (hit) return hit;
    }
    const sl = base.match(/^(?:sl\W*)?0*(\d{1,3})(?:\D|$)/i)?.[1];
    return (sl && sls.get(+sl)) || null;
  };
}

/** Gives each person one photo. A file named exactly like the ID goes first; a second photo of somebody is left over. */
export function matchPhotos<P extends Someone, F extends { name: string }>(files: F[], people: P[]) {
  const find = ownerFinder(people), hits: { person: P; file: F }[] = [], rest: F[] = [], used = new Set<string>();
  const found = files.map(file => { const person = find(file.name); return { file, person, exact: Boolean(person?.data.member_id) && plainId(file.name.replace(/\.\w+$/, '')) === plainId(person!.data.member_id) }; });
  for (const { file, person } of [...found.filter(x => x.exact), ...found.filter(x => !x.exact)]) {
    if (person && !used.has(person.id)) { used.add(person.id); hits.push({ person, file }); } else rest.push(file);
  }
  return { hits, rest };
}
