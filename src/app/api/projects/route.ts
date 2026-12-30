import { api, body, logOps } from '@/server/api';
import { HttpError, need, projectPw, setting } from '@/server/auth';
import { checkLinks, cleanField, PLAN_FIELDS, refreshDates, summary } from '@/server/projects';
import { store } from '@/server/store';
import { uid } from '@/lib/format';
import type { Activity, Link, Location, Project } from '@/lib/types';
import { cleanProject } from '@/server/project-input';
export const GET = api(async () => {
  const u = await need('projects'), [ps, hidden, groups] = await Promise.all([store().all<Project>('plt_projects', {}, { order: 'sort_order' }), setting<Record<string, string[]>>('hidden', {}), setting<any[]>('groups', [])]);
  const seen = ps.filter(p => u.role === 'plan' || !hidden[p.id]?.includes(u.id)), ids = new Set(seen.map(p => p.id));
  const projects = await Promise.all(seen.map(async p => { const locked = !!(await projectPw(p.id)); return { ...p, locked, hiddenFrom: u.role === 'plan' ? hidden[p.id] ?? [] : undefined, sum: locked && u.role === 'site' ? null : await summary(u, p) }; }));
  return { projects, groups: groups.map(g => ({ ...g, shares: Object.fromEntries(Object.entries(g.shares ?? {}).filter(([k]) => ids.has(k))) })) };
});
export const POST = api(async req => {
  const u = await need('projects', 'edit'), b = await body(req); if (u.role !== 'plan') throw new HttpError(403, 'Only Planning can create projects.');
  if (b.approved !== true) throw new HttpError(400, 'The schedule must be approved before the project is saved.');
  const id = uid(), acts: any[] = b.activities ?? [], locs: Location[] = b.locations ?? [], links: Link[] = b.links ?? [], now = new Date().toISOString();
  if (!acts.length) throw new HttpError(400, 'Add at least one activity.'); if (acts.length > 10000) throw new HttpError(400, 'A project can have at most 10,000 activities.');
  const ids = acts.map(a => String(a.id)); if (new Set(ids).size !== ids.length) throw new HttpError(400, 'Two activities have the same id.'); checkLinks(ids, links);
  const map = new Map<string, string>(); [...ids, ...locs.map(l => l.id)].forEach(i => map.set(i, uid())); const m = (i: string | null) => (i ? map.get(i) ?? null : null);
  const activities = acts.map((a, i) => {
    const r: any = { id: m(a.id), project_id: id, s_no: i + 1 }; for (const k of PLAN_FIELDS) r[k] = cleanField(k, a[k]); r.location_id = m(a.location_id);
    if (!r.activity_name.trim()) throw new HttpError(400, `Activity ${i + 1} has no name.`); if (!r.planned_start || !r.planned_end || r.planned_end < r.planned_start) throw new HttpError(400, `${r.activity_name}: enter a planned start and a planned end after it.`);
    return { ...r, actual_start: null, actual_end: null, expected_end: null, approved_on: null, progress_percent: 0, completed_qty: 0, on_hold: false, baseline_start: r.planned_start, baseline_end: r.planned_end, updated_at: now, updated_by: u.name } as Activity;
  });
  const p: Project = { ...cleanProject(b.project ?? {}), id, status: 'Active', sort_order: Date.now() % 1e9 | 0, rev: 1, created_at: now, fixed_planned: null, fixed_expected: null } as Project; refreshDates(p, activities);
  const L = links.map(l => ({ id: uid(), project_id: id, predecessor: m(l.predecessor), successor: m(l.successor), type: l.type, lag: l.lag }));
  const v = b.values ?? {}, nn = (x: unknown) => (x === '' || x == null || !isFinite(+x!) ? null : +x!);
  await store().apply([{ t: 'plt_projects', put: [p] }, { t: 'plt_project_values', put: [{ id, project_id: id, contract_value: nn(v.contract_value), approved_budget: nn(v.approved_budget), retention_pct: nn(v.retention_pct), advance: nn(v.advance), actual_cost: null }] },
    { t: 'plt_locations', put: locs.map((l, i) => ({ id: m(l.id), project_id: id, parent_id: m(l.parent_id), level: String(l.level), code: String(l.code).slice(0, 60), name: String(l.name).slice(0, 200), chainage_from: nn(l.chainage_from), chainage_to: nn(l.chainage_to), sort_order: i })) },
    { t: 'plt_activities', put: activities }, { t: 'plt_activity_links', put: L },
    { t: 'plt_settings', put: [{ id: 'approved:' + id, value: { at: now, by: u.name, activities: activities.map(a => [a.id, a.s_no, a.activity_name, a.section, a.planned_duration, a.planned_start, a.planned_end]), links: L.length } }] },
    ...logOps(u, p, [{ action: 'Project created', field: 'Activities', new: activities.length }])]);
  return { id };
});
