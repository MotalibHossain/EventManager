import { Ask, button, GuestPage, Head, Icon, type Guest } from './GuestPage';
import { PayBox, type Pay } from './PayBox';

type Props = Guest & {
  origin: string; /** Address of this page, with its private mark. */ here: string; at: string; title: string; club: string; own: boolean; when: string; venue: string; color: string; contact?: { number: string; shown: string };
  /** Shown once, right after registering. */ thanks: string; after: string; more: string;
  paid: { status: 'pending' | 'verified' | 'rejected'; reason: string; method: string; ref: string; amount: string };
  /** Boxes to send it again, when it was turned down. */ pay: Pay | null; typed: Record<string, string>; wrong: string[]; often: boolean;
};

/** What became of a payment. Only whoever sent it has the link. It names nobody. */
export function PaymentPage({ origin, here, at, title, club, own, when, venue, color, contact, thanks, after, more, paid, pay, typed, wrong, often, ...g }: Props) {
  const { t } = g, look = { pending: 'bg-white', verified: 'bg-green-wash text-green', rejected: 'bg-white text-red' }[paid.status];
  const words = { pending: t('Payment: waiting to be checked', 'পেমেন্ট: যাচাইয়ের অপেক্ষায়'), verified: t('Payment verified', 'পেমেন্ট যাচাই হয়েছে'), rejected: t('Payment not accepted', 'পেমেন্ট গৃহীত হয়নি') }[paid.status];
  return (
    <GuestPage {...g} title={title} origin={origin} club={club} picture={own ? `${at}/logo` : undefined}>
      <Head color={color} logo={`${at}/logo`} club={club} before={t('Registration', 'নিবন্ধন')} title={title} when={when} venue={venue} />
      <main className="wrap grid flex-1 content-start gap-4 py-8">
        {thanks && <div role="status" className="rounded-2xl bg-green-wash px-6 pt-5 pb-5.5 text-green"><h2 className="text-[1.35rem]">{thanks}</h2>{after && <p className="mt-1 whitespace-pre-line">{after}</p>}{more && <a className="mt-3 inline-block font-semibold text-sky underline underline-offset-[0.2em]" href={more}>{t('Register another person', 'আরেকজনের নিবন্ধন করুন')}</a>}</div>}
        <section className={`rounded-2xl px-6 pt-5 pb-5.5 ${look}`}>
          <h2 className="text-[1.25rem]">{words}</h2>
          {paid.status === 'rejected' && paid.reason && <p className="mt-1 font-semibold whitespace-pre-line">{t('Reason', 'কারণ')}: {paid.reason}</p>}
          <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-6 gap-y-1 text-[0.97rem] text-ink [&>dt]:text-soft"><dt>{t('Method', 'মাধ্যম')}</dt><dd>{paid.method}</dd>{paid.ref && <><dt>{t('Transaction ID', 'লেনদেন আইডি')}</dt><dd className="break-all">{paid.ref}</dd></>}<dt>{t('Amount', 'পরিমাণ')}</dt><dd className="font-semibold">{paid.amount}</dd></dl>
          <p className="mt-3 text-[0.92rem] text-soft">{t('Keep the address of this page to see later whether the payment was accepted.', 'পেমেন্ট গৃহীত হয়েছে কি না পরে দেখতে এই পাতার ঠিকানাটি রেখে দিন।')}</p>
        </section>
        {often && <p role="alert" className="rounded-lg bg-white px-3.5 py-2.5 font-semibold text-red">{t('Too many tries. Please try again in a while.', 'অনেকবার চেষ্টা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।')}</p>}
        {pay && (
          <form method="post" action={here} encType="multipart/form-data" className="grid gap-3.5">
            <h2 className="text-[1.35rem]">{t('Correct it and send it again', 'সংশোধন করে আবার পাঠান')}</h2>
            <PayBox t={t} pay={pay} typed={typed} wrong={wrong} />
            <button style={color ? { background: color, color: '#fff' } : undefined} className={`${button('main')} min-h-12`}><Icon name="check" /><span data-send>{t('Send again', 'আবার পাঠান')}</span></button>
          </form>
        )}
        {contact && <Ask label={t('For enquiries, call', 'যোগাযোগ')} {...contact} />}
      </main>
      {pay && <script src="/register.js" defer />}
    </GuestPage>
  );
}
