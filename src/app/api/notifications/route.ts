import { api, body, NOTICE_TYPES } from '@/server/api';
import { HttpError, need, saveSetting, setting } from '@/server/auth';
import { store } from '@/server/store';
const only = async () => { const u = await need('notifications'); if (u.role !== 'plan') throw new HttpError(403, 'Notifications are only for the Planning account.'); return u; };
export const GET = api(async () => { await only(); return { rows: await store().all('plt_notifications', {}, { order: '-at', limit: 200 }), types: NOTICE_TYPES, prefs: await setting('notice_prefs', {}) }; });
export const POST = api(async req => { await only(); const b = await body(req); if (b.prefs) await saveSetting('notice_prefs', Object.fromEntries(NOTICE_TYPES.map(t => [t, b.prefs[t] !== false]))); if (b.readAll) { const r = await store().all<any>('plt_notifications', { read: false }); if (r.length) await store().apply([{ t: 'plt_notifications', put: r.map(x => ({ ...x, read: true })) }]); } });
