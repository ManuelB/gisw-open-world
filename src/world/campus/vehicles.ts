import * as THREE from 'three';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { say } from '../../i18n';
import { line, type Signs } from './facade';
import type { Looks } from './looks';
import type { Mold, V3 } from './mold';

/** Cross-section of a body: right half from the middle of the floor to the middle of the roof, as [x, y] */
interface Section { z: number; half: [x: number, y: number][] }
/** Skin over cross-sections, mirrored to the left, closed at both ends. Soft edges stay round, sharp ones stay sharp. */
function skin(sections: Section[], crease = 0.62): THREE.BufferGeometry {
  const rings = sections.map(({ z, half }) => [...half.map(([x, y]): V3 => [x, y, z]), ...half.slice(1, -1).reverse().map(([x, y]): V3 => [-x, y, z])]), p: number[] = [], tri = (a: V3, b: V3, c: V3) => p.push(...a, ...b, ...c), n = rings[0]!.length;
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < n; j++) { const a = rings[i]![j]!, b = rings[i]![(j + 1) % n]!, c = rings[i + 1]![(j + 1) % n]!, d = rings[i + 1]![j]!; tri(a, b, c); tri(a, c, d); }
  for (const [ring, front] of [[rings[0]!, false], [rings[rings.length - 1]!, true]] as const) for (let j = 1; j < n - 1; j++) if (front) tri(ring[0]!, ring[j]!, ring[j + 1]!); else tri(ring[0]!, ring[j + 1]!, ring[j]!);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals();
  return toCreasedNormals(g, crease);
}
const wheel = (m: Mold, L: Looks, x: number, y: number, z: number, r: number, w: number, k: number, rim: string, hub = r * 0.62): void => {
  m.add(L.plain, '#17181a', new THREE.CylinderGeometry(r, r, w, 18).rotateZ(Math.PI / 2).translate(x, y, z));
  m.add(L.metal, rim, new THREE.CylinderGeometry(hub, hub * 1.06, 0.02, 14).rotateZ((-k * Math.PI) / 2).translate(x + k * (w / 2 + 0.008), y, z));
  m.add(L.plain, '#3a3d40', new THREE.CylinderGeometry(hub * 0.3, hub * 0.3, 0.03, 8).rotateZ((-k * Math.PI) / 2).translate(x + k * (w / 2 + 0.014), y, z));
};

