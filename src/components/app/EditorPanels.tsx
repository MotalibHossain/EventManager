import { useRef, useState } from 'react';
import { FONTS } from '@/cards/fonts';
import type { Bi, CardData, Design, El, FontId, Line, Paint, RowsEl, TextEl } from '@/cards/types';
import { uploadLogo } from '@/lib/photos';
import { bi } from '@/lib/text';
import type { Field } from '@/lib/types';
import { useApp } from './app';
import { Choice, Icon, Select, Tick } from './ui';

const TYPES: Record<El['type'], Bi> = { shape: bi('Shape', 'আকৃতি'), text: bi('Text', 'লেখা'), rows: bi('Details list', 'তথ্যের তালিকা'), photo: bi('Photo', 'ছবি'), image: bi('Picture', 'চিত্র'), qr: bi('QR code', 'কিউআর কোড'), barcode: bi('Barcode', 'বারকোড'), plan: bi('Programme', 'অনুষ্ঠানসূচি'), sign: bi('Signature', 'স্বাক্ষর') };
/** What a part is called: its own name, the detail it prints, or the first words written in it. */
const nameOf = (p: El, details: Map<string, Bi>): Bi => {
  if (p.name) return p.name;
  if (p.type === 'text') { const l = p.lines[0]?.text ?? bi(), k = l.en.match(/\{\{\s*(?:label\.)?([\w.]+)\s*\}\}/)?.[1]; return (k && details.get(k)) || bi(l.en || 'Text', l.bn || 'লেখা'); }
  if (p.type === 'rows' && p.fields.length === 1) return details.get(p.fields[0]) ?? TYPES.rows;
  if (p.type === 'image' && p.src === 'logo') return bi('Logo', 'লোগো');
  if (p.type === 'sign') return bi(`Signature ${p.index + 1}`, `স্বাক্ষর ${p.index + 1}`);
  return TYPES[p.type];
};

export function PartsList({ parts, fields, picked, onPick, onShow, changed }: { parts: El[]; fields: Field[]; picked: string | null; onPick: (id: string) => void; onShow: (id: string, on: boolean) => void; changed?: Set<string> }) {
  const { t, say } = useApp(), details = new Map(detailList(fields)), title = (p: El) => nameOf(p, details);
  return (
    <ul className="flex flex-col">
      {[...parts].reverse().map(p => (
        <li key={p.id} className={`flex items-center rounded-lg ${p.id === picked ? 'bg-blue-wash' : 'hover:bg-ground'}`}>
          <button className={`min-w-0 flex-1 truncate rounded-lg px-2.5 py-1.5 text-left first-letter:uppercase ${p.hidden ? 'text-soft line-through decoration-edge' : ''} ${p.id === picked ? 'font-semibold' : ''}`} onClick={() => onPick(p.id)}>
            {say(title(p))}{changed?.has(p.id) && <span className="ml-1.5 text-[0.88rem] text-blue">{t('changed', 'বদলানো')}</span>}
          </button>
          <button className="rounded-lg p-1.5 text-soft hover:text-ink" aria-pressed={!p.hidden} aria-label={p.hidden ? t(`Show ${title(p).en}`, `${say(title(p))} দেখান`) : t(`Hide ${title(p).en}`, `${say(title(p))} লুকান`)} onClick={() => onShow(p.id, !!p.hidden)}>
            <Icon size={18} d={p.hidden ? 'M3 3l14 14M8 5.3A8 8 0 0 1 10 5c4 0 7 5 7 5a13 13 0 0 1-2 2.5M5 7a13 13 0 0 0-2 3s3 5 7 5a7 7 0 0 0 2.500-.5' : 'M3 10s3-5 7-5 7 5 7 5-3 5-7 5-7-5-7-5zM10 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4z'} />
          </button>
        </li>
      ))}
    </ul>
  );
}

