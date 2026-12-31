import * as THREE from 'three';
import { t } from '../../../i18n';
import { STATIONS } from '../../../games/stations';
import { collide, floating, type Box, type Zone } from '../../kit';
import { BLUE, OAK, sign, YELLOW } from './hall';
import { bar, pipe, rod, soft, type Atlas, type Maker, type V3 } from './make';
import { banner, cheer, griffin, matPicture, signPicture } from './pictures';
import { COURT, HALL } from './plan';

const STEEL = '#c3c8cc', DARK = '#2a2f33', LEATHER = '#b98a5c', Q = Math.PI / 2;
/** Everything in the hall that is not wall. Light comes from the scene, only the places near the floor get darker. */
export const near = (p: THREE.Vector3, n: THREE.Vector3) => (n.y > 0.5 ? 1 : 0.7 + 0.3 * Math.min(1, Math.max(0, p.y) / 0.5));
/** Block that players can stand on: used for the height of the ground */
export interface Stand extends Box { y: number }

/** Backboard shaped like a fan on a folding frame that hangs from the ceiling. `s`: 1 = east end of the court */
export function hoop(m: Maker, s: number): void {
  const x = s * (COURT.rim + 0.38), white = '#f4f5f3', shape = new THREE.Shape();
  shape.moveTo(-0.38, 0); shape.lineTo(0.38, 0); shape.bezierCurveTo(0.62, 0.06, 0.78, 0.24, 0.78, 0.48); shape.bezierCurveTo(0.74, 0.86, 0.4, 1.02, 0, 1.02); shape.bezierCurveTo(-0.4, 1.02, -0.74, 0.86, -0.78, 0.48); shape.bezierCurveTo(-0.78, 0.24, -0.62, 0.06, -0.38, 0);
  const fan = new THREE.ExtrudeGeometry(shape, { depth: 0.03, bevelSize: 0.015, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 14 });
  m.put('satin', fan, white, [x + s * 0.02, 2.9, 0], [0, -s * Q, 0]);
  m.put('satin', new THREE.ExtrudeGeometry(shape, { depth: 0.012, bevelSize: 0.04, bevelThickness: 0.01, bevelSegments: 1, curveSegments: 14 }), '#8f989e', [x + s * 0.03, 2.9, 0], [0, -s * Q, 0]);
  // Orange square and rim
  const face = x - s * 0.028;
  for (const z of [-0.29, 0.29]) m.box('satin', 0.008, 0.45, 0.05, face, 3.08, z, '#d9481f', 0.002);
  for (const y of [3.05, 3.48]) m.box('satin', 0.008, 0.05, 0.63, face, y, 0, '#d9481f', 0.002);
  ring(m, x - s * 0.38, 3.05, 0, 0.23, 0.42, 12, '#e2501f');
  m.box('satin', 0.16, 0.05, 0.14, x - s * 0.09, 3.02, 0, '#e2501f', 0.01); m.box('satin', 0.02, 0.16, 0.2, face, 2.94, 0, '#e2501f', 0.005);
  // Folding frame
  const back = x + s * 0.1, top = HALL.ceiling - 0.05, frame: [V3, V3, number][] = [];
  for (const z of [-0.5, 0.5]) frame.push([[back, 3.0, z], [back + s * 0.25, top, z * 1.7], 0.035], [[back + s * 0.05, 4.4, z * 1.12], [back + s * 3, top, z * 1.7], 0.028], [[back + s * 0.02, 3.72, z], [face + s * 0.05, 3.72, z * 0.8], 0.02], [[back, 3.1, z], [face + s * 0.05, 3.1, z * 0.7], 0.02]);
  frame.push([[back, 3.05, -0.5], [back, 3.05, 0.5], 0.03], [[back + s * 0.02, 3.8, -0.53], [back + s * 0.02, 3.8, 0.53], 0.03], [[back + s * 0.05, 4.4, -0.56], [back + s * 0.05, 4.4, 0.56], 0.03], [[back + s * 0.16, 6.1, -0.74], [back + s * 0.16, 6.1, 0.74], 0.028],
    [[back + s * 0.05, 4.4, -0.56], [back + s * 0.16, 6.1, 0.74], 0.014], [[back + s * 0.05, 4.4, 0.56], [back + s * 0.16, 6.1, -0.74], 0.014], [[back + s * 1.5, 6.08, -0.72], [back + s * 1.5, 6.08, 0.72], 0.022]);
  for (const [a, b, r] of frame) m.put('satin', rod(a, b, r), '#d5d9da', [0, 0, 0]);
  for (const dx of [0.25, 3.1]) m.box('satin', 0.09, 0.1, 2.3, back + s * dx, top - 0.05, 0, '#9ea4a7', 0.01);
}
/** Rim with a knotted net */
function ring(m: Maker, x: number, y: number, z: number, r: number, depth: number, loops: number, color: string, net = '#f7f7f4'): void {
  m.put('satin', new THREE.TorusGeometry(r, r * 0.05, 8, 28), color, [x, y, z], [Q, 0, 0]);
  const rows = 6, at = (i: number, k: number): V3 => { const a = ((i + (k % 2) / 2) / loops) * Math.PI * 2, f = k / rows, q = r * (1 - 0.42 * Math.sin(Math.min(1, f * 1.25) * Q) + 0.04 * f); return [Math.cos(a) * q, -depth * f, Math.sin(a) * q]; };
  for (let i = 0; i < loops; i++) for (let k = 0; k < rows; k++) for (const d of [0, 1]) m.put('matte', rod(at(i, k), at(k % 2 ? i + d : i - d, k + 1), 0.006, 3), net, [x, y, z], [0, 0, 0], k % 2 === 0);
}
/** Small basket without a board on a pier, like next to the windows of the school */
export function smallHoop(m: Maker, x: number, y: number, z: number): void {
  m.box('satin', 0.22, 0.28, 0.03, x, y - 0.14, z + 0.015, '#d9dcdc', 0.01); m.box('satin', 0.06, 0.04, 0.1, x, y - 0.02, z + 0.07, '#e2501f', 0.005);
  ring(m, x, y, z + 0.31, 0.2, 0.36, 8, '#e2501f');
}

