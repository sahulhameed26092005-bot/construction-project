import bcrypt from 'bcryptjs';
import { api, body, logOps } from '@/server/api';
import { ACCOUNTS, HttpError, need, startSession } from '@/server/auth';
import { store } from '@/server/store';
export const GET = api(async () => { await need('users'); const rows = new Map((await store().all<any>('plt_users')).map(r => [r.id, r])); return { users: ACCOUNTS().map(a => ({ ...a, name: rows.get(a.id)?.name || a.name, active: rows.get(a.id)?.active !== false, hasPassword: !!rows.get(a.id)?.password_hash })) }; });
export const POST = api(async req => {
  const u = await need('users', 'edit'), b = await body(req), a = ACCOUNTS().find(x => x.id === b.id); if (u.role !== 'plan' || !a) throw new HttpError(403, 'Not allowed.'); const old = (await store().one<any>('plt_users', a.id)) ?? { id: a.id, email: a.email, role: a.role, name: a.name, active: true, password_hash: null };
  const n = { ...old, email: a.email, role: a.role }, ch = []; if (b.name != null) { n.name = String(b.name).trim().slice(0, 80) || a.name; if (n.name !== old.name) ch.push({ action: 'User changed', field: 'name', old: old.name, new: n.name }); }
  if (b.active != null) { if (a.id === 'plan' && !b.active) throw new HttpError(400, 'The Planning account cannot be switched off.'); n.active = !!b.active; if (n.active !== old.active) ch.push({ action: n.active ? 'User switched on' : 'User switched off', new: a.email }); }
  if (b.password) { if (String(b.password).length < 10) throw new HttpError(400, 'Use at least 10 characters.'); n.password_hash = await bcrypt.hash(String(b.password).slice(0, 72), 11); ch.push({ action: 'User password changed', new: a.email }); }
  await store().apply([{ t: 'plt_users', put: [n] }, ...logOps(u, null, ch)]); if (b.password && a.id === u.id) await startSession(u);
});
