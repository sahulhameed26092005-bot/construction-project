import { api, body, logOps } from '@/server/api';
import { HttpError, need, saveSetting, setting } from '@/server/auth';
import { decrypt, makeBackup, readParts, restore } from '@/server/backup';
import { store } from '@/server/store';
const preview = (d: ReturnType<typeof decrypt>) => ({ made: d.made, counts: Object.fromEntries(Object.entries(d.tables).map(([t, r]) => [t, r.length])), leftOut: d.leftOut, projects: d.tables.plt_projects.map(p => p.name) });
export const GET = api(async req => { const u = await need('backup'), id = new URL(req.url).searchParams.get('download'); if (id) { if (u.role !== 'plan') throw new HttpError(403, 'Only Planning can download a backup.'); return new Response(new Uint8Array(await readParts(id)), { headers: { 'Content-Type': 'application/octet-stream', 'Content-Disposition': `attachment; filename="infronex-${id.slice(0, 8)}.pltbackup"` } }); } return { rows: await store().all('plt_backups', {}, { order: '-at' }), schedule: await setting('backup_schedule', { every: 'daily', keep: 30 }) }; });
export const POST = api(async req => {
  const u = await need('backup', 'edit'); if (u.role !== 'plan') throw new HttpError(403, 'Only Planning can do this.');
  if (req.headers.get('content-type')?.startsWith('application/octet-stream')) return preview(decrypt(Buffer.from(await req.arrayBuffer())));
  const b = await body(req, 2e5);
  if (b.schedule) { await saveSetting('backup_schedule', { every: ['daily', 'weekly', 'monthly'].includes(b.schedule.every) ? b.schedule.every : 'daily', keep: Math.min(60, Math.max(1, +b.schedule.keep || 30)) }); return; }
  if (b.make) { const r = await makeBackup(u.name, 'Made by hand', 'manual'); await store().apply(logOps(u, null, [{ action: 'Backup made', new: r.verified ? 'verified' : 'NOT verified' }])); return r; }
  if (b.preview) return preview(decrypt(await readParts(b.preview)));
  if (b.restore) { if (b.confirm !== 'RESTORE') throw new HttpError(400, 'Type RESTORE to confirm.'); const d = decrypt(await readParts(b.restore)); await makeBackup(u.name, 'Safety backup before restore', 'manual'); await restore(d); await store().apply(logOps(u, null, [{ action: 'Backup restored', new: d.made }])); return; } throw new HttpError(400, 'Nothing to do.');
});
export const PUT = api(async req => { const u = await need('backup', 'edit'); if (u.role !== 'plan') throw new HttpError(403, 'Only Planning can do this.'); if (req.headers.get('x-confirm') !== 'RESTORE') throw new HttpError(400, 'Type RESTORE to confirm.'); const d = decrypt(Buffer.from(await req.arrayBuffer())); await makeBackup(u.name, 'Safety backup before restore', 'manual'); await restore(d); await store().apply(logOps(u, null, [{ action: 'Backup file restored', new: d.made }])); });
