import type { Bi, CardEdit, CardLang, Crop, Design, Photo, PrintSettings } from '@/cards/types';

/** A word with its spelling in both languages, and other spellings people type for it. */
export type Word = Bi & { also?: string[] };
export type PassType = { id: string; label: Bi; color: string; /** People with this pass pay no fee. */ free?: boolean };
export type Field = { key: string; label: Bi; /** Shown as a column in the list of people. */ list: boolean; /** Added by the committee, so it may be removed. */ own?: boolean; /** Made while designing the registration form. */ form?: boolean };
export type Signer = { name: Bi; title: Bi; file: Photo | null };
export type CardSize = { id: string; w: number; h: number; r: number; /** What the committee measures in. The numbers themselves are always millimetres. */ unit?: 'mm' | 'in' };

/** Texts and lists of the organisation. A new event starts with a copy of these. */
export type Shared = {
  org: Bi;
  orgShort: Bi;
  address: Bi;
  email: string;
  site: string;
  logo: Photo | null;
  signers: Signer[];
  greeting: Bi;
  quote: Bi;
  found: Bi;
  passTypes: PassType[];
  fields: Field[];
};

export type Settings = Shared & {
  /** Address of this website for the QR codes. Empty means the address it is opened at. */
  publicUrl: string;
  /** Send short links of is.gd with the name of the organisation. On, unless it was turned off. */
  shortLinks?: boolean;
  departments: Word[];
  districts: Word[];
  words: Word[];
};

export type EventData = Shared & {
  title: Bi;
  /** What sort of event it is, in the committee's own words. */
  type: Bi;
  /** 2027-01-08 */
  date: string;
  /** 10:30, 24 hour */
  time: string;
  venue: Bi;
  fee: number;
  contact: string;
  payment: Bi;
  lang: CardLang;
  size: CardSize;
  /** Millimetres kept free at the top of the card for a punched slot. */
  top: number;
  /** What the QR code says. May contain {{details}}. */
  qr: string;
  print: PrintSettings;
  /** The programme of the day, and what the committee has to do for it. */
  plan: PlanItem[];
  todo: Todo[];
  /** What the event may cost and bring in, by group. Every cost and income belongs to one of these. */
  budget: BudgetLine[];
  /** How many people the costs are planned for. 0 = as many as are in the list. */
  expected: number;
  /** The page with the programme that members open without signing in. */
  page: { code: string; on: boolean };
  /** The look of the pictures for sharing. Empty = the one that suits the name of the event. */
  look: string;
  /** The text of the invitations, with marks such as {{name}}. Missing or empty = the ready-made one (lib/invite.ts). */
  invite?: Bi;
  /** Configured payment methods for manual payments (bKash, Rocket, Bank, etc.). */
  paymentMethods?: PaymentMethod[];
};

/** One moment of the programme. `day` counts from 0, the date of the event. */
export type PlanItem = { id: string; day: number; /** 10:30 */ at: string; title: Bi; place: Bi; by: string; /** For the committee only. */ hide?: boolean };
export type Todo = { id: string; text: Bi; by: string; due: string; done: boolean };
export type BudgetLine = { id: string; kind: 'in' | 'out'; label: Bi; /** Planned taka, for the whole event or for each person. */ plan: number; each?: boolean };
/** Money that came in or went out, or still has to. */
export type MoneyItem = { id: string; kind: 'in' | 'out'; what: string; amount: number; line: string; date: string; paid: boolean; who: string; method: string; note: string; receipt: Photo | null; updatedAt: string };

export type EventRow = { id: string; data: EventData; designId: string; createdAt: string; updatedAt: string };

export type PersonData = Record<string, string>;
export type Person = {
  id: string;
  sl: number;
  data: PersonData;
  photo: Photo | null;
  crop: Crop | null;
  /** Changes made to this person's card only. */
  card: CardEdit | null;
  code: string;
  madeAt: string | null;
  printedAt: string | null;
  arrivedAt: string | null;
  invitedAt: string | null;
  /** What the person said on the page of the invitation. */
  answer: 'yes' | 'no' | null;
  updatedAt: string;
};

export type FormKind = 'text' | 'long' | 'number' | 'date' | 'choice' | 'many' | 'tick' | /** Only words, nothing to fill in. */ 'note';
/** One box of the registration form. `key` is the detail it fills in. An empty label = the name of that detail. */
export type FormItem = { key: string; kind: FormKind; label: Bi; hint: Bi; must: boolean; options: Bi[]; /** How many grid columns this field spans (1–4). Missing = automatic. */ cols?: number };
export type FormDesign = {
  title: Bi; intro: Bi; button: Bi; /** Shown after sending: one line, and what follows. */ thanks: Bi; after: Bi; color: string; items: FormItem[];
  /** The last day, or empty. */ until: string; /** As many registrations as there are places, 0 = no limit. */ most: number; /** Offer to register another person. */ again: boolean; /** Show the fee and how to pay. */ pay: boolean; /** The committee looks at each registration before the person takes part. */ check: boolean;
  /** How many columns the form grid has (1–4). Missing or 0 = 2 columns (default). */ columns?: number;
};
/** The registration form of an event. `ask`: the details it asks for besides name and mobile, while there is no design. */
export type RegForm = { code: string; on: boolean; ask: string[]; design: FormDesign | null };

/** A form in the list of forms: when it was made, and how many people came through it. */
export type RegFormRow = RegForm & { made: string; count: number };

/** A payment method configured by the administrator. */
export type PaymentMethod = { id: string; name: Bi; /** Mobile banking number, bank account, etc. */ details: Bi; /** Extra instructions for this method. */ instructions: Bi; /** Handed over in person, so there is no transaction ID. */ cash?: boolean };
/** A payment submission from a member. */
export type PaymentSubmission = { id: string; personId: string; method: string; transactionId: string; amount: number; date: string; note: string; proofFile: string | null; status: 'pending' | 'verified' | 'rejected'; rejectReason: string; createdAt: string; updatedAt: string; /** How many persons it was for, and the fee of each at that moment. 0 = not known. */ persons: number; fee: number; /** The proof is a PDF, not a picture. */ pdf: boolean };

export type User = { id: string; name: string; email: string; role: 'admin' | 'editor' };

/** Somebody from an earlier event, offered while a new person is typed in. */
export type Known = { event: Bi; data: PersonData; photo: Photo | null; crop: Crop | null };

/** Everything the pages of one event work with. */
export type EventBundle = { event: EventRow; people: Person[]; money: MoneyItem[]; designs: Design[]; settings: Settings; paymentSubmissions: PaymentSubmission[] };
