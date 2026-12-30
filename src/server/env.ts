/** What Cloudflare gives the website: the database, the files of the pages and the secrets of the .env file. */
export type Env = {
  DB: D1Database;
  ASSETS: Fetcher;
  ADMIN_NAME?: string;
  ADMIN_EMAIL?: string;
  ADMIN_PASSWORD?: string;
  /** Mixed into every password hash, so a copy of the database alone is worth nothing. */
  AUTH_SECRET?: string;
  /** Address of the website for links in emails. "npm run deploy" fills it in. */
  APP_URL?: string;
  GMAIL_USER?: string;
  GMAIL_APP_PASSWORD?: string;
  BREVO_API_KEY?: string;
  RESEND_API_KEY?: string;
  MAIL_FROM?: string;
  /** Room for pictures of one organisation, in megabytes. */
  SPACE_MB?: string;
  /** Only while working on the website (scripts/dev.mjs): where Next.js shows the pages. */
  DEV_ADDRESS?: string;
};

type Bi = { en: string; bn: string };
/** Something went wrong that the person can understand and fix. The words go to the screen. */
export class Told extends Error {
  constructor(public say: Bi, public status = 400) { super(say.en); }
}
export function stop(en: string, bn: string, status?: number): never { throw new Told({ en, bn }, status); }

export const now = () => new Date().toISOString();
export const inFuture = (ms: number) => new Date(Date.now() + ms).toISOString();
export const MINUTE = 60_000, HOUR = 60 * MINUTE, DAY = 24 * HOUR;

export const json = (v: unknown) => (v === undefined || v === null ? null : JSON.stringify(v));

const b64 = (b: Uint8Array) => Buffer.from(b).toString('base64url');
export const randomText = (bytes: number) => b64(crypto.getRandomValues(new Uint8Array(bytes)));
export const newId = () => randomText(9).replace(/[-_]/g, 'x');
/** Short code in a link or QR code. No look-alike letters, and far too many to guess. */
export const newCode = () => { const A = '23456789abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ'; return [...crypto.getRandomValues(new Uint8Array(10))].map(b => A[b % A.length]).join(''); };

/** Compare two secrets without telling, by the time it takes, how much of them is the same. */
export async function same(a: string, b: string) {
  const [x, y] = await Promise.all([a, b].map(s => crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))));
  return crypto.subtle.timingSafeEqual(x, y);
}
export const fingerprint = async (s: string) => b64(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))));
