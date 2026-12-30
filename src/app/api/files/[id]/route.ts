import { api } from '@/server/api';
import { currentUser, HttpError, verify } from '@/server/auth';
import { store } from '@/server/store';
export const GET = api<{ id: string }>(async (req, { id }) => {
  if (!(await currentUser())) throw new HttpError(401, 'Please sign in again.'); const t = verify<{ f: string }>(new URL(req.url).searchParams.get('t')); if (t?.f !== id) throw new HttpError(403, 'This link has ended. Reload the page.');
  const meta = await store().one<any>('plt_files', id), f = meta && (await store().getFile(id)); if (!f) throw new HttpError(404, 'File not found.'); if (f.url) return Response.redirect(f.url, 302);
  return new Response(new Uint8Array(f.data!), { headers: { 'Content-Type': meta.mime, 'Cache-Control': 'private, max-age=600', 'Content-Disposition': 'inline', 'X-Content-Type-Options': 'nosniff' } });
});
