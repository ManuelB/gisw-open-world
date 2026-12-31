import { describe, expect, it } from 'vitest';
import { THINGS, VIDEOS } from '../src/learn/things';
import { DWELL_MS, LEAVE_MS, type Place, Watch } from '../src/learn/watch';
import { ZONES } from '../src/world/kit';

/** Where players can be, in metres from the middle of each place */
const BOUNDS = { campus: [-185, 112, -178, 92], kiga: [-8, 7.7, -6.3, 6.3], grund: [-8.9, 8.9, -6.5, 6.5], ober: [-10.5, 10.5, -7.5, 7.5], gym: [-19, 16, -11, 11], aula: [-18, 18, -15, 15] } as const;
const all = ZONES.flatMap((zone) => THINGS[zone].map((thing) => ({ zone, ...thing })));

describe('things with a video', () => {
  it('have their own name and a video', () => {
    expect(new Set(all.map((t) => t.id)).size).toBe(all.length);
    for (const zone of ZONES) expect(THINGS[zone].length).toBeGreaterThanOrEqual(8);
    for (const t of all) { expect(t.de ?? t.en, t.id).toBeTruthy(); expect(t.name.every((n) => n.length > 1)).toBe(true); }
  });
  it('stand inside their place', () => {
    for (const t of all) for (const [x, z] of t.at) { const [x0, x1, z0, z1] = BOUNDS[t.zone]; expect(x >= x0 && x <= x1 && z >= z0 && z <= z1, `${t.id} ${x},${z}`).toBe(true); expect(t.r).toBeGreaterThan(1); }
  });
  it('never show the same film twice in one place', () => {
    for (const zone of ZONES) { const ids = THINGS[zone].flatMap((t) => [t.de, t.en].filter(Boolean)); expect(new Set(ids).size, zone).toBe(ids.length); }
  });
  it('use checked videos in the right language', () => {
    const used = new Set<string>();
    for (const t of all) for (const lang of ['de', 'en'] as const) { const id = t[lang]; if (!id) continue; used.add(id); expect(VIDEOS[id]?.lang, `${t.id} ${id}`).toBe(lang); }
    expect(Object.keys(VIDEOS).filter((id) => !used.has(id))).toEqual([]);
    for (const [id, v] of Object.entries(VIDEOS)) { expect(id).toMatch(/^[\w-]{11}$/); expect(v.title && v.channel).toBeTruthy(); expect(v.checked).toMatch(/^\d{4}-\d\d-\d\d$/); expect(v.seconds, id).toBeGreaterThan(30); expect(v.seconds, id).toBeLessThanOrEqual(600); }
  });
});

describe('attention', () => {
  const place = (id: string, x: number, y = 0): Place => ({ thing: { id, name: [id, id], at: [[x, 0]], r: 2, h: 1 }, x, y, z: 0 }), a = place('a', 0), b = place('b', 3), up = place('up', 0.2, 3);
  /** Stands or walks for a while, five looks per second */
  const run = (w: Watch, from: number, ms: number, x: number, more: { speed?: number; busy?: boolean; y?: number } = {}) => { let seen: Place | null = null; for (let t = from; t <= from + ms; t += 200) seen = w.step(t, [a, b, up], { x, y: more.y ?? 0, z: 0, speed: more.speed ?? 0 }, more.busy ?? false); return seen; };

  it('needs a moment of standing still', () => {
    const w = new Watch();
    expect(run(w, 0, 400, 0.5)).toBe(null);
    expect(run(w, 600, DWELL_MS, 0.5)).toBe(a);
    expect(run(new Watch(), 0, 5000, 0.5, { speed: 3.6 })).toBe(null);
  });
  it('ends a moment after leaving, not at the very edge', () => {
    const w = new Watch(); run(w, 0, 2000, 0);
    expect(run(w, 2200, 2000, -2.4)).toBe(a);
    expect(w.step(4400, [a, b, up], { x: -3, y: 0, z: 0, speed: 3 }, false)).toBe(a);
    expect(run(w, 4600, LEAVE_MS, -3, { speed: 3 })).toBe(null);
  });
  it('stays with the first of two neighbours and changes when somebody stands at the second', () => {
    const w = new Watch(); run(w, 0, 2000, 0);
    expect(run(w, 2200, 2000, 1.8)).toBe(a);
    expect(run(w, 4400, 2000, 2.3)).toBe(b);
  });
  it('makes room for games at once and comes back afterwards', () => {
    const w = new Watch(); run(w, 0, 2000, 0);
    expect(w.step(2200, [a, b], { x: 0, y: 0, z: 0, speed: 0 }, true)).toBe(null);
    expect(run(w, 2400, 400, 0)).toBe(null);
    expect(run(w, 3000, DWELL_MS, 0)).toBe(a);
  });
  it('stays closed until somebody has been away', () => {
    const w = new Watch(); run(w, 0, 2000, 0); w.close();
    expect(w.current).toBe(null);
    expect(run(w, 2200, 4000, 0)).toBe(null);
    run(w, 6400, 400, -5);
    expect(run(w, 7000, 2000, 0)).toBe(a);
  });
  it('does not look through the ceiling', () => { expect(run(new Watch(), 0, 2000, 0.2, { y: 3 })).toBe(up); expect(run(new Watch(), 0, 2000, 0.2)).toBe(a); });
  it('forgets everything in another place', () => { const w = new Watch(); run(w, 0, 2000, 0); expect(w.step(2200, [place('c', 50)], { x: 0, y: 0, z: 0, speed: 0 }, false)).toBe(null); });
});
