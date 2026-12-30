import bcrypt from 'bcryptjs';
import { api, body, logOps, noticeOps } from '@/server/api';
import { ACCOUNTS, HttpError, clearLimit, ip, limit, startSession } from '@/server/auth';
import { store } from '@/server/store';
const DUMMY = bcrypt.hashSync('no-such-account', 10);
export const POST = api(async req => {
  const { email, password } = await body(req), e = String(email ?? '').trim().toLowerCase(), k = 'login:' + e; await limit(k); await limit('ip:' + (await ip()), 40);
  const u = ACCOUNTS().find(a => a.email && a.email === e), row = u && (await store().one<any>('plt_users', u.id));
  const ok = await bcrypt.compare(String(password ?? '').slice(0, 200), row?.password_hash || DUMMY);
  if (!u || !row?.password_hash || !ok || row.active === false) throw new HttpError(401, 'The email or password is not correct.');
  clearLimit(k); await startSession(u); await store().apply([...logOps(u, null, [{ action: 'Sign-in' }]), ...(await noticeOps(u, 'login', null, `${u.name} signed in`))]);
});
