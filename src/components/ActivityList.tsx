'use client';
import { useProject } from '@/lib/client';
import { dmy } from '@/lib/format';
import type { Activity } from '@/lib/types';
import { StatusChip } from './ui';
export default function ActivityList({ acts, max = 60 }: { acts: Activity[]; max?: number }) { const { c } = useProject(); return <div className="overflow-auto max-h-80 border border-line rounded"><table className="tbl"><thead><tr><th>Activity</th><th>Section</th><th>Progress</th><th>Status</th><th>Planned end</th><th>Forecast / actual end</th><th>Delay</th></tr></thead><tbody>{acts.slice(0, max).map(a => { const x = c.a[a.id]; return <tr key={a.id}><td>{a.activity_name}</td><td>{a.section}</td><td className="num text-right">{a.not_applicable ? 'NA' : x.p.toFixed(1) + '%'}</td><td>{a.not_applicable ? 'NA' : <StatusChip s={x.status} />}</td><td className="num">{dmy(a.planned_end)}</td><td className="num">{dmy(x.fEnd)}</td><td className="num text-right">{x.delay || '–'}</td></tr>; })}{!acts.length && <tr><td colSpan={7} className="text-mute">No activities.</td></tr>}</tbody></table>{acts.length > max && <p className="p-2 text-mute">{acts.length - max} more in the Master Schedule.</p>}</div>; }
