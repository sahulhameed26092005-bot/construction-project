import { api, body, logOps, noticeOps } from '@/server/api';
import { ACCOUNTS, HttpError, startSession } from '@/server/auth';
import { store } from '@/server/store';
/** One-click sign-in. Works only in the local demo mode. */
export const POST = api(async req => {
  if (!store().demo) throw new HttpError(404, 'Not found.'); const { role } = await body(req), u = ACCOUNTS().find(a => a.id === role); if (!u) throw new HttpError(400, 'Choose an account.');
  await startSession(u); await store().apply([...logOps(u, null, [{ action: 'Sign-in' }]), ...(await noticeOps(u, 'login', null, `${u.name} signed in`))]);
});
