import { RAW } from './library-data';
import type { Location, LocKind } from './types';
import { chain, uid } from './format';

export interface TypeGroup { group: string; types: string[]; units: string[]; levels: [string, string, string]; shape: Shape }
export type Shape = 'building' | 'linear' | 'bridge' | 'zones';
export const TYPE_GROUPS: TypeGroup[] = [
  { group: 'Residential', types: ['Individual house / villa', 'Apartment', 'High-rise tower', 'Township / layout'], units: ['sq ft', 'sq m', 'units'], levels: ['Tower', 'Floor', 'Flat / Zone'], shape: 'building' },
  { group: 'Commercial', types: ['Office', 'Mall', 'Hotel', 'Mixed use', 'Parking structure'], units: ['sq ft', 'sq m'], levels: ['Block', 'Floor', 'Zone'], shape: 'building' },
  { group: 'Institutional', types: ['Hospital', 'School / college', 'Government building', 'Auditorium', 'Religious building'], units: ['sq ft', 'sq m', 'beds', 'seats'], levels: ['Block', 'Floor', 'Department'], shape: 'building' },
  { group: 'Industrial', types: ['Factory', 'Warehouse', 'Pre-engineered building (PEB)', 'Data centre', 'Cold storage'], units: ['sq m', 'sq ft'], levels: ['Bay', 'Grid', 'Area'], shape: 'zones' },
  { group: 'Roads', types: ['Highway', 'City road', 'Rural road', 'Airport runway / taxiway'], units: ['km', 'lane-km'], levels: ['Package', 'Chainage', 'Side'], shape: 'linear' },
  { group: 'Bridges', types: ['Bridge', 'Flyover', 'Underpass', 'Foot overbridge'], units: ['m', 'spans'], levels: ['Structure', 'Pier / Abutment', 'Span'], shape: 'bridge' },
  { group: 'Rail', types: ['Metro viaduct', 'Metro station', 'Railway track', 'Station building'], units: ['km', 'stations'], levels: ['Section', 'Chainage / Station', 'Level'], shape: 'linear' },
  { group: 'Water', types: ['Water supply', 'Water treatment plant (WTP)', 'Sewer network', 'Sewage treatment plant (STP)', 'Overhead tank / reservoir'], units: ['MLD', 'km', 'kL'], levels: ['Zone', 'Structure / Line', 'Chainage'], shape: 'linear' },
  { group: 'Heavy civil', types: ['Dam', 'Canal', 'Irrigation', 'Tunnel', 'Retaining wall'], units: ['m', 'km', 'cu m'], levels: ['Reach', 'Block', 'Lift / Chainage'], shape: 'linear' },
  { group: 'Marine', types: ['Jetty', 'Berth', 'Breakwater', 'Harbour'], units: ['m'], levels: ['Structure', 'Grid', 'Pile / Panel'], shape: 'zones' },
  { group: 'Energy & utility civil', types: ['Substation', 'Power plant civil works', 'Solar or wind civil works', 'Transmission line'], units: ['MW', 'kV', 'km', 'cu m'], levels: ['Area', 'Foundation', 'Unit'], shape: 'zones' },
  { group: 'Interior & small works', types: ['Interior fit-out', 'Renovation', 'Repair / retrofit', 'Demolition', 'Landscaping / external works'], units: ['sq ft', 'sq m'], levels: ['Floor', 'Room', 'Zone'], shape: 'zones' },
  { group: 'Custom', types: ['Custom'], units: ['sq ft', 'sq m', 'm', 'km', 'cu m', 'units', 'MLD', 'MW'], levels: ['Area', 'Zone', 'Part'], shape: 'zones' },
];
export const groupOf = (type: string) => TYPE_GROUPS.find(g => g.types.includes(type)) ?? TYPE_GROUPS[TYPE_GROUPS.length - 1];
export function shapeOf(type: string): Shape {
  if (['Metro station', 'Station building'].includes(type)) return 'building';
  if (['Metro viaduct'].includes(type)) return 'bridge';
  if (['Water treatment plant (WTP)', 'Sewage treatment plant (STP)', 'Overhead tank / reservoir', 'Dam', 'Underpass'].includes(type)) return 'zones';
  return groupOf(type).shape;
}
/** Which appendix parts and which section names each type uses. */
const pick = (...x: [string, RegExp?][]) => x;
function parts(type: string): [string, RegExp?][] {
  const B2 = /^(Substructure|Superstructure|Masonry|Waterproofing)/, B2F = /^(Substructure|Superstructure|Masonry|Waterproofing|Finishes|Services|Main equipment)/;
  switch (type) {
    case 'Individual house / villa': return pick(['B1']);
    case 'Apartment': case 'High-rise tower': case 'Township / layout': return pick(['B2']);
    case 'Hotel': return pick(['B2', B2], ['B3']);
    case 'Office': case 'Mall': case 'Mixed use': case 'Parking structure': return pick(['B2', B2], ['B3', /^(?!Hotel)/]);
    case 'Hospital': return pick(['B2', B2F], ['B4', /^Hospital/]);
    case 'School / college': return pick(['B2', B2F], ['B4', /^School/]);
    case 'Auditorium': case 'Government building': return pick(['B2', B2F], ['B4', /^Auditorium/]);
    case 'Religious building': return pick(['B2', B2F], ['B4', /^Religious/]);
    case 'Factory': case 'Warehouse': case 'Pre-engineered building (PEB)': return pick(['B5', /^(?!Cold|Data)/]);
    case 'Cold storage': return pick(['B5', /^(?!Data)/]);
    case 'Data centre': return pick(['B5', /^(?!Cold)/]);
    case 'Airport runway / taxiway': return pick(['B6']);
    case 'Highway': case 'City road': case 'Rural road': return pick(['B6', /^(?!Runway)/]);
    case 'Bridge': case 'Flyover': case 'Foot overbridge': return pick(['B7', /^(?!Underpass)/]);
    case 'Underpass': return pick(['B7', /^(Underpass|Finishing)/]);
    case 'Metro viaduct': return pick(['B7', /^(Foundation|Substructure|Superstructure)/], ['B8', /^(Viaduct|Track|Systems)/]);
    case 'Metro station': return pick(['B8', /^(Underground|Station|Systems)/]);
    case 'Railway track': return pick(['B8', /^(Track|Systems)/]);
    case 'Station building': return pick(['B2', B2F], ['B8', /^Station/]);
    case 'Water supply': return pick(['B9', /^(Pipeline|Mechanical)/]);
    case 'Sewer network': return pick(['B9', /^(Pipeline|Sewer|Mechanical)/]);
    case 'Water treatment plant (WTP)': case 'Sewage treatment plant (STP)': return pick(['B9', /^(Treatment|Mechanical)/]);
    case 'Overhead tank / reservoir': return pick(['B9', /^(Overhead|Mechanical)/]);
    case 'Dam': return pick(['B10', /^(River|Dam)/]);
    case 'Canal': case 'Irrigation': return pick(['B10', /^(River|Canal)/]);
    case 'Tunnel': return pick(['B10', /^Tunnel/]);
    case 'Retaining wall': return pick(['B7', /^(Foundation|Substructure)/]);
    case 'Jetty': case 'Berth': case 'Breakwater': case 'Harbour': return pick(['B11']);
    case 'Substation': case 'Power plant civil works': return pick(['B12', /^(Yard|Completion)/]);
    case 'Transmission line': return pick(['B12', /^(Transmission|Completion)/]);
    case 'Solar or wind civil works': return pick(['B12', /^(Solar|Completion)/]);
    case 'Interior fit-out': return pick(['B13']);
    case 'Renovation': case 'Repair / retrofit': return pick(['B14']);
    case 'Demolition': return pick(['B15']);
    case 'Landscaping / external works': return pick(['B16']);
    default: return [];
  }
}
const RULES: [RegExp, string, string][] = [
  [/excavat|dredg|filling|embankment|subgrade|backfill|earthwork|reclamation/i, 'cu m', 'Operator'],
  [/reinforcement|cage|bar bending/i, 'MT', 'Bar bender'], [/formwork|shuttering|propping/i, 'sq m', 'Shuttering carpenter'],
  [/concrete|PCC|raft|footing|slab|column|pier|pile cap|lining|PQC|DLC|shotcrete|beam/i, 'cu m', 'Concrete gang'],
  [/piling|pile (boring|casting|concrete)|anchor|rock bolt/i, 'Nos', 'Operator'], [/blockwork|brickwork|parapet|manhole/i, 'sq m', 'Mason'],
  [/plaster|putty/i, 'sq m', 'Plasterer'], [/waterproof|membrane/i, 'sq m', 'Waterproofing'], [/tile|flooring|marble|stone|paving/i, 'sq m', 'Tile / marble layer'],
  [/paint|marking/i, 'sq m', 'Painter'], [/plumb|pipe|sanitary|sewer|drain/i, 'm', 'Plumber'], [/electric|cable|light|wiring|panel|conduit|power/i, 'Nos', 'Electrician'],
  [/fabricat|weld|steel girder/i, 'MT', 'Fabricator'], [/erection|launching|rafter|bracing|purlin|girder|crane|roof sheets/i, 'MT', 'Rigger'],
  [/glaz|window|curtain|cladding|ACP/i, 'sq m', 'Aluminium / glazing'], [/HVAC|duct|chill|AHU|ventilat|cooling/i, 'Nos', 'HVAC technician'],
  [/fire|sprinkler|hydrant/i, 'Nos', 'Fire-fighting fitter'], [/survey|marking|test/i, 'Nos', 'Surveyor'], [/GSB|WMM|DBM|BC|coat/i, 'sq m', 'Operator'],
];
const MAIN = /excavation|^piling|raft|columns|slab|blockwork|internal plaster|external plaster|waterproofing|^lifts|facade|cladding|curtain wall|embankment|GSB|WMM|DBM|PQC|girder|pipe laying|pile (boring|cap)|pier|deck|rafters|roof sheets|floor concrete|footing|clarifier|filter house|aeration|final lining|TBM drive|marine piling|partitions|ceiling|flooring|painting|demolition by floor|rail laying|body concrete|tower erection/i;
export const APPROVAL_LIST = RAW.A3[0][1].split(';').map(s => s.trim());

