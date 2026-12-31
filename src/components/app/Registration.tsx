import { useEffect, useRef, useState } from 'react';
import { regForms, removeRegForm, setRegForm } from '@/client/api';
import { ALWAYS, autoKey, COLOURS, columnsOf, fromAsk, hasOptions, isCore, item, KINDS, MOST_ITEMS, optionText, spanOf } from '@/lib/form';
import { TEMPLATES } from '@/lib/form-templates';
import { pathOf } from '@/lib/link';
import { unfinished, waysOf } from '@/lib/pay';
import { wish } from '@/lib/short';
import { bi, dateParts, langOfText, say as sayIn, timeText, toLatinDigits, today } from '@/lib/text';
import type { Field as Detail, FormDesign, FormItem, FormKind, RegForm as RegFormType, RegFormRow } from '@/lib/types';
import { useApp, useAutosave } from './app';
import { useEvent, useOrigin } from './event';
import { Preview } from './RegWindow';
import { PaymentMethodsForm } from './SharedForms';
import { SharedNote, useShared } from './ShortLinks';
import { BiField, Dialog, Empty, Field, Icon, IconButton, Select, TextField, Tick } from './ui';

// The registration form of an event as a full tab page. Editor: left = field navigator,
// centre = editable form fields, right = field details / settings tabs.

type View = 'list' | 'editor';
type RightTab = 'field' | 'settings';

