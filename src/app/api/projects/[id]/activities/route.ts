import { api, body, logOps, noticeOps, save, type Change } from '@/server/api';
import { HttpError, need, openProject } from '@/server/auth';
import { approvedInspections, checkLinks, cleanField, diff, PLAN_FIELDS, refreshDates, settle, SITE_FIELDS } from '@/server/projects';
import { store, type Op } from '@/server/store';
import { progressOf } from '@/lib/engine';
import { todayIst, uid } from '@/lib/format';
import type { Activity, Link, Location } from '@/lib/types';
/** Saves all schedule changes of one Save together. */
export const PATCH = api<{ id: string }>(async (req, { id }) => {
  const u = await need('schedule', 'edit'), p = await openProject(u, id), b = await body(req), s = store(), today = todayIst(), now = new Date().toISOString();
  const [acts, links, locs, approved] = await Promise.all([s.all<Activity>('plt_activities', { project_id: id }, { order: 's_no' }), s.all<Link>('plt_activity_links', { project_id: id }), s.all<Location>('plt_locations', { project_id: id }), approvedInspections(id)]);
  const plan = u.role === 'plan'; if (!plan && (b.adds?.length || b.deletes?.length || b.order || b.links || b.renameSection)) throw new HttpError(403, 'Only Planning can change the plan.');
  const allowed = plan ? PLAN_FIELDS : SITE_FIELDS, map = new Map(acts.map(a => [a.id, a])), touched = new Map<string, Activity>(), log: Change[] = [], locIds = new Set(locs.map(l => l.id));
  for (const c of b.changes ?? []) {
    const old = map.get(c.id); if (!old) throw new HttpError(409, 'An activity you changed was deleted by someone else. Reload the page.'); const a = { ...(touched.get(c.id) ?? old) };
    for (const [k, v] of Object.entries(c.fields ?? {})) { if (!allowed.includes(k)) throw new HttpError(403, `Your account cannot change "${k.replace(/_/g, ' ')}".`); (a as any)[k] = cleanField(k, v); }
    if (a.location_id && !locIds.has(a.location_id)) throw new HttpError(400, 'That location is not in this project.'); if (!a.activity_name.trim()) throw new HttpError(400, 'An activity needs a name.');
    if ((!a.planned_start || !a.planned_end) && !a.not_applicable) throw new HttpError(400, `${a.activity_name}: enter the planned start and end.`);
    settle(old, a, today, approved); a.updated_at = now; a.updated_by = u.name; touched.set(a.id, a);
  }
  if (b.renameSection) { const { from, to } = b.renameSection, name = String(to ?? '').trim().slice(0, 200); if (!name) throw new HttpError(400, 'Enter the section name.'); for (const a of acts) if (a.section === from) touched.set(a.id, { ...(touched.get(a.id) ?? a), section: name }); log.push({ action: 'Section renamed', section: name, field: 'section', old: from, new: name }); }
  else for (const a of touched.values()) log.push(...diff(map.get(a.id)!, a, 'Activity edited'));
  const idMap = new Map<string, string>();
  for (const x of b.adds ?? []) { const a: any = { id: uid(), project_id: id, s_no: 0 }; idMap.set(x.id, a.id); for (const k of PLAN_FIELDS) a[k] = cleanField(k, x[k] ?? (k === 'duration_type' ? 'working' : k === 'planned_duration' ? 1 : undefined)); if (!a.activity_name || !a.planned_start || !a.planned_end) throw new HttpError(400, 'A new activity needs a name, planned start and planned end.'); if (a.location_id && !locIds.has(a.location_id)) throw new HttpError(400, 'That location is not in this project.'); settle(null, a, today, approved); Object.assign(a, { baseline_start: null, baseline_end: null, updated_at: now, updated_by: u.name }); touched.set(a.id, a); log.push({ action: 'Activity added', activity: a.activity_name, section: a.section }); }
  const del = new Set<string>((b.deletes ?? []).filter((d: string) => map.has(d))); for (const d of del) { touched.delete(d); log.push({ action: 'Activity deleted', activity: map.get(d)!.activity_name, section: map.get(d)!.section }); }
  let all = [...acts.map(a => touched.get(a.id) ?? a), ...[...touched.values()].filter(a => !map.has(a.id))].filter(a => !del.has(a.id));
  if (b.order) { const o = new Map((b.order as string[]).map((x, i) => [idMap.get(x) ?? x, i])); all = all.map((a, i) => ({ a, k: o.get(a.id) ?? 1e6 + i })).sort((x, y) => x.k - y.k).map(x => x.a); }
  all.forEach((a, i) => { if (a.s_no !== i + 1) { const n = { ...a, s_no: i + 1 }; all[i] = n; touched.set(n.id, n); } });
  const ops: Op[] = [{ t: 'plt_activities', put: [...touched.values()], ...(del.size ? { del: [...del] } : {}) }]; let L = links.filter(l => !del.has(l.predecessor) && !del.has(l.successor));
  if (b.links) { L = b.links.map((l: Link) => ({ id: uid(), project_id: id, predecessor: idMap.get(l.predecessor) ?? l.predecessor, successor: idMap.get(l.successor) ?? l.successor, type: l.type, lag: +l.lag || 0 })); checkLinks(all.map(a => a.id), L); log.push({ action: 'Links changed', field: 'links', old: links.length, new: L.length }); }
  if (b.links || del.size) { const keep = new Set(L.map(l => l.id)); ops.push({ t: 'plt_activity_links', del: links.filter(l => !keep.has(l.id)).map(l => l.id), put: b.links ? L : [] }); }
  if (del.size) { const m = await s.all<any>('plt_manpower_daily', { project_id: id }), gone = m.filter(x => del.has(x.activity_id)); if (gone.length) throw new HttpError(400, 'An activity you are deleting has manpower records. Mark it NA instead, so the records are kept.'); }
  refreshDates(p, all); const done = [...touched.values()].filter(a => map.has(a.id) && progressOf(a) >= 100 && progressOf(map.get(a.id)!) < 100), names = [...new Set(log.map(l => l.activity).filter(Boolean))];
  await save(p, [...ops, ...logOps(u, p, log), ...(names.length ? await noticeOps(u, 'progress', p, `${log.length} change${log.length > 1 ? 's' : ''}: ${names.slice(0, 4).join(', ')}${names.length > 4 ? ` and ${names.length - 4} more` : ''}`) : []), ...(done.length ? await noticeOps(u, 'completion', p, `Completed: ${done.map(d => d.activity_name).slice(0, 5).join(', ')}`) : [])]);
});
