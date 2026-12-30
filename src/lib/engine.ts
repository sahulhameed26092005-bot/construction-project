/**
 * The only calculation engine. Screens, Excel, PDF, PPT and the server all call these functions.
 * Dates are whole day numbers inside; a finish is "exclusive" (the day after the last day of work).
 */
import type { Activity, Bundle, Link, Location } from './types';

export const toDay = (iso: string) => Math.round(Date.parse(iso.slice(0, 10) + 'T00:00:00Z') / 864e5);
export const toIso = (d: number) => new Date(d * 864e5).toISOString().slice(0, 10);
const NEG = -1e9;
const BASE = toDay('1995-01-01'), END = toDay('2105-01-01');

export class Calendar {
  private wd: number[] = []; private pre: Int32Array;
  constructor(public weeklyOff: number | null, holidays: Iterable<string>) {
    const h = new Set<number>(); for (const x of holidays) h.add(toDay(x));
    this.pre = new Int32Array(END - BASE + 1);
    for (let d = BASE; d < END; d++) {
      const work = !(weeklyOff !== null && (((d + 4) % 7) + 7) % 7 === weeklyOff) && !h.has(d);
      if (work) this.wd.push(d);
      this.pre[d - BASE + 1] = this.wd.length;
    }
  }
  private i(d: number) { return Math.min(Math.max(d - BASE, 0), END - BASE); }
  /** working days in [a, b); negative when b is before a */
  count(a: number, b: number) { return this.pre[this.i(b)] - this.pre[this.i(a)]; }
  isWorking(d: number) { return this.count(d, d + 1) === 1; }
  snap(d: number) { return this.wd[this.pre[this.i(d)]] ?? d; }
  /** move n working days from the first working day on or after d */
  move(d: number, n: number) { return n === 0 ? d : (this.wd[this.pre[this.i(d)] + n] ?? d + n); }
  finish(s: number, dur: number, calendarDays: boolean) {
    if (dur <= 0) return s;
    if (calendarDays) return s + dur;
    return (this.wd[this.pre[this.i(s)] + dur - 1] ?? s + dur - 1) + 1;
  }
  backStart(f: number, dur: number, calendarDays: boolean) {
    if (dur <= 0) return f;
    if (calendarDays) return f - dur;
    return this.wd[this.pre[this.i(f)] - dur] ?? f - dur;
  }
  startOn(d: number, calendarDays: boolean) { return calendarDays ? d : this.snap(d); }
}
const calCache = new Map<string, Calendar>();
export function makeCalendar(weeklyOff: number | null, holidays: string[]) {
  const k = weeklyOff + '|' + [...holidays].sort().join(',');
  let c = calCache.get(k); if (!c) { if (calCache.size > 30) calCache.clear(); c = new Calendar(weeklyOff, holidays); calCache.set(k, c); }
  return c;
}
export const bundleCalendar = (b: Pick<Bundle, 'project' | 'holidays'>) => makeCalendar(b.project.weekly_off, b.holidays.filter(h => h.approved).map(h => h.date));

export const isPoint = (a: Activity) => a.is_milestone || a.planned_duration <= 0;
const isCal = (a: Activity) => a.duration_type === 'calendar';
export function progressOf(a: Activity): number {
  if (a.is_milestone || a.is_approval) return a.approved_on ? 100 : 0;
  if (a.quantity && a.quantity > 0 && !a.qty_na) return Math.max(0, Math.min(100, (a.completed_qty / a.quantity) * 100));
  return Math.max(0, Math.min(100, a.progress_percent || 0));
}
export const carriesWeight = (a: Activity) => !a.not_applicable && !isPoint(a);

