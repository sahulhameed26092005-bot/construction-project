'use client';
import dynamic from 'next/dynamic';
import { notFound, useParams } from 'next/navigation';
import type { ComponentType } from 'react';
import { Loading } from '@/components/ui';
const l = (f: () => Promise<{ default: ComponentType }>) => dynamic(f, { ssr: false, loading: () => <Loading /> }), a = (k: 'Users' | 'Notices' | 'MonitorPage' | 'HistoryPage' | 'Access' | 'Backup') => l(() => import('@/components/pages/Admin').then(m => ({ default: m[k] })));
const PAGES: Record<string, ComponentType> = { users: a('Users'), notifications: a('Notices'), monitor: a('MonitorPage'), history: a('HistoryPage'), access: a('Access'), backup: a('Backup'), holidays: l(() => import('@/components/pages/Holidays')), command: l(() => import('@/components/pages/Command')), overall: l(() => import('@/components/pages/Overall')) };
export default function P() { const { page } = useParams<{ page: string }>(), C = PAGES[page]; if (!C) notFound(); return <C />; }
