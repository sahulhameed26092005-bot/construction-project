import { api } from '@/server/api';
import { need, projectPw } from '@/server/auth';
import { store } from '@/server/store';
export const GET = api(async req => {
  const u = await need('history'), q = new URL(req.url).searchParams, w: Record<string, unknown> = {}; if (q.get('project')) w.project_id = q.get('project'); const rows = await store().all<any>('plt_audit_logs', w, { order: '-at', limit: 3000 });
  if (u.role !== 'plan') { const locked = new Map<string, boolean>(); for (const r of rows) if (r.project_id) { if (!locked.has(r.project_id)) locked.set(r.project_id, !!(await projectPw(r.project_id))); if (locked.get(r.project_id)) { r.old_value = r.old_value && '(locked project)'; r.new_value = r.new_value && '(locked project)'; } } } return { rows };
});
