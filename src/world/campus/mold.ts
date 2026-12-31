import * as THREE from 'three';
import { inside, type Point } from '../kit';

export type V3 = [x: number, y: number, z: number];
type Color = string | THREE.Color;
interface Lot { p: number[]; n: number[]; uv: number[]; c: number[]; i: number[] }
const colors = new Map<string, THREE.Color>();
const tone = (c: Color) => { if (typeof c !== 'string') return c; let v = colors.get(c); if (!v) colors.set(c, (v = new THREE.Color(c))); return v; };

/**
 * Collects shapes and pours them into one mesh per material. Texture coordinates are metres, so brickwork fits everywhere;
 * the colour of every part is in its corners, so white frames and orange panels share one material and one draw call.
 */
export class Mold {
  private lots = new Map<THREE.Material, Lot>();
  private matrix = new THREE.Matrix4();
  private a = new THREE.Vector3(); private b = new THREE.Vector3(); private c = new THREE.Vector3();

  /** Everything that `make` builds is moved to this place. Can be nested. */
  put(x: number, y: number, z: number, yaw: number, make: () => void, size: number | V3 = 1, tilt = 0): void {
    const before = this.matrix.clone();
    const s = typeof size === 'number' ? new THREE.Vector3(size, size, size) : new THREE.Vector3(...size);
    this.matrix.multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt, yaw, 0, 'YXZ')), s));
    make();
    this.matrix = before;
  }
  private lot(material: THREE.Material): Lot {
    let lot = this.lots.get(material);
    if (!lot) this.lots.set(material, (lot = { p: [], n: [], uv: [], c: [], i: [] }));
    return lot;
  }
  /** Four corners, counter-clockwise from outside. `shade` darkens single corners. */
  quad(m: THREE.Material, color: Color, a: V3, b: V3, c: V3, d: V3, uv?: [number, number, number, number], shade?: [number, number, number, number]): void {
    const lot = this.lot(m), t = tone(color), k = lot.p.length / 3, [A, B, C] = [this.a, this.b, this.c];
    for (const v of [a, b, c, d]) { A.set(...v).applyMatrix4(this.matrix); lot.p.push(A.x, A.y, A.z); }
    const at = (i: number, to: THREE.Vector3) => to.set(lot.p[(k + i) * 3]!, lot.p[(k + i) * 3 + 1]!, lot.p[(k + i) * 3 + 2]!);
    at(2, A).sub(at(0, C)); at(3, B).sub(at(1, C)); A.cross(B).normalize();
    for (let i = 0; i < 4; i++) { const s = shade?.[i] ?? 1; lot.n.push(A.x, A.y, A.z); lot.c.push(t.r * s, t.g * s, t.b * s); }
    const [u0, v0, u1, v1] = uv ?? [0, 0, 1, 1];
    lot.uv.push(u0, v0, u1, v0, u1, v1, u0, v1);
    lot.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  /** Box that stands on y. `skip` leaves out sides nobody sees: b(ottom) t(op) n s e w */
  box(m: THREE.Material, color: Color, w: number, h: number, d: number, x: number, y: number, z: number, skip = ''): void {
    const [x0, x1, y1, z0, z1] = [x - w / 2, x + w / 2, y + h, z - d / 2, z + d / 2];
    if (!skip.includes('s')) this.quad(m, color, [x0, y, z1], [x1, y, z1], [x1, y1, z1], [x0, y1, z1], [x0, y, x1, y1]);
    if (!skip.includes('n')) this.quad(m, color, [x1, y, z0], [x0, y, z0], [x0, y1, z0], [x1, y1, z0], [-x1, y, -x0, y1]);
    if (!skip.includes('e')) this.quad(m, color, [x1, y, z1], [x1, y, z0], [x1, y1, z0], [x1, y1, z1], [-z1, y, -z0, y1]);
    if (!skip.includes('w')) this.quad(m, color, [x0, y, z0], [x0, y, z1], [x0, y1, z1], [x0, y1, z0], [z0, y, z1, y1]);
    if (!skip.includes('t')) this.quad(m, color, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [x0, -z1, x1, -z0]);
    if (!skip.includes('b')) this.quad(m, color, [x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], [x0, z0, x1, z1]);
  }
  /** Beam from point to point */
  beam(m: THREE.Material, color: Color, a: V3, b: V3, w: number, h = w): void {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = Math.hypot(dx, dy, dz) || 1, flat = Math.hypot(dx, dz);
    const s: V3 = flat < 1e-4 ? [1, 0, 0] : [-dz / flat, 0, dx / flat], u: V3 = [(s[1] * dz - s[2] * dy) / l, (s[2] * dx - s[0] * dz) / l, (s[0] * dy - s[1] * dx) / l];
    const at = (p: V3, i: number, j: number): V3 => [p[0] + s[0] * w * i + u[0] * h * j, p[1] + s[1] * w * i + u[1] * h * j, p[2] + s[2] * w * i + u[2] * h * j];
    const o = 0.5, c: [number, number][] = [[-o, -o], [o, -o], [o, o], [-o, o]];
    for (let i = 0; i < 4; i++) { const p = c[i]!, q = c[(i + 1) % 4]!; this.quad(m, color, at(a, ...q), at(a, ...p), at(b, ...p), at(b, ...q), [0, 0, w, l]); }
    this.quad(m, color, at(a, -o, -o), at(a, o, -o), at(a, o, o), at(a, -o, o)); this.quad(m, color, at(b, o, -o), at(b, -o, -o), at(b, -o, o), at(b, o, o));
  }
  /** Round, smooth pipe through all points */
  pipe(m: THREE.Material, color: Color, points: V3[], radius: number | number[], sides = 6, closed = false): void {
    const lot = this.lot(m), t = tone(color), k = lot.p.length / 3, n = points.length, side = new THREE.Vector3(), up = new THREE.Vector3(), dir = new THREE.Vector3(), v = new THREE.Vector3(), turn = new THREE.Matrix3().getNormalMatrix(this.matrix);
    let length = 0;
    side.set(1, 0, 0);
    for (let i = 0; i < n; i++) {
      const p = points[i]!, before = points[closed ? (i + n - 1) % n : Math.max(0, i - 1)]!, after = points[closed ? (i + 1) % n : Math.min(n - 1, i + 1)]!, r = typeof radius === 'number' ? radius : radius[i]!;
      dir.set(after[0] - before[0], after[1] - before[1], after[2] - before[2]).normalize();
      side.addScaledVector(dir, -side.dot(dir));
      if (side.lengthSq() < 0.01) side.set(0, 0, 1).addScaledVector(dir, -dir.z);
      if (side.lengthSq() < 0.01) side.set(0, 1, 0);
      side.normalize(); up.crossVectors(dir, side);
      if (i) { const q = points[i - 1]!; length += Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); }
      for (let j = 0; j <= sides; j++) {
        const a = (j / sides) * Math.PI * 2, x = Math.cos(a), y = Math.sin(a);
        v.set(p[0] + (side.x * x + up.x * y) * r, p[1] + (side.y * x + up.y * y) * r, p[2] + (side.z * x + up.z * y) * r).applyMatrix4(this.matrix); lot.p.push(v.x, v.y, v.z);
        v.set(side.x * x + up.x * y, side.y * x + up.y * y, side.z * x + up.z * y).applyMatrix3(turn).normalize(); lot.n.push(v.x, v.y, v.z);
        lot.uv.push((j / sides) * Math.max(0.2, r * 6.28), length); lot.c.push(t.r, t.g, t.b);
      }
    }
    const w = sides + 1, rows = closed ? n : n - 1;
    for (let i = 0; i < rows; i++) for (let j = 0; j < sides; j++) { const a = k + i * w + j, b = k + ((i + 1) % n) * w + j; lot.i.push(a, a + 1, b, a + 1, b + 1, b); }
  }
  /** Turned shape around the vertical axis. `profile`: [radius, height] from bottom to top. */
  lathe(m: THREE.Material, color: Color, profile: [r: number, y: number][], x: number, y: number, z: number, sides = 12, from = 0, to = Math.PI * 2): void {
    const lot = this.lot(m), t = tone(color), k = lot.p.length / 3, v = new THREE.Vector3(), turn = new THREE.Matrix3().getNormalMatrix(this.matrix);
    let length = 0;
    profile.forEach(([r, h], i) => {
      const [r0, h0] = profile[Math.max(0, i - 1)]!, [r1, h1] = profile[Math.min(profile.length - 1, i + 1)]!, l = Math.hypot(r1 - r0, h1 - h0) || 1, nr = (h1 - h0) / l, ny = -(r1 - r0) / l;
      if (i) length += Math.hypot(r - r0, h - h0);
      for (let j = 0; j <= sides; j++) {
        const a = from + ((to - from) * j) / sides, s = Math.sin(a), c = Math.cos(a);
        v.set(x + s * r, y + h, z + c * r).applyMatrix4(this.matrix); lot.p.push(v.x, v.y, v.z);
        v.set(s * nr, ny, c * nr).applyMatrix3(turn).normalize(); lot.n.push(v.x, v.y, v.z);
        lot.uv.push(a * Math.max(r, 0.2), length); lot.c.push(t.r, t.g, t.b);
      }
    });
    const w = sides + 1;
    for (let i = 0; i < profile.length - 1; i++) for (let j = 0; j < sides; j++) { const a = k + i * w + j, b = a + w; lot.i.push(a, a + 1, b + 1, a, b + 1, b); }
  }
  post(m: THREE.Material, color: Color, r: number, h: number, x: number, y: number, z: number, sides = 8, top = r): void {
    this.lathe(m, color, [[r, 0], [top, h], [top, h], [0.001, h]], x, y, z, sides);
  }
  ball(m: THREE.Material, color: Color, r: number, x: number, y: number, z: number, sides = 12, squash = 1): void {
    const rows = Math.max(4, Math.round(sides * 0.6));
    this.lathe(m, color, Array.from({ length: rows + 1 }, (_, i): [number, number] => { const a = (i / rows) * Math.PI - Math.PI / 2; return [Math.max(0.0005, Math.cos(a)) * r, Math.sin(a) * r * squash]; }), x, y, z, sides);
  }
  /** Geometry made elsewhere */
  add(m: THREE.Material, color: Color, geometry: THREE.BufferGeometry): void {
    const lot = this.lot(m), t = tone(color), k = lot.p.length / 3, p = geometry.attributes.position!, n = geometry.attributes.normal!, uv = geometry.attributes.uv, v = new THREE.Vector3(), turn = new THREE.Matrix3().getNormalMatrix(this.matrix);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(this.matrix); lot.p.push(v.x, v.y, v.z);
      v.fromBufferAttribute(n, i).applyMatrix3(turn).normalize(); lot.n.push(v.x, v.y, v.z);
      lot.uv.push(uv?.getX(i) ?? 0, uv?.getY(i) ?? 0); lot.c.push(t.r, t.g, t.b);
    }
    if (geometry.index) for (const i of geometry.index.array) lot.i.push(k + i); else for (let i = 0; i < p.count; i++) lot.i.push(k + i);
  }
  /**
   * Pulls a profile along a path: fascias, walls, kerbs, rails. The profile is a list of [metres to the outside, height], from bottom to top.
   * "Outside" is to the right of the path, which is outside for rings from `outward`. `lift` adds a height for each point of the path.
   */
  sweep(m: THREE.Material, color: Color | Color[], path: Point[], profile: Point[], o: { closed?: boolean; lift?: (x: number, z: number, i: number) => number; shade?: number[]; back?: boolean } = {}): void {
    const n = path.length, lift = path.map(([x, z], i) => o.lift?.(x, z, i) ?? 0), offset = miters(path, !!o.closed);
    const at = (i: number, [d, y]: Point): V3 => { const [x, z] = path[i]!, [ox, oz] = offset[i]!; return [x + ox * d, y + lift[i]!, z + oz * d]; };
    let u = 0;
    for (let i = 0; i < (o.closed ? n : n - 1); i++) {
      const j = (i + 1) % n, l = Math.hypot(path[j]![0] - path[i]![0], path[j]![1] - path[i]![1]);
      let v = 0;
      for (let k = 0; k < profile.length - 1; k++) {
        const p = profile[k]!, q = profile[k + 1]!, h = Math.hypot(q[0] - p[0], q[1] - p[1]), c = Array.isArray(color) ? color[k % color.length]! : color, s = o.shade?.[k] ?? 1, s1 = o.shade?.[k + 1] ?? 1;
        const v0 = Math.abs(q[1] - p[1]) > 0.01 ? p[1] : v, v1 = Math.abs(q[1] - p[1]) > 0.01 ? q[1] : v + h; // bricks keep their height
        if (o.back) this.quad(m, c, at(j, p), at(i, p), at(i, q), at(j, q), [u + l, v0, u, v1], [s, s, s1, s1]);
        else this.quad(m, c, at(i, p), at(j, p), at(j, q), at(i, q), [u, v0, u + l, v1], [s, s, s1, s1]);
        v += h;
      }
      u += l;
    }
  }
  /** Flat face with any outline */
  cap(m: THREE.Material, color: Color, ring: Point[], y: number | ((x: number, z: number) => number), down = false, holes: Point[][] = []): void {
    const lot = this.lot(m), t = tone(color), k = lot.p.length / 3, v = new THREE.Vector3(), all = [ring, ...holes].flat(), to = (list: Point[]) => list.map(([x, z]) => new THREE.Vector2(x, z));
    const faces = THREE.ShapeUtils.triangulateShape(to(ring), holes.map(to)), normal = new THREE.Vector3(0, down ? -1 : 1, 0).applyMatrix3(new THREE.Matrix3().getNormalMatrix(this.matrix)).normalize();
    for (const [x, z] of all) { v.set(x, typeof y === 'number' ? y : y(x, z), z).applyMatrix4(this.matrix); lot.p.push(v.x, v.y, v.z); lot.n.push(normal.x, normal.y, normal.z); lot.uv.push(x, -z); lot.c.push(t.r, t.g, t.b); }
    for (const [a, b, c] of faces as [number, number, number][]) {
      const A = all[a]!, B = all[b]!, C = all[c]!, up = (B[1] - A[1]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[1] - A[1]) > 0;
      if (up !== down) lot.i.push(k + a, k + b, k + c); else lot.i.push(k + a, k + c, k + b);
    }
  }
  /** Part of a facade: from a to b, u metres to the right, d metres to the outside */
  face(a: Point, b: Point): Face { return new Face(this, a, b); }

  get triangles(): number { let n = 0; for (const lot of this.lots.values()) n += lot.i.length / 3; return n; }
  pour(group: THREE.Object3D, o: { cast?: boolean | ((m: THREE.Material) => boolean); name?: string } = {}): THREE.Mesh[] {
    const made: THREE.Mesh[] = [];
    for (const [material, lot] of this.lots) {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(lot.p, 3)); geometry.setAttribute('normal', new THREE.Float32BufferAttribute(lot.n, 3));
      geometry.setAttribute('uv', new THREE.Float32BufferAttribute(lot.uv, 2)); geometry.setAttribute('color', new THREE.Float32BufferAttribute(lot.c, 3));
      geometry.setIndex(lot.i);
      const mesh = new THREE.Mesh(geometry, material);
      mesh.castShadow = (typeof o.cast === 'function' ? o.cast(material) : o.cast ?? true) && !material.userData.noShadow;
      mesh.receiveShadow = !material.userData.noReceive;
      mesh.name = o.name ?? '';
      mesh.renderOrder = (material.userData.order as number | undefined) ?? 0;
      mesh.matrixAutoUpdate = false;
      group.add(mesh);
      made.push(mesh);
    }
    this.lots.clear();
    return made;
  }
}

