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
/** Terrace and podium are one place each: not repeated on every floor, and done after the floor-by-floor work. */
const ONCE = /^(terrace|podium)$/i;
export function libraryFor(type: string): LibItem[] {
  const out: LibItem[] = [], seen = new Set<string>();
  const add = (rawSection: string, text: string, common: boolean) => {
    const secR = /\(R/.test(rawSection), section = cap(rawSection.replace(/\s*\((R|choose)[^)]*\)/, '').trim());
    if (/^use B7/.test(text.trim())) text = 'parapet';
    for (const t of text.replace(/; or DLC/, '; DLC').split(';')) {
      const M = /\(M\)/.test(t), name = cap(t.replace(/\s*\((M|R[^)]*)\)/g, '').trim()); if (!name) continue;
      const k = name.toLowerCase(); if (common ? seen.has(k) : seen.has(section + k) || seen.has(k)) continue; seen.add(section + k); if (common) seen.add(k);
      const approval = section === 'Statutory Approvals', r = RULES.find(x => x[0].test(name));
      out.push({ key: section + '|' + name, section, name, uom: M || common ? '' : r?.[1] ?? 'Nos', trade: common ? '' : r?.[2] ?? '', milestone: M, repeats: !M && !ONCE.test(name) && (secR || /\(R/.test(t)), approval, main: !common && !M && MAIN.test(name), common });
    }
  };
  const A = (k: string) => RAW[k].forEach(([s, t]) => add(s, t, true));
  if (type === 'Custom') return [];
  ['A1', 'A2', 'A3', 'A4', 'A5', 'A6'].forEach(A);
  for (const [k, re] of parts(type)) for (const [s, t] of RAW[k]) if (!re || re.test(s)) add(s, t, false);
  A('A7');
  const w = out.filter(i => ONCE.test(i.name)); if (w.length) { const sec = w[0].section, rest = out.filter(i => !w.includes(i)); let k = -1; rest.forEach((i, n) => { if (i.section === sec) k = n; }); rest.splice(k + 1, 0, ...w); return rest; }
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
  // Places outside the repeating structure, so that every task has a real location.
  const site = add(null, 'area', 'SITE', 'Site areas'); add(site, 'area', 'ALL', 'Whole project'); if (shape === 'building') { add(site, 'area', 'FDN', 'Foundation'); add(site, 'area', 'ROOF', 'Terrace / roof'); } add(site, 'area', 'EXT', 'External works');
  return out;
}
/** The kind of location a repeating library section runs over. */
export function repeatKind(item: LibItem, locs: Location[]): LocKind {
  const has = (k: LocKind) => locs.some(l => l.level === k);
  if (/basement/i.test(item.name) && has('basement')) return 'basement';
  if (has('span')) return /Superstructure|Viaduct/.test(item.section) ? 'span' : 'pier';
  return has('floor') ? 'floor' : has('chainage') ? 'chainage' : 'zone';
}
export const UOMS = ['Nos', 'points', 'cu m', 'sq m', 'sq ft', 'm', 'km', 'MT', 'kg', 'L', 'Lot', 'Bags', 'Set'];
export const DELAY_REASONS = ['Drawing not received', 'Client decision', 'Approval pending', 'Material shortage', 'Labour shortage', 'Machinery breakdown', 'Rain / weather', 'Site not handed over', 'Utility shifting', 'Contractor performance', 'Payment', 'Design change', 'Rework', 'Accident / safety stop'];
export const TRADES = ['Mason', 'Bar bender', 'Shuttering carpenter', 'Concrete gang', 'Helper (male)', 'Helper (female)', 'Plasterer', 'Tile / marble layer', 'Painter', 'Plumber', 'Electrician', 'Welder', 'Fabricator', 'Rigger', 'Operator', 'Driver', 'Waterproofing', 'Aluminium / glazing', 'HVAC technician', 'Fire-fighting fitter', 'Surveyor', 'Supervisor', 'Engineer', 'Safety', 'Security'];

