import bcrypt from 'bcryptjs';
import { api, body, logOps, noticeOps } from '@/server/api';
import { HttpError, clearLimit, limit, need, projectPw, setting, unlockToken } from '@/server/auth';
import { store } from '@/server/store';
import type { Project } from '@/lib/types';
/** Opening a project: checks the password for the Site user and records the opening. */
export const POST = api<{ id: string }>(async (req, { id }) => {
  const u = await need('projects'), p = await store().one<Project>('plt_projects', id), hidden = await setting<Record<string, string[]>>('hidden', {});
  if (!p || (u.role !== 'plan' && hidden[id]?.includes(u.id))) throw new HttpError(404, 'This project was not found.');
  const pw = await projectPw(id), b = await body(req); let token: string | null = null;
  if (u.role === 'site' && pw) { if (!b.password) return { needPassword: true, name: p.name }; const k = `unlock:${u.id}:${id}`; await limit(k); if (!(await bcrypt.compare(String(b.password).slice(0, 200), pw.hash))) throw new HttpError(403, 'The project password is not correct.'); clearLimit(k); token = unlockToken(u, id, pw.v); }
  await store().apply([...logOps(u, p, [{ action: 'Project opened' }]), ...(await noticeOps(u, 'project opening', p, `${u.name} opened the project`))]);
  return { token };
});
