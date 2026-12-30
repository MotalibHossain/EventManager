import { renderToStaticMarkup } from 'react-dom/server';
import type { Lang } from '@/cards/types';
import { SiteLogo } from '@/components/SiteLogo';
import { LOGO } from '@/components/site/logo-size';
import { changedOnly, cleanSite, colorsOf, drawn, inColours, isOriginal, logoUrl, lookTag, said, SITE, siteOf, type Site } from '@/lib/site';
import { linesOf, placesOf, renamed } from '@/site/places';
import { fingerprint, stop, type Env } from './env';
import { picture } from './files';
import { readCookie, type Ctx, type Member } from './session';

// The website itself: what the super admin has set for it, and the pages. Next.js has made the pages as files (npm run build).
// Before one is sent, the settings are written into it: the name, the colours, the contact and the parts that are shown. The
// same settings travel along as data, so React in the browser fills the page with the same words (src/client/site.tsx).

type Now = { site: Site; signups: boolean; at: number };
let held: Now | null = null;
/** The settings are asked for at most once a minute, so a page rarely waits for the database. */
export async function theSite(env: Env): Promise<Now> {
  if (held && Date.now() - held.at < 60_000) return held;
  try {
    const rows = new Map((await env.DB.prepare(`select key, value from site where key in ('look', 'signups')`).all<{ key: string; value: string }>()).results.map(r => [r.key, r.value]));
    held = { site: siteOf(JSON.parse(rows.get('look') ?? '{}')), signups: rows.get('signups') !== 'closed', at: Date.now() };
  } catch (e) {
    // The first page has to open even while the database does not answer.
    console.error(e);
    held = { site: held?.site ?? siteOf(null), signups: held?.signups ?? true, at: Date.now() - 50_000 };
  }
  return held;
}
export const forgetSite = () => { held = null; };

/** Change the settings of the website. Only what differs from the first values is kept. */
export const saveSite = async (c: Member, patch: Partial<Site>): Promise<Partial<Site>> => {
  const row = await c.env.DB.prepare(`select value from site where key = 'look'`).first<{ value: string }>(), good = cleanSite(patch);
  if (good.logo && !(await c.env.DB.prepare('select 1 from files where space_id = ? and id = ?').bind(c.who.space, good.logo.id).first())) stop('This picture was not found', 'ছবিটি পাওয়া যায়নি', 404);
  const next = changedOnly({ ...(JSON.parse(row?.value ?? '{}') as Partial<Site>), ...good });
  await c.env.DB.prepare(`insert into site (key, value) values ('look', ?) on conflict (key) do update set value = excluded.value`).bind(JSON.stringify(next)).run();
  forgetSite();
  return next;
};

/** A file of the website. While working on it, Next.js has them and not Cloudflare. */
export const fileOf = (c: Ctx, path: string) => (c.env.DEV_ADDRESS ? fetch(new URL(path, c.env.DEV_ADDRESS)) : c.env.ASSETS.fetch(new Request(new URL(path, c.url))));