// ---------------------------------------------------------------- Cars
interface Shape { length: number; width: number; belt: number; roof: number; nose: number; tail: number; /** Cabin from behind to the front: foot of the rear window, roof, roof, foot of the windscreen */ cabin: [number, number, number, number]; r: number; axles: [number, number]; posts: number[] }
export type CarKind = 'sedan' | 'suv' | 'van';
const SHAPES: Record<CarKind, Shape> = {
  sedan: { length: 4.7, width: 1.82, belt: 0.95, roof: 1.45, nose: 0.74, tail: 0.98, cabin: [-1.95, -1.0, 0.3, 1.2], r: 0.33, axles: [-1.36, 1.42], posts: [-0.36] },
  suv: { length: 4.6, width: 1.88, belt: 1.08, roof: 1.7, nose: 0.96, tail: 1.08, cabin: [-2.2, -1.75, 0.3, 1.12], r: 0.37, axles: [-1.3, 1.4], posts: [-1.3, -0.36] },
  van: { length: 5.05, width: 1.96, belt: 1.06, roof: 1.76, nose: 0.9, tail: 1.06, cabin: [-2.45, -2.1, 0.55, 1.62], r: 0.35, axles: [-1.5, 1.6], posts: [-1.2, 0.1] },
};
const bodies = new Map<CarKind, { hull: THREE.BufferGeometry; cabin: THREE.BufferGeometry }>();
/** x and y on the side of the cabin: t = 0 at the belt, 1 at the edge of the roof */
const flank = (s: Shape, z: number, t: number): [number, number] => {
  const [a, b, c, d] = s.cabin, up = z < b ? (z - a) / (b - a) : z > c ? (d - z) / (d - c) : 1, w = s.width / 2 - 0.09, x = w - 0.17 * up * t, y = s.belt - 0.03 + (s.roof - 0.1 - s.belt + 0.03) * up * t;
  return [x, y];
};
function body(kind: CarKind): { hull: THREE.BufferGeometry; cabin: THREE.BufferGeometry } {
  const known = bodies.get(kind); if (known) return known;
  const s = SHAPES[kind], h = s.length / 2, w = s.width / 2, [a, b, c, d] = s.cabin;
  const hull = ([[-h, 0.8, s.tail - 0.24, 0.42], [-h + 0.05, 0.92, s.tail - 0.06, 0.32], [-h + 0.3, 0.98, s.tail, 0.24], [-h + 0.9, 1, s.belt, 0.21], [0, 1, s.belt, 0.21], [d - 0.05, 1, s.belt - 0.02, 0.21], [(d + h) / 2, 0.985, (s.belt + s.nose) / 2 + 0.03, 0.21], [h - 0.4, 0.95, s.nose + 0.02, 0.22], [h - 0.12, 0.86, s.nose - 0.07, 0.27], [h, 0.7, s.nose - 0.2, 0.38]] as const)
    .map(([z, wide, top, low]): Section => { const x = w * wide; return { z, half: [[0, low], [x * 0.86, low], [x * 0.975, low + 0.09], [x, low + (top - low) * 0.5], [x * 0.985, top - 0.13], [x * 0.93, top - 0.03], [x * 0.6, top + 0.012], [0, top + 0.03]] }; });
  const at = [a, a + (b - a) * 0.5, b, b + 0.25, (b + c) / 2, c - 0.2, c, c + (d - c) * 0.5, d];
  const cabin = at.map((z): Section => { const up = z < b ? (z - a) / (b - a) : z > c ? (d - z) / (d - c) : 1, [x0] = flank(s, z, 0), [x1, y1] = flank(s, z, 1), y0 = s.belt - 0.12, bow = z >= b && z <= c ? 0.03 : 0; return { z, half: [[0, y0], [x0, y0], [x0, Math.min(y1, s.belt - 0.03) + 0.001], [x1, y1 + 0.002], [x1 - 0.05 * up - 0.01, y1 + 0.055 * up + 0.004], [x1 - 0.2 * up - 0.02, y1 + 0.09 * up + 0.006], [0, y1 + 0.1 * up + bow * up + 0.008]] }; });
  const made = { hull: skin(hull), cabin: skin(cabin, 0.75) };
  bodies.set(kind, made); return made;
}
/** Car on wheels, its nose points to +z */
export function car(m: Mold, L: Looks, kind: CarKind, color: string): void {
  const s = SHAPES[kind], { hull, cabin } = body(kind), h = s.length / 2, w = s.width / 2, [a, b, c, d] = s.cabin, glass = '#1b242a', dark = '#1a1c1e';
  m.add(L.metal, color, hull); m.add(L.metal, color, cabin);
  for (const k of [-1, 1]) {
    // Side windows between the posts
    const P = (z: number, t: number): V3 => { const [x, y] = flank(s, z, t); return [k * (x + 0.012), y, z]; }, pane = (z0: number, z1: number, u0: number, u1: number) => { const q: [V3, V3, V3, V3] = [P(z0, 0.1), P(z1, 0.1), P(u1, 0.93), P(u0, 0.93)]; if (k > 0) m.quad(L.solar, glass, q[1], q[0], q[3], q[2]); else m.quad(L.solar, glass, ...q); };
    const cuts = [a + (b - a) * (kind === 'sedan' ? 0.42 : 0.6), ...s.posts, d - (d - c) * 0.3];
    for (let i = 0; i < cuts.length - 1; i++) { const z0 = cuts[i]! + 0.04, z1 = cuts[i + 1]! - 0.04; pane(z0, z1, i ? z0 : Math.max(z0, b + 0.02), i === cuts.length - 2 ? Math.min(z1, c + 0.03) : z1); }
    for (const z of s.axles) { m.add(L.plain, dark, new THREE.CylinderGeometry(s.r + 0.06, s.r + 0.06, 0.05, 18).rotateZ(Math.PI / 2).translate(k * (w - 0.018), s.r + 0.02, z)); wheel(m, L, k * (w - 0.1), s.r, z, s.r, 0.22, k, '#c4c8cb'); }
    m.box(L.plain, dark, 0.03, 0.09, s.axles[1] - s.axles[0] - 2 * s.r - 0.2, k * (w * 0.985), 0.2, (s.axles[0] + s.axles[1]) / 2);
    for (const z of [...s.posts.slice(-1), d - 0.3]) m.box(L.plain, dark, 0.012, 0.035, 0.15, k * (w * 0.99), s.belt - 0.19, z - 0.32);
    m.add(L.metal, color, new THREE.SphereGeometry(0.1, 8, 6).scale(0.75, 0.7, 1).translate(k * (w + 0.05), s.belt + 0.04, d - 0.36));
    // Lights
    m.put(k * w * 0.68, s.nose - 0.2, h - 0.1, k * 0.32, () => { m.box(L.lamp, '#f4f6f4', 0.36, 0.1, 0.12, 0, 0, 0); m.box(L.plain, dark, 0.38, 0.03, 0.12, 0, -0.03, 0); });
    m.put(k * w * 0.76, s.tail - 0.24, -h + 0.05, -k * 0.24, () => m.box(L.plain, '#a81c18', 0.3, 0.13, 0.1, 0, 0, 0));
  }
  // Windscreen, rear window, grille, plates
  // The panes follow the two halves of the slanted ends, a little above the skin
  const across = (z0: number, z1: number) => { const q = (z: number, k: number): V3 => { const [x, y] = flank(s, z, 1), up = z < b ? (z - a) / (b - a) : (d - z) / (d - c); return [k * (x - 0.1 * up - 0.05), y + 0.1 * up + 0.034, z]; }; m.quad(L.solar, glass, q(z1, -1), q(z1, 1), q(z0, 1), q(z0, -1)); };
  for (const [p, q] of [[c + (d - c) * 0.1, c + (d - c) * 0.5], [c + (d - c) * 0.5, d - (d - c) * 0.1], [a + (b - a) * 0.16, a + (b - a) * 0.5], [a + (b - a) * 0.5, b - (b - a) * 0.14]] as const) across(p, q);
  m.box(L.plain, dark, w * 0.95, 0.17, 0.05, 0, s.nose - 0.43, h - 0.045); m.box(L.plain, dark, w * 1.45, 0.08, 0.05, 0, 0.3, h - 0.09); m.box(L.plain, '#f1f2ee', 0.34, 0.15, 0.02, 0, s.tail - 0.42, -h - 0.012); m.box(L.plain, dark, w * 1.5, 0.13, 0.05, 0, 0.36, -h + 0.02); m.box(L.plain, dark, w * 1.1, 0.02, 0.02, 0, s.tail - 0.21, -h - 0.004);
}