export function AddPart({ onAdd, w, h }: { onAdd: (el: Omit<El, 'id'>) => void; w: number; h: number }) {
  const { t, note } = useApp(), pick = useRef<HTMLInputElement>(null);
  const mid = (a: number, b: number) => ({ x: Math.round((w - a) / 2), y: Math.round((h - b) / 2), w: a, h: b });
  return (
    <div className="flex flex-wrap gap-1.5">
      <button className="btn btn-sm" onClick={() => onAdd({ type: 'text', ...mid(36, 6), align: 'center', valign: 'middle', lines: [{ text: bi('New text', 'নতুন লেখা'), size: 3.4, weight: 600, color: 'ink', max: 2 }] } as Omit<TextEl, 'id'>)}>{t('+ Text', '+ লেখা')}</button>
      <button className="btn btn-sm" onClick={() => onAdd({ type: 'shape', kind: 'rect', ...mid(24, 8), radius: 1, fill: 'ink', name: bi('Box', 'বাক্স') } as Omit<El, 'id'>)}>{t('+ Box', '+ বাক্স')}</button>
      <button className="btn btn-sm" onClick={() => onAdd({ type: 'shape', kind: 'ellipse', ...mid(12, 12), fill: 'ink', name: bi('Circle', 'বৃত্ত') } as Omit<El, 'id'>)}>{t('+ Circle', '+ বৃত্ত')}</button>
      <button className="btn btn-sm" onClick={() => pick.current!.click()}>{t('+ Picture', '+ চিত্র')}</button>
      <button className="btn btn-sm" onClick={() => onAdd({ type: 'barcode', field: 'member_id', ...mid(34, 11), color: '#15182c', back: '#ffffff', pad: 1.4, digits: 2.2 } as Omit<El, 'id'>)}>{t('+ Barcode', '+ বারকোড')}</button>
      <button className="btn btn-sm" onClick={() => onAdd({ type: 'plan', ...mid(w * 0.86, Math.min(36, h * 0.6)), lead: 13, gap: 1, time: { size: 2.4, weight: 700, color: 'ink' }, text: { size: 2.6, weight: 600, color: 'ink' }, note: { size: 2.1, weight: 500, color: 'ink' }, dot: 'ink' } as Omit<El, 'id'>)}>{t('+ Programme', '+ অনুষ্ঠানসূচি')}</button>
      <input ref={pick} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={async e => {
        const f = e.target.files?.[0]; e.target.value = '';
        if (!f) return;
        try { const p = await uploadLogo(f), z = Math.min(24 / p.w, 24 / p.h); onAdd({ type: 'image', src: p.id, fit: 'contain', ...mid(p.w * z, p.h * z), name: bi('Picture', 'চিত্র') } as Omit<El, 'id'>); }
        catch { note(t('This picture could not be opened. Use a JPG or PNG file.', 'চিত্রটি খোলা যায়নি। JPG বা PNG ফাইল ব্যবহার করুন।'), { bad: true }); }
      }} />
    </div>
  );
}

export function ColoursPanel({ design, onColour, onFont }: { design: Design; onColour: (name: string, hex: string) => void; onFont?: (f: FontId) => void }) {
  const { t } = useApp();
  const names: Record<string, string> = { paper: t('Paper', 'কাগজ'), ink: t('Main text', 'মূল লেখা'), soft: t('Small text', 'ছোট লেখা'), line: t('Lines', 'রেখা'), dim: t('Labels', 'লেবেল'), gold: t('Gold', 'সোনালি'), cream: t('Cream', 'ক্রিম'), sun: t('Sun', 'সূর্য') };
  return (
    <div className="flex flex-col gap-5">
      <ul className="flex flex-col gap-1">
        {Object.entries(design.colors).map(([k, hex], i) => (
          <li key={k}><label className="flex items-center gap-3 rounded-lg px-1.5 py-1 hover:bg-ground">
            <input type="color" className="h-9 w-12 cursor-pointer rounded border border-edge bg-white p-0.5" value={hex} onChange={e => onColour(k, e.target.value)} />
            <span className="flex-1">{names[k] ?? t(`Colour ${i + 1}`, `রং ${i + 1}`)}</span><span className="hint">{hex}</span>
          </label></li>
        ))}
      </ul>
      {onFont && <Select label={t('Font of the whole card', 'পুরো কার্ডের ফন্ট')} value={design.font} onChange={v => onFont(v as FontId)} options={Object.entries(FONTS).map(([id, f]) => ({ value: id, label: f.label }))} />}
    </div>
  );
}

function Num({ label, value, onChange, step = 0.5, min, max }: { label: string; value: number; onChange: (v: number) => void; step?: number; min?: number; max?: number }) {
  const [typed, setTyped] = useState<string | null>(null);
  return (
    <label className="flex flex-col gap-1"><span className="text-[0.92rem] text-soft">{label}</span>
      <input type="number" className="input input-sm" step={step} min={min} max={max} value={typed ?? String(Math.round(value * 100) / 100)} onBlur={() => setTyped(null)}
        onChange={e => { setTyped(e.target.value); const v = parseFloat(e.target.value); if (Number.isFinite(v) && (min === undefined || v >= min) && (max === undefined || v <= max)) onChange(v); }} /></label>
  );
}