/** Weight % of each activity. The result always adds up to 100 (or is empty). */
export function weightsOf(b: Pick<Bundle, 'project' | 'activities' | 'holidays'>, boq?: Record<string, number>): Record<string, number> {
  const cal = bundleCalendar(b), raw: Record<string, number> = {}, acts = b.activities.filter(carriesWeight);
  const dur = (a: Activity) => (isCal(a) ? a.planned_duration : a.planned_start && a.planned_end ? Math.max(cal.count(toDay(a.planned_start), toDay(a.planned_end) + 1), 0) || a.planned_duration : a.planned_duration);
  let m = b.project.weight_method;
  if (m === 'boq' && !(boq && acts.every(a => (boq[a.id] ?? 0) > 0))) m = 'duration';
  if (m === 'section') {
    const sw = b.project.section_weights ?? {}, tot: Record<string, number> = {};
    for (const a of acts) tot[a.section] = (tot[a.section] ?? 0) + dur(a);
    for (const a of acts) raw[a.id] = tot[a.section] ? (dur(a) / tot[a.section]) * (sw[a.section] ?? 0) : 0;
  } else for (const a of acts) raw[a.id] = m === 'boq' ? boq![a.id] : m === 'manual' ? a.weightage || 0 : dur(a);
  let sum = Object.values(raw).reduce((x, y) => x + y, 0);
  if (sum <= 0) { for (const a of acts) raw[a.id] = dur(a); sum = Object.values(raw).reduce((x, y) => x + y, 0); }
  if (sum > 0) for (const k in raw) raw[k] = (raw[k] / sum) * 100;
  return raw;
}

/** Topological order. Returns the activities in a loop when there is one. */
export function topo(ids: string[], links: Link[]): { order: string[]; loop: string[] } {
  const set = new Set(ids), deg = new Map<string, number>(ids.map(i => [i, 0])), out = new Map<string, string[]>();
  for (const l of links) if (set.has(l.predecessor) && set.has(l.successor)) {
    deg.set(l.successor, deg.get(l.successor)! + 1); const o = out.get(l.predecessor); if (o) o.push(l.successor); else out.set(l.predecessor, [l.successor]);
  }
  const order = ids.filter(i => deg.get(i) === 0);
  for (let i = 0; i < order.length; i++) for (const s of out.get(order[i]) ?? []) { const n = deg.get(s)! - 1; deg.set(s, n); if (n === 0) order.push(s); }
  const done = new Set(order);
  return { order, loop: ids.filter(i => !done.has(i)) };
}