export function Registration() {
  const { t, say, lang, note, save, ask } = useApp(), { event, people, change } = useEvent(), e = event.data;
  const kinds = useKindsMap();
  // All forms of the event, and the one that is open: `f` as it is saved (no code = not saved yet), `d` as it is being designed.
  const [forms, setForms] = useState<RegFormRow[]>([]);
  const [f, setF] = useState<RegFormType | null>(null), [d, setD] = useState<FormDesign | null>(null);
  const [view, setView] = useState<View>('list'), [rightTab, setRightTab] = useState<RightTab>('field');
  const [busy, setBusy] = useState(false), [changed, setChanged] = useState(false);
  const [showTemplate, setShowTemplate] = useState(false), [showAddField, setShowAddField] = useState(false);
  const [showShare, setShowShare] = useState(false), [showPreview, setShowPreview] = useState(false);
  const [selectedField, setSelectedField] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let on = true;
    save(regForms(event.id)).then(r => {
      if (!on) return;
      setLoading(false);
      if (r) setForms(r);
    });
    return () => { on = false; };
  }, []);

  const edit = (x: Partial<FormDesign>) => { setD(o => o && { ...o, ...x }); setChanged(true); };

  const fieldsFor = (form: FormDesign): Detail[] => {
    const asked = new Map(form.items.filter(x => x.kind !== 'note' && !isCore(x.key)).map(x => [x.key, x]));
    // What another form of this event asks for has to stay as well.
    const others = new Set(forms.filter(x => x.code !== f?.code).flatMap(x => x.design?.items.map(y => y.key) ?? x.ask));
    const kept = e.fields.filter(x => !x.form || asked.has(x.key) || others.has(x.key) || people.some(p => p.data[x.key])).map(x => (x.form && asked.has(x.key) ? { ...x, label: asked.get(x.key)!.label } : x));
    return [...kept, ...[...asked.values()].filter(x => !e.fields.some(y => y.key === x.key)).map(x => ({ key: x.key, label: x.label, list: false, own: true, form: true }))];
  };

  const store = async (on?: boolean) => {
    if (!d) return;
    const nameless = d.items.find(x => !isCore(x.key) && !e.fields.some(y => y.key === x.key && !y.form) && !x.label.en.trim() && !x.label.bn.trim() && !(x.kind === 'note' && (x.hint.en || x.hint.bn)));
    const bare = d.items.find(x => hasOptions(x.kind) && !x.options.length);
    if (nameless || bare) { setRightTab('field'); setSelectedField(nameless?.key ?? bare?.key ?? null); return note(nameless ? t('One box has no name yet.', 'একটি ঘরের নাম দেওয়া হয়নি।') : t('A box with choices has no choices yet.', 'একটি বাছাইয়ের ঘরে কোনো বিকল্প নেই।'), { bad: true }); }
    setBusy(true);
    const fields = fieldsFor(d);
    if (JSON.stringify(fields) !== JSON.stringify(e.fields)) await change({ fields });
    const r = await save(setRegForm(event.id, { design: d, ...(on === undefined ? {} : { on }) }, f?.code || null));
    setBusy(false);
    if (r) { setForms(l => (l.some(x => x.code === r.code) ? l.map(x => (x.code === r.code ? { ...x, ...r } : x)) : [...l, { ...r, made: new Date().toISOString(), count: 0 }])); setF(r); setD(r.design); setChanged(false); }
    return r;
  };

  /** A new form beside the others. It stands in the list once it is saved. */
  const start = (x: FormDesign) => {
    setF({ code: '', on: false, ask: [], design: null });
    setD(structuredClone(x));
    setChanged(true);
    setShowTemplate(false);
    setView('editor');
    setRightTab('field');
    setSelectedField(null);
  };

  const openEditor = (x: RegFormRow) => {
    setF(x);
    setD(x.design ?? fromAsk(x.ask, e.fields));
    setChanged(false);
    setView('editor');
    setRightTab('field');
    setSelectedField(null);
  };

  const backToList = async () => {
    if (changed) {
      const yes = await ask(t('Go back without saving?', 'সংরক্ষণ না করেই ফিরে যাবেন?'), t('Yes, go back', 'হ্যাঁ, ফিরে যান'));
      if (!yes) return;
    }
    setView('list');
    setChanged(false);
  };

  const publish = async () => { if (await store(true)) note(t('Form published', 'ফর্ম প্রকাশিত হয়েছে')); };
  const unpublish = async () => { if (await store(false)) note(t('Form unpublished', 'ফর্ম অপ্রকাশিত করা হয়েছে')); };

  const remove = async (x: RegFormRow) => {
    if (!(await ask(t('Delete this registration form?', 'এই নিবন্ধন ফর্মটি মুছে ফেলবেন?'), t('Yes, delete', 'হ্যাঁ, মুছুন'), { red: true, text: t('The form, its settings and its link are deleted for good, also the links with which members see their payment status. The people who registered, their answers and their payments stay.', 'ফর্ম, এর সেটিংস ও লিংক স্থায়ীভাবে মুছে যাবে, সদস্যদের পেমেন্টের অবস্থা দেখার লিংকও। যাঁরা নিবন্ধন করেছেন, তাঁদের উত্তর ও পেমেন্ট থাকবে।') }))) return;
    setBusy(true);
    const done = await save(removeRegForm(event.id, x.code));
    setBusy(false);
    if (!done) return;
    setForms(l => l.filter(y => y.code !== x.code)); setF(null); setD(null); setChanged(false);
    note(t('Form deleted', 'ফর্ম মুছে ফেলা হয়েছে'));
  };

  const online = forms.find(x => x.code === f?.code)?.count ?? 0;
  const published = forms.filter(x => x.on).length, all = people.filter(p => p.data.viaForm === 'yes').length;

  if (loading) return <main className="mx-auto max-w-[60rem] px-4 py-10 sm:px-6"><p className="hint" role="status">{t('Loading…', 'লোড হচ্ছে…')}</p></main>;

  // ===================== EDITOR VIEW =====================
  if (view === 'editor' && d) {
    const isPublished = f?.on ?? false;
    const formTitle = say(d.title) || say(e.title) || t('Registration', 'নিবন্ধন');
    const put = (key: string, x: Partial<FormItem>) => edit({ items: d.items.map(y => (y.key === key ? { ...y, ...x } : y)) });
    const move = (i: number, by: number) => { const l = [...d.items]; l.splice(i + by, 0, ...l.splice(i, 1)); edit({ items: l }); };
    const removeField = (key: string) => { edit({ items: d.items.filter(y => y.key !== key) }); if (selectedField === key) setSelectedField(null); };
    const full = d.items.length >= MOST_ITEMS;
    const addField = (x: FormItem) => {
      const idx = selectedField ? d.items.findIndex(y => y.key === selectedField) : -1;
      const items = [...d.items];
      items.splice(idx >= 0 ? idx + 1 : items.length, 0, x);
      edit({ items });
      setSelectedField(x.key);
      setRightTab('field');
      setShowAddField(false);
    };
    const left = e.fields.filter(ff => ff.key !== 'paid' && !d.items.some(x => x.key === ff.key));
    const sel = d.items.find(x => x.key === selectedField);
    const selectField = (key: string) => {
      setSelectedField(prev => prev === key ? null : key);
      setRightTab('field');
      setTimeout(() => document.getElementById(`field-${key}`)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 50);
    };
    const fieldName = (x: FormItem) => say(x.label) || say(e.fields.find(ff => ff.key === x.key)?.label) || (x.kind === 'note' ? say(x.hint) : '') || t('No name yet', 'নাম দেওয়া হয়নি');
    const lastItem = d.items[d.items.length - 1];
    const addBelowName = selectedField ? fieldName(d.items.find(x => x.key === selectedField) ?? lastItem) : lastItem ? fieldName(lastItem) : '';
    const inForm = new Set(d.items.map(x => x.key));

    const columns = columnsOf(d);

    const renderFieldCard = (x: FormItem, i: number) => {
      const fixed = ALWAYS.includes(x.key), core = isCore(x.key), on = selectedField === x.key;
      const name = fieldName(x);
      const span = spanOf(x, columns);
      const kindLabel = core ? (x.key === 'name' ? t('SHORT TEXT', 'ছোট লেখা') : x.key === 'mobile' ? t('PHONE', 'ফোন') : x.key === 'email' ? t('EMAIL', 'ইমেইল') : kinds[x.kind].toUpperCase()) : kinds[x.kind].toUpperCase();
      return (
        <div key={x.key} id={`field-${x.key}`} style={{ '--half': Math.min(2, span), '--span': span } as React.CSSProperties} className={`group/field relative min-w-0 rounded-xl border bg-white transition-shadow ${on ? 'border-blue-deep ring-2 ring-blue/30 shadow-sm' : 'border-line shadow-xs hover:shadow-sm hover:border-edge'} ${columns > 1 ? 'sm:col-[span_var(--half)]' : ''} ${columns > 2 ? 'xl:col-[span_var(--span)]' : ''}`}>
          {/* Field header bar */}
          <div className={`flex items-center gap-1.5 rounded-t-xl px-3 py-1.5 text-[0.72rem] ${on ? 'bg-blue-wash/60' : 'bg-ground/60'}`}>
            <span className="cursor-grab text-soft/60 hover:text-soft" title={t('Drag to reorder', 'ক্রম বদলাতে টানুন')}>⠿</span>
            <span className="flex items-center gap-1 font-semibold uppercase text-soft"><FieldTypeIcon kind={x.kind} core={core} fieldKey={x.key} /> {kindLabel}</span>
            {x.must && <span className="rounded-sm bg-blue-tint px-1.5 py-px text-[0.65rem] font-bold text-blue-deep">{t('REQUIRED', 'আবশ্যক')}</span>}
            {columns > 1 && <span className="rounded-sm bg-ground px-1.5 py-px text-[0.65rem] font-bold text-soft" title={t('Width in columns', 'কলামে প্রস্থ')}>{span}/{columns}</span>}
            <span className="ml-auto min-w-0 truncate text-[0.7rem] text-soft/40">{columns > 2 ? null : x.key}</span>
            <div className="ml-1 flex gap-0.5 opacity-0 transition-opacity group-hover/field:opacity-100">
              <button type="button" className="act" disabled={!i} title={t('Move up', 'উপরে নিন')} onClick={() => move(i, -1)}><Icon size={12} d="M5 12l5-5 5 5" /></button>
              <button type="button" className="act" disabled={i === d.items.length - 1} title={t('Move down', 'নিচে নিন')} onClick={() => move(i, 1)}><Icon size={12} d="M5 8l5 5 5-5" /></button>
              <button type="button" className="act" title={t('Copy', 'কপি')} onClick={() => selectField(x.key)}><Icon size={12} d="M8 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2v-2M16 4h-4a2 2 0 0 0-2 2v4" /></button>
              <button type="button" className="act" disabled={fixed} title={t('Remove', 'মুছুন')} onClick={() => { if (!fixed) removeField(x.key); }}><Icon name="trash" size={12} /></button>
            </div>
          </div>
          {/* Field body — click to select */}
          <button type="button" className="flex w-full flex-col gap-1.5 px-3 py-3 text-left" onClick={() => selectField(x.key)}>
            <span className="text-[0.9rem] font-semibold leading-snug">{name}{x.must && <span className="text-red"> *</span>}</span>
            {say(x.hint) && <span className="text-[0.76rem] leading-snug text-soft">{say(x.hint)}</span>}
            {/* Input preview per kind */}
            {(x.kind === 'text' || x.kind === 'number') && <span className="mt-0.5 block w-full rounded-lg border border-line bg-ground/30 px-3 py-2" />}
            {x.kind === 'long' && <span className="mt-0.5 block h-16 w-full rounded-lg border border-line bg-ground/30" />}
            {x.kind === 'choice' && (
              <span className="mt-0.5 flex w-full items-center justify-between rounded-lg border border-line bg-ground/30 px-3 py-2 text-[0.84rem] text-soft/50">
                {t('Choose…', 'বেছে নিন…')}<Icon name="down" size={13} className="text-soft/30" />
              </span>
            )}
            {x.kind === 'many' && (
              <span className="mt-0.5 flex flex-col gap-1.5">
                {(x.options.length > 0 ? x.options.slice(0, 3) : [{en:'',bn:''}]).map((o, j) => (
                  <span key={j} className="flex items-center gap-2 text-[0.84rem] text-soft"><span className="size-4 shrink-0 rounded border border-edge bg-white" />{say(o) || '…'}</span>
                ))}
                {x.options.length > 3 && <span className="pl-6 text-[0.76rem] text-soft/60">+{x.options.length - 3}</span>}
              </span>
            )}
            {x.kind === 'tick' && (
              <span className="mt-0.5 flex items-center gap-2.5 text-[0.84rem] text-soft"><span className="size-4 shrink-0 rounded border border-edge bg-white" />{say(x.label) || '…'}</span>
            )}
            {x.kind === 'date' && (
              <span className="mt-0.5 flex w-full items-center gap-2 rounded-lg border border-line bg-ground/30 px-3 py-2 text-[0.84rem] text-soft/40">
                <Icon name="calendar" size={14} className="text-soft/40" />{t('dd/mm/yyyy', 'দিন/মাস/বছর')}
              </span>
            )}
          </button>
        </div>
      );
    };

    return (
      <div className="fixed inset-0 z-50 flex flex-col bg-white">
        {/* ---- Top bar ---- */}
        <div className="flex items-center gap-3 border-b border-line bg-white px-3 py-2 sm:px-5">
          <button className="flex shrink-0 items-center gap-1.5 rounded-lg p-1.5 text-soft transition-colors hover:bg-pale hover:text-ink" onClick={backToList}><Icon name="back" size={18} /></button>
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-blue-tint"><Icon name="sheet" size={16} className="text-blue-deep" /></span>
            <div className="flex min-w-0 flex-col leading-tight">
              <span className="truncate text-[0.95rem] font-bold">{formTitle}</span>
              <span className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[0.78rem] text-soft">
                {isPublished ? <span className="inline-flex items-center rounded-full bg-green-wash px-2 py-px text-[0.7rem] font-bold text-green">{t('Published', 'প্রকাশিত')}</span> : <span className="inline-flex items-center rounded-full bg-amber-50 px-2 py-px text-[0.7rem] font-bold text-amber-600">{t('Draft', 'খসড়া')}</span>}
                <span className="hidden text-soft/40 sm:inline">·</span>
                {changed ? <span className="text-amber-600">{t('Unsaved changes', 'অসংরক্ষিত পরিবর্তন')}</span> : <span className="flex items-center gap-1 text-soft"><Icon name="check" size={11} />{t('All changes saved', 'সব পরিবর্তন সংরক্ষিত')}</span>}
              </span>
            </div>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <button className="btn btn-sm" onClick={() => setShowPreview(true)}><Icon name="view" size={15} /><span className="max-sm:hidden">{t('Preview', 'প্রিভিউ')}</span></button>
            {online > 0 && <button className="hidden items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-[0.84rem] font-medium transition-colors hover:bg-pale sm:flex" onClick={() => setShowShare(true)}><Icon name="people" size={15} className="text-soft" /><span className="max-md:hidden">{t('Submissions', 'জমা')}</span> <span className="rounded-full bg-ground px-1.5 text-[0.8rem] font-bold tabular-nums">{online}</span></button>}
            {isPublished ? (
              <button className="btn btn-sm" disabled={busy} onClick={unpublish}>{t('Unpublish', 'অপ্রকাশিত করুন')}</button>
            ) : null}
            {changed ? (
              <button className="btn btn-sm btn-main" disabled={busy || !changed} onClick={async () => { if (await store()) note(t('Form saved', 'ফর্ম সংরক্ষিত হয়েছে')); }}>{busy ? t('Saving…', 'সংরক্ষণ…') : t('Save changes', 'পরিবর্তন সংরক্ষণ')}</button>
            ) : (
              <button className="btn btn-sm btn-main" disabled={busy} onClick={isPublished ? () => setShowShare(true) : publish}>{isPublished ? <><Icon name="share" size={14} /><span className="max-sm:hidden">{t('Share', 'শেয়ার')}</span></> : <><Icon name="check" size={14} />{t('Publish', 'প্রকাশ করুন')}</>}</button>
            )}
          </div>
        </div>

        {/* ---- Three-column body ---- */}
        <div className="flex min-h-0 flex-1">
          {/* LEFT: Field names navigator */}
          <aside className="hidden w-60 shrink-0 flex-col overflow-y-auto border-r border-line bg-white lg:flex xl:w-64">
            <p className="px-5 pt-4 pb-2 text-[0.82rem] font-semibold uppercase tracking-wider text-soft">{t('Fields in this form', 'এই ফর্মের ফিল্ড')}</p>
            <nav className="flex flex-col gap-0.5 px-3 pb-3">
              {d.items.map(x => {
                const on = selectedField === x.key, name = fieldName(x);
                return (
                  <button key={x.key} type="button" className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[0.94rem] transition-colors ${on ? 'bg-blue-wash font-semibold text-blue-deep' : 'font-medium text-ink hover:bg-pale'}`} onClick={() => selectField(x.key)}>
                    <span className="grid size-6 shrink-0 place-items-center text-soft"><FieldTypeIcon kind={x.kind} core={isCore(x.key)} fieldKey={x.key} /></span>
                    <span className="min-w-0 truncate">{name}</span>
                    {x.must && <span className="ml-auto text-[0.78rem] text-red">*</span>}
                  </button>
                );
              })}
            </nav>
          </aside>

          {/* CENTRE: Editable form fields */}
          <div className="flex min-w-0 flex-1 flex-col overflow-y-auto bg-pale/80">
            <div className="mx-auto w-full max-w-[64rem] px-4 py-4 sm:px-6 sm:py-5 xl:px-8">
              <div className="flex flex-col gap-2.5">
                {/* The same columns as on the page: one on phones, at most two on tablets. */}
                <div className={`grid gap-2.5 ${columns > 1 ? 'sm:grid-cols-2' : ''} ${columns > 2 ? 'xl:grid-cols-[repeat(var(--cols),minmax(0,1fr))]' : ''}`} style={{ '--cols': columns } as React.CSSProperties}>{d.items.map(renderFieldCard)}</div>

                {/* + Add field below "..." */}
                <button type="button" className="flex items-center justify-center gap-2 rounded-xl border-2 border-dashed border-line bg-white/80 py-3.5 text-[0.86rem] font-medium text-soft transition-colors hover:border-blue hover:bg-blue-wash hover:text-blue-deep" disabled={full} onClick={() => setShowAddField(true)}>
                  <Icon name="plus" size={14} />
                  {addBelowName ? t(`Add field below "${addBelowName}"`, `"${addBelowName}" এর নিচে ফিল্ড যোগ করুন`) : t('Add field', 'ফিল্ড যোগ করুন')}
                </button>

                {/* What the visitor pays, and how */}
                <PayCard d={d} open={() => { setRightTab('settings'); setTimeout(() => document.getElementById('form-payment')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60); }} />

                {/* Submit button preview */}
                <div className="mt-2 flex flex-col items-center gap-2">
                  <span className="inline-flex rounded-lg bg-blue px-8 py-2.5 text-[0.92rem] font-semibold text-white shadow-sm">{say(d.button) || t('Send application', 'আবেদন পাঠান')}</span>
                  <span className="text-[0.75rem] text-soft/60">{t('A spam check (Cloudflare Turnstile) shows above the button on the site.', 'সাইটে বোতামের উপরে স্প্যাম চেক দেখানো হয়।')}</span>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT: Field details / Settings tabs */}
          <aside className="hidden w-[22rem] shrink-0 flex-col border-l border-line bg-white lg:flex xl:w-96">
            <div className="flex border-b border-line">
              {([['field', 'list', t('Field', 'ফিল্ড')] as const, ['settings', 'settings', t('Settings', 'সেটিংস')] as const]).map(([v, icon, label]) => (
                <button key={v} className={`flex flex-1 items-center justify-center gap-1.5 border-b-2 py-3 text-[0.92rem] font-medium transition-colors ${rightTab === v ? 'border-blue-deep text-blue-deep' : 'border-transparent text-soft hover:text-ink'}`} onClick={() => setRightTab(v)}>
                  <Icon name={icon} size={16} />{label}
                </button>
              ))}
            </div>
            <div className="flex-1 overflow-y-auto px-5 py-5 xl:px-6">
              {rightTab === 'field' ? (
                sel ? <FieldSettingsPanel item={sel} put={x => put(sel.key, x)} kinds={kinds} index={d.items.findIndex(x => x.key === sel.key)} total={d.items.length} columns={columns} onRemove={ALWAYS.includes(sel.key) ? undefined : () => removeField(sel.key)} /> : <p className="py-12 text-center text-[0.92rem] text-soft">{t('Select a field to edit its settings', 'সেটিংস সম্পাদনা করতে একটি ফিল্ড নির্বাচন করুন')}</p>
              ) : (
                <SettingsPanel d={d} edit={edit} />
              )}
            </div>
          </aside>
        </div>

        {/* Mobile bottom bar for adding fields */}
        <div className="flex items-center justify-between border-t border-line bg-white px-3 py-2 lg:hidden">
          <button className="btn btn-sm" onClick={() => setShowAddField(true)} disabled={full}><Icon name="plus" size={14} />{t('Add field', 'ফিল্ড যোগ')}</button>
          <div className="flex gap-1.5">
            <button className={`btn btn-sm ${rightTab === 'field' ? 'btn-main' : ''}`} onClick={() => { setRightTab('field'); if (sel) { /* scroll to right panel on mobile - handled by modal */ } }}><Icon name="list" size={14} /><span className="max-[400px]:hidden">{t('Field', 'ফিল্ড')}</span></button>
            <button className={`btn btn-sm ${rightTab === 'settings' ? 'btn-main' : ''}`} onClick={() => setRightTab('settings')}><Icon name="settings" size={14} /><span className="max-[400px]:hidden">{t('Settings', 'সেটিংস')}</span></button>
          </div>
        </div>

        {/* Add field modal (mobile fallback) */}
        {showAddField && <AddFieldModal full={full} left={left} inForm={inForm} onAdd={addField} onClose={() => setShowAddField(false)} />}

        {/* The real page, as it is now, also before saving */}
        {showPreview && <Dialog title={t('Preview of the form', 'ফর্মের প্রিভিউ')} size="l" onClose={() => setShowPreview(false)}><Preview d={d} /></Dialog>}

        {/* Share modal */}
        {showShare && f && (
          <Dialog title={t('Share form', 'ফর্ম শেয়ার')} size="m" onClose={() => setShowShare(false)}>
            <ShareContent f={f} d={d} open={on => store(on)} busy={busy} />
          </Dialog>
        )}
      </div>
    );
  }

  // ===================== LIST VIEW =====================
  return (
    <main className="mx-auto max-w-[92rem] px-4 pt-5 pb-16 sm:px-6">
      {/* Header with New form button */}
      <div className="mb-5 flex items-center justify-between">
        <h2 className="text-[1.25rem] font-bold">{t('Forms', 'ফর্ম')}</h2>
        <button className="btn btn-main" onClick={() => setShowTemplate(true)}><Icon name="plus" size={16} />{t('New form', 'নতুন ফর্ম')}</button>
      </div>

      {/* Compact stats bar */}
      <div className="mb-5 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-xl border border-line bg-white px-5 py-3">
        <div className="flex items-center gap-2">
          <Icon name="sheet" size={16} className="text-soft" />
          <span className="text-[0.9rem]"><strong className="tabular-nums">{forms.length}</strong> {forms.length === 1 ? t('form', 'ফর্ম') : t('forms', 'ফর্ম')}</span>
        </div>
        <span className="hidden h-4 w-px bg-line sm:block" aria-hidden />
        <div className="flex items-center gap-2">
          <span className={`size-2 rounded-full ${published ? 'bg-green' : 'bg-soft/40'}`} />
          <span className="text-[0.9rem]"><strong className="tabular-nums">{published}</strong> {t('published', 'প্রকাশিত')}</span>
        </div>
        <span className="hidden h-4 w-px bg-line sm:block" aria-hidden />
        <div className="flex items-center gap-2">
          <Icon name="people" size={16} className="text-soft" />
          <span className="text-[0.9rem]"><strong className="tabular-nums">{all}</strong> {t('submissions', 'জমা')}</span>
        </div>
      </div>

      {/* Forms table or empty state */}
      {forms.length ? (
        <div className="panel overflow-x-auto">
          <table className="w-full border-separate border-spacing-0">
            <thead>
              <tr>
                <th className="border-b border-line bg-white px-4 py-3 text-left text-[0.9rem] font-semibold text-soft">{t('Form', 'ফর্ম')}</th>
                <th className="border-b border-line bg-white px-4 py-3 text-left text-[0.9rem] font-semibold text-soft">{t('Status', 'অবস্থা')}</th>
                <th className="border-b border-line bg-white px-4 py-3 text-left text-[0.9rem] font-semibold text-soft">{t('Questions', 'প্রশ্ন')}</th>
                <th className="border-b border-line bg-white px-4 py-3 text-left text-[0.9rem] font-semibold text-soft">{t('Submissions', 'জমা')}</th>
                <th className="border-b border-line bg-white px-4 py-3 text-left text-[0.9rem] font-semibold text-soft max-sm:hidden">{t('Created', 'তৈরি')}</th>
                <th className="border-b border-line bg-white px-4 py-3 text-right text-[0.9rem] font-semibold text-soft">{t('Actions', 'কাজ')}</th>
              </tr>
            </thead>
            <tbody>
              {forms.map(x => <tr key={x.code} className="group hover:bg-pale">
                <td className="border-b border-line/70 px-4 py-3 align-middle">
                  <div className="flex items-center gap-3">
                    <span className="grid size-9 place-items-center rounded-lg bg-blue-tint"><Icon name="sheet" size={18} className="text-blue-deep" /></span>
                    <div className="flex flex-col">
                      <span className="font-semibold">{say(x.design?.title) || say(e.title) || t('Registration', 'নিবন্ধন')}</span>
                      <span className="text-[0.85rem] text-soft">#{x.code.slice(0, 6)}</span>
                    </div>
                  </div>
                </td>
                <td className="border-b border-line/70 px-4 py-3 align-middle">
                  <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[0.82rem] font-semibold ${x.on ? 'bg-green-wash text-green' : 'bg-ground text-soft'}`}>
                    {x.on ? t('Published', 'প্রকাশিত') : t('Draft', 'খসড়া')}
                  </span>
                </td>
                <td className="border-b border-line/70 px-4 py-3 align-middle tabular-nums">{(x.design ?? fromAsk(x.ask, e.fields)).items.filter(y => y.kind !== 'note').length}</td>
                <td className="border-b border-line/70 px-4 py-3 align-middle">
                  <span className="tabular-nums">{x.count}</span>
                </td>
                <td className="border-b border-line/70 px-4 py-3 align-middle text-[0.9rem] text-soft max-sm:hidden">{x.made ? new Date(x.made).toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}</td>
                <td className="border-b border-line/70 px-4 py-3 align-middle">
                  <div className="flex justify-end gap-2">
                    {x.on && <button className="btn btn-sm" onClick={() => { setF(x); setD(x.design ?? fromAsk(x.ask, e.fields)); setShowShare(true); }}><Icon name="share" size={14} />{t('Share', 'শেয়ার')}</button>}
                    <button className="btn btn-sm" onClick={() => openEditor(x)}><Icon name="edit" size={14} />{t('Edit', 'সম্পাদনা')}</button>
                    <button className="btn btn-sm" onClick={() => { openEditor(x); setTimeout(() => setRightTab('settings'), 50); }}><Icon name="settings" size={14} />{t('Settings', 'সেটিংস')}</button>
                    <button className="btn btn-sm btn-red" disabled={busy} onClick={() => remove(x)}><Icon name="trash" size={14} />{t('Delete', 'মুছুন')}</button>
                  </div>
                </td>
              </tr>)}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty art="people" title={t('No registration form yet', 'এখনো কোনো নিবন্ধন ফর্ম নেই')}>
          <p className="max-w-prose">{t('Create a registration form so people can sign up for this event online.', 'অনলাইনে নিবন্ধনের জন্য একটি ফর্ম তৈরি করুন।')}</p>
          <button className="btn btn-main mt-3" onClick={() => setShowTemplate(true)}><Icon name="plus" />{t('New form', 'নতুন ফর্ম')}</button>
        </Empty>
      )}

      {/* Template picker modal */}
      {showTemplate && (
        <Dialog title={t('Create a new form', 'নতুন ফর্ম তৈরি করুন')} sub={t('Choose a template to get started. You can customise every field afterwards.', 'শুরু করতে একটি টেমপ্লেট বেছে নিন। পরে সব ফিল্ড পরিবর্তন করতে পারবেন।')} size="l" onClose={() => setShowTemplate(false)}>
          <TemplatePicker onPick={start} />
        </Dialog>
      )}

      {/* Share modal (list view) */}
      {showShare && f && (
        <Dialog title={t('Share form', 'ফর্ম শেয়ার')} size="m" onClose={() => setShowShare(false)}>
          <ShareContent f={f} d={d} open={on => store(on)} busy={busy} />
        </Dialog>
      )}
    </main>
  );
}