/** Pick from the design's own colours, so one change there recolours everything, or choose any other. */
export function Colour({ label, value, design, pass, onChange, none }: { label: string; value: string | undefined; design: Design; pass: string; onChange: (v: string | undefined) => void; none?: boolean }) {
  const { t } = useApp(), list: [string, string][] = [...Object.entries(design.colors), ['pass', pass], ['#ffffff', '#ffffff']], base = value?.replace(/[+-]\d+$/, ''), own = value?.startsWith('#') ? value : design.colors[base ?? ''] ?? '#1b1d36';
  return (
    <div className="flex flex-col gap-1.5" role="group" aria-label={label}>
      <span className="text-[0.92rem] text-soft">{label}</span>
      <div className="flex flex-wrap items-center gap-1.5">
        {none && <button className={`grid size-8 place-items-center rounded-lg border bg-white ${value ? 'border-edge' : 'border-ink ring-2 ring-blue/40'}`} aria-pressed={!value} aria-label={t('No colour', 'রং নেই')} onClick={() => onChange(undefined)}><Icon size={16} d="M3 17L17 3" /></button>}
        {list.map(([k, hex]) => <button key={k} title={k === 'pass' ? t('Colour of the pass type', 'পাসের ধরনের রং') : hex} aria-label={k === 'pass' ? t('Colour of the pass type', 'পাসের ধরনের রং') : hex} aria-pressed={base === k} onClick={() => onChange(k)} className={`size-8 rounded-lg border ${base === k ? 'border-ink ring-2 ring-blue/50' : 'border-edge'} ${k === 'pass' ? 'rounded-full' : ''}`} style={{ background: hex }} />)}
        <input type="color" aria-label={t('Any other colour', 'অন্য যেকোনো রং')} title={t('Any other colour', 'অন্য যেকোনো রং')} className="h-8 w-10 cursor-pointer rounded-lg border border-edge bg-white p-0.5" value={own} onChange={e => onChange(e.target.value)} />
      </div>
    </div>
  );
}

const DETAILS: [string, Bi][] = [['name', bi('Name', 'নাম')], ['member_id', bi('ID', 'আইডি')], ['sl', bi('SL', 'ক্রম')], ['pass', bi('Pass type', 'পাসের ধরন')], ['event', bi('Event name', 'অনুষ্ঠানের নাম')], ['event_type', bi('Event type', 'অনুষ্ঠানের ধরন')], ['date', bi('Full date', 'পুরো তারিখ')], ['date_short', bi('Short date', 'সংক্ষিপ্ত তারিখ')], ['time', bi('Time', 'সময়')], ['venue', bi('Venue', 'স্থান')], ['contact', bi('Contact', 'যোগাযোগ')], ['fee', bi('Fee', 'ফি')], ['payment', bi('How to pay', 'পেমেন্টের তথ্য')], ['org', bi('Organisation', 'সংগঠন')], ['org_short', bi('Short name', 'সংক্ষিপ্ত নাম')], ['address', bi('Address', 'ঠিকানা')], ['site', bi('Website', 'ওয়েবসাইট')], ['org_email', bi('Office email', 'অফিস ইমেইল')], ['greeting', bi('Greeting', 'সম্ভাষণ')], ['quote', bi('Motto', 'মূলমন্ত্র')], ['found', bi('If found', 'পাওয়া গেলে')]];
/** Everything that can be written on a card: event texts, and the details of the people. */
export const detailList = (fields: Field[]): [string, Bi][] => [...DETAILS.slice(0, 4), ...fields.filter(f => !['name', 'member_id', 'name_bn'].includes(f.key)).map(f => [f.key, f.label] as [string, Bi]), ...DETAILS.slice(4)];

type Props = { part: El; one: boolean; design: Design; data: CardData; fields: Field[]; onChange: (p: Partial<El>, mark?: string) => void; onRemove: () => void; onOrder?: (by: number) => void; onCopy: () => void };

