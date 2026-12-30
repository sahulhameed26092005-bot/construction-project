import { api, body, logOps } from '@/server/api';
import { HttpError, need, saveSetting } from '@/server/auth';
import { store } from '@/server/store';
/** Storage columns, their order, card order and combined-group shares. */
export const POST = api(async req => {
  const u = await need('projects', 'edit'), b = await body(req); if (u.role !== 'plan') throw new HttpError(403, 'Only Planning can change the columns.');
  if (b.groups) { const g = b.groups.slice(0, 60).map((x: any) => ({ id: String(x.id), name: String(x.name).slice(0, 80), color: /^#[0-9a-f]{6}$/i.test(x.color) ? x.color : '#5a6c86', combined: !!x.combined, shares: Object.fromEntries(Object.entries(x.shares ?? {}).map(([k, v]) => [k, Math.max(0, +(v as number) || 0)])) })); for (const x of g) if (x.combined) { const s = Object.values(x.shares as Record<string, number>).reduce((a, c) => a + c, 0); if (Math.abs(s - 100) > 0.01) throw new HttpError(400, `${x.name}: the shares add up to ${s.toFixed(2)}%. They must add up to 100%.`); } await saveSetting('groups', g); await store().apply(logOps(u, null, [{ action: 'Project columns changed', new: g.map((x: any) => x.name).join(', ') }])); }
  if (b.order) { const ps = new Map((await store().all<any>('plt_projects')).map(p => [p.id, p])), put = (b.order as string[]).map((id, i) => ps.get(id) && { ...ps.get(id), sort_order: i }).filter(Boolean); await store().apply([{ t: 'plt_projects', put }]); }
});
