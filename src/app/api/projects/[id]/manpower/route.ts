import { api, body, logOps, save } from '@/server/api';
import { HttpError, need, openProject } from '@/server/auth';
import { isDate } from '@/server/projects';
import { store } from '@/server/store';
import { dmy, todayIst, uid } from '@/lib/format';
type P = { id: string };
export const GET = api<P>(async (_r, { id }) => { const u = await need('manpower'); await openProject(u, id); return { rows: await store().all('plt_manpower_daily', { project_id: id }, { order: 'date' }) }; });
/** Replaces the people of one activity on one day. */
export const PUT = api<P>(async (req, { id }) => {
  const u = await need('manpower', 'edit'), p = await openProject(u, id), b = await body(req), s = store(); if (!isDate(b.date) || b.date > todayIst()) throw new HttpError(400, 'Choose a date up to today.');
  const a = await s.one<any>('plt_activities', String(b.activity_id)); if (!a || a.project_id !== id) throw new HttpError(400, 'That activity is not in this project.');
  const old = (await s.all<any>('plt_manpower_daily', { project_id: id, date: b.date, activity_id: a.id })), put = (b.rows ?? []).slice(0, 60).filter((r: any) => r.number !== '' && r.number != null).map((r: any) => { const n = +r.number; if (!Number.isInteger(n) || n < 0 || n > 20000) throw new HttpError(400, 'Number of people must be a whole number.'); return { id: uid(), project_id: id, activity_id: a.id, date: b.date, trade: String(r.trade ?? '').slice(0, 80), contractor: String(r.contractor ?? '').slice(0, 120), number: n, remarks: String(r.remarks ?? '').slice(0, 500), updated_by: u.name }; }), sum = (x: any[]) => x.reduce((q, r) => q + r.number, 0);
  await save(p, [{ t: 'plt_manpower_daily', del: old.map(o => o.id), put }, ...logOps(u, p, [{ action: 'Manpower ' + dmy(b.date), activity: a.activity_name, section: a.section, field: 'people', old: old.length ? sum(old) : '', new: put.length ? sum(put) : '' }])]);
});
