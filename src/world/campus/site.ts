import * as THREE from 'three';
import { seeded } from '../../games/questions';
import { say } from '../../i18n';
import type { Point } from '../kit';
import { line, type Signs } from './facade';
import { type Looks, TONE } from './looks';
import { arc, fine, miters, nearest, shift, smooth, type Mold, type V3 } from './mold';
import { CIRCLE, COURT_Y, KIGA_TERRACE, LANDING, LEVEL1, lipOf, PLAN, PLAZA, PLAZA_Y, RAMP, ring, STAIRS, type Stairs, steps, TREES, WALLS } from './plan';
import type { Relief } from './relief';

/** What people cannot walk through. `fences`: lines, `blocks`: turned rectangles */
export interface Solid { fence(path: Point[], closed?: boolean): void; block(x: number, z: number, w: number, d: number, yaw?: number): void; post(x: number, z: number, r: number): void }
export interface Site { m: Mold; L: Looks; R: Relief; signs: Signs; solid: Solid }

/** Strip that follows the ground */
/** Surfaces of the places that were built up, with a wall below their edges */
export function floors({ m, L, R }: Pick<Site, 'm' | 'L' | 'R'>, material: THREE.Material): void {
  for (const [ring, y] of [[PLAZA, PLAZA_Y], [LANDING, LEVEL1 - 0.02], [KIGA_TERRACE, COURT_Y]] as const) { m.cap(material, '#fff', ring, y); m.sweep(L.brick, TONE.brick, [...ring], [[0, y - 2.2], [0, y]], { closed: true }); }
  const line = fine(RAMP, 1.5), off = miters(line, false), at = (i: number, s: number, down = 0): V3 => { const x = line[i]![0] + off[i]![0] * s, z = line[i]![1] + off[i]![1] * s; return [x, R.floor(line[i]![0], line[i]![1]) - down, z]; };
  for (let i = 0; i < line.length - 1; i++) m.quad(material, '#fff', at(i, 0.95), at(i + 1, 0.95), at(i + 1, -0.95), at(i, -0.95));
}
export function strip({ m, L, R }: Pick<Site, 'm' | 'L' | 'R'>, path: Point[], width: number, color: string, o: { closed?: boolean; lift?: number; step?: number } = {}): void {
  const { closed = false, lift = 0.012, step = 1 } = o, p = fine(path, step, closed), off = miters(p, closed), n = p.length;
  const at = (i: number, s: number): V3 => { const x = p[i]![0] + off[i]![0] * s, z = p[i]![1] + off[i]![1] * s; return [x, R.floor(x, z) + lift, z]; };
  for (let i = 0; i < (closed ? n : n - 1); i++) { const j = (i + 1) % n; m.quad(L.decal, color, at(i, width / 2), at(j, width / 2), at(j, -width / 2), at(i, -width / 2)); }
}
/** Wall that holds back the ground on its left side. The top follows the higher side. */
export function retain({ m, L, R }: Site, path: Point[], o: { above: number | ((k: number) => number); thick?: number; below?: number; level?: number; cap?: string; steel?: boolean }): void {
  const { thick = 0.32, below = 0.6, cap = TONE.concrete } = o, p = fine(path, 2.4), off = miters(p, false), n = p.length, above = typeof o.above === 'number' ? () => o.above as number : o.above;
  const rows = p.map(([x, z], i) => { const [ox, oz] = off[i]!, r = R.floor(x + ox * 0.9, z + oz * 0.9), l = R.floor(x - ox * 0.9, z - oz * 0.9); return { top: (o.level ?? Math.max(r, l)) + above(i / (n - 1)), low: Math.min(r, l) - below, out: [x + ox * thick * 0.5, z + oz * thick * 0.5] as Point, in: [x - ox * thick * 0.5, z - oz * thick * 0.5] as Point }; });
  let u = 0;
  for (let i = 0; i < n - 1; i++) {
    const a = rows[i]!, b = rows[i + 1]!, l = Math.hypot(b.out[0] - a.out[0], b.out[1] - a.out[1]), at = (p: Point, y: number): V3 => [p[0], y, p[1]];
    m.quad(L.brick, TONE.brick, at(a.out, a.low), at(b.out, b.low), at(b.out, b.top), at(a.out, a.top), [u, a.low, u + l, a.top]);
    m.quad(L.brick, TONE.brick, at(b.in, b.low), at(a.in, a.low), at(a.in, a.top), at(b.in, b.top), [u + l, b.low, u, b.top]);
    const k = 0.05, over = (r: typeof a, s: number): Point => [(r.out[0] + r.in[0]) / 2 + ((r.out[0] - r.in[0]) / thick) * (thick / 2 + k) * s, (r.out[1] + r.in[1]) / 2 + ((r.out[1] - r.in[1]) / thick) * (thick / 2 + k) * s], h = 0.1;
    m.quad(L.concrete, cap, at(over(a, 1), a.top + h), at(over(b, 1), b.top + h), at(over(b, -1), b.top + h), at(over(a, -1), a.top + h), [u, 0, u + l, 0.4]);
    m.quad(L.concrete, cap, at(over(a, 1), a.top - 0.02), at(over(b, 1), b.top - 0.02), at(over(b, 1), b.top + h), at(over(a, 1), a.top + h), [u, 0, u + l, 0.12]); m.quad(L.concrete, cap, at(over(b, -1), b.top - 0.02), at(over(a, -1), a.top - 0.02), at(over(a, -1), a.top + h), at(over(b, -1), b.top + h), [u, 0, u + l, 0.12]);
    if (i === 0) m.quad(L.brick, TONE.brick, at(a.in, a.low), at(a.out, a.low), at(a.out, a.top + h), at(a.in, a.top + h), [0, a.low, thick, a.top]);
    if (i === n - 2) m.quad(L.brick, TONE.brick, at(b.out, b.low), at(b.in, b.low), at(b.in, b.top + h), at(b.out, b.top + h), [0, b.low, thick, b.top]);
    u += l;
  }
}
/** Steps with handrails. `sides`: height of the brick walls next to them */
function stairs(s: Site, at: Stairs, o: { rails?: number[]; sides?: number } = {}): void {
  const { m, L, solid } = s, n = steps(at), rise = (at.top - at.bottom) / n, deep = at.run / n, yaw = Math.atan2(at.dx, at.dz), w = at.width;
  m.put(at.x, 0, at.z, yaw, () => { // local: +z goes downhill
    m.box(L.concrete, '#e2dacb', w, 2.2, lipOf(at), 0, at.top - 2.21, -lipOf(at) / 2, 'b');
    for (let i = 0; i < n; i++) {
      const y = at.top - i * rise, z0 = i * deep, z1 = z0 + deep;
      m.quad(L.concrete, '#e2dacb', [-w / 2, y, z1], [w / 2, y, z1], [w / 2, y, z0], [-w / 2, y, z0], [0, 0, w, deep]);
      m.quad(L.concrete, '#c3baa9', [-w / 2, y - rise, z1], [w / 2, y - rise, z1], [w / 2, y, z1], [-w / 2, y, z1], [0, 0, w, rise]);
      m.quad(L.decal, '#f0e8d8', [-w / 2, y + 0.004, z1 - 0.01], [w / 2, y + 0.004, z1 - 0.01], [w / 2, y + 0.004, z1 - 0.06], [-w / 2, y + 0.004, z1 - 0.06]);
    }
    for (const u of o.rails ?? [-w / 2 + 0.12, w / 2 - 0.12]) {
      m.pipe(L.metal, '#c9ced2', [[u, at.top + 0.6, -0.42], [u, at.top + 0.92, -0.35], [u, at.top + 0.92, 0], [u, at.bottom + 0.92, at.run], [u, at.bottom + 0.92, at.run + 0.35], [u, at.bottom + 0.6, at.run + 0.42]], 0.028, 7);
      for (const k of [0, 0.5, 1]) m.post(L.metal, '#c9ced2', 0.024, 0.95, u, at.top - k * (at.top - at.bottom) - 0.05, k * at.run, 6);
    }
    if (o.sides !== undefined) for (const k of [-1, 1]) {
      const x = k * (w / 2 + 0.17), t = 0.17, h = o.sides, p: [number, number][] = [[0, at.top + h], [at.run, at.bottom + h]];
      const side = (d: number, back: boolean) => { const a: V3 = [x + d, at.bottom - 0.6, 0], b: V3 = [x + d, at.bottom - 0.6, at.run], c: V3 = [x + d, p[1]![1], at.run], e: V3 = [x + d, p[0]![1], 0]; if (back) m.quad(L.brick, TONE.brick, a, b, c, e, [0, a[1], at.run, e[1]]); else m.quad(L.brick, TONE.brick, b, a, e, c, [at.run, a[1], 0, c[1]]); };
      side(-t, true); side(t, false);
      m.quad(L.concrete, TONE.concrete, [x - t - 0.04, p[1]![1], at.run], [x + t + 0.04, p[1]![1], at.run], [x + t + 0.04, p[0]![1], 0], [x - t - 0.04, p[0]![1], 0], [0, 0, 0.4, at.run]);
      m.quad(L.brick, TONE.brick, [x - t, at.bottom - 0.6, at.run], [x + t, at.bottom - 0.6, at.run], [x + t, p[1]![1], at.run], [x - t, p[1]![1], at.run]);
    }
  });
  for (const k of [-1, 1]) { const ox = -at.dz * k * (w / 2 + 0.05), oz = at.dx * k * (w / 2 + 0.05); solid.fence([[at.x + ox, at.z + oz], [at.x + ox + at.dx * at.run, at.z + oz + at.dz * at.run]]); }
}

