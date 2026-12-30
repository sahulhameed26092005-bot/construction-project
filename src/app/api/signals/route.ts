import { api, body } from '@/server/api';
import { currentUser, HttpError, openProject } from '@/server/auth';
import { store } from '@/server/store';
/** A small check every few seconds: is there something new? It also records who is online. */
export const POST = api(async req => {
  const u = await currentUser(); if (!u) throw new HttpError(401, 'Your session has ended. Please sign in again.'); const b = await body(req); let rev: number | null = null;
  if (b.project) rev = (await openProject(u, String(b.project))).rev;
  await store().apply([{ t: 'plt_presence', put: [{ id: u.id, who: u.name, role: u.role, project_id: b.project ?? null, page: String(b.page ?? '').slice(0, 100), at: new Date().toISOString() }] }]);
  return { rev, unread: u.role === 'plan' ? (await store().all('plt_notifications', { read: false }, { limit: 100 })).length : 0 };
});