export function Properties({ part: p, one, design, data, fields, onChange, onRemove, onOrder, onCopy }: Props) {
  const { t, say } = useApp(), mark = (k: string) => `${p.id}-${k}`, set = (patch: object, k: string) => onChange(patch as Partial<El>, mark(k));
  const colour = (label: string, key: string, none = false) => <Colour label={label} none={none} design={design} pass={data.pass} value={(p as unknown as Record<string, string | undefined>)[key]} onChange={v => set({ [key]: v }, key)} />;
  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="!text-lg first-letter:uppercase">{say(nameOf(p, new Map(detailList(fields))))}</h2>
        <span className="hint">{say(TYPES[p.type])}</span>
      </div>

      {p.type === 'text' && <Lines p={p} design={design} data={data} fields={fields} set={set} />}
      {p.type === 'rows' && <RowsOptions p={p} design={design} data={data} fields={fields} set={set} />}
      {p.type === 'shape' && (
        <>
          {typeof p.fill === 'object' ? <Blend p={p.fill} design={design} pass={data.pass} onChange={fill => set({ fill }, 'fill')} /> : colour(t('Fill', 'ভেতরের রং'), 'fill', true)}
          {colour(t('Outline', 'বাইরের রেখা'), 'stroke', true)}
          <div className="grid grid-cols-2 gap-3">
            {p.stroke && <Num label={t('Line width (mm)', 'রেখার পুরুত্ব (মিমি)')} step={0.05} min={0} value={p.strokeWidth ?? 0.3} onChange={v => set({ strokeWidth: v }, 'sw')} />}
            {p.kind === 'rect' && <Num label={t('Round corners (mm)', 'গোল কোণ (মিমি)')} min={0} value={p.radius ?? 0} onChange={v => set({ radius: v }, 'radius')} />}
          </div>
        </>
      )}
      {p.type === 'photo' && (
        <>
          <p className="hint">{t('To change the photo or move the face, choose Edit details in the People list.', 'ছবি বদলাতে বা মুখ সরাতে নামের তালিকায় “তথ্য সম্পাদনা” বেছে নিন।')}</p>
          {p.mask !== 'path' && <Choice label={t('Shape', 'আকৃতি')} small value={p.mask} onChange={v => set({ mask: v }, 'mask')} options={[{ value: 'rect', label: t('Box', 'চারকোনা') }, { value: 'ellipse', label: t('Circle', 'গোল') }]} />}
          {colour(t('Frame', 'ফ্রেম'), 'stroke', true)}
          <div className="grid grid-cols-2 gap-3">
            {p.stroke && <Num label={t('Frame width (mm)', 'ফ্রেমের পুরুত্ব (মিমি)')} step={0.1} min={0} value={p.strokeWidth ?? 0.5} onChange={v => set({ strokeWidth: v }, 'sw')} />}
            {p.mask === 'rect' && <Num label={t('Round corners (mm)', 'গোল কোণ (মিমি)')} min={0} value={p.radius ?? 0} onChange={v => set({ radius: v }, 'radius')} />}
          </div>
        </>
      )}
      {p.type === 'image' && <PicturePick onPick={src => set({ src }, 'src')} logo={p.src === 'logo'} />}
      {p.type === 'qr' && <>{colour(t('Colour', 'রং'), 'color')}{colour(t('Behind the code', 'কোডের পেছনে'), 'back', true)}<p className="hint">{t('Keep the code much darker than what is behind it, or phones cannot read it. What it says is set in Event details.', 'কোডের রং পেছনের চেয়ে অনেক গাঢ় রাখুন, নইলে ফোন পড়তে পারবে না। এতে কী লেখা থাকবে তা অনুষ্ঠানের তথ্যে ঠিক করা যায়।')}</p></>}
      {p.type === 'barcode' && (
        <>
          <Select quiet small label={t('What it holds', 'কী থাকবে')} value={p.field} onChange={field => set({ field }, 'field')} options={fields.filter(f => ['member_id', 'mobile'].includes(f.key) || f.own).map(f => ({ value: f.key, label: say(f.label) })).concat({ value: 'sl', label: t('SL', 'ক্রম') })} />
          {colour(t('Colour', 'রং'), 'color')}{colour(t('Behind the bars', 'দাগের পেছনে'), 'back', true)}
          <Num label={t('Number under it (mm), 0 for none', 'নিচের নম্বর (মিমি), না চাইলে ০')} step={0.1} min={0} value={p.digits ?? 0} onChange={v => set({ digits: v }, 'digits')} />
          <p className="hint">{t('Without an ID the serial number is used. Keep the bars dark on a light ground.', 'আইডি না থাকলে ক্রমিক নম্বর বসে। হালকা পটভূমিতে গাঢ় দাগ রাখুন।')}</p>
        </>
      )}
      {p.type === 'plan' && (
        <>
          <p className="hint">{data.plan.length ? t('The times and words come from the Schedule tab.', 'সময় ও লেখা “অনুষ্ঠানসূচি” ট্যাব থেকে আসে।') : t('Nothing shows yet. Write the programme in the Schedule tab first.', 'এখনো কিছু দেখা যাবে না। আগে “অনুষ্ঠানসূচি” ট্যাবে সূচি লিখুন।')}</p>
          <Colour label={t('Text', 'লেখা')} design={design} pass={data.pass} value={p.text.color} onChange={c => set({ text: { ...p.text, color: c } }, 'text')} />
          <Colour label={t('Times', 'সময়')} design={design} pass={data.pass} value={p.time.color} onChange={c => set({ time: { ...p.time, color: c } }, 'time')} />
          <Colour none label={t('Line with dots', 'বিন্দুসহ রেখা')} design={design} pass={data.pass} value={p.dot} onChange={dot => set({ dot }, 'dot')} />
          <div className="grid grid-cols-2 gap-3">
            <Num label={t('Letter size (mm)', 'অক্ষরের মাপ (মিমি)')} step={0.1} min={1} value={p.text.size} onChange={v => { const z = v / p.text.size; set({ text: { ...p.text, size: v }, time: { ...p.time, size: p.time.size * z }, note: { ...p.note, size: p.note.size * z } }, 'size'); }} />
            <Num label={t('Room for the time (mm)', 'সময়ের জায়গা (মিমি)')} min={4} value={p.lead} onChange={lead => set({ lead }, 'lead')} />
          </div>
        </>
      )}
      {p.type === 'sign' && (
        <>
          <Select quiet label={t('Whose signature', 'কার স্বাক্ষর')} small value={String(p.index)} onChange={v => set({ index: +v }, 'index')} options={data.signers.map((s, i) => ({ value: String(i), label: say(s.name) || String(i + 1) }))} />
          {colour(t('Name and line', 'নাম ও রেখা'), 'color')}
          <Num label={t('Letter size (mm)', 'অক্ষরের মাপ (মিমি)')} step={0.1} min={1} value={p.size} onChange={v => set({ size: v }, 'size')} />
        </>
      )}

      <fieldset className="border-t border-line pt-4">
        <legend className="sr-only">{t('Place and size', 'জায়গা ও মাপ')}</legend>
        <div className="grid grid-cols-4 gap-2">
          {([['x', t('Left', 'বামে')], ['y', t('Top', 'উপরে')], ['w', t('Width', 'প্রস্থ')], ['h', t('Height', 'উচ্চতা')]] as const).map(([k, l]) => <Num key={k} label={l} value={p[k]} min={k === 'w' || k === 'h' ? 0.1 : undefined} onChange={v => set({ [k]: v }, k)} />)}
          <Num label={t('Turn °', 'ঘোরানো °')} step={5} value={p.rotate ?? 0} onChange={v => set({ rotate: v || undefined }, 'rotate')} />
          <Num label={t('Solid %', 'গাঢ়তা %')} step={5} min={0} max={100} value={(p.opacity ?? 1) * 100} onChange={v => set({ opacity: v / 100 }, 'opacity')} />
        </div>
      </fieldset>
      <Select small quiet label={t('Print this part for', 'এই অংশ কার কার্ডে থাকবে')} value={p.showIf ?? ''} onChange={v => set({ showIf: v || undefined }, 'showIf')} options={[{ value: '', label: t('Everyone', 'সবার') }, { value: 'photo', label: t('People with a photo', 'যাদের ছবি আছে') }, ...fields.map(f => ({ value: f.key, label: t(`People with: ${f.label.en}`, `যাদের আছে: ${say(f.label)}`) }))]} />
      <div className="flex flex-wrap gap-2 border-t border-line pt-4">
        {onOrder && <><button className="btn btn-sm" onClick={() => onOrder(1)}>{t('Forward', 'সামনে আনুন')}</button><button className="btn btn-sm" onClick={() => onOrder(-1)}>{t('Backward', 'পেছনে নিন')}</button></>}
        <button className="btn btn-sm" onClick={onCopy}>{t('Copy', 'অনুলিপি')}</button>
        <button className="btn btn-sm btn-red" onClick={onRemove}>{p.id.startsWith('own-') ? t('Remove', 'মুছুন') : t('Hide', 'লুকান')}</button>
      </div>
      {one && <p className="hint">{t('This changes only this person’s card.', 'এতে শুধু এই একজনের কার্ড বদলাবে।')}</p>}
    </div>
  );
}

