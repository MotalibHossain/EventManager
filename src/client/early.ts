import { api } from './api';
import { prepare } from './router';

/** Asks for what a page of the app will need: who is logged in, and for them the data of the page. */
export function early(path: string) {
  const [, page, id] = path.split(/[?#]/)[0].split('/');
  prepare('me', () => api.me());
  if (!/(^|; )em_in=1/.test(document.cookie)) return;
  if (page === 'events' && id) prepare(`event ${id}`, () => api.bundle(id)); else if (['events', 'designs', 'settings', 'app'].includes(page)) prepare('home', () => api.home());
}
