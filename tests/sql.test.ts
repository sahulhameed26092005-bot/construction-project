import { PGlite } from '@electric-sql/pglite';
import { expect, it } from 'vitest';
import { sql, TABLES } from '../src/server/schema';
it('the SQL runs, is safe to run twice, and applies batches in one transaction', async () => {
  const db = new PGlite(); await db.exec('create role anon; create role authenticated; create role service_role;'); await db.exec(sql()); await db.exec(sql());
  const n = await db.query<{ n: number }>("select count(*)::int n from pg_tables where schemaname='public' and rowsecurity"); expect(n.rows[0].n).toBe(Object.keys(TABLES).length);
  const run = (o: object[]) => db.query('select plt_apply($1::jsonb)', [JSON.stringify(o)]);
  await run([{ t: 'plt_boq_items', put: [{ id: 'a', project_id: 'p', item: '1', quantity: 2.5, links: [{ id: 'x' }] }] }]);
  await run([{ t: 'plt_boq_items', put: [{ id: 'a', project_id: 'p', item: '2', quantity: 3 }] }]);
  await expect(run([{ t: 'plt_boq_items', del: ['a'] }, { t: 'plt_projects', put: [{ id: 'p', planned_start: 'bad' }] }])).rejects.toThrow();
  const r = await db.query<any>('select * from plt_boq_items'); expect(r.rows).toHaveLength(1); expect(r.rows[0].item).toBe('2');
  await run([{ t: 'plt_boq_items', clear: true, put: [] }]); expect((await db.query('select * from plt_boq_items')).rows).toHaveLength(0);
  const priv = await db.query<any>("select has_table_privilege('anon','plt_projects','select') a, has_function_privilege('anon','plt_apply(jsonb)','execute') b, has_function_privilege('service_role','plt_apply(jsonb)','execute') c"); expect(priv.rows[0]).toEqual({ a: false, b: false, c: true });
}, 60000);
