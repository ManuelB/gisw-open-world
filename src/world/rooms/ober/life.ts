import * as THREE from 'three';
import { seeded } from '../../../games/questions';
import type { Builder } from '../../kit';
import { ball, blob, lathe, sheet, Workshop, type P3, type Stuff } from './make';
import { BLACK, STEEL } from './things';

type Materials = Record<Stuff, THREE.Material>;
export type Tick = (dt: number, seconds: number) => void;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const matrix = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3();

/** Right-handed double helix with ten pairs in each turn. A stands opposite T, C opposite G. Turns slowly. */
export function helix(b: Builder, materials: Materials, x: number, z: number): Tick {
  const w = new Workshop(false), PAIRS = 17, rise = 0.098, radius = 0.21, letters = 'ATGCCGATTAGCATCGT', colors: Record<string, string> = { A: '#4fae5a', T: '#d8433a', G: '#f2bd2c', C: '#2f74c0' };
  const partner: Record<string, string> = { A: 'T', T: 'A', G: 'C', C: 'G' }, strand = (side: number, i: number) => { const a = -(i * Math.PI * 2) / 10 + side * 2.4; return V(Math.cos(a) * radius, i * rise, Math.sin(a) * radius); };
  for (let i = 0; i < PAIRS; i++) {
    const one = strand(0, i), two = strand(1, i), middle = one.clone().lerp(two, 0.5), letter = letters[i]!;
    for (const [from, name, back] of [[one, letter, '#e9e6dc'], [two, partner[letter]!, '#8b9299']] as const) {
      w.put('satin', ball(9), back, from.x, from.y, from.z, [0, 0, 0], 0.043);
      w.pipe('satin', [from.toArray(), middle.toArray()], 0.021, colors[name]!, 0, 6);
    }
    w.put('satin', ball(7), '#f6f4ec', middle.x, middle.y, middle.z, [0, 0, 0], 0.026);
    if (i + 1 < PAIRS) for (const [side, color] of [[0, '#e9e6dc'], [1, '#8b9299']] as const) w.pipe('satin', [strand(side, i).toArray(), strand(side, i + 1).toArray()], 0.017, color, 0, 6);
  }
  w.pipe('metal', [[0, -0.2, 0], [0, PAIRS * rise, 0]], 0.008, STEEL, 0, 6);
  const group = w.group(materials);
  group.position.set(x, 0.55, z); b.group.add(group);
  return (_dt, t) => { group.rotation.y = t * 0.35; };
}
/** The five Platonic solids on a mobile */
export function solids(b: Builder, materials: Materials, x: number, y: number, z: number): Tick {
  const w = new Workshop(false), list: [THREE.BufferGeometry, string, number][] = [[new THREE.TetrahedronGeometry(0.17), '#d8433a', 0.62], [new THREE.BoxGeometry(0.2, 0.2, 0.2), '#2f74c0', 0.66], [new THREE.OctahedronGeometry(0.16), '#f2bd2c', 0.62], [new THREE.DodecahedronGeometry(0.15), '#4fae5a', 0.64], [new THREE.IcosahedronGeometry(0.16), '#8d5fc0', 0.62]];
  list.forEach(([g, color, r], i) => {
    const a = (i * Math.PI * 2) / 5, px = Math.cos(a) * r, pz = Math.sin(a) * r, py = -0.3 - (i % 2) * 0.13;
    w.put('satin', g, color, px, py, pz, [0.3 + i, i * 0.7, 0.2]); w.pipe('satin', [[px, 0, pz], [px, py + 0.12, pz]], 0.0025, BLACK, 0, 4); w.pipe('oak', [[0, 0, 0], [px * 1.04, 0, pz * 1.04]], 0.008, '#ffffff', 0, 6);
  });
  w.put('satin', ball(10), BLACK, 0, 0, 0, [0, 0, 0], 0.03); w.pipe('satin', [[0, 0, 0], [0, 0.85, 0]], 0.0035, BLACK, 0, 4);
  const group = w.group(materials);
  group.position.set(x, y, z); b.group.add(group);
  return (_dt, t) => { group.rotation.y = t * 0.16; };
}

