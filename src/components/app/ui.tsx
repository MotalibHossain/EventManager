import { Link } from '@/client/router';
import { useSite } from '@/client/site';
import { drawn } from '@/lib/site';
import { inUnit, limits, numberIn, toMm, type Unit } from '@/lib/measure';
import { digits, langOfText, typedOver } from '@/lib/text';
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import type { Bi, Lang } from '@/cards/types';
import { useApp, useAutosave } from './app';
import { Icon } from './icons';

export { Icon };

/** The way back to the page above this one. */
export const Back = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <Link href={href} className="-ml-1.5 flex min-h-7 w-fit items-center gap-1.5 rounded-lg px-1.5 text-[0.92rem] font-semibold text-blue hover:text-blue-deep hover:underline"><Icon name="back" size={16} />{children}</Link>
);

export function Field({ label, hint, children, className = '', side }: { label: string; hint?: React.ReactNode; children: (id: string) => React.ReactNode; className?: string; /** At the right end of the label. */ side?: React.ReactNode }) {
  const id = useId();
  return (
    <div className={`flex min-w-0 flex-col gap-[0.35rem] ${className}`}>
      {side ? <div className="flex items-baseline justify-between gap-3"><label htmlFor={id} className="label">{label}</label>{side}</div> : <label htmlFor={id} className="label">{label}</label>}
      {children(id)}
      {hint && <p className="hint">{hint}</p>}
    </div>
  );
}

type TextProps = { label: string; value: string; onChange: (v: string) => void; hint?: React.ReactNode; type?: string; className?: string; lines?: number } & Pick<React.InputHTMLAttributes<HTMLInputElement>, 'placeholder' | 'required' | 'autoFocus' | 'autoComplete' | 'inputMode' | 'min' | 'max' | 'step' | 'onBlur'>;

export function TextField({ label, value, onChange, hint, className, lines, type = 'text', ...rest }: TextProps) {
  return (
    <Field label={label} hint={hint} className={className}>
      {id => lines
        ? <textarea id={id} className="input" rows={lines} value={value} onChange={e => onChange(e.target.value)} placeholder={rest.placeholder} />
        : <input id={id} type={type} className="input" value={value} onChange={e => onChange(e.target.value)} {...rest} />}
    </Field>
  );
}

const NAME = { en: 'English', bn: 'বাংলা' };
/**
 * One text in one box. Its letters say which language it is written in, so nobody has to choose. Where the text exists in the
 * other language too, that one stands under the box in one quiet line and is changed with a click.
 */
