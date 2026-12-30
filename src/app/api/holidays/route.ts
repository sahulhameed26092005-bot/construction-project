import { api, body, logOps } from '@/server/api';
import { HttpError, need } from '@/server/auth';
import { isDate } from '@/server/projects';
import { store, type Op } from '@/server/store';
import { dmy, uid } from '@/lib/format';
const bumpAll = async (pid: string | null): Promise<Op[]> => { const ps = await store().all<any>('plt_projects', pid ? { id: pid } : {}); return [{ t: 'plt_projects', put: ps.map(p => ({ ...p, rev: p.rev + 1 })) }]; };
export const GET = api(async () => { await need('holidays'); return { rows: await store().all('plt_holidays', { project_id: null }, { order: 'date' }) }; });
export const POST = api(async req => {
  const u = await need('holidays', 'edit'), b = await body(req); if (u.role !== 'plan') throw new HttpError(403, 'Only Planning can change holidays.'); const s = store();
  if (b.approve || b.del) { const h = await s.one<any>('plt_holidays', String(b.approve ?? b.del)); if (!h) throw new HttpError(404, 'Not found.'); await s.apply([b.del ? { t: 'plt_holidays', del: [h.id] } : { t: 'plt_holidays', put: [{ ...h, approved: true }] }, ...(await bumpAll(h.project_id)), ...logOps(u, null, [{ action: b.del ? 'Holiday deleted' : 'Holiday approved', new: `${h.name} ${dmy(h.date)}` }])]); return; }
  if (!isDate(b.date) || !String(b.name ?? '').trim()) throw new HttpError(400, 'Enter the date and name.'); const pid = b.project_id ? String(b.project_id) : null; if (pid && !(await s.one('plt_projects', pid))) throw new HttpError(404, 'Project not found.');
  await s.apply([{ t: 'plt_holidays', put: [{ id: uid(), project_id: pid, date: b.date, name: String(b.name).slice(0, 100), approved: false }] }, ...logOps(u, null, [{ action: 'Holiday added (waiting for approval)', new: `${b.name} ${dmy(b.date)}` }])]);
});
