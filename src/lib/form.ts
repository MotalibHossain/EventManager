import type { Bi, Lang } from '@/cards/types';
import { CORE_FIELDS } from './defaults';
import { bi } from './text';
import type { Field, FormDesign, FormItem, FormKind } from './types';

// The registration form as the committee designs it. The app (RegWindow.tsx) and the Worker (server/forms.ts) share these rules.

/** Details that every list knows have a box of their own kind; only a box that the committee added has one of these. */
export const KINDS: FormKind[] = ['text', 'long', 'number', 'date', 'choice', 'many', 'tick', 'note'];
export const hasOptions = (k: FormKind) => k === 'choice' || k === 'many';
export const isCore = (key: string) => CORE_FIELDS.includes(key);
/** Without them nobody can be put into the list, so they are always asked for. */
export const ALWAYS = ['name', 'mobile'];
/** Colours that white letters can be read on. Empty = the colour of the website. */
export const COLOURS = ['', '#0f766e', '#166534', '#7c2d12', '#9f1239', '#6b21a8', '#3730a3', '#334155'];
/** Never boxes: what somebody has paid is for the committee to say, and the rest are marks of the program. */
const TAKEN = new Set(['paid', 'pass', 'sl', 'takesPart', 'viaForm', 'website', 'constructor', 'prototype']);
export const MOST_ITEMS = 40, MOST_OPTIONS = 40;

export const item = (key: string, more: Partial<FormItem> = {}): FormItem => ({ key, kind: 'text', label: bi(), hint: bi(), must: ALWAYS.includes(key), options: [], ...more });
/** Auto-generate a unique field key based on timestamp + random suffix. */
export const autoKey = () => `f${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
export const emptyDesign = (items: FormItem[] = [item('name'), item('mobile')]): FormDesign => ({ title: bi(), intro: bi(), button: bi(), thanks: bi(), after: bi(), color: '', items, until: '', most: 0, again: true, pay: true, check: false });
/** A form from before it could be designed: name, mobile and the ticked details. */
export const fromAsk = (ask: string[], fields: Field[]) => emptyDesign([item('name'), item('mobile'), ...fields.filter(f => ask.includes(f.key) && !ALWAYS.includes(f.key) && !TAKEN.has(f.key)).map(f => item(f.key))]);

export const columnsOf = (d: Pick<FormDesign, 'columns'>) => d.columns || 2;
/** How many columns a box takes. Without a choice of the committee, boxes that need room take the whole row. */
export const spanOf = (x: Pick<FormItem, 'kind' | 'cols'> & { options: unknown[] }, columns: number) => (x.kind === 'note' ? columns : Math.min(columns, x.cols || (['long', 'many', 'tick'].includes(x.kind) || (x.kind === 'choice' && x.options.length > 0 && x.options.length < 4) ? columns : 1)));

const line = (v: unknown, most: number) => (typeof v === 'string' ? v.replace(/[\u0000-\u0009\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, '').slice(0, most) : '');
const both = (v: unknown, most: number): Bi => { const x = (v ?? {}) as Partial<Bi>; return bi(line(x.en, most), line(x.bn, most)); };
/** Only what a form may hold, whatever was sent. */
export function cleanDesign(raw: unknown): FormDesign {
  const d = (raw && typeof raw === 'object' ? raw : {}) as Partial<FormDesign>, seen = new Set<string>(), items: FormItem[] = [];
  for (const x of Array.isArray(d.items) ? d.items : []) {
    if (!x || typeof x.key !== 'string' || !/^[a-z0-9][\w-]{0,79}$/i.test(x.key) || TAKEN.has(x.key) || seen.has(x.key) || items.length >= MOST_ITEMS) continue;
    seen.add(x.key);
    const kind = !isCore(x.key) && KINDS.includes(x.kind) ? x.kind : 'text';
    const cols = Number.isInteger(x.cols) && x.cols! >= 1 && x.cols! <= 4 ? x.cols : undefined;
    items.push({ key: x.key, kind, label: both(x.label, 200), hint: both(x.hint, 600), must: ALWAYS.includes(x.key) || (x.must === true && kind !== 'note'), options: hasOptions(kind) && Array.isArray(x.options) ? x.options.slice(0, MOST_OPTIONS).map(o => both(o, 80)).filter(o => o.en.trim() || o.bn.trim()) : [], ...(cols ? { cols } : {}) });
  }
  items.unshift(...ALWAYS.filter(k => !seen.has(k)).map(k => item(k)));
  const most = Math.floor(Number(d.most)), columns = Number.isInteger(d.columns) && d.columns! >= 1 && d.columns! <= 4 ? d.columns : undefined;
  return {
    title: both(d.title, 160), intro: both(d.intro, 1500), button: both(d.button, 60), thanks: both(d.thanks, 200), after: both(d.after, 1500), items,
    color: COLOURS.includes(d.color ?? '') ? (d.color ?? '') : '', until: typeof d.until === 'string' && /^\d{4}-\d\d-\d\d$/.test(d.until) ? d.until : '', most: most > 0 ? Math.min(most, 5000) : 0,
    again: d.again !== false, pay: d.pay !== false, check: d.check === true, ...(columns ? { columns } : {}),
  };
}
/** What an option is called in the list of people, whichever language the form was read in. */
export const optionValue = (o: Bi) => (o.en || o.bn).trim();
export const optionText = (o: Bi, lang: Lang) => (o[lang] || o.en || o.bn).trim();
