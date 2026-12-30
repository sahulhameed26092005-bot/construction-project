import { api } from '@/server/api';
import { need } from '@/server/auth';
import { store } from '@/server/store';
export const GET = api(async () => { const u = await need('monitor'), names = new Map((await store().all<any>('plt_projects')).map(p => [p.id, p.name])); return { online: (await store().all<any>('plt_presence')).map(p => ({ ...p, project: names.get(p.project_id) ?? '', online: Date.now() - Date.parse(p.at) < 45000 })), recent: u.role === 'plan' ? await store().all('plt_audit_logs', {}, { order: '-at', limit: 40 }) : [] }; });