interface Net { acts: Activity[]; idx: Map<string, number>; order: number[]; preds: { p: number; t: string; lag: number }[][]; succs: { s: number; t: string; lag: number }[][]; cal: Calendar }
export function network(activities: Activity[], links: Link[], cal: Calendar): Net {
  const idx = new Map(activities.map((a, i) => [a.id, i])), { order, loop } = topo(activities.map(a => a.id), links), bad = new Set(loop);
  const preds: Net['preds'] = activities.map(() => []), succs: Net['succs'] = activities.map(() => []);
  for (const l of links) {
    const p = idx.get(l.predecessor), s = idx.get(l.successor);
    if (p === undefined || s === undefined || (bad.has(l.predecessor) && bad.has(l.successor))) continue;
    preds[s].push({ p, t: l.type, lag: l.lag }); succs[p].push({ s, t: l.type, lag: l.lag });
  }
  return { acts: activities, idx, order: [...order, ...loop].map(i => idx.get(i)!), preds, succs, cal };
}
/** Earliest start the links allow. */
function bound(n: Net, i: number, es: number[], ef: number[], dur: number): number {
  const a = n.acts[i]; let lb = NEG;
  for (const { p, t, lag } of n.preds[i]) {
    if (ef[p] <= NEG) continue;
    if (t === 'FS') lb = Math.max(lb, n.cal.move(ef[p], lag));
    else if (t === 'SS') lb = Math.max(lb, n.cal.move(es[p], lag));
    else { const f = n.cal.move(t === 'FF' ? ef[p] : es[p], lag); lb = Math.max(lb, n.cal.backStart(f, dur, isCal(a))); }
  }
  return lb;
}
export function forward(n: Net, today: number, own: (i: number) => boolean): { es: number[]; ef: number[]; lb: number[] } {
  const N = n.acts.length, es = new Array<number>(N).fill(NEG), ef = new Array<number>(N).fill(NEG), lbs = new Array<number>(N).fill(NEG), { cal } = n;
  for (const i of n.order) {
    const a = n.acts[i], dur = isPoint(a) ? 0 : a.planned_duration, lb = bound(n, i, es, ef, dur); lbs[i] = lb;
    if (a.not_applicable) { es[i] = ef[i] = lb; continue; }
    if (!a.planned_start) continue;
    const ps = isPoint(a) ? toDay(a.planned_start) + 1 : toDay(a.planned_start), p = progressOf(a);
    if (own(i) && p >= 100) {
      const e = a.is_milestone || a.is_approval ? a.approved_on! : a.actual_end ?? a.planned_end ?? a.planned_start;
      ef[i] = toDay(e) + 1; es[i] = isPoint(a) ? ef[i] : Math.min(toDay(a.actual_start ?? e), ef[i] - 1); continue;
    }
    if (own(i) && (a.actual_start || p > 0) && !isPoint(a)) {
      es[i] = a.actual_start ? toDay(a.actual_start) : today;
      const left = Math.max(1, Math.ceil(dur * (1 - p / 100) - 1e-9));
      ef[i] = a.expected_end && toDay(a.expected_end) >= today ? toDay(a.expected_end) + 1 : cal.finish(cal.startOn(today, isCal(a)), left, isCal(a));
      continue;
    }
    if (isPoint(a)) { es[i] = ef[i] = Math.max(ps, lb, own(i) ? today + 1 : NEG); continue; }
    es[i] = cal.startOn(Math.max(ps, lb, own(i) ? today : NEG), isCal(a)); ef[i] = cal.finish(es[i], dur, isCal(a));
  }
  return { es, ef, lb: lbs };
}
/** Total float in working days for a given set of early dates. */
export function floats(n: Net, es: number[], ef: number[]): number[] {
  const N = n.acts.length, end = Math.max(...ef, NEG), lf = new Array<number>(N).fill(end), fl = new Array<number>(N).fill(0), ls = new Array<number>(N).fill(end), { cal } = n;
  for (let k = n.order.length - 1; k >= 0; k--) {
    const i = n.order[k], a = n.acts[i], dur = a.not_applicable ? 0 : ef[i] <= es[i] ? 0 : isCal(a) ? ef[i] - es[i] : cal.count(es[i], ef[i]);
    let f = end, sCap = 1e9;
    for (const { s, t, lag } of n.succs[i]) {
      if (t === 'FS') f = Math.min(f, cal.move(ls[s], -lag)); else if (t === 'FF') f = Math.min(f, cal.move(lf[s], -lag));
      else sCap = Math.min(sCap, cal.move(t === 'SS' ? ls[s] : lf[s], -lag));
    }
    lf[i] = f; ls[i] = Math.min(cal.backStart(f, dur, isCal(a)), sCap);
    fl[i] = ef[i] <= NEG ? 0 : Math.max(0, cal.count(es[i], ls[i]));
  }
  return fl;
}

/** After a planned date is changed: moves the tasks that wait for it, forwards or back. Tasks already started or finished, and tasks with free time before them, stay. */
export function follow(before: Activity[], after: Activity[], links: Link[], cal: Calendar, changed: string): Activity[] {
  const o = network(before, links, cal), n = network(after, links, cal), N = after.length, oi = new Map(before.map((a, i) => [a.id, i])), at = (l: Activity[]) => { const es = l.map(a => (a.planned_start ? toDay(a.planned_start) + (isPoint(a) ? 1 : 0) : NEG)); return { es, ef: l.map((a, i) => (isPoint(a) ? es[i] : a.planned_end ? toDay(a.planned_end) + 1 : NEG)) }; }, A = at(before), B = at(after), hit = new Set([changed]), out: Activity[] = [];
  for (const i of n.order) { if (i >= N) continue; const a = after[i], j = oi.get(a.id); if (a.id === changed || j === undefined || !a.planned_start || a.actual_start || a.approved_on || progressOf(a) > 0 || !n.preds[i].some(x => hit.has(after[x.p].id))) continue;
    const pt = isPoint(a), dur = pt ? 0 : a.planned_duration, snap = (x: number) => (pt ? x : cal.startOn(x, isCal(a))), was = bound(o, j, A.es, A.ef, dur), lb = bound(n, i, B.es, B.ef, dur); if (lb <= NEG) continue; const now = snap(lb); if (!(A.es[j] <= snap(was) || B.es[i] < now) || now === B.es[i]) continue;
    B.es[i] = now; B.ef[i] = pt ? now : cal.finish(now, dur, isCal(a)); hit.add(a.id); out.push({ ...a, planned_start: toIso(pt ? now - 1 : now), planned_end: toIso(B.ef[i] - 1) }); }
  return out;
}

