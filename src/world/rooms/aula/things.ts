import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { seeded } from '../../../games/questions';
import type { Builder } from '../../kit';
import { BAND, DECK, EAST, HALF, NOOK, NOOK_SHELF, NORTH, PIT, RAIL, SCREEN, STAGE, WEST } from './plan';
import { BLACK, GREY, NAVY, RED, YELLOW, type Materials } from './building';
import { cloth, frontal, metric, pipe, plate, print, rod, sideways, slab, soft, upright, type Print, type Works } from './form';
import type { Painted, Pictures, Slides } from './pictures';

const E = Math.PI / 2, W = -Math.PI / 2, N = Math.PI, S = 0;
type Geometry = THREE.BufferGeometry;
const put = (list: Geometry | Geometry[], x: number, y: number, z: number, yaw = 0): Geometry[] => (Array.isArray(list) ? list : [list]).map((g) => g.clone().rotateY(yaw).translate(x, y, z));

/** Bent wooden board with round corners. `bend` gives (z, y) along the board, `sag` how far the middle lies behind. */
function board(width: number, bend: (t: number) => [z: number, y: number], sag: number, thick: number): Geometry {
  const nx = 6, ny = 8, at = (i: number, k: number, side: number): THREE.Vector3 => {
    const u = (i / nx) * 2 - 1, t = 0.5 - 0.5 * Math.cos((k / ny) * Math.PI), [z, y] = bend(t), [z2, y2] = bend(Math.min(1, t + 0.01)), [z1, y1] = bend(Math.max(0, t - 0.01)), l = Math.hypot(z2 - z1, y2 - y1) || 1;
    const end = Math.max(0, Math.abs(t * 2 - 1) - 0.72) / 0.28, half = width / 2 - 0.05 * (1 - Math.sqrt(1 - end * end)), off = side * thick + sag * u * u;
    return new THREE.Vector3(u * half, y + ((z2 - z1) / l) * off, z - ((y2 - y1) / l) * off);
  };
  const p: number[] = [], quad = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3) => { for (const v of [a, b, c, a, c, d]) p.push(v.x, v.y, v.z); };
  for (let i = 0; i < nx; i++) for (let k = 0; k < ny; k++) { quad(at(i, k, 1), at(i, k + 1, 1), at(i + 1, k + 1, 1), at(i + 1, k, 1)); quad(at(i, k, 0), at(i + 1, k, 0), at(i + 1, k + 1, 0), at(i, k + 1, 0)); }
  for (let i = 0; i < nx; i++) { quad(at(i, 0, 0), at(i, 0, 1), at(i + 1, 0, 1), at(i + 1, 0, 0)); quad(at(i + 1, ny, 0), at(i + 1, ny, 1), at(i, ny, 1), at(i, ny, 0)); }
  for (let k = 0; k < ny; k++) { quad(at(0, k + 1, 0), at(0, k + 1, 1), at(0, k, 1), at(0, k, 0)); quad(at(nx, k, 0), at(nx, k, 1), at(nx, k + 1, 1), at(nx, k + 1, 0)); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals();
  return g;
}
/** The stacking chair of the hall: beech boards on a chrome frame. Looks towards +z. */
export function chair(): { wood: Geometry; frame: Geometry } {
  const seat = board(0.42, (t) => [-0.19 + t * 0.4, 0.445 + 0.02 * Math.cos(t * Math.PI) - (t > 0.8 ? (t - 0.8) ** 2 * 0.9 : 0)], -0.012, 0.014), back = board(0.4, (t) => [-0.2 - t * 0.09, 0.52 + t * 0.35], -0.03, 0.013);
  const wood = metric(mergeGeometries([seat, back]), 0.5), legs: Geometry[] = [];
  for (const s of [-1, 1]) { const x = s * 0.175; legs.push(pipe([[x * 1.16, 0, 0.21], [x, 0.415, 0.15], [x, 0.415, -0.16], [x * 1.16, 0, -0.26]], 0.0105, 6), pipe([[x * 0.8, 0.415, -0.15], [x * 0.8, 0.5, -0.215], [x * 0.8, 0.78, -0.285]], 0.0095, 5)); }
  legs.push(pipe([[-0.175, 0.4, 0.1], [0.175, 0.4, 0.1]], 0.009, 5));
  return { wood, frame: mergeGeometries(legs) };
}
/** Where the chairs stand: rows with an aisle, all looking at the stage. */
export const ROWS = [-1.7, -0.45, 0.8, 2.05], SEAT_X = [1.35, 2.02, 2.69, 3.36, 4.03, 4.7];

export function instances(group: THREE.Group, geometry: Geometry, material: THREE.Material, list: { x: number; y: number; z: number; yaw?: number; tilt?: number; size?: [number, number, number]; color?: THREE.ColorRepresentation }[], cast = true): THREE.InstancedMesh {
  if (!geometry.attributes.color) geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(geometry.attributes.position.count * 3).fill(1), 3));
  const mesh = new THREE.InstancedMesh(geometry, material, list.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), c = new THREE.Color();
  list.forEach((at, i) => { mesh.setMatrixAt(i, m.compose(new THREE.Vector3(at.x, at.y, at.z), q.setFromEuler(e.set(at.tilt ?? 0, at.yaw ?? 0, 0)), new THREE.Vector3(...(at.size ?? [1, 1, 1])))); if (at.color) mesh.setColorAt(i, c.set(at.color)); });
  mesh.castShadow = cast; mesh.receiveShadow = true; mesh.computeBoundingSphere();
  group.add(mesh);
  return mesh;
}