function PicturePick({ onPick, logo }: { onPick: (id: string) => void; logo: boolean }) {
  const { t, note } = useApp(), pick = useRef<HTMLInputElement>(null);
  return (
    <div className="flex flex-col items-start gap-2">
      <button className="btn btn-sm" onClick={() => pick.current!.click()}>{t('Use another picture', 'অন্য চিত্র দিন')}</button>
      <input ref={pick} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={async e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) try { onPick((await uploadLogo(f)).id); } catch { note(t('This picture could not be opened.', 'চিত্রটি খোলা যায়নি।'), { bad: true }); } }} />
      {logo && <p className="hint">{t('This is the event logo. Change it for every design in Event details.', 'এটি অনুষ্ঠানের লোগো। সব নকশায় বদলাতে অনুষ্ঠানের তথ্যে যান।')}</p>}
    </div>
  );
}

function Blend({ p, design, pass, onChange }: { p: Exclude<Paint, string>; design: Design; pass: string; onChange: (p: Paint | undefined) => void }) {
  const { t } = useApp();
  return (
    <>
      <Colour label={t('Blend from', 'এক পাশের রং')} design={design} pass={pass} value={p.from} onChange={v => onChange({ ...p, from: v! })} />
      <Colour label={t('Blend to', 'অন্য পাশের রং')} design={design} pass={pass} value={p.to} onChange={v => onChange({ ...p, to: v! })} />
      <button className="link self-start" onClick={() => onChange(p.from)}>{t('Use one colour', 'একটি রং ব্যবহার করুন')}</button>
    </>
  );
}

