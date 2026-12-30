import { HttpError } from './auth';
import { isDate } from './projects';
const T = ['name', 'project_code', 'project_type', 'project_group', 'size_unit', 'client', 'consultant', 'architect', 'main_contractor', 'contract_type', 'state', 'district', 'place', 'description', 'status'], N = ['size_value', 'latitude', 'longitude', 'no_of_blocks', 'no_of_basements', 'no_of_floors', 'start_chainage', 'end_chainage'], D = ['contract_completion', 'defect_liability_end', 'fixed_planned', 'fixed_expected'];
export function cleanProject(b: any, partial = false): Record<string, unknown> {
  const o: Record<string, unknown> = {}, has = (k: string) => !partial || k in b;
  for (const k of T) if (has(k)) o[k] = String(b[k] ?? '').slice(0, 2000).trim();
  for (const k of N) if (has(k)) { const v = b[k]; o[k] = v === '' || v == null ? null : Number(v); if (o[k] !== null && !isFinite(o[k] as number)) throw new HttpError(400, `${k.replace(/_/g, ' ')} is not a number.`); }
  for (const k of D) if (has(k)) { if (b[k] && !isDate(b[k])) throw new HttpError(400, `${k.replace(/_/g, ' ')} is not a date.`); o[k] = b[k] || null; }
  if (has('weekly_off')) o.weekly_off = b.weekly_off === '' || b.weekly_off == null ? null : Math.min(6, Math.max(0, Math.floor(+b.weekly_off)));
  if (has('weight_method')) o.weight_method = ['duration', 'boq', 'manual', 'section'].includes(b.weight_method) ? b.weight_method : 'duration';
  if (has('section_weights')) o.section_weights = b.section_weights && typeof b.section_weights === 'object' ? Object.fromEntries(Object.entries(b.section_weights).map(([k, v]) => [k, Math.max(0, +(v as number) || 0)])) : null;
  if (has('name') && !o.name) throw new HttpError(400, 'Enter the project name.');
  if (o.latitude != null && Math.abs(o.latitude as number) > 90) throw new HttpError(400, 'Latitude must be between -90 and 90.');
  return o;
}
