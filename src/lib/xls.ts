'use client';
import { isoFrom } from './xls-date';
/** Reads the first sheet with data into plain values. */
export async function readSheet(f: File): Promise<(string | number | null)[][]> {
  const { default: X } = await import('exceljs'); const wb = new X.Workbook(); await wb.xlsx.load(await f.arrayBuffer()); const ws = wb.worksheets.find(w => w.actualRowCount > 1) ?? wb.worksheets[0]; if (!ws) throw new Error('The file has no sheet with data.');
  const out: (string | number | null)[][] = []; ws.eachRow(r => { const o: (string | number | null)[] = []; for (let i = 1; i <= Math.min(60, ws.columnCount); i++) { let v: any = r.getCell(i).value; if (v && typeof v === 'object' && !(v instanceof Date)) v = 'result' in v ? v.result : 'richText' in v ? v.richText.map((t: any) => t.text).join('') : v.text ?? null; o.push(v instanceof Date ? v.toISOString().slice(0, 10) : typeof v === 'boolean' ? String(v) : v ?? null); } out.push(o); }); return out;
}
export { isoFrom };
/** Finds the heading row and the column for each wanted name. */
export function mapColumns(rows: (string | number | null)[][], want: Record<string, RegExp>) { let best = { row: 0, n: 0, map: {} as Record<string, number> }; rows.slice(0, 25).forEach((r, i) => { const map: Record<string, number> = {}; for (const [k, re] of Object.entries(want)) { const c = r.findIndex((v, j) => typeof v === 'string' && re.test(v.trim()) && !Object.values(map).includes(j)); if (c >= 0) map[k] = c; } const n = Object.keys(map).length; if (n > best.n) best = { row: i, n, map }; }); return best; }