export function volleyball(m: Maker, picture: THREE.Texture): void {
  const L = 4.75, top = 2.24, bottom = 1.24;
  for (const s of [-1, 1]) {
    m.put('metal', bar(0.045, 2.4, 14), STEEL, [0, 1.2, s * (L + 0.25)]); m.put('satin', soft(0.2, 1.8, 0.2, 0.08, 2), BLUE, [0, 0.95, s * (L + 0.25)]);
    m.put('metal', bar(0.13, 0.03, 18), '#8e9498', [0, 0.02, s * (L + 0.25)]); m.box('satin', 0.12, 0.16, 0.1, 0.06, 1.95, s * (L + 0.25), DARK);
    for (const y of [top - 0.03, bottom + 0.03]) m.put('matte', rod([0, y, s * L], [0, y, s * (L + 0.24)], 0.006, 4), '#e9e9e4', [0, 0, 0]);
    // Antenna, red and white
    for (let i = 0; i < 9; i++) m.put('satin', bar(0.01, 0.2, 6), i % 2 ? '#ffffff' : '#d3222a', [0.02, bottom + 0.1 + i * 0.2, s * 4.5]);
  }
  const sag = (g: THREE.BufferGeometry) => { const p = g.attributes.position!; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) - 0.05 * (1 - (p.getX(i) / L) ** 2)); return g; };
  const cloth = new THREE.PlaneGeometry(2 * L, top - bottom, 20, 1), uv = cloth.attributes.uv!;
  for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 9.5);
  const net = m.b.mesh(sag(cloth), new THREE.MeshStandardMaterial({ map: picture, transparent: true, side: THREE.DoubleSide, depthWrite: false, color: '#30363b', roughness: 1 }), 0, (top + bottom) / 2, 0, false);
  net.rotation.y = Q;
  for (const [y, h] of [[top, 0.07], [bottom, 0.05]] as const) m.put('matte', sag(new THREE.BoxGeometry(2 * L, h, 0.012, 20, 1, 1)), '#ffffff', [0, y - 0.035, 0], [0, Q, 0]);
  m.b.block(0, 0, 0.14, 2 * L + 0.7);
}