/** Create New Project page only: moves every automatic task from links and start dates. */
export function autoSchedule(activities: Activity[], links: Link[], cal: Calendar, projectStart: string, constraints: Record<string, string>, manual: Set<string>) {
  const n = network(activities, links, cal), N = activities.length, es = new Array<number>(N).fill(NEG), ef = new Array<number>(N).fill(NEG), ps0 = toDay(projectStart);
  for (const i of n.order) {
    const a = activities[i], point = isPoint(a), dur = point ? 0 : a.planned_duration, lb = bound(n, i, es, ef, dur);
    const c = constraints[a.id] ? toDay(constraints[a.id]) : NEG;
    if (manual.has(a.id) && a.planned_start) { es[i] = toDay(a.planned_start) + (point ? 1 : 0); ef[i] = point ? es[i] : cal.finish(es[i], dur, isCal(a)); }
    else if (point) es[i] = ef[i] = Math.max(lb > NEG ? lb : ps0 + 1, c > NEG ? c + 1 : NEG);
    else { es[i] = cal.startOn(Math.max(lb > NEG ? lb : ps0, c), isCal(a)); ef[i] = cal.finish(es[i], dur, isCal(a)); }
  }
  const fl = floats(n, es, ef);
  return activities.map((a, i) => ({ ...a, planned_start: toIso(isPoint(a) ? es[i] - 1 : es[i]), planned_end: toIso(ef[i] - 1), float: fl[i] }));
}

export type Status = 'Completed' | 'In Progress' | 'Delayed' | 'On Hold' | 'Not Started';
export type Health = 'On Track' | 'At Risk' | 'Critical';
export interface ActCalc { w: number; p: number; plan: number; status: Status; fStart: string | null; fEnd: string | null; delay: number; float: number; critical: boolean; started: boolean; actualDuration: number | null }
export interface Calc {
  a: Record<string, ActCalc>; overall: number; planned: number; sv: number; spi: number | null; plannedCompletion: string | null; expectedCompletion: string | null;
  calcPlanned: string | null; calcExpected: string | null; projectDelay: number; health: Health; total: number; done: number; delayed: number; onHold: number; criticalDelays: number; workingDaysLeft: number; days: number; cal: Calendar;
}
/** Share of an activity's planned work that should be finished by the end of `day`. */
export function plannedShare(a: Activity, day: number, cal: Calendar): number {
  if (!a.planned_start || !a.planned_end) return 0;
  return share(toDay(a.planned_start), toDay(a.planned_end) + 1, day, cal, isCal(a));
}
function share(s: number, f: number, day: number, cal: Calendar, calendarDays: boolean) {
  if (day + 1 >= f) return 1; if (day < s) return 0;
  const t = calendarDays ? f - s : cal.count(s, f);
  return t <= 0 ? 0 : Math.min(1, Math.max(0, (calendarDays ? day + 1 - s : cal.count(s, day + 1)) / t));
}

