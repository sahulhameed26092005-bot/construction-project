'use client';
import dynamic from 'next/dynamic';
import { notFound, useParams } from 'next/navigation';
import type { ComponentType } from 'react';
import { Loading } from '@/components/ui';
const l = (f: () => Promise<{ default: ComponentType }>) => dynamic(f, { ssr: false, loading: () => <Loading /> });
const PAGES: Record<string, ComponentType> = {
  dashboard: l(() => import('@/components/pages/Dashboard')), schedule: l(() => import('@/components/pages/Schedule')), gantt: l(() => import('@/components/pages/GanttPage')), lookahead: l(() => import('@/components/pages/LookAhead')), delays: l(() => import('@/components/pages/Delays')),
  locations: l(() => import('@/components/pages/Locations')), view3d: l(() => import('@/components/pages/View3D')), charts: l(() => import('@/components/pages/Charts')), plans: l(() => import('@/components/pages/Plans')), photos: l(() => import('@/components/pages/Photos')),
  dpr: l(() => import('@/components/pages/Dpr')), manpower: l(() => import('@/components/pages/Manpower')), machinery: l(() => import('@/components/pages/Regs').then(m => ({ default: m.Machinery }))), materials: l(() => import('@/components/pages/Regs').then(m => ({ default: m.Materials }))), quality: l(() => import('@/components/pages/Regs').then(m => ({ default: m.Quality }))), safety: l(() => import('@/components/pages/Regs').then(m => ({ default: m.Safety }))), drawings: l(() => import('@/components/pages/Regs').then(m => ({ default: m.Drawings }))), approvals: l(() => import('@/components/pages/Regs').then(m => ({ default: m.Approvals }))), snags: l(() => import('@/components/pages/Regs').then(m => ({ default: m.Snags }))), boq: l(() => import('@/components/pages/Regs').then(m => ({ default: m.Boq }))), contracts: l(() => import('@/components/pages/Regs').then(m => ({ default: m.Contracts }))),
};
export default function P() { const { page } = useParams<{ page: string }>(), C = PAGES[page]; if (!C) notFound(); return <C />; }