export function BiField({ label, value, onChange, hint, lines, list, placeholder, autoFocus, className }: { label: string; value: Bi; onChange: (v: Bi) => void; hint?: React.ReactNode; lines?: number; /** Texts to finish typing with. Each brings its other language along. */ list?: Bi[]; placeholder?: string; autoFocus?: boolean; className?: string }) {
  const { lang } = useApp(), [at, setAt] = useState<Lang>(value[lang] || !(value.en || value.bn) ? lang : value.en ? 'en' : 'bn'), brought = useRef(false), box = useRef<HTMLInputElement & HTMLTextAreaElement>(null), other = at === 'en' ? 'bn' : 'en';
  const type = (text: string) => {
    const known = list?.find(x => text && (x.en === text || x.bn === text)), to = langOfText(text, at);
    setAt(to);
    // The other language belonged to the text from the list, so it goes when that text is changed.
    onChange(known ?? { ...(to === at && !brought.current ? value : { en: '', bn: '' }), [to]: text }); brought.current = Boolean(known);
  };
  const Tag = lines ? 'textarea' : 'input';
  return (
    <Field label={label} hint={hint} className={className}>
      {id => (
        <>
          <Tag ref={box} id={id} lang={at} className="input" rows={lines} value={value[at]} placeholder={placeholder} autoFocus={autoFocus} autoComplete="off" list={list?.length ? `${id}-list` : undefined} onChange={(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => type(e.target.value)} />
          {list && list.length > 0 && <datalist id={`${id}-list`}>{list.filter(x => x[lang]).map(x => <option key={x[lang]} value={x[lang]} />)}</datalist>}
          {value[other] && value[at] && <button type="button" lang={other} className="hint truncate text-left hover:text-ink hover:underline" onClick={() => { brought.current = false; setAt(other); box.current?.focus(); }}>{NAME[other]}: {value[other]}</button>}
        </>
      )}
    </Field>
  );
}

/** The same two fields, saving themselves. */
export const AutoText = ({ value, send, ...rest }: Omit<TextProps, 'onChange'> & { send: (v: string) => Promise<unknown> }) => {
  const [v, set, flush] = useAutosave(value, send);
  return <TextField {...rest} value={v} onChange={set} onBlur={flush} />;
};
export const AutoBi = ({ value, send, ...rest }: Omit<React.ComponentProps<typeof BiField>, 'onChange'> & { send: (v: Bi) => Promise<unknown> }) => {
  const [v, set, flush] = useAutosave(value, send);
  return <div onBlur={flush}><BiField {...rest} value={v} onChange={set} /></div>;
};

// ---- Facts: one in each row, changed where it stands and saved by itself ----

/** A row with a name on the left and anything on the right. */
export const Fact = ({ label, children, hint, htmlFor }: { label: React.ReactNode; children: React.ReactNode; hint?: React.ReactNode; htmlFor?: string }) => (
  <div className="fact">{htmlFor ? <label htmlFor={htmlFor}>{label}</label> : <span>{label}</span>}<div className="min-w-0">{children}{hint && <p className="hint px-[0.6rem] pb-1">{hint}</p>}</div></div>
);
type FactProps = { label: string; hint?: React.ReactNode; placeholder?: string } & Pick<React.InputHTMLAttributes<HTMLInputElement>, 'type' | 'inputMode' | 'min'>;
export function TextFact({ label, value, send, hint, ...rest }: FactProps & { value: string; send: (v: string) => Promise<unknown> }) {
  const [v, set, flush] = useAutosave(value, send), id = useId();
  return <Fact label={label} hint={hint} htmlFor={id}><input id={id} className="quiet" value={v} onChange={e => set(e.target.value)} onBlur={flush} autoComplete="off" {...rest} /></Fact>;
}
/** The names of the two columns, above facts that are written in both languages. */
export function Columns({ className = 'bi-head' }: { className?: string }) {
  const { langs } = useSite();
  return langs.length > 1 ? <div className={className} aria-hidden="true"><span lang="en">English</span><span lang="bn">বাংলা</span></div> : null;
}
/** The boxes of one text: both languages beside each other, or only the one that the website uses. */
export function BiLines({ label, value, onChange, onBlur, className = '', placeholder }: { label: string; value: Bi; onChange: (v: Bi) => void; onBlur?: () => void; className?: string; placeholder?: string | Bi }) {
  const { langs } = useSite(), { t } = useApp(), only = langs.length < 2 && langs[0];
  if (only) return <Line className={className} label={label} value={value[only] || value.en || value.bn} placeholder={typeof placeholder === 'object' ? placeholder[only] : placeholder} onChange={x => onChange(typedOver(value, x, only))} onBlur={onBlur} />;
  return <div className="bi">{(['en', 'bn'] as const).map(l => <div key={l} lang={l}><Line className={className} label={`${label}, ${l === 'en' ? t('English', 'ইংরেজি') : t('Bangla', 'বাংলা')}`} value={value[l]} placeholder={typeof placeholder === 'object' ? placeholder[l] : l === 'en' ? (placeholder && !value.bn ? placeholder : 'English') : 'বাংলা'} onChange={x => onChange({ ...value, [l]: x })} onBlur={onBlur} /></div>)}</div>;
}
export function BiFact({ label, value, send, hint, placeholder }: Omit<FactProps, 'placeholder'> & { placeholder?: string | Bi; value: Bi; send: (v: Bi) => Promise<unknown> }) {
  const [v, set, flush] = useAutosave(value, send);
  return <Fact label={label} hint={hint}><BiLines label={label} value={v} onChange={set} onBlur={flush} placeholder={placeholder} /></Fact>;
}

export function Choice<T extends string>({ label, value, options, onChange, small, hideLabel, className = '', fill }: { label: string; value: T; options: { value: T; label: React.ReactNode }[]; onChange: (v: T) => void; small?: boolean; hideLabel?: boolean; className?: string; /** As wide as the screen on a phone. */ fill?: boolean }) {
  return (
    <div className={`flex flex-col gap-[0.35rem] ${fill ? 'max-sm:w-full' : ''} ${className}`}>
      <span className={hideLabel ? 'sr-only' : 'label'}>{label}</span>
      <div role="group" aria-label={label} className={`choice ${small ? 'choice-sm' : ''} ${fill ? 'max-sm:w-full max-sm:[&>*]:flex-1 max-sm:[&>*]:px-1' : ''}`}>
        {options.map(o => <button key={o.value} type="button" aria-pressed={o.value === value} onClick={() => onChange(o.value)}>{o.label}</button>)}
      </div>
    </div>
  );
}

export function Select({ label, value, options, onChange, className, hideLabel, small, quiet }: { label: string; value: string; options: { value: string; label: string; color?: string }[]; onChange: (v: string) => void; className?: string; hideLabel?: boolean; small?: boolean; quiet?: boolean }) {
  const id = useId(), color = options.find(o => o.value === value)?.color;
  return (
    <div className={`flex min-w-0 flex-col gap-[0.35rem] ${className ?? ''}`}>
      <label htmlFor={id} className={hideLabel ? 'sr-only' : quiet ? 'text-[0.9rem] text-soft' : 'label'}>{label}</label>
      <div className={color ? 'dotted' : undefined}>
        <select id={id} className={`input ${small ? 'input-sm' : ''}`} value={value} onChange={e => onChange(e.target.value)}>
          {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        {color && <i style={{ background: color }} />}
      </div>
    </div>
  );
}

export function Tick({ label, checked, onChange, hint }: { label: React.ReactNode; checked: boolean; onChange: (v: boolean) => void; hint?: React.ReactNode }) {
  return (
    <label className="flex items-start gap-2">
      <input type="checkbox" className="mt-[0.2rem] shrink-0" checked={checked} onChange={e => onChange(e.target.checked)} />
      <span className="flex flex-col"><span className="font-medium">{label}</span>{hint && <span className="hint">{hint}</span>}</span>
    </label>
  );
}

const WIDTH = { s: 'max-w-md', m: 'max-w-[34rem]', l: 'max-w-[47rem]', xl: 'max-w-6xl' };
/**
 * A window over the page: title and cross on top, buttons at the bottom, and only the middle scrolls.
 * `ask`: something is typed and not saved yet, so a slip of the mouse or the Escape key must not throw it away.
 */
export function Dialog({ title, sub, onClose, onSubmit, children, foot, size = 'm', ask, flush }: {
  title: React.ReactNode; sub?: React.ReactNode; onClose: () => void; onSubmit?: () => void; children: React.ReactNode; foot?: React.ReactNode; size?: keyof typeof WIDTH; ask?: boolean; flush?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null), { t, ask: question } = useApp(), id = useId();
  const leave = async () => { if (!ask || (await question(t('Close without saving?', 'সংরক্ষণ না করেই বন্ধ করবেন?'), t('Yes, close', 'হ্যাঁ, বন্ধ করুন')))) onClose(); };
  useEffect(() => { const d = ref.current!; if (!d.open) d.showModal(); }, []);
  const inside = (
    <>
      <div className={`flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain ${flush ? '' : 'px-5 py-4 sm:px-6 sm:py-5'}`}>{children}</div>
      {foot && <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line px-5 py-3 max-sm:[&>.btn]:flex-1 max-sm:[&>.link]:w-full max-sm:[&>.link]:py-1.5 max-sm:[&>div]:flex-1 max-sm:[&>div>.btn]:w-full sm:px-6">{foot}</div>}
    </>
  );
  return (
    <dialog ref={ref} aria-labelledby={id} onClose={onClose} onCancel={e => { if (e.target === ref.current) { e.preventDefault(); leave(); } }} onMouseDown={e => { if (e.target === ref.current) leave(); }}
      className={`w-[calc(100vw-1.25rem)] overflow-hidden rounded-2xl bg-white shadow-2xl ${WIDTH[size]}`}>
      <div className="flex max-h-[calc(100dvh-2.5rem)] flex-col">
        <div className="flex items-center gap-3 border-b border-line py-2 pr-2.5 pl-5 sm:pl-6">
          <div className={`min-w-0 flex-1 ${sub ? 'py-1' : ''}`}><h2 id={id}>{title}</h2>{sub && <div className="text-[0.92rem] text-soft">{sub}</div>}</div>
          <button type="button" className="btn btn-bare btn-icon self-start" aria-label={t('Close', 'বন্ধ করুন')} title={t('Close', 'বন্ধ করুন')} onClick={leave}><Icon name="close" /></button>
        </div>
        {onSubmit ? <form className="flex min-h-0 flex-1 flex-col" onSubmit={e => { e.preventDefault(); e.stopPropagation(); onSubmit(); }}>{inside}</form> : inside}
      </div>
    </dialog>
  );
}

/** Buttons behind one button. Closes after a choice, on Escape and on a click elsewhere. */
export function Menu({ label, children, className = 'btn', place = '', up, bare, name }: { label: React.ReactNode; children: React.ReactNode; className?: string; /** For the box around the button. */ place?: string; up?: boolean; /** Without the arrow. */ bare?: boolean; name?: string }) {
  const [open, setOpen] = useState(false), ref = useRef<HTMLDivElement>(null), list = useRef<HTMLDivElement>(null);
  // The list hangs from the right end of its button. Near the edge of a small screen it moves in, so nothing is cut off.
  useLayoutEffect(() => {
    const box = list.current;
    if (!box) return;
    const { left, right } = box.getBoundingClientRect(), edge = 20, by = left < edge ? edge - left : Math.min(0, innerWidth - edge - right);
    if (by) box.style.translate = `${by}px`;
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const off = (e: Event) => { if (e instanceof KeyboardEvent ? e.key === 'Escape' : !ref.current?.contains(e.target as Node)) { if (e instanceof KeyboardEvent) e.preventDefault(); setOpen(false); } };
    addEventListener('pointerdown', off); addEventListener('keydown', off);
    return () => { removeEventListener('pointerdown', off); removeEventListener('keydown', off); };
  }, [open]);
  return (
    <div ref={ref} className={`relative ${place}`}>
      <button type="button" className={className} aria-expanded={open} aria-label={name} title={name} onClick={() => setOpen(!open)}>
        {label}{!bare && <Icon name="down" size={15} className={open ? 'rotate-180' : ''} />}
      </button>
      {open && <div ref={list} className={`panel absolute right-0 z-40 flex w-max max-w-[calc(100vw-2rem)] min-w-52 flex-col p-1 text-ink shadow-xl ${up ? 'bottom-full mb-1.5' : 'mt-1.5'}`} onClick={() => setOpen(false)}>{children}</div>}
    </div>
  );
}
export const MenuItem = ({ children, icon, red, ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement> & { icon?: React.ComponentProps<typeof Icon>['name']; red?: boolean }) => (
  <button type="button" className={`flex min-h-[var(--box-sm)] items-center gap-2.5 rounded-md px-2.5 py-1 text-left text-[0.96rem] font-medium hover:bg-blue-wash disabled:opacity-50 ${red ? 'text-red hover:bg-red-wash' : ''}`} {...rest}>{icon && <Icon name={icon} size={17} className={red ? '' : 'text-soft'} />}{children}</button>
);

/** One line of text that is edited where it stands. A long one goes on in a second row instead of being cut off. */
export function Line({ label, value, onChange, onBlur, className = '', placeholder }: { label: string; value: string; onChange: (v: string) => void; onBlur?: () => void; className?: string; placeholder?: string }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  // Newer browsers fit the box to its text by themselves; the others get their height from here.
  useLayoutEffect(() => { const box = ref.current; if (!box || CSS.supports('field-sizing', 'content')) return; box.style.height = 'auto'; box.style.height = `${box.scrollHeight + 2}px`; }, [value]);
  return <textarea ref={ref} rows={1} className={`quiet block resize-none [field-sizing:content] ${className}`} aria-label={label} placeholder={placeholder} value={value} onChange={e => onChange(e.target.value.replace(/\n/g, ' '))} onBlur={onBlur} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur(); } }} />;
}

/** A small button with only a picture. Its name shows beside it while the mouse is over it. */
export const IconButton = ({ icon, label, tone = '', className = '', 'data-tip': tip = label, ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement> & { icon: React.ComponentProps<typeof Icon>['name']; label: string; tone?: '' | 'soft' | 'red'; /** Shorter words for the eye, when the label also names the person. */ 'data-tip'?: string }) => (
  <button type="button" aria-label={label} data-tip={tip} className={`act ${tone ? `act-${tone}` : ''} ${className}`} {...rest}><Icon name={icon} size={16} /></button>
);

/** One of a few, as rounded buttons. */
export function Chips<T extends string>({ label, value, options, onChange, hideLabel }: { label: string; value: T; options: { value: T; label: string; color?: string }[]; onChange: (v: T) => void; hideLabel?: boolean }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className={hideLabel ? 'sr-only' : 'label'}>{label}</span>
      <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
        {options.map(o => <button key={o.value} type="button" className="chip" aria-pressed={o.value === value} onClick={() => onChange(o.value)}>{o.color && <span className="size-2.5 rounded-full" style={{ background: o.color }} />}{o.label}</button>)}
      </div>
    </div>
  );
}

/** A small number with minus and plus. */
export function Stepper({ label, value, min = 1, onChange, className }: { label: string; value: string; min?: number; onChange: (v: string) => void; className?: string }) {
  const { t } = useApp(), n = Number(value) || min;
  return (
    <Field label={label} className={className}>
      {id => (
        <div className="flex h-[var(--box)] overflow-hidden rounded-[0.55rem] border border-edge bg-white focus-within:border-blue">
          <button type="button" className="grid w-9 shrink-0 place-items-center hover:bg-blue-wash disabled:opacity-40" aria-label={t('One less', 'একজন কম')} disabled={n <= min} onClick={() => onChange(String(n - 1))}><Icon name="minus" size={15} /></button>
          <input id={id} className="w-full min-w-0 border-x border-line text-center font-semibold tabular-nums outline-none" inputMode="numeric" value={value} onChange={e => onChange(e.target.value.replace(/[^\d০-৯]/g, ''))} />
          <button type="button" className="grid w-9 shrink-0 place-items-center hover:bg-blue-wash" aria-label={t('One more', 'একজন বেশি')} onClick={() => onChange(String(n + 1))}><Icon name="plus" size={15} /></button>
        </div>
      )}
    </Field>
  );
}

/**
 * A length. It can be typed freely: half a number stays in the box and is used as soon as it is whole and possible, a moment
 * after the last key or when the box is left. `value`, `min` and `max` are millimetres, whatever unit is shown.
 */
export function Measure({ label, value, unit, min, max, onChange, className, autoFocus }: { label: string; value: number; unit: Unit; min: number; max: number; onChange: (mm: number) => void; className?: string; autoFocus?: boolean }) {
  const { t, lang } = useApp(), [draft, setDraft] = useState<string | null>(null), [bad, setBad] = useState(false), timer = useRef<ReturnType<typeof setTimeout>>(undefined), send = useRef(onChange), wait = useRef<number | null>(null);
  send.current = onChange;
  const [low, high] = limits(min, max, unit), fits = (n: number | null) => n !== null && n >= low && n <= high;
  const use = () => { clearTimeout(timer.current); const mm = wait.current; wait.current = null; if (mm !== null) send.current(mm); };
  // Closing the page or the window a moment after typing still keeps what was typed.
  useEffect(() => () => { clearTimeout(timer.current); if (wait.current !== null) send.current(wait.current); }, []);
  const type = (text: string) => {
    const n = numberIn(text), ok = fits(n);
    setDraft(text); clearTimeout(timer.current); wait.current = ok ? toMm(n!, unit) : null;
    if (ok) setBad(false);
    timer.current = setTimeout(() => (ok ? use() : setBad(true)), 600);
  };
  const leave = () => {
    const n = draft === null ? null : numberIn(draft);
    // Too small or too large becomes the nearest size that is possible; what is no number at all goes back to the last one.
    if (n !== null && !fits(n)) wait.current = toMm(Math.min(high, Math.max(low, n)), unit);
    use(); setDraft(null); setBad(false);
  };
  const step = (by: number) => type(String(Math.min(high, Math.max(low, Math.round(((numberIn(draft ?? '') ?? Number(inUnit(value, unit))) + by) * 1000) / 1000))));
  return (
    <Field label={label} className={className} hint={bad ? <span role="alert" className="font-semibold text-red">{t(`Between ${low} and ${high}`, `${digits(low).bn} থেকে ${digits(high).bn}`)}</span> : undefined}>
      {id => (
        <span className="relative block">
          <input id={id} className={`input !pr-11 tabular-nums ${bad ? '!border-red' : ''}`} inputMode={min < 0 ? undefined : 'decimal'} autoComplete="off" autoFocus={autoFocus} aria-invalid={bad || undefined} value={draft ?? digits(inUnit(value, unit))[lang]}
            onFocus={e => e.target.select()} onChange={e => type(e.target.value)} onBlur={leave}
            onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); leave(); } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); step((e.key === 'ArrowUp' ? 1 : -1) * (unit === 'in' ? 0.05 : max <= 50 ? 0.5 : 1)); } }} />
          <span className="pointer-events-none absolute inset-y-0 right-3 grid place-items-center text-[0.9rem] text-soft" aria-hidden>{unit === 'in' ? t('in', 'ইঞ্চি') : t('mm', 'মিমি')}</span>
        </span>
      )}
    </Field>
  );
}

