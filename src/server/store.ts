import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import fs from 'node:fs';
import { TABLES } from './schema';
import type { Row } from '@/lib/types';

export type Op = { t: string; put?: object[]; del?: string[]; clear?: true };
export interface Store {
  demo: boolean;
  all<T = Row>(t: string, where?: Record<string, unknown>, opt?: { order?: string; limit?: number }): Promise<T[]>;
  one<T = Row>(t: string, id: string): Promise<T | null>;
  /** All operations succeed together or not at all. */
  apply(ops: Op[]): Promise<void>;
  putFile(id: string, data: Buffer, mime: string): Promise<void>;
  getFile(id: string): Promise<{ data?: Buffer; url?: string } | null>;
  delFiles(ids: string[]): Promise<void>;
}
export class StoreError extends Error {}
export const supaUrl = () => process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
export const supaKey = () => process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;
const url = supaUrl(), key = supaKey();
export const isLive = () => !!(url && key);
/** Production hosting without keys must stop, not fall back to demo mode. */
export function assertConfig() {
  const hosted = !!process.env.VERCEL || (process.env.NODE_ENV === 'production' && process.env.PLT_DEMO !== '1');
  if (!isLive() && hosted) throw new StoreError('INFRONEX cannot start: Supabase keys are missing. Add NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (or SUPABASE_SECRET_KEY).');
  if (isLive() && process.env.SESSION_SECRET && process.env.SESSION_SECRET.length < 32) throw new StoreError('INFRONEX cannot start: SESSION_SECRET must have at least 32 characters.');
}

class MemoryStore implements Store {
  demo = true; db: Record<string, Map<string, any>> = {}; files = new Map<string, Buffer>(); timer: NodeJS.Timeout | null = null;
  path = process.env.PLT_DEMO_FILE;
  constructor() {
    for (const t in TABLES) this.db[t] = new Map();
    if (this.path && fs.existsSync(this.path)) { const j = JSON.parse(fs.readFileSync(this.path, 'utf8')); for (const t in j.db) if (this.db[t]) for (const r of j.db[t]) this.db[t].set(r.id, r); for (const [k, v] of j.files) this.files.set(k, Buffer.from(v, 'base64')); }
  }
  private save() { if (!this.path || this.timer) return; this.timer = setTimeout(() => { this.timer = null; const tmp = this.path + '.tmp'; fs.writeFileSync(tmp, JSON.stringify({ db: Object.fromEntries(Object.entries(this.db).map(([k, m]) => [k, [...m.values()]])), files: [...this.files].map(([k, v]) => [k, v.toString('base64')]) })); fs.renameSync(tmp, this.path!); }, 800); }
  async all<T>(t: string, where: Record<string, unknown> = {}, opt: { order?: string; limit?: number } = {}) {
    const w = Object.entries(where); let r = [...this.db[t].values()].filter(x => w.every(([k, v]) => (x[k] ?? null) === v));
    if (opt.order) { const desc = opt.order[0] === '-', k = opt.order.replace('-', ''); r.sort((a, b) => (a[k] < b[k] ? -1 : a[k] > b[k] ? 1 : 0) * (desc ? -1 : 1)); }
    if (opt.limit) r = r.slice(0, opt.limit); return structuredClone(r) as T[];
  }
  async one<T>(t: string, id: string) { const r = this.db[t].get(id); return r ? (structuredClone(r) as T) : null; }
  async apply(ops: Op[]) {
    for (const o of ops) if (!this.db[o.t]) throw new StoreError('Unknown table ' + o.t);
    for (const o of ops) { if (o.clear) this.db[o.t].clear(); o.del?.forEach(i => this.db[o.t].delete(i)); o.put?.forEach((r: any) => this.db[o.t].set(r.id, structuredClone(r))); }
    this.save();
  }
  async putFile(id: string, data: Buffer) { this.files.set(id, data); this.save(); }
  async getFile(id: string) { const data = this.files.get(id); return data ? { data } : null; }
  async delFiles(ids: string[]) { ids.forEach(i => this.files.delete(i)); this.save(); }
}

const BUCKET = 'infronex-private';
class SupabaseStore implements Store {
  demo = false; c: SupabaseClient; downUntil = 0; fails = 0; bucketReady = false;
  constructor() {
    this.c = createClient(url!, key!, { auth: { persistSession: false }, global: { fetch: (u, o) => fetch(u, { ...o, signal: AbortSignal.timeout(15000), cache: 'no-store' }) } });
  }
  /** Reads are tried once more. Saves are never sent twice. After repeated failures requests stop for 20 seconds. */
  private async run<T>(f: () => PromiseLike<{ data: T; error: { message: string } | null }>, retry: boolean): Promise<T> {
    if (Date.now() < this.downUntil) throw new StoreError('The database is not answering. Trying again shortly.');
    for (let i = 0; ; i++) {
      const r = await Promise.resolve(f()).catch((e: Error) => ({ data: null as T, error: { message: e.message } }));
      if (!r.error) { this.fails = 0; return r.data; }
      if (retry && i === 0) continue;
      if (/fetch|timeout|abort|network/i.test(r.error.message) && ++this.fails >= 3) { this.downUntil = Date.now() + 20000; this.fails = 0; }
      console.error('store', r.error.message); throw new StoreError('The database could not complete this request.');
    }
  }
  async all<T>(t: string, where: Record<string, unknown> = {}, opt: { order?: string; limit?: number } = {}) {
    const out: T[] = [], size = 1000;
    for (let from = 0; ; from += size) {
      const n = opt.limit ? Math.min(size, opt.limit - from) : size; if (n <= 0) break;
      const rows = await this.run(() => {
        let q = this.c.from(t).select('*');
        for (const [k, v] of Object.entries(where)) q = v === null ? q.is(k, null) : q.eq(k, v as string);
        if (opt.order) q = q.order(opt.order.replace('-', ''), { ascending: opt.order[0] !== '-' });
        return q.order('id').range(from, from + n - 1) as unknown as PromiseLike<{ data: T[]; error: { message: string } | null }>;
      }, true);
      out.push(...rows); if (rows.length < n) break;
    }
    return out;
  }
  async one<T>(t: string, id: string) { return this.run(() => this.c.from(t).select('*').eq('id', id).maybeSingle() as unknown as PromiseLike<{ data: T | null; error: { message: string } | null }>, true); }
  async apply(ops: Op[]) {
    await this.run(() => this.c.rpc('plt_apply', { ops }) as unknown as PromiseLike<{ data: null; error: { message: string } | null }>, false);
  }
  async putFile(id: string, data: Buffer, mime: string) {
    if (!this.bucketReady) { await this.c.storage.createBucket(BUCKET, { public: false }); this.bucketReady = true; }
    const { error } = await this.c.storage.from(BUCKET).upload(id, data, { contentType: mime }); if (error) throw new StoreError('The file could not be saved.');
  }
  async getFile(id: string) { const { data } = await this.c.storage.from(BUCKET).createSignedUrl(id, 60); return data ? { url: data.signedUrl } : null; }
  async delFiles(ids: string[]) { if (ids.length) await this.c.storage.from(BUCKET).remove(ids); }
}
const g = globalThis as unknown as { __plt?: Store };
export function store(): Store { if (!g.__plt) { assertConfig(); g.__plt = isLive() ? new SupabaseStore() : new MemoryStore(); } return g.__plt; }