export function compute(b: Bundle): Calc {
  const cal = bundleCalendar(b), today = toDay(b.today), n = network(b.activities, b.links, cal), fc = forward(n, today, () => true), fl = floats(n, fc.es, fc.ef);
  const out: Record<string, ActCalc> = {}; let overall = 0, planned = 0, total = 0, done = 0, delayed = 0, onHold = 0, critD = 0, pc = NEG, ec = NEG, s0 = 1e9;
  b.activities.forEach((a, i) => {
    const p = progressOf(a), w = a.not_applicable ? 0 : b.weights[a.id] ?? 0, plan = plannedShare(a, today, cal) * 100;
    const pf = a.planned_end ? toDay(a.planned_end) + 1 : NEG, ef = fc.ef[i], started = !!a.actual_start || p > 0;
    const delay = a.not_applicable || pf <= NEG || ef <= NEG ? 0 : Math.max(0, isCal(a) ? ef - pf : cal.count(pf, ef));
    const due = !!a.planned_start && toDay(a.planned_start) <= today;
    const status: Status = a.on_hold && p < 100 ? 'On Hold' : p >= 100 ? 'Completed' : delay > 0 && (due || started) ? 'Delayed' : started ? 'In Progress' : 'Not Started';
    const critical = !a.not_applicable && p < 100 && fl[i] === 0 && ef > NEG;
    const ad = a.actual_start ? Math.max(0, cal.count(toDay(a.actual_start), (a.actual_end ? toDay(a.actual_end) : today) + 1)) : null;
    out[a.id] = { w, p, plan, status, fStart: fc.es[i] > NEG ? toIso(isPoint(a) ? fc.es[i] - 1 : fc.es[i]) : null, fEnd: ef > NEG ? toIso(ef - 1) : null, delay, float: fl[i], critical, started, actualDuration: ad };
    if (a.not_applicable) return;
    overall += w * p / 100; planned += w * plan / 100; total++; if (status === 'Completed') done++; if (status === 'Delayed') delayed++; if (status === 'On Hold') onHold++;
    if (critical && delay > 0 && status === 'Delayed') critD++;
    pc = Math.max(pc, pf); ec = Math.max(ec, ef); if (a.planned_start) s0 = Math.min(s0, toDay(a.planned_start));
  });
  overall = Math.min(100, overall); planned = Math.min(100, planned); if (total && done === total) overall = 100;
  const calcP = pc > NEG ? toIso(pc - 1) : null, calcE = ec > NEG ? toIso(ec - 1) : null;
  const P = b.project.fixed_planned ?? calcP, E = b.project.fixed_expected ?? calcE;
  const projectDelay = P && E ? Math.max(0, cal.count(toDay(P) + 1, toDay(E) + 1)) : 0, spi = planned > 0 ? overall / planned : null;
  const health: Health = (spi !== null && spi < 0.85) || projectDelay > 20 || critD >= 5 ? 'Critical' : (spi !== null && spi < 0.95) || projectDelay > 0 || critD > 0 || onHold > 0 ? 'At Risk' : 'On Track';
  return { a: out, overall, planned, sv: overall - planned, spi, plannedCompletion: P, expectedCompletion: E, calcPlanned: calcP, calcExpected: calcE, projectDelay, health, total, done, delayed, onHold, criticalDelays: critD,
    workingDaysLeft: E && overall < 100 ? Math.max(0, cal.count(today, toDay(E) + 1)) : 0, days: P && s0 < 1e9 ? cal.count(s0, toDay(P) + 1) : 0, cal };
}

/** Weighted progress of any set of activities (section, floor, trade ...). */
export function groupProgress(acts: Activity[], c: Calc) {
  let w = 0, p = 0, pl = 0, done = 0, n = 0, delayed = 0, sp = 0;
  for (const a of acts) { if (a.not_applicable) continue; const x = c.a[a.id]; n++; w += x.w; p += x.w * x.p; pl += x.w * x.plan; sp += x.p; if (x.status === 'Completed') done++; if (x.status === 'Delayed') delayed++; }
  const progress = w > 0 ? p / w : n ? sp / n : 0, planned = w > 0 ? pl / w : 0;
  const status: Status = n > 0 && done === n ? 'Completed' : acts.some(a => c.a[a.id].status === 'On Hold') ? 'On Hold' : delayed ? 'Delayed' : progress > 0 || acts.some(a => c.a[a.id].started) ? 'In Progress' : 'Not Started';
  return { progress, planned, weight: w, done, count: n, delayed, status, spi: planned > 0 ? progress / planned : null };
}
export function descendants(locs: Location[], id: string): Set<string> {
  const s = new Set([id]); let grew = true;
  while (grew) { grew = false; for (const l of locs) if (l.parent_id && s.has(l.parent_id) && !s.has(l.id)) { s.add(l.id); grew = true; } }
  return s;
}