export interface LibItem { key: string; section: string; name: string; uom: string; trade: string; milestone: boolean; repeats: boolean; approval: boolean; main: boolean; common: boolean }
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export function libraryFor(type: string): LibItem[] {
  const out: LibItem[] = [], seen = new Set<string>();
  const add = (rawSection: string, text: string, common: boolean) => {
    const secR = /\(R/.test(rawSection), section = cap(rawSection.replace(/\s*\((R|choose)[^)]*\)/, '').trim());
    if (/^use B7/.test(text.trim())) text = 'parapet';
    for (const t of text.replace(/; or DLC/, '; DLC').split(';')) {
      const M = /\(M\)/.test(t), name = cap(t.replace(/\s*\((M|R[^)]*)\)/g, '').trim()); if (!name) continue;
      const k = name.toLowerCase(); if (common ? seen.has(k) : seen.has(section + k) || seen.has(k)) continue; seen.add(section + k); if (common) seen.add(k);
      const approval = section === 'Statutory Approvals', r = RULES.find(x => x[0].test(name));
      out.push({ key: section + '|' + name, section, name, uom: M || common ? '' : r?.[1] ?? 'Nos', trade: common ? '' : r?.[2] ?? '', milestone: M, repeats: !M && (secR || /\(R/.test(t)), approval, main: !common && !M && MAIN.test(name), common });
    }
  };
  const A = (k: string) => RAW[k].forEach(([s, t]) => add(s, t, true));
  if (type === 'Custom') return [];
  ['A1', 'A2', 'A3', 'A4', 'A5', 'A6'].forEach(A);
  for (const [k, re] of parts(type)) for (const [s, t] of RAW[k]) if (!re || re.test(s)) add(s, t, false);
  A('A7');
  return out;
}

