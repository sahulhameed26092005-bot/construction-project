const M = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
/** Accepts Excel numbers, YYYY-MM-DD, DD-MM-YYYY, DD/MM/YY and 05-Jan-26. Day comes first, as in India. */
export function isoFrom(v: unknown): string | null {
  if (v == null || v === '') return null; if (typeof v === 'number') return v > 20000 && v < 90000 ? new Date(Math.round((v - 25569) * 864e5)).toISOString().slice(0, 10) : null;
  const s = String(v).trim(); let m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s), y: number, mo: number, d: number;
  if (m) [y, mo, d] = [+m[1], +m[2], +m[3]]; else if ((m = /(\d{1,2})[-/. ](\d{1,2})[-/. ](\d{2,4})/.exec(s))) [d, mo, y] = [+m[1], +m[2], +m[3]]; else if ((m = /(\d{1,2})[-/. ]?([a-z]{3})[a-z]*[-/. ,]*(\d{2,4})/i.exec(s))) [d, mo, y] = [+m[1], M.indexOf(m[2].toLowerCase()) + 1, +m[3]]; else return null;
  if (y < 100) y += 2000; const t = new Date(Date.UTC(y, mo - 1, d)); return t.getUTCMonth() === mo - 1 && t.getUTCDate() === d ? t.toISOString().slice(0, 10) : null;
}