/** Things most people never need, behind one line. */
export function Fold({ title, hint, children, open, className = '' }: { title: React.ReactNode; hint?: React.ReactNode; children: React.ReactNode; open?: boolean; className?: string }) {
  return (
    <details open={open} className={`group/fold ${className}`}>
      <summary className="flex min-h-8 w-fit items-center gap-1.5 rounded-lg text-[0.96rem] font-semibold text-blue-deep hover:underline">
        <Icon name="right" size={15} className="transition-transform group-open/fold:rotate-90" />{title}{hint && <span className="hint font-normal">{hint}</span>}
      </summary>
      <div className="flex flex-col gap-3.5 pt-2 pb-1">{children}</div>
    </details>
  );
}

export function Progress({ done, total, text }: { done: number; total: number; text: string }) {
  return (
    <div className="flex flex-col gap-2">
      <p className="font-medium" role="status">{text}</p>
      <div className="h-2 overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-blue transition-[width]" style={{ width: `${total ? (done / total) * 100 : 0}%` }} /></div>
    </div>
  );
}

/** Nothing here yet: a picture of what will be, and the way to it. The pictures are made while building (src/app/art/[file]/route.ts). */
export function Empty({ title, children, art }: { title: string; children?: React.ReactNode; art?: 'event' | 'people' | 'invite' | 'plan' | 'money' | 'cards' }) { const site = useSite(); return (
  <div className="flex flex-col items-center gap-2.5 rounded-2xl border border-line bg-white px-6 pt-10 pb-11 text-center">
    {art && <img src={drawn(site, `/art/desk-${art}.svg`)} alt="" width="440" height="348" className="mb-3 h-auto w-[min(100%,19rem)]" />}
    <h2 className="text-[1.3rem]">{title}</h2>
    {children}
  </div>
); }
