import type { Bi, CardEdit, Crop, Design, Photo } from '@/cards/types';
import type { Site } from './site';
import type { BudgetLine, EventData, EventRow, Known, MoneyItem, PaymentSubmission, Person, PersonData, PlanItem, FormDesign, RegForm, RegFormRow, Settings, Todo } from './types';

// Everything the pages can ask the website to do, in one list. The server keeps to it (src/server/api.ts) and the pages
// call it (src/client/api.ts), so a mistake between the two is found while building.

/** `again` marks trouble that may pass by itself. `old`: the page is older than the website. `login`: nobody is logged in any more. */
export type Result<T> = { ok: true; data: T } | { ok: false; error: Bi; again?: true; old?: true; login?: true };
type Lang = 'en' | 'bn';

export type User = { id: string; name: string; email: string; role: 'owner' | 'editor'; verified: boolean; admin: boolean; space: string };
export type Me = { user: User | null; /** New accounts are open. */ signups: boolean; /** The website can send emails. */ mail: boolean; adminReady: boolean };
/** A password: as it was typed, and the key that the browser made of it (lib/passkey.ts). */
export type Pass = { word: string; key: string };
export type SignUp = { name: string; email: string; pass: Pass; club: string; lang: Lang; /** A box nobody can see. Only programs fill it in. */ trap?: string };
export type Mate = { id: string; name: string; email: string; role: 'owner' | 'editor'; seen: string | null };

/** An event in the list, with its card design as a place in `faces` (-1 = an original one). Its programme and plans stay behind. */
export type Listed = EventRow & { people: number; /** Of these, how many do not take part. They get no card. */ out: number; made: number; printed: number; face: number };
/** Settings and designs hold only what the organisation has changed; the pages know the first values themselves. */
export type Home = { events: Listed[]; faces: Design[]; designs: Design[]; settings: Partial<Settings> };
export type Bundle = { event: EventRow; people: Person[]; money: MoneyItem[]; own: Design[]; designs: Design[]; settings: Partial<Settings>; paymentSubmissions: PaymentSubmission[] };

export type PersonChange = { sl?: number; data?: PersonData; photo?: Photo | null; crop?: Crop | null; card?: CardEdit | null };
export type MoneyChange = Partial<Omit<MoneyItem, 'id' | 'updatedAt'>>;
export type Lists = { plan: PlanItem; todo: Todo; budget: BudgetLine };

type Row = Record<string, unknown>;
export type BackupTable = 'events' | 'event_designs' | 'designs' | 'people' | 'payments' | 'payment_submissions';
export type BackupHead = { kind: string; version: number; madeAt: string; settings: Partial<Settings>; files: { id: string; mime: string; width: number; height: number }[] };
export type Backup = BackupHead & { tables: Record<BackupTable, Row[]> };

export type Account = {
  id: string; name: string; email: string; role: 'owner' | 'editor'; space: string; club: string;
  made: string; seen: string | null; blocked: boolean; verified: boolean; asked: string | null;
  events: number; people: number; used: number; mb: number;
};
export type AdminHome = { accounts: Account[]; clubs: number; events: number; people: number; pictures: number; database: number; signups: boolean; mail: boolean; room: number };