/** Vaulting box out of `parts` pieces with a leather top. Its long side points along z. Gives its height. */
export function vaultingBox(m: Maker, x: number, z: number, parts: number, height: number): number {
  const l = 1.5, w = 0.8, lean = 0.2, h = (height - 0.16) / parts, narrow = (g: THREE.BufferGeometry, y0: number) => { const p = g.attributes.position!; for (let i = 0; i < p.count; i++) { const k = 1 - (lean * (p.getY(i) + y0)) / height; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * (1 - (1 - k) * 0.55)); } return g; };
  for (let i = 0; i < parts; i++) {
    const y = i * h + h / 2;
    m.put('wood', narrow(soft(w, h - 0.012, l, 0.02).clone(), y), i % 2 ? '#ffe2b8' : '#fff0d2', [x, y, z]);
    for (const s of [-1, 1]) m.put('matte', soft(0.3, 0.07, 0.02, 0.03, 2), '#3b2616', [x, y, z + s * (l / 2) * (1 - (lean * 0.55 * y) / height) - s * 0.006], [0, 0, 0], false);
  }
  m.put('satin', narrow(soft(w + 0.05, 0.17, l + 0.05, 0.06, 2).clone(), height - 0.08), LEATHER, [x, height - 0.085, z]);
  for (const s of [-1, 1]) for (const u of [-1, 1]) m.box('satin', 0.05, 0.05, 0.1, x + s * w * 0.42, 0, z + u * l * 0.42, '#222', 0.01);
  return height;
}
export function springboard(m: Maker, x: number, z: number): void {
  const shape = new THREE.Shape(); shape.moveTo(-0.6, 0.02); shape.quadraticCurveTo(0.1, 0.05, 0.6, 0.2); shape.lineTo(0.6, 0.235); shape.quadraticCurveTo(0.1, 0.09, -0.6, 0.05);
  m.put('wood', new THREE.ExtrudeGeometry(shape, { depth: 0.56, bevelEnabled: false, curveSegments: 10 }), '#ffe6bd', [x - 0.28, 0, z], [0, Q, 0]);
  m.put('matte', new THREE.PlaneGeometry(0.5, 0.62), BLUE, [x, 0.166, z - 0.27], [-Q + 0.2, 0, 0], false);
  m.box('wood', 0.5, 0.05, 1.1, x, 0, z, '#d8b98a'); for (const s of [-1, 1]) m.put('metal', pipe([[s * 0.17, 0.04, -0.45], [s * 0.17, 0.1, -0.52], [s * 0.17, 0.19, -0.45]], 0.02, 6, 10), STEEL, [x, 0, z]);
}
export function mat(m: Maker, w: number, h: number, d: number, x: number, y: number, z: number, color: string, rotate: V3 = [0, 0, 0]): void {
  m.put('satin', soft(w, h, d, Math.min(0.05, h / 2.2), 2), color, [x, y + h / 2, z], rotate);
}
/** Low beam to balance on, along z */
export function beam(m: Maker, x: number, z: number, l: number, y: number): Stand {
  m.put('satin', soft(0.11, 0.17, l, 0.035, 2), '#c79a69', [x, y - 0.085, z]); m.box('wood', 0.09, 0.05, l - 0.1, x, y - 0.21, z, '#e2b27c');
  for (const s of [-1, 1]) { const f = z + s * (l / 2 - 0.55); m.put('satin', rod([x, y - 0.2, f], [x - 0.3, 0.03, f], 0.028), DARK, [0, 0, 0]); m.put('satin', rod([x, y - 0.2, f], [x + 0.3, 0.03, f], 0.028), DARK, [0, 0, 0]); m.box('satin', 0.8, 0.04, 0.08, x, 0, f, DARK); }
  return { x0: x - 0.17, x1: x + 0.17, z0: z - l / 2, z1: z + l / 2, y };
}
/** German gym bench, along z */
export function bench(m: Maker, x: number, z: number, l: number): Stand {
  m.box('wood', 0.28, 0.045, l, x, 0.32, z, OAK, 0.015); m.box('wood', 0.09, 0.07, l - 0.2, x, 0.07, z, '#e8c090', 0.015);
  for (const o of [-l / 2 + 0.35, 0, l / 2 - 0.35]) { m.box('wood', 0.24, 0.27, 0.05, x, 0.05, z + o, '#f0c896'); m.box('satin', 0.3, 0.05, 0.09, x, 0, z + o, '#33302c'); }
  return { x0: x - 0.2, x1: x + 0.2, z0: z - l / 2, z1: z + l / 2, y: 0.365 };
}
/** Swedish ladder at the south wall */
export function wallBars(m: Maker, x: number, z: number, units: number): void {
  const w = 0.92, h = 2.7;
  for (let i = 0; i <= units; i++) m.box('wood', 0.045, h, 0.14, x + i * w, 0.02, z - 0.16, '#ffd9a6', 0.012);
  const rung = bar(0.021, w, 8).rotateZ(Q); rung.scale(1, 0.85, 1.25);
  for (let i = 0; i < units; i++) for (let k = 0; k < 14; k++) m.put('wood', rung, k % 2 ? '#fbd3a0' : '#ffe0b4', [x + (i + 0.5) * w, 0.16 + k * 0.183, z - (k === 13 ? 0.27 : 0.17)]);
  for (let i = 0; i <= units; i++) m.box('wood', 0.045, 0.12, 0.2, x + i * w, h - 0.18, z - 0.22, '#ffd9a6', 0.012);
}

/** Basket on wheels, full of balls */
export function ballCart(m: Maker, x: number, z: number, ball: (kind: number, r: number, at: V3) => void): void {
  const w = 1.25, d = 0.72, y0 = 0.22, y1 = 0.92, corner: [number, number][] = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  corner.forEach(([u, v], i) => {
    const [a, b] = corner[(i + 1) % 4]!, X = x + (u * w) / 2, Zz = z + (v * d) / 2;
    m.put('metal', rod([X, 0.13, Zz], [X, y1, Zz], 0.018), STEEL, [0, 0, 0]);
    m.put('satin', bar(0.055, 0.035, 14), '#1c1e20', [X, 0.055, Zz], [0, 0, Q]);
    for (const y of [y0, 0.45, 0.68, y1]) m.put('metal', rod([X, y, Zz], [x + (a * w) / 2, y, z + (b * d) / 2], y === y1 ? 0.018 : 0.008, 6), STEEL, [0, 0, 0]);
    const n = i % 2 ? 5 : 9;
    for (let k = 1; k < n; k++) { const f = k / n, px = X + (x + (a * w) / 2 - X) * f, pz = Zz + (z + (b * d) / 2 - Zz) * f; m.put('metal', rod([px, y0, pz], [px, y1, pz], 0.006, 4), STEEL, [0, 0, 0]); }
  });
  m.box('satin', w, 0.02, d, x, y0 - 0.02, z, '#5c6468', 0.005);
  let i = 0;
  for (const [y, nx, nz] of [[0.35, 5, 3], [0.55, 4, 2], [0.76, 5, 3], [0.95, 3, 2]] as const) for (let a = 0; a < nx; a++) for (let b = 0; b < nz; b++) { const kind = (i * 7 + b) % 4; ball(kind, 0.115, [x + (a - (nx - 1) / 2) * 0.24 + ((i * 13) % 5) * 0.004, y + ((i * 5) % 3) * 0.012, z + (b - (nz - 1) / 2) * 0.235]); i++; }
  m.b.block(x, z, w + 0.1, d + 0.1);
}