export interface Bubbles { at: P3; high: number; wide: number; size: number; count: number }
/** All bubbles of the room in one go */
export function bubbles(b: Builder, sources: Bubbles[]): Tick {
  const list = sources.flatMap((source, k) => { const r = seeded(k + 3); return Array.from({ length: source.count }, () => ({ ...source, phase: r(), speed: 0.75 + r() * 0.5, a: r() * 7, r: Math.sqrt(r()) })); });
  const mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#e8fbff', transparent: true, opacity: 0.6, depthWrite: false }), list.length);
  mesh.frustumCulled = false; mesh.renderOrder = 2; b.group.add(mesh);
  return (_dt, t) => {
    list.forEach((o, i) => { const k = (o.phase + (t * o.speed * 0.16) / o.high) % 1, size = o.size * (0.5 + 0.7 * k) * (k > 0.97 ? 0 : 1); matrix.makeScale(size, size, size).setPosition(o.at[0] + Math.cos(o.a + t) * o.r * o.wide, o.at[1] + k * o.high, o.at[2] + Math.sin(o.a + t * 0.8) * o.r * o.wide); mesh.setMatrixAt(i, matrix); });
    mesh.instanceMatrix.needsUpdate = true;
  };
}
/** Blue flame of a Bunsen burner */
export function flames(b: Builder, materials: Materials, places: P3[]): Tick {
  const w = new Workshop(false), blue = new THREE.Color('#2f62ff'), orange = new THREE.Color('#ff9a3c'), mixed = new THREE.Color();
  w.put('air', lathe([[0.007, 0], [0.013, 0.02], [0.011, 0.06], [0, 0.115]], 10), (_x, y) => mixed.copy(blue).lerp(orange, Math.min(1, y * 7)).multiplyScalar(1.6)); w.put('air', lathe([[0.004, 0], [0.007, 0.015], [0, 0.045]], 8), '#bfe4ff');
  const material = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const mesh = new THREE.InstancedMesh(w.meshes({ ...materials, air: material })[0]!.geometry, material, places.length);
  mesh.frustumCulled = false; mesh.renderOrder = 4; b.group.add(mesh);
  return (_dt, t) => {
    places.forEach((at, i) => { const k = 0.92 + 0.1 * Math.sin(t * 23 + i * 2) + 0.06 * Math.sin(t * 41 + i); matrix.compose(p.set(...at), q.setFromEuler(e.set(Math.sin(t * 9 + i) * 0.05, 0, Math.cos(t * 11 + i) * 0.05)), s.set(1, k, 1)); mesh.setMatrixAt(i, matrix); });
    mesh.instanceMatrix.needsUpdate = true;
  };
}

