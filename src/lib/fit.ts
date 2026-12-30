import type { Activity } from './types';
type A = Activity & { float?: number };
interface S { acts: A[]; auto: string[]; full?: Record<string, number>; manual: string[] }
const lastDay = (a: A[]) => a.reduce((m, x) => (x.planned_end && x.planned_end > m ? x.planned_end : m), '');
/** Changes only the durations the app calculated, all in the same proportion, until the plan ends on the target date.
 *  Durations typed by the user, approvals, curing and milestones keep their days. `schedule` returns the tasks with new dates. */
export function fitFinish<T extends S>(s: T, target: string, schedule: (s: T) => A[]): { acts: A[]; end: string; full: Record<string, number> } {
  const auto = new Set(s.auto), man = new Set(s.manual), can = (a: A) => auto.has(a.id) && !man.has(a.id) && !a.is_approval && !a.is_milestone && a.duration_type !== 'calendar' && a.planned_duration > 0;
  const full: Record<string, number> = {}; for (const a of s.acts) if (can(a)) full[a.id] = s.full?.[a.id] ?? a.planned_duration;
  const at = (k: number) => { const acts = schedule({ ...s, acts: s.acts.map(a => (full[a.id] ? { ...a, planned_duration: Math.max(1, Math.round(full[a.id] * k)) } : a)) }); return { acts, end: lastDay(acts) }; };
  let lo = 0, best = at(0); if (best.end >= target) return { ...best, full };
  let hi = 1, x = at(1); while (x.end <= target && hi < 64) { lo = hi; best = x; hi *= 2; x = at(hi); }
  for (let i = 0; i < 14 && best.end !== target; i++) { const m = (lo + hi) / 2, y = at(m); if (y.end <= target) { lo = m; best = y; } else hi = m; }
  // The last few days: lengthen one critical task at a time.
  const no = new Set<string>(); for (let i = 0; i < 40 && best.end < target; i++) { const c = best.acts.filter(a => full[a.id] && a.float === 0 && !no.has(a.id)).sort((a, b) => b.planned_duration - a.planned_duration)[0]; if (!c) break; const acts = schedule({ ...s, acts: best.acts.map(a => (a.id === c.id ? { ...a, planned_duration: a.planned_duration + 1 } : a)) }), end = lastDay(acts); if (end > target || end <= best.end) no.add(c.id); else best = { acts, end }; }
  return { ...best, full };
}
