import { api, body, logOps, noticeOps, save, type Change } from '@/server/api';
import { HttpError, need, openProject } from '@/server/auth';
import { approvedInspections, isDate, settle } from '@/server/projects';
import { store } from '@/server/store';
import { dmy, todayIst, uid } from '@/lib/format';
import type { Activity } from '@/lib/types';
type P = { id: string };
export const GET = api<P>(async (_r, { id }) => { const u = await need('dpr'); await openProject(u, id); const w = { project_id: id }; return { reports: await store().all('plt_daily_reports', w, { order: '-date' }), progress: await store().all('plt_dpr_progress', w) }; });
export const PUT = api<P>(async (req, { id }) => {
  const u = await need('dpr', 'edit'), p = await openProject(u, id), b = await body(req), s = store(), today = todayIst(); if (!isDate(b.date) || b.date > today) throw new HttpError(400, 'Choose a report date up to today.');
  const old = (await s.all<any>('plt_daily_reports', { project_id: id, date: b.date }))[0]; if (old?.state === 'Submitted') throw new HttpError(409, 'This report is submitted and locked. Planning can reopen it.');
  const T = (k: string) => String(b[k] ?? '').slice(0, 4000), h = Number(b.hours_lost || 0); if (!isFinite(h) || h < 0 || h > 24) throw new HttpError(400, 'Hours lost must be between 0 and 24.');
  const r: any = { id: old?.id ?? uid(), project_id: id, date: b.date, weather: T('weather'), hours_lost: h, visitors: T('visitors'), problems: T('problems'), tomorrow: T('tomorrow'), notes: T('notes'), state: b.submit ? 'Submitted' : 'Draft', submitted_by: b.submit ? u.name : null, submitted_at: b.submit ? new Date().toISOString() : null };
  const was = old ? await s.all<any>('plt_dpr_progress', { project_id: id, report_id: old.id }) : [], acts = new Map((await s.all<Activity>('plt_activities', { project_id: id })).map(a => [a.id, a])), approved = await approvedInspections(id), seen = new Set<string>(), rows: any[] = [], put = new Map<string, Activity>(), ch: Change[] = [];
  const count = (aid: string, delta: number, reason: string) => {
    if (!delta) return; const a = acts.get(aid); if (!a) return; const n = { ...a, completed_qty: Math.max(0, +(a.completed_qty + delta).toFixed(6)), updated_at: new Date().toISOString(), updated_by: u.name };
    if (a.quantity && n.completed_qty > a.quantity && delta > 0 && !reason.trim()) throw new HttpError(422, `${a.activity_name}: the total (${n.completed_qty} ${a.uom}) passes the planned ${a.quantity} ${a.uom}. Enter a reason to confirm.`);
    settle(a, n, today, approved, b.date); put.set(aid, n); ch.push({ action: 'Quantity from DPR ' + dmy(b.date), activity: a.activity_name, section: a.section, field: 'completed_qty', old: a.completed_qty, new: n.completed_qty });
  };
  for (const x of b.progress ?? []) { const a = acts.get(x.activity_id), q = Number(x.quantity); if (!a || seen.has(a.id)) throw new HttpError(400, 'An activity in the report is missing or entered twice.'); if (!isFinite(q) || q < 0) throw new HttpError(400, `${a.activity_name}: enter a valid quantity.`); if (q > 0 && (!a.quantity || a.qty_na)) throw new HttpError(400, `${a.activity_name} has no planned quantity, so a quantity cannot be added.`); seen.add(a.id); const o = was.find(w => w.activity_id === a.id), counted = o?.counted ?? 0, reason = String(x.reason ?? '').slice(0, 500); if (b.submit) count(a.id, q - counted, reason); rows.push({ id: o?.id ?? uid(), project_id: id, report_id: r.id, activity_id: a.id, quantity: q, counted: b.submit ? q : counted, note: String(x.note ?? '').slice(0, 500), reason }); }
  const gone = was.filter(w => !seen.has(w.activity_id)); for (const g of gone) { if (b.submit) count(g.activity_id, -g.counted, ''); else if (g.counted) rows.push({ ...g, quantity: 0 }); }
  const kept = new Set(rows.map(x => x.id)); ch.unshift({ action: b.submit ? 'DPR submitted' : 'DPR draft saved', new: dmy(b.date) });
  await save(p, [{ t: 'plt_daily_reports', put: [r] }, { t: 'plt_dpr_progress', del: gone.filter(g => !kept.has(g.id)).map(g => g.id), put: rows }, { t: 'plt_activities', put: [...put.values()] }, ...logOps(u, p, ch), ...(b.submit ? await noticeOps(u, 'DPR', p, `Daily report for ${dmy(b.date)} submitted`) : [])]);
});
export const POST = api<P>(async (req, { id }) => { const u = await need('dpr', 'edit'), p = await openProject(u, id), b = await body(req); if (u.role !== 'plan') throw new HttpError(403, 'Only Planning can reopen a report.'); const r = await store().one<any>('plt_daily_reports', String(b.reopen)); if (!r || r.project_id !== id) throw new HttpError(404, 'Report not found.'); await save(p, [{ t: 'plt_daily_reports', put: [{ ...r, state: 'Draft' }] }, ...logOps(u, p, [{ action: 'DPR reopened', new: dmy(r.date) }])]); });
