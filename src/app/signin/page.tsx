'use client';
import { useEffect, useState } from 'react';
import { APP } from '@/lib/config';
import { call } from '@/lib/client';
export default function SignIn() {
  const [demo, setDemo] = useState<boolean | null>(null), [setup, setSetup] = useState<string | null>(null), [n, setN] = useState({ code: '', password: '', again: '' }), [err, setErr] = useState(''), [busy, setBusy] = useState(false), [f, setF] = useState({ email: '', password: '' });
  useEffect(() => { if (new URLSearchParams(location.search).get('ended')) setErr('Your session has ended. Please sign in again.'); call('/api/auth/me').then(m => { if (m.user) location.replace('/projects'); setDemo(m.demo); setSetup(m.setup ? m.setupFrom : null); }).catch(e => setErr(e.message)); }, []);
  const go = async (u: string, d: unknown) => { setBusy(true); setErr(''); try { await call(u, 'POST', d); location.assign('/projects'); } catch (e) { setErr((e as Error).message); setBusy(false); } };
  return <main className="min-h-screen grid lg:grid-cols-[1.1fr_1fr]">
    <div className="hidden lg:flex flex-col justify-between p-12 text-white" style={{ background: '#14213d' }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <div className="flex items-center gap-3 text-lg font-bold"><img src="/brand/symbol.svg" width="40" height="40" alt="" />{APP.name}</div>
      <svg viewBox="0 0 520 330" className="w-full max-w-2xl self-center" fill="none" aria-hidden><path d="M0 312h520" stroke="#f8fafc" strokeWidth="6" /><path d="M94 312V34M76 58h330M94 14 60 58M94 14l280 44" stroke="#facc15" strokeWidth="5" strokeLinejoin="round" /><path d="M330 60v52" stroke="#f8fafc" strokeWidth="2" /><path d="M296 112h70v34h-70z" fill="#f97316" />{[0, 1, 2, 3].map(r => [0, 1, 2].map(c => <rect key={`${r}${c}`} x={188 + c * 78} y={270 - r * 42} width="70" height="34" fill={r === 3 && c > 0 ? 'none' : '#f97316'} stroke="#f97316" strokeWidth="1.5" strokeDasharray={r === 3 && c > 0 ? '5 5' : ''} />))}</svg>
      <p className="text-2xl font-semibold">{APP.tagline}</p></div>
    <div className="grid place-items-center p-6"><div className="w-full max-w-sm grid gap-5">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <div className="lg:hidden flex items-center gap-3 font-bold text-lg"><img src="/brand/symbol.svg" width="44" height="44" alt="" />{APP.name}</div>
      {setup ? <form className="grid gap-3" onSubmit={e => { e.preventDefault(); if (n.password !== n.again) return setErr('The two passwords are not the same.'); void go('/api/auth/setup', n); }}><h1 className="text-xl font-bold">First-time setup</h1><p className="text-mute">Set the Planning password. Planning then sets the other two in User Management. This screen appears only once.</p>{setup === 'table' && <p className="text-mute">The setup code is in your Supabase project: Table Editor, table plt_settings, row setup_code. Type it without the quote marks.</p>}{err && <p role="alert" style={{ color: 'var(--bad)' }}>{err}</p>}{([['code', setup === 'env' ? 'Setup code (your CRON_SECRET)' : 'Setup code'], ['password', 'Planning password, at least 10 characters'], ['again', 'Planning password again']] as const).map(([k, l]) => <label key={k}><span className="lbl">{l}</span><input className="in !h-10" type="password" autoComplete={k === 'code' ? 'off' : 'new-password'} required minLength={k === 'code' ? 1 : 10} value={n[k]} onChange={e => setN({ ...n, [k]: e.target.value })} /></label>)}<button className="btn btn-p !h-10" disabled={busy}>{busy ? 'Saving' : 'Save and open INFRONEX'}</button></form> : <><div><h1 className="text-xl font-bold">Sign in</h1><p className="text-mute mt-1">Project Control</p></div>
      {err && <p role="alert" className="rounded-md px-3 py-2 border" style={{ borderColor: 'var(--bad)', color: 'var(--bad)' }}>{err}</p>}
      <form className="grid gap-3" onSubmit={e => { e.preventDefault(); void go('/api/auth/login', f); }}>
        <label><span className="lbl">Email</span><input className="in !h-10" type="email" autoComplete="username" required value={f.email} onChange={e => setF({ ...f, email: e.target.value })} /></label>
        <label><span className="lbl">Password</span><input className="in !h-10" type="password" autoComplete="current-password" required value={f.password} onChange={e => setF({ ...f, password: e.target.value })} /></label>
        <button className="btn btn-p !h-10" disabled={busy}>{busy ? 'Signing in' : 'Sign in'}</button></form>
      {demo && <div className="border-t border-line pt-4 grid gap-2"><p className="text-mute">Demo mode: open any account without a password.</p><div className="grid grid-cols-3 gap-2">{[['admin', 'Admin'], ['plan', 'Planning'], ['site', 'Site user']].map(([r, n]) => <button key={r} className="btn" disabled={busy} onClick={() => go('/api/auth/demo', { role: r })}>{n}</button>)}</div></div>}</>}
    </div></div></main>;
}
