import { api, body, logOps, noticeOps, save, type Change } from '@/server/api';
import { HttpError, need, openProject, type User } from '@/server/auth';
import { checkRefs, checkStock, cleanRow, rowsOf, splitRate } from '@/server/registers';
import { store, type Op } from '@/server/store';
import { toDay, toIso } from '@/lib/engine';
import { uid } from '@/lib/format';
import { canCreate, reg, testOutcome, writable, type R, type Register } from '@/lib/registers';
import type { Project } from '@/lib/types';
type P = { id: string; key: string };
async function open(key: string, id: string, edit: boolean): Promise<{ u: User; r: Register; p: Project }> {
  const r = reg(key); if (!r) throw new HttpError(404, 'Not found.'); const u = await need(r.module, edit ? 'edit' : 'view'); if (u.role === 'site' && r.site === 'none') throw new HttpError(403, 'Your account does not have the right to see this.');
  return { u, r, p: await openProject(u, id) };
}
/** GET returns the register and the registers it needs. */
export const GET = api<P>(async (_q, { id, key }) => { const { u, r, p } = await open(key, id, false), o: Record<string, R[]> = {}; for (const k of [key, ...(r.needs ?? [])]) o[k] = await rowsOf(reg(k)!, p.id, u); return o; });
const label = (r: Register, x: R) => String(x[r.cols.find(c => ['text', 'area'].includes(c.type))?.k ?? 'id'] ?? r.one).slice(0, 120);
/** Approved extensions move the contract completion date only. */
async function eot(r: Register, p: Project, before: R[], after: R[], ch: Change[]) { if (r.key !== 'eot' || !p.contract_completion) return; const s = (x: R[]) => x.filter(y => y.approved_on).reduce((q, y) => q + (y.days_approved || 0), 0), d = s(after) - s(before); if (!d) return; const old = p.contract_completion; p.contract_completion = toIso(toDay(old) + d); ch.push({ action: 'Contract completion moved by approved EOT', field: 'contract_completion', old, new: p.contract_completion }); }
async function notice(u: User, r: Register, p: Project, x: R): Promise<Op[]> {
  if (r.key === 'tests' && testOutcome(x) === 'Fail') return noticeOps(u, 'quality', p, `Test failed: ${x.test}, result ${x.result}`); if (r.key === 'ncrs') return noticeOps(u, 'quality', p, `NCR ${x.number} updated`);
  if (r.key === 'safety' && ['Incident', 'Lost-time injury', 'Near miss'].includes(x.type)) return noticeOps(u, 'safety', p, `${x.type} recorded on ${x.date}`); return [];
}
export const POST = api<P>(async (req, { id, key }) => {
  const { u, r, p } = await open(key, id, true); if (!canCreate(r, u.role)) throw new HttpError(403, `Your account cannot add a ${r.one}.`);
  const b = await body(req), list: R[] = Array.isArray(b.rows) ? b.rows : [b.row ?? {}]; if (list.length > 5000) throw new HttpError(400, 'Add at most 5,000 rows at a time.'); const now = new Date().toISOString(), cols = writable(r, u.role), ch: Change[] = [], ops: Op[] = [], put: R[] = [];
  for (const [i, x] of list.entries()) { const o: R = { ...cleanRow(r, cols, x, false), id: uid(), project_id: id, created_at: new Date(Date.now() + i).toISOString(), created_by: u.name, updated_at: now }; await checkRefs(r, id, o); put.push(o); ops.push(...splitRate(r, o)); ch.push({ action: `Added ${r.one}`, section: r.title, new: label(r, o) }); }
  await checkStock(id, r, { put }); await eot(r, p, [], put, ch); for (const o of put.slice(0, 5)) ops.push(...(await notice(u, r, p, o)));
  await save(p, [...ops, ...logOps(u, p, ch)]); return { ids: put.map(o => o.id) };
});
export const PATCH = api<P>(async (req, { id, key }) => {
  const { u, r, p } = await open(key, id, true), b = await body(req), old = await store().one<R>(r.table, String(b.id)); if (!old || old.project_id !== id) throw new HttpError(404, 'This row was deleted by someone else.');
  const cols = writable(r, u.role); if (!cols.length) throw new HttpError(403, 'Your account cannot change this.'); if (r.key === 'boq') old.rate = (await store().one<any>('plt_boq_rates', old.id))?.rate ?? null;
  const f = cleanRow(r, cols, b.fields ?? {}, true), n: R = { ...old, ...f, updated_at: new Date().toISOString() }; await checkRefs(r, id, f); await checkStock(id, r, { put: [n] });
  const ch: Change[] = r.cols.filter(c => c.k in f && JSON.stringify(f[c.k] ?? null) !== JSON.stringify(old[c.k] ?? null)).map(c => ({ action: `Changed ${r.one}`, section: r.title, activity: label(r, n), field: c.label, old: c.private ? '(hidden)' : old[c.k], new: c.private ? '(hidden)' : n[c.k] }));
  await eot(r, p, [old], [n], ch); await save(p, [...splitRate(r, n), ...logOps(u, p, ch), ...(await notice(u, r, p, n))]);
});
export const DELETE = api<P>(async (req, { id, key }) => {
  const { u, r, p } = await open(key, id, true); if (!canCreate(r, u.role)) throw new HttpError(403, 'Your account cannot delete this.'); const b = await body(req), old = await store().one<R>(r.table, String(b.id)); if (!old || old.project_id !== id) throw new HttpError(404, 'This row is already deleted.');
  for (const [k, c] of [['materials', 'material_id'], ['machines', 'machine_id'], ['contracts', 'contract_id'], ['boq', 'boq_id'], ['plans', 'plan_id']] as const) if (r.key === k) for (const t of ['material_plan', 'receipts', 'issues', 'machine_days', 'payments', 'ra_bills', 'measurements', 'pins']) { const q = reg(t)!; if (q.cols.some(x => x.k === c) && (await store().all(q.table, { project_id: id, [c]: old.id })).length) throw new HttpError(400, `This ${r.one} has records in "${q.title}". Delete those first.`); }
  await checkStock(id, r, { del: [old.id] }); const ch: Change[] = [{ action: `Deleted ${r.one}`, section: r.title, old: label(r, old) }]; await eot(r, p, [old], [], ch);
  await save(p, [{ t: r.table, del: [old.id] }, ...(r.key === 'boq' ? [{ t: 'plt_boq_rates', del: [old.id] }] : []), ...logOps(u, p, ch)]);
});
