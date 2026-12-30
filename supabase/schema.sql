-- INFRONEX tables. Made by "npm run sql" from src/server/schema.ts. Dates are stored as YYYY-MM-DD.
begin;
create table if not exists public.plt_projects (
  id text primary key,
  "name" text,
  "project_code" text,
  "project_type" text,
  "project_group" text,
  "size_value" double precision,
  "size_unit" text,
  "client" text,
  "consultant" text,
  "architect" text,
  "main_contractor" text,
  "contract_type" text,
  "state" text,
  "district" text,
  "place" text,
  "latitude" double precision,
  "longitude" double precision,
  "no_of_blocks" integer,
  "no_of_basements" integer,
  "no_of_floors" integer,
  "start_chainage" double precision,
  "end_chainage" double precision,
  "weekly_off" integer,
  "weight_method" text,
  "section_weights" jsonb,
  "planned_start" text,
  "planned_end" text,
  "contract_completion" text,
  "defect_liability_end" text,
  "fixed_planned" text,
  "fixed_expected" text,
  "description" text,
  "status" text,
  "sort_order" integer,
  "rev" integer,
  "created_at" text,
  check ("planned_start" is null or "planned_start" ~ '^\d{4}-\d{2}-\d{2}$'),
  check ("planned_end" is null or "planned_end" ~ '^\d{4}-\d{2}-\d{2}$'),
  check ("contract_completion" is null or "contract_completion" ~ '^\d{4}-\d{2}-\d{2}$'),
  check ("defect_liability_end" is null or "defect_liability_end" ~ '^\d{4}-\d{2}-\d{2}$'),
  check ("fixed_planned" is null or "fixed_planned" ~ '^\d{4}-\d{2}-\d{2}$'),
  check ("fixed_expected" is null or "fixed_expected" ~ '^\d{4}-\d{2}-\d{2}$')
);
alter table public.plt_projects enable row level security;
revoke all on public.plt_projects from public;
create table if not exists public.plt_project_values (
  id text primary key,
  "project_id" text,
  "contract_value" double precision,
  "approved_budget" double precision,
  "retention_pct" double precision,
  "advance" double precision,
  "actual_cost" double precision
);
alter table public.plt_project_values enable row level security;
revoke all on public.plt_project_values from public;
create index if not exists plt_project_values_project on public.plt_project_values (project_id);
create table if not exists public.plt_locations (
  id text primary key,
  "project_id" text,
  "parent_id" text,
  "level" text,
  "code" text,
  "name" text,
  "chainage_from" double precision,
  "chainage_to" double precision,
  "sort_order" integer
);
alter table public.plt_locations enable row level security;
revoke all on public.plt_locations from public;
create index if not exists plt_locations_project on public.plt_locations (project_id);
create table if not exists public.plt_activities (
  id text primary key,
  "project_id" text,
  "s_no" integer,
  "activity_name" text,
  "section" text,
  "trade" text,
  "location_id" text,
  "duration_type" text,
  "planned_duration" double precision,
  "planned_start" text,
  "planned_end" text,
  "baseline_start" text,
  "baseline_end" text,
  "actual_start" text,
  "actual_end" text,
  "expected_end" text,
  "progress_percent" double precision,
  "weightage" double precision,
  "is_milestone" boolean,
  "is_approval" boolean,
  "is_main" boolean,
  "hold_point" boolean,
  "on_hold" boolean,
  "not_applicable" boolean,
  "remarks" text,
  "incharge" text,
  "delay_reason" text,
  "quantity" double precision,
  "uom" text,
  "completed_qty" double precision,
  "approved_on" text,
  "qty_na" boolean,
  "updated_at" text,
  "updated_by" text,
  check ("planned_start" is null or "planned_start" ~ '^\d{4}-\d{2}-\d{2}$'),
  check ("planned_end" is null or "planned_end" ~ '^\d{4}-\d{2}-\d{2}$'),
  check ("baseline_start" is null or "baseline_start" ~ '^\d{4}-\d{2}-\d{2}$'),
  check ("baseline_end" is null or "baseline_end" ~ '^\d{4}-\d{2}-\d{2}$'),
  check ("actual_start" is null or "actual_start" ~ '^\d{4}-\d{2}-\d{2}$'),
  check ("actual_end" is null or "actual_end" ~ '^\d{4}-\d{2}-\d{2}$'),
  check ("expected_end" is null or "expected_end" ~ '^\d{4}-\d{2}-\d{2}$'),
  check ("approved_on" is null or "approved_on" ~ '^\d{4}-\d{2}-\d{2}$')
);
alter table public.plt_activities enable row level security;
revoke all on public.plt_activities from public;
create index if not exists plt_activities_project on public.plt_activities (project_id);
create table if not exists public.plt_activity_links (
  id text primary key,
  "project_id" text,
  "predecessor" text,
  "successor" text,
  "type" text,
  "lag" double precision
);
alter table public.plt_activity_links enable row level security;
revoke all on public.plt_activity_links from public;
create index if not exists plt_activity_links_project on public.plt_activity_links (project_id);
create table if not exists public.plt_holidays (
  id text primary key,
  "project_id" text,
  "date" text,
  "name" text,
  "approved" boolean,
  check ("date" is null or "date" ~ '^\d{4}-\d{2}-\d{2}$')
);
alter table public.plt_holidays enable row level security;
revoke all on public.plt_holidays from public;
create index if not exists plt_holidays_project on public.plt_holidays (project_id);
create table if not exists public.plt_daily_reports (
  id text primary key,
  "project_id" text,
  "date" text,
  "weather" text,
  "hours_lost" double precision,
  "visitors" text,
  "problems" text,
  "tomorrow" text,
  "notes" text,
  "state" text,
  "submitted_by" text,
  "submitted_at" text,
  check ("date" is null or "date" ~ '^\d{4}-\d{2}-\d{2}$')
);
alter table public.plt_daily_reports enable row level security;
revoke all on public.plt_daily_reports from public;
create index if not exists plt_daily_reports_project on public.plt_daily_reports (project_id);
create table if not exists public.plt_dpr_progress (
  id text primary key,
  "project_id" text,
  "report_id" text,
  "activity_id" text,
  "quantity" double precision,
  "counted" double precision,
  "note" text,
  "reason" text
);
alter table public.plt_dpr_progress enable row level security;
revoke all on public.plt_dpr_progress from public;
create index if not exists plt_dpr_progress_project on public.plt_dpr_progress (project_id);
create table if not exists public.plt_manpower_daily (
  id text primary key,
  "project_id" text,
  "activity_id" text,
  "date" text,
  "trade" text,
  "contractor" text,
  "number" double precision,
  "remarks" text,
  "updated_by" text,
  check ("date" is null or "date" ~ '^\d{4}-\d{2}-\d{2}$')
);
alter table public.plt_manpower_daily enable row level security;
revoke all on public.plt_manpower_daily from public;
create index if not exists plt_manpower_daily_project on public.plt_manpower_daily (project_id);
create table if not exists public.plt_audit_logs (
  id text primary key,
  "at" text,
  "who" text,
  "role" text,
  "action" text,
  "project_id" text,
  "project" text,
  "activity" text,
  "section" text,
  "field" text,
  "old_value" text,
  "new_value" text
);
alter table public.plt_audit_logs enable row level security;
revoke all on public.plt_audit_logs from public;
create index if not exists plt_audit_logs_project on public.plt_audit_logs (project_id);
create table if not exists public.plt_users (
  id text primary key,
  "email" text,
  "name" text,
  "role" text,
  "password_hash" text,
  "active" boolean
);
alter table public.plt_users enable row level security;
revoke all on public.plt_users from public;
create table if not exists public.plt_presence (
  id text primary key,
  "who" text,
  "role" text,
  "project_id" text,
  "page" text,
  "at" text
);
alter table public.plt_presence enable row level security;
revoke all on public.plt_presence from public;
create index if not exists plt_presence_project on public.plt_presence (project_id);
create table if not exists public.plt_notifications (
  id text primary key,
  "at" text,
  "type" text,
  "project_id" text,
  "project" text,
  "text" text,
  "by" text,
  "read" boolean
);
alter table public.plt_notifications enable row level security;
revoke all on public.plt_notifications from public;
create index if not exists plt_notifications_project on public.plt_notifications (project_id);
create table if not exists public.plt_settings (
  id text primary key,
  "value" jsonb
);
alter table public.plt_settings enable row level security;
revoke all on public.plt_settings from public;
create table if not exists public.plt_files (
  id text primary key,
  "project_id" text,
  "module" text,
  "name" text,
  "mime" text,
  "size" integer,
  "sha256" text,
  "at" text,
  "by" text
);
alter table public.plt_files enable row level security;
revoke all on public.plt_files from public;
create index if not exists plt_files_project on public.plt_files (project_id);
create table if not exists public.plt_backups (
  id text primary key,
  "at" text,
  "kind" text,
  "label" text,
  "size" integer,
  "counts" jsonb,
  "checksum" text,
  "verified" boolean,
  "parts" integer,
  "by" text
);
alter table public.plt_backups enable row level security;
revoke all on public.plt_backups from public;
create table if not exists public.plt_backup_parts (
  id text primary key,
  "backup_id" text,
  "n" integer,
  "data" text
);
alter table public.plt_backup_parts enable row level security;
revoke all on public.plt_backup_parts from public;
create table if not exists public.plt_site_photos (
  id text primary key,
  "project_id" text,
  "created_at" text,
  "created_by" text,
  "updated_at" text,
  "file_id" text,
  "caption" text,
  "date" text,
  "section" text,
  "location_id" text,
  "activity_id" text,
  check ("date" is null or "date" ~ '^\d{4}-\d{2}-\d{2}$')
);
alter table public.plt_site_photos enable row level security;
revoke all on public.plt_site_photos from public;
create index if not exists plt_site_photos_project on public.plt_site_photos (project_id);
create table if not exists public.plt_machinery (
  id text primary key,
  "project_id" text,
  "created_at" text,
  "created_by" text,
  "updated_at" text,
  "name" text,
  "type" text,
  "ownership" text,
  "reg_no" text,
  "fitness_due" text,
  "insurance_due" text,
  "load_test_due" text,
  "remarks" text,
  check ("fitness_due" is null or "fitness_due" ~ '^\d{4}-\d{2}-\d{2}$'),
  check ("insurance_due" is null or "insurance_due" ~ '^\d{4}-\d{2}-\d{2}$'),
  check ("load_test_due" is null or "load_test_due" ~ '^\d{4}-\d{2}-\d{2}$')
);
alter table public.plt_machinery enable row level security;
revoke all on public.plt_machinery from public;
create index if not exists plt_machinery_project on public.plt_machinery (project_id);
create table if not exists public.plt_machinery_daily (
  id text primary key,
  "project_id" text,
  "created_at" text,
  "created_by" text,
  "updated_at" text,
  "date" text,
  "machine_id" text,
  "working" double precision,
  "idle" double precision,
  "breakdown" double precision,
  "fuel" double precision,
  "activity_id" text,
  "remarks" text,
  check ("date" is null or "date" ~ '^\d{4}-\d{2}-\d{2}$')
);
alter table public.plt_machinery_daily enable row level security;
revoke all on public.plt_machinery_daily from public;
create index if not exists plt_machinery_daily_project on public.plt_machinery_daily (project_id);
create table if not exists public.plt_materials (
  id text primary key,
  "project_id" text,
  "created_at" text,
  "created_by" text,
  "updated_at" text,
  "name" text,
  "uom" text,
  "min_stock" double precision,
  "remarks" text
);
alter table public.plt_materials enable row level security;
revoke all on public.plt_materials from public;
create index if not exists plt_materials_project on public.plt_materials (project_id);
create table if not exists public.plt_material_plan (
  id text primary key,
  "project_id" text,
  "created_at" text,
  "created_by" text,
  "updated_at" text,
  "material_id" text,
  "activity_id" text,
  "need_date" text,
  "expected_date" text,
  "quantity" double precision,
  check ("need_date" is null or "need_date" ~ '^\d{4}-\d{2}-\d{2}$'),
  check ("expected_date" is null or "expected_date" ~ '^\d{4}-\d{2}-\d{2}$')
);
alter table public.plt_material_plan enable row level security;
revoke all on public.plt_material_plan from public;
create index if not exists plt_material_plan_project on public.plt_material_plan (project_id);
create table if not exists public.plt_material_receipts (
  id text primary key,
  "project_id" text,
  "created_at" text,
  "created_by" text,
  "updated_at" text,
  "date" text,
  "material_id" text,
  "quantity" double precision,
  "challan_no" text,
  "vehicle_no" text,
  "quality_check" text,
  "file_id" text,
  check ("date" is null or "date" ~ '^\d{4}-\d{2}-\d{2}$')
);
alter table public.plt_material_receipts enable row level security;
revoke all on public.plt_material_receipts from public;
create index if not exists plt_material_receipts_project on public.plt_material_receipts (project_id);
create table if not exists public.plt_material_issues (
  id text primary key,
  "project_id" text,
  "created_at" text,
  "created_by" text,
  "updated_at" text,
  "date" text,
  "material_id" text,
  "activity_id" text,
  "quantity" double precision,
  "wastage" double precision,
  "remarks" text,
  check ("date" is null or "date" ~ '^\d{4}-\d{2}-\d{2}$')
);
alter table public.plt_material_issues enable row level security;
revoke all on public.plt_material_issues from public;
create index if not exists plt_material_issues_project on public.plt_material_issues (project_id);
create table if not exists public.plt_inspections (
  id text primary key,
  "project_id" text,
  "created_at" text,
  "created_by" text,
  "updated_at" text,
  "date" text,
  "work" text,
  "activity_id" text,
  "location_id" text,
  "checks" jsonb,
  "checked_by" text,
  "checked_on" text,
  "result" text,
  "remarks" text,
  check ("date" is null or "date" ~ '^\d{4}-\d{2}-\d{2}$'),
  check ("checked_on" is null or "checked_on" ~ '^\d{4}-\d{2}-\d{2}$')
);
alter table public.plt_inspections enable row level security;
revoke all on public.plt_inspections from public;
create index if not exists plt_inspections_project on public.plt_inspections (project_id);
create table if not exists public.plt_checklists (
  id text primary key,
  "project_id" text,
  "created_at" text,
  "created_by" text,
  "updated_at" text,
  "work" text,
  "item" text
);
alter table public.plt_checklists enable row level security;
revoke all on public.plt_checklists from public;
create index if not exists plt_checklists_project on public.plt_checklists (project_id);
create table if not exists public.plt_test_results (
  id text primary key,
  "project_id" text,
  "created_at" text,
  "created_by" text,
  "updated_at" text,
  "date" text,
  "test" text,
  "activity_id" text,
  "location_id" text,
  "required" double precision,
  "rule" text,
  "result" double precision,
  "unit" text,
  "tested_on" text,
  "lab" text,
  "remarks" text,
  check ("date" is null or "date" ~ '^\d{4}-\d{2}-\d{2}$'),
  check ("tested_on" is null or "tested_on" ~ '^\d{4}-\d{2}-\d{2}$')
);
alter table public.plt_test_results enable row level security;
revoke all on public.plt_test_results from public;
create index if not exists plt_test_results_project on public.plt_test_results (project_id);
create table if not exists public.plt_ncrs (
  id text primary key,
  "project_id" text,
  "created_at" text,
  "created_by" text,
  "updated_at" text,
  "number" text,
  "raised_on" text,
  "description" text,
  "activity_id" text,
  "location_id" text,
  "cause" text,
  "correction" text,
  "prevention" text,
  "reply" text,
  "closed_on" text,
  check ("raised_on" is null or "raised_on" ~ '^\d{4}-\d{2}-\d{2}$'),
  check ("closed_on" is null or "closed_on" ~ '^\d{4}-\d{2}-\d{2}$')
);
alter table public.plt_ncrs enable row level security;
revoke all on public.plt_ncrs from public;
create index if not exists plt_ncrs_project on public.plt_ncrs (project_id);
create table if not exists public.plt_safety_records (
  id text primary key,
  "project_id" text,
  "created_at" text,
  "created_by" text,
  "updated_at" text,
  "date" text,
  "type" text,
  "description" text,
  "people" double precision,
  "person_names" text,
  "days_lost" double precision,
  "action" text,
  "file_id" text,
  check ("date" is null or "date" ~ '^\d{4}-\d{2}-\d{2}$')
);
alter table public.plt_safety_records enable row level security;
revoke all on public.plt_safety_records from public;
create index if not exists plt_safety_records_project on public.plt_safety_records (project_id);
create table if not exists public.plt_permits (
  id text primary key,
  "project_id" text,
  "created_at" text,
  "created_by" text,
  "updated_at" text,
  "number" text,
  "type" text,
  "valid_from" text,
  "valid_to" text,
  "location_id" text,
  "issued_by" text,
  "state" text,
  "remarks" text,
  check ("valid_from" is null or "valid_from" ~ '^\d{4}-\d{2}-\d{2}$'),
  check ("valid_to" is null or "valid_to" ~ '^\d{4}-\d{2}-\d{2}$')
);
alter table public.plt_permits enable row level security;
revoke all on public.plt_permits from public;
create index if not exists plt_permits_project on public.plt_permits (project_id);
create table if not exists public.plt_drawings (
  id text primary key,
  "project_id" text,
  "created_at" text,
  "created_by" text,
  "updated_at" text,
  "number" text,
  "title" text,
  "discipline" text,
  "revision" text,
  "planned_date" text,
  "actual_date" text,
  "state" text,
  "activity_id" text,
  "file_id" text,
  check ("planned_date" is null or "planned_date" ~ '^\d{4}-\d{2}-\d{2}$'),
  check ("actual_date" is null or "actual_date" ~ '^\d{4}-\d{2}-\d{2}$')
);
alter table public.plt_drawings enable row level security;
revoke all on public.plt_drawings from public;
create index if not exists plt_drawings_project on public.plt_drawings (project_id);
create table if not exists public.plt_rfis (
  id text primary key,
  "project_id" text,
  "created_at" text,
  "created_by" text,
  "updated_at" text,
  "number" text,
  "question" text,
  "asked_to" text,
  "asked_on" text,
  "needed_by" text,
  "activity_id" text,
  "answer" text,
  "answered_on" text,
  "file_id" text,
  check ("asked_on" is null or "asked_on" ~ '^\d{4}-\d{2}-\d{2}$'),
  check ("needed_by" is null or "needed_by" ~ '^\d{4}-\d{2}-\d{2}$'),
  check ("answered_on" is null or "answered_on" ~ '^\d{4}-\d{2}-\d{2}$')
);
alter table public.plt_rfis enable row level security;
revoke all on public.plt_rfis from public;
create index if not exists plt_rfis_project on public.plt_rfis (project_id);
create table if not exists public.plt_statutory_approvals (
  id text primary key,
  "project_id" text,
  "created_at" text,
  "created_by" text,
  "updated_at" text,
  "name" text,
  "authority" text,
  "application_no" text,
  "applies" text,
  "applied_on" text,
  "approved_on" text,
  "valid_until" text,
  "fee_paid" double precision,
  "activity_id" text,
  "file_id" text,
  "remarks" text,
  check ("applied_on" is null or "applied_on" ~ '^\d{4}-\d{2}-\d{2}$'),
  check ("approved_on" is null or "approved_on" ~ '^\d{4}-\d{2}-\d{2}$'),
  check ("valid_until" is null or "valid_until" ~ '^\d{4}-\d{2}-\d{2}$')
);
alter table public.plt_statutory_approvals enable row level security;
revoke all on public.plt_statutory_approvals from public;
create index if not exists plt_statutory_approvals_project on public.plt_statutory_approvals (project_id);
create table if not exists public.plt_snags (
  id text primary key,
  "project_id" text,
  "created_at" text,
  "created_by" text,
  "updated_at" text,
  "date" text,
  "description" text,
  "location_id" text,
  "trade" text,
  "contractor" text,
  "due_date" text,
  "state" text,
  "closed_on" text,
  "file_id" text,
  check ("date" is null or "date" ~ '^\d{4}-\d{2}-\d{2}$'),
  check ("due_date" is null or "due_date" ~ '^\d{4}-\d{2}-\d{2}$'),
  check ("closed_on" is null or "closed_on" ~ '^\d{4}-\d{2}-\d{2}$')
);
alter table public.plt_snags enable row level security;
revoke all on public.plt_snags from public;
create index if not exists plt_snags_project on public.plt_snags (project_id);
create table if not exists public.plt_handover_items (
  id text primary key,
  "project_id" text,
  "created_at" text,
  "created_by" text,
  "updated_at" text,
  "type" text,
  "description" text,
  "due_date" text,
  "done_on" text,
  "file_id" text,
  "remarks" text,
  check ("due_date" is null or "due_date" ~ '^\d{4}-\d{2}-\d{2}$'),
  check ("done_on" is null or "done_on" ~ '^\d{4}-\d{2}-\d{2}$')
);
alter table public.plt_handover_items enable row level security;
revoke all on public.plt_handover_items from public;
create index if not exists plt_handover_items_project on public.plt_handover_items (project_id);
create table if not exists public.plt_risks (
  id text primary key,
  "project_id" text,
  "created_at" text,
  "created_by" text,
  "updated_at" text,
  "risk" text,
  "likelihood" text,
  "impact" text,
  "owner" text,
  "action" text,
  "state" text
);
alter table public.plt_risks enable row level security;
revoke all on public.plt_risks from public;
create index if not exists plt_risks_project on public.plt_risks (project_id);
create table if not exists public.plt_floor_plans (
  id text primary key,
  "project_id" text,
  "created_at" text,
  "created_by" text,
  "updated_at" text,
  "name" text,
  "location_id" text,
  "revision" text,
  "file_id" text
);
alter table public.plt_floor_plans enable row level security;
revoke all on public.plt_floor_plans from public;
create index if not exists plt_floor_plans_project on public.plt_floor_plans (project_id);
create table if not exists public.plt_plan_pins (
  id text primary key,
  "project_id" text,
  "created_at" text,
  "created_by" text,
  "updated_at" text,
  "plan_id" text,
  "x" double precision,
  "y" double precision,
  "kind" text,
  "note" text,
  "check_position" boolean,
  "date" text,
  "file_id" text,
  check ("date" is null or "date" ~ '^\d{4}-\d{2}-\d{2}$')
);
alter table public.plt_plan_pins enable row level security;
revoke all on public.plt_plan_pins from public;
create index if not exists plt_plan_pins_project on public.plt_plan_pins (project_id);
create table if not exists public.plt_time_extensions (
  id text primary key,
  "project_id" text,
  "created_at" text,
  "created_by" text,
  "updated_at" text,
  "number" text,
  "asked_on" text,
  "days_asked" double precision,
  "reason" text,
  "days_approved" double precision,
  "approved_on" text,
  "reference" text,
  check ("asked_on" is null or "asked_on" ~ '^\d{4}-\d{2}-\d{2}$'),
  check ("approved_on" is null or "approved_on" ~ '^\d{4}-\d{2}-\d{2}$')
);
alter table public.plt_time_extensions enable row level security;
revoke all on public.plt_time_extensions from public;
create index if not exists plt_time_extensions_project on public.plt_time_extensions (project_id);
create table if not exists public.plt_boq_items (
  id text primary key,
  "project_id" text,
  "created_at" text,
  "created_by" text,
  "updated_at" text,
  "item" text,
  "description" text,
  "uom" text,
  "quantity" double precision,
  "links" jsonb
);
alter table public.plt_boq_items enable row level security;
revoke all on public.plt_boq_items from public;
create index if not exists plt_boq_items_project on public.plt_boq_items (project_id);
create table if not exists public.plt_measurements (
  id text primary key,
  "project_id" text,
  "created_at" text,
  "created_by" text,
  "updated_at" text,
  "date" text,
  "boq_id" text,
  "location_id" text,
  "number" double precision,
  "length" double precision,
  "breadth" double precision,
  "depth" double precision,
  "deduction" double precision,
  "remarks" text,
  check ("date" is null or "date" ~ '^\d{4}-\d{2}-\d{2}$')
);
alter table public.plt_measurements enable row level security;
revoke all on public.plt_measurements from public;
create index if not exists plt_measurements_project on public.plt_measurements (project_id);
create table if not exists public.plt_variations (
  id text primary key,
  "project_id" text,
  "created_at" text,
  "created_by" text,
  "updated_at" text,
  "number" text,
  "description" text,
  "requested_on" text,
  "amount" double precision,
  "state" text,
  "decided_on" text,
  check ("requested_on" is null or "requested_on" ~ '^\d{4}-\d{2}-\d{2}$'),
  check ("decided_on" is null or "decided_on" ~ '^\d{4}-\d{2}-\d{2}$')
);
alter table public.plt_variations enable row level security;
revoke all on public.plt_variations from public;
create index if not exists plt_variations_project on public.plt_variations (project_id);
create table if not exists public.plt_contract_packages (
  id text primary key,
  "project_id" text,
  "created_at" text,
  "created_by" text,
  "updated_at" text,
  "contractor" text,
  "heading" text,
  "po_no" text,
  "po_value" double precision,
  "eligible" double precision,
  "links" jsonb,
  "retention_released" double precision,
  "guarantee_expiry" text,
  "insurance_expiry" text,
  check ("guarantee_expiry" is null or "guarantee_expiry" ~ '^\d{4}-\d{2}-\d{2}$'),
  check ("insurance_expiry" is null or "insurance_expiry" ~ '^\d{4}-\d{2}-\d{2}$')
);
alter table public.plt_contract_packages enable row level security;
revoke all on public.plt_contract_packages from public;
create index if not exists plt_contract_packages_project on public.plt_contract_packages (project_id);
create table if not exists public.plt_contract_payments (
  id text primary key,
  "project_id" text,
  "created_at" text,
  "created_by" text,
  "updated_at" text,
  "date" text,
  "contract_id" text,
  "type" text,
  "amount" double precision,
  "reference" text,
  check ("date" is null or "date" ~ '^\d{4}-\d{2}-\d{2}$')
);
alter table public.plt_contract_payments enable row level security;
revoke all on public.plt_contract_payments from public;
create index if not exists plt_contract_payments_project on public.plt_contract_payments (project_id);
create table if not exists public.plt_ra_bills (
  id text primary key,
  "project_id" text,
  "created_at" text,
  "created_by" text,
  "updated_at" text,
  "number" text,
  "contract_id" text,
  "date" text,
  "gross" double precision,
  "previous" double precision,
  "retention_pct" double precision,
  "advance_recovery" double precision,
  "material_recovery" double precision,
  "tds_pct" double precision,
  "other_deductions" double precision,
  "gst_pct" double precision,
  check ("date" is null or "date" ~ '^\d{4}-\d{2}-\d{2}$')
);
alter table public.plt_ra_bills enable row level security;
revoke all on public.plt_ra_bills from public;
create index if not exists plt_ra_bills_project on public.plt_ra_bills (project_id);
create table if not exists public.plt_boq_rates (
  id text primary key,
  "project_id" text,
  "rate" double precision
);
alter table public.plt_boq_rates enable row level security;
revoke all on public.plt_boq_rates from public;
create index if not exists plt_boq_rates_project on public.plt_boq_rates (project_id);
create index if not exists plt_audit_at on public.plt_audit_logs (at desc);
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