export interface LocInput { blocks: number; basements: number; floors: number; from: number; to: number; step: number; spans: number; zones: number; zoneName: string }
export function buildLocations(type: string, p: LocInput, project_id: string): Location[] {
  const out: Location[] = [], g = groupOf(type), shape = shapeOf(type); let n = 0;
  const add = (parent_id: string | null, level: LocKind, code: string, name: string, a: number | null = null, b: number | null = null) => { const id = uid(); out.push({ id, project_id, parent_id, level, code, name, chainage_from: a, chainage_to: b, sort_order: n++ }); return id; };
  if (shape === 'building') for (let t = 0; t < Math.max(1, p.blocks); t++) {
    const L = String.fromCharCode(65 + (t % 26)) + (t > 25 ? Math.floor(t / 26) : ''), root = add(null, 'block', L, `${g.levels[0] === 'Tower' ? 'Tower' : 'Block'} ${L}`);
    for (let x = p.basements; x > 0; x--) add(root, 'basement', `${L}-B${x}`, `Basement ${x}`);
    add(root, 'floor', `${L}-G`, 'Ground floor'); for (let f = 1; f <= p.floors; f++) add(root, 'floor', `${L}-${f}`, `Floor ${f}`);
  } else if (shape === 'linear') {
    const root = add(null, 'block', 'P1', `${g.levels[0]} 1`, p.from, p.to), st = p.step > 0 ? p.step : 1; let i = 0;
    for (let c = p.from; c < p.to - 1e-9 && i < 2000; c = +(c + st).toFixed(6)) { const e = Math.min(p.to, +(c + st).toFixed(6)); add(root, 'chainage', `C${++i}`, `Ch ${chain(c)} – ${chain(e)}`, c, e); }
  } else if (shape === 'bridge') for (let t = 0; t < Math.max(1, p.blocks); t++) {
    const root = add(null, 'block', `S${t + 1}`, `Structure ${t + 1}`), s = Math.max(1, p.spans);
    for (let i = 0; i <= s; i++) add(root, 'pier', i === 0 ? 'A1' : i === s ? 'A2' : `P${i}`, i === 0 ? 'Abutment A1' : i === s ? 'Abutment A2' : `Pier P${i}`);
    for (let i = 1; i <= s; i++) add(root, 'span', `SP${i}`, `Span ${i}`);
  } else { const root = add(null, 'block', 'M', p.zoneName ? 'Site' : `${g.levels[0]}s`); for (let i = 1; i <= Math.max(1, p.zones); i++) add(root, 'zone', `Z${i}`, `${p.zoneName || g.levels[0]} ${i}`); }
  return out;
}
/** The kind of location a repeating library section runs over. */
export function repeatKind(item: LibItem, locs: Location[]): LocKind {
  const has = (k: LocKind) => locs.some(l => l.level === k);
  if (/basement/i.test(item.name) && has('basement')) return 'basement';
  if (has('span')) return /Superstructure|Viaduct/.test(item.section) ? 'span' : 'pier';
  return has('floor') ? 'floor' : has('chainage') ? 'chainage' : 'zone';
}
export const UOMS = ['Nos', 'cu m', 'sq m', 'sq ft', 'm', 'km', 'MT', 'kg', 'L', 'Lot', 'Bags', 'Set'];
export const DELAY_REASONS = ['Drawing not received', 'Client decision', 'Approval pending', 'Material shortage', 'Labour shortage', 'Machinery breakdown', 'Rain / weather', 'Site not handed over', 'Utility shifting', 'Contractor performance', 'Payment', 'Design change', 'Rework', 'Accident / safety stop'];
export const TRADES = ['Mason', 'Bar bender', 'Shuttering carpenter', 'Concrete gang', 'Helper (male)', 'Helper (female)', 'Plasterer', 'Tile / marble layer', 'Painter', 'Plumber', 'Electrician', 'Welder', 'Fabricator', 'Rigger', 'Operator', 'Driver', 'Waterproofing', 'Aluminium / glazing', 'HVAC technician', 'Fire-fighting fitter', 'Surveyor', 'Supervisor', 'Engineer', 'Safety', 'Security'];