/** Work one ordinary site team finishes in a day, used when a quantity is entered. Set from published Indian output figures: about 12-18 sq m of plaster a mason, 8-12 sq m of tiles a tiler, 15-25 sq m of three-coat paint a painter, 1 cu m of brickwork a mason. */
const RATE: [RegExp, Record<string, number>][] = [[/PQC|DLC/i, { 'cu m': 500 }], [/trench/i, { 'cu m': 250 }], [/excavat|dredg|cutting and/i, { 'cu m': 450 }], [/embankment|subgrade/i, { 'cu m': 1500 }], [/filling|backfill|sub-base|bedding/i, { 'cu m': 400 }], [/GSB|WMM/i, { 'sq m': 3000, 'cu m': 600 }], [/shoring|diaphragm/i, { 'sq m': 45 }], [/piling|pile (boring|casting)/i, { Nos: 2 }], [/pile concrete/i, { 'cu m': 40 }], [/reinforcement|cage/i, { MT: 6, kg: 6000, 'sq m': 90 }], [/de-shuttering/i, { 'sq m': 400 }], [/formwork|shuttering/i, { 'sq m': 180 }], [/^columns|shear wall|column to|retaining|pile cap|footing|plinth beam|^pier|tie beam/i, { 'cu m': 12, MT: 8 }], [/concrete|PCC|raft (?!w)|slab|wall$|walls$/i, { 'cu m': 100 }], [/blockwork|brickwork|masonry/i, { 'sq m': 110, 'cu m': 10 }], [/external plaster/i, { 'sq m': 60 }], [/plaster/i, { 'sq m': 140 }], [/waterproof/i, { 'sq m': 60 }], [/hardener|vapour|compaction|carpet|levelling|cleaning/i, { 'sq m': 400 }], [/wall tiles/i, { 'sq m': 50 }], [/flooring|tile|marble|paving/i, { 'sq m': 60 }], [/putty/i, { 'sq m': 300 }], [/DBM|BC|coat$|marking/i, { 'sq m': 3000 }], [/paint/i, { 'sq m': 200 }], [/roof sheets|insulation|wall cladding/i, { 'sq m': 250 }], [/cladding|glazing|windows|curtain|unitised|ACP/i, { 'sq m': 25 }], [/partition|ceiling|wall finish/i, { 'sq m': 60 }], [/side drain|kerb/i, { m: 300 }], [/storm|sewer|compound/i, { m: 20 }], [/pipe laying|cable|crash barrier|railing/i, { m: 60 }], [/steel|erection|fabricat|girder|rafter|purlin|bracing/i, { MT: 8 }]];
/** Typical days: for one floor or zone of about 500 sq m, and for a whole project. Columns to slab concrete add up to about 14 days a floor (ordinary formwork); props stay 7 days as in IS 456. */
const DAYS: [RegExp, number, number, boolean?][] = [
  [/environmental clearance/i, 90, 90], [/building plan approval/i, 45, 45], [/RERA|land use|zoning|occupancy|consent to|NOC/i, 30, 30], [/licen[cs]e|registration|permit|permission|height clearance|inspectorate|certificate/i, 21, 21], [/material approval/i, 14, 14], [/approval|clearance/i, 21, 21],
  [/bar bending|as-built|shop drawings/i, 10, 14], [/services coordination|design check|basis report/i, 7, 10], [/fabrication drawings/i, 10, 15], [/design|drawings/i, 12, 20], [/BOQ|bids|purchase|procure|delivery/i, 7, 14],
  [/pile tests?|load test/i, 5, 14], [/piling|pile (boring|concrete|casting)/i, 5, 30, true], [/shoring|diaphragm|ground improvement/i, 8, 25], [/excavation|dredg|cutting and filling|embankment|reclamation/i, 4, 20, true], [/^curing/i, 7, 7], [/slab concrete|deck concrete|floor concrete/i, 1, 3], [/raft concrete/i, 2, 3], [/de-shuttering|back-propping/i, 2, 4], [/post-tensioning/i, 2, 6], [/reinforcement|cage/i, 3, 10, true], [/formwork/i, 4, 10, true], [/column|shear wall|lift core/i, 4, 14, true], [/retaining|pile caps?|footing|plinth beam/i, 6, 14, true], [/conduit|sleeves/i, 1, 3],
  [/blockwork|brickwork|masonry/i, 7, 18, true], [/external plaster/i, 6, 25, true], [/plaster/i, 10, 25, true], [/wall tiles/i, 5, 14, true], [/flooring|tile|paving|marble/i, 8, 20, true], [/putty/i, 6, 14, true], [/external paint/i, 5, 28], [/paint/i, 8, 24, true], [/ponding|water test/i, 3, 3], [/waterproof|bathroom|balcon|terrace|podium/i, 3, 10, true], [/door frames|railing|lobby|doors?|windows?|kitchen/i, 3, 12, true], [/false ceiling|ceiling/i, 5, 14, true],
  [/^lifts?$|escalator/i, 12, 45], [/transformer|chiller|cooling tower|DG set|panels|STP|WTP|ETP|substation/i, 12, 30], [/facade|cladding|glazing|curtain|unitised|ACP/i, 5, 45], [/scaffold|gondola/i, 3, 7], [/flat (inspection|handover)|snag correction/i, 2, 10],
  [/riser|electric|plumb|duct|pip(e|ing)|fire|alarm|ventilation|shaft|low-voltage|wiring|HVAC/i, 5, 20, true], [/fabrication/i, 10, 40], [/erection|launching|girder|rafters|segment/i, 5, 18], [/toll plaza|minor bridge|clubhouse|swimming/i, 30, 60], [/road marking|meeting|marking|signs|kick-off/i, 1, 2], [/final cleaning|snag|training/i, 2, 7], [/inspection|test|survey/i, 2, 6], [/access road/i, 5, 10], [/road|landscap|garden|compound|drain|street|sewer/i, 5, 25], [/gate$/i, 3, 5], [/plan$|insurance|mobilis|office|fencing|power and water|site clearing|plant|crane|laborator/i, 4, 7]];