function Style({ l, design, data, set, label }: { l: Omit<Line, 'text'>; design: Design; data: CardData; set: (p: Partial<Line>, k: string) => void; label?: string }) {
  const { t } = useApp(), font = l.font ?? design.font, W: Record<number, string> = { 400: t('Normal', 'সাধারণ'), 500: t('Medium', 'মাঝারি'), 600: t('Half bold', 'আধা মোটা'), 700: t('Bold', 'মোটা'), 800: t('Extra bold', 'বেশি মোটা') };
  return (
    <div className="flex flex-col gap-3">
      {label && <span className="font-semibold">{label}</span>}
      <div className="grid grid-cols-2 gap-2.5">
        <Num label={t('Size (mm)', 'মাপ (মিমি)')} step={0.1} min={1} value={l.size} onChange={v => set({ size: v }, 'size')} />
        <Select small quiet label={t('Weight', 'পুরুত্ব')} value={String(l.weight ?? 500)} onChange={v => set({ weight: +v }, 'weight')} options={FONTS[font].weights.map(w => ({ value: String(w), label: W[w] }))} />
        <Select small quiet label={t('Font', 'ফন্ট')} value={l.font ?? ''} onChange={v => set({ font: (v || undefined) as FontId | undefined }, 'font')} options={[{ value: '', label: t('Card font', 'কার্ডের ফন্ট') }, ...Object.entries(FONTS).map(([id, f]) => ({ value: id, label: f.label }))]} />
        {font === 'anek' && <Select small quiet label={t('Letter width', 'অক্ষরের প্রস্থ')} value={String(l.width ?? 100)} onChange={v => set({ width: +v }, 'width')} options={FONTS.anek.widths!.map(w => ({ value: String(w), label: `${w}%` }))} />}
      </div>
      <Colour label={t('Colour', 'রং')} design={design} pass={data.pass} value={l.color} onChange={v => set({ color: v }, 'color')} />
    </div>
  );
}

