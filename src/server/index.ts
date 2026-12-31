import { clean } from './accounts';
import { api, failed, fromHere } from './api';
import { splitClub } from '@/lib/link';
import { pageIn } from '@/lib/short';
import type { Env } from './env';
import { saveFile, showFile, tidy } from './files';
import { calendar, card, invitation, logo, memberPage } from './pages';
import { register } from './register';
import { whoIs, type Ctx, type Member } from './session';
import { appPage, appPart, contentRules, manifest, publicPage, settings, siteDrawing, siteLogo } from './site';

// The Worker, the part of the website that runs at Cloudflare. Next.js has made the pages, programs and pictures as files, and
// Cloudflare serves most of them by itself. This arrives here: the pages, into which the settings of the website are written
// (site.ts), the API (/api), the pictures of an organisation (/files), the page of an event for its members (/e), the page
// behind the QR code of a card (/c), the invitation of one person (/i) and the registration form (/r). The name of the organisation may
// stand in front of the last four: /iTechEys/i/CODE. Which addresses come here first is listed in
// wrangler.jsonc, under run_worker_first.

/** What a browser may do on these pages: only use things of this website. */
const RULES: Record<string, string> = {
  'content-security-policy': contentRules(),
  'strict-transport-security': 'max-age=31536000',
  'x-content-type-options': 'nosniff',
  'x-frame-options': 'DENY',
  'referrer-policy': 'same-origin',
  'permissions-policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  'x-robots-tag': 'noindex, nofollow',
};
function guard(r: Response, extra: Headers) {
  const out = new Response(r.body, r);
  for (const [k, v] of Object.entries(RULES)) if (!out.headers.has(k)) out.headers.set(k, v);
  extra.forEach((v, k) => out.headers.append(k, v));
  return out;
}

async function answer(c: Ctx): Promise<Response> {
  const { pathname } = c.url, [, first, second = '', third] = pathname.split('/'), get = c.req.method === 'GET' || c.req.method === 'HEAD';
  if (first === 'api') {
    if (second !== 'files') return api(c, second);
    if (c.req.method !== 'POST' || c.req.headers.get('x-em') !== '1' || !fromHere(c) || !c.who) return new Response('Please log in', { status: 401 });
    return Response.json(await saveFile(c as Member));
  }
  if (first === 'files' && get) return showFile(c, second);
  if (first === 'e' && get) return third === 'calendar' ? calendar(c, second) : third === 'logo' ? logo(c, second) : memberPage(c, second);
  if (first === 'c') return card(c, second);
  if (first === 'i') return third === 'calendar' && get ? calendar(c, second, true) : third === 'logo' && get ? logo(c, second, 'person') : invitation(c, second);
  if (first === 'r') return third === 'logo' && get ? logo(c, second, 'form') : register(c, second);
  if (!get) return new Response('Not allowed', { status: 405 });
  if (first === 'manifest.webmanifest') return manifest(c);
  if (first === 'site') return second === 'logo' ? siteLogo(c) : second === 'settings' ? settings(c) : new Response('Not found', { status: 404 });
  if (first === 's' && second && get) {
    const row = await c.env.DB.prepare('select long from shorts where code = ?').bind(second).first<{ long: string }>(), page = pageIn(row?.long);
    if (page) return new Response(null, { status: 302, headers: { location: page, 'cache-control': 'no-store' } });
    return new Response('Not found', { status: 404 });
  }
  if (first === 't') return siteDrawing(c);
  if (/^\/(bn|events|designs)\/.*\.txt$/.test(pathname)) return appPart(c);
  if (/\.\w{2,5}$/.test(pathname)) return new Response('Not found', { status: 404 });
  return (await publicPage(c)) ?? appPage(c);
}

export default {
  async fetch(req, env, ctx) {
    // While working on the website, requests come through Next.js. The browser sees its address, not this one.
    const url = new URL(req.url), seen = env.DEV_ADDRESS && req.headers.get('x-forwarded-host'), out = new Headers();
    if (seen) url.host = seen;
    // Problems of work that goes on after the answer, such as sending an email, are written to the log of Cloudflare.
    const later: Ctx['later'] = work => ctx.waitUntil(work.catch(e => console.error(e)));
    try {
      const named = splitClub(url.pathname);
      if (named) url.pathname = named.path;
      const personal = /^\/(api|files|c)\//.test(url.pathname);
      const c: Ctx = { env, req, url, out, later, club: named?.club, who: personal ? await whoIs(env, req, url, later) : null };
      return guard(await answer(c), out);
    } catch (e) { return guard(failed(e), out); }
  },
  async scheduled(_, env, ctx) { ctx.waitUntil((async () => { await clean(env); await tidy(env); })()); },
} satisfies ExportedHandler<Env>;