/** Pull-out stand with five rows, the place of the reporter above it is the highest point of the hall */
export function stand(m: Maker): Stand[] {
  const x0 = -15.9, x1 = -4, z0 = 7.4, rows = 5, d = 0.72, h = 0.42, w = x1 - x0, cx = (x0 + x1) / 2, out: Stand[] = [];
  for (let k = 0; k < rows; k++) {
    const y = (k + 1) * h, z = z0 + k * d, last = k === rows - 1;
    m.box('matte', w - 0.06, y - 0.05, 0.03, cx, 0, z + 0.05, k % 2 ? '#1c4585' : '#193d77', 0.004); // front of the step
    m.box('wood', w, 0.05, 0.3, cx, y - 0.05, z + 0.15, OAK, 0.012); m.box('wood', w, 0.03, d - 0.28, cx, y - 0.06, z + 0.3 + (d - 0.28) / 2, '#d9ab78', 0.006);
    m.box('satin', 1.1, 0.012, 0.05, -9.2, y - 0.003, z + 0.03, YELLOW, 0.003); // stairs
    m.box('satin', 1.1, 0.008, d - 0.1, -9.2, y - 0.003, z + 0.02 + d / 2, '#3b4147', 0.003);
    out.push({ x0, x1, z0: z, z1: last ? HALL.z : z + d, y });
    m.box('matte', 0.03, y - 0.05, d, x1 - 0.02, 0, z + d / 2, '#2b3036', 0.004);
  }
  // Rail at the open side
  const P = (k: number, up: number): V3 => [x1 - 0.06, (k + 1) * h + up, z0 + k * d + 0.3];
  for (let k = 0; k < rows; k++) m.put('metal', rod(P(k, 0), P(k, 0.85), 0.02), STEEL, [0, 0, 0]);
  for (const up of [0.45, 0.85]) m.put('metal', rod(P(0, up), P(rows - 1, up), 0.022), STEEL, [0, 0, 0]);
  m.b.block(x1 - 0.05, 9.3, 0.12, 3.3);
  // Reporter's place: two more steps up in the corner
  const top = 2.94, mid = 2.52, px = -13.5, pz = 9.0;
  m.box('wood', -12.8 - px, 0.06, HALL.z - 9.6, (px - 12.8) / 2, mid - 0.06, (HALL.z + 9.6) / 2, OAK, 0.01); m.box('matte', -12.83 - px, 0.8, 0.03, (px - 12.8) / 2, mid - 0.84, 9.62, '#30363c', 0.004); m.box('matte', 0.03, 0.8, HALL.z - 9.6, -12.82, mid - 0.84, (HALL.z + 9.6) / 2, '#30363c', 0.004);
  m.box('wood', px - x0, 0.06, HALL.z - pz, (px + x0) / 2, top - 0.06, (HALL.z + pz) / 2, OAK, 0.01); m.box('matte', px - x0 - 0.04, top - 0.85, 0.04, (px + x0) / 2, 0.8, pz + 0.03, BLUE, 0.006); m.box('matte', 0.04, 1.4, HALL.z - pz, px - 0.03, top - 1.45, (HALL.z + pz) / 2, '#30363c', 0.004);
  m.box('satin', 0.7, 0.012, 0.05, (px - 12.8) / 2, mid - 0.002, 9.64, YELLOW, 0.003); m.box('satin', 0.05, 0.012, 1.4, px - 0.03, top - 0.002, 10.3, YELLOW, 0.003);
  for (const [a, b] of [[[x0 + 0.05, pz + 0.05], [px - 0.05, pz + 0.05]], [[px - 0.05, pz + 0.05], [px - 0.05, 9.62]]] as const) for (const up of [0.5, 0.95]) m.put('metal', rod([a[0], top + up, a[1]], [b[0], top + up, b[1]], 0.022), STEEL, [0, 0, 0]);
  for (const [x, z] of [[x0 + 0.05, pz + 0.05], [-14.7, pz + 0.05], [px - 0.05, pz + 0.05], [px - 0.05, 9.62]] as const) m.put('metal', bar(0.022, 0.95), STEEL, [x, top + 0.475, z]);
  // Desk with microphone
  m.box('wood', 1.7, 0.05, 0.5, -14.75, top + 0.68, pz + 0.4, '#ffe0b0', 0.015); for (const x of [-15.5, -14]) m.box('satin', 0.05, 0.68, 0.42, x, top, pz + 0.4, DARK, 0.01);
  m.put('satin', pipe([[-14.9, top + 0.74, pz + 0.35], [-14.9, top + 0.95, pz + 0.36], [-14.86, top + 1.06, pz + 0.46]], 0.009, 6, 12), DARK, [0, 0, 0]); m.put('satin', new THREE.SphereGeometry(0.035, 12, 8), '#15181a', [-14.85, top + 1.08, pz + 0.49]); m.put('satin', bar(0.07, 0.025, 16), DARK, [-14.9, top + 0.74, pz + 0.35]);
  m.box('satin', 0.34, 0.05, 0.24, -14.3, top + 0.73, pz + 0.42, '#20262b'); for (let i = 0; i < 6; i++) m.box('satin', 0.03, 0.012, 0.03, -14.42 + i * 0.048, top + 0.78, pz + 0.42 + (i % 2) * 0.05, ['#d3222a', '#f2b51d', '#3fae5a'][i % 3]!, 0.004);
  m.b.block(-14.75, pz + 0.3, 2.4, 0.6); m.b.block(px - 0.05, 9.32, 0.1, 0.55);
  out.push({ x0: px, x1: -12.8, z0: 9.6, z1: HALL.z, y: mid }, { x0: HALL.store, x1: px, z0: pz, z1: HALL.z, y: top });
  return out;
}

