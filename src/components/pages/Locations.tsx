'use client';
import { useMemo, useState } from 'react';
import { useProject, useTools } from '@/lib/client';
import { descendants, groupProgress } from '@/lib/engine';
import { pct, STATUS_COLOR } from '@/lib/format';
import { Bar, Panel, StatusChip } from '@/components/ui';
import LocationPicture, { StatusLegend } from '@/components/LocationPicture';
import ActivityList from '@/components/ActivityList';
export default function Locations() {
  const { b, c } = useProject(), [on, setOn] = useState(''), rows = useMemo(() => b.locations.map(l => { const s = descendants(b.locations, l.id), acts = b.activities.filter(a => a.location_id && s.has(a.location_id)); return { l, acts, g: groupProgress(acts, c) }; }), [b, c]), sel = rows.find(r => r.l.id === on); useTools({ title: 'Location Progress', table: () => [{ name: 'Locations', head: ['Location', 'Progress %', 'Planned %', 'Activities', 'Done', 'Delayed', 'Status'], rows: rows.map(r => [r.l.name, r.g.progress, r.g.planned, r.g.count, r.g.done, r.g.delayed, r.g.status]) }] });
  return <div className="grid gap-3"><h1 className="pg-title">Location Progress</h1><Panel title="Picture" right={<StatusLegend />}><LocationPicture b={b} c={c} on={on} pick={i => setOn(i === on ? '' : i)} /></Panel>{sel && <Panel title={sel.l.name} right={<button className="btn !h-7" onClick={() => setOn('')}>Close</button>}><ActivityList acts={sel.acts} max={200} /></Panel>}<Panel title="All locations"><div className="overflow-auto max-h-[60vh]"><table className="tbl"><thead><tr><th>Location</th><th className="min-w-[150px]">Progress</th><th>%</th><th>Planned</th><th>Activities</th><th>Done</th><th>Delayed</th><th>Status</th></tr></thead><tbody>{rows.map(({ l, g }) => <tr key={l.id} className="cursor-pointer hover:bg-raised" onClick={() => setOn(l.id)}><td style={{ paddingLeft: l.parent_id ? 24 : 8, fontWeight: l.parent_id ? 400 : 600 }}>{l.name}</td><td><Bar v={g.progress} plan={g.planned} color={STATUS_COLOR[g.status]} /></td><td className="num text-right">{pct(g.progress)}</td><td className="num text-right">{pct(g.planned)}</td><td className="num text-right">{g.count}</td><td className="num text-right">{g.done}</td><td className="num text-right">{g.delayed}</td><td>{g.count ? <StatusChip s={g.status} /> : <span className="text-mute">No work placed here</span>}</td></tr>)}</tbody></table></div></Panel></div>;
}
