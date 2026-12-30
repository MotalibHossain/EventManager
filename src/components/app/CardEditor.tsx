import { useRouter, useSearchParams } from '@/client/router';
import { useCallback, useMemo, useState } from 'react';
import { saveEventDesign, saveLibraryDesign } from '@/client/api';
import { BUILTIN } from '@/cards/designs';
import type { Design } from '@/cards/types';
import { samplePerson } from '@/lib/card-data';
import { bi } from '@/lib/text';
import { useApp } from './app';
import { Editor, type Doc } from './Editor';
import { isEdited, useEvent } from './event';
import { Icon, Menu, MenuItem, Select } from './ui';

/** Editing inside an event: the design for everyone, or with ?person= the card of one person. */
export function CardEditor() {
  const { t, say, save, keep, note } = useApp(), ev = useEvent(), { event, joining: people, design, designs, putDesign, dataFor, changePerson } = ev, router = useRouter();
  const wanted = useSearchParams().get('person'), person = wanted ? people.find(p => p.id === wanted) : undefined, [viewId, setViewId] = useState<string | null>(null);
  const view = person ?? people.find(p => p.id === viewId) ?? people.find(p => p.photo) ?? people[0] ?? samplePerson(event.data);
  const base = (person?.card?.design && designs.find(d => d.id === person.card!.design)) || design, data = useMemo(() => dataFor(view), [dataFor, view]);
  const original = BUILTIN.find(d => d.id === design.id), name = say({ en: view.data.name ?? '', bn: view.data.name_bn ?? '' });

  const onSave = useCallback(async ({ design: d, patches }: Doc) => {
    if (person) {
      const parts = { ...person.card?.parts, [base.id]: patches! };
      const empty = !patches || !['front', 'back', 'colors'].some(k => Object.keys(patches[k as 'front'] ?? {}).length);
      if (empty) delete parts[base.id];
      await changePerson(person.id, { card: Object.keys(parts).length || person.card?.design ? { parts } : null });
    } else { putDesign(d); await keep(() => saveEventDesign(event.id, d)); }
  }, [person, base.id, changePerson, putDesign, keep, event.id]);

  const go = (by: number) => { const i = people.findIndex(p => p.id === view.id), next = people[(i + by + people.length) % people.length]; if (person) router.replace(`/events/${event.id}/edit?person=${next.id}`); else setViewId(next.id); };
  const keepForLater = async (now: Design) => {
    const copy: Design = { ...now, id: `own-${Date.now().toString(36)}`, name: bi(`${design.name.en} (${event.data.title.en || event.data.title.bn})`, `${design.name.bn} (${event.data.title.bn || event.data.title.en})`), note: bi('Made by the committee', 'কমিটির তৈরি') };
    if (await save(saveLibraryDesign(copy))) { putDesign(copy); note(t('Saved in Card designs. Every new event can use it.', 'কার্ডের নকশায় রাখা হয়েছে। সব নতুন অনুষ্ঠানে ব্যবহার করা যাবে।')); }
  };

  return (
    <Editor
      card={`${person?.id ?? 'all'}-${base.id}`} design={base} patches={person ? (person.card?.parts?.[base.id] ?? {}) : null} data={data} fields={event.data.fields} onSave={onSave}
      back={person ? `/events/${event.id}?card=${person.id}` : `/events/${event.id}/cards`}
      title={person ? t(`Card of ${name}`, `${name}-এর কার্ড`) : t(`${design.name.en} design, for every card`, `“${say(design.name)}” নকশা, সব কার্ডের জন্য`)}
      top={people.length > 1 && (
        <div className="flex items-center gap-1">
          <button className="btn btn-sm !px-2" aria-label={t('Previous person', 'আগের জন')} onClick={() => go(-1)}><Icon size={16} d="M12 5l-5 5 5 5" /></button>
          <span className="hint min-w-28 text-center">{person ? t(`${people.indexOf(person) + 1} / ${people.length}`, `${people.indexOf(person) + 1} / ${people.length}`) : t(`Shown on ${name}`, `নমুনা: ${name}`)}</span>
          <button className="btn btn-sm !px-2" aria-label={t('Next person', 'পরের জন')} onClick={() => go(1)}><Icon size={16} d="M8 5l5 5-5 5" /></button>
        </div>
      )}
      tools={({ doc, flush, restart }) => person
        ? <>
            <Select small hideLabel className="w-48" label={t('Design of this card', 'এই কার্ডের নকশা')} value={person.card?.design ?? ''} onChange={id => { flush(); changePerson(person.id, { card: { design: id } }); }}
              options={[{ value: '', label: t('Same design as everyone', 'সবার মতো একই নকশা') }, ...designs.filter(d => d.id !== design.id).map(d => ({ value: d.id, label: say(d.name) }))]} />
            <button className="btn btn-sm" disabled={!isEdited(person)} onClick={() => { restart({ design, patches: {} }); changePerson(person.id, { card: null }); }}>{t('Undo all changes on this card', 'এই কার্ডের সব পরিবর্তন বাদ দিন')}</button>
          </>
        : <Menu label={t('More', 'আরও')} className="btn btn-sm">
            <MenuItem onClick={() => keepForLater(doc.design)}>{t('Keep as a new design for later events', 'পরের অনুষ্ঠানের জন্য নতুন নকশা হিসেবে রাখুন')}</MenuItem>
            {original && <MenuItem onClick={() => { restart({ design: original, patches: null }); putDesign(original); keep(() => saveEventDesign(event.id, original)); }}>{t('Go back to the original design', 'মূল নকশায় ফিরে যান')}</MenuItem>}
          </Menu>}
    />
  );
}
