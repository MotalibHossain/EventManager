import { Link, useRouter } from '@/client/router';
import { useMemo, useState } from 'react';
import { removeLibraryDesign, saveLibraryDesign } from '@/client/api';
import { BUILTIN } from '@/cards/designs';
import type { Design } from '@/cards/types';
import { cardData, samplePerson } from '@/lib/card-data';
import { bi } from '@/lib/text';
import type { EventData, Settings } from '@/lib/types';
import { useApp } from './app';
import { DesignTile, Groups, useGroups } from './Cards';
import { Editor, type Doc } from './Editor';
import { useOrigin } from './event';
import { Back, BiField, Dialog, Menu, MenuItem } from './ui';

const sizeOf = (d: Design) => ({ w: d.w, h: d.h, r: 3 });
const useSample = (event: EventData, settings: Settings) => { const origin = useOrigin(); return useMemo(() => cardData(samplePerson(event), event, settings, origin), [event, settings, origin]); };

export function Library({ designs, edited, event, settings }: { designs: Design[]; edited: string[]; event: EventData; settings: Settings }) {
  const { t, say, save, note } = useApp(), router = useRouter(), data = useSample(event, settings), [naming, setNaming] = useState<Design | null>(null), groups = useGroups(designs), [kind, setKind] = useState(''), group = groups.find(g => g.value === kind) ?? groups[0];
  const own = (d: Design) => !BUILTIN.some(b => b.id === d.id);
  return (
    <main className="mx-auto flex max-w-[92rem] flex-col gap-5 px-4 pt-3 pb-16 sm:px-6">
      <div className="flex flex-col gap-1.5">
        <Back href="/settings">{t('Settings', 'সেটিংস')}</Back>
        <h1>{t('Card designs', 'কার্ডের নকশা')}</h1>
        <p className="max-w-prose text-soft">{t('These designs are offered for new events. Changes here do not affect events that already use a design.', 'নতুন অনুষ্ঠানের জন্য এই নকশাগুলো থাকে। এখানে বদলালে আগের অনুষ্ঠানের কার্ড বদলায় না।')}</p>
      </div>
      <Groups groups={groups} value={group.value} onChange={setKind} />
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(15.5rem,1fr))] gap-4">
        {group.list.map(d => (
          <DesignTile key={d.id} d={d} data={data} size={sizeOf(d)}>
            <div className="flex items-center justify-between gap-2">
              <Link className="btn btn-sm" href={`/designs/${d.id}/edit`}>{t('Edit', 'সম্পাদনা')}</Link>
              <Menu label={t('More', 'আরও')} className="btn btn-sm btn-bare">
                <MenuItem onClick={async () => { const id = `own-${Date.now().toString(36)}`; if (await save(saveLibraryDesign({ ...d, id, name: bi(`${d.name.en} copy`, `${d.name.bn} অনুলিপি`) }))) router.push(`/designs/${id}/edit`); }}>{t('Make a copy', 'অনুলিপি তৈরি করুন')}</MenuItem>
                <MenuItem onClick={() => setNaming(d)}>{t('Change the name', 'নাম বদলান')}</MenuItem>
                {(own(d) || edited.includes(d.id)) && <MenuItem onClick={async () => { if ((await save(removeLibraryDesign(d.id))) === undefined) return; note(own(d) ? t(`${d.name.en} removed`, `${say(d.name)} মুছে ফেলা হয়েছে`) : t(`${d.name.en} is back to the original`, `${say(d.name)} মূল অবস্থায় ফিরেছে`)); router.refresh(); }}><span className="text-red">{own(d) ? t('Remove', 'মুছুন') : t('Go back to the original', 'মূল নকশায় ফিরে যান')}</span></MenuItem>}
              </Menu>
            </div>
          </DesignTile>
        ))}
      </ul>
      {naming && (
        <Dialog title={t('Name of the design', 'নকশার নাম')} onClose={() => setNaming(null)} onSubmit={async () => { if (await save(saveLibraryDesign(naming))) { setNaming(null); router.refresh(); } }}
          foot={<><button type="button" className="btn" onClick={() => setNaming(null)}>{t('Cancel', 'বাতিল')}</button><button className="btn btn-main">{t('Save', 'সংরক্ষণ')}</button></>}>
          <BiField label={t('Name', 'নাম')} value={naming.name} onChange={name => setNaming({ ...naming, name })} />
          <BiField label={t('Short note', 'ছোট বর্ণনা')} value={naming.note} onChange={n => setNaming({ ...naming, note: n })} />
        </Dialog>
      )}
    </main>
  );
}

export function LibraryEditor({ design, event, settings }: { design: Design; event: EventData; settings: Settings }) {
  const { t, say, keep } = useApp(), data = useSample(event, settings);
  return <Editor card={design.id} design={design} data={data} fields={event.fields} back="/designs" title={t(`${design.name.en} design`, `“${say(design.name)}” নকশা`)} onSave={({ design: d }: Doc) => keep(() => saveLibraryDesign(d))} />;
}