// ===================== TEMPLATE PICKER =====================

function TemplatePicker({ onPick }: { onPick: (d: FormDesign) => void }) {
  const { t, say } = useApp();
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {TEMPLATES.map(x => (
        <li key={x.id} className="flex flex-col overflow-hidden rounded-xl border border-edge bg-white transition-colors hover:border-blue">
          <div className="flex flex-1 items-start gap-3.5 p-4">
            <span aria-hidden className="flex h-16 w-14 shrink-0 flex-col overflow-hidden rounded-lg border border-line bg-white">
              <span className="h-4 shrink-0" style={{ background: x.design.color || 'var(--ocean)' }} />
              <span className="flex flex-col gap-0.5 p-1.5">{x.design.items.slice(0, 5).map(i => <span key={i.key} className={`h-1 rounded-sm bg-line ${i.kind === 'choice' ? 'w-2/3' : ''}`} />)}</span>
            </span>
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className="font-semibold">{say(x.name)}</span>
              <span className="text-[0.88rem] text-soft">{say(x.about)}</span>
              <span className="mt-1 text-[0.78rem] text-soft/70">{x.design.items.filter(i => i.kind !== 'note').length} {t('fields', 'ফিল্ড')}</span>
            </span>
          </div>
          <div className="border-t border-line bg-ground/50 px-4 py-2.5">
            <button type="button" className="btn btn-sm btn-main w-full" onClick={() => onPick(x.design)}>{t('Use this template', 'এই টেমপ্লেট ব্যবহার করুন')}</button>
          </div>
        </li>
      ))}
    </ul>
  );
}