/** Feathery palm in a clay pot, like those beside the stage */
function palm(seed: number, height: number): { leaf: Geometry; stem: Geometry; pot: Geometry } {
  const r = seeded(seed), leaf: number[] = [], stems: Geometry[] = [];
  for (let f = 0; f < 15; f++) {
    const a = f * 2.4 + r() * 0.5, steep = 0.35 + (f / 15) * 0.95, l = height * (0.62 + r() * 0.3), pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 8; i++) { const t = i / 8, out = Math.sin(steep) * l * t * (0.75 + 0.35 * t), up = Math.cos(steep * 0.8) * l * t - 0.42 * l * t * t * steep; pts.push(new THREE.Vector3(Math.cos(a) * (0.04 + out), 0.34 + up, Math.sin(a) * (0.04 + out))); }
    stems.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 6, 0.007, 3).toNonIndexed());
    const side = new THREE.Vector3(-Math.sin(a), 0, Math.cos(a)), curve = new THREE.CatmullRomCurve3(pts);
    for (let i = 3; i < 19; i++) for (const s of [-1, 1]) {
      const t = i / 19, p = curve.getPoint(t), d = curve.getTangent(t), long = l * 0.3 * Math.sin(Math.min(1, t * 1.25) * Math.PI * 0.86 + 0.2), tip = p.clone().addScaledVector(side, s * long * 0.8).addScaledVector(d, long * 0.62); tip.y -= long * 0.3;
      const w = d.clone().multiplyScalar(0.02 + long * 0.028), mid = p.clone().lerp(tip, 0.45); mid.y += long * 0.05;
      for (const v of [p.clone().sub(w), mid.clone().add(w), mid.clone().sub(w), p.clone().sub(w), p.clone().add(w), mid.clone().add(w), mid.clone().sub(w), mid.clone().add(w), tip]) leaf.push(v.x, v.y, v.z);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(leaf, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((leaf.length / 3) * 2), 2)); g.computeVertexNormals();
  const pot = new THREE.LatheGeometry([[0, 0], [0.15, 0], [0.2, 0.3], [0.225, 0.3], [0.225, 0.36], [0.2, 0.36], [0.19, 0.32], [0, 0.32]].map(([x, y]) => new THREE.Vector2(x, y)), 18);
  return { leaf: g, stem: mergeGeometries(stems), pot };
}

export interface Extra { painted: THREE.Material; painted_: Painted; pictures: THREE.Material; pictures_: Pictures; slides: THREE.Material; slides_: Slides; glass: THREE.Material; leaf: THREE.Material }

