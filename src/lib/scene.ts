import type { SceneData, Unit } from '@/components/IsoScene';
import { groupProgress, type Calc } from './engine';
import { shapeOf } from './library';
import type { Activity, Bundle, Project } from './types';
/** The scene from real location progress; used when the whole project is open. */
export function sceneOf(b: Bundle, c: Calc): SceneData | null {
  const m = new Map<string, Activity[]>(); for (const a of b.activities) if (a.location_id) (m.get(a.location_id) ?? m.set(a.location_id, []).get(a.location_id)!).push(a);
  const unit = (l: { id: string; name: string }): Unit => { const g = groupProgress(m.get(l.id) ?? [], c); return { p: g.progress, late: g.progress < 100 && (m.get(l.id) ?? []).some(a => c.a[a.id].status === 'Delayed' && c.a[a.id].delay >= 10), name: l.name, id: l.id }; }, roots = b.locations.filter(l => l.level === 'block'), kids = (r: string, k: string) => b.locations.filter(l => l.parent_id === r && l.level === k);
  if (!roots.length) return null; const g = roots.map(r => ({ f: kids(r.id, 'floor'), s: kids(r.id, 'span'), p: kids(r.id, 'pier'), c: kids(r.id, 'chainage'), z: kids(r.id, 'zone') }));
  if (g.some(x => x.f.length)) return { kind: 'building', groups: g.filter(x => x.f.length).map(x => ({ units: x.f.map(unit) })) }; if (g.some(x => x.s.length)) return { kind: 'bridge', groups: g.filter(x => x.s.length).map(x => ({ units: x.s.map(unit), piers: x.p.map(unit) })) }; if (g.some(x => x.c.length)) return { kind: 'linear', groups: g.map(x => ({ units: x.c.map(unit) })) };
  const z = g.flatMap(x => x.z); return z.length ? { kind: 'zones', groups: [{ units: z.map(unit) }] } : null;
}
/** A small version for the project card, where only the overall progress is known. */
export function sceneFromTotal(p: Project, overall: number | null, late: boolean): SceneData {
  const kind = shapeOf(p.project_type), fill = (n: number): Unit[] => Array.from({ length: n }, (_, i) => ({ p: Math.max(0, Math.min(100, ((overall ?? 0) / 100) * n * 100 - i * 100)), late }));
  if (kind === 'building') { const n = Math.min(9, Math.max(2, Math.round((p.no_of_floors ?? 3) + 1))), t = Math.min(3, Math.max(1, p.no_of_blocks ?? 1)); return { kind, groups: Array.from({ length: t }, () => ({ units: fill(n) })) }; }
  if (kind === 'bridge') { const all = fill(10); return { kind, groups: [{ piers: all.slice(0, 5), units: all.slice(5, 9) }] }; } if (kind === 'linear') return { kind, groups: [{ units: fill(9) }] }; return { kind: 'zones', groups: [{ units: fill(6) }] };
}
