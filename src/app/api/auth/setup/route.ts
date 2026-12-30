import bcrypt from 'bcryptjs';
import { api, body, logOps } from '@/server/api';
import { ACCOUNTS, HttpError, ip, limit, same, setupCode, startSession } from '@/server/auth';
import { store } from '@/server/store';
/** Sets the first Planning password. Closed as soon as Planning has a password. */
export const POST = api(async req => {
  if (store().demo) throw new HttpError(404, 'Not found.'); await limit('setup:' + (await ip()), 8); await limit('setup', 40);
  const u = ACCOUNTS().find(a => a.id === 'plan')!, b = await body(req); if (!u.email) throw new HttpError(400, 'Add PLAN_EMAIL to the environment variables, redeploy, and try again.');
  const row = await store().one<any>('plt_users', 'plan'); if (row?.password_hash) throw new HttpError(403, 'Setup is already complete. Please sign in.');
  const { code } = await setupCode(); if (!same(String(b.code ?? '').trim(), code)) throw new HttpError(403, 'The setup code is not correct.'); if (String(b.password ?? '').length < 10) throw new HttpError(400, 'Use at least 10 characters.');
  await store().apply([{ t: 'plt_settings', del: ['setup_code'] }, { t: 'plt_users', put: [{ id: 'plan', email: u.email, role: 'plan', name: row?.name ?? u.name, active: true, password_hash: await bcrypt.hash(String(b.password).slice(0, 72), 11) }] }, ...logOps(u, null, [{ action: 'First password set' }])]); await startSession(u);
});