/** Castle of thick mats without a gate. The way in leads over the vaulting boxes, the way out over the pile inside. */
export function castle(m: Maker): Stand[] {
  const x0 = 12.35, x1 = 15.9, z0 = 7.35, z1 = 10.95, y = 1.26, d = 0.45, out: Stand[] = [], half = y / 2 - 0.005;
  const block = (ax: number, bx: number, az: number, bz: number, colors: string[]) => { colors.forEach((c, i) => mat(m, bx - ax - 0.01, half, bz - az - 0.01, (ax + bx) / 2, i * (half + 0.005), (az + bz) / 2, c)); out.push({ x0: ax, x1: bx, z0: az, z1: bz, y }); };
  const mid = (z0 + z1) / 2, cx = (x0 + x1) / 2;
  block(x0, x0 + d, z0, mid, [BLUE, '#d3222a']); block(x0, x0 + d, mid, z1, [YELLOW, BLUE]);
  block(x0 + d, cx + 0.2, z0, z0 + d, [YELLOW, BLUE]); block(cx + 0.2, x1, z0, z0 + d, [BLUE, YELLOW]);
  block(x1 - d, x1, z0 + d, z1, ['#d3222a', BLUE]); block(x0 + d, x1 - d, z1 - d, z1, [BLUE, YELLOW]);
  // Way in: two boxes
  vaultingBox(m, 11.88, 9.1, 3, 0.84); vaultingBox(m, 10.98, 9.1, 1, 0.42);
  out.push({ x0: 11.46, x1: 12.36, z0: 8.3, z1: 9.9, y: 0.84 }, { x0: 10.55, x1: 11.46, z0: 8.3, z1: 9.9, y: 0.42 });
  // Way out, inside
  mat(m, 0.85, 0.84, 0.95, x0 + d + 0.43, 0, z1 - d - 0.48, '#2f7a4d'); mat(m, 0.75, 0.42, 0.95, x0 + d + 1.24, 0, z1 - d - 0.48, '#3d9a62');
  out.push({ x0: x0 + d, x1: x0 + d + 0.86, z0: z1 - d - 0.96, z1: z1 - d, y: 0.84 }, { x0: x0 + d + 0.86, x1: x0 + d + 1.62, z0: z1 - d - 0.96, z1: z1 - d, y: 0.42 });
  const line = (ax: number, bx: number, az: number, bz: number) => m.b.block((ax + bx) / 2, (az + bz) / 2, bx - ax, bz - az), e = 0.02;
  line(x0, x1, z0, z0 + e); line(x0, x0 + e, z0, 8.3); line(x0, x0 + e, 9.9, z1); // outside
  line(x0 + d, x1 - d, z0 + d - e, z0 + d); line(x1 - d, x1 - d + e, z0 + d, z1); line(x0 + d, x1, z1 - d, z1 - d + e); // inside
  line(10.55, x0, 8.3, 8.3 + e); line(10.55, x0, 9.9 - e, 9.9); // left and right of the boxes
  mat(m, x1 - x0 - 2 * d - 0.05, 0.05, z1 - z0 - 2 * d - 0.05, cx, 0, (z0 + z1) / 2, '#1a5db5');
  return out;
}

