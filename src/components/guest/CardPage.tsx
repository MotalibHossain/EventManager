import { button, GuestPage, Icon, LINK, type Guest } from './GuestPage';

type Props = Guest & { origin: string; pass: { label: string; back: string; ink: string }; name: string; event: string; date?: string; /** Only for the organisation the card belongs to. */ own?: { facts: [string, string][]; arrived: string | null } };

/** Opened by scanning a card. Strangers learn only that it is real. */
export function CardPage({ pass, name, event, date, own, origin, ...g }: Props) {
  const { t } = g;
  return (
    <GuestPage {...g} title={t('Card verification', 'কার্ড যাচাই')} origin={origin}>
      <main className="m-auto w-[min(100%-2rem,26rem)] overflow-hidden rounded-[1.4rem] bg-white shadow-[0_1.4rem_3rem_-1.4rem_rgb(11_60_111/0.45)]">
        <p className="px-6 py-4 text-[1.25rem] font-bold" style={{ background: pass.back, color: pass.ink }}>{pass.label}</p>
        <div className="grid gap-1.5 px-6 pt-5.5 pb-6.5">
          <h1 className="text-[1.9rem]">{name}</h1><p className="mt-1 text-[1.1rem] font-semibold">{event}</p>{date && <p className="text-soft">{date}</p>}
          <p className="mt-3 flex items-center gap-2 text-[1.15rem] font-bold text-green"><Icon name="check" className="size-[1.5em] rounded-full bg-[#d3f2e6] stroke-[2.6] p-[0.15em]" />{t('This card is valid', 'কার্ডটি বৈধ')}</p>
          {own && (
            <>
              <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3.5 border-t border-line pt-4.5">{own.facts.map(([k, v]) => <div key={k}><dt className="text-[0.94rem] text-soft">{k}</dt><dd className="text-[1.15rem] font-bold">{v}</dd></div>)}</dl>
              <form method="post" className="mt-5">{own.arrived ? <><p className="rounded-xl bg-green-wash px-4 py-3.5 text-[1.1rem] text-green">{t('Arrived at', 'উপস্থিত হয়েছেন')} <strong>{own.arrived}</strong></p><button className={LINK} name="on" value="0">{t('Undo', 'বাতিল করুন')}</button></> : <button className={`${button('main')} min-h-14 w-full text-[1.15rem]`} name="on" value="1">{t('Mark as arrived', 'উপস্থিতি নিশ্চিত করুন')}</button>}</form>
            </>
          )}
        </div>
      </main>
    </GuestPage>
  );
}
