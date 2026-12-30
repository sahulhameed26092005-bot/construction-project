import crypto from 'node:crypto';
import zlib from 'node:zlib';
import { NO_BACKUP, TABLES } from './schema';
import { store, type Op } from './store';
import { HttpError } from './auth';
import { uid } from '@/lib/format';
const PART = 1_500_000, MAGIC = 'PLT1';
const key = () => { const k = process.env.BACKUP_ENCRYPTION_KEY; if (!k && !store().demo) throw new HttpError(400, 'BACKUP_ENCRYPTION_KEY is not set, so a complete backup cannot be made.'); return crypto.createHash('sha256').update(k || 'local-demo-only').digest(); };
const sha = (b: Buffer | string) => crypto.createHash('sha256').update(b).digest('hex');
type Dump = { made: string; tables: Record<string, any[]>; leftOut: { passwords: number; secretSettings: number }; sums: Record<string, string> };
export function encrypt(d: Dump): Buffer { const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', key(), iv), e = Buffer.concat([c.update(zlib.gzipSync(JSON.stringify(d))), c.final()]); return Buffer.concat([Buffer.from(MAGIC), iv, c.getAuthTag(), e]); }
export function decrypt(b: Buffer): Dump {
  if (b.toString('latin1', 0, 4) !== MAGIC) throw new HttpError(400, 'This is not a INFRONEX backup file.');
  try { const d = crypto.createDecipheriv('aes-256-gcm', key(), b.subarray(4, 16)); d.setAuthTag(b.subarray(16, 32)); const o = JSON.parse(zlib.gunzipSync(Buffer.concat([d.update(b.subarray(32)), d.final()]), { maxOutputLength: 5e8 }).toString()) as Dump; for (const [t, r] of Object.entries(o.tables)) if (sha(JSON.stringify(r)) !== o.sums[t]) throw 0; return o; } catch { throw new HttpError(400, 'The backup file is damaged or was made with another key.'); }
}
async function dump(): Promise<Dump> {
  const d: Dump = { made: new Date().toISOString(), tables: {}, leftOut: { passwords: 0, secretSettings: 0 }, sums: {} };
  for (const t of Object.keys(TABLES)) { if (NO_BACKUP.includes(t)) continue; let r = await store().all<any>(t); if (t === 'plt_users') r = r.map(x => { if (x.password_hash) d.leftOut.passwords++; return { ...x, password_hash: null }; }); if (t === 'plt_settings') r = r.filter(x => { const s = x.id.startsWith('pw:'); if (s) d.leftOut.secretSettings++; return !s; }); d.tables[t] = r; d.sums[t] = sha(JSON.stringify(r)); }
  return d;
}
export const readParts = async (id: string) => Buffer.concat((await store().all<any>('plt_backup_parts', { backup_id: id })).sort((a, b) => a.n - b.n).map(p => Buffer.from(p.data, 'base64')));
export async function makeBackup(by: string, label: string, kind = 'complete') {
  const d = await dump(), f = encrypt(d), id = uid(), parts = Math.ceil(f.length / PART), counts = Object.fromEntries(Object.entries(d.tables).map(([t, r]) => [t, r.length]));
  const row = { id, at: d.made, kind, label, size: f.length, counts: { tables: counts, leftOut: d.leftOut, files: d.tables.plt_files.length }, checksum: sha(f), verified: false, parts, by }; await store().apply([{ t: 'plt_backups', put: [row] }]);
  for (let n = 0; n < parts; n++) await store().apply([{ t: 'plt_backup_parts', put: [{ id: `${id}:${n}`, backup_id: id, n, data: f.subarray(n * PART, (n + 1) * PART).toString('base64') }] }]);
  const back = await readParts(id), ok = sha(back) === row.checksum && Object.entries(decrypt(back).tables).every(([t, r]) => r.length === counts[t]); await store().apply([{ t: 'plt_backups', put: [{ ...row, verified: ok }] }]); return { ...row, verified: ok };
}
export async function prune(kind: string, keep: number) { for (const b of (await store().all<any>('plt_backups', { kind }, { order: '-at' })).slice(keep)) await store().apply([{ t: 'plt_backup_parts', del: Array.from({ length: b.parts }, (_, n) => `${b.id}:${n}`) }, { t: 'plt_backups', del: [b.id] }]); }
/** Applies everything in one transaction. Current passwords stay as they are. */
export async function restore(d: Dump) {
  const users = new Map((await store().all<any>('plt_users')).map(u => [u.id, u.password_hash])), secrets = (await store().all<any>('plt_settings')).filter(x => x.id.startsWith('pw:')), ops: Op[] = [];
  for (const [t, r] of Object.entries(d.tables)) { if (!TABLES[t] || NO_BACKUP.includes(t)) continue; ops.push({ t, clear: true, put: t === 'plt_users' ? r.map(u => ({ ...u, password_hash: users.get(u.id) ?? null })) : t === 'plt_settings' ? [...r, ...secrets] : r }); } await store().apply(ops);
}
