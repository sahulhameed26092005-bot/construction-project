import bcrypt from 'bcryptjs';
import { api, body, logOps } from '@/server/api';
import { HttpError, need, openProject, saveSetting, setting } from '@/server/auth';
import { store } from '@/server/store';
import { uid } from '@/lib/format';
export const POST = api<{ id: string }>(async (req, { id }) => {
  const u = await need('projects', 'edit'), p = await openProject(u, id), b = await body(req); if (u.role !== 'plan') throw new HttpError(403, 'Only Planning can do this.');
  if ('hiddenFrom' in b) { const h = await setting<Record<string, string[]>>('hidden', {}); h[id] = (b.hiddenFrom ?? []).filter((x: string) => ['admin', 'site'].includes(x)); await saveSetting('hidden', h); await store().apply(logOps(u, p, [{ action: 'Project visibility changed', new: h[id].join(', ') || 'Visible to all' }])); return; }
  if (!b.password) await store().apply([{ t: 'plt_settings', del: ['pw:' + id] }, ...logOps(u, p, [{ action: 'Project password removed' }])]);
  else { if (String(b.password).length < 6) throw new HttpError(400, 'Use at least 6 characters.'); await saveSetting('pw:' + id, { hash: await bcrypt.hash(String(b.password).slice(0, 200), 10), v: uid() }); await store().apply(logOps(u, p, [{ action: 'Project password changed' }])); }
});
