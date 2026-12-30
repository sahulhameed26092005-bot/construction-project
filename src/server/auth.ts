import crypto from 'node:crypto';
import { cookies, headers } from 'next/headers';
import type { Role } from '@/lib/config';
import { MODULES, SITE_EDIT, SITE_NONE, type Module } from '@/lib/registers';
import type { Project } from '@/lib/types';
import { store, supaKey } from './store';

export class HttpError extends Error { constructor(public status: number, msg: string) { super(msg); } }
export interface User { id: string; email: string; name: string; role: Role }
const g = globalThis as unknown as { __pltSecret?: string; __pltHits?: Map<string, number[]> };
/** Without SESSION_SECRET a live site makes its signing key from the database key, which only the server knows. */
const secret = () => process.env.SESSION_SECRET || (supaKey() ? crypto.createHmac('sha256', supaKey()!).update('infronex-session-v1').digest('hex') : '') || (g.__pltSecret ??= crypto.randomBytes(32).toString('hex'));
export const mac = (s: string) => crypto.createHmac('sha256', secret()).update(s).digest('base64url');
export const same = (a: string, b: string) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && crypto.timingSafeEqual(x, y); };
export function sign(o: object, seconds: number) { const p = Buffer.from(JSON.stringify({ ...o, exp: Date.now() + seconds * 1000 })).toString('base64url'); return p + '.' + mac(p); }
export function verify<T>(tok?: string | null): T | null {
  if (!tok) return null; const [p, s] = tok.split('.'); if (!p || !s || !same(s, mac(p))) return null;
  try { const o = JSON.parse(Buffer.from(p, 'base64url').toString()); return o.exp > Date.now() ? o : null; } catch { return null; }
}
export const COOKIE = 'plt_session', HOURS = 12;
export const ACCOUNTS = (): User[] => [
  { id: 'admin', role: 'admin', name: 'Admin', email: (process.env.ADMIN_EMAIL || (store().demo ? 'admin@demo.local' : '')).toLowerCase() },
  { id: 'plan', role: 'plan', name: 'Planning', email: (process.env.PLAN_EMAIL || (store().demo ? 'planning@demo.local' : '')).toLowerCase() },
  { id: 'site', role: 'site', name: 'Site user', email: (process.env.USER_EMAIL || (store().demo ? 'site@demo.local' : '')).toLowerCase() },
];
export async function currentUser(): Promise<User | null> {
  const s = verify<{ id: string; pv: string }>((await cookies()).get(COOKIE)?.value); if (!s) return null;
  const u = ACCOUNTS().find(a => a.id === s.id && a.email); if (!u) return null;
  const row = await store().one<{ name: string; active: boolean; password_hash: string }>('plt_users', u.id);
  if (row?.active === false || s.pv !== passVersion(row?.password_hash)) return null;
  return { ...u, name: row?.name || u.name };
}
export const passVersion = (hash?: string | null) => (hash ? mac('pv' + hash).slice(0, 12) : '');
export async function startSession(u: User) {
  const row = await store().one<{ password_hash: string }>('plt_users', u.id);
  (await cookies()).set(COOKIE, sign({ id: u.id, pv: passVersion(row?.password_hash) }, HOURS * 3600), { httpOnly: true, sameSite: 'lax', secure: !store().demo, path: '/', maxAge: HOURS * 3600 });
}
/** At most `max` attempts per key in 15 minutes. */
export async function limit(k: string, max = 8) {
  const m = (g.__pltHits ??= new Map<string, number[]>()), now = Date.now(), h = (m.get(k) ?? []).filter(t => now - t < 9e5);
  if (h.length >= max) throw new HttpError(429, 'Too many attempts. Please wait 15 minutes and try again.'); h.push(now); m.set(k, h);
}
export const clearLimit = (k: string) => g.__pltHits?.delete(k);
export const ip = async () => (await headers()).get('x-forwarded-for')?.split(',')[0] ?? 'local';

export type Level = 'none' | 'view' | 'edit';
export const setting = async <T>(id: string, def: T): Promise<T> => ((await store().one<{ value: T }>('plt_settings', id))?.value ?? def);
export const saveSetting = (id: string, value: unknown) => store().apply([{ t: 'plt_settings', put: [{ id, value }] }]);
export function maxLevel(role: Role, m: Module): Level { if (role === 'plan') return 'edit'; if (role === 'admin') return 'view'; return SITE_NONE.includes(m) ? 'none' : SITE_EDIT.includes(m) ? 'edit' : 'view'; }
const ORDER: Level[] = ['none', 'view', 'edit'];
export async function rights(u: User): Promise<Record<Module, Level>> {
  const a = await setting<Record<string, Record<string, Level>>>('access', {}), out = {} as Record<Module, Level>;
  for (const m of Object.keys(MODULES) as Module[]) { const mx = maxLevel(u.role, m), w = a[u.id]?.[m] ?? mx; out[m] = u.role === 'plan' && (m === 'access' || m === 'users') ? 'edit' : ORDER[Math.min(ORDER.indexOf(mx), ORDER.indexOf(w))]; }
  return out;
}
export async function need(m: Module, l: 'view' | 'edit' = 'view'): Promise<User> {
  const u = await currentUser(); if (!u) throw new HttpError(401, 'Your session has ended. Please sign in again.');
  if (l === 'edit' && u.role === 'admin') throw new HttpError(403, 'The Admin account is view only.');
  const r = (await rights(u))[m]; if (ORDER.indexOf(r) < ORDER.indexOf(l)) throw new HttpError(403, 'Your account does not have the right to do this.');
  return u;
}
/** The one-time code for the first password: CRON_SECRET, or a code the site writes into plt_settings (row "setup_code"), which only the database owner can read. */
export async function setupCode(): Promise<{ code: string; from: 'env' | 'table' }> {
  const env = process.env.CRON_SECRET ?? ''; if (env.length >= 16) return { code: env, from: 'env' };
  let code = await setting('setup_code', ''); if (!code) { const A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; code = Array.from({ length: 12 }, () => A[crypto.randomInt(A.length)]).join(''); await saveSetting('setup_code', code); }
  return { code, from: 'table' };
}
interface Pw { hash: string; v: string }
export const projectPw = (id: string) => setting<Pw | null>('pw:' + id, null);
export const unlockToken = (u: User, id: string, v: string) => sign({ u: u.id, p: id, v }, HOURS * 3600);
/** Checks hidden projects and project passwords, then returns the project. */
export async function openProject(u: User, id: string): Promise<Project> {
  const [p, hidden] = await Promise.all([store().one<Project>('plt_projects', id), setting<Record<string, string[]>>('hidden', {})]);
  if (!p || (u.role !== 'plan' && hidden[id]?.includes(u.id))) throw new HttpError(404, 'This project was not found.');
  if (u.role === 'site') { const pw = await projectPw(id); if (pw) { const t = verify<{ u: string; p: string; v: string }>((await headers()).get('x-plt-unlock')); if (!t || t.u !== u.id || t.p !== id || t.v !== pw.v) throw new HttpError(423, 'This project needs its password.'); } }
  return p;
}