function Lines({ p, design, data, fields, set }: { p: TextEl; design: Design; data: CardData; fields: Field[]; set: (p: object, k: string) => void }) {
  const { t, say, lang } = useApp(), [at, setAt] = useState(0), i = Math.min(at, p.lines.length - 1), l = p.lines[i], areas = useRef<Record<string, HTMLTextAreaElement | null>>({}), [last, setLast] = useState<'en' | 'bn'>(lang);
  const put = (patch: Partial<Line>, k: string) => set({ lines: p.lines.map((x, n) => (n === i ? { ...x, ...patch } : x)) }, `l${i}-${k}`);
  const insert = (key: string) => {
    // The detail goes where the cursor is, and into the other language too when that text is the same there.
    const a = areas.current[last], s = l.text[last], from = a?.selectionStart ?? s.length, to = a?.selectionEnd ?? s.length, next = s.slice(0, from) + `{{${key}}}` + s.slice(to), both = l.text.en === l.text.bn;
    put({ text: both ? bi(next, next) : { ...l.text, [last]: next } }, 'insert' + Date.now());
  };
  if (!l) return null;
  return (
    <div className="flex flex-col gap-4">
      {p.lines.length > 1 && (
        <div className="flex flex-col gap-1" role="group" aria-label={t('Lines of text', 'লেখার লাইন')}>
          {p.lines.map((x, n) => <button key={n} aria-pressed={n === i} onClick={() => setAt(n)} className={`truncate rounded-lg px-2.5 py-1.5 text-left ${n === i ? 'bg-blue-wash font-semibold' : 'hover:bg-ground'}`}>{(x.text[lang] || x.text.en || x.text.bn || '…').replace(/\{\{\s*([\w.]+)\s*\}\}/g, (_, k: string) => { const v = k.startsWith('label.') ? data.labels[k.slice(6)] : data.values[k]; return v ? say(v) || `(${k})` : `(${k})`; })}</button>)}
        </div>
      )}
      {(['en', 'bn'] as const).map(k => (
        <label key={k} className="flex flex-col gap-1"><span className="text-[0.92rem] text-soft">{k === 'en' ? t('English text', 'ইংরেজি লেখা') : t('Bangla text', 'বাংলা লেখা')}</span>
          <textarea ref={r => { areas.current[k] = r; }} lang={k} rows={2} className="input !min-h-0" value={l.text[k]} onFocus={() => setLast(k)} onChange={e => put({ text: { ...l.text, [k]: e.target.value } }, k)} /></label>
      ))}
      <select className="input input-sm" aria-label={t('Insert a detail', 'তথ্য বসান')} value="" onChange={e => insert(e.target.value)}>
        <option value="" disabled>{t('Insert a detail…', 'তথ্য বসান…')}</option>
        {detailList(fields).map(([k, b]) => <option key={k} value={k}>{say(b)}</option>)}
      </select>
      <p className="hint">{t('Words in {{ }} are filled in for each person.', '{{ }}-এর ভেতরের শব্দ প্রত্যেকের তথ্য দিয়ে পূরণ হয়।')}</p>
      <Style l={l} design={design} data={data} set={put} />
      <div className="grid grid-cols-2 gap-2.5">
        <Num label={t('Most rows', 'সর্বোচ্চ সারি')} step={1} min={1} max={8} value={l.max ?? 1} onChange={v => put({ max: Math.round(v) }, 'max')} />
        <Num label={t('Space above (mm)', 'উপরে ফাঁকা (মিমি)')} step={0.1} min={0} value={l.gap ?? 0} onChange={v => put({ gap: v }, 'gap')} />
      </div>
      <Tick label={t('Capital letters', 'বড় হাতের অক্ষর')} checked={!!l.upper} onChange={v => put({ upper: v }, 'upper')} />
      <Tick label={t('On two-language cards, repeat in Bangla', 'দুই ভাষার কার্ডে বাংলাতেও লেখা থাকবে')} checked={!!l.second} onChange={v => put({ second: v ? 0.82 : 0 }, 'second')} />
      <div className="flex flex-wrap gap-2">
        <button className="btn btn-sm" onClick={() => { set({ lines: [...p.lines, { ...l, text: bi('New line', 'নতুন লাইন'), showIf: undefined, unless: undefined }] }, 'add' + Date.now()); setAt(p.lines.length); }}>{t('Add a line', 'লাইন যোগ করুন')}</button>
        {p.lines.length > 1 && <button className="btn btn-sm btn-red" onClick={() => { set({ lines: p.lines.filter((_, n) => n !== i) }, 'del' + Date.now()); setAt(Math.max(0, i - 1)); }}>{t('Remove this line', 'এই লাইন মুছুন')}</button>}
      </div>
      <div className="flex flex-wrap gap-3 border-t border-line pt-4">
        <Choice small label={t('Across', 'আড়াআড়ি')} value={p.align ?? 'left'} onChange={v => set({ align: v }, 'align')} options={[{ value: 'left', label: t('Left', 'বামে') }, { value: 'center', label: t('Middle', 'মাঝে') }, { value: 'right', label: t('Right', 'ডানে') }]} />
        <Choice small label={t('Up and down', 'উপর-নিচ')} value={p.valign ?? 'top'} onChange={v => set({ valign: v }, 'valign')} options={[{ value: 'top', label: t('Top', 'উপরে') }, { value: 'middle', label: t('Middle', 'মাঝে') }, { value: 'bottom', label: t('Bottom', 'নিচে') }]} />
      </div>
    </div>
  );
}

