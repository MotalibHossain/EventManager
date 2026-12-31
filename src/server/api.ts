import type { Api } from '@/lib/api';
import * as accounts from './accounts';
import * as admin from './admin';
import * as backup from './backup';
import { textOf } from './data';
import { Told } from './env';
import * as events from './events';
import { roomOf } from './files';
import { regForm, regForms, removeRegForm, setRegForm } from './forms';
import { previewForm } from './register';
import type { Ctx, Member } from './session';
import { saveSite } from './site';

// The one door to the data. A function can only be called when it stands in one of these lists, and the list says who may call it.

const { me, signIn, signUp, signOut, forgot, resetInfo, reset, verify } = accounts;
/** Without logging in. */
const ANYONE = { me, signIn, signUp, signOut, forgot, resetInfo, reset, verify };

const { askVerify, saveName, newPassword, signOutOthers, removeMe, listTeam } = accounts;
const { home, bundle, mySettings, saveSettings, createEvent, saveEvent, saveList, sharePage, removeEvent, removedEvents, listEventNames, savePerson, knownPeople, importPeople, removePeople, removedPeople, patchPeople, setPhotos, stampPeople, renumberPeople, copyPeople, saveMoney, removeMoney, chooseDesign, saveEventDesign, saveLibraryDesign, removeLibraryDesign, markArrived, paymentSubmissions, savePaymentSubmission, removePaymentSubmission } = events;
/** Everybody of an organisation, for their own organisation. */
const MEMBERS = {
  askVerify, saveName, newPassword, signOutOthers, removeMe, listTeam, roomOf,
  home, bundle, mySettings, saveSettings, createEvent, saveEvent, saveList, sharePage, removeEvent, removedEvents, listEventNames, savePerson, knownPeople, importPeople, removePeople, removedPeople, patchPeople, setPhotos, stampPeople, renumberPeople, copyPeople, saveMoney, removeMoney, chooseDesign, saveEventDesign, saveLibraryDesign, removeLibraryDesign, markArrived,
  regForm, regForms, setRegForm, removeRegForm, previewForm, shorts: events.shorts, saveShorts: events.saveShorts, makeShorts: events.makeShorts,
  paymentSubmissions, savePaymentSubmission, removePaymentSubmission,
};

const { addMate, removeMate, mateAccess } = accounts;
const { backupHead, backupRows, restoreRows, restoreSettings } = backup;
/** The owner of an organisation. */
const OWNERS = { addMate, removeMate, mateAccess, backupHead, backupRows, restoreRows, restoreSettings };

const { adminHome, adminPause, adminLink, adminRemove, adminRoom, adminSignups, adminMailTest } = admin;
/** The super admin of the .env file. */
const SUPER = { adminHome, adminPause, adminLink, adminRemove, adminRoom, adminSignups, adminMailTest, saveSite };

// Checked while building: every function of the list in lib/api.ts is here, and takes and gives what is written there.
type Door = { [K in keyof Api]: (c: Member, ...args: Parameters<Api[K]>) => Promise<ReturnType<Api[K]>> };
void ({ ...ANYONE, ...MEMBERS, ...OWNERS, ...SUPER } satisfies Door);

type Any = (c: never, ...args: never[]) => Promise<unknown>;
const own = (list: object, name: string) => (Object.hasOwn(list, name) ? (list as Record<string, Any>)[name] : undefined);
const send = (body: string, status = 200) => new Response(body, { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const no = (en: string, bn: string, status: number, more: object = {}) => send(JSON.stringify({ ok: false, error: { en, bn }, ...more }), status);

/** Another website cannot add this header or send from this address, so it cannot act in the name of a visitor. */
export const fromHere = (c: Ctx) => { const from = c.req.headers.get('origin'), site = c.req.headers.get('sec-fetch-site'); return (from ? from === c.url.origin : true) && (!site || site === 'same-origin' || site === 'none'); };

export async function api(c: Ctx, name: string) {
  if (c.req.method !== 'POST' || c.req.headers.get('x-em') !== '1' || !fromHere(c)) return no('This is not allowed', 'এটি অনুমোদিত নয়', 403);
  const free = own(ANYONE, name), mine = own(MEMBERS, name), owned = own(OWNERS, name), all = own(SUPER, name), work = free ?? mine ?? owned ?? all;
  if (!work) return no('The website has been updated. Reload the page.', 'ওয়েবসাইট হালনাগাদ হয়েছে। পাতাটি আবার লোড করুন।', 404, { old: true });
  if (!free && !c.who) return no('Please log in again', 'অনুগ্রহ করে আবার লগ ইন করুন', 401, { login: true });
  if (owned && c.who!.role !== 'owner') return no('Only the owner of the organisation can do this', 'শুধু সংগঠনের মালিক এটি করতে পারেন', 403);
  if (all && !c.who!.admin) return no('Only the super admin can do this', 'শুধু সুপার অ্যাডমিন এটি করতে পারেন', 403);
  try {
    const body = await c.req.text();
    if (body.length > 4_000_000) return no('This is too much at once', 'একবারে বেশি হয়ে গেছে', 413);
    const args = JSON.parse(body || '[]');
    const data = await work(c as Member as never, ...((Array.isArray(args) ? args : []) as never[]));
    return send(`{"ok":true,"data":${data === undefined ? 'true' : textOf(data)}}`);
  } catch (e) { return failed(e); }
}

export function failed(e: unknown) {
  if (e instanceof Told) return no(e.say.en, e.say.bn, e.status);
  console.error(e);
  // Cloudflare's free plan counts what the database reads and writes in a day.
  if (/daily (row|read|write)|free tier/i.test(String(e))) return no('The free allowance of today is used up. It starts again at 6 in the morning, Bangladesh time.', 'আজকের ফ্রি সীমা শেষ। বাংলাদেশ সময় সকাল ৬টায় আবার শুরু হবে।', 503);
  if (/maximum DB size|database or disk is full|SQLITE_FULL/i.test(String(e))) return no('The free database is full. Please ask the owner of this website to make room.', 'বিনামূল্যের ডাটাবেস ভরে গেছে। জায়গা খালি করতে এই ওয়েবসাইটের মালিককে বলুন।', 507);
  return no('This could not be saved. Try again in a moment.', 'সংরক্ষণ করা যায়নি। একটু পরে আবার চেষ্টা করুন।', 500, { again: true });
}
