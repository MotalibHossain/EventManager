import { useEffect, useState } from 'react';
import { regForm, setRegForm } from '@/client/api';
import { pathOf } from '@/lib/link';
import { dateParts, say as sayIn } from '@/lib/text';
import type { RegForm } from '@/lib/types';
import { useApp } from './app';
import { useEvent, useOrigin } from './event';
import { Dialog, Icon, IconButton, Tick } from './ui';

/** The form with which people put themselves into the list: open or closed, what it asks for, and the link to send. */
export function RegWindow({ onClose }: { onClose: () => void }) {
  const { t, say, lang, save, note } = useApp(), { event, settings } = useEvent(), e = event.data, origin = useOrigin(), [f, setF] = useState<RegForm | null>(null);
  useEffect(() => { let on = true; save(regForm(event.id)).then(r => { if (on) { if (r) setF(r); else onClose(); } }); return () => { on = false; }; }, []);
  const site = settings.publicUrl || origin, link = f?.on && f.code ? `${site}${pathOf(e, 'r', f.code)}` : '', shared = `${link}?l=${lang}`;
  const send = async (c: Partial<RegForm>) => { const old = f; setF(x => x && { ...x, ...c }); const r = await save(setRegForm(event.id, c)); setF(r ?? old); };
  const words = () => { const d = dateParts(e.date); return [`*${say(e.title)}*`, [sayIn(d?.full, lang), say(e.venue)].filter(Boolean).join(', '), '', t('Register here:', 'এখানে নিবন্ধন করুন:'), shared, '', say(e.org)].join('\n').replace(/\u00a0/g, ' ').replace(/\n{3,}/g, '\n\n').trim(); };
  const others = e.fields.filter(x => !['name', 'mobile', 'paid'].includes(x.key));
  return (
    <Dialog title={t('Registration form', 'নিবন্ধন ফর্ম')} onClose={onClose} foot={<button className="btn btn-main" onClick={onClose}>{t('Done', 'হয়েছে')}</button>}>
      <p>{t('Send one link to everybody. Whoever fills in the form appears in this list as a participant. No account is needed.', 'সবাইকে একটি লিংক পাঠান। যিনি ফর্ম পূরণ করবেন তিনি অংশগ্রহণকারী হিসেবে এই তালিকায় আসবেন। কোনো অ্যাকাউন্ট লাগে না।')}</p>
      {!f ? <p className="hint" role="status">{t('Loading…', 'লোড হচ্ছে…')}</p> : (
        <>
          <div className="flex flex-col gap-3 rounded-xl bg-blue-wash p-3.5">
            <Tick label={t('Registration is open', 'নিবন্ধন খোলা')} hint={t('It closes by itself when the day of the event is over.', 'অনুষ্ঠানের দিন পার হলে নিজে থেকেই বন্ধ হয়।')} checked={f.on} onChange={on => send({ on })} />
            {link && (
              <>
                <div className="flex items-center gap-2"><input className="input input-sm" readOnly value={link} aria-label={t('Link', 'লিংক')} onFocus={x => x.target.select()} /><IconButton icon="copy" tone="soft" label={t('Copy link', 'লিংক কপি')} onClick={async () => { await navigator.clipboard.writeText(link); note(t('Link copied', 'লিংক কপি হয়েছে')); }} /></div>
                <div className="flex flex-wrap gap-2">
                  <button className="btn btn-sm btn-main" onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(words())}`, '_blank', 'noopener')}><Icon name="whatsapp" />{t('Send on WhatsApp', 'হোয়াটসঅ্যাপে পাঠান')}</button>
                  <button className="btn btn-sm" onClick={async () => { await navigator.clipboard.writeText(words()); note(t('Message copied', 'বার্তা কপি হয়েছে')); }}><Icon name="copy" />{t('Copy the message', 'বার্তা কপি করুন')}</button>
                  <a className="btn btn-sm" href={pathOf(e, 'r', f.code)} target="_blank" rel="noreferrer"><Icon name="view" />{t('See the form', 'ফর্মটি দেখুন')}</a>
                </div>
                {/\/\/(localhost|127\.|192\.168\.|10\.)/.test(link) && <p className="hint">{t('The link works for others once the site is online.', 'সাইট অনলাইনে গেলে লিংকটি অন্যদের জন্য কাজ করবে।')}</p>}
              </>
            )}
          </div>
          <fieldset className="flex flex-col gap-2.5">
            <legend className="mb-2.5 label">{t('What the form asks for', 'ফর্মে যা জানতে চাওয়া হবে')}</legend>
            <p className="hint -mt-1.5">{t('Name and mobile are always asked for. The rest is optional for the person. Ask only for what you need.', 'নাম ও মোবাইল সব সময় চাওয়া হয়। বাকিগুলো দেওয়া ঐচ্ছিক। শুধু প্রয়োজনীয় তথ্যই চান।')}</p>
            <div className="grid grid-cols-2 gap-x-4 gap-y-2.5">{others.map(x => <Tick key={x.key} label={say(x.label)} checked={f.ask.includes(x.key)} onChange={on => send({ ask: on ? [...f.ask, x.key] : f.ask.filter(k => k !== x.key) })} />)}</div>
          </fieldset>
        </>
      )}
    </Dialog>
  );
}
