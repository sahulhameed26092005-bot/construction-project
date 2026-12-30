'use client';
import dynamic from 'next/dynamic';
import { Loading } from '@/components/ui';
const W = dynamic(() => import('@/components/pages/Wizard'), { ssr: false, loading: () => <Loading /> });
export default function P() { return <W />; }