// ---------------------------------------------------------------- Small things that appear often
export const globeLamp = ({ m, L, R, solid }: Site, x: number, z: number): void => {
  const y = R.floor(x, z), h = 3.7;
  m.box(L.concrete, TONE.concrete, 0.42, 0.14, 0.42, x, y - 0.04, z, 'b'); m.box(L.plain, '#1d1f20', 0.13, h, 0.13, x, y, z, 'b');
  m.put(x, y + h - 0.06, z, 0.5, () => { m.box(L.plain, '#1d1f20', 1.0, 0.06, 0.06, 0, 0, 0); m.box(L.plain, '#1d1f20', 0.06, 0.06, 1.0, 0, 0, 0); for (const [a, b] of [[0.48, 0], [-0.48, 0], [0, 0.48], [0, -0.48]] as const) m.ball(L.lamp, '#f6f3ea', 0.23, a, -0.2, b, 14); });
  solid.post(x, z, 0.2);
};
export const picnic = ({ m, L, R, solid }: Site, x: number, z: number, yaw: number, color: string): void => {
  const y = R.floor(x, z);
  m.put(x, y, z, yaw, () => {
    const slats = (w: number, d: number, h: number, px: number, pz: number, n: number) => { for (let i = 0; i < n; i++) m.box(L.plain, color, w, 0.035, d / n - 0.025, px, h, pz - d / 2 + (d / n) * (i + 0.5)); };
    slats(1.9, 0.78, 0.74, 0, 0, 5); for (const k of [-1, 1]) { slats(1.9, 0.28, 0.44, 0, k * 0.72, 2); for (const s of [-0.62, 0.62]) { m.pipe(L.metal, '#5b6166', [[s, 0.02, k * 0.86], [s, 0.4, k * 0.72], [s, 0.42, k * 0.35], [s, 0.72, k * 0.22]], 0.028, 6); } }
    for (const s of [-0.62, 0.62]) m.beam(L.metal, '#5b6166', [s, 0.41, -0.8], [s, 0.41, 0.8], 0.045);
    m.beam(L.metal, '#5b6166', [-0.62, 0.41, 0], [0.62, 0.41, 0], 0.045);
  });
  solid.block(x, z, 1.9, 1.7, yaw);
};
export const bench = ({ m, L, R, solid }: Site, x: number, z: number, yaw: number, color: string, w = 1.7): void => {
  m.put(x, R.floor(x, z), z, yaw, () => {
    for (let i = 0; i < 4; i++) m.box(L.plain, color, w, 0.035, 0.09, 0, 0.42, -0.16 + i * 0.11);
    for (let i = 0; i < 4; i++) m.box(L.plain, color, w, 0.085, 0.03, 0, 0.5 + i * 0.105, -0.24 - i * 0.025);
    for (const s of [-w / 2 + 0.1, w / 2 - 0.1]) { m.box(L.metal, '#2a2d2f', 0.05, 0.42, 0.05, s, 0, 0.16); m.beam(L.metal, '#2a2d2f', [s, 0, -0.2], [s, 0.9, -0.33], 0.05); m.box(L.metal, '#2a2d2f', 0.05, 0.04, 0.5, s, 0.6, 0); m.box(L.metal, '#2a2d2f', 0.04, 0.2, 0.04, s, 0.42, 0.2); }
  });
  solid.block(x, z, w, 0.6, yaw);
};
const bin = ({ m, L, R, solid }: Site, x: number, z: number, color = '#2f3a36') => { const y = R.floor(x, z); m.lathe(L.plain, color, [[0.26, 0], [0.3, 0.85], [0.3, 0.86], [0.24, 0.98], [0.12, 1.02], [0.12, 0.96]], x, y, z, 14); solid.post(x, z, 0.32); };
const bollard = ({ m, L, R, solid }: Site, x: number, z: number) => { const y = R.floor(x, z); m.lathe(L.plain, '#5f696c', [[0.11, 0], [0.11, 0.86], [0.1, 0.94], [0.06, 0.99], [0.001, 1]], x, y, z, 14); m.post(L.plain, '#c9ced2', 0.114, 0.05, x, y + 0.72, z, 14); solid.post(x, z, 0.14); };
/** Wire fence with posts */
export function fence(s: Site, path: Point[], h: number, color: string, o: { closed?: boolean; solid?: boolean; y?: number } = {}): void {
  const { m, L, R, solid } = s, p = fine(path, 2.6, o.closed), n = p.length, y = p.map(([x, z]) => o.y ?? R.floor(x, z));
  for (let i = 0; i < n; i++) {
    const [x, z] = p[i]!; m.post(L.metal, color, 0.035, h + 0.04, x, y[i]! - 0.05, z, 6);
    if (i === n - 1 && !o.closed) continue;
    const j = (i + 1) % n, [u, v] = p[j]!, l = Math.hypot(u - x, v - z);
    m.quad(L.net, color, [x, y[i]! + 0.04, z], [u, y[j]! + 0.04, v], [u, y[j]! + h, v], [x, y[i]! + h, z], [0, 0, l * 1.4, h * 1.4]);
    m.pipe(L.metal, color, [[x, y[i]! + h, z], [u, y[j]! + h, v]], 0.024, 5);
  }
  if (o.solid !== false) solid.fence(path, o.closed);
}
const hoop = ({ m, L, R, solid }: Site, x: number, z: number, yaw: number, fan = true): void => {
  m.put(x, R.floor(x, z), z, yaw, () => { // faces +z
    m.pipe(L.metal, fan ? '#3a3f42' : '#8a8f93', [[0, -0.1, 0], [0, 2.7, 0], [0, 3.05, 0.25], [0, 3.1, 0.85]], 0.07, 9);
    const board: Point[] = fan ? [[-0.45, 0.02], [0.45, 0.02], [0.68, 0.28], [0.68, 0.5], ...Array.from({ length: 9 }, (_, i): Point => { const a = 0.25 + (i / 8) * (Math.PI - 0.5); return [Math.cos(a) * 0.7, 0.45 + Math.sin(a) * 0.47]; }), [-0.68, 0.5], [-0.68, 0.28]] : [[-0.9, 0], [0.9, 0], [0.9, 1.05], [-0.9, 1.05]];
    const shape = new THREE.Shape(board.map(([a, b]) => new THREE.Vector2(a, b))), g = new THREE.ExtrudeGeometry(shape, { depth: 0.05, bevelEnabled: false }); g.translate(0, 2.72, 0.85); m.add(L.plain, '#f4f4f1', g);
    const frame = (w: number, h: number, y: number) => { for (const k of [-1, 1]) m.box(L.plain, '#c8432f', 0.04, h, 0.012, k * w, y, 0.906); m.box(L.plain, '#c8432f', w * 2 + 0.04, 0.04, 0.012, 0, y, 0.906); m.box(L.plain, '#c8432f', w * 2 + 0.04, 0.04, 0.012, 0, y + h, 0.906); };
    frame(0.29, 0.38, 2.98);
    m.pipe(L.plain, '#e0561f', Array.from({ length: 18 }, (_, i): V3 => { const a = (i / 18) * Math.PI * 2; return [Math.sin(a) * 0.23, 2.98, 1.18 + Math.cos(a) * 0.23]; }), 0.018, 6, true); m.box(L.plain, '#e0561f', 0.12, 0.05, 0.12, 0, 2.95, 0.94);
    m.lathe(L.net, '#ffffff', [[0.13, 2.55], [0.15, 2.7], [0.225, 2.97]], 0, 0, 1.18, 14);
  });
  solid.post(x, z, 0.18);
};
export const goal = ({ m, L, R, solid }: Site, x: number, z: number, yaw: number, w: number, h: number, deep: number): void => {
  m.put(x, R.floor(x, z), z, yaw, () => { // opens to +z
    const c = '#f4f5f5', r = w > 5 ? 0.06 : 0.045, a = w / 2;
    m.pipe(L.plain, c, [[-a, 0, 0], [-a, h, 0]], r, 8); m.pipe(L.plain, c, [[a, 0, 0], [a, h, 0]], r, 8); m.pipe(L.plain, c, [[-a - r, h, 0], [a + r, h, 0]], r, 8);
    for (const s of [-a, a]) { m.pipe(L.plain, c, [[s, h, 0], [s, h, -deep * 0.35], [s, 0.04, -deep], [s, 0.04, 0]], r * 0.6, 6); m.quad(L.net, '#ffffff', [s, 0, 0], [s, 0, -deep], [s, h, -deep * 0.35], [s, h, 0], [0, 0, deep, h]); }
    m.pipe(L.plain, c, [[-a, 0.04, -deep], [a, 0.04, -deep]], r * 0.6, 6);
    m.quad(L.net, '#ffffff', [-a, 0, -deep], [a, 0, -deep], [a, h, -deep * 0.35], [-a, h, -deep * 0.35], [0, 0, w, h * 1.2]); m.quad(L.net, '#ffffff', [-a, h, -deep * 0.35], [a, h, -deep * 0.35], [a, h, 0], [-a, h, 0], [0, 0, w, deep * 0.4]);
  });
  const p = (u: number, v: number): Point => [x + Math.cos(yaw) * u + Math.sin(yaw) * v, z - Math.sin(yaw) * u + Math.cos(yaw) * v];
  solid.fence([p(-w / 2, 0), p(-w / 2, -deep), p(w / 2, -deep), p(w / 2, 0)]);
};
const boulder = ({ m, L, R, solid }: Site, x: number, z: number, s: number, seed: number): void => {
  const g = new THREE.IcosahedronGeometry(1, 2), p = g.attributes.position!, r = seeded(seed), o = r() * 9, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = 0.82 + 0.2 * Math.sin(v.x * 2.3 + o) * Math.cos(v.z * 2.7 + o * 2) + 0.1 * Math.sin(v.y * 5 + v.x * 4 + o); p.setXYZ(i, v.x * k * s, Math.max(-0.4, v.y * k * 0.62) * s, v.z * k * s * 0.8); }
  g.computeVertexNormals(); g.rotateY(r() * 6);
  m.put(x, R.floor(x, z) + s * 0.18, z, 0, () => m.add(L.concrete, ['#a79c8c', '#b5a997', '#968d80'][seed % 3]!, g)); solid.post(x, z, s * 0.75);
};

