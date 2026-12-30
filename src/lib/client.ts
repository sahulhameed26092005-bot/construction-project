'use client';
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { Module } from './registers';
import type { Role } from './config';
import type { Bundle } from './types';
import type { Calc } from './engine';
/** Unlock keys live only in this variable, so a reload locks the project again. */
export const unlocks: Record<string, string> = {};
export class ApiError extends Error { constructor(public status: number, m: string) { super(m); } }
let dirtyCount = 0; export const isDirty = () => dirtyCount > 0;
export async function call<T = any>(url: string, method = 'GET', data?: unknown): Promise<T> {
  const id = /\/projects\/([^/?]+)/.exec(url)?.[1] ?? (data as any)?.project, h: Record<string, string> = {}; if (id && unlocks[id]) h['x-plt-unlock'] = unlocks[id];
  const form = data instanceof FormData || data instanceof Blob; if (data !== undefined && !form) h['Content-Type'] = 'application/json'; if (data instanceof Blob) h['Content-Type'] = 'application/octet-stream';
  if (method === 'PUT' && data instanceof Blob) h['x-confirm'] = 'RESTORE';
  for (let i = 0; ; i++) {
    try {
      const r = await fetch(url, { method, headers: h, body: data === undefined ? undefined : form ? (data as BodyInit) : JSON.stringify(data), signal: AbortSignal.timeout(method === 'GET' ? 20000 : 60000) });
      const j = await r.json().catch(() => ({})); if (r.ok) return j;
      if (r.status === 401 && !url.includes('/auth/')) location.assign('/signin?ended=1'); if (r.status === 503 && method === 'GET' && i === 0) continue; throw new ApiError(r.status, j.error || 'The request did not work.');
    } catch (e) { if (e instanceof ApiError) throw e; if (method === 'GET' && i === 0) continue; throw new ApiError(0, method === 'GET' ? 'No answer from the server. Check your connection.' : 'No answer from the server. Check whether your change was saved before trying again.'); }
  }
}
export interface Me { user: { id: string; name: string; email: string; role: Role }; rights: Record<Module, 'none' | 'view' | 'edit'>; demo: boolean; company: string; version: string; mapStyle: string | null }
export const MeCtx = createContext<Me>(null as unknown as Me); export const useMe = () => useContext(MeCtx);
export interface ProjectCtx { b: Bundle; c: Calc; id: string; reload: () => Promise<void> }
export const PCtx = createContext<ProjectCtx>(null as unknown as ProjectCtx); export const useProject = () => useContext(PCtx);
export function useLoad<T>(url: string | null) {
  const [s, set] = useState<{ data?: T; error?: string }>({}), u = useRef(url); u.current = url;
  const load = useCallback(async () => { if (!url) return; try { const data = await call<T>(url); if (u.current === url) set({ data }); } catch (e) { if (u.current === url) set(o => ({ data: o.data, error: (e as Error).message })); } }, [url]);
  useEffect(() => { void load(); const f = () => { void load(); }; addEventListener('plt-refresh', f); return () => removeEventListener('plt-refresh', f); }, [load]); return { ...s, reload: load };
}
export function useDirty(on: boolean) { useEffect(() => { if (!on) return; dirtyCount++; const f = (e: BeforeUnloadEvent) => e.preventDefault(); addEventListener('beforeunload', f); return () => { dirtyCount--; removeEventListener('beforeunload', f); }; }, [on]); }
export const okToLeave = () => !isDirty() || confirm('You have changes that are not saved. Leave this page without saving?');
export function toast(text: string, bad = false) { dispatchEvent(new CustomEvent('plt-toast', { detail: { text, bad } })); }
export async function attempt(f: () => Promise<unknown>, done?: string) { try { await f(); if (done) toast(done); return true; } catch (e) { toast((e as Error).message, true); return false; } }
/** Pages register what the top-bar buttons do. */
export interface PageTools { save?: () => void; title?: string; table?: () => { name: string; head: string[]; rows: (string | number | null)[][] }[] }
export const tools: { current: PageTools } = { current: {} };
export function useTools(t: PageTools) { useEffect(() => { tools.current = t; dispatchEvent(new Event('plt-tools')); return () => { if (tools.current === t) { tools.current = {}; dispatchEvent(new Event('plt-tools')); } }; }); }
export const theme = () => (typeof document === 'undefined' ? 'dark' : document.documentElement.dataset.theme || 'dark');
export function useTheme() { const [t, set] = useState('dark'); useEffect(() => { set(theme()); const f = () => set(theme()); addEventListener('plt-theme', f); return () => removeEventListener('plt-theme', f); }, []); return t; }
export const cssVar = (n: string) => getComputedStyle(document.documentElement).getPropertyValue('--' + n).trim();
export async function shrink(f: File): Promise<File> {
  if (!f.type.startsWith('image/')) return f; const b = await createImageBitmap(f, { imageOrientation: 'from-image' }), k = Math.min(1, 1800 / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = Math.round(b.width * k); c.height = Math.round(b.height * k); c.getContext('2d')!.drawImage(b, 0, 0, c.width, c.height);
  const o = await new Promise<Blob | null>(r => c.toBlob(r, 'image/jpeg', 0.82)); return o ? new File([o], f.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' }) : f;
}
export async function upload(pid: string, module: Module, f: File) { const d = new FormData(); d.append('module', module); d.append('file', await shrink(f)); return call<{ id: string; url: string }>(`/api/projects/${pid}/files`, 'POST', d); }
export function download(b: Blob, name: string) { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name.replace(/[^\p{L}\d ._-]/gu, ''); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