export interface Tank { x: number; y: number; z: number; w: number; h: number; d: number }
/** Fish swim along slow loops and look where they swim. */
export function fish(b: Builder, materials: Materials, tank: Tank, count: number): Tick {
  const w = new Workshop(false), tone = new THREE.Color(), fin = (points: THREE.Vector3[][]) => w.put('satin', sheet(points, 0.0008), '#f4efe6');
  w.put('satin', blob(12, (v) => { const t = v.x; v.x *= 0.055; v.y *= 0.026 * (1 - 0.35 * Math.max(0, -t)); v.z *= 0.012; }), (_x, y) => tone.setScalar(y > 0.012 ? 0.7 : 1));
  fin([[V(-0.045, 0.004, 0), V(-0.045, -0.004, 0)], [V(-0.085, 0.028, 0), V(-0.078, -0.024, 0)]]); fin([[V(0.018, 0.02, 0), V(-0.03, 0.014, 0)], [V(-0.004, 0.042, 0), V(-0.04, 0.032, 0)]]); fin([[V(0.01, -0.02, 0), V(-0.012, -0.018, 0)], [V(-0.008, -0.036, 0), V(-0.02, -0.032, 0)]]);
  for (const k of [-1, 1]) w.put('satin', ball(6), '#101316', 0.036, 0.006, k * 0.0085, [0, 0, 0], 0.0045);
  const mesh = new THREE.InstancedMesh(w.meshes(materials)[0]!.geometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, emissive: '#1a3a44', emissiveIntensity: 0.6 }), count), r = seeded(21);
  const swim = Array.from({ length: count }, (_, i) => ({ rx: tank.w * (0.2 + r() * 0.2), rz: tank.d * (0.12 + r() * 0.16), y: tank.y + tank.h * (0.2 + (0.6 * (i + 0.5)) / count), speed: (0.22 + r() * 0.25) * (i % 2 ? 1 : -1), phase: r() * 7, size: 0.85 + r() * 0.8, cx: (r() - 0.5) * tank.w * 0.22 }));
  swim.forEach((_, i) => mesh.setColorAt(i, tone.set(['#ff8a2b', '#ffd23f', '#58b7ff', '#ff5d5d', '#ffb347', '#9ae6c3'][i % 6]!)));
  mesh.frustumCulled = false; b.group.add(mesh);
  return (_dt, t) => {
    swim.forEach((o, i) => {
      const a = o.phase + t * o.speed, way = Math.sign(o.speed), yaw = Math.atan2(-Math.cos(a) * o.rz * way, -Math.sin(a) * o.rx * way) + Math.sin(t * 9 + o.phase) * 0.14;
      matrix.compose(p.set(tank.x + o.cx + Math.cos(a) * o.rx, o.y + Math.sin(t * 0.6 + o.phase) * 0.03, tank.z + Math.sin(a) * o.rz), q.setFromEuler(e.set(0, yaw, 0)), s.setScalar(o.size)); mesh.setMatrixAt(i, matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
}
/** Glass ball with lightning in it */
export function plasma(b: Builder, w: Workshop, x: number, y: number, z: number): Tick {
  const R = 0.15, arcs = 7, joints = 9, wide = 0.0035, middle = y + 0.09 + R * 0.93;
  w.round('satin', [[0, 0], [0.095, 0], [0.105, 0.02], [0.06, 0.09], [0.055, 0.1], [0, 0.1]], '#15181c', x, y, z, 20); w.put('glass', ball(24), '#e6dcff', x, middle, z, [0, 0, 0], R); w.put('glow', ball(12), '#ffc9f4', x, middle, z, [0, 0, 0], 0.028); w.round('satin', [[0.012, 0.09], [0.009, 0.2]], '#15181c', x, y, z, 8);
  const at = new Float32Array(arcs * (joints + 1) * 4 * 3), tint = new Float32Array(at.length), index: number[] = [], g = new THREE.BufferGeometry(), core = new THREE.Color('#ff9df0'), end = new THREE.Color('#6a6bff'), mixed = new THREE.Color();
  for (let a = 0; a < arcs; a++) for (let j = 0; j <= joints; j++) for (let k = 0; k < 4; k++) { const i = (a * (joints + 1) + j) * 4 + k; mixed.copy(core).lerp(end, j / joints).toArray(tint, i * 3); if (j < joints && k % 2 === 0) index.push(i, i + 1, i + 5, i, i + 5, i + 4); }
  g.setAttribute('position', new THREE.BufferAttribute(at, 3)); g.setAttribute('color', new THREE.BufferAttribute(tint, 3)); g.setIndex(index);
  const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  mesh.frustumCulled = false; mesh.renderOrder = 2; mesh.position.set(x, middle, z); mesh.userData.live = true; b.group.add(mesh);
  const way = V(0, 0, 0), side = V(0, 0, 0), other = V(0, 0, 0), dot = V(0, 0, 0); let wait = 1;
  return (dt, t) => {
    if ((wait += dt) < 0.045) return; // lightning jumps, it does not flow
    wait = 0;
    for (let a = 0; a < arcs; a++) {
      const u = t * 0.25 + a * 2.4 + Math.sin(t * 0.7 + a) * 0.5, v = Math.sin(t * 0.33 + a * 1.7) * 0.95; way.set(Math.cos(u) * Math.cos(v), Math.sin(v), Math.sin(u) * Math.cos(v)); side.set(-way.z, 0, way.x).normalize(); other.crossVectors(way, side);
      for (let j = 0; j <= joints; j++) {
        const k = j / joints, shake = Math.sin(k * Math.PI) * 0.028; dot.copy(way).multiplyScalar(0.02 + k * (R - 0.024)).addScaledVector(side, (Math.random() - 0.5) * shake * 2).addScaledVector(other, (Math.random() - 0.5) * shake * 2);
        for (let c = 0; c < 4; c++) { const d = c < 2 ? side : other, m = (c % 2 ? 1 : -1) * wide * (1.3 - k), i = ((a * (joints + 1) + j) * 4 + c) * 3; at[i] = dot.x + d.x * m; at[i + 1] = dot.y + d.y * m; at[i + 2] = dot.z + d.z * m; }
      }
    }
    g.attributes.position!.needsUpdate = true;
  };
}