export function furnish(b: Builder, w: Works, m: Materials, x: Extra): void {
  const wall = (kind: 'painted' | 'pictures' | 'slides', p: Print, wide: number, high: number, px: number, py: number, pz: number, yaw: number) => w.add(x[kind], print(plate(wide, high, px, py, pz, yaw), p), '#fff', false);
  const paint = (color: string, ...g: Geometry[]) => w.add(m.paint, g, color), gloss = (color: string, ...g: Geometry[]) => w.add(m.gloss, g, color), dull = (color: string, ...g: Geometry[]) => w.add(m.dull, g, color);
  const beech = (...g: Geometry[]) => w.add(m.beech, g.map((s) => metric(s, 0.9)));
  const P = x.painted_, Q = x.pictures_, R = x.slides_;

  // ---- Chairs
  const one = chair(), seats = ROWS.flatMap((z, row) => SEAT_X.flatMap((sx, i) => [-1, 1].map((s) => ({ x: sx * s, z: z + Math.sin(i * 7 + row * 3 + s) * 0.02, y: PIT, yaw: N + Math.sin(i * 13 + row * 5 + s) * 0.05 }))));
  const row = [0, 1, 2, 3].map((i) => ({ x: -3.4 + i * 0.68, y: STAGE, z: -8.55, yaw: Math.sin(i * 3) * 0.05 }));
  instances(b.group, one.wood, m.beech, [...seats, ...row]); instances(b.group, one.frame, m.metal, [...seats, ...row], false);
  for (const z of ROWS) for (const s of [-1, 1]) b.block(s * 3.02, z - 0.03, 3.8, 0.46);
  b.block(-2.38, -8.6, 2.5, 0.5);

  // ---- Grand piano, open towards the hall
  {
    const px = -6.7, pz = -7.35, yaw = 0.12, y = STAGE, parts: [string, Geometry[]][] = [];
    const curve = (k: number): [number, number][] => { const s = new THREE.Shape(); s.moveTo(-0.74 * k, 0.66); s.lineTo(-0.74 * k, -0.9 * k); s.bezierCurveTo(-0.74 * k, -1.24 * k, -0.2, -1.26 * k, -0.08, -0.95 * k); s.bezierCurveTo(0.06, -0.5, 0.74 * k, -0.5, 0.74 * k, 0.02); s.lineTo(0.74 * k, 0.66); return s.getPoints(9).map((p): [number, number] => [p.x, p.y]); };
    const lid = upright(curve(1.02).filter(([, z]) => z < 0.3).concat([[0.75, 0.24], [-0.75, 0.24]]), 0, 0.025, 0.006).translate(0.755, 0, 0).rotateZ(0.62).translate(-0.755, 0.99, 0);
    parts.push([BLACK, [upright(curve(1), 0.68, 0.97, 0.012), slab(-0.74, 0.74, 0.6, 0.7, 0.4, 0.86), slab(-0.74, -0.66, 0.6, 0.86, 0.5, 0.9), slab(0.66, 0.74, 0.6, 0.86, 0.5, 0.9), rod(0.01, 0.62, 0, 0, 0, 6).rotateZ(-0.18).translate(0.5, 0.96, -0.2), slab(-0.36, 0.36, 0.98, 1.24, 0.34, 0.36).rotateX(-0.06)]]);
    parts.push([BLACK, [[-0.6, 0.45], [0.6, 0.45], [-0.36, -0.86]].flatMap(([lx, lz]) => [rod(0.045, 0.62, lx, 0.08, lz, 10, 0.07), rod(0.035, 0.07, lx, 0, lz, 8)])]);
    parts.push([BLACK, [slab(-0.13, 0.13, 0.1, 0.16, 0.3, 0.42), rod(0.012, 0.5, -0.08, 0.15, 0.34, 6), rod(0.012, 0.5, 0.08, 0.15, 0.34, 6)]]);
    parts.push(['#c9973a', [upright(curve(0.94).map(([a, c]) => [a, Math.min(c, 0.3)]), 0.9, 0.978, 0), slab(-0.09, -0.04, 0.05, 0.065, 0.4, 0.52), slab(0.04, 0.09, 0.05, 0.065, 0.4, 0.52)]]);
    parts.push(['#f6f3ea', [slab(-0.64, 0.64, 0.7, 0.735, 0.68, 0.84)]]);
    parts.push(['#0e0e10', Array.from({ length: 52 }, (_, i) => i).filter((i) => ![2, 6].includes(i % 7) && i < 51).map((i) => slab(-0.633 + i * 0.0246, -0.62 + i * 0.0246, 0.735, 0.752, 0.68, 0.775))]);
    parts.push([BLACK, [soft(0.72, 0.09, 0.34, 0.03, 0, 0.4, 1.2), ...[[-0.3, 1.08], [0.3, 1.08], [-0.3, 1.32], [0.3, 1.32]].map(([lx, lz]) => rod(0.02, 0.42, lx, 0, lz, 8))]]);
    for (const [color, list] of parts) w.add(m.gloss, put(list, px, y, pz, yaw), color);
    dull('#17171a', ...put([lid], px, y, pz, yaw)); // polished, the sun would turn it into gold
    b.block(px, pz - 0.15, 1.6, 2.1); b.block(px + 0.12, pz + 1.2, 0.8, 0.45);
  }

  // ---- Lectern with a microphone
  {
    const at = (g: Geometry[]) => put(g, 1.35, STAGE, -6.75);
    beech(...at([frontal([[-0.2, 0.05], [0.2, 0.05], [0.24, 1], [-0.24, 1]], -0.16, 0.16, 0.01)]));
    gloss(BLACK, ...at([soft(0.62, 0.05, 0.5, 0.02, 0, 0, 0), pipe([[0.12, 1.12, -0.06], [0.13, 1.32, -0.02], [0.08, 1.42, -0.12]], 0.008, 6), rod(0.02, 0.07, 0, 0, 0, 8).rotateX(-1.1).translate(0.08, 1.41, -0.1)]));
    beech(...at([sideways([[0.27, 0.98], [0.27, 1.2], [-0.27, 1.02], [-0.27, 0.98]], -0.36, 0.36, 0.01)]));
    w.add(x.pictures, print(plate(0.7, 0.2, 1.35, STAGE + 1.09, -6.75 + 0.276, 0), Q.lectern), '#fff', false);
    dull('#f7f5ef', ...at([slab(-0.11, 0.1, 0, 0.004, -0.15, 0.14).rotateX(0.32).translate(0, 1.115, 0)]));
    b.block(1.35, -6.75, 0.66, 0.5);
  }
  // ---- Projector screen on three legs
  {
    const { x: sx, z: sz } = SCREEN;
    w.add(x.slides, print(plate(2.1, 1.5, sx, STAGE + 1.5, sz + 0.022, S), R.slide), '#fff', false);
    dull('#101114', slab(sx - 1.1, sx + 1.1, STAGE + 0.7, STAGE + 2.3, sz - 0.01, sz + 0.02)); gloss('#d9dadd', slab(sx - 1.12, sx + 1.12, STAGE + 2.29, STAGE + 2.36, sz - 0.04, sz + 0.04));
    w.add(m.metal, [rod(0.017, 2.32, sx, STAGE + 0.05, sz - 0.03, 8), ...[0.3, 2.4, 4.5].map((a) => pipe([[sx, STAGE + 0.55, sz - 0.03], [sx + Math.cos(a) * 0.5, STAGE + 0.02, sz - 0.03 + Math.sin(a) * 0.35]], 0.011, 6))]);
    b.block(sx, sz, 2.2, 0.4);
  }
  // ---- Loudspeakers on stands
  for (const [sx, sz, yaw] of [[-8.9, -6.15, 0.35], [8.15, -6.25, -0.35]]) {
    gloss('#1c1d20', ...put([soft(0.36, 0.62, 0.34, 0.03, 0, 1.25, 0), rod(0.018, 0.95, 0, 0.3, 0, 8), ...[0.5, 2.6, 4.7].map((a) => pipe([[0, 0.6, 0], [Math.cos(a) * 0.4, 0.02, Math.sin(a) * 0.4]], 0.011, 6))], sx, STAGE, sz, yaw));
    dull('#0a0a0b', ...put([rod(0.13, 0.01, 0, 0, 0, 20).rotateX(E).translate(0, 1.45, 0.172), slab(-0.12, 0.12, 1.65, 1.79, 0.165, 0.178)], sx, STAGE, sz, yaw)); dull('#4b4d52', ...put([rod(0.05, 0.012, 0, 0, 0, 12).rotateX(E).translate(0, 1.45, 0.176)], sx, STAGE, sz, yaw));
    b.block(sx, sz, 0.45, 0.45);
  }
  // ---- Flags
  [Q.european, Q.german, Q.american].forEach((flag, i) => {
    const fx = -5.45 + i * 0.62, fz = -8.95;
    beech(rod(0.018, 2.1, fx, STAGE + 0.05, fz, 8)); w.add(m.metal, [rod(0.15, 0.05, fx, STAGE, fz, 16, 0.13)]); w.add(m.metal, new THREE.SphereGeometry(0.03, 10, 8).translate(fx, STAGE + 2.17, fz));
    const g = cloth(0.36, STAGE + 0.72, STAGE + 2.08, 3, 0.05, fx + 0.14, fz + 0.04); w.add(x.pictures, print(g, flag), '#fff', false);
  });
  b.block(-4.8, -9, 1.7, 0.3);
  // ---- Scenery behind the curtain: a castle, a sun and a cloud on sticks wait for the next play
  {
    const z = NORTH - 0.22, g = print(plate(2.1, 1.7, -4.4, STAGE + 0.86, z + 0.09, S).rotateX(0), Q.castle); w.add(x.pictures, g, '#fff', false);
    dull('#5a5470', slab(-5.45, -3.35, STAGE, STAGE + 1.71, z, z + 0.08), ...[-5.3, -4.72, -4.08, -3.5].map((a) => slab(a - 0.17, a + 0.17, STAGE + 1.7, STAGE + 1.95, z, z + 0.08)));
    const rays = Array.from({ length: 28 }, (_, i): [number, number] => { const a = (i / 28) * Math.PI * 2, r = i % 2 ? 0.4 : i % 4 ? 0.52 : 0.6; return [Math.cos(a) * r, Math.sin(a) * r]; }), lean = (g: Geometry, dz: number) => g.translate(0, 0, dz).rotateX(-0.12).translate(-6.9, STAGE + 0.6, z);
    dull('#e2701d', lean(frontal(rays, 0, 0.03, 0), 0)); dull('#ffc52e', lean(rod(0.34, 0.03, 0, 0, 0, 28).rotateX(E), 0.03));
    dull('#2b2116', ...[-0.12, 0.12].map((ex) => lean(rod(0.032, 0.01, 0, 0, 0, 10).rotateX(E).translate(ex, 0.07, 0), 0.06)), lean(new THREE.TorusGeometry(0.17, 0.018, 5, 14, Math.PI * 0.8).rotateZ(Math.PI * 1.1).translate(0, 0.02, 0), 0.062));
    b.block(-4.4, NORTH + 0.05, 2.2, 0.3);
  }

  // ---- Wall graphics
  wall('painted', P.K, 1.9, 1.9, WEST + 0.165, 0.95, 10.15, E); wall('painted', P.C, 1.75, 1.75, WEST + 0.165, 1.35, 8.1, E);
  wall('painted', P.chain, 3.6, 0.86, -11.3, 1.25, NORTH - 0.335, S);
  for (const [n, nx] of [['6', -8.9], ['7', -4.6], ['8', 2.2], ['9', 8.9]] as const) wall('painted', P[n], 0.62, 0.85, nx, 5.8, -HALF.z + 0.015, S);
  for (const [n, nz] of [['10', -6.5], ['11', 0.5], ['12', 7.5]] as const) wall('painted', P[n], 1.02, 0.85, HALF.x - 0.015, 5.8, nz, W);
  wall('painted', P.library, 2.4, 0.43, -HALF.x + 0.015, 6.155, -3, E);
  // The N of the natural sciences on a red and white field, with two signs
  {
    const nx = EAST + 0.34, field = (z0: number, z1: number, y0: number, y1: number, color: string) => dull(color, plate(z1 - z0, y1 - y0, nx, (y0 + y1) / 2, (z0 + z1) / 2, W));
    field(8.7, 13.6, 1.62, BAND, RED); field(8.7, 9.2, 0, 1.62, RED); field(13.25, 13.6, 0, 1.62, NAVY); field(9.2, 11.1, 0, 0.5, NAVY);
    wall('painted', P.N, 0.86, 0.86, nx - 0.01, 2.05, 10, W); wall('painted', P.flask, 0.8, 0.8, nx - 0.01, 1.5, 14.15, W); wall('painted', P.cell, 1, 1, nx - 0.01, 1.06, 10.05, W);
  }
  // Door to the upper school, the same as on its other side
  {
    const nx = EAST + 0.33, z = 12.17;
    dull(BLACK, slab(nx - 0.08, nx, 0, 2.42, z - 1.07, z + 1.07));
    for (const s of [-1, 1]) {
      paint('#c9652a', slab(nx - 0.12, nx - 0.07, 0.03, 2.29, z + s * 0.49 - 0.47, z + s * 0.49 + 0.47)); dull(BLACK, slab(nx - 0.13, nx - 0.11, 0.86, 2.1, z + s * 0.52 - 0.21, z + s * 0.52 + 0.21)); dull('#cfe0dc', slab(nx - 0.135, nx - 0.12, 0.89, 2.07, z + s * 0.52 - 0.18, z + s * 0.52 + 0.18));
      w.add(m.metal, slab(nx - 0.13, nx - 0.11, 0.05, 0.25, z + s * 0.49 - 0.46, z + s * 0.49 + 0.46)); w.add(m.metal, pipe([[nx - 0.12, 0.98, z + s * 0.12], [nx - 0.2, 0.98, z + s * 0.12], [nx - 0.2, 0.98, z + s * 0.86], [nx - 0.12, 0.98, z + s * 0.86]], 0.016, 6));
    }
    dull('#30363b', slab(EAST - 1.3, nx, 0.001, 0.012, z - 1.2, z + 1.2));
  }
  // Banner and vents on the parapet over the stage
  wall('pictures', Q.banner, 5.2, 1.45, 1.35, 3.42, NORTH + 0.175, S); dull('#d8d5cc', slab(-1.28, 3.98, 2.67, 4.17, NORTH + 0.15, NORTH + 0.17));
  for (const vx of [-11, -5.2, 7.2]) wall('pictures', Q.vent, 0.8, 0.4, vx, 3.2, NORTH + 0.156, S);
  for (const vz of [-2, 2]) wall('pictures', Q.vent, 0.8, 0.4, WEST + 0.156, 3.2, vz, E);
  for (const vz of [5.5, 11.5]) wall('pictures', Q.vent, 0.8, 0.4, EAST - 0.156, 3.2, vz, W);

  // ---- Display case with an orange frame: what the art and science classes have made
  const showcase = (x0: number, x1: number, y0: number, y1: number, depth: number, yaw: number, cx: number, cz: number, seed: number) => {
    const l = x1 - x0, h = y1 - y0, r = seeded(seed), at = (g: Geometry[]) => put(g, cx, y0, cz, yaw), bays = Math.round(l / 1.1);
    paint('#e2701d', ...at([slab(-l / 2, l / 2, 0, 0.06, 0, depth), slab(-l / 2, l / 2, h - 0.06, h, 0, depth), ...Array.from({ length: bays + 1 }, (_, i) => slab(-l / 2 + (i * (l - 0.06)) / bays, -l / 2 + 0.06 + (i * (l - 0.06)) / bays, 0, h, 0, depth))]));
    dull('#f3efe4', ...at([slab(-l / 2, l / 2, 0, h, 0, 0.02)])); w.add(m.glow, at([slab(-l / 2 + 0.1, l / 2 - 0.1, h - 0.085, h - 0.06, depth * 0.5, depth * 0.5 + 0.05)]), new THREE.Color(2.4, 2.3, 2), false);
    w.add(x.glass, at([plate(l - 0.05, h - 0.1, 0, h / 2, depth - 0.015)]), '#fff', false);
    const shelves = Math.max(2, Math.round(h / 0.42)), colors = [RED, YELLOW, '#2f78b8', '#1f9a3c', '#f4f1ea', '#e2622a', '#7a4b8c'];
    for (let k = 0; k < shelves; k++) {
      const y = 0.06 + ((h - 0.12) * k) / shelves; if (k) dull('#e9e4d6', ...at([slab(-l / 2 + 0.05, l / 2 - 0.05, y - 0.015, y, 0.02, depth - 0.05)]));
      for (let i = 0; i < l / 0.34 - 1; i++) {
        const ox = -l / 2 + 0.26 + i * 0.34, s = 0.07 + r() * 0.05, kind = Math.floor(r() * 5), z = depth * 0.45;
        if (Math.abs((((ox + l / 2) / ((l - 0.06) / bays)) % 1) - 0.0) < 0.12) continue;
        const thing = kind === 0 ? new THREE.SphereGeometry(s, 10, 7).translate(ox, y + s, z) : kind === 1 ? new THREE.ConeGeometry(s, s * 2.6, 12).translate(ox, y + s * 1.3, z) : kind === 2 ? slab(-s, s, 0, s * 1.8, -s, s).rotateY(r()).translate(ox, y, z) : kind === 3 ? new THREE.TorusGeometry(s, s * 0.34, 6, 12).rotateY(r()).translate(ox, y + s * 1.34, z) : new THREE.LatheGeometry([[0, 0], [0.5, 0], [0.9, 0.5], [0.95, 1], [0.45, 1.7], [0.6, 2.1], [0, 2.1]].map(([a, c]) => new THREE.Vector2(a * s, c * s)), 9).translate(ox, y, z);
        w.add(m.paint, at([thing]), colors[Math.floor(r() * colors.length)], false);
      }
    }
  };
  showcase(0, 4.6, 0.55, 2.3, 0.34, W, EAST + 0.34, 5.9, 3); b.block(EAST, 5.9, 0.3, 4.6);
  showcase(0, 2.4, STAGE + 0.5, STAGE + 2.2, 0.4, S, 9.5, NORTH - 0.32, 8);
  b.block(9.5, NORTH, 2.4, 0.4);

  // ---- Entrance: glass door with a red frame, tree on yellow, notice board, posters
  {
    const z = HALF.z + 0.29;
    paint(RED, slab(-1.15, -1.02, 0, 2.4, z - 0.12, z), slab(1.02, 1.15, 0, 2.4, z - 0.12, z), slab(-1.15, 1.15, 2.3, 2.42, z - 0.12, z), slab(-0.045, 0.045, 0, 2.3, z - 0.1, z));
    for (const s of [-1, 1]) { paint(RED, slab(s > 0 ? 0.045 : -1.02, s > 0 ? 1.02 : -0.045, 0, 0.22, z - 0.08, z - 0.02), slab(s > 0 ? 0.045 : -1.02, s > 0 ? 1.02 : -0.045, 2.18, 2.3, z - 0.08, z - 0.02)); w.add(m.metal, pipe([[s * 0.14, 0.95, z - 0.06], [s * 0.14, 0.95, z - 0.15], [s * 0.14, 1.35, z - 0.15], [s * 0.14, 1.35, z - 0.06]], 0.014, 6)); }
    wall('slides', { ...R.sky, u1: R.sky.u0 + 0.12 }, 1.95, 1.98, 0, 1.2, z - 0.03, N);
    dull('#2b2c30', slab(-1.6, 1.6, 0.001, 0.014, HALF.z - 1.45, HALF.z + 0.2));
    beech(slab(-7.75, -4.05, 0.42, 2.38, z - 0.05, z)); wall('pictures', Q.tree, 3.5, 1.8, -5.9, 1.4, z - 0.055, N);
    beech(slab(3.4, 6.1, 0.72, 2.28, z - 0.045, z)); wall('pictures', Q.notes, 2.56, 1.42, 4.75, 1.5, z - 0.05, N);
    [Q.poster1, Q.poster2, Q.poster3].forEach((p, i) => { gloss('#22252b', slab(7.3 + i * 1.35, 8.3 + i * 1.35, 0.78, 2.16, z - 0.03, z)); wall('pictures', p, 0.92, 1.29, 7.8 + i * 1.35, 1.47, z - 0.035, N); });
    // Benches under the pictures
    for (const [bx, l] of [[-5.9, 3.2], [-11, 2.6], [8.9, 3.2]]) { beech(soft(l, 0.06, 0.42, 0.02, bx, 0.4, z - 0.34)); dull(NAVY, soft(l - 0.1, 0.05, 0.36, 0.02, bx, 0.455, z - 0.34)); w.add(m.metal, [-1, 1].map((s) => pipe([[bx + s * (l / 2 - 0.2), 0, z - 0.5], [bx + s * (l / 2 - 0.2), 0.4, z - 0.5], [bx + s * (l / 2 - 0.2), 0.4, z - 0.18], [bx + s * (l / 2 - 0.2), 0, z - 0.18]], 0.016, 6))); b.block(bx, HALF.z - 0.05, l, 0.6); }
    // Lockers left of the tree
    for (let i = 0; i < 5; i++) { const lx = -12.1 + i * 0.44 - 0.02; paint(i % 2 ? RED : '#a91a17', slab(lx - 0.21, lx + 0.21, 0.95, 2.35, z - 0.04, z)); dull('#5c0f0d', slab(lx - 0.1, lx + 0.1, 2.12, 2.14, z - 0.045, z - 0.039), slab(lx - 0.1, lx + 0.1, 2.06, 2.08, z - 0.045, z - 0.039)); }
  }

  // ---- Upper floor: doors, lockers and pictures along the classrooms
  const door = (dx: number, dz: number, yaw: number, color: string) => {
    const at = (g: Geometry[]) => put(g, dx, DECK, dz, yaw);
    dull('#4a4c50', ...at([slab(-0.53, -0.46, 0, 2.08, 0, 0.07), slab(0.46, 0.53, 0, 2.08, 0, 0.07), slab(-0.53, 0.53, 2.02, 2.09, 0, 0.07)])); paint(color, ...at([slab(-0.46, 0.46, 0, 2.02, 0, 0.035)]));
    w.add(m.glow, at([slab(0.14, 0.32, 1.05, 1.75, 0.02, 0.038)]), '#cfe0e4', false); w.add(m.metal, at([pipe([[-0.36, 1, 0.03], [-0.36, 1, 0.08], [-0.24, 1, 0.08]], 0.011, 6)]));
  };
  for (const [dx, color] of [[-10.6, YELLOW], [-8.2, YELLOW], [-4.4, GREY], [-2, YELLOW], [1.8, GREY], [4.2, YELLOW], [8, YELLOW], [10.4, GREY]] as const) door(dx, -HALF.z, S, color);
  for (const [dz, color] of [[-7.9, YELLOW], [-5.1, GREY], [-0.9, YELLOW], [1.9, YELLOW], [6.1, GREY], [8.9, YELLOW]] as const) door(HALF.x, dz, W, color);
  const lockers = (lx: number, lz: number, yaw: number, n: number) => { for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * 0.42; paint(i % 2 ? RED : '#ad1b18', ...put([slab(o - 0.2, o + 0.2, 0.08, 1.72, 0, 0.3)], lx, DECK, lz, yaw)); dull('#5c0f0d', ...put([slab(o - 0.1, o + 0.1, 1.5, 1.52, 0.3, 0.304), slab(o - 0.1, o + 0.1, 1.44, 1.46, 0.3, 0.304)], lx, DECK, lz, yaw)); } dull('#2c2d30', ...put([slab(-n * 0.21, n * 0.21, 0, 0.08, 0.02, 0.28)], lx, DECK, lz, yaw)); };
  lockers(-6.3, -HALF.z, S, 6); lockers(6.1, -HALF.z, S, 6); lockers(HALF.x, -3, W, 5); lockers(HALF.x, 4, W, 6);
  b.block(-6.3, -HALF.z + 0.1, 2.5, 0.4); b.block(6.1, -HALF.z + 0.1, 2.5, 0.4); b.block(HALF.x - 0.1, -3, 0.4, 2.1); b.block(HALF.x - 0.1, 4, 0.4, 2.5);
  for (const [px, p] of [[-0.5, Q.poster1], [0.5, Q.poster3], [12.4, Q.poster2]] as const) { gloss('#22252b', slab(px - 0.4, px + 0.4, DECK + 0.72, DECK + 1.8, -HALF.z, -HALF.z + 0.03)); wall('pictures', p, 0.72, 1, px, DECK + 1.26, -HALF.z + 0.035, S); }
  wall('pictures', Q.notes, 1.9, 1.05, HALF.x - 0.03, DECK + 1.25, 11.3, W);

  // ---- Library: shelves along the wall and three free-standing ones, books one by one
  const books: Parameters<typeof instances>[3] = [], r = seeded(77), tones = ['#b03a2e', '#2e6da4', '#e2b93b', '#3b7d4f', '#f0ece0', '#7a4b8c', '#d87a2c', '#31434f', '#5fa8b0', '#8a2c4a', '#c9c2ae'];
  const shelf = (cx: number, cz: number, yaw: number, l: number, rows: number, both: boolean, gap = -1) => {
    const h = rows * 0.36 + 0.12, d = 0.27, at = (g: Geometry[]) => put(g, cx, DECK, cz, yaw), n = Math.round(l / 0.95), c = Math.cos(yaw), s = Math.sin(yaw);
    const sides = Array.from({ length: n + 1 }, (_, i) => slab(-l / 2 + (i * (l - 0.03)) / n, -l / 2 + 0.03 + (i * (l - 0.03)) / n, 0, h, both ? -d : 0, d));
    dull('#e6e1d5', ...at([...sides, ...Array.from({ length: rows + 1 }, (_, k) => slab(-l / 2, l / 2, 0.07 + k * 0.36, 0.095 + k * 0.36, both ? -d : 0, d)), slab(-l / 2, l / 2, 0, h, both ? -0.01 : 0, both ? 0.01 : 0.015)]));
    for (const side of both ? [1, -1] : [1]) for (let k = 0; k < rows; k++) for (let i = 0; i < n; i++) {
      if (k === 3 && i === gap) continue; // here sits the duck
      let u = -l / 2 + (i * (l - 0.03)) / n + 0.045; const end = u + (l - 0.03) / n - 0.07, full = u + (end - u) * (0.55 + r() * 0.45);
      while (u < full) { const t = 0.022 + r() * 0.026, bh = 0.2 + r() * 0.1, bd = 0.16 + r() * 0.05, z = side * (d - 0.02 - bd / 2 - r() * 0.02), px = u + t / 2; books.push({ x: cx + px * c + z * s, y: DECK + 0.095 + k * 0.36 + bh / 2, z: cz - px * s + z * c, yaw, size: [t, bh, bd], color: tones[Math.floor(r() * tones.length)] }); u += t + 0.002; }
    }
    b.block(cx, cz, Math.abs(c) * l + Math.abs(s) * d * 2, Math.abs(s) * l + Math.abs(c) * d * 2);
  };
  shelf(-HALF.x, -4.2, E, 13.3, 5, false); shelf(-HALF.x, 7.4, E, 4.6, 5, false, 0);
  for (const z of [-7.4, -4.2, -1]) shelf(-15.9, z, S, 2.1, 3, true);
  shelf(NOOK_SHELF.x, NOOK_SHELF.z, S, 1.16, 5, true); // hides the reading nook, one can walk round it
  const spine = new THREE.BoxGeometry(1, 1, 1); spine.setIndex([...spine.index!.array].filter((_, i) => i < 18 || i >= 24)); // nobody sees them from below
  instances(b.group, spine, m.dull, books, false);
  wall('slides', R.reading, EAST - NOOK, 2.05, (EAST + NOOK) / 2, (RAIL + 6.35) / 2, HALF.z + 0.16, N);
  wall('slides', R.sky, 24, 0.62, -HALF.x + 0.02, 5.62, 0, E);
  for (let i = 0; i < 23; i++) gloss('#1f2226', slab(-0.012, 0.012, -0.36, 0.36, -0.025, 0.025).rotateX(0.62).translate(-HALF.x + 0.035, 5.62, -11.5 + i * 1.05));
  for (const y of [5.29, 5.93]) gloss('#1f2226', slab(-HALF.x + 0.01, -HALF.x + 0.06, y, y + 0.04, -12.05, 12.05));
  // Reading corner between the shelves
  for (const [bx, bz, color] of [[-15.2, 2.6, RED], [-16.3, 3.4, '#2f78b8'], [-14.7, 3.9, YELLOW]] as const) { const g = new THREE.SphereGeometry(0.5, 20, 14); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setY(i, y < 0 ? y * 0.55 : y * 0.8); } g.computeVertexNormals(); w.add(m.dull, g.translate(bx, DECK + 0.27, bz), color); b.block(bx, bz, 0.85, 0.85); }

  // ---- Reading nook above the stairs: black sofa, carpet
  {
    const sx = -17.35, sz = 13.1, at = (g: Geometry[]) => put(g, sx, DECK, sz, E);
    w.add(m.gloss, at([soft(1.9, 0.26, 0.8, 0.05, 0, 0.14, 0), soft(1.9, 0.5, 0.2, 0.07, 0, 0.32, -0.32), soft(0.2, 0.34, 0.8, 0.07, -0.86, 0.3, 0), soft(0.2, 0.34, 0.8, 0.07, 0.86, 0.3, 0), soft(0.74, 0.14, 0.62, 0.05, -0.38, 0.38, 0.06), soft(0.74, 0.14, 0.62, 0.05, 0.38, 0.38, 0.06)]), '#232326');
    b.block(sx, sz, 0.85, 1.95);
  }

  // ---- Palms and other green
  const palms = [palm(4, 1.75), palm(9, 1.35)];
  const plants: [number, number, number, number][] = [[-9.05, STAGE, -8.75, 0], [9.2, PIT + 0.33, -3.75, 0], [8.95, PIT + 0.33, -4.9, 1], [10.3, PIT + 0.33, -3.55, 1], [-12.4, 0, 12.7, 0], [12.5, 0, 14.3, 0], [-13.9, DECK, -14.2, 1], [14.2, DECK, -14.2, 0]];
  for (const [px, py, pz, kind] of plants) { const { leaf, stem, pot } = palms[kind], turn = px * 3.1; w.add(x.leaf, put(leaf, px, py, pz, turn), kind ? '#5d9a3e' : '#4b8a38'); w.add(m.dull, put(stem, px, py, pz, turn), '#7f9a45', false); w.add(m.dull, put(pot, px, py, pz), '#b5623c'); if (py !== PIT + 0.33) b.block(px, pz, 0.42, 0.42); }

  // A ring of coloured dots on the carpet: a place for each child of a class to stand
  for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; w.add(m.dull, new THREE.CircleGeometry(0.17, 20).rotateX(-E).translate(-9 + Math.cos(a) * 2.5, PIT + 0.006, 0.4 + Math.sin(a) * 2.5), [RED, YELLOW, '#2f78b8'][i % 3], false); }
}

