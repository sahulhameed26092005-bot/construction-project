import { api, noticeOps } from '@/server/api';
import { HttpError, same, setting } from '@/server/auth';
import { makeBackup, prune } from '@/server/backup';
import { store } from '@/server/store';
import { toDay, toIso } from '@/lib/engine';
import { dmy, todayIst } from '@/lib/format';
import { REGISTERS } from '@/lib/registers';
export const maxDuration = 300;
export const GET = api(async req => {
  const s = process.env.CRON_SECRET; if (!s || !same(req.headers.get('authorization') ?? '', `Bearer ${s}`)) throw new HttpError(401, 'Not allowed.');
  const sch = await setting('backup_schedule', { every: 'daily', keep: 30 }), last = (await store().all<any>('plt_backups', { kind: 'scheduled' }, { order: '-at', limit: 1 }))[0], gap = { daily: 0.8, weekly: 6.8, monthly: 29.8 }[sch.every as 'daily'] ?? 0.8; let backup = 'not due';
  if (!last || Date.now() - Date.parse(last.at) > gap * 864e5) { const b = await makeBackup('Scheduler', 'Scheduled', 'scheduled'); backup = b.verified ? 'verified' : 'failed'; if (b.verified) await prune('scheduled', sch.keep); }
  const sys = { role: 'system', name: 'INFRONEX' }, today = todayIst(), y = toIso(toDay(today) - 1); let notices = 0;
  for (const p of await store().all<any>('plt_projects', { status: 'Active' })) {
    if (p.planned_start <= y && !(await store().all<any>('plt_daily_reports', { project_id: p.id, date: y })).some(r => r.state === 'Submitted')) { await store().apply(await noticeOps(sys, 'DPR', p, `Daily report for ${dmy(y)} is missing`)); notices++; }
    for (const r of REGISTERS) for (const f of r.expiry ?? []) for (const x of await store().all<any>(r.table, { project_id: p.id })) if (x[f]) { const d = toDay(x[f]) - toDay(today); if ([60, 30, 15, 7, 1, 0].includes(d)) { await store().apply(await noticeOps(sys, 'expiry', p, `${x.name ?? x.contractor}: ${r.cols.find(c => c.k === f)!.label} on ${dmy(x[f])}`)); notices++; } }
  }
  return { backup, notices };
});