/** Behind the glass wall: shelves, thick mats of all colours, a string of pennants */
export function store(m: Maker, ball: (kind: number, r: number, at: V3) => void): void {
  const x = HALL.store + 0.32, z0 = -4.4, z1 = 3.6;
  for (let i = 0; i <= 4; i++) for (const o of [-0.24, 0.24]) m.box('metal', 0.04, 2.05, 0.04, x + o, 0, z0 + (i * (z1 - z0)) / 4, STEEL, 0.004);
  for (const y of [0.18, 0.82, 1.42, 2.0]) m.box('metal', 0.54, 0.03, z1 - z0, x, y, (z0 + z1) / 2, '#aab0b4', 0.004);
  for (let i = 0; i < 8; i++) { ball(0, 0.12, [x, 0.97, z0 + 0.25 + i * 0.25]); ball(1, 0.108, [x, 1.56, z0 + 0.25 + i * 0.25]); }
  for (let i = 0; i < 7; i++) { ball(3, 0.112, [x, 1.56, z0 + 4.3 + i * 0.25]); ball(2, 0.09, [x, 0.94, z0 + 6.3 + i * 0.22]); }
  // Boxes with small things, stacks of cones
  ['#c8232c', YELLOW, BLUE, '#2f7a4d', '#e0762a', BLUE].forEach((c, i) => { m.box('satin', 0.44, 0.34, 0.56, x, 0.21, z0 + 0.45 + i * 0.66, c, 0.04); m.box('satin', 0.02, 0.1, 0.24, x + 0.225, 0.36, z0 + 0.45 + i * 0.66, '#f7f5ee', 0.005); });
  for (let k = 0; k < 4; k++) for (let i = 0; i < 5; i++) { m.put('satin', new THREE.CylinderGeometry(0.02, 0.1, 0.28, 14), i % 2 ? '#f28a1e' : '#ea6a12', [x, 0.99 + i * 0.05, z0 + 4.4 + k * 0.4], [0, 0, 0], false); }
  for (let i = 0; i < 6; i++) m.box('satin', 0.3, 0.07, 0.5, x, 0.21 + i * 0.075, z0 + 5.2 + (i % 2) * 0.02, ['#5a3fa0', '#2f7a4d'][i % 2]!, 0.02);
  m.b.block(x, (z0 + z1) / 2, 0.62, z1 - z0);
  // Hoops on the wall
  ['#d3222a', '#f2b51d', '#1f7fd0', '#3fae5a', '#e0762a'].forEach((c, i) => m.put('satin', new THREE.TorusGeometry(0.4, 0.013, 6, 36), c, [HALL.store + 0.06 + i * 0.03, 1.75 - i * 0.03, 5.2 + i * 0.05], [0, Q, 0], false));
  // Thick mats lean against the glass and hide the end of the room
  [['#5b3a8c', -5.2], ['#d4602a', -6.9], ['#b99a68', -8.6]].forEach(([c, z], i) => { mat(m, 0.34, 2.05, 1.6, -16.42 - (i === 1 ? 0.04 : 0), 0, Number(z), String(c), [0, 0, 0.03]); for (const y of [0.7, 1.4]) m.box('satin', 0.02, 0.05, 0.3, -16.63, y, Number(z), '#1b1b1b', 0.004); });
  m.b.block(-16.44, -6.9, 0.55, 5.1);
  mat(m, 1.3, 1.95, 0.32, -18.32, 0, -6.6, BLUE, [0.02, 0, 0]); mat(m, 1.2, 1.7, 0.3, -18.37, 0, -6.95, '#c8232c', [0.02, 0, 0]); m.b.block(-18.33, -6.75, 1.34, 0.75);
  // Pennants, red and white
  m.put('matte', pipe([[-16.25, 3.0, 4.2], [-16.25, 2.78, 0], [-16.25, 3.0, -4.6]], 0.006, 4, 30, 0.5), '#eeeeea', [0, 0, 0], [0, 0, 0], false);
  const flag = new THREE.BufferGeometry(); flag.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.13, 0, 0, -0.13, 0, -0.32, 0, 0, 0, -0.13, 0, 0, 0.13, 0, -0.32, 0], 3)); flag.computeVertexNormals();
  for (let i = 0; i < 26; i++) { const z = 4 - i * 0.33; m.put('matte', flag, i % 2 ? '#f6f4ee' : '#d3222a', [-16.25, 2.785 + 0.21 * ((z + 0.2) / 4.4) ** 2, z], [0, 0, 0.05], false); }
}

/** Mats, signs, letters and banners: everything with something drawn on it */
export function places(m: Maker, zone: Zone, walls: Atlas, floor: Atlas, spots: [number, number][], y: number): void {
  const { b } = m, colors = [['#c8402f', '#93261a'], ['#1d5fa8', '#123f74'], ['#2f7a4d', '#1c5231'], ['#8a4fa0', '#5e3070']] as const, material = sign(walls), print = new THREE.MeshStandardMaterial({ map: floor.texture, roughness: 0.55, envMap: (m.kinds.satin as THREE.MeshStandardMaterial).envMap, envMapIntensity: 1.7 });
  STATIONS.filter((s) => s.level === 'gym').forEach((station, i) => {
    const [x, z] = spots[i]!, [color, dark] = colors[i]!, title = t(station.title), W = 2.3, D = 3.45;
    m.put('satin', soft(W, 0.05, D, 0.02, 1), dark, [x, 0.025, z]);
    const top = b.mesh(floor.plane(256, 384, W - 0.04, (c) => matPicture(c, 256, 384, station.exercise!, title, color, dark)), print, x, 0.052, z, false); top.rotation.x = -Q; top.castShadow = false;
    // Board on the pier behind it
    m.box('satin', 0.86, 1.16, 0.03, x, 1.32, -10.335, '#aeb4b6', 0.012);
    b.mesh(walls.plane(212, 288, 0.8, (c) => signPicture(c, 212, 288, station.exercise!, title, color)), material, x, 1.9, -10.312, false);
    const label = floating(`${station.icon} ${title}`, 0.42, { background: color }); label.position.set(x, y + (i % 2) * 0.3, z - 0.9); // above the baskets, by turns higher and lower, so that they stay readable along the row
    b.group.add(label);
    zone.spots.push({ x: b.ox + x, z: b.oz + z, r: 1.45, station: station.id });
  });
  const south = (g: THREE.BufferGeometry, x: number, yy: number) => { b.mesh(g, material, x, yy, HALL.z - 0.03, false).rotation.y = Math.PI; };
  south(walls.plane(960, 140, 9.3, (c) => cheer(c, 960, 140)), 0, 6.0);
  const crest = walls.plane(200, 224, 1.25, (c) => griffin(c, 100, 110, 212)); south(crest, 5.6, 5.98); south(crest, -5.6, 5.98);
  const teams = ['VOLLEYBALL', 'SOCCER', 'BASKETBALL', 'CROSS COUNTRY', 'SWIMMING', 'TENNIS'];
  teams.forEach((team, i) => { const g = walls.plane(160, 250, 1.12, (c) => banner(c, 160, 250, team, i % 3 === 1)), z = -8.4 + i * 2.44; b.mesh(g, material, -HALL.x + 0.07, 4.35, z, false).rotation.y = Q; m.box('metal', 0.03, 0.03, 1.2, -HALL.x + 0.06, 5.21, z, '#8a6a3a', 0.006); });
}

