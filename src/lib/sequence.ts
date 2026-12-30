import type { Link, Location } from './types';
import { repeatKind, type LibItem } from './library';

/** Work that runs at the same time as the item before it, instead of waiting for it. */
const TOGETHER = /^(quality plan|safety plan|existing utility|tree and structure survey|soil investigation|architectural drawings|structural design|electrical, plumbing, hvac|purchase orders . long|fencing|access road|site office|batching|tower crane|site laboratory|safety signs|lift core|conduits|electrical conduits|post-tensioning|wall tiles|windows|railings|electrical$|plumbing|fire-fighting|fire alarm|fire hydrant|ventilation|low-voltage|transformer|ht \/ lt|dg set|pumps|stp|wtp|tanks|sewer$|street lights|landscape|clubhouse|swimming|compound wall|cable trays|lighting|compressed air|process piping|cctv|access control|public address|medical gas|nurse call|radiation|cssd|isolation|mortuary|cooling towers|ahus|escalators|lifts|weighbridge|truck parking|storm drains|security cabin|tree cutting$|utility shifting|signs|crash barrier|studs|km stones|bus bays|toll plaza|side drains|retaining \/ re|minor bridges|railing$|blinds|telecom|signalling|septic|rainwater|garden|client training|as-built drawings and)/i;
const LATE = /inspectorate|lift licence|consent to operate|\(final\)|completion certificate|occupancy/i;
const FRONT: Record<string, string[]> = { 'Project Start and Pre-Construction': [], 'Site Survey and Investigation': ['Project Start and Pre-Construction'], 'Statutory Approvals': ['Project Start and Pre-Construction'], 'Design and Drawings': ['Project Start and Pre-Construction'], 'Procurement and Contracts': ['Project Start and Pre-Construction'], 'Site Mobilisation': ['Project Start and Pre-Construction'] };
const LAST = 'Testing, Commissioning and Handover';
/** Sections that follow something other than the section printed before them. The first one present is used. */
const AFTER: [RegExp, RegExp][] = [[/^waterproofing$/i, /^masonry/i], [/^(services|hvac|building systems|common areas|facade)$/i, /^(masonry|envelope)/i], [/^main equipment$/i, /^superstructure/i], [/^external/i, /^(superstructure|structure|steel structure)$/i], [/^drainage and structures$/i, /^earthwork/i], [/^road furniture$/i, /^pavement/i]];

/** Creates the tasks of a new project and links them in the order the work is done on site: floor by floor, trade after trade. */
export function planSequence(items: LibItem[], locs: Location[], make: (i: LibItem, loc: string | null) => string, uid: () => string): Link[] {
  const links: Link[] = [], seen = new Set<string>(), lk = (p: string, s: string, lag = 0) => { const k = p + s; if (p === s || seen.has(k)) return; seen.add(k); links.push({ id: uid(), project_id: '', predecessor: p, successor: s, type: 'FS', lag }); };
  const secs = [...new Set(items.map(i => i.section))], site = secs.filter(s => !(s in FRONT) && s !== LAST), ends = new Map<string, { all: string[]; at: Map<string, string[]> }>(), named = new Map<string, string>(), used = new Set<string>(), late: string[] = [];
  const before = (s: string): string[] => { if (FRONT[s]) return FRONT[s].filter(x => secs.includes(x)); const i = site.indexOf(s); if (/^completion$/i.test(s)) return site.slice(0, i).filter(x => !used.has(x)); const o = AFTER.find(x => x[0].test(s)), f = o && site.find(x => o[1].test(x) && x !== s && site.indexOf(x) < i), own = /^finishes$/i.test(s) ? site.slice(0, i).filter(x => /^waterproofing$/i.test(x)) : []; return f ? [f] : own.length ? own : i > 0 ? [site[i - 1]] : []; };
  for (const s of secs) {
    const its = items.filter(i => i.section === s), pre = s === LAST ? site.filter(x => !used.has(x)) : before(s); if (site.includes(s)) pre.forEach(x => used.add(x));
    const gate = pre.flatMap(x => ends.get(x)?.all ?? []);
    if (s === site[0]) { const gfc = [...named].find(x => /^good for construction/i.test(x[0]))?.[1]; for (const x of ['Statutory Approvals', 'Site Mobilisation', 'Site Survey and Investigation']) gate.push(...(ends.get(x)?.all ?? [])); if (gfc) gate.push(gfc); else gate.push(...(ends.get('Design and Drawings')?.all ?? [])); if (!gate.length) gate.push(...(ends.get('Project Start and Pre-Construction')?.all ?? [])); }
    const at = new Map<string, string[]>(); let last: string[] = [], from = gate, k = 0;
    while (k < its.length) {
      const it = its[k], kind = it.repeats ? repeatKind(it, locs) : null, places = kind ? locs.filter(l => l.level === kind) : [];
      if (!places.length) {
        const id = make(it, null); named.set(it.name, id); k++;
        if (it.approval) { if (LATE.test(it.name)) late.push(id); else { gate.forEach(p => lk(p, id)); last.push(id); } continue; }
        if (/^as-built drawings$/i.test(it.name)) { late.push(id); continue; }
        if (!(last.length && TOGETHER.test(it.name))) { if (last.length) from = last; last = []; } from.forEach(p => lk(p, id)); last.push(id); continue;
      }
      const run: LibItem[] = []; while (k < its.length && its[k].repeats && repeatKind(its[k], locs) === kind) run.push(its[k++]);
      const start = last.length ? last : gate, slab = /structure$/i.test(s) ? run.findIndex(r => /slab concrete/i.test(r.name)) : -1, tails: string[] = []; let root: string | null | undefined, prev: string[] = [];
      places.forEach((l, n) => {
        const fresh = l.parent_id !== root; if (fresh) { root = l.parent_id; prev = []; } let cur: string[] = [], pre2: string[] = []; const now: string[] = [];
        run.forEach((r, j) => {
          const id = make(r, l.id); if (!(cur.length && TOGETHER.test(r.name))) { pre2 = cur; cur = []; } pre2.forEach(p => lk(p, id));
          if (!pre2.length) { const here = last.length ? [] : pre.flatMap(x => ends.get(x)?.at.get(l.id) ?? []); here.forEach(p => lk(p, id)); if (fresh && !here.length) start.forEach(p => lk(p, id)); }
          if (prev[j]) { if (slab >= 0 && !pre2.length) lk(prev[slab], id, 1); else if (!/^curing/i.test(r.name)) lk(prev[j], id); }
          cur.push(id); now.push(id); });
        prev = now; at.set(l.id, cur); const nx = places[n + 1]; if (!nx || nx.parent_id !== l.parent_id) tails.push(...cur); });
      last = tails; from = tails;
    }
    ends.set(s, { all: last, at });
    if (s === LAST) { const fin = named.get('Final inspection'), pc = named.get('Practical completion'); for (const id of late) { if (fin) lk(fin, id); else last.forEach(p => lk(p, id)); if (fin && pc) lk(id, pc); } }
  }
  return links;
}