export class Face {
  readonly length: number;
  private tx: number; private tz: number;
  constructor(private mold: Mold, readonly a: Point, readonly b: Point) {
    this.length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    this.tx = (b[0] - a[0]) / this.length; this.tz = (b[1] - a[1]) / this.length;
  }
  at(u: number, y: number, d: number): V3 { return [this.a[0] + this.tx * u - this.tz * d, y, this.a[1] + this.tz * u + this.tx * d]; }
  get yaw(): number { return Math.atan2(-this.tz, this.tx); }
  /** Flat piece. `v0`: height that counts as 0 for the texture */
  rect(m: THREE.Material, color: Color, u0: number, u1: number, y0: number, y1: number, d: number, v0 = 0, shade?: [number, number, number, number]): void {
    this.mold.quad(m, color, this.at(u0, y0, d), this.at(u1, y0, d), this.at(u1, y1, d), this.at(u0, y1, d), [u0, y0 - v0, u1, y1 - v0], shade);
  }
  /** Piece that stands out from depth d0 to d1, without its back */
  slab(m: THREE.Material, color: Color, u0: number, u1: number, y0: number, y1: number, d0: number, d1: number, skip = ''): void {
    const M = this.mold;
    this.rect(m, color, u0, u1, y0, y1, d1);
    if (!skip.includes('l')) M.quad(m, color, this.at(u0, y0, d0), this.at(u0, y0, d1), this.at(u0, y1, d1), this.at(u0, y1, d0), [0, y0, d1 - d0, y1]);
    if (!skip.includes('r')) M.quad(m, color, this.at(u1, y0, d1), this.at(u1, y0, d0), this.at(u1, y1, d0), this.at(u1, y1, d1), [0, y0, d1 - d0, y1]);
    if (!skip.includes('t')) M.quad(m, color, this.at(u0, y1, d1), this.at(u1, y1, d1), this.at(u1, y1, d0), this.at(u0, y1, d0), [u0, 0, u1, d1 - d0]);
    if (!skip.includes('b')) M.quad(m, color, this.at(u0, y0, d0), this.at(u1, y0, d0), this.at(u1, y0, d1), this.at(u0, y0, d1), [u0, 0, u1, d1 - d0]);
  }
}

