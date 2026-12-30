export const dmy = (iso?: string | null) => (iso ? `${iso.slice(8, 10)}-${iso.slice(5, 7)}-${iso.slice(0, 4)}` : '–');
export const pct = (n: number | null | undefined, d = 1) => (n == null || !isFinite(n) ? '–' : n.toFixed(d) + '%');
export const num = (n: number | null | undefined, d = 2) => (n == null || !isFinite(n) ? '–' : n.toLocaleString('en-IN', { maximumFractionDigits: d }));
export const money = (n: number | null | undefined) => (n == null || !isFinite(n) ? '–' : '₹' + n.toLocaleString('en-IN', { maximumFractionDigits: 2 }));
export function moneyShort(n: number | null | undefined) {
  if (n == null || !isFinite(n)) return '–';
  const a = Math.abs(n), f = (x: number, u: string) => '₹' + x.toLocaleString('en-IN', { maximumFractionDigits: 2 }) + ' ' + u;
  return a >= 1e7 ? f(n / 1e7, 'Cr') : a >= 1e5 ? f(n / 1e5, 'L') : a >= 1e3 ? f(n / 1e3, 'k') : '₹' + n;
}
export const chain = (km: number | null | undefined) => { if (km == null) return ''; const m = Math.round(km * 1000); return `${Math.floor(m / 1000)}+${String(m % 1000).padStart(3, '0')}`; };
/** Today's date in India. */
export const todayIst = () => new Date(Date.now() + 5.5 * 36e5).toISOString().slice(0, 10);
export const when = (iso: string) => { const d = new Date(Date.parse(iso) + 5.5 * 36e5).toISOString(); return `${dmy(d)} ${d.slice(11, 16)}`; };
export const uid = () => globalThis.crypto.randomUUID();
export const STATUS_COLOR = { Completed: '#16a34a', 'In Progress': '#2563eb', Delayed: '#e11d48', 'On Hold': '#7c3aed', 'Not Started': '#64748b' } as const;
export const HEALTH_COLOR = { 'On Track': '#16a34a', 'At Risk': '#f59e0b', Critical: '#e11d48' } as const;
export const SECTION_COLORS = ['#2f6fb5', '#0f8a7e', '#a8691c', '#7a5bb8', '#b0507a', '#4c7d34', '#5a6c86', '#b3532f'];