/** Everything next to the main entrance, the Greentop and the paths */
export function site(s: Site): void {
  const { m, L, R, signs, solid } = s;
  // Stairs and walls of the main entrance, as they have been since 1975
  stairs(s, STAIRS.entrance, { rails: [-2.18, -0.72, 0.72, 2.18] }); stairs(s, STAIRS.deck, { sides: 0.9 }); stairs(s, STAIRS.passage); stairs(s, STAIRS.north); stairs(s, STAIRS.kiga, { sides: 0.7 }); stairs(s, STAIRS.terrace, { sides: 0.9 });
  const south = shift(RAMP, 0.95);
  retain(s, WALLS.greentop, { above: 0.75, thick: 0.34 }); solid.fence(WALLS.greentop);
  const wallTop = PLAZA_Y + 0.9; // the wall next to the stairs stays level, the ramp behind it falls
  retain(s, south.slice(0, 2).concat([[south[1]![0] + (south[2]![0] - south[1]![0]) * 0.3, south[1]![1] + (south[2]![1] - south[1]![1]) * 0.3]]), { above: 0, level: wallTop, thick: 0.34, below: 0.5 });
  const rest: Point[] = [[south[1]![0] + (south[2]![0] - south[1]![0]) * 0.3, south[1]![1] + (south[2]![1] - south[1]![1]) * 0.3], south[2]!];
  retain(s, rest, { above: 0.8, thick: 0.34 }); solid.fence(south);
  // Edge of the square in front of the entrance
  const plaza: Point[] = [[-48.45, -23.3], [-47.1, -14.9], [-61.3, -12.1], [-69.3, -10.6]];
  retain(s, [...plaza].reverse(), { above: 0.5, level: PLAZA_Y, thick: 0.34 }); solid.fence(plaza);
  retain(s, [[-52.5, -22.5], [-48.45, -23.3]], { above: 0.5, level: PLAZA_Y, thick: 0.34 }); solid.fence([[-52.5, -22.5], [-48.45, -23.3]]);
  retain(s, [[-69.3, -10.6], [-71.4, -19.6], [-73.6, -19.2]], { above: 0.5, level: PLAZA_Y, thick: 0.34 }); solid.fence([[-69.3, -10.6], [-71.4, -19.6], [-73.6, -19.2]]);
  // Name of the school in light letters on a dark board
  {
    const a = south[1]!, b = rest[0]!, g = m.face(a, b), text = signs.add(1200, 200, (c) => { c.fillStyle = '#22282b'; c.fillRect(0, 0, 1200, 200); c.strokeStyle = '#d9b46a'; c.lineWidth = 6; c.strokeRect(12, 12, 1176, 176); line(c, 'GERMAN INTERNATIONAL SCHOOL', 600, 72, 74, 1120, '#f3efe4'); line(c, 'WASHINGTON D.C.', 600, 146, 52, 900, '#d9b46a'); });
    const u0 = 0.6, w = Math.min(6, g.length - 0.9), h = w / 6;
    g.slab(L.plain, '#22282b', u0 - 0.05, u0 + w + 0.05, 1.05, 1.15 + h, 0.17, 0.23); m.quad(signs.material, '#ffffff', g.at(u0, 1.1, 0.24), g.at(u0 + w, 1.1, 0.24), g.at(u0 + w, 1.1 + h, 0.24), g.at(u0, 1.1 + h, 0.24), text);
  }
  for (const [path, above] of [[WALLS.parking, 0.95], [WALLS.path, 0.9]] as const) { retain(s, path, { above }); solid.fence(path); }
  retain(s, WALLS.gap.slice(0, 2), { above: 0.9 }); solid.fence(WALLS.gap.slice(0, 2)); retain(s, WALLS.gap.slice(1), { above: 0, level: LEVEL1 - 0.45 }); // the second part is below the balcony
  // Rim of the terrace of the kindergarten, with its gate at the stairs in the west
  const rim = KIGA_TERRACE.map((p) => p), gate = nearest(STAIRS.terrace.x, STAIRS.terrace.z, rim, true), low = rim.slice(1, 42);
  let part: Point[] = [];
  const flush = () => { if (part.length > 1) { retain(s, part, { above: 0.35, thick: 0.28, level: -1.2 }); fence(s, part, 0.9, '#3a6ea5', { y: COURT_Y + 0.42 }); } part = []; };
  for (const p of fine(low, 0.8)) { if (Math.hypot(p[0] - gate.x, p[1] - gate.z) < 1.25) flush(); else part.push(p); }
  flush();

  for (const [x, z] of [[-34.6, -30.2], [-60, -15.5], [-49, -45], [-52.4, -62], [-36.5, -71], [-28.5, -52], [-54, -78], [-61, -98], [-39, -88], [-39, 0], [-34, 9], [-122, -34], [-126.5, -58], [-111.6, 9], [-137, -88]] as const) globeLamp(s, x, z);

  // Greentop: court lines, hoops, tables, stones, circle of friends
  for (const [x, z, yaw] of [[-27.8, -46.5, -1.78], [-30.2, -60.4, -1.78], [-47.5, -75.4, 0.25]] as const) hoop(s, x, z, yaw);
  const court = (x: number, z: number, yaw: number, wide = true) => {
    const p = (u: number, v: number): Point => [x + Math.cos(yaw) * u + Math.sin(yaw) * v, z - Math.sin(yaw) * u + Math.cos(yaw) * v], white = '#f1f1ea';
    strip(s, [p(-1.8, 0), p(-1.8, 5.2), p(1.8, 5.2), p(1.8, 0)], 0.07, white); strip(s, Array.from({ length: 13 }, (_, i) => p(Math.cos((i / 12) * Math.PI) * 1.8, 5.2 + Math.sin((i / 12) * Math.PI) * 1.8)), 0.07, white);
    if (wide) strip(s, [p(-5.6, 0), ...Array.from({ length: 17 }, (_, i) => p(-Math.cos((i / 16) * Math.PI) * 5.6, 1.4 + Math.sin((i / 16) * Math.PI) * 6)), p(5.6, 0)], 0.07, white);
  };
  court(-28.6, -46.7, -1.78); court(-28.2, -61.2, -1.78, false);
  // Games painted on the floor
  const tint = ['#e8c33c', '#d95f3b', '#4a8ec2', '#8a5a9c', '#f1f1ea'];
  for (let i = 0; i < 8; i++) for (const k of i % 3 === 1 ? [-0.31, 0.31] : [0]) { const x = -45.2 + 0.207 * i * 0.62 + 0.978 * k, z = -45 + 0.978 * i * 0.62 - 0.207 * k, a = 0.28; strip(s, [[x - 0.978 * a, z + 0.207 * a], [x + 0.978 * a, z - 0.207 * a]], 0.56, tint[i % 4]!, { lift: 0.01 }); }
  for (let i = 9; i > 0; i--) { const a0 = i * 0.6; strip(s, arc(-43.6, -56.5, i * 0.2, a0, a0 + 1.2, 6), 0.09, tint[i % 4]!); }
  friends(s);
  for (const [x, z, yaw] of [[-52.7, -36.5, 0.21], [-53.6, -43.6, 0.3], [-55.2, -51.5, 0.21], [-56.8, -59.6, 0.1], [-58.3, -67.5, 0.21]] as const) picnic(s, x, z, yaw + Math.PI / 2, TONE.blue);
  for (const [x, z, k] of [[-28.4, -67.5, 0.7], [-29.9, -69.4, 0.9], [-32.6, -70.6, 0.75], [-26.6, -56, 0.65], [-26.2, -53.9, 0.8], [-24.6, -41, 0.8], [-25.4, -39.4, 0.55]] as const) boulder(s, x, z, k, Math.round(-x * 10));
  for (const [x, z] of TREES) { solid.post(x, z, 0.35); for (const d of [0.62]) m.lathe(L.concrete, TONE.concrete, [[d + 0.12, -0.02], [d + 0.12, 0.05], [d, 0.05], [d, -0.02]], x, R.floor(x, z), z, 20); }

  // West side of the elementary school
  for (const [x, z, yaw] of [[-136.2, -31.2, 0.5], [-134, -27.4, 0.9], [-131, -24.4, 0.6]] as const) picnic(s, x, z, yaw, TONE.blue);
  for (const [x, z, yaw] of [[-122.2, -40.4, -1.38], [-122.7, -42.8, -1.38], [-123.2, -45.2, -1.38], [-124.6, -52, -1.38], [-129.6, -90, 1.4], [-131.2, -98, 1.4]] as const) bench(s, x, z, yaw, x < -129 ? TONE.blue : '#3c5b45');
  for (const [x, z] of [[-127.8, -25.2], [-124.2, -25.8], [-120.6, -26.4], [-132.6, -121], [-36.8, 3.2], [-37.6, -1.2]] as const) bollard(s, x, z);
  for (const [x, z] of [[-134.6, -46.8], [-49.8, -36.4], [-44.8, -13.8], [-127.6, -88.4], [-52.4, -97]] as const) bin(s, x, z);
  // Terraces
  for (const [x, z, yaw] of [[-57.8, -99, 0.21], [-58.7, -106.6, 0.21], [-60.6, -115.4, 0.21], [-44, -88.6, 1.4]] as const) picnic(s, x, z, yaw, '#4d5558');
  for (const [x, z, yaw] of [[-58.6, -19, 0.21], [-56, -16.6, 0.21]] as const) bench(s, x, z, yaw + Math.PI, '#3c5b45', 1.8);
  tennisTable(s, -60, -111.2, 0.21);

  // Bands of light and red bricks across the way to the elementary school
  const walk = PLAN.find((w) => w.id === 689792021)!.points;
  for (const part of [walk.slice(0, 3), walk.slice(4, 9)]) {
    const p = fine(part, 0.5); let u = 0;
    for (const k of [-1.62, 1.62]) strip(s, shift(part, k), 0.16, '#e6dccb');
    for (let i = 1; i < p.length; i++) { u += Math.hypot(p[i]![0] - p[i - 1]![0], p[i]![1] - p[i - 1]![1]); if (u < 2.7) continue; u = 0; const [a, b] = [p[i - 1]!, p[i]!], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l; strip(s, [[b[0] - nx * 1.55, b[1] - nz * 1.55], [b[0] + nx * 1.55, b[1] + nz * 1.55]], 0.3, '#ddd2bf', { lift: 0.014 }); }
  }
  for (const path of [[[-138.6, -58.4], [-120.6, -54.8]], [[-134.2, -45.4], [-119.6, -42.4]], [[-131, -40.6], [-117.8, -36.8]], [[-137, -30], [-118.8, -32.6]]] as Point[][]) strip(s, path, 0.34, '#b9563f');
  for (const path of [[[-127.6, -58.8], [-121.6, -30.4]], [[-131.4, -59.6], [-124.8, -29.4]]] as Point[][]) strip(s, path, 0.26, '#e3d9c6');

  road(s);
}
/** Round pavement with rings, a star and eight places to stand */
function friends(s: Site): void {
  const { m, L, R, solid } = s, { x, z, r } = CIRCLE, y = R.floor(x, z) + 0.012, sectors = 48, ringOf = (r0: number, r1: number, color: (i: number) => string, n = sectors, h = 0) => { for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + 0.012 / r1, b = ((i + 1) / n) * Math.PI * 2 - 0.012 / r1, p = (a: number, d: number): V3 => [x + Math.sin(a) * d, y + h, z + Math.cos(a) * d]; m.quad(L.decal, color(i), p(a, r1), p(b, r1), p(b, r0), p(a, r0)); } };
  ringOf(0, 3.12, () => '#5d4a3f', 64, -0.004);
  ringOf(2.8, 3.1, (i) => (i % 2 ? '#b0593f' : '#9c4a35')); ringOf(2.36, 2.77, () => '#ddd0b9', 32);
  const eight = ['#d8433a', '#e88b2e', '#f0c33a', '#6fae4c', '#2f9c95', '#3f7fc4', '#7a5bb0', '#cf5f97'];
  ringOf(1.72, 2.33, (i) => (i % 6 < 3 ? '#c9b79c' : '#bba88c')); ringOf(1.4, 1.69, () => '#8d4432', 40); ringOf(0.36, 1.37, (i) => (i % 2 ? '#e3d8c4' : '#cdbfa6'), 32);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2, p = (d: number, off: number): V3 => [x + Math.sin(a + off) * d, y + 0.004, z + Math.cos(a + off) * d];
    m.quad(L.decal, eight[i]!, p(1.3, 0), p(0.5, 0.39), p(0.02, 0), p(0.5, -0.39), undefined, [1, 0.86, 0.8, 1]); // star
    const f = (d: number, k: number): V3 => [x + Math.sin(a) * 2.56 + Math.sin(k) * d, y + 0.005, z + Math.cos(a) * 2.56 + Math.cos(k) * d];
    for (let k = 0; k < 12; k++) { const b = (k / 12) * 6.283, c = ((k + 1) / 12) * 6.283; m.quad(L.decal, eight[i]!, f(0.17, b), f(0.17, c), f(0, c), f(0, b)); }
  }
  // Two round benches leave the circle open on both sides
  for (const mid of [Math.PI / 2 + 0.2, -Math.PI / 2 + 0.2]) {
    const path = arc(x, z, r + 1.5, mid - 0.62, mid + 0.62, 10), h = R.floor(x, z);
    m.sweep(L.brick, TONE.brick, path, [[-0.2, -0.05], [-0.2, 0.36], [0.2, 0.36], [0.2, -0.05]], { lift: () => h, back: true }); m.sweep(L.plain, '#a8794a', path, [[-0.27, 0.37], [-0.27, 0.43], [0.27, 0.43], [0.27, 0.37]], { lift: () => h, back: true });
    solid.fence(path);
  }
}
const tennisTable = ({ m, L, R, solid }: Site, x: number, z: number, yaw: number): void => {
  m.put(x, R.floor(x, z), z, yaw, () => { m.box(L.plain, '#3d6b8c', 1.52, 0.05, 2.74, 0, 0.72, 0); m.box(L.decal, '#f1f1ea', 0.02, 0.003, 2.74, 0, 0.771, 0, 'b'); for (const k of [-0.75, 0.75]) m.box(L.decal, '#f1f1ea', 0.02, 0.003, 2.74, k, 0.771, 0, 'b'); m.quad(L.net, '#e8eaea', [-0.8, 0.77, 0], [0.8, 0.77, 0], [0.8, 0.92, 0], [-0.8, 0.92, 0], [0, 0, 1.6, 0.15]); for (const k of [-0.9, 0.9]) m.box(L.concrete, '#c9c3b6', 1, 0.72, 0.14, 0, 0, k, 'b'); });
  solid.block(x, z, 1.5, 2.7, yaw);
};