// ===================== FIELD TYPE ICON =====================

function FieldTypeIcon({ kind, core, fieldKey }: { kind: FormKind; core: boolean; fieldKey: string }) {
  if (core) {
    if (fieldKey === 'email') return <Icon size={13} d="M3.5 5h13v10.5h-13zM3.8 5.4l6.2 5 6.2-5" />;
    if (fieldKey === 'mobile') return <Icon size={13} d="M7 2.5h6a1.5 1.5 0 0 1 1.5 1.5v12a1.5 1.5 0 0 1-1.5 1.5H7a1.5 1.5 0 0 1-1.5-1.5V4A1.5 1.5 0 0 1 7 2.5zM9.5 15h1" />;
  }
  switch (kind) {
    case 'text': return <span className="text-[0.65rem] font-bold">T</span>;
    case 'long': return <Icon size={13} d="M3 5h14M3 10h10M3 15h12" />;
    case 'number': return <span className="text-[0.65rem] font-bold">#</span>;
    case 'date': return <Icon name="calendar" size={13} />;
    case 'choice': return <Icon size={13} d="M5 7.5l5 5 5-5" />;
    case 'many': return <Icon size={13} d="M3 5h2v2H3zM3 9h2v2H3zM3 13h2v2H3zM8 6h9M8 10h9M8 14h9" />;
    case 'tick': return <Icon name="check" size={13} />;
    case 'note': return <span className="text-[0.65rem] font-bold">H</span>;
    default: return <span className="text-[0.65rem] font-bold">T</span>;
  }
}