/** Starting values only, used when Planning presses "Fill typical days". Every one can be changed. */
const DAYS: [RegExp, number, number][] = [[/piling|pile (boring|concrete|casting)/i, 5, 35], [/mass excavation|excavation|dredg/i, 4, 21], [/curing/i, 7, 7], [/slab concrete|deck concrete|concrete$/i, 1, 5], [/formwork|reinforcement/i, 4, 10], [/column|shear/i, 4, 12], [/blockwork|brickwork/i, 6, 18], [/plaster/i, 7, 25], [/flooring|tiles|paving/i, 7, 25], [/paint/i, 6, 30], [/waterproof/i, 3, 10], [/lifts|escalator|transformer|chiller|crane girder|STP|WTP/i, 20, 40], [/survey|inspection|test/i, 2, 6], [/approval|permission|clearance|NOC|certificate|licence|registration|consent/i, 25, 25], [/design|drawings/i, 20, 20], [/electric|plumb|duct|pip(e|ing)|fire|ventilation|riser/i, 5, 20], [/erection|launching|girder|rafters/i, 4, 18], [/meeting|marking|signs/i, 1, 2]];
export const typicalDays = (name: string, perLocation: boolean) => { const r = DAYS.find(d => d[0].test(name)); return r ? r[perLocation ? 1 : 2] : perLocation ? 4 : 10; };
