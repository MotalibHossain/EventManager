import type { Api, Result } from '@/lib/api';
import type { Person } from '@/lib/types';

export type { Backup, BackupTable, MoneyChange, PersonChange, Result } from '@/lib/api';

// The pages ask the website for everything through here: one short message for each question or change.

type Client = { [K in keyof Api]: (...args: Parameters<Api[K]>) => Promise<Result<ReturnType<Api[K]> extends void ? true : ReturnType<Api[K]>>> };

/** Called when the login has ended, for example because the password was changed on another device. */
export const onLoggedOut = { run: () => {} };

async function call(name: string, args: unknown[]) {
  const r = await fetch(`/api/${name}`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-em': '1' }, body: JSON.stringify(args) });
  // A page of the internet provider or a short trouble at Cloudflare is not an answer of the website.
  if (!r.headers.get('content-type')?.includes('json')) throw new Error(`answer ${r.status}`);
  const answer = (await r.json()) as Result<unknown>;
  if (!answer.ok && answer.login) onLoggedOut.run();
  return answer;
}

/** True when something did not arrive: every browser has its own words for that, and none of them help the reader. */
export const noLine = (e: unknown) => e instanceof TypeError && /fetch|import|load|network/i.test(e.message);

export const api = new Proxy({} as Client, { get: (_, name: string) => (...args: unknown[]) => call(name, args) });
export const {
  me, signIn, signUp, signOut, forgot, resetInfo, reset, verify, askVerify, saveName, newPassword, signOutOthers, removeMe,
  listTeam, addMate, removeMate, mateAccess,
  home, bundle, mySettings, saveSettings, roomOf, createEvent, saveEvent, saveList, sharePage, removeEvent, removedEvents, listEventNames,
  savePerson, knownPeople, removePeople, removedPeople, patchPeople, setPhotos, stampPeople, renumberPeople, copyPeople,
  regForm, regForms, setRegForm, removeRegForm, previewForm, shorts, saveShorts, makeShorts, saveMoney, removeMoney, chooseDesign, saveEventDesign, saveLibraryDesign, removeLibraryDesign,
  paymentSubmissions, savePaymentSubmission, removePaymentSubmission,
  backupHead, backupRows, restoreRows, restoreSettings,
  adminHome, adminPause, adminLink, adminRemove, adminRoom, adminSignups, adminMailTest, saveSite,
} = api;

const PART = 400;
/** A long list travels in parts, because the free plan gives each request only a little computing time. */
export async function importPeople(...[event, rows, fields]: Parameters<Api['importPeople']>): ReturnType<Client['importPeople']> {
  const sum = { people: [] as Person[], added: 0, updated: 0, reused: 0 };
  for (let i = 0; i === 0 || i < rows.length; i += PART) {
    const r = await api.importPeople(event, rows.slice(i, i + PART), i ? undefined : fields, i + PART < rows.length);
    if (!r.ok) return r;
    sum.people = r.data.people; sum.added += r.data.added; sum.updated += r.data.updated; sum.reused += r.data.reused;
  }
  return { ok: true, data: sum };
}