/** Drive with yellow kerbs, parking lines, crossing, buses, signs */
function road(s: Site): void {
  const { m, L, R, signs } = s, lot = ring(PLAN.find((w) => w.id === 689792010)!);
  const kerb = (path: Point[], closed: boolean, color: string = TONE.kerb) => { const p = fine(path, 1.4, closed); m.sweep(L.decal, color, p, [[-0.09, -0.12], [-0.09, 0.11], [-0.06, 0.13], [0.07, 0.13], [0.09, -0.12]], { closed, lift: (x, z) => R.land(x, z) }); };
  kerb(lot.slice(), true);
  kerb(smooth([[5, -15], [5.4, -21], [16, -25], [17, -22], [12, -15.6]], true), true);
  for (const p of [[[-121, 18.6], [-119, 14], [-112.4, 12.8], [-111.4, 17.4]], [[-108.6, 16.6], [-107.6, 12.6], [-103, 13.4], [-102.4, 17]], [[-111.8, 63], [-104.4, 61.6], [-101.8, 72.6]], [[-98, 66], [-92.6, 65.2], [-90.4, 72], [-93.6, 76]]] as Point[][]) kerb(smooth(p, true), true);
  // Parking spaces
  const rows: [Point, Point, number, number][] = [[[-32.5, 13.6], [2, 6.9], 1, 5], [[-98.6, 22], [-92, 60], -1, 5], [[-116, 24], [-109.8, 58], 1, 5], [[-86, 66.5], [-42, 58], -1, 5]];
  for (const [a, b, k, d] of rows) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), tx = (b[0] - a[0]) / l, tz = (b[1] - a[1]) / l; for (let u = 0; u <= l; u += 2.7) { const x = a[0] + tx * u, z = a[1] + tz * u; strip(s, [[x, z], [x - tz * d * k, z + tx * d * k]], 0.11, '#e9e9e4', { step: 2.5 }); } }
  // Crossing between the drive and the entrance
  for (let i = 0; i < 7; i++) strip(s, [[-38.2 + i * 0.12, -20.6 + i * 0.85], [-34.8 + i * 0.12, -21.3 + i * 0.85]], 0.42, '#efefe9');
  const word = (text: string, x: number, z: number, yaw: number, w: number, h: number) => { const uv = signs.add(400, 110, (c) => line(c, text, 200, 58, 96, 380, '#efefe9')), p = (u: number, v: number): V3 => { const px = x + Math.cos(yaw) * u + Math.sin(yaw) * v, pz = z - Math.sin(yaw) * u + Math.cos(yaw) * v; return [px, R.land(px, pz) + 0.025, pz]; }; m.quad(signs.material, '#ffffff', p(-w / 2, h / 2), p(w / 2, h / 2), p(w / 2, -h / 2), p(-w / 2, -h / 2), uv); };
  word('BUS', -2, -27.4, 0.17, 3.4, 1.4);
  bus(s, -22, -21.5, 1.36, 7); bus(s, -10.6, -23.9, 1.36, 12);
  for (const [x, z, yaw, c] of [[-24.6, 9.4, 0.2, '#b9c0c6'], [-13.8, 7.4, 0.2, '#8f2f2a'], [-3, 5.2, 0.2, '#31506e'], [-95.6, 28, -1.37, '#dfe1e2'], [-94.2, 36.2, -1.37, '#3c4144'], [-92.8, 44, -1.37, '#5a7a5e'], [-112.6, 30, 1.72, '#b8443a'], [-110.4, 42.8, 1.72, '#c9cdd0'], [-66, 65.4, 0.2, '#4d5a78'], [-58, 63.8, 0.2, '#e3e3df']] as const) car(s, x, z + (yaw === 0.2 ? 1.6 : 0), yaw, c);
  welcome(s, -33, -30.6, 2.5); welcome(s, 55, -33, 1.1);
  // Signposts help new players
  signpost(s, -37.6, -25.6, [[say('Greentop', 'Greentop'), 2.7], [say('Haupteingang', 'Main entrance'), -1.6], [say('Kindergarten', 'Kindergarten'), 0.1]]);
  signpost(s, -126.2, -33.4, [[say('Grundschule', 'Elementary school'), -2.2], [say('Spielplatz', 'Playground'), 3.4], [say('Runde Treppe', 'Round stairs'), 1.6]]);
  signpost(s, -58.5, -90.6, [[say('Turnhalle', 'Gym'), -1.75], [say('Naturwissenschaften', 'Science'), 1.7], [say('Sportplatz', 'Sports field'), 1.95]]);
}
const signpost = ({ m, L, R, signs, solid }: Site, x: number, z: number, arms: [string, number][]): void => {
  const y = R.floor(x, z); m.post(L.metal, '#4a5053', 0.05, 3.1, x, y, z, 10); m.ball(L.metal, '#d9b46a', 0.08, x, y + 3.12, z, 10);
  arms.forEach(([text, to], i) => { // `to`: direction in which the arm points, 0 = south
    const w = 1.5, h = 0.26, uv = signs.add(430, 74, (c) => { c.fillStyle = '#1f5b4a'; c.fillRect(0, 0, 430, 74); c.strokeStyle = '#f3efe4'; c.lineWidth = 4; c.strokeRect(6, 6, 418, 62); line(c, text, 215, 39, 46, 392, '#f6f3ea'); }), yy = y + 2.72 - i * 0.32;
    m.put(x, yy, z, to - Math.PI / 2, () => { m.box(L.plain, '#1f5b4a', w, h, 0.03, w / 2 + 0.05, 0, 0); m.quad(L.plain, '#1f5b4a', [w + 0.05, 0, 0.015], [w + 0.2, h / 2, 0.015], [w + 0.2, h / 2, 0.015], [w + 0.05, h, 0.015]); m.quad(L.plain, '#1f5b4a', [w + 0.2, h / 2, -0.015], [w + 0.05, 0, -0.015], [w + 0.05, h, -0.015], [w + 0.2, h / 2, -0.015]); for (const k of [1, -1]) m.quad(signs.material, '#ffffff', [k > 0 ? 0.05 : w + 0.05, 0, k * 0.017], [k > 0 ? w + 0.05 : 0.05, 0, k * 0.017], [k > 0 ? w + 0.05 : 0.05, h, k * 0.017], [k > 0 ? 0.05 : w + 0.05, h, k * 0.017], uv); });
  });
  solid.post(x, z, 0.12);
};
const welcome = ({ m, L, R, signs, solid }: Site, x: number, z: number, yaw: number): void => {
  const uv = signs.add(520, 330, (c) => { c.fillStyle = '#fbfbf8'; c.fillRect(0, 0, 520, 330); line(c, 'WILLKOMMEN', 260, 52, 62, 470, '#23457f'); line(c, 'GERMAN INTERNATIONAL', 260, 128, 36, 440, '#a8322d'); line(c, 'SCHOOL', 260, 172, 46, 300, '#a8322d'); line(c, 'WASHINGTON D.C.', 260, 214, 30, 300, '#4c5256'); line(c, 'WELCOME', 260, 282, 62, 470, '#23457f'); }), y = R.floor(x, z);
  m.put(x, y, z, yaw, () => { for (const s of [-1.12, 1.12]) { m.box(L.plain, '#f4f3ee', 0.16, 2.25, 0.16, s, -0.2, 0, 'b'); m.box(L.plain, '#f4f3ee', 0.2, 0.05, 0.2, s, 2.05, 0); } m.box(L.plain, '#fbfbf8', 2.3, 1.42, 0.07, 0, 0.72, 0.06); for (const k of [1, -1]) m.quad(signs.material, '#ffffff', [-1.1 * k, 0.75, 0.06 + k * 0.04], [1.1 * k, 0.75, 0.06 + k * 0.04], [1.1 * k, 2.11, 0.06 + k * 0.04], [-1.1 * k, 2.11, 0.06 + k * 0.04], uv); });
  solid.block(x, z, 2.5, 0.3, yaw);
};
function bus(s: Site, x: number, z: number, yaw: number, number: number): void {
  const { m, L, R, signs, solid } = s, yellow = '#f2ab14', black = '#1d1e1f', y = R.floor(x, z), side = signs.add(620, 60, (c) => { c.fillStyle = yellow; c.fillRect(0, 0, 620, 60); line(c, say('SCHULBUS', 'SCHOOL BUS'), 270, 32, 48, 400, black); line(c, String(number), 560, 32, 48, 90, black); }), front = signs.add(300, 60, (c) => { c.fillStyle = yellow; c.fillRect(0, 0, 300, 60); line(c, say('SCHULBUS', 'SCHOOL BUS'), 150, 32, 46, 280, black); });
  m.put(x, y, z, yaw, () => { // drives to +z
    const w = 2.35, h = 2.2, l = 8, b = 0.62, body: [number, number][] = [[-w / 2, b], [-w / 2, b + 1.6], [-w / 2 + 0.1, b + 1.95], [-w / 2 + 0.38, b + h], [w / 2 - 0.38, b + h], [w / 2 - 0.1, b + 1.95], [w / 2, b + 1.6], [w / 2, b]];
    for (let i = 0; i < body.length - 1; i++) { const p = body[i]!, q = body[i + 1]!; m.quad(L.plain, i > 1 && i < 5 ? '#f6f2e6' : yellow, [p[0], p[1], -l / 2], [p[0], p[1], l / 2], [q[0], q[1], l / 2], [q[0], q[1], -l / 2]); }
    m.quad(L.plain, black, [-w / 2, b, -l / 2], [w / 2, b, -l / 2], [w / 2, b, l / 2], [-w / 2, b, l / 2]);
    for (const k of [1, -1]) { m.quad(L.plain, yellow, [-w / 2 * k, b, (l / 2) * k], [w / 2 * k, b, (l / 2) * k], [w / 2 * k, b + 1.6, (l / 2) * k], [-w / 2 * k, b + 1.6, (l / 2) * k]); m.quad(L.plain, yellow, [-w / 2 * k, b + 1.6, (l / 2) * k], [w / 2 * k, b + 1.6, (l / 2) * k], [(w / 2 - 0.38) * k, b + h, (l / 2) * k], [-(w / 2 - 0.38) * k, b + h, (l / 2) * k]); }
    for (const k of [-1, 1]) { // windows, black stripes, writing
      for (let i = 0; i < 9; i++) { const c = -3.45 + i * 0.84; m.box(L.solar, '#27343b', 0.03, 0.62, 0.7, k * (w / 2 + 0.005), b + 0.95, c); }
      for (const yy of [0.16, 0.42, 0.86]) m.box(L.plain, black, 0.03, 0.05, l - 0.04, k * (w / 2 + 0.012), b + yy, 0);
      const X = k * (w / 2 + 0.016); m.quad(signs.material, '#ffffff', [X, b + 0.5, k * 2.6], [X, b + 0.5, -k * 2.6], [X, b + 0.82, -k * 2.6], [X, b + 0.82, k * 2.6], side);
      for (const zz of [3.7, -2.5]) m.put(k * (w / 2 - 0.12), 0.48, zz + 0.9 * (zz > 0 ? 1 : 0), 0, () => { const g = new THREE.CylinderGeometry(0.48, 0.48, 0.28, 22).rotateZ(Math.PI / 2); m.add(L.plain, '#191a1b', g); m.add(L.metal, '#cfd2d4', new THREE.CylinderGeometry(0.24, 0.24, 0.3, 14).rotateZ(Math.PI / 2)); });
      m.pipe(L.plain, black, [[k * w / 2, b + 1.2, l / 2 - 0.1], [k * (w / 2 + 0.25), b + 1.35, l / 2 + 0.5]], 0.02, 5); m.box(L.plain, black, 0.05, 0.36, 0.2, k * (w / 2 + 0.26), b + 1.15, l / 2 + 0.52);
    }
    m.box(L.plain, yellow, 1.7, 0.72, 1.35, 0, b - 0.02, l / 2 + 0.62); m.box(L.plain, yellow, 1.5, 0.14, 1.1, 0, b + 0.7, l / 2 + 0.55); m.box(L.plain, black, 1.1, 0.42, 0.04, 0, b + 0.14, l / 2 + 1.31); m.box(L.plain, '#26292b', 2.3, 0.24, 0.16, 0, b - 0.12, l / 2 + 1.36); m.box(L.plain, '#26292b', 2.3, 0.24, 0.14, 0, b - 0.1, -l / 2 - 0.05);
    m.quad(L.solar, '#3a4a52', [-1.02, b + 0.88, l / 2 + 0.012], [1.02, b + 0.88, l / 2 + 0.012], [0.98, b + 1.62, l / 2 + 0.012], [-0.98, b + 1.62, l / 2 + 0.012]); m.quad(L.solar, '#3a4a52', [0.95, b + 0.9, -l / 2 - 0.012], [-0.95, b + 0.9, -l / 2 - 0.012], [-0.95, b + 1.55, -l / 2 - 0.012], [0.95, b + 1.55, -l / 2 - 0.012]);
    m.quad(signs.material, '#ffffff', [-0.75, b + 1.72, l / 2 + 0.014], [0.75, b + 1.72, l / 2 + 0.014], [0.75, b + 2.02, l / 2 + 0.014], [-0.75, b + 2.02, l / 2 + 0.014], front);
    for (const k of [-0.72, 0.72]) { m.ball(L.lamp, '#fdf6dd', 0.13, k, b + 0.38, l / 2 + 1.28, 10); m.ball(L.plain, '#c8322a', 0.1, k * 1.3, b + 1.86, l / 2 - 0.02, 8); m.box(L.plain, '#c8322a', 0.2, 0.3, 0.04, k * 1.35, b + 0.55, -l / 2 - 0.02); }
  });
  solid.block(x + Math.sin(yaw) * 0.6, z + Math.cos(yaw) * 0.6, 2.4, 9.6, yaw);
}
function car({ m, L, R, solid }: Site, x: number, z: number, yaw: number, color: string): void {
  const e = 1.4, slope = Math.atan2(R.land(x - Math.sin(yaw) * e, z - Math.cos(yaw) * e) - R.land(x + Math.sin(yaw) * e, z + Math.cos(yaw) * e), 2 * e);
  m.put(x, R.land(x, z) + 0.02, z, yaw, () => {
    const w = 1.74, body: Point[] = [[-2.1, 0.32], [-2.14, 0.62], [-2.02, 0.92], [-1.5, 0.98], [-0.98, 1.44], [0.42, 1.48], [1.06, 1.0], [1.98, 0.86], [2.14, 0.6], [2.1, 0.32]], n = body.length;
    for (let i = 0; i < n - 1; i++) { const p = body[i]!, q = body[i + 1]!, glass = i === 3 || i === 5, tuck = (y: number) => (y > 1.1 ? 0.18 : 0); m.quad(glass ? L.solar : L.metal, glass ? '#27343b' : color, [w / 2 - tuck(p[1]), p[1], p[0]], [-w / 2 + tuck(p[1]), p[1], p[0]], [-w / 2 + tuck(q[1]), q[1], q[0]], [w / 2 - tuck(q[1]), q[1], q[0]]); }
    for (const k of [-1, 1]) {
      const X = (y: number) => k * (w / 2 - (y > 1.1 ? 0.18 : 0)), side = (mm: THREE.Material, c: string, a: Point, b: Point, d: Point, f: Point, o = 0) => { const at = ([zz, y]: Point): V3 => [X(y) + k * o, y, zz], v = [a, b, d, f].map(at) as [V3, V3, V3, V3]; if (k > 0) m.quad(mm, c, v[1], v[0], v[3], v[2]); else m.quad(mm, c, ...v); };
      side(L.metal, color, [-2.1, 0.32], [2.1, 0.32], [2.14, 0.6], [-2.14, 0.62]); side(L.metal, color, [-2.14, 0.62], [2.14, 0.6], [1.98, 0.86], [-2.02, 0.92]); side(L.metal, color, [-2.02, 0.92], [1.98, 0.86], [1.06, 1.0], [-1.5, 0.98]); side(L.metal, color, [-1.5, 0.98], [1.06, 1.0], [0.42, 1.48], [-0.98, 1.44]);
      side(L.solar, '#27343b', [-1.24, 1.0], [-0.26, 1.02], [-0.26, 1.42], [-0.88, 1.4], 0.03); side(L.solar, '#27343b', [-0.18, 1.02], [0.86, 1.03], [0.36, 1.42], [-0.18, 1.42], 0.03);
      for (const zz of [-1.32, 1.32]) { m.put(k * (w / 2 - 0.08), 0.31, zz, 0, () => { m.add(L.plain, '#17181a', new THREE.CylinderGeometry(0.31, 0.31, 0.2, 20).rotateZ(Math.PI / 2)); m.add(L.metal, '#cfd3d6', new THREE.CylinderGeometry(0.19, 0.19, 0.22, 12).rotateZ(Math.PI / 2)); }); }
      m.box(L.lamp, '#fdf6dd', 0.3, 0.11, 0.05, k * 0.62, 0.62, 2.12); m.box(L.plain, '#b3241d', 0.3, 0.12, 0.05, k * 0.62, 0.68, -2.12);
    }
    m.box(L.plain, '#1b1d1e', w - 0.1, 0.14, 4.1, 0, 0.2, 0);
  }, 1, slope);
  solid.block(x, z, 1.8, 4.3, yaw);
}