/** Soft dark places on the floor where things stand. [x, z, width, depth, how dark] */
export function contact(m: Maker, list: [number, number, number, number, number][]): void {
  const position: number[] = [], color: number[] = [], index: number[] = [];
  for (const [x, z, w, d, dark] of list) {
    const rings: [number, number][] = [[-0.06, 1], [0.05, 0.62], [0.17, 0.24], [0.36, 0]], first = position.length / 3, n = 16;
    rings.forEach(([grow, a]) => { for (let i = 0; i < n; i++) { const t0 = (i / n) * Math.PI * 2, c = Math.cos(t0), s = Math.sin(t0), hx = w / 2, hz = d / 2; position.push(x + Math.sign(c) * Math.max(0, hx - 0.06) * Math.min(1, Math.abs(c) * 3) + c * (0.06 + grow), 0.006, z + Math.sign(s) * Math.max(0, hz - 0.06) * Math.min(1, Math.abs(s) * 3) + s * (0.06 + grow)); color.push(0.06, 0.03, 0.01, a * dark); } });
    for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < n; i++) { const a = first + r * n + i, b = first + r * n + ((i + 1) % n); index.push(a, a + n, b, b, a + n, b + n); }
    for (let i = 1; i < n - 1; i++) index.push(first, first + i + 1, first + i);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(color, 4)); g.setIndex(index);
  const mesh = m.b.mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1 }), 0, 0, 0, false);
  mesh.receiveShadow = false; mesh.renderOrder = 1; mesh.userData.live = true;
}

const ROPES = 4;
/** Climbing ropes that swing when somebody walks into them. Gives the function that moves them. */
export function ropes(m: Maker, x: number, z: number): (dt: number, who: THREE.Vector3 | null) => void {
  const top = HALL.ceiling - 0.25, length = top - 0.35, g = new THREE.CylinderGeometry(0.021, 0.021, length, 8, 40), p = g.attributes.position!, color = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const s = 0.8 + 0.2 * Math.sin(p.getY(i) * 60 + Math.atan2(p.getZ(i), p.getX(i)) * 2); color.set([0.62 * s, 0.45 * s, 0.24 * s], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(color, 3)); g.translate(0, -length / 2, 0);
  const mesh = new THREE.InstancedMesh(g, m.kinds.matte, ROPES), knob = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.045, 0.16, 4, 10).translate(0, -length, 0), new THREE.MeshStandardMaterial({ color: '#6d4526', roughness: 0.6 }), ROPES);
  for (const o of [mesh, knob]) { o.castShadow = true; o.frustumCulled = false; m.b.group.add(o); }
  m.box('satin', ROPES * 1.15 + 0.3, 0.1, 0.09, x + (ROPES - 1) * 0.575, top, z, '#8d9498', 0.01).castShadow = false;
  for (const o of [0, ROPES - 1]) m.box('satin', 0.05, 0.25, 0.05, x + o * 1.15, top, z, '#8d9498', 0.005);
  const swing = Array.from({ length: ROPES }, () => ({ x: 0, z: 0, vx: 0, vz: 0 })), last = new THREE.Vector3(), matrix = new THREE.Matrix4(), turn = new THREE.Euler();
  let still = 0;
  return (dt, who) => {
    const speed = who && dt > 0 ? Math.min(6, who.distanceTo(last) / dt) : 0;
    let moving = false;
    swing.forEach((s, i) => {
      const rx = x + i * 1.15;
      if (who && speed > 0.5 && Math.hypot(who.x - rx - s.x * 5, who.z - z - s.z * 5) < 0.42) { s.vx += ((who.x - last.x) / dt) * 0.055; s.vz += ((who.z - last.z) / dt) * 0.055; }
      s.vx = Math.max(-0.5, Math.min(0.5, s.vx)); s.vz = Math.max(-0.5, Math.min(0.5, s.vz));
      s.vx += (-1.9 * s.x - 0.35 * s.vx) * dt; s.vz += (-1.9 * s.z - 0.35 * s.vz) * dt; s.x += s.vx * dt; s.z += s.vz * dt;
      if (Math.abs(s.x) + Math.abs(s.z) + Math.abs(s.vx) + Math.abs(s.vz) > 0.002) moving = true;
      matrix.makeRotationFromEuler(turn.set(-s.z, 0, s.x)).setPosition(rx, top, z);
      mesh.setMatrixAt(i, matrix); knob.setMatrixAt(i, matrix);
    });
    if (who) last.copy(who);
    if (moving || still < 3) { mesh.instanceMatrix.needsUpdate = knob.instanceMatrix.needsUpdate = true; still = moving ? 0 : still + 1; }
  };
}

