import { store, type Op } from './store';
import { HttpError, type User } from './auth';
import { compute, progressOf, toDay, topo, weightsOf } from '@/lib/engine';
import { dmy, todayIst } from '@/lib/format';
import type { Activity, Bundle, Holiday, Link, Location, Project } from '@/lib/types';
import type { Change } from './api';

export async function loadBundle(u: User, p: Project): Promise<Bundle> {
  const s = store(), w = { project_id: p.id };
  const [activities, links, locations, own, company, values, boqItems, boqRates] = await Promise.all([
    s.all<Activity>('plt_activities', w, { order: 's_no' }), s.all<Link>('plt_activity_links', w), s.all<Location>('plt_locations', w, { order: 'sort_order' }),
    s.all<Holiday>('plt_holidays', w), s.all<Holiday>('plt_holidays', { project_id: null }), s.one<any>('plt_project_values', p.id),
    p.weight_method === 'boq' ? s.all<any>('plt_boq_items', w) : [], p.weight_method === 'boq' ? s.all<any>('plt_boq_rates', w) : []]);
  const holidays = [...company, ...own], boq: Record<string, number> = {}, rate = new Map(boqRates.map((r: any) => [r.id, r.rate]));
  for (const i of boqItems) for (const l of i.links ?? []) boq[l.id] = (boq[l.id] ?? 0) + (i.quantity || 0) * (rate.get(i.id) || 0) * ((l.share ?? 100 / i.links.length) / 100);
  const b = { project: p, activities, links, locations, holidays, today: todayIst(), canEdit: u.role === 'plan' } as Bundle;
  b.weights = weightsOf(b, boq); if (u.role !== 'site') b.values = values; return b;
}
/** The numbers on a project card; same engine as every page. */
export async function summary(u: User, p: Project) {
  const b = await loadBundle(u, p), c = compute(b);
  return { overall: c.overall, planned: c.planned, spi: c.spi, health: c.health, total: c.total, done: c.done, delayed: c.delayed, onHold: c.onHold, days: c.days, plannedCompletion: c.plannedCompletion, expectedCompletion: c.expectedCompletion, projectDelay: c.projectDelay };
}
export const SITE_FIELDS = ['actual_start', 'actual_end', 'progress_percent', 'on_hold', 'incharge', 'delay_reason', 'completed_qty', 'approved_on', 'qty_na'];
const TEXT = ['activity_name', 'section', 'trade', 'remarks', 'incharge', 'delay_reason', 'uom', 'duration_type'], DATE = ['planned_start', 'planned_end', 'actual_start', 'actual_end', 'expected_end', 'approved_on'],
  NUM = ['planned_duration', 'progress_percent', 'weightage', 'quantity', 'completed_qty'], BOOL = ['is_milestone', 'is_approval', 'is_main', 'hold_point', 'on_hold', 'not_applicable', 'qty_na'];
export const PLAN_FIELDS = [...TEXT, ...DATE, ...NUM, ...BOOL, 'location_id'];
export const isDate = (v: unknown) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !isNaN(Date.parse(v)) && new Date(v).toISOString().slice(0, 10) === v;
export function cleanField(k: string, v: unknown): unknown {
  if (DATE.includes(k)) { if (v == null || v === '') return null; if (!isDate(v)) throw new HttpError(400, `The date in ${k.replace(/_/g, ' ')} is not valid.`); return v; }
  if (NUM.includes(k)) { if (k === 'quantity' && (v == null || v === '')) return null; const n = Number(v ?? 0); if (!isFinite(n) || n < 0 || n > 1e12 || (k === 'progress_percent' && n > 100)) throw new HttpError(400, `The number in ${k.replace(/_/g, ' ')} is not valid.`); return n; }
  if (BOOL.includes(k)) return !!v;
  if (k === 'location_id') return v ? String(v) : null;
  const t = String(v ?? '').slice(0, 1000); if (k === 'duration_type' && !['working', 'calendar'].includes(t)) throw new HttpError(400, 'Duration type is not valid.'); return t;
}
/** Rules every saved activity must meet. Fills the actual dates that progress implies and records them. */
export function settle(old: Activity | null, a: Activity, today: string, approved: (id: string) => boolean, date = today): string[] {
  const auto: string[] = [], p = progressOf(a), was = old ? progressOf(old) : 0, err = (m: string) => { throw new HttpError(400, `${a.activity_name}: ${m}`); };
  if (a.planned_start && a.planned_end && a.planned_end < a.planned_start) err('the planned end is before the planned start.');
  for (const k of ['actual_start', 'actual_end', 'approved_on'] as const) if (a[k] && a[k]! > today && a[k] !== old?.[k]) err(`${k.replace('_', ' ')} cannot be after today.`);
  if (a.hold_point && p >= 100 && was < 100 && !approved(a.id)) err('this is a hold point. It can reach 100% only after its inspection is approved.');
  if (a.is_milestone || a.is_approval) return auto;
  if (p > 0 && !a.actual_start) { a.actual_start = a.actual_end ?? date; auto.push('actual_start'); }
  if (p >= 100 && !a.actual_end) { a.actual_end = date < a.actual_start! ? a.actual_start : date; auto.push('actual_end'); }
  if (p < 100 && a.actual_end) { if (old?.actual_end === a.actual_end) { a.actual_end = null; auto.push('actual_end'); } else err('an actual end can be entered only when progress is 100%.'); }
  if (a.actual_start && a.actual_end && a.actual_end < a.actual_start) err('the actual end is before the actual start.');
  return auto;
}
export function diff(old: Activity, a: Activity, action: string): Change[] {
  return PLAN_FIELDS.filter(k => ((old as any)[k] ?? null) !== ((a as any)[k] ?? null)).map(k => ({ action, activity: a.activity_name, section: a.section, field: k, old: /start|end|_on$/.test(k) ? dmy((old as any)[k]) : (old as any)[k], new: /start|end|_on$/.test(k) ? dmy((a as any)[k]) : (a as any)[k] }));
}
export function checkLinks(ids: string[], links: Link[]) {
  const set = new Set(ids);
  for (const l of links) { if (!set.has(l.predecessor) || !set.has(l.successor)) throw new HttpError(400, 'A link points to an activity that is not in this project.'); if (l.predecessor === l.successor) throw new HttpError(400, 'An activity cannot be linked to itself.'); if (!['FS', 'SS', 'FF', 'SF'].includes(l.type) || !Number.isInteger(l.lag) || Math.abs(l.lag) > 5000) throw new HttpError(400, 'A link has a wrong type or lag.'); }
  if (topo(ids, links).loop.length) throw new HttpError(400, 'The links make a loop. Remove one of them and save again.');
}
export function refreshDates(p: Project, acts: Activity[]) {
  const live = acts.filter(a => !a.not_applicable), s = live.map(a => a.planned_start).filter(Boolean).sort() as string[], e = live.map(a => a.planned_end).filter(Boolean).sort() as string[];
  p.planned_start = s[0] ?? null; p.planned_end = e[e.length - 1] ?? null;
}
export const approvedInspections = async (id: string) => { const s = new Set((await store().all<any>('plt_inspections', { project_id: id })).filter(i => /^Approved/.test(i.result)).map(i => i.activity_id)); return (a: string) => s.has(a); };
export const daysBetween = (a: string, b: string) => toDay(b) - toDay(a);
export type { Op };
