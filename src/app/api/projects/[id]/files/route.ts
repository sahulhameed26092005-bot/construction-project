import crypto from 'node:crypto';
import { api, logOps } from '@/server/api';
import { HttpError, need, openProject } from '@/server/auth';
import { store } from '@/server/store';
import { fileUrl } from '@/server/registers';
import { uid } from '@/lib/format';
import { MODULES, type Module } from '@/lib/registers';
/** The first bytes decide the file type; the name sent by the browser is not trusted. */
function sniff(b: Buffer): string | null {
  if (b.length < 12) return null; if (b[0] === 0xff && b[1] === 0xd8) return 'image/jpeg'; if (b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return 'image/png'; if (b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') return 'image/webp'; if (b.toString('latin1', 0, 5) === '%PDF-') return 'application/pdf'; return null;
}
export const POST = api<{ id: string }>(async (req, { id }) => {
  const f = await req.formData(), m = String(f.get('module')) as Module; if (!(m in MODULES)) throw new HttpError(400, 'Unknown page.'); const u = await need(m, 'edit'), p = await openProject(u, id), file = f.get('file'); if (!(file instanceof File)) throw new HttpError(400, 'Choose a file.');
  if (file.size > 4_000_000) throw new HttpError(413, 'The file is larger than 4 MB.'); const data = Buffer.from(await file.arrayBuffer()), mime = sniff(data); if (!mime) throw new HttpError(415, 'Only JPG, PNG, WebP and PDF files can be uploaded.');
  const fid = uid(); await store().putFile(fid, data, mime); await store().apply([{ t: 'plt_files', put: [{ id: fid, project_id: id, module: m, name: file.name.slice(0, 200), mime, size: data.length, sha256: crypto.createHash('sha256').update(data).digest('hex'), at: new Date().toISOString(), by: u.name }] }, ...logOps(u, p, [{ action: 'File uploaded', new: file.name.slice(0, 200) }])]); return { id: fid, url: fileUrl(fid) };
});