/** Balls that lie around and roll away when somebody kicks them */
export class Loose {
  private readonly balls: { x: number; y: number; z: number; vx: number; vy: number; vz: number; r: number; mesh: THREE.InstancedMesh; i: number; q: THREE.Quaternion }[] = [];
  private readonly last = new THREE.Vector3(Infinity, 0, 0);
  constructor(m: Maker, private readonly shapes: (kind: number, r: number) => THREE.BufferGeometry, material: THREE.Material, list: [kind: number, x: number, z: number][]) {
    for (const kind of new Set(list.map((l) => l[0]))) {
      const mine = list.filter((l) => l[0] === kind), r = [0.12, 0.108, 0.09, 0.112][kind]!, mesh = new THREE.InstancedMesh(this.shapes(kind, r), material, mine.length);
      mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false; m.b.group.add(mesh);
      mine.forEach(([, x, z], i) => { const a = i * 2.4 + kind; this.balls.push({ x, y: r, z, vx: Math.cos(a) * 0.5, vy: 0, vz: Math.sin(a) * 0.5, r, mesh, i, q: new THREE.Quaternion().setFromEuler(new THREE.Euler(a, a * 2, 0)) }); });
    }
  }
  update(dt: number, who: THREE.Vector3 | null, zone: Zone, ox: number): void {
    const px = who ? (who.x - this.last.x) / (dt || 1) : 0, pz = who ? (who.z - this.last.z) / (dt || 1) : 0, speed = Math.hypot(px, pz), axis = new THREE.Vector3(), spin = new THREE.Quaternion(), matrix = new THREE.Matrix4(), at = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
    for (const b of this.balls) {
      if (who && speed < 14) {
        const dx = b.x - who.x, dz = b.z - who.z, d = Math.hypot(dx, dz) || 1e-3;
        if (d < 0.3 + b.r && Math.abs(b.y - who.y - 0.2) < 0.7) { const push = Math.max(0.8, speed * 1.35); b.vx = (dx / d) * push + px * 0.25; b.vz = (dz / d) * push + pz * 0.25; if (speed > 3) b.vy = Math.min(4.2, speed * 0.42); b.x = who.x + (dx / d) * (0.31 + b.r); b.z = who.z + (dz / d) * (0.31 + b.r); }
      }
      if (Math.abs(b.vx) + Math.abs(b.vz) + Math.abs(b.vy) < 0.02 && b.y <= b.r + 0.01) { if (b.vx !== 0) { b.vx = b.vz = 0; } else if (b.mesh.userData.placed) continue; }
      const ox0 = b.x, oz0 = b.z;
      b.x += b.vx * dt; b.z += b.vz * dt; b.vy -= 9.81 * dt; b.y += b.vy * dt;
      const [cx, cz] = collide(zone, b.x + ox, b.z, b.r), nx = cx - ox - b.x, nz = cz - b.z, n = Math.hypot(nx, nz);
      if (n > 1e-5) { const hit = (b.vx * nx + b.vz * nz) / n; if (hit < 0) { b.vx -= 1.65 * hit * (nx / n); b.vz -= 1.65 * hit * (nz / n); } b.x += nx; b.z += nz; }
      const floor = zone.ground?.(b.x + ox, b.z) ?? 0;
      if (floor > b.y + 0.02) { b.x = ox0; b.z = oz0; b.vx *= -0.6; b.vz *= -0.6; }
      const low = (zone.ground?.(b.x + ox, b.z) ?? 0) + b.r;
      if (b.y < low) { b.y = low; b.vy = b.vy < -0.7 ? -b.vy * 0.66 : 0; }
      const slow = Math.exp(-dt * (b.y > low + 0.01 ? 0.05 : 0.5)); b.vx *= slow; b.vz *= slow;
      const way = Math.hypot(b.x - ox0, b.z - oz0);
      if (way > 1e-6) b.q.premultiply(spin.setFromAxisAngle(axis.set(b.z - oz0, 0, ox0 - b.x).normalize(), way / b.r));
      b.mesh.setMatrixAt(b.i, matrix.compose(at.set(b.x, b.y, b.z), b.q, one)); b.mesh.instanceMatrix.needsUpdate = true;
    }
    for (const b of this.balls) b.mesh.userData.placed = true;
    if (who) this.last.copy(who);
  }
}