/** A swarm of folded paper birds that crosses the hall in a long wave. They sway a little. */
export function birds(b: Builder): (seconds: number) => void {
  const g = new THREE.BufferGeometry(), nose = [0, 0, 0.62], tail = [0, 0.1, -0.55], left = [-0.72, 0.42, -0.2], right = [0.72, 0.42, -0.2], keel = [0, -0.2, -0.05], fin = [0, 0.34, -0.72];
  g.setAttribute('position', new THREE.Float32BufferAttribute([nose, left, tail, nose, tail, right, nose, tail, keel, tail, fin, keel].flat(), 3)); g.computeVertexNormals();
  const time = { value: 0 }, material = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.75, flatShading: true });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.time = time;
    shader.vertexShader = `uniform float time;\n${shader.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>
      float own = instanceMatrix[3].x * 3.1 + instanceMatrix[3].z * 5.7;
      transformed.y += abs(position.x) * 0.35 * sin(time * 1.6 + own);
      transformed.xz = mat2(cos(0.3 * sin(time * 0.5 + own)), sin(0.3 * sin(time * 0.5 + own)), -sin(0.3 * sin(time * 0.5 + own)), cos(0.3 * sin(time * 0.5 + own))) * transformed.xz;`);
  };
  const r = seeded(60), path = new THREE.CatmullRomCurve3([[-11.8, 5.1, -4.4], [-8, 5.0, -2.6], [-3.5, 5.45, -0.6], [1, 5.85, -1.6], [5, 5.5, -0.2], [9, 5.35, 2.6], [11.8, 5.7, 5.4]].map((p) => new THREE.Vector3(...(p as [number, number, number]))));
  const list = Array.from({ length: 340 }, (_, i) => {
    const t = Math.min(0.995, Math.max(0.005, (i + r()) / 340)), p = path.getPoint(t), d = path.getTangent(t), spread = 0.5 + 0.6 * Math.sin(t * Math.PI), a = r() * 7, k = Math.sqrt(r()) * spread, s = 0.15 + r() * 0.08;
    return { x: p.x + Math.cos(a) * k * 0.5, y: p.y + Math.sin(a) * k * 0.55, z: p.z + Math.cos(a) * k * 1.3, yaw: Math.atan2(d.x, d.z) + (r() - 0.5) * 1.3, tilt: (r() - 0.5) * 0.7, size: [s, s, s] as [number, number, number], color: ['#d8261f', '#e2622a', '#f0b41c', '#2da84a', '#1f8a3c', '#2f86c8', '#8fd0e8', '#f3d65a', '#e8879a'][Math.floor(r() * 9)] };
  });
  instances(b.group, g, material, list);
  return (seconds) => { time.value = seconds; };
}