/** For every point of a path: how far to go to the outside so that the edges move by one metre */
export function miters(path: Point[], closed: boolean): Point[] {
  const n = path.length, normal = (i: number): Point => { const [ax, az] = path[(i + n) % n]!, [bx, bz] = path[(i + 1 + n) % n]!, l = Math.hypot(bx - ax, bz - az) || 1; return [-(bz - az) / l, (bx - ax) / l]; };
  return path.map((_, i) => {
    const b = normal(closed || i < n - 1 ? i : i - 1), a = closed || i > 0 ? normal(i - 1) : b, k = 1 / Math.max(0.35, 1 + a[0] * b[0] + a[1] * b[1]);
    return [(a[0] + b[0]) * k, (a[1] + b[1]) * k];
  });
}
/** Moves every edge of a ring outwards by `d` metres */
export const grow = (ring: Point[], d: number): Point[] => { const m = miters(ring, true); return ring.map(([x, z], i) => [x + m[i]![0] * d, z + m[i]![1] * d]); };
/** Moves an open path to its right side */
export const shift = (path: Point[], d: number): Point[] => { const m = miters(path, false); return path.map(([x, z], i) => [x + m[i]![0] * d, z + m[i]![1] * d]); };
/** Adds points so that no piece is longer than `step` */
export function fine(path: Point[], step: number, closed = false): Point[] {
  const out: Point[] = [], n = path.length;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [ax, az] = path[i]!, [bx, bz] = path[(i + 1) % n]!, k = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / step));
    for (let j = 0; j < k; j++) out.push([ax + ((bx - ax) * j) / k, az + ((bz - az) * j) / k]);
  }
  if (!closed) out.push(path[n - 1]!);
  return out;
}
/** Rounds the corners of a path */
export function smooth(path: Point[], closed = false, rounds = 2): Point[] {
  let p = path;
  for (let k = 0; k < rounds; k++) {
    const q: Point[] = [], n = p.length;
    if (!closed) q.push(p[0]!);
    for (let i = 0; i < (closed ? n : n - 1); i++) { const [ax, az] = p[i]!, [bx, bz] = p[(i + 1) % n]!; q.push([ax * 0.75 + bx * 0.25, az * 0.75 + bz * 0.25], [ax * 0.25 + bx * 0.75, az * 0.25 + bz * 0.75]); }
    if (!closed) q.push(p[n - 1]!);
    p = q;
  }
  return p;
}
/** Part of a circle, from angle a to angle b. Angle 0 is south, a quarter turn is east. */
export const arc = (x: number, z: number, r: number, a: number, b: number, steps: number): Point[] => Array.from({ length: steps + 1 }, (_, i) => { const t = a + ((b - a) * i) / steps; return [x + Math.sin(t) * r, z + Math.cos(t) * r]; });
/** Nearest point of a path: where, how far and on which side (positive = outside, to the right) */
export function nearest(x: number, z: number, path: Point[], closed = false): { x: number; z: number; d: number; side: number; s: number } {
  let best = { x: 0, z: 0, d: Infinity, side: 1, s: 0 }, length = 0;
  const n = path.length;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [ax, az] = path[i]!, [bx, bz] = path[(i + 1) % n]!, ex = bx - ax, ez = bz - az, l2 = ex * ex + ez * ez || 1, k = Math.min(1, Math.max(0, ((x - ax) * ex + (z - az) * ez) / l2)), px = ax + ex * k, pz = az + ez * k, d = Math.hypot(x - px, z - pz), l = Math.sqrt(l2);
    if (d < best.d - 1e-9) best = { x: px, z: pz, d, side: (x - px) * -ez + (z - pz) * ex >= 0 ? 1 : -1, s: length + k * l };
    length += l;
  }
  return best;
}
/** Fast test for one area: most places are already outside of the box around it */
export function area(ring: Point[], more = 0): (x: number, z: number) => boolean {
  const p = more ? grow(ring, more) : ring, xs = p.map((q) => q[0]), zs = p.map((q) => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
  return (x, z) => x > x0 && x < x1 && z > z0 && z < z1 && inside(x, z, p);
}