type Done = void;
export type Api = {
  // Accounts
  me(): Me;
  signIn(email: string, pass: Pass): Done;
  signUp(form: SignUp): Done;
  signOut(): Done;
  forgot(email: string, lang: Lang): { mail: boolean };
  resetInfo(key: string): { name: string; email: string };
  reset(key: string, pass: Pass, lang: Lang): Done;
  verify(key: string): { email: string };
  askVerify(lang: Lang): Done;
  saveName(name: string): Done;
  newPassword(old: Pass, fresh: Pass, lang: Lang): Done;
  signOutOthers(): number;
  removeMe(pass: Pass): Done;
  // The people of an organisation who also log in
  listTeam(): Mate[];
  addMate(form: { name: string; email: string; pass: Pass; role: 'owner' | 'editor' }): Mate;
  removeMate(id: string): Done;
  mateAccess(id: string, pass: Pass): Done;
  // Events
  home(): Home;
  bundle(id: string): Bundle;
  mySettings(): Partial<Settings>;
  saveSettings(patch: Partial<Settings>): Done;
  roomOf(): { used: number; mb: number };
  createEvent(first: Partial<EventData>, copyFrom?: string, design?: Design): string;
  saveEvent(id: string, patch: Partial<EventData>): EventRow;
  saveList<K extends keyof Lists>(id: string, key: K, set: Lists[K][], drop?: string[]): Lists[K][];
  sharePage(id: string, on: boolean): EventData['page'];
  removeEvent(id: string, back?: boolean): Done;
  removedEvents(): EventRow[];
  listEventNames(except: string): { id: string; title: string }[];
  // People
  savePerson(event: string, id: string | null, change: PersonChange): Person;
  knownPeople(event: string, find: string): Known[];
  /** With `more`, another part of the same list follows, so the answer brings no people yet. */
  importPeople(event: string, rows: { id?: string; sl?: number; data: PersonData }[], fields?: EventData['fields'], more?: boolean): { people: Person[]; added: number; updated: number; reused: number };
  removePeople(event: string, ids: string[], back?: boolean): Done;
  removedPeople(event: string): Person[];
  patchPeople(event: string, ids: string[], data: PersonData, same?: boolean): Person[];
  setPhotos(event: string, rows: { id: string; photo: Photo }[]): Person[];
  stampPeople(event: string, ids: string[], what: 'made' | 'printed' | 'arrived' | 'invited', on?: boolean): Person[];
  renumberPeople(event: string, ids: string[]): Person[];
  copyPeople(from: string, to: string): { people: Person[]; added: number };
  markArrived(code: string, on: boolean): string | null;
  // The registration form
  /** The oldest form of the event. */
  regForm(event: string): RegForm;
  regForms(event: string): RegFormRow[];
  setRegForm(event: string, change: { on?: boolean; ask?: string[]; design?: FormDesign }, /** Which form. null = make another one, missing = the oldest. */ code?: string | null): RegForm;
  /** One form and its link go. Whoever registered, and what they paid, stays. */
  removeRegForm(event: string, code: string): Done;
  /** The page as visitors would see it, without saving anything. */
  previewForm(event: string, design: FormDesign, lang: 'en' | 'bn', state: 'open' | 'done'): string;
  // Short links that were made already: the whole address, and the short one for it
  shorts(event: string): Record<string, string>;
  saveShorts(event: string, made: Record<string, string>): Done;
  /** Generate short codes on the server and store them. Returns long → /s/CODE mapping. */
  makeShorts(event: string, wishes: { long: string }[]): Record<string, string>;
  // Money
  saveMoney(event: string, id: string | null, change: MoneyChange): MoneyItem;
  removeMoney(event: string, id: string, back?: boolean): Done;
  // Payment submissions
  paymentSubmissions(event: string): PaymentSubmission[];
  savePaymentSubmission(event: string, id: string | null, change: { personId?: string; method?: string; transactionId?: string; amount?: number; date?: string; note?: string; proofFile?: string | null; status?: PaymentSubmission['status']; rejectReason?: string }): PaymentSubmission;
  removePaymentSubmission(event: string, id: string): Done;
  // Card designs
  chooseDesign(event: string, design: Design): Done;
  saveEventDesign(event: string, design: Design): Done;
  saveLibraryDesign(design: Design): Done;
  removeLibraryDesign(id: string): Done;
  // Backup
  backupHead(): BackupHead;
  backupRows(table: BackupTable, after: string): { rows: Row[]; next: string };
  restoreRows(table: BackupTable, rows: Row[]): Done;
  restoreSettings(settings: Partial<Settings>): Done;
  // The super admin
  adminHome(): AdminHome;
  adminPause(id: string, on: boolean): Done;
  adminLink(id: string): string;
  adminRemove(space: string): Done;
  adminRoom(space: string, mb: number): Done;
  adminSignups(open: boolean): Done;
  adminMailTest(): string;
  /** Gives back all settings that differ from the first ones. */
  saveSite(patch: Partial<Site>): Partial<Site>;
};
