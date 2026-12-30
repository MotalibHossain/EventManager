import type { Pass } from '@/lib/api';
import { passKey } from '@/lib/passkey';
import { stop, type Env } from './env';

// Passwords are never stored. The browser turns the password into a key that is slow to guess (src/lib/passkey.ts). Here the
// key is mixed with a salt and with AUTH_SECRET, which is not in the database. A stolen copy of the database opens nothing.

const text = (s: string) => new TextEncoder().encode(s);
const b64 = (b: ArrayBuffer | Uint8Array) => Buffer.from(b as Uint8Array).toString('base64url');

async function mix(key: string, salt: string, secret: string) {
  const k = await crypto.subtle.importKey('raw', text(secret || 'eventmanager'), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', k, text(`${salt}.${key}`)));
}

/** The key that came from the browser. Only a test website without https works it out by itself. */
export async function keyOf(email: string, pass: Pass, url: URL) {
  const key = String(pass?.key ?? '');
  if (/^[\w-]{43}$/.test(key)) return key;
  if (key || url.protocol === 'https:') stop('Please reload the page and try again.', 'পাতাটি আবার লোড করে চেষ্টা করুন।');
  return passKey(email, String(pass?.word ?? '').slice(0, 200));
}

/** version . salt . hash . was AUTH_SECRET mixed in */
export async function hashKey(env: Env, key: string) {
  const salt = b64(crypto.getRandomValues(new Uint8Array(16))), secret = env.AUTH_SECRET ?? '';
  return [1, salt, b64(await mix(key, salt, secret)), secret ? 1 : 0].join('.');
}
// Used when nobody has this email, so the answer takes the same time and gives nothing away.
const NOBODY = '1.AAAAAAAAAAAAAAAAAAAAAA.AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA.1';

export async function checkKey(env: Env, key: string, stored: string | null | undefined) {
  const [, salt, hash, mixed] = (stored || NOBODY).split('.'), found = await mix(key, salt, mixed === '1' ? (env.AUTH_SECRET ?? '') : ''), kept = Buffer.from(hash, 'base64url');
  return Boolean(stored) && found.byteLength === kept.byteLength && crypto.subtle.timingSafeEqual(found, kept);
}
/** An account made before AUTH_SECRET was set gets a better hash the next time its owner logs in. */
export const isOld = (env: Env, stored: string) => Boolean(env.AUTH_SECRET) && !stored.endsWith('.1');
