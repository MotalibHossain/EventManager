import type { Pass } from './api';

// A password is made slow to guess before it leaves the browser: 600,000 rounds of PBKDF2, as OWASP advises. The free plan
// of Cloudflare gives a request about 10 ms of computing, far too little for that, while a phone does it in a second.
// The website then mixes the result with its own secret and stores only that (src/server/passwords.ts).

const STEPS = 6, ROUNDS = 100_000; // Cloudflare's own limit is 100,000 rounds at a time
export const cleanEmail = (s: unknown) => String(s ?? '').normalize('NFC').trim().toLowerCase();

const bytes = (s: string) => new TextEncoder().encode(s);
const text = (b: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

export async function passKey(email: string, word: string) {
  const salt = bytes(`eventmanager\n${cleanEmail(email)}`);
  let key: BufferSource = bytes(word.normalize('NFKC'));
  for (let i = 0; i < STEPS; i++) key = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ROUNDS }, await crypto.subtle.importKey('raw', key, 'PBKDF2', false, ['deriveBits']), 256);
  return text(key as ArrayBuffer);
}

/** What the pages send. Without https, as on a phone that opens a test website in the same Wi-Fi, browsers offer no crypto; then the test website works it out. */
export const pass = async (email: string, word: string): Promise<Pass> => ({ word, key: typeof crypto !== 'undefined' && crypto.subtle ? await passKey(email, word) : '' });
