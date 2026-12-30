import { api } from '@/server/api';
import { store } from '@/server/store';
export const GET = api(async () => { await store().one('plt_settings', 'health'); return { ok: true, mode: store().demo ? 'demo' : 'live' }; });