/** Grey posts, planks and stones around lawns, the fences of the pitch and the tennis court, everything for sports */
export function sports(s: Site): void {
  const white = '#f2f3ee';
  // Small football pitch below the main building
  const C: Point = [-122.4, -104], T: Point = [0.978, -0.207], N: Point = [0.207, 0.978], p = (u: number, v: number): Point => [C[0] + T[0] * u + N[0] * v, C[1] + T[1] * u + N[1] * v];
  const rect = (at: typeof p, u: number, v: number, w: number) => strip(s, [at(-u, -v), at(u, -v), at(u, v), at(-u, v)], w, white, { closed: true });
  rect(p, 10.4, 15.6, 0.1); strip(s, [p(-10.4, 0), p(10.4, 0)], 0.1, white); strip(s, Array.from({ length: 24 }, (_, i) => p(Math.cos((i / 24) * 6.283) * 2.6, Math.sin((i / 24) * 6.283) * 2.6)), 0.1, white, { closed: true });
  for (const k of [-1, 1]) strip(s, [p(-4, 15.6 * k), p(-4, 11.6 * k), p(4, 11.6 * k), p(4, 15.6 * k)], 0.1, white);
  goal(s, ...p(0, -15.7), -0.21, 3.6, 1.9, 1.1); goal(s, ...p(0, 15.7), Math.PI - 0.21, 3.6, 1.9, 1.1);
  fence(s, [p(-9.5, 18), p(4.6, 18)], 1.1, '#2f6b52');
  // Large field with the running track
  const F: Point = [41, -112], tt: Point = [Math.sin(0.17), Math.cos(0.17)], nn: Point = [Math.cos(0.17), -Math.sin(0.17)], q = (u: number, v: number): Point => [F[0] + nn[0] * u + tt[0] * v, F[1] + nn[1] * u + tt[1] * v];
  rect(q, 27, 43, 0.14); strip(s, [q(-27, 0), q(27, 0)], 0.14, white); strip(s, Array.from({ length: 36 }, (_, i) => q(Math.cos((i / 36) * 6.283) * 7, Math.sin((i / 36) * 6.283) * 7)), 0.14, white, { closed: true });
  for (const k of [-1, 1]) { strip(s, [q(-12, 43 * k), q(-12, 31 * k), q(12, 31 * k), q(12, 43 * k)], 0.14, white); goal(s, ...q(0, 43.2 * k), k > 0 ? Math.PI + 0.17 : 0.17, 7.3, 2.44, 2); }
}
/** Lanes on the track with numbers, volleyball net, tennis court */
export function lanes(s: Site): void {
  const { m, L, R, solid } = s, track = PLAN.find((w) => w.kind === 'track');
  if (track) {
    const rings = PLAN.filter((w) => w.kind === 'track').map(ring), outer = rings.sort((p, q) => q.length - p.length)[0]!;
    for (const d of [-0.25, -1.45, -2.65, -3.85, -5.05]) strip(s, shiftRing(outer, d), 0.07, '#f1efe8', { closed: true, step: 3, lift: 0.02 });
  }
  // Beach volleyball
  const y0 = R.land(-4.5, -63.5), y1 = R.land(8, -70.5);
  m.post(L.metal, '#e0b63a', 0.06, 2.5, -4.5, y0, -63.5, 10); m.post(L.metal, '#e0b63a', 0.06, 2.5, 8, y1, -70.5, 10); solid.post(-4.5, -63.5, 0.15); solid.post(8, -70.5, 0.15);
  m.quad(L.net, '#ffffff', [-4.5, y0 + 1.45, -63.5], [8, y1 + 1.45, -70.5], [8, y1 + 2.35, -70.5], [-4.5, y0 + 2.35, -63.5], [0, 0, 14.3, 0.9]); m.beam(L.plain, '#f4f4f0', [-4.5, y0 + 2.36, -63.5], [8, y1 + 2.36, -70.5], 0.05);
  // Tennis and basketball
  const court = PLAN.find((w) => w.sport?.includes('tennis'));
  if (court) {
    const r = ring(court), c: Point = [r.reduce((t, p) => t + p[0], 0) / r.length, r.reduce((t, p) => t + p[1], 0) / r.length]; let best = 0, dir: Point = [1, 0];
    r.forEach((a, i) => { const b = r[(i + 1) % r.length]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > best) { best = l; dir = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; } });
    const p = (u: number, v: number): Point => [c[0] + dir[0] * u - dir[1] * v, c[1] + dir[1] * u + dir[0] * v], w = '#f1efe8';
    for (const v of [-5.5, -4.1, 4.1, 5.5]) strip(s, [p(-11.9, v), p(11.9, v)], 0.07, w); for (const u of [-11.9, 11.9]) strip(s, [p(u, -5.5), p(u, 5.5)], 0.07, w); for (const u of [-6.4, 6.4]) strip(s, [p(u, -4.1), p(u, 4.1)], 0.07, w); strip(s, [p(-6.4, 0), p(6.4, 0)], 0.07, w);
    const [a, b] = [p(0, -6.2), p(0, 6.2)], ya = R.land(...a), yb = R.land(...b);
    for (const [[x, z], y] of [[a, ya], [b, yb]] as const) { m.post(L.metal, '#3f5a4a', 0.05, 1.08, x, y, z, 8); solid.post(x, z, 0.1); }
    m.quad(L.net, '#23312a', [a[0], ya + 0.04, a[1]], [b[0], yb + 0.04, b[1]], [b[0], yb + 0.95, b[1]], [a[0], ya + 0.95, a[1]], [0, 0, 12.4, 0.95]); m.beam(L.plain, '#f4f4f0', [a[0], ya + 0.98, a[1]], [b[0], yb + 0.98, b[1]], 0.06); solid.fence([a, b]);
    const yaw = Math.atan2(dir[0], dir[1]); hoop(s, ...p(-14.4, 0), yaw, false); hoop(s, ...p(14.4, 0), yaw + Math.PI, false);
  }
}
const shiftRing = (ringOf: Point[], d: number): Point[] => { const off = miters(ringOf, true); return ringOf.map(([x, z], i) => [x + off[i]![0] * d, z + off[i]![1] * d]); };
