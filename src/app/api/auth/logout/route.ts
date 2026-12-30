import { cookies } from 'next/headers';
import { api, logOps, noticeOps } from '@/server/api';
import { COOKIE, currentUser } from '@/server/auth';
import { store } from '@/server/store';
export const POST = api(async () => { const u = await currentUser(); (await cookies()).delete(COOKIE); if (u) await store().apply([...logOps(u, null, [{ action: 'Sign-out' }]), ...(await noticeOps(u, 'logout', null, `${u.name} signed out`))]); });