/** The settings as data for the pages. All of them are public. */
const dataOf = ({ site, signups }: Now) => JSON.stringify({ look: changedOnly(site), signups }).replace(/</g, '\\u003c');
export const settings = async (c: Ctx) => new Response(dataOf(await theSite(c.env)), { headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

/** The logo of the website. It is the only picture of the super admin that everybody may see. */
export async function siteLogo(c: Ctx) {
  const { site } = await theSite(c.env);
  const f = site.logo && (await c.env.DB.prepare(`select mime, coalesce(thumb, data) as data from files where space_id = 'super' and id = ?`).bind(site.logo.id).first<{ mime: string; data: string }>());
  return f ? picture(f.data, f.mime, c.url.searchParams.get('v') === site.logo!.id ? 'public, max-age=31536000, immutable' : 'public, max-age=300') : new Response('Not found', { status: 404 });
}

/** A drawing in the colours of the website: /t/<main colour><accent>/art/hall.svg. A `-` after the colours leaves out the letters on the desk. */
export async function siteDrawing(c: Ctx) {
  const [, key, plain, file] = c.url.pathname.match(/^\/t\/([0-9a-f]{12})(-?)(\/(?:art|brand)\/[\w-]+\.svg|\/favicon\.svg)$/) ?? [], r = file && (await fileOf(c, file));
  if (!r || !r.ok) return new Response('Not found', { status: 404 });
  const svg = await r.text();
  return new Response(inColours(plain ? svg.replace(/<g class="em">.*?<\/g>/gs, '') : svg, key), { headers: { 'content-type': 'image/svg+xml', 'cache-control': 'public, max-age=604800', 'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox" } });
}

// ---- The pages ----

const safe = (s: string) => s.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
/** The public pages by their address, without a slash at the end. */
const PAGES = new Map<string, { lang: Lang; file: string; name: string }>((['', 'privacy', 'terms'] as const).flatMap(p => [[`/${p}`, { lang: 'en', file: `/${p}`, name: p }], [p ? `/bn/${p}` : '/bn', { lang: 'bn', file: p ? `/bn/${p}` : '/bn', name: p }]]));
const addressOf = (lang: Lang, name: string) => (lang === 'bn' ? `/bn/${name}` : `/${name}`);

/** The name of the website instead of the first one, and the drawings in its colours. The programs of the page stay as they are. */
const dressed = (html: string, s: Site) => html.split(/(<script[\s\S]*?<\/script>)/).map((part, i) => (i % 2 ? part : renamed(part, s, safe).replace(/((?:src|href)=")(\/(?:art|brand)\/[\w-]+\.svg|\/favicon\.svg)"/g, (_, a: string, file: string) => `${a}${drawn(s, file)}"`))).join('');

type Ready = { html: string; tag: string; rules: string };
/** The browser runs only programs of this website. Next.js writes a few lines of its own into each page; they are allowed by their fingerprint. */
async function rulesFor(html: string) {
  const inline = [...html.matchAll(/<script(?![^>]*\bsrc=)(?![^>]*application\/json)[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]);
  const prints = await Promise.all([...new Set(inline)].map(async text => `'sha256-${Buffer.from(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))).toString('base64')}'`));
  return contentRules(prints.join(' '));
}
export const contentRules = (more = '') => `default-src 'self'; script-src 'self' 'wasm-unsafe-eval'${more && ` ${more}`}; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' data: blob: https://is.gd; worker-src 'self' blob:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'`;

/** Pages with the settings already in them. A page is only put together again after a change. */
const ready = new Map<string, Ready>();
async function filled(c: Ctx, now: Now, file: string, lang?: Lang) {
  const key = `${file}|${now.signups}|${JSON.stringify(changedOnly(now.site))}`, had = ready.get(key);
  if (had) return had;
  const raw = await fileOf(c, file);
  if (!raw.ok) return null;
  const s = now.site, look = lookTag(s);
  const r = new HTMLRewriter()
    .on('head', { element(e) { e.append(`<script type="application/json" id="site">${dataOf(now)}</script>${look && `<style id="look">${look}</style>`}`, { html: true }); } })
    .on('meta[name="theme-color"]', { element(e) { e.setAttribute('content', colorsOf(s).main); } })
    .on('link[rel="icon"]', { element(e) { if (s.logo) e.setAttribute('href', logoUrl(s)); } });
  const html = dressed(await (lang ? fillPage(r, now, lang) : r).transform(raw).text(), s), page = { html, tag: `"${(await fingerprint(html)).slice(0, 22)}"`, rules: await rulesFor(html) };
  if (ready.size > 30) ready.clear();
  ready.set(key, page);
  return page;
}
function send(c: Ctx, page: Ready | null, more: Record<string, string>, status = 200) {
  if (!page) return new Response('Not found', { status: 404 });
  const headers = { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache', vary: 'cookie', etag: page.tag, 'content-security-policy': page.rules, ...more };
  return status === 200 && c.req.headers.get('if-none-match')?.replace(/^W\//, '') === page.tag ? new Response(null, { status: 304, headers }) : new Response(page.html, { status, headers });
}

/** The first page and the policies. Gives back nothing when the address is not one of theirs. */
export async function publicPage(c: Ctx): Promise<Response | null> {
  const path = c.url.pathname.replace(/(.)\/+$/, '$1'), page = PAGES.get(path);
  if (!page) return null;
  const now = await theSite(c.env), { site } = now, right = addressOf(page.lang, page.name), to = (lang: Lang) => new Response(null, { status: 302, headers: { location: addressOf(lang, page.name) + c.url.search, 'cache-control': 'no-store' } });
  if (!site.langs.includes(page.lang)) return to(site.langs[0]);
  // Where Bangla comes first, the plain address leads there, until somebody has chosen English.
  if (site.langs[0] === 'bn' && page.lang === 'en' && c.url.search !== '?en' && !readCookie(c.req, 'lang')) return to('bn');
  if (c.url.pathname !== right) return Response.redirect(new URL(right + c.url.search, c.url).href, 301);
  return send(c, await filled(c, now, page.file, page.lang), { 'x-robots-tag': site.search ? 'all' : 'noindex, nofollow' });
}

/** Writes the settings into the places that the page marks (src/site/places.ts). */
function fillPage(r: HTMLRewriter, { site: s, signups }: Now, lang: Lang) {
  const { text, link, on } = placesOf(s, signups, lang), logo = isOriginal(s) ? '' : renderToStaticMarkup(SiteLogo({ site: s, lang, dark: true, className: LOGO })).replace(/<link [^>]*>/g, ''); // React asks for the picture early, but not in this place
  return r
    .on('html', { element(e) { e.setAttribute('lang', lang); } })
    .on('[data-if]', { element(e) { if (!on[e.getAttribute('data-if')!]) e.remove(); } })
    .on('[data-unless]', { element(e) { if (on[e.getAttribute('data-unless')!]) e.remove(); } })
    .on('[data-s]', { element(e) { const v = text[e.getAttribute('data-s')!]; if (v) e.setInnerContent(linesOf(v).map(safe).join('<br>'), { html: true }); } })
    .on('[data-href]', { element(e) { const v = link[e.getAttribute('data-href')!]; if (v) e.setAttribute('href', v); } })
    .on('[data-logo]', { element(e) { if (logo) e.setInnerContent(logo, { html: true }); } })
    // With sign-up closed, only people who have an account can create an event.
    .on('a[data-new]', { element(e) { if (!signups) e.setAttribute('href', '/login?next=new'); } })
    .on('a[data-lang="en"]', { element(e) { if (s.langs[0] === 'bn') e.setAttribute('href', `${e.getAttribute('href')}?en`); } });
}

// ---- The app ----

const ONE = /^\/(login|signup|forgot|reset|verify|events|designs|settings|account|admin|app)\/?$/;
/** The file that Next.js has made for an address of the app. All events share one file, and so do all designs. */
const fileFor = (path: string) => path.match(ONE)?.[1] ?? (/^\/events\/[^/]+(\/[^/]+)?\/?$/.test(path) ? 'events/_' : /^\/designs\/[^/]+\/edit\/?$/.test(path) ? 'designs/_/edit' : null);

export async function appPage(c: Ctx) {
  const file = fileFor(c.url.pathname);
  return send(c, await filled(c, await theSite(c.env), `/${file ?? 'not-found'}`), {}, file ? 200 : 404);
}
/** Moving from page to page, Next.js asks for small files beside the page, for example /events/<number>.txt. */
export async function appPart(c: Ctx) {
  const path = c.url.pathname, there = await c.env.ASSETS.fetch(c.req);
  if (there.status !== 404) return there;
  if (path === '/bn/index.txt') return c.env.ASSETS.fetch(new Request(new URL('/bn.txt', c.url))); // an address with a slash at its end
  const part = path.match(/\/(__next\.[^/]*\.txt)$/)?.[1], file = fileFor(part ? path.slice(0, -part.length - 1) : path.slice(0, -4));
  return file?.includes('_') ? c.env.ASSETS.fetch(new Request(new URL(part ? `/${file}/${part}` : `/${file}.txt`, c.url))) : there;
}

const MANIFEST = {
  name: 'EventManager',
  short_name: 'EventManager',
  description: 'Your event. Your members. One place.',
  id: '/events',
  start_url: '/events',
  display: 'standalone',
  background_color: '#0B3C6F',
  theme_color: '#0B3C6F',
  icons: [
    {
      src: '/brand/icon-192.png',
      sizes: '192x192',
      type: 'image/png'
    },
    {
      src: '/brand/icon-512.png',
      sizes: '512x512',
      type: 'image/png'
    },
    {
      src: '/brand/icon-maskable.png',
      sizes: '512x512',
      type: 'image/png',
      purpose: 'maskable'
    }
  ]
};
/** What a phone needs to put the website on its home screen. */
export async function manifest(c: Ctx) {
  const { site: s } = await theSite(c.env), m: Record<string, unknown> = { ...MANIFEST }, name = said(s.name, s.langs[0]), main = colorsOf(s).main;
  if (!isOriginal(s) || main !== SITE.main) Object.assign(m, { name, short_name: name.slice(0, 30), description: said(s.tagline, s.langs[0]) || name, background_color: main, theme_color: main }, s.logo && { icons: [{ src: logoUrl(s), sizes: `${s.logo.w}x${s.logo.h}`, type: 'image/png' }] });
  return Response.json(m, { headers: { 'content-type': 'application/manifest+json', 'cache-control': 'public, max-age=3600' } });
}
