'use client';
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { call, PCtx, unlocks, useMe } from '@/lib/client';
import { compute } from '@/lib/engine';
import type { Bundle } from '@/lib/types';
import { Failed, Field, Loading } from './ui';
export default function ProjectGate({ id, children }: { id: string; children: ReactNode }) {
  const me = useMe(), [b, setB] = useState<Bundle | null>(null), [err, setErr] = useState(''), [ask, setAsk] = useState<string | null>(null), [pw, setPw] = useState(''), [bad, setBad] = useState('');
  const load = useCallback(async () => { const x = await call<Bundle>(`/api/projects/${id}`); setB(x); setErr(''); dispatchEvent(new CustomEvent('plt-project', { detail: x.project.name })); }, [id]);
  const reload = useCallback(async () => { try { await load(); } catch (e) { const st = (e as { status?: number }).status; if (st === 423) { setB(null); setAsk('This project'); setBad('The project password was changed. Enter the new one.'); } else if (st === 404) { setB(null); setErr((e as Error).message); } } }, [load]);
  const open = useCallback(async (password?: string) => { setErr(''); try { const r = await call(`/api/projects/${id}/unlock`, 'POST', { password }); if (r.needPassword) { setAsk(r.name); return; } if (r.token) unlocks[id] = r.token; await load(); setAsk(null); setPw(''); } catch (e) { if (password) setBad((e as Error).message); else setErr((e as Error).message); } }, [id, load]);
  useEffect(() => { void open(); const f = () => void reload(); addEventListener('plt-refresh', f); return () => { removeEventListener('plt-refresh', f); delete unlocks[id]; }; }, [open, reload, id]);
  const v = useMemo(() => b && { b, c: compute(b), id, reload }, [b, id, reload]);
  if (ask) return <form className="panel max-w-sm mx-auto mt-16 p-5 grid gap-3" onSubmit={e => { e.preventDefault(); setBad(''); void open(pw); }}><h1 className="font-bold text-[15px]">{ask} is locked</h1><Field label="Project password"><input className="in" type="password" autoFocus autoComplete="off" value={pw} onChange={e => setPw(e.target.value)} /></Field>{bad && <p role="alert" style={{ color: 'var(--bad)' }}>{bad}</p>}<button className="btn btn-p" disabled={!pw}>Open project</button></form>;
  if (err) return <Failed text={err} retry={() => void open()} />; if (!v || !me) return <Loading />;
  return <PCtx.Provider value={v}>{children}</PCtx.Provider>;
}
