import { api, body, logOps } from '@/server/api';
import { HttpError, maxLevel, need, rights, saveSetting, setting, ACCOUNTS } from '@/server/auth';
import { store } from '@/server/store';
import { MODULES, type Module } from '@/lib/registers';
export const GET = api(async () => { await need('access'); const o: any = {}; for (const a of ACCOUNTS()) o[a.id] = { now: await rights(a), max: Object.fromEntries((Object.keys(MODULES) as Module[]).map(m => [m, maxLevel(a.role, m)])) }; return o; });
export const POST = api(async req => { const u = await need('access', 'edit'), b = await body(req); if (u.role !== 'plan' || !['admin', 'plan', 'site'].includes(b.id) || !(b.module in MODULES) || !['none', 'view', 'edit'].includes(b.level)) throw new HttpError(400, 'Not valid.'); const a = await setting<any>('access', {}), old = a[b.id]?.[b.module]; (a[b.id] ??= {})[b.module] = b.level; await saveSetting('access', a); await store().apply(logOps(u, null, [{ action: 'Access changed', section: MODULES[b.module as Module], field: b.id, old: old ?? 'default', new: b.level }])); });