// ===================== FIELD SETTINGS PANEL (right sidebar) =====================

function FieldSettingsPanel({ item: x, put, kinds, index, total, columns, onRemove }: { item: FormItem; put: (p: Partial<FormItem>) => void; kinds: Record<FormKind, string>; index: number; total: number; columns: number; onRemove?: () => void }) {
  const { t, say } = useApp(), e = useEvent().event.data;
  const core = isCore(x.key), fixed = ALWAYS.includes(x.key);

  return (
    <div className="flex flex-col gap-5">
      {/* Header */}
      <div className="flex items-center gap-3 border-b border-line pb-4">
        <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-blue-tint text-blue-deep"><FieldTypeIcon kind={x.kind} core={core} fieldKey={x.key} /></span>
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="text-[0.95rem] font-bold leading-snug">{kinds[x.kind]}</span>
          <span className="text-[0.82rem] text-soft">{t(`Field ${index + 1} of ${total}`, `ফিল্ড ${index + 1}/${total}`)}</span>
        </div>
        {onRemove && <button type="button" className="act act-red" title={t('Remove field', 'ফিল্ড মুছুন')} onClick={onRemove}><Icon name="trash" size={18} /></button>}
      </div>

      {/* BASICS */}
      <div className="flex flex-col gap-4">
        <p className="text-[0.78rem] font-bold uppercase tracking-widest text-soft">{t('Basics', 'মৌলিক')}</p>
        {!core && <Select label={t('Type', 'ধরন')} value={x.kind} options={KINDS.map(k => ({ value: k, label: kinds[k] }))} onChange={k => put({ kind: k as FormKind, ...(k === 'note' ? { must: false } : {}) })} />}
        <BiField label={x.kind === 'note' ? t('Heading', 'শিরোনাম') : t('Question (label)', 'প্রশ্ন (লেবেল)')} value={x.label} placeholder={say(e.fields.find(f => f.key === x.key)?.label)} onChange={label => put({ label })} />
        <div className="flex flex-col gap-1.5">
          <span className="text-[0.84rem] font-medium text-soft">{t('Name', 'নাম')}</span>
          <span className="rounded-lg border border-line bg-ground/60 px-3 py-2 font-mono text-[0.88rem] text-ink/70">{x.key}</span>
          <p className="text-[0.78rem] leading-snug text-soft">{t('Saved and exported under this name; the page sends it as', 'এই নামে সংরক্ষণ ও রপ্তানি হয়, পেজটি পাঠায়')} <code className="rounded bg-ground px-1 py-px text-[0.76rem]">f.{x.key}</code>. {t("It's live, so changing it starts a new column in exports.", 'এটি লাইভ, তাই পরিবর্তন করলে এক্সপোর্টে নতুন কলাম শুরু হবে।')}</p>
        </div>
      </div>

      {/* Options for choice/many */}
      {hasOptions(x.kind) && (
        <div className="flex flex-col gap-3.5 border-t border-line pt-4">
          <p className="text-[0.78rem] font-bold uppercase tracking-widest text-soft">{t('Choices', 'বিকল্প')}</p>
          <Options value={x.options} onChange={options => put({ options })} />
        </div>
      )}

      {/* WIDTH */}
      {columns > 1 && x.kind !== 'note' && (
        <div className="flex flex-col gap-4 border-t border-line pt-4">
          <p className="text-[0.78rem] font-bold uppercase tracking-widest text-soft">{t('Layout', 'বিন্যাস')}</p>
          <Select label={t('Width in columns', 'কলামে প্রস্থ')} value={String(x.cols ? Math.min(x.cols, columns) : '')} onChange={v => put({ cols: Number(v) || undefined })}
            options={[{ value: '', label: t('Automatic', 'স্বয়ংক্রিয়') }, ...Array.from({ length: columns }, (_, i) => ({ value: String(i + 1), label: i + 1 === columns ? t(`${i + 1} (full width)`, `${i + 1} (পুরো প্রস্থ)`) : String(i + 1) }))]} />
        </div>
      )}

      {/* ANSWER */}
      <div className="flex flex-col gap-4 border-t border-line pt-4">
        <p className="text-[0.78rem] font-bold uppercase tracking-widest text-soft">{t('Answer', 'উত্তর')}</p>
        {x.kind !== 'note' && !fixed && x.key !== 'persons' && (
          <Tick label={t('Required', 'আবশ্যক')} hint={t('The visitor must answer before sending.', 'পাঠানোর আগে উত্তর দিতে হবে।')} checked={x.must} onChange={must => put({ must })} />
        )}
        {fixed && <p className="rounded-lg bg-ground/60 px-3 py-2 text-[0.84rem] text-soft">{t('This field is always required.', 'এই ফিল্ডটি সর্বদা আবশ্যক।')}</p>}
        <BiField label={t('Help text', 'সহায়ক লেখা')} hint={t('Shown under the question.', 'প্রশ্নের নিচে দেখানো হয়।')} value={x.hint} onChange={hint => put({ hint })} />
      </div>
    </div>
  );
}

