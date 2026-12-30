import { NextResponse } from 'next/server';
import { HttpError, setting, type User } from './auth';
import { store, StoreError, supaKey, supaUrl, type Op } from './store';
import { uid } from '@/lib/format';
import type { Project } from '@/lib/types';
export type Ctx<P = Record<string, string>> = { params: Promise<P> };
export function api<P = Record<string, string>>(f: (req: Request, p: P) => Promise<unknown>) {
  return async (req: Request, c: Ctx<P>) => {
    try {
      if (req.method !== 'GET') { const o = req.headers.get('origin'); if (o && new URL(o).host !== req.headers.get('host')) throw new HttpError(403, 'This request came from another site.'); }
      const r = await f(req, await c.params); return r instanceof Response ? r : NextResponse.json(r ?? { ok: true });
    } catch (e) {
      if (e instanceof HttpError) return NextResponse.json({ error: e.message }, { status: e.status });
      if (e instanceof StoreError) return NextResponse.json({ error: e.message }, { status: 503 });
      console.error(e instanceof Error ? e.message : 'error'); return NextResponse.json({ error: 'Something went wrong on the server. Please try again.' }, { status: 500 });
    }
  };
}
export async function body<T = any>(req: Request, max = 8e6): Promise<T> { const t = await req.text(); if (t.length > max) throw new HttpError(413, 'This is too large to save in one step.'); try { return JSON.parse(t); } catch { throw new HttpError(400, 'The data sent was not valid.'); } }
export interface Change { action: string; activity?: string; section?: string; field?: string; old?: unknown; new?: unknown }
const str = (v: unknown) => (v == null ? '' : typeof v === 'object' ? JSON.stringify(v).slice(0, 300) : String(v).slice(0, 500));
export function logOps(u: User | { name: string; email: string; role: string }, p: Pick<Project, 'id' | 'name'> | null, ch: Change[]): Op[] {
  const at = new Date().toISOString();
  return ch.length ? [{ t: 'plt_audit_logs', put: ch.map(c => ({ id: uid(), at, who: `${u.name} (${u.email})`, role: u.role, action: c.action, project_id: p?.id ?? null, project: p?.name ?? '', activity: c.activity ?? '', section: c.section ?? '', field: c.field ?? '', old_value: str(c.old), new_value: str(c.new) })) }] : [];
}
export const NOTICE_TYPES = ['login', 'logout', 'project opening', 'project changes', 'WBS', 'activity creation', 'activity editing', 'activity deletion', 'schedule', 'progress', 'completion', 'administrative', 'DPR', 'quality', 'safety', 'expiry'] as const;
export type NoticeType = (typeof NOTICE_TYPES)[number];
/** Notifications are only for the Planning account, so its own actions are not repeated to it. */
export async function noticeOps(u: { role: string; name: string }, type: NoticeType, p: Pick<Project, 'id' | 'name'> | null, text: string): Promise<Op[]> {
  if (u.role === 'plan') return []; const pref = await setting<Record<string, boolean>>('notice_prefs', {}); if (pref[type] === false) return [];
  return [{ t: 'plt_notifications', put: [{ id: uid(), at: new Date().toISOString(), type, project_id: p?.id ?? null, project: p?.name ?? '', text, by: u.name, read: false }] }];
}
export const bump = (p: Project): Op => ({ t: 'plt_projects', put: [{ ...p, rev: (p.rev || 0) + 1 }] });
/** Tells open browsers that something changed. The message carries only a project id. */
export async function signal(projectId: string) {
  if (store().demo) return; const base = supaUrl()!, key = supaKey()!;
  await fetch(`${base}/realtime/v1/api/broadcast`, { method: 'POST', headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: [{ topic: 'plt-signals', event: 'change', payload: { p: projectId } }] }), signal: AbortSignal.timeout(3000) }).catch(() => {});
}
export async function save(p: Project, ops: Op[]) { await store().apply([...ops, bump(p)]); await signal(p.id); }
