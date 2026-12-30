import { REGISTERS } from '@/lib/registers';
/** name:type pairs. The SQL file and the backup list are made from this. */
const CORE: Record<string, string> = {
  plt_projects: 'name:text project_code:text project_type:text project_group:text size_value:num size_unit:text client:text consultant:text architect:text main_contractor:text contract_type:text state:text district:text place:text latitude:num longitude:num no_of_blocks:int no_of_basements:int no_of_floors:int start_chainage:num end_chainage:num weekly_off:int weight_method:text section_weights:json planned_start:date planned_end:date contract_completion:date defect_liability_end:date fixed_planned:date fixed_expected:date description:text status:text sort_order:int rev:int created_at:ts',
  plt_project_values: 'project_id:text contract_value:num approved_budget:num retention_pct:num advance:num actual_cost:num',
  plt_locations: 'project_id:text parent_id:text level:text code:text name:text chainage_from:num chainage_to:num sort_order:int',
  plt_activities: 'project_id:text s_no:int activity_name:text section:text trade:text location_id:text duration_type:text planned_duration:num planned_start:date planned_end:date baseline_start:date baseline_end:date actual_start:date actual_end:date expected_end:date progress_percent:num weightage:num is_milestone:bool is_approval:bool is_main:bool hold_point:bool on_hold:bool not_applicable:bool remarks:text incharge:text delay_reason:text quantity:num uom:text completed_qty:num approved_on:date qty_na:bool updated_at:ts updated_by:text',
  plt_activity_links: 'project_id:text predecessor:text successor:text type:text lag:num',
  plt_holidays: 'project_id:text date:date name:text approved:bool',
  plt_daily_reports: 'project_id:text date:date weather:text hours_lost:num visitors:text problems:text tomorrow:text notes:text state:text submitted_by:text submitted_at:ts',
  plt_dpr_progress: 'project_id:text report_id:text activity_id:text quantity:num counted:num note:text reason:text',
  plt_manpower_daily: 'project_id:text activity_id:text date:date trade:text contractor:text number:num remarks:text updated_by:text',
  plt_audit_logs: 'at:ts who:text role:text action:text project_id:text project:text activity:text section:text field:text old_value:text new_value:text',
  plt_users: 'email:text name:text role:text password_hash:text active:bool',
  plt_presence: 'who:text role:text project_id:text page:text at:ts',
  plt_notifications: 'at:ts type:text project_id:text project:text text:text by:text read:bool',
  plt_settings: 'value:json',
  plt_files: 'project_id:text module:text name:text mime:text size:int sha256:text at:ts by:text',
  plt_backups: 'at:ts kind:text label:text size:int counts:json checksum:text verified:bool parts:int by:text',
  plt_backup_parts: 'backup_id:text n:int data:text',
};
const T: Record<string, string> = { text: 'text', num: 'double precision', int: 'integer', bool: 'boolean', date: 'text', ts: 'text', json: 'jsonb' };
const colT = (t: string) => (['num', 'money', 'pct'].includes(t) ? 'num' : t === 'int' ? 'int' : t === 'bool' ? 'bool' : t === 'date' ? 'date' : ['checks', 'activities'].includes(t) ? 'json' : 'text');
export const TABLES: Record<string, Record<string, string>> = {};
for (const [k, v] of Object.entries(CORE)) TABLES[k] = Object.fromEntries(v.split(' ').map(x => x.split(':') as [string, string]));
for (const r of REGISTERS) TABLES[r.table] = { project_id: 'text', created_at: 'ts', created_by: 'text', updated_at: 'ts', ...Object.fromEntries(r.cols.filter(c => !(r.key === 'boq' && c.k === 'rate')).map(c => [c.k, colT(c.type)])) };
TABLES.plt_boq_rates = { project_id: 'text', rate: 'num' };
/** Tables that belong to one project; deleted with it. */
export const PROJECT_TABLES = Object.keys(TABLES).filter(t => TABLES[t].project_id && !['plt_audit_logs', 'plt_presence', 'plt_notifications'].includes(t));
export const NO_BACKUP = ['plt_backups', 'plt_backup_parts', 'plt_presence'];
export function sql(): string {
  const dates = (c: Record<string, string>) => Object.entries(c).filter(([, t]) => t === 'date').map(([k]) => `check ("${k}" is null or "${k}" ~ '^\\d{4}-\\d{2}-\\d{2}$')`);
  let s = '-- INFRONEX tables. Made by "npm run sql" from src/server/schema.ts. Dates are stored as YYYY-MM-DD.\nbegin;\n';
  for (const [t, c] of Object.entries(TABLES)) {
    s += `create table if not exists public.${t} (\n  id text primary key,\n  ${[...Object.entries(c).map(([k, v]) => `"${k}" ${T[v]}`), ...dates(c)].join(',\n  ')}\n);\nalter table public.${t} enable row level security;\nrevoke all on public.${t} from public;\n`;
    if (c.project_id) s += `create index if not exists ${t}_project on public.${t} (project_id);\n`;
  }
  s += `create index if not exists plt_audit_at on public.plt_audit_logs (at desc);
create unique index if not exists plt_dpr_day on public.plt_daily_reports (project_id, date);
do $$ begin if exists (select 1 from pg_roles where rolname='anon') then
  execute 'revoke all on all tables in schema public from anon, authenticated';
end if; end $$;
-- Notifications go only to the Planning account: the table has no recipient, and only the server reads it for Planning.

-- Saves a schedule batch or a restore in one transaction.
create or replace function public.plt_apply(ops jsonb) returns void language plpgsql security definer set search_path = public as $$
declare o jsonb; cols text; sets text;
begin
  for o in select * from jsonb_array_elements(ops) loop
    if (o->>'t') !~ '^plt_[a-z_]+$' then raise exception 'bad table'; end if;
    if o ? 'clear' then execute format('delete from public.%I', o->>'t'); end if;
    if o ? 'del' then execute format('delete from public.%I where id in (select jsonb_array_elements_text($1))', o->>'t') using o->'del'; end if;
    if o ? 'put' and jsonb_array_length(o->'put') > 0 then
      select string_agg(quote_ident(column_name), ','), string_agg(format('%1$I=excluded.%1$I', column_name), ',') into cols, sets
        from information_schema.columns where table_schema='public' and table_name=o->>'t';
      execute format('insert into public.%1$I (%2$s) select %2$s from jsonb_populate_recordset(null::public.%1$I, $1) on conflict (id) do update set %3$s', o->>'t', cols, sets) using o->'put';
    end if;
  end loop;
end $$;
revoke all on function public.plt_apply(jsonb) from public;
do $$ begin if exists (select 1 from pg_roles where rolname='service_role') then
  execute 'revoke all on function public.plt_apply(jsonb) from anon, authenticated';
  execute 'grant execute on function public.plt_apply(jsonb) to service_role';
  execute 'grant all on all tables in schema public to service_role';
end if; end $$;
commit;
`;
  return s;
}
