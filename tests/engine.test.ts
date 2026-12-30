import { describe, expect, it } from 'vitest';
import { autoSchedule, checks, compute, makeCalendar, network, forward, floats, rootDelays, sCurve, toDay, toIso, topo, weightsOf } from '../src/lib/engine';
import { buildLocations, libraryFor, TYPE_GROUPS } from '../src/lib/library';
import { raNet, testOutcome, latestDrawing } from '../src/lib/registers';
import { money, moneyShort, chain } from '../src/lib/format';
import type { Activity, Bundle, Link } from '../src/lib/types';
let n = 0;
const act = (o: Partial<Activity>): Activity => ({ id: 'a' + ++n, project_id: 'p', s_no: n, activity_name: 'A' + n, section: 'S', trade: '', location_id: null, duration_type: 'working', planned_duration: 5, planned_start: '2026-01-05', planned_end: '2026-01-09', baseline_start: null, baseline_end: null, actual_start: null, actual_end: null, expected_end: null, progress_percent: 0, weightage: 0, is_milestone: false, is_approval: false, is_main: false, hold_point: false, on_hold: false, not_applicable: false, remarks: '', incharge: '', delay_reason: '', quantity: null, uom: '', completed_qty: 0, approved_on: null, qty_na: false, updated_at: '', updated_by: '', ...o });
const link = (p: string, s: string, type: Link['type'] = 'FS', lag = 0): Link => ({ id: p + s, project_id: 'p', predecessor: p, successor: s, type, lag });
const bun = (activities: Activity[], links: Link[], today: string, o: object = {}): Bundle => { const b = { project: { weekly_off: null, weight_method: 'duration', fixed_planned: null, fixed_expected: null, ...o }, activities, links, locations: [], holidays: [], today, canEdit: true, weights: {} } as unknown as Bundle; b.weights = weightsOf(b); return b; };
describe('calendar', () => {
  const c = makeCalendar(0, ['2026-01-26']);
  it('skips Sundays and holidays', () => { expect(c.isWorking(toDay('2026-01-04'))).toBe(false); expect(c.count(toDay('2026-01-24'), toDay('2026-01-28'))).toBe(2); expect(toIso(c.finish(toDay('2026-01-24'), 2, false) - 1)).toBe('2026-01-27'); });
  it('has no weekly off by default', () => expect(makeCalendar(null, []).isWorking(toDay('2026-01-04'))).toBe(true));
  it('uses calendar days for curing', () => expect(toIso(c.finish(toDay('2026-01-24'), 7, true) - 1)).toBe('2026-01-30'));
});
describe('links', () => {
  const run = (type: Link['type'], lag: number) => { const a = act({ planned_duration: 5 }), b = act({ planned_duration: 3 }), r = autoSchedule([a, b], [link(a.id, b.id, type, lag)], makeCalendar(null, []), '2026-01-01', {}, new Set()); return [r[1].planned_start, r[1].planned_end]; };
  it('FS', () => { expect(run('FS', 0)).toEqual(['2026-01-06', '2026-01-08']); expect(run('FS', 2)).toEqual(['2026-01-08', '2026-01-10']); expect(run('FS', -2)).toEqual(['2026-01-04', '2026-01-06']); });
  it('SS', () => expect(run('SS', 2)).toEqual(['2026-01-03', '2026-01-05'])); it('FF', () => expect(run('FF', 0)).toEqual(['2026-01-03', '2026-01-05'])); it('SF', () => expect(run('SF', 5)).toEqual(['2026-01-03', '2026-01-05']));
  it('finds loops', () => expect(topo(['x', 'y', 'z'], [link('x', 'y'), link('y', 'x')]).loop).toEqual(['x', 'y']));
  it('gives float to the short path only', () => { const a = act({ planned_duration: 10 }), b = act({ planned_duration: 4 }), c = act({ planned_duration: 1 }), r = autoSchedule([a, b, c], [link(a.id, c.id), link(b.id, c.id)], makeCalendar(0, []), '2026-01-05', {}, new Set()); expect(r.map(x => x.float)).toEqual([0, 6, 0]); });
  it('milestone falls on the finish date of the work before it', () => { const a = act({ planned_duration: 2 }), m = act({ planned_duration: 0, is_milestone: true }), b = act({ planned_duration: 1 }), r = autoSchedule([a, m, b], [link(a.id, m.id), link(m.id, b.id)], makeCalendar(0, []), '2026-01-02', {}, new Set()); expect(r[1].planned_end).toBe('2026-01-03'); expect(r[2].planned_start).toBe('2026-01-05'); });
});
describe('progress', () => {
  it('weights add up to 100 and quantity drives progress', () => { const a = act({ quantity: 200, completed_qty: 50 }), b = act({ planned_duration: 10, planned_end: '2026-01-14', progress_percent: 50 }), x = act({ is_milestone: true, planned_duration: 0 }), y = act({ not_applicable: true }), c = compute(bun([a, b, x, y], [], '2026-01-07')); expect(c.a[a.id].w + c.a[b.id].w).toBeCloseTo(100, 9); expect(c.overall).toBeCloseTo((25 * 5 + 50 * 10) / 15, 9); expect(c.planned).toBeCloseTo((60 * 5 + 30 * 10) / 15, 9); expect(c.total).toBe(3); });
  it('shows no SPI before the planned start', () => expect(compute(bun([act({})], [], '2025-12-01')).spi).toBeNull());
  it('approval is 0 or 100', () => { const a = act({ is_approval: true, progress_percent: 80 }); expect(compute(bun([a], [], '2026-01-06')).overall).toBe(0); expect(compute(bun([{ ...a, approved_on: '2026-01-06' }], [], '2026-01-06')).overall).toBe(100); });
  it('section weights', () => { const a = act({ section: 'X', progress_percent: 100, actual_start: '2026-01-05', actual_end: '2026-01-09' }), b = act({ section: 'Y' }); expect(compute(bun([a, b], [], '2026-01-10', { weight_method: 'section', section_weights: { X: 30, Y: 70 } })).overall).toBeCloseTo(30, 9); });
});
describe('forecast and delay', () => {
  it('in progress: today plus the remaining share', () => { const a = act({ planned_duration: 10, planned_end: '2026-01-14', actual_start: '2026-01-05', progress_percent: 50 }), c = compute(bun([a], [], '2026-01-14')); expect(c.a[a.id].fEnd).toBe('2026-01-18'); expect(c.a[a.id].delay).toBe(4); expect(c.a[a.id].status).toBe('Delayed'); });
  it('an expected end in the future wins', () => { const a = act({ actual_start: '2026-01-05', progress_percent: 10, expected_end: '2026-01-20' }); expect(compute(bun([a], [], '2026-01-08')).a[a.id].fEnd).toBe('2026-01-20'); });
  it('a delay passes through an NA activity', () => { const a = act({ actual_start: '2026-01-05', progress_percent: 0 }), x = act({ not_applicable: true }), b = act({ planned_start: '2026-01-10', planned_end: '2026-01-14' }), c = compute(bun([a, x, b], [link(a.id, x.id), link(x.id, b.id)], '2026-01-12')); expect(c.a[a.id].fEnd).toBe('2026-01-16'); expect(c.a[b.id].fStart).toBe('2026-01-17'); expect(c.a[x.id].w).toBe(0); });
  it('never moves stored planned dates', () => { const a = act({ actual_start: '2026-01-05' }), b = act({ planned_start: '2026-01-10', planned_end: '2026-01-14' }), z = bun([a, b], [link(a.id, b.id)], '2026-02-01'); compute(z); expect(b.planned_start).toBe('2026-01-10'); });
  it('waterfall adds up exactly', () => {
    const acts: Activity[] = [], links: Link[] = []; let d = toDay('2026-01-05');
    for (let i = 0; i < 40; i++) { const dur = 3 + (i * 7) % 5, a = act({ planned_duration: dur, planned_start: toIso(d), planned_end: toIso(d + dur - 1) }); if (i < 15) { a.actual_start = toIso(d + (i % 4) * 2); a.actual_end = toIso(d + dur + (i % 4) * 3); a.progress_percent = 100; } if (acts.length) links.push(link(acts[acts.length - 1].id, a.id, i % 6 === 0 ? 'SS' : 'FS', i % 3)); acts.push(a); d += dur; }
    const b = bun(acts, links, '2026-04-10', { weekly_off: 0 }), c = compute(b), w = rootDelays(b, c).waterfall!; expect(w.bars.reduce((s, x) => s + x.days, 0)).toBe(w.total); expect(w.end).toBe(c.expectedCompletion); expect(w.total).toBeGreaterThan(0);
    expect(checks(b, c).filter(k => !k.ok).map(k => k.name)).toEqual([]);
    for (const by of ['week', 'month'] as const) { const s = sCurve(b, c, by); let p = 0; for (const x of s) if (x.actual !== null) { expect(x.actual).toBeGreaterThanOrEqual(p - 1e-9); p = x.actual; } expect(s[s.length - 1].forecast).toBeCloseTo(100, 6); expect(Math.max(...s.map(x => x.planned))).toBeCloseTo(100, 6); }
  });
  it('EOT and health limits', () => { const a = act({ on_hold: true }); expect(compute(bun([a], [], '2025-12-31')).health).toBe('At Risk'); });
  it('handles 3,000 activities quickly', () => { const acts = Array.from({ length: 3000 }, () => act({})), links = acts.slice(1).map((a, i) => link(acts[i].id, a.id)), t = Date.now(), b = bun(acts, links, '2026-01-07'), c = compute(b); const net = network(acts, links, c.cal), f = forward(net, toDay(b.today), () => true); floats(net, f.es, f.ef); expect(Date.now() - t).toBeLessThan(1500); });
});
describe('library and records', () => {
  it('every type has a library and locations', () => { for (const g of TYPE_GROUPS) for (const t of g.types) { if (t === 'Custom') continue; const l = libraryFor(t); expect(l.filter(i => !i.common).length, t).toBeGreaterThan(5); expect(new Set(l.map(i => i.key)).size, t).toBe(l.length); expect(l.some(i => /\((M|R)/.test(i.name)), t).toBe(false); expect(buildLocations(t, { blocks: 2, basements: 1, floors: 3, from: 0, to: 5, step: 1, spans: 4, zones: 3, zoneName: '' }, 'p').length).toBeGreaterThan(2); } });
  it('RA bill, tests, drawings, format', () => { expect(raNet({ gross: 1000, previous: 400, retention_pct: 5, tds_pct: 2, gst_pct: 18, advance_recovery: 50 })).toBeCloseTo(616, 6); expect(testOutcome({ required: 30, result: 29, rule: 'at least' })).toBe('Fail'); expect(testOutcome({ result: 29 })).toBe('Required value missing'); const d = [{ id: '1', number: 'A', revision: 'R2', state: 'Good for Construction' }, { id: '2', number: 'A', revision: 'R10', state: 'Good for Construction' }]; expect(d.map(x => latestDrawing(x, d))).toEqual(['Old revision', 'For use']); expect(money(1234567)).toBe('₹12,34,567'); expect(moneyShort(25000000)).toBe('₹2.5 Cr'); expect(chain(12.35)).toBe('12+350'); });
});