// ===================== SETTINGS PANEL (right sidebar) =====================

function SettingsPanel({ d, edit }: { d: FormDesign; edit: (x: Partial<FormDesign>) => void }) {
  const { t } = useApp(), { event, change } = useEvent(), e = event.data;
  return (
    <div className="flex flex-col gap-5">
      {/* Design */}
      <div className="flex flex-col gap-4">
        <p className="text-[0.78rem] font-bold uppercase tracking-widest text-soft">{t('Design', 'ডিজাইন')}</p>
        <Field label={t('Colour', 'রং')}>{() => <div className="flex flex-wrap gap-2">{COLOURS.map((c, i) => <button key={c} type="button" aria-pressed={d.color === c} aria-label={c ? t(`Colour ${i}`, `রং ${i}`) : t('Colour of the website', 'ওয়েবসাইটের রং')} className={`size-8 rounded-full ring-offset-1 ${d.color === c ? 'ring-2 ring-blue' : 'ring-1 ring-black/10'}`} style={{ background: c || 'var(--ocean)' }} onClick={() => edit({ color: c })} />)}</div>}</Field>
        <Select label={t('Columns in each row', 'প্রতি সারিতে কলাম')} value={String(columnsOf(d))} onChange={v => edit({ columns: Number(v) })} options={[1, 2, 3, 4].map(n => ({ value: String(n), label: n === 1 ? t('1 column', '১ কলাম') : t(`${n} columns`, `${'০১২৩৪'[n]} কলাম`) }))} />
        <p className="hint -mt-2">{t('Tablets show two at most, phones one. The width of one field is set under Field.', 'ট্যাবলেটে সর্বোচ্চ দুটি, ফোনে একটি দেখায়। একটি ফিল্ডের প্রস্থ ফিল্ড ট্যাবে ঠিক করা যায়।')}</p>
        <BiField label={t('Heading', 'শিরোনাম')} value={d.title} placeholder={t('Your details', 'আপনার তথ্য')} onChange={title => edit({ title })} />
        <BiField label={t('Text above fields', 'ফিল্ডের ওপরের লেখা')} lines={2} value={d.intro} onChange={intro => edit({ intro })} />
        <BiField label={t('Button text', 'বোতামের লেখা')} value={d.button} placeholder={t('Register', 'নিবন্ধন করুন')} onChange={button => edit({ button })} />
      </div>

      {/* After sending */}
      <div className="flex flex-col gap-4 border-t border-line pt-4">
        <p className="text-[0.78rem] font-bold uppercase tracking-widest text-soft">{t('After sending', 'পাঠানোর পর')}</p>
        <BiField label={t('Success message', 'সফল বার্তা')} value={d.thanks} placeholder={t('Thank you. Your registration has been received.', 'ধন্যবাদ। আপনার নিবন্ধন গৃহীত হয়েছে।')} onChange={thanks => edit({ thanks })} />
        <BiField label={t('More text', 'আরো লেখা')} lines={2} value={d.after} onChange={after => edit({ after })} />
      </div>

      {/* Payment */}
      <div id="form-payment" className="flex scroll-mt-4 flex-col gap-4 border-t border-line pt-4">
        <p className="text-[0.78rem] font-bold uppercase tracking-widest text-soft">{t('Payment', 'পেমেন্ট')}</p>
        <Tick label={t('Collect payment with this form', 'এই ফর্মে পেমেন্ট নিন')} hint={t('Turn this off when this form needs no payment. Then it shows no fee and asks for nothing.', 'এই ফর্মে পেমেন্ট না লাগলে বন্ধ করুন। তখন ফি দেখাবে না, কিছু চাওয়াও হবে না।')} checked={d.pay} onChange={pay => edit({ pay })} />
        {d.pay && <>
          <p className="hint rounded-lg bg-blue-wash px-3 py-2">{t('The fee and the methods belong to the event: they are saved at once and are the same in all its forms.', 'ফি ও মাধ্যমগুলো অনুষ্ঠানের: সঙ্গে সঙ্গে সংরক্ষণ হয় এবং সব ফর্মে একই থাকে।')}</p>
          <FeeField fee={e.fee} send={fee => change({ fee })} />
          <PaymentMethodsForm value={e} send={change} />
        </>}
      </div>

      {/* Rules */}
      <div className="flex flex-col gap-4 border-t border-line pt-4">
        <p className="text-[0.78rem] font-bold uppercase tracking-widest text-soft">{t('Rules', 'নিয়ম')}</p>
        <TextField label={t('Last day to register', 'নিবন্ধনের শেষ দিন')} type="date" min={today()} value={d.until} onChange={until => edit({ until })} hint={t('Empty: until the day of the event.', 'ফাঁকা রাখলে: অনুষ্ঠানের দিন পর্যন্ত।')} />
        <TextField label={t('Most registrations', 'সর্বোচ্চ নিবন্ধন')} inputMode="numeric" value={d.most ? String(d.most) : ''} placeholder={t('No limit', 'সীমা নেই')} onChange={x => edit({ most: Math.min(5000, Number(toLatinDigits(x).replace(/\D/g, '')) || 0) })} hint={t('The form closes by itself when it is reached.', 'সংখ্যা পূর্ণ হলে ফর্ম নিজে থেকে বন্ধ হয়।')} />
        <Tick label={t('I check each registration first', 'প্রতিটি নিবন্ধন আগে আমি দেখব')} hint={t('New people come as "Not participating".', 'নতুন নাম "অংশ নিচ্ছেন না" হিসেবে আসবে।')} checked={d.check} onChange={check => edit({ check })} />
        <Tick label={t('Offer to register another person', 'আরেকজনের নিবন্ধনের সুযোগ দিন')} checked={d.again} onChange={again => edit({ again })} />
      </div>
    </div>
  );
}

function FeeField({ fee, send }: { fee: number; send: (fee: number) => Promise<unknown> }) {
  const { t } = useApp(), [v, set] = useAutosave(String(fee || ''), x => send(Number(x) || 0));
  return <TextField label={t('Fee per person (৳)', 'জনপ্রতি ফি (৳)')} inputMode="numeric" value={v} placeholder={t('Free', 'ফ্রি')} onChange={x => set(toLatinDigits(x).replace(/\D/g, '').slice(0, 7))} />;
}

