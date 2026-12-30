export type Id = string;
export type LinkType = 'FS' | 'SS' | 'FF' | 'SF';
export interface Project {
  id: Id; name: string; project_code: string; project_type: string; project_group: string; size_value: number | null; size_unit: string;
  client: string; consultant: string; architect: string; main_contractor: string; contract_type: string; state: string; district: string; place: string;
  latitude: number | null; longitude: number | null; no_of_blocks: number | null; no_of_basements: number | null; no_of_floors: number | null;
  start_chainage: number | null; end_chainage: number | null; weekly_off: number | null; weight_method: 'duration' | 'boq' | 'manual' | 'section';
  section_weights: Record<string, number> | null; planned_start: string | null; planned_end: string | null; contract_completion: string | null;
  defect_liability_end: string | null; fixed_planned: string | null; fixed_expected: string | null; description: string; status: string;
  sort_order: number; rev: number; created_at: string;
}
export interface Activity {
  id: Id; project_id: Id; s_no: number; activity_name: string; section: string; trade: string; location_id: Id | null; duration_type: 'working' | 'calendar';
  planned_duration: number; planned_start: string | null; planned_end: string | null; baseline_start: string | null; baseline_end: string | null;
  actual_start: string | null; actual_end: string | null; expected_end: string | null; progress_percent: number; weightage: number; is_milestone: boolean; is_approval: boolean;
  is_main: boolean; hold_point: boolean; on_hold: boolean; not_applicable: boolean; remarks: string; incharge: string; delay_reason: string;
  quantity: number | null; uom: string; completed_qty: number; approved_on: string | null; qty_na: boolean; updated_at: string; updated_by: string;
}
export interface Link { id: Id; project_id: Id; predecessor: Id; successor: Id; type: LinkType; lag: number }
export type LocKind = 'block' | 'basement' | 'floor' | 'pier' | 'span' | 'chainage' | 'zone' | 'area';
export interface Location { id: Id; project_id: Id; parent_id: Id | null; level: LocKind; code: string; name: string; chainage_from: number | null; chainage_to: number | null; sort_order: number }
export interface Holiday { id: Id; project_id: Id | null; date: string; name: string; approved: boolean }
export interface Bundle {
  project: Project; activities: Activity[]; links: Link[]; locations: Location[]; holidays: Holiday[]; weights: Record<Id, number>;
  values?: { contract_value: number | null; approved_budget: number | null; retention_pct: number | null; advance: number | null } | null;
  today: string; canEdit: boolean;
}
export type Row = Record<string, unknown> & { id: string };
