import type { Link, LinkType } from './types'; import { uid } from './format';
export const formatLinks = (l: Link[], no: Map<string, number>, side: 'predecessor' | 'successor' = 'predecessor') => l.map(x => `${no.get(x[side]) ?? '?'}${x.type === 'FS' && !x.lag ? '' : x.type}${x.lag ? (x.lag > 0 ? '+' : '') + x.lag : ''}`).join(', ');
/** Reads "3", "3FS+2", "5SS-1 days, 8FF". */
export function parseLinks(text: string, successor: string, project_id: string, ids: Map<number, string>): Link[] {
  const seen = new Set<string>(); return text.split(/[,;]/).map(s => s.trim()).filter(Boolean).map(s => { const m = /^(\d+)\s*(FS|SS|FF|SF)?\s*(?:([+-])\s*(\d+)\s*(?:d|days?)?)?$/i.exec(s); if (!m) throw new Error(`"${s}" is not a link. Write it like 3FS+2.`); const p = ids.get(+m[1]); if (!p) throw new Error(`There is no activity ${m[1]}.`); if (p === successor) throw new Error('An activity cannot be linked to itself.'); if (seen.has(p)) throw new Error(`Activity ${m[1]} is entered twice.`); seen.add(p); return { id: uid(), project_id, predecessor: p, successor, type: (m[2]?.toUpperCase() ?? 'FS') as LinkType, lag: m[4] ? +(m[3] + m[4]) : 0 }; });
}