// ---------------------------------------------------------------- School bus
const YELLOW = '#f5a800', BLACK = '#1b1c1e';
/** Writing that all buses share */
const writing = new WeakMap<Signs, { name: Uv; cap: Uv; stop: Uv }>();
type Uv = [number, number, number, number];
const words = (signs: Signs) => {
  let made = writing.get(signs);
  if (!made) writing.set(signs, (made = {
    name: signs.add(420, 56, (c) => { c.fillStyle = YELLOW; c.fillRect(0, 0, 420, 56); line(c, say('SCHULBUS', 'SCHOOL BUS'), 210, 30, 46, 400, BLACK); }),
    cap: signs.add(240, 50, (c) => { c.fillStyle = YELLOW; c.fillRect(0, 0, 240, 50); line(c, say('SCHULBUS', 'SCHOOL BUS'), 120, 27, 38, 226, BLACK); }),
    stop: signs.add(90, 90, (c) => { c.fillStyle = '#c4221c'; c.beginPath(); for (let i = 0; i < 8; i++) c.lineTo(45 + Math.cos((i + 0.5) * 0.7854) * 44, 45 + Math.sin((i + 0.5) * 0.7854) * 44); c.fill(); line(c, 'STOP', 45, 47, 29, 74, '#ffffff'); }),
  }));
  return made;
};
let shell: { body: THREE.BufferGeometry; roof: THREE.BufferGeometry; hood: THREE.BufferGeometry } | undefined;
/** American school bus with a bonnet, 10.7 m long. Its nose points to +z. */
export function schoolBus(m: Mold, L: Looks, signs: Signs, number: number): void {
  const back = -5.3, windscreen = 3.45, floor = 0.56, sill = 1.78, head = 2.42, W = 1.22, dark = '#232a2f', pane = '#3d4c55', { name, cap, stop } = words(signs), plate = signs.add(56, 48, (c) => { c.fillStyle = YELLOW; c.fillRect(0, 0, 56, 48); line(c, String(number), 28, 26, 42, 52, BLACK); });
  shell ??= (() => {
    const low = (z: number, k: number): Section => ({ z, half: [[0, floor], [(W - 0.05) * k, floor], [W * k, floor + 0.06], [W * k, 1.2], [W * k, head + 0.06], [0, head + 0.06]] });
    const top = (z: number, k: number, y: number): Section => ({ z, half: [[0, head], [W * k, head], [W * k, head + 0.06], [(W - 0.05) * k, head + (0.27) * y], [(W - 0.2) * k, head + 0.46 * y], [(W - 0.5) * k, head + 0.58 * y], [0, head + 0.65 * y]] });
    const nose = (z: number, x: number, y: number, r: number): Section => ({ z, half: [[0, 0.62], [x, 0.62], [x, y - r], [x - r * 0.35, y - r * 0.35], [x - r, y], [0, y + 0.05]] });
    return {
      body: skin([low(back, 0.955), low(back + 0.08, 0.99), low(back + 0.2, 1), low(windscreen - 0.12, 1), low(windscreen, 0.985)]), roof: skin([top(back - 0.01, 0.93, 0.72), top(back + 0.12, 0.98, 0.92), top(back + 0.45, 1, 1), top(windscreen - 0.35, 1, 1), top(windscreen + 0.12, 0.985, 0.94), top(windscreen + 0.26, 0.95, 0.74)]),
      hood: skin([nose(windscreen - 0.1, 0.98, 1.72, 0.2), nose(windscreen + 0.7, 0.94, 1.64, 0.2), nose(5, 0.86, 1.5, 0.2), nose(5.2, 0.8, 1.42, 0.2), nose(5.26, 0.74, 1.34, 0.18)]),
    };
  })();
  m.add(L.metal, YELLOW, shell.body); m.add(L.metal, '#f7f5ee', shell.roof); m.add(L.metal, YELLOW, shell.hood);
  for (const k of [-1, 1]) {
    const X = k * W, first = back + 0.45, wide = 0.665, n = 11;
    // Split windows in black frames
    m.box(L.plain, BLACK, 0.024, head - sill + 0.06, n * wide + 0.06, X, sill - 0.03, first + (n * wide) / 2);
    for (let i = 0; i < n; i++) for (const [y0, y1, tone] of [[sill + 0.02, sill + 0.29, pane], [sill + 0.33, head - 0.01, '#53656f']] as const) m.box(L.solar, tone, 0.036, y1 - y0, wide - 0.09, X, y0, first + (i + 0.5) * wide);
    // Black rails along the side, wheel arches, wheels
    for (const y of [0.86, 1.12, 1.66]) m.box(L.plain, BLACK, 0.045, 0.06, windscreen - back - 0.3, X, y, (windscreen + back) / 2);
    m.add(L.plain, BLACK, new THREE.CylinderGeometry(0.62, 0.62, 0.05, 22, 1, false).rotateZ(Math.PI / 2).translate(k * (W - 0.012), 0.52, -2.7)); m.box(L.plain, BLACK, 0.05, 0.6, 1.24, k * (W - 0.012), 0.3, -2.7);
    wheel(m, L, k * (W - 0.13), 0.5, -2.7, 0.5, 0.26, k, '#e8e6df', 0.27); wheel(m, L, k * (W - 0.45), 0.5, -2.7, 0.5, 0.24, k, '#e8e6df', 0.27);
    // Fender over the front wheel
    m.add(L.metal, YELLOW, new THREE.TorusGeometry(0.6, 0.13, 8, 16, Math.PI).scale(1, 1, 1.35).rotateY(Math.PI / 2).translate(k * 1.02, 0.55, 4.25));
    m.add(L.plain, BLACK, new THREE.CylinderGeometry(0.56, 0.56, 0.2, 20).rotateZ(Math.PI / 2).translate(k * 0.93, 0.55, 4.25)); wheel(m, L, k * 1.02, 0.5, 4.25, 0.5, 0.26, k, '#e8e6df', 0.27);
    // Name of the bus, reflectors, lights, mirrors on long arms
    const x = k * (W + 0.006);
    for (const [from, to, uv] of [[2.2, -2.2, name], [-3.3, -3.75, plate]] as const) { const a = k > 0 ? from : to, b = k > 0 ? to : from, z = from === 2.2 ? -0.6 : 0; m.quad(signs.material, '#ffffff', [x, 1.23, a + z], [x, 1.23, b + z], [x, 1.62, b + z], [x, 1.62, a + z], uv); }
    m.pipe(L.plain, BLACK, [[k * 0.95, 1.55, 4.7], [k * 1.2, 1.9, 5], [k * 1.32, 1.95, 4.95]], 0.018, 5); m.add(L.plain, BLACK, new THREE.SphereGeometry(0.15, 10, 8).scale(0.8, 1.1, 0.6).translate(k * 1.32, 1.86, 4.96));
    m.pipe(L.plain, BLACK, [[k * 1.18, 2.35, windscreen + 0.05], [k * 1.44, 2.3, windscreen + 0.42], [k * 1.44, 1.75, windscreen + 0.42], [k * 1.15, 1.7, windscreen + 0.05]], 0.018, 5); m.box(L.plain, BLACK, 0.2, 0.42, 0.07, k * 1.44, 1.82, windscreen + 0.42);
    for (const [z, turn] of [[windscreen + 0.3, 1], [back + 0.0, -1]] as const) for (const [px, tone] of [[0.98, '#c4221c'], [0.72, '#f09a1a']] as const) { m.put(k * px, 2.72, z, turn > 0 ? 0 : Math.PI, () => { m.add(L.plain, BLACK, new THREE.CylinderGeometry(0.115, 0.115, 0.1, 14).rotateX(Math.PI / 2)); m.add(L.plain, tone, new THREE.CylinderGeometry(0.09, 0.09, 0.02, 14).rotateX(Math.PI / 2).translate(0, 0, 0.055)); }); }
    m.add(L.lamp, '#f8f6ea', new THREE.CylinderGeometry(0.12, 0.12, 0.05, 14).rotateX(Math.PI / 2).translate(k * 0.62, 1.05, 5.27)); m.box(L.plain, '#f09a1a', 0.12, 0.1, 0.05, k * 0.62, 1.22, 5.22);
    m.put(k * 0.9, 1.3, back - 0.03, 0, () => { m.box(L.plain, '#b01c17', 0.2, 0.2, 0.04, 0, 0, 0); m.box(L.plain, '#f09a1a', 0.2, 0.14, 0.04, 0, -0.18, 0); });
  }
  // Windscreen in two halves, wipers, bonnet with grille, bumpers
  m.quad(L.plain, BLACK, [-1.14, 1.66, windscreen + 0.01], [1.14, 1.66, windscreen + 0.01], [1.12, 2.46, windscreen + 0.03], [-1.12, 2.46, windscreen + 0.03]);
  for (const k of [-1, 1]) { const q = (x: number, y: number): V3 => [k * x, y, windscreen + 0.02 + (y - 1.66) * 0.025]; const c: [V3, V3, V3, V3] = [q(0.04, 1.72), q(1.08, 1.72), q(1.06, 2.41), q(0.04, 2.41)]; if (k > 0) m.quad(L.solar, pane, ...c); else m.quad(L.solar, pane, c[1], c[0], c[3], c[2]); m.pipe(L.plain, BLACK, [[k * 0.5, 1.72, windscreen + 0.05], [k * 0.2, 2.15, windscreen + 0.06]], 0.012, 4); }
  m.box(L.plain, BLACK, 1.0, 0.5, 0.05, 0, 0.78, 5.24); for (let i = 0; i < 5; i++) m.box(L.metal, '#aab0b4', 0.94, 0.025, 0.02, 0, 0.84 + i * 0.09, 5.27);
  m.box(L.plain, BLACK, 2.3, 0.26, 0.18, 0, 0.46, 5.34); m.box(L.plain, BLACK, 2.34, 0.24, 0.16, 0, 0.5, back - 0.08);
  m.box(L.plain, dark, 1.8, 0.2, 9.6, 0, 0.4, -0.2);
  // Writing above the windscreen and at the back, emergency door
  m.box(L.metal, YELLOW, 1.24, 0.3, 0.06, 0, 2.58, windscreen + 0.27); m.quad(signs.material, '#ffffff', [-0.58, 2.61, windscreen + 0.302], [0.58, 2.61, windscreen + 0.302], [0.58, 2.85, windscreen + 0.302], [-0.58, 2.85, windscreen + 0.302], cap);
  m.box(L.metal, YELLOW, 1.24, 0.3, 0.06, 0, 2.52, back - 0.02); m.quad(signs.material, '#ffffff', [0.58, 2.55, back - 0.052], [-0.58, 2.55, back - 0.052], [-0.58, 2.79, back - 0.052], [0.58, 2.79, back - 0.052], cap);
  m.box(L.plain, BLACK, 0.98, 1.72, 0.03, 0, 0.72, back - 0.01); m.box(L.metal, YELLOW, 0.92, 1.66, 0.04, 0, 0.75, back - 0.015); m.box(L.solar, pane, 0.76, 0.5, 0.05, 0, 1.78, back - 0.016); m.box(L.solar, pane, 0.76, 0.42, 0.05, 0, 1.18, back - 0.016); for (const k of [-1, 1]) m.box(L.solar, pane, 0.42, 0.56, 0.04, k * 0.8, 1.76, back - 0.0);
  // Door on the right side of the bus, stop sign on the left
  m.box(L.plain, BLACK, 0.03, 1.74, 0.78, -W, 0.68, windscreen - 0.52); for (const dz of [-0.18, 0.18]) for (const [y, h] of [[0.82, 0.68], [1.6, 0.72]] as const) m.box(L.solar, pane, 0.045, h, 0.28, -W, y, windscreen - 0.52 + dz);
  m.quad(signs.material, '#ffffff', [W + 0.05, 1.2, windscreen - 0.65], [W + 0.05, 1.2, windscreen - 1.15], [W + 0.05, 1.7, windscreen - 1.15], [W + 0.05, 1.7, windscreen - 0.65], stop);
}
export const CAR_COLORS = ['#e9eaea', '#c3c7ca', '#8b9196', '#25282b', '#3a3f45', '#f2f2ef', '#1f3350', '#7a1f1d', '#2f4a6b', '#b5b9bb', '#4c5a4e', '#a62a22', '#15171a'];