/** The payment part of the form, as a card under the fields: what is asked, or what is still missing for it. */
function PayCard({ d, open }: { d: FormDesign; open: () => void }) {
  const { t, say } = useApp(), e = useEvent().event.data, ways = waysOf(e), missing = unfinished(e), ready = d.pay && e.fee > 0 && ways.length > 0 && !missing.length;
  return (
    <div className={`flex flex-wrap items-center gap-3 rounded-xl border bg-white px-4 py-3 ${ready || !d.pay ? 'border-line' : 'border-amber'}`}>
      <Icon name="wallet" size={18} className={ready || !d.pay ? 'text-soft' : 'text-amber'} />
      <span className="flex min-w-0 flex-[1_1_14rem] flex-col">
        <span className="font-semibold">{t('Payment', 'পেমেন্ট')}</span>
        <span className="hint">{!d.pay ? t('Turned off for this form.', 'এই ফর্মে বন্ধ আছে।') : !e.fee ? t('No fee yet, so nothing is asked.', 'ফি দেওয়া হয়নি, তাই কিছু চাওয়া হবে না।') : !ways.length ? t(`Only the total (৳${e.fee} per person) is shown. Add a payment method to also collect the transaction ID and receipt.`, 'শুধু মোট টাকা দেখানো হচ্ছে। লেনদেন আইডি ও রসিদ নিতে একটি পেমেন্ট মাধ্যম যোগ করুন।') : missing.length ? t(`Works already, but members cannot see where to send the money. Add the number or account for: ${missing.map(w => say(w.name)).join(', ')}.`, `চালু আছে, কিন্তু কোথায় টাকা পাঠাতে হবে তা সদস্যরা দেখছেন না। নম্বর বা অ্যাকাউন্ট লিখুন: ${missing.map(w => say(w.name)).join(', ')}।`) : t(`৳${e.fee} per person: ${ways.map(w => say(w.name)).join(', ')}. Asks for the amount, transaction ID and receipt.`, `জনপ্রতি ৳${e.fee}: ${ways.map(w => say(w.name)).join(', ')}। পরিমাণ, লেনদেন আইডি ও রসিদ চাওয়া হবে।`)}</span>
      </span>
      <button type="button" className={`btn btn-sm max-lg:hidden ${ready || !d.pay ? '' : 'btn-main'}`} onClick={open}>{ready || !d.pay ? t('Change', 'বদলান') : t('Set up payment', 'পেমেন্ট ঠিক করুন')}</button>
    </div>
  );
}

// ===================== SHARE CONTENT =====================