/** Progress of one activity at the end of `day`: its work so far spread evenly from actual start to actual end or today; then the forecast. */
export function actualAt(a: Activity, x: ActCalc, day: number, today: number, cal: Calendar): number {
  if (x.p <= 0) return 0;
  if (isPoint(a)) return x.fEnd && toDay(x.fEnd) <= day ? 100 : 0;
  const end = x.p >= 100 && x.fEnd ? toDay(x.fEnd) + 1 : today + 1, s = Math.min(a.actual_start ? toDay(a.actual_start) : end - 1, end - 1);
  return x.p * share(s, Math.min(end, today + 1), Math.min(day, today), cal, true);
}
export function forecastAt(a: Activity, x: ActCalc, day: number, today: number, cal: Calendar): number {
  if (day <= today) return actualAt(a, x, day, today, cal);
  if (x.p >= 100 || !x.fEnd || !x.fStart) return x.p;
  const s = Math.max(toDay(x.fStart), today + 1), f = Math.max(toDay(x.fEnd) + 1, s + 1);
  return x.p + (100 - x.p) * share(s, f, day, cal, isCal(a));
}
export interface CurvePoint { date: string; planned: number; actual: number | null; forecast: number | null }
export function sCurve(b: Bundle, c: Calc, by: 'week' | 'month', acts: Activity[] = b.activities): CurvePoint[] {
  const use = acts.filter(a => carriesWeight(a) && a.planned_start && a.planned_end), W = use.reduce((s, a) => s + c.a[a.id].w, 0); if (!use.length || W <= 0) return [];
  const today = toDay(b.today); let lo = 1e9, hi = NEG;
  for (const a of use) { const x = c.a[a.id]; lo = Math.min(lo, toDay(a.planned_start!), a.actual_start ? toDay(a.actual_start) : 1e9); hi = Math.max(hi, toDay(a.planned_end!), x.fEnd ? toDay(x.fEnd) : NEG); }
  const days = new Set<number>([lo - 1, hi]); if (today >= lo && today <= hi) days.add(today);
  if (by === 'week') { for (let d = lo + (6 - ((lo + 3) % 7)); d <= hi; d += 7) days.add(d); }
  else { const t = new Date(lo * 864e5); for (let m = 0; m < 600; m++) { const e = Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + m + 1, 0) / 864e5; if (e > hi) break; if (e >= lo) days.add(e); } }
  return [...days].sort((x, y) => x - y).map(d => {
    let pl = 0, ac = 0, fc = 0;
    for (const a of use) { const x = c.a[a.id]; pl += x.w * plannedShare(a, d, c.cal); if (d <= today) ac += x.w * actualAt(a, x, d, today, c.cal); if (d >= today) fc += x.w * forecastAt(a, x, d, today, c.cal); }
    return { date: toIso(d), planned: (pl / W) * 100, actual: d <= today ? ac / W : null, forecast: d >= today ? fc / W : null };
  });
}