function RowsOptions({ p, design, data, fields, set }: { p: RowsEl; design: Design; data: CardData; fields: Field[]; set: (p: object, k: string) => void }) {
  const { t, say } = useApp(), list = detailList(fields).filter(([k]) => !['greeting', 'quote', 'found', 'name'].includes(k)), label = (k: string) => say(list.find(x => x[0] === k)?.[1]) || k;
  const shift = (i: number, by: number) => { const f = [...p.fields]; f.splice(i + by, 0, ...f.splice(i, 1)); set({ fields: f }, 'order' + Date.now()); };
  return (
    <div className="flex flex-col gap-4">
      <ol className="flex flex-col">
        {p.fields.map((f, i) => (
          <li key={f} className="flex items-center gap-1 rounded-lg px-2 py-1 hover:bg-ground">
            <span className="flex-1">{label(f)}</span>
            <button className="btn btn-sm btn-bare !min-h-8 !px-2" disabled={!i} aria-label={t(`Move ${label(f)} up`, `${label(f)} উপরে নিন`)} onClick={() => shift(i, -1)}><Icon size={15} d="M5 12l5-5 5 5" /></button>
            <button className="btn btn-sm btn-bare !min-h-8 !px-2" disabled={i === p.fields.length - 1} aria-label={t(`Move ${label(f)} down`, `${label(f)} নিচে নিন`)} onClick={() => shift(i, 1)}><Icon size={15} d="M5 8l5 5 5-5" /></button>
            <button className="btn btn-sm btn-bare btn-red !min-h-8 !px-2" aria-label={t(`Leave out ${label(f)}`, `${label(f)} বাদ দিন`)} onClick={() => set({ fields: p.fields.filter(x => x !== f) }, 'drop' + Date.now())}><Icon size={15} d="M5 5l10 10M15 5L5 15" /></button>
          </li>
        ))}
      </ol>
      <select className="input input-sm" aria-label={t('Add a detail', 'তথ্য যোগ করুন')} value="" onChange={e => set({ fields: [...p.fields, e.target.value] }, 'add' + Date.now())}>
        <option value="" disabled>{t('Add a detail…', 'তথ্য যোগ করুন…')}</option>
        {list.filter(([k]) => !p.fields.includes(k)).map(([k, b]) => <option key={k} value={k}>{say(b)}</option>)}
      </select>
      <Choice small label={t('Labels', 'লেবেল')} value={p.layout} onChange={v => set({ layout: v }, 'layout')} options={[{ value: 'stack', label: t('Above', 'উপরে') }, { value: 'side', label: t('Beside', 'পাশে') }]} />
      <div className="grid grid-cols-2 gap-2.5">
        <Num label={t('Columns', 'কলাম')} step={1} min={1} max={4} value={p.cols ?? 1} onChange={v => set({ cols: Math.round(v) }, 'cols')} />
        <Num label={t('Space between (mm)', 'মাঝের ফাঁক (মিমি)')} step={0.1} min={0} value={p.gap ?? 0.6} onChange={v => set({ gap: v }, 'gap')} />
        {p.layout === 'side' && <Num label={t('Label width (mm)', 'লেবেলের প্রস্থ (মিমি)')} min={4} value={p.labelWidth ?? 14} onChange={v => set({ labelWidth: v }, 'lw')} />}
      </div>
      <Style label={t('Label letters', 'লেবেলের অক্ষর')} l={p.label} design={design} data={data} set={(x, k) => set({ label: { ...p.label, ...x } }, 'label' + k)} />
      <Style label={t('Detail letters', 'তথ্যের অক্ষর')} l={p.value} design={design} data={data} set={(x, k) => set({ value: { ...p.value, ...x } }, 'value' + k)} />
      <Colour label={t('Line between', 'মাঝের রেখা')} none design={design} pass={data.pass} value={p.rule} onChange={v => set({ rule: v }, 'rule')} />
    </div>
  );
}