function ShareContent({ f, d, open, busy }: { f: RegFormType; d: FormDesign | null; open: (on: boolean) => unknown; busy: boolean }) {
  const { t, say, lang, note } = useApp(), { event, settings, short } = useEvent(), e = event.data, origin = useOrigin(), site = settings.publicUrl || origin, here = f.on && f.code ? wish(site, e, 'r', f.code, lang) : null, state = useShared(here ? [here] : []), link = here ? short.of(here.long) : '';
  const words = () => {
    const dp = dateParts(e.date), tt = e.time ? timeText(e.time) : null;
    const lines: string[] = [];
    // Organisation name as header
    const org = say(e.org);
    if (org) lines.push(`*${org}*`, '');
    // Event title
    lines.push(`*${say(e.title)}*`);
    // Date and time line
    const dateTime = [sayIn(dp?.full, lang), tt ? sayIn(tt, lang) : ''].filter(Boolean).join(lang === 'bn' ? ', ' : ' at ');
    if (dateTime) lines.push(`${t('Date:', 'তারিখ:')} ${dateTime}`);
    // Venue
    const venue = say(e.venue);
    if (venue) lines.push(`${t('Venue:', 'স্থান:')} ${venue}`);
    // Deadline if set
    const design = d ?? f.design;
    if (design?.until) { const udp = dateParts(design.until); if (udp) lines.push(`${t('Deadline:', 'শেষ তারিখ:')} ${sayIn(udp.plain, lang)}`); }
    // Registration link
    lines.push('', `${t('Register now:', 'এখনই নিবন্ধন করুন:')}`, link);
    return lines.join('\n').replace(/\u00a0/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
  };
  const copy = async (text: string, done: string) => { await navigator.clipboard.writeText(text); note(done); };
  return (
    <div className="flex flex-col gap-4">
      <fieldset disabled={busy}><Tick label={t('Registration is open', 'নিবন্ধন খোলা')} hint={t('Saves the form and makes its link work. It closes by itself when the event is over.', 'ফর্ম সংরক্ষণ করে লিংক চালু করে। অনুষ্ঠান শেষ হলে নিজে থেকেই বন্ধ হয়।')} checked={f.on} onChange={open} /></fieldset>
      {link && (
        <>
          <div className="flex items-center gap-2"><input className="input" readOnly value={link} aria-label={t('Link', 'লিংক')} onFocus={x => x.target.select()} /><IconButton icon="copy" tone="soft" label={t('Copy link', 'লিংক কপি')} onClick={() => copy(link, t('Link copied', 'লিংক কপি হয়েছে'))} /></div>
          <SharedNote of={state} />
          {/* Message preview */}
          <div className="rounded-xl border border-line bg-ground px-4 py-3">
            <p className="mb-1.5 text-[0.78rem] font-semibold uppercase tracking-wider text-soft">{t('Message preview', 'বার্তার পূর্বরূপ')}</p>
            <pre className="whitespace-pre-wrap text-[0.88rem] leading-relaxed">{words()}</pre>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={state.waiting} className="btn btn-main" onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(words())}`, '_blank', 'noopener')}><Icon name="whatsapp" />{t('Send on WhatsApp', 'হোয়াটসঅ্যাপে পাঠান')}</button>
            <button type="button" className="btn" onClick={() => copy(words(), t('Message copied', 'বার্তা কপি হয়েছে'))}><Icon name="copy" />{t('Copy the message', 'বার্তা কপি করুন')}</button>
            <a className="btn" href={pathOf(e, 'r', f.code, origin)} target="_blank" rel="noreferrer"><Icon name="view" />{t('See the form', 'ফর্মটি দেখুন')}</a>
          </div>
          {/\/\/(localhost|127\.|192\.168\.|10\.)/.test(link) && <p className="hint">{t('The link works for others once the site is online.', 'সাইট অনলাইনে গেলে লিংকটি অন্যদের জন্য কাজ করবে।')}</p>}
        </>
      )}
    </div>
  );
}

// ===================== ADD FIELD MODAL =====================

function AddFieldModal({ full, left, inForm, onAdd, onClose }: { full: boolean; left: Detail[]; inForm: Set<string>; onAdd: (x: FormItem) => void; onClose: () => void }) {
  const { t, say } = useApp();
  const uid = autoKey;
  const F = ({ icon, label, desc, disabled, onClick }: { icon: React.ReactNode; label: string; desc: string; disabled?: boolean; onClick: () => void }) => (
    <button type="button" disabled={full || disabled} className="flex items-center gap-2.5 rounded-lg border border-line px-3 py-2 text-left transition-colors hover:border-blue hover:bg-blue-wash disabled:opacity-40" onClick={onClick}>
      <span className="grid size-8 shrink-0 place-items-center rounded-lg border border-line bg-white text-soft">{icon}</span>
      <span className="flex min-w-0 flex-col"><span className="text-[0.84rem] font-semibold leading-snug">{label}</span><span className="text-[0.72rem] leading-snug text-soft">{desc}</span></span>
    </button>
  );
  return (
    <Dialog title={t('Add a field', 'ফিল্ড যোগ করুন')} sub={t('It goes below the selected field, or at the end of the form.', 'নির্বাচিত ফিল্ডের নিচে বা ফর্মের শেষে যোগ হবে।')} size="m" onClose={onClose}>
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <p className="text-[0.7rem] font-semibold uppercase tracking-wider text-soft">{t('Text and numbers', 'লেখা ও সংখ্যা')}</p>
          <div className="grid gap-1.5 sm:grid-cols-2">
            <F icon={<span className="text-[0.75rem] font-bold">T</span>} label={t('Short text', 'ছোট লেখা')} desc={t('One line, such as a name or a company.', 'এক লাইন, যেমন নাম বা প্রতিষ্ঠান।')} onClick={() => onAdd(item(uid(), { kind: 'text' }))} />
            <F icon={<Icon size={15} d="M3 5h14M3 10h10M3 15h12" />} label={t('Long text', 'বড় লেখা')} desc={t('Several lines, such as a message.', 'একাধিক লাইন, যেমন বার্তা।')} onClick={() => onAdd(item(uid(), { kind: 'long' }))} />
            <F icon={<span className="text-[0.75rem] font-bold">@</span>} label={t('Email', 'ইমেইল')} desc={t('An email address. The first one gets the auto-reply.', 'ইমেইল ঠিকানা।')} disabled={inForm.has('email')} onClick={() => onAdd(item('email', { kind: 'text', must: true }))} />
            <F icon={<Icon size={15} d="M7 2.5h6a1.5 1.5 0 0 1 1.5 1.5v12a1.5 1.5 0 0 1-1.5 1.5H7a1.5 1.5 0 0 1-1.5-1.5V4A1.5 1.5 0 0 1 7 2.5zM9.5 15h1" />} label={t('Phone', 'ফোন')} desc={t('A phone number: digits, spaces and +.', 'ফোন নম্বর।')} onClick={() => onAdd(item(uid(), { kind: 'text', label: { en: 'Phone', bn: 'ফোন' } }))} />
            <F icon={<span className="text-[0.75rem] font-bold">#</span>} label={t('Number', 'সংখ্যা')} desc={t('A whole or decimal number, with optional limits.', 'পূর্ণ বা দশমিক সংখ্যা।')} onClick={() => onAdd(item(uid(), { kind: 'number' }))} />
            <F icon={<Icon size={15} d="M8 12l4-4M6.5 9.5l-1 1a2.1 2.1 0 0 0 3 3l1-1M11.5 10.5l1-1a2.1 2.1 0 0 0-3-3l-1 1" />} label={t('Website link', 'ওয়েবসাইট লিংক')} desc={t('A full https:// link.', 'সম্পূর্ণ https:// লিংক।')} onClick={() => onAdd(item(uid(), { kind: 'text', label: { en: 'Website link', bn: 'ওয়েবসাইট লিংক' }, hint: { en: "We don't accept file uploads. Share a link instead.", bn: 'ফাইল আপলোড গ্রহণ করা হয় না। পরিবর্তে লিংক দিন।' } }))} />
            <F icon={<Icon name="calendar" size={15} />} label={t('Date', 'তারিখ')} desc={t('A day picked from a calendar.', 'ক্যালেন্ডার থেকে একটি দিন।')} onClick={() => onAdd(item(uid(), { kind: 'date' }))} />
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <p className="text-[0.7rem] font-semibold uppercase tracking-wider text-soft">{t('Choices', 'বাছাই')}</p>
          <div className="grid gap-1.5 sm:grid-cols-2">
            <F icon={<Icon size={15} d="M5 7.5l5 5 5-5" />} label={t('Dropdown', 'ড্রপডাউন')} desc={t('Pick one option from a list.', 'তালিকা থেকে একটি বিকল্প।')} onClick={() => onAdd(item(uid(), { kind: 'choice' }))} />
            <F icon={<Icon size={15} d="M10 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM10 7a3 3 0 1 0 0 6 3 3 0 0 0 0-6z" />} label={t('Single choice', 'একটি বাছাই')} desc={t('Pick one option, all shown.', 'সব দেখিয়ে একটি বাছাই।')} onClick={() => onAdd(item(uid(), { kind: 'choice' }))} />
            <F icon={<Icon size={15} d="M3 5h2v2H3zM3 9h2v2H3zM3 13h2v2H3zM8 6h9M8 10h9M8 14h9" />} label={t('Multiple choice', 'একাধিক বাছাই')} desc={t('Tick any number of options.', 'যেকোনো সংখ্যক বিকল্প।')} onClick={() => onAdd(item(uid(), { kind: 'many' }))} />
            <F icon={<Icon name="check" size={15} />} label={t('Checkbox', 'চেকবক্স')} desc={t("One yes / no box, such as 'Send me updates'.", "একটি হ্যাঁ/না বাক্স।")} onClick={() => onAdd(item(uid(), { kind: 'tick' }))} />
            <F icon={<Icon size={15} d="M10 2.5l5.5 2v4.5c0 3.5-2.5 6-5.5 7.5-3-1.5-5.5-4-5.5-7.5V4.5z" />} label={t('Consent', 'সম্মতি')} desc={t('The required privacy agreement box.', 'বাধ্যতামূলক গোপনীয়তা চুক্তি।')} onClick={() => onAdd(item(uid(), { kind: 'tick', must: true, label: { en: 'I agree to the privacy policy', bn: 'আমি গোপনীয়তা নীতিতে সম্মত' } }))} />
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <p className="text-[0.7rem] font-semibold uppercase tracking-wider text-soft">{t('Layout', 'বিন্যাস')}</p>
          <div className="grid gap-1.5 sm:grid-cols-2">
            <F icon={<span className="text-[0.75rem] font-bold">H</span>} label={t('Heading', 'শিরোনাম')} desc={t('A title between groups of questions.', 'প্রশ্নের গোষ্ঠীর মধ্যে শিরোনাম।')} onClick={() => onAdd(item(uid(), { kind: 'note' }))} />
            <F icon={<Icon size={15} d="M4 4h2v12H4zM9 4h7M9 8h5M9 12h7M9 16h4" />} label={t('Text', 'টেক্সট')} desc={t('A note or instructions; not a question.', 'নোট বা নির্দেশনা; প্রশ্ন নয়।')} onClick={() => onAdd(item(uid(), { kind: 'note', label: { en: '', bn: '' }, hint: { en: 'Instructions here', bn: 'নির্দেশনা এখানে' } }))} />
          </div>
        </div>
        {left.length > 0 && (
          <div className="flex flex-col gap-1.5 border-t border-line pt-3">
            <p className="text-[0.7rem] font-semibold uppercase tracking-wider text-soft">{t('From people list', 'তালিকা থেকে')}</p>
            <div className="flex flex-wrap gap-1.5">{left.map(x => <button key={x.key} type="button" className="chip" disabled={full} onClick={() => onAdd(item(x.key))}><Icon name="plus" size={12} />{say(x.label)}</button>)}</div>
          </div>
        )}
      </div>
    </Dialog>
  );
}

// ===================== OPTIONS EDITOR =====================

function Options({ value, onChange }: { value: FormItem['options']; onChange: (o: FormItem['options']) => void }) {
  const { t, lang } = useApp(), [text, setText] = useState(() => value.map(o => optionText(o, lang)).join('\n')), known = useRef(new Map(value.map(o => [optionText(o, lang), o])));
  const type = (s: string) => { setText(s); onChange([...new Set(s.split('\n').map(x => x.replace(/,/g, ' ').replace(/\s+/g, ' ').trim()).filter(Boolean))].map(x => known.current.get(x) ?? { ...bi(), [langOfText(x, lang)]: x })); };
  return <TextField label={t('Choices, one in each line', 'বিকল্প, প্রতি লাইনে একটি')} lines={Math.min(10, Math.max(4, value.length + 1))} value={text} onChange={type} />;
}

// ===================== HELPERS =====================

const useKindsMap = (): Record<FormKind, string> => {
  const { t } = useApp();
  return { text: t('Short text', 'ছোট লেখা'), long: t('Long text', 'বড় লেখা'), number: t('Number', 'সংখ্যা'), date: t('Date', 'তারিখ'), choice: t('Dropdown', 'ড্রপডাউন'), many: t('Multiple choice', 'একাধিক বাছাই'), tick: t('Checkbox', 'চেকবক্স'), note: t('Heading', 'শিরোনাম') };
};
