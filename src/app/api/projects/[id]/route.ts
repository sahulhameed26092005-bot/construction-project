import bcrypt from 'bcryptjs';
import { api, body, logOps, save, signal, type Change } from '@/server/api';
import { HttpError, limit, need, openProject, projectPw } from '@/server/auth';
import { loadBundle } from '@/server/projects';
import { cleanProject } from '@/server/project-input';
import { PROJECT_TABLES } from '@/server/schema';
import { store } from '@/server/store';
import { weightsOf, carriesWeight } from '@/lib/engine';
import type { Project } from '@/lib/types';
type P = { id: string };
export const GET = api<P>(async (_r, { id }) => { const u = await need('projects'); return loadBundle(u, await openProject(u, id)); });
export const PATCH = api<P>(async (req, { id }) => {
  const u = await need('projects', 'edit'), p = await openProject(u, id), b = await body(req); if (u.role !== 'plan') throw new HttpError(403, 'Only Planning can change project details.');
  const f = cleanProject(b.project ?? {}, true), n = { ...p, ...f } as Project, ch: Change[] = Object.keys(f).filter(k => JSON.stringify((p as any)[k] ?? null) !== JSON.stringify(f[k] ?? null)).map(k => ({ action: 'Project details changed', field: k, old: (p as any)[k], new: f[k] }));
  if (n.weight_method === 'boq' && p.weight_method !== 'boq') {
    const probe = await loadBundle(u, n), boq = await boqAmounts(id); if (!probe.activities.filter(carriesWeight).every(a => (boq[a.id] ?? 0) > 0)) throw new HttpError(400, 'BOQ weightage can be used only when every activity that carries weight has a BOQ amount.'); weightsOf(probe, boq);
  }
  const ops = [];
  if (b.values) { const old = (await store().one<any>('plt_project_values', id)) ?? { id, project_id: id }, v = { ...old }; for (const k of ['contract_value', 'approved_budget', 'retention_pct', 'advance', 'actual_cost']) if (k in b.values) { const x = b.values[k]; v[k] = x === '' || x == null ? null : +x; if (v[k] !== null && !isFinite(v[k])) throw new HttpError(400, 'An amount is not a number.'); if (v[k] !== (old[k] ?? null)) ch.push({ action: 'Contract values changed', field: k, old: old[k], new: v[k] }); } ops.push({ t: 'plt_project_values', put: [v] }); }
  await save(n, [...ops, ...logOps(u, n, ch)]);
});
async function boqAmounts(id: string) { const [i, r] = await Promise.all([store().all<any>('plt_boq_items', { project_id: id }), store().all<any>('plt_boq_rates', { project_id: id })]), m = new Map(r.map(x => [x.id, x.rate])), o: Record<string, number> = {}; for (const x of i) for (const l of x.links ?? []) o[l.id] = (o[l.id] ?? 0) + (x.quantity || 0) * (m.get(x.id) || 0) * ((l.share ?? 100 / x.links.length) / 100); return o; }
export const DELETE = api<P>(async (req, { id }) => {
  const u = await need('projects', 'edit'), p = await openProject(u, id), b = await body(req); if (u.role !== 'plan') throw new HttpError(403, 'Only Planning can delete projects.');
  if (b.confirm !== p.name) throw new HttpError(400, 'Type the project name to confirm.');
  const pw = await projectPw(id); if (pw) { await limit('pdel:' + id); if (!(await bcrypt.compare(String(b.password ?? ''), pw.hash))) throw new HttpError(403, 'The project password is not correct.'); }
  const s = store(), ops = await Promise.all(PROJECT_TABLES.map(async t => ({ t, del: (await s.all(t, { project_id: id })).map(r => r.id) }))), files = ops.find(o => o.t === 'plt_files')!.del;
  await s.apply([...ops.filter(o => o.del.length), { t: 'plt_projects', del: [id] }, { t: 'plt_settings', del: ['pw:' + id, 'approved:' + id] }, ...logOps(u, p, [{ action: 'Project deleted' }])]); await s.delFiles(files); await signal(id);
});
