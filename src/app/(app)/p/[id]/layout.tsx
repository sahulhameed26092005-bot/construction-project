import type { ReactNode } from 'react';
import ProjectGate from '@/components/ProjectGate';
export default async function L({ children, params }: { children: ReactNode; params: Promise<{ id: string }> }) { const { id } = await params; return <ProjectGate key={id} id={id}>{children}</ProjectGate>; }
