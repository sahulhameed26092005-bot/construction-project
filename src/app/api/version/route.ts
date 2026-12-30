import { APP } from '@/lib/config';
export const dynamic = 'force-dynamic';
export const GET = () => Response.json({ version: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 8) || APP.version });