/** Days for a task: quantity ÷ daily output when there is a quantity, otherwise typical days adjusted to the floor area. */
export function autoDays(name: string, perLocation: boolean, o: { quantity?: number | null; uom?: string; floorArea?: number | null } = {}): number {
  if (o.quantity && o.quantity > 0 && o.uom) { const r = RATE.find(x => x[0].test(name) && x[1][o.uom!]); /* Bigger floors get more teams, small houses fewer. */ const teams = o.floorArea ? Math.min(6, Math.max(0.35, Math.sqrt(o.floorArea / 500))) : 1; if (r) return Math.max(1, Math.ceil(o.quantity / (r[1][o.uom] * teams) - 0.15)); }
  const d = DAYS.find(x => x[0].test(name)), base = d ? d[perLocation ? 1 : 2] : perLocation ? 4 : 8, k = d?.[3] && o.floorArea ? Math.min(2.2, Math.max(0.6, Math.sqrt(o.floorArea / 500))) : 1; return Math.max(1, Math.round(base * k));
}
/** Puts a task where that work happens on site. A floor, tower or zone named in the task wins; otherwise the kind of work decides. */
export function autoLocation(name: string, section: string, locs: Location[]): string | null {
  const text = ` ${name} ${section} `.toLowerCase(), at = (c: string) => locs.find(l => l.level === 'area' && l.code === c)?.id, tower = locs.filter(l => l.level === 'block' && l.name.length > 3 && text.includes(l.name.toLowerCase() + ' '))[0] ?? locs.filter(l => l.level === 'block' && new RegExp(`(tower|block)[ -]?${l.code}\\b`, 'i').test(text))[0];
  const floor = /(?:floor|level)[ -]*(\d+)\b|\b(\d+)(?:st|nd|rd|th)[ -]+floor/.exec(text), base = /basement[ -]*(\d+)?/.exec(text), inTower = (l: Location) => !tower || l.parent_id === tower.id;
  const named = floor ? locs.find(l => l.level === 'floor' && inTower(l) && l.name === `Floor ${+(floor[1] ?? floor[2])}`) : /ground floor/.test(text) ? locs.find(l => l.level === 'floor' && inTower(l) && l.name === 'Ground floor') : base ? locs.find(l => l.level === 'basement' && inTower(l) && (!base[1] || l.name === `Basement ${base[1]}`)) : locs.find(l => ['pier', 'span', 'chainage', 'zone'].includes(l.level) && text.includes(` ${l.name.toLowerCase()} `)); if (named) return named.id;
  const s = section.toLowerCase(), n = name.toLowerCase(), all = at('ALL') ?? null;
  if (/approval|design|drawing|procure|contract|pre-construction|project start|survey and|testing|commission|handover|preliminar|general/.test(s) && !/snag|clean/.test(n)) return all;
  if (/terrace|roof|parapet|topped out|overhead tank|cooling tower/.test(n)) return at('ROOF') ?? all;
  if (/external|landscap|mobilis|amenit/.test(s) || /road|landscap|compound|gate|drain|sewer|garden|paving|fencing|barricad|street|septic|rainwater|swimming|site clearing|labour camp|batching|laborator/.test(n)) return at('EXT') ?? all;
  if (/substructure|foundation|earthwork/.test(s) || /excavat|piling|pile|raft|dewater|shoring|footing|plinth|backfill|anti-termite/.test(n)) return at('FDN') ?? all;
  if (/equipment/.test(s) || /transformer|dg set|panel|pump|stp|wtp/.test(n)) return locs.find(l => l.level === 'basement' && inTower(l))?.id ?? all;
  if (tower) return tower.id; const towers = locs.filter(l => l.level === 'block'); return /facade|superstructure|masonry|finish|services/.test(s) && towers.length === 1 ? towers[0].id : all;
}
