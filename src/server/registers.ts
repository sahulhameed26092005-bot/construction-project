import { store, type Op } from './store';
import { HttpError, sign, type User } from './auth';
import { reg, stockOf, strip, type Register, type R } from '@/lib/registers';
import { isDate } from './projects';
export async function rowsOf(r: Register, pid: string, u: User): Promise<R[]> {
  const rows = await store().all<R>(r.table, { project_id: pid }, { order: 'created_at' });
  if (r.key === 'boq') { const m = new Map((await store().all<any>('plt_boq_rates', { project_id: pid })).map(x => [x.id, x.rate])); rows.forEach(x => (x.rate = m.get(x.id) ?? null)); }
  return rows.map(x => link(strip(r, u.role, x)));
}
/** Files open only through links that end after 15 minutes. */
export const fileUrl = (id: string) => `/api/files/${id}?t=${sign({ f: id }, 900)}`;
const link = (x: R) => (x.file_id ? { ...x, file_url: fileUrl(x.file_id) } : x);
export function cleanRow(r: Register, cols: Register['cols'], b: R, partial: boolean): R {
  const o: R = {};
  for (const c of r.cols) {
    const can = cols.includes(c), sent = c.k in b;
    if (!can) { if (sent && b[c.k] != null && b[c.k] !== '') throw new HttpError(403, `Your account cannot fill in "${c.label}".`); if (!partial) o[c.k] = c.def ?? null; continue; }
    if (partial && !sent) continue; let v = b[c.k];
    if (v === '' || v === undefined) v = null;
    if (v === null) { if (c.req) throw new HttpError(400, `Enter ${c.label}.`); o[c.k] = partial ? null : c.def ?? null; continue; }
    if (c.type === 'num' || c.type === 'money' || c.type === 'pct') { v = Number(v); if (!isFinite(v) || (v < 0) || (c.type === 'pct' && v > 100)) throw new HttpError(400, `${c.label} is not a valid number.`); }
    else if (c.type === 'date') { if (!isDate(v)) throw new HttpError(400, `${c.label} is not a valid date.`); }
    else if (c.type === 'bool') v = !!v;
    else if (c.type === 'select') { v = String(v); if (!c.options!.includes(v)) throw new HttpError(400, `Choose ${c.label} from the list.`); }
    else if (c.type === 'activities') v = (Array.isArray(v) ? v : []).slice(0, 500).map((l: any) => ({ id: String(l.id), ...(l.share != null && l.share !== '' ? { share: Math.min(100, Math.max(0, +l.share || 0)) } : {}) }));
    else if (c.type === 'checks') v = Object.fromEntries(Object.entries(v as object).slice(0, 200).map(([k, x]) => [String(k).slice(0, 200), !!x]));
    else v = String(v).slice(0, 4000);
    o[c.k] = v;
  }
  return o;
}
/** Links to other rows must stay inside the same project. */
export async function checkRefs(r: Register, pid: string, o: R) {
  for (const c of r.cols) {
    const t = c.type === 'activity' ? 'plt_activities' : c.type === 'location' ? 'plt_locations' : c.type === 'file' ? 'plt_files' : c.type === 'ref' ? reg(c.ref!)!.table : null;
    if (t && o[c.k]) { const x = await store().one<any>(t, o[c.k]); if (!x || x.project_id !== pid) throw new HttpError(400, `${c.label} is not in this project.`); }
  }
  if (r.key === 'machine_days' && (o.working || 0) + (o.idle || 0) + (o.breakdown || 0) > 24) throw new HttpError(400, 'Working, idle and breakdown hours cannot be more than 24 in a day.');
}
/** Stock can never go below 0, including when a receipt is reduced or deleted. */
export async function checkStock(pid: string, r: Register, change: { put?: R[]; del?: string[] }) {
  if (r.key !== 'receipts' && r.key !== 'issues') return; const db: Record<string, R[]> = {};
  for (const k of ['receipts', 'issues']) db[k] = await store().all<R>(reg(k)!.table, { project_id: pid });
  const old = db[r.key], ids = new Set([...(change.put ?? []), ...old].map(x => x.material_id)), drop = new Set([...(change.del ?? []), ...(change.put ?? []).map(x => x.id)]);
  db[r.key] = [...old.filter(x => !drop.has(x.id)), ...(change.put ?? [])];
  for (const m of ids) if (stockOf(m, { rows: k => db[k] }) < -1e-9) throw new HttpError(400, 'This would take the stock below 0.');
}
export function splitRate(r: Register, row: R): Op[] {
  if (r.key !== 'boq') return [{ t: r.table, put: [row] }]; const { rate, ...rest } = row;
  return [{ t: r.table, put: [rest] }, { t: 'plt_boq_rates', put: [{ id: row.id, project_id: row.project_id, rate: rate ?? null }] }];
}