export interface RootDelay { id: string; name: string; own: number; affects: number; adds: number; reason: string }
export interface Waterfall { start: string; end: string; bars: { name: string; days: number }[]; total: number }
/** Delays that start in the activity itself, not in its predecessors, and what they do to the finish. */
export function rootDelays(b: Bundle, c: Calc): { roots: RootDelay[]; waterfall: Waterfall | null } {
  const { cal } = c, today = toDay(b.today), n = network(b.activities, b.links, cal), all = forward(n, today, () => true), end = (x: { ef: number[] }) => Math.max(...x.ef, NEG), F = end(all);
  if (F <= NEG || !c.calcPlanned) return { roots: [], waterfall: null };
  const cand: { i: number; own: number }[] = [];
  b.activities.forEach((a, i) => {
    if (a.not_applicable || !a.planned_start || !a.planned_end || !c.a[a.id].delay) return;
    const pt = isPoint(a), dur = pt ? 0 : a.planned_duration, ps = toDay(a.planned_start) + (pt ? 1 : 0), lb = bound(n, i, all.es, all.ef, dur);
    const s = pt ? Math.max(ps, lb) : cal.startOn(Math.max(ps, lb), isCal(a)), f = pt ? s : cal.finish(s, dur, isCal(a)), own = cal.count(f, all.ef[i]);
    if (own > 0) cand.push({ i, own });
  });
  cand.sort((x, y) => y.own - x.own);
  const roots = cand.slice(0, 40).map(({ i, own }) => {
    const seen = new Set<number>([i]), q = [i]; while (q.length) for (const { s } of n.succs[q.pop()!]) if (!seen.has(s)) { seen.add(s); q.push(s); }
    const a = b.activities[i];
    return { i, id: a.id, name: a.activity_name, own, affects: seen.size - 1, adds: Math.max(0, cal.count(end(forward(n, today, k => k !== i)), F)), reason: a.delay_reason };
  }).sort((x, y) => y.adds - x.adds || y.own - x.own);
  const P = toDay(c.calcPlanned) + 1, bars: { name: string; days: number }[] = [], S = new Set<number>();
  let prev = end(forward(n, today, () => false)); const d0 = cal.count(P, prev); if (d0) bars.push({ name: 'Links and holidays in the plan', days: d0 });
  for (const r of roots.slice(0, 8)) { S.add(r.i); const e = end(forward(n, today, k => S.has(k))), d = cal.count(prev, e); if (d) bars.push({ name: r.name, days: d }); prev = e; }
  const rest = cal.count(prev, F); if (rest) bars.push({ name: rest > 0 ? 'All other delays' : 'Time recovered by other work', days: rest });
  return { roots, waterfall: { start: c.calcPlanned, end: toIso(F - 1), bars, total: cal.count(P, F) } };
}

export interface Check { name: string; ok: boolean; detail: string }
export function checks(b: Bundle, c: Calc): Check[] {
  const live = b.activities.filter(a => !a.not_applicable), sum = live.reduce((s, a) => s + c.a[a.id].w, 0), out: Check[] = [];
  const list = (name: string, bad: Activity[], good: string) => out.push({ name, ok: !bad.length, detail: bad.length ? `${bad.length}: ${bad.slice(0, 3).map(a => a.activity_name).join(', ')}${bad.length > 3 ? ' ...' : ''}` : good });
  out.push({ name: 'Weightage adds up to 100%', ok: Math.abs(sum - 100) < 1e-6, detail: sum.toFixed(2) + '%' });
  const { loop } = topo(b.activities.map(a => a.id), b.links); out.push({ name: 'No loop in the links', ok: !loop.length, detail: loop.length ? `${loop.length} activities in a loop` : 'No loop' });
  list('Every activity has planned dates', live.filter(a => !a.planned_start || !a.planned_end), 'All dates entered');
  list('Planned finish is not before start', live.filter(a => a.planned_start && a.planned_end && a.planned_end < a.planned_start), 'All in order');
  list('Completed work has an actual end', live.filter(a => c.a[a.id].p >= 100 && !a.actual_end && !a.approved_on), 'All entered');
  list('Work in progress has an actual start', live.filter(a => c.a[a.id].p > 0 && !a.actual_start && !a.approved_on), 'All entered');
  list('No actual date is in the future', live.filter(a => [a.actual_start, a.actual_end, a.approved_on].some(d => d && d > b.today)), 'None');
  list('Completed quantity is within the total', live.filter(a => a.quantity && !a.qty_na && a.completed_qty > a.quantity), 'All within');
  const cur = sCurve(b, c, 'week').find(p => p.date === b.today); if (cur?.actual != null) out.push({ name: 'S-curve matches overall progress', ok: Math.abs(cur.actual - c.overall) < 0.01, detail: `${cur.actual.toFixed(1)}% and ${c.overall.toFixed(1)}%` });
  const w = rootDelays(b, c).waterfall; if (w) out.push({ name: 'Delay waterfall adds up', ok: w.bars.reduce((s, x) => s + x.days, 0) === w.total, detail: `${w.total} working days` });
  return out;
}
