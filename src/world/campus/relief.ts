import * as THREE from 'three';
import { inside, type Point } from '../kit';
import { fine, grow, nearest } from './mold';
import { ELEMENTARY, GYM_WALL, HALL, KIGA_WALL, NEIGHBOUR, PATCHES, PLANT, PLATFORMS, RAISED, SCIENCE_WALL, UPPER_WALL, WALLS, type Platform } from './plan';

/** The land in steps of 2 m, further out in steps of 16 m */
const STEP = 2, X0 = -208, Z0 = -192, COLS = 169, ROWS = 153, FAR_STEP = 16, FAR0 = -640, FAR_N = 81, FINE = 4, REACH = 2.4;
export const AREA = { x0: X0, z0: Z0, w: (COLS - 1) * STEP, d: (ROWS - 1) * STEP };
interface Cliff { path: Point[]; closed: boolean; box: [number, number, number, number]; roof?: (x: number, z: number) => number }
const boxOf = (path: Point[], more: number): [number, number, number, number] => { const xs = path.map((p) => p[0]), zs = path.map((p) => p[1]); return [Math.min(...xs) - more, Math.max(...xs) + more, Math.min(...zs) - more, Math.max(...zs) + more]; };
const hits = ([x0, x1, z0, z1]: [number, number, number, number], x: number, z: number) => x > x0 && x < x1 && z > z0 && z < z1;

/** Real heights from an airborne survey, cut to shape for walls, stairs, terraces and buildings */
export class Relief {
  private near: Float32Array; private far: Float32Array;
  /** Cells that a wall goes through have 4 x 4 small ones */
  private small = new Map<number, Float32Array>();
  private platforms = new Map<number, Platform[]>();
  private cliffs: Cliff[];
  /** Squares close to walls. Everywhere else the survey is good enough. */
  private busy = new Uint8Array(COLS * ROWS);
  readonly heights: Float32Array;

  constructor(file: ArrayBuffer, more: Platform[] = []) {
    const all = new Int16Array(file), size = COLS * ROWS;
    this.near = Float32Array.from(all.subarray(0, size), (v) => v / 100); this.far = Float32Array.from(all.subarray(size), (v) => v / 100);
    const rings: [Point[], Platform['y']?][] = [[UPPER_WALL], [SCIENCE_WALL], [GYM_WALL], [HALL], [ELEMENTARY], [KIGA_WALL], [PLANT], [NEIGHBOUR], ...PLATFORMS.map((p): [Point[], Platform['y']] => [p.ring, p.y])];
    this.cliffs = [...rings.map(([path, roof]): Cliff => ({ path, closed: true, box: boxOf(path, REACH), ...(roof && { roof }) })), ...Object.values(WALLS).map((path): Cliff => ({ path, closed: false, box: boxOf(path, REACH) }))];
    for (const c of this.cliffs) {
      for (const [x, z] of fine(c.path, 1.6, c.closed)) for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) this.busy[this.cell(x + i * STEP, z + j * STEP)] = 1;
      if (c.roof) for (let x = c.box[0]; x < c.box[1] + STEP; x += STEP) for (let z = c.box[2]; z < c.box[3] + STEP; z += STEP) this.busy[this.cell(x, z)] = 1;
    }
    // At the outer edge the land follows the coarse grid, so that there is no gap
    const h = (this.heights = new Float32Array(size));
    for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) { const x = X0 + i * STEP, z = Z0 + j * STEP; h[j * COLS + i] = i === 0 || j === 0 || i === COLS - 1 || j === ROWS - 1 ? this.distant(x, z) : this.shape(x, z); }
    const cut = new Set<number>();
    for (const { path, closed } of this.cliffs) for (let k = 0; k < path.length - (closed ? 0 : 1); k++) {
      const [ax, az] = path[k]!, [bx, bz] = path[(k + 1) % path.length]!, n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.4);
      for (let s = 0; s <= n; s++) for (const [ox, oz] of [[0.3, 0.3], [-0.3, 0.3], [0.3, -0.3], [-0.3, -0.3]] as const) cut.add(this.cell(ax + ((bx - ax) * s) / n + ox, az + ((bz - az) * s) / n + oz));
    }
    for (const c of cut) {
      const i = c % COLS, j = Math.floor(c / COLS), w = FINE + 1, a = new Float32Array(w * w);
      for (let v = 0; v < w; v++) for (let u = 0; u < w; u++) {
        const edge = (u === 0 && !cut.has(c - 1)) || (u === FINE && !cut.has(c + 1)) || (v === 0 && !cut.has(c - COLS)) || (v === FINE && !cut.has(c + COLS));
        a[v * w + u] = edge ? this.triangle(h[c]!, h[c + 1]!, h[c + COLS]!, h[c + COLS + 1]!, u / FINE, v / FINE) : this.shape(X0 + (i + u / FINE) * STEP, Z0 + (j + v / FINE) * STEP);
      }
      this.small.set(c, a);
    }
    for (const p of [...PLATFORMS, ...RAISED, ...more]) {
      const [x0, x1, z0, z1] = boxOf(p.ring, 0);
      for (let x = x0; x < x1 + STEP; x += STEP) for (let z = z0; z < z1 + STEP; z += STEP) { const c = this.cell(Math.min(x, x1), Math.min(z, z1)); const list = this.platforms.get(c); if (!list) this.platforms.set(c, [p]); else if (!list.includes(p)) list.push(p); }
    }
  }
  private cell = (x: number, z: number) => Math.floor((z - Z0) / STEP) * COLS + Math.floor((x - X0) / STEP);
  /** Both halves of a square */
  private triangle = (a: number, b: number, c: number, d: number, u: number, v: number) => (u + v < 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v));
  private distant(x: number, z: number): number {
    const u = Math.min(FAR_N - 1.001, Math.max(0, (x - FAR0) / FAR_STEP)), v = Math.min(FAR_N - 1.001, Math.max(0, (z - FAR0) / FAR_STEP)), i = Math.floor(u), j = Math.floor(v), k = j * FAR_N + i, f = this.far;
    return this.triangle(f[k]!, f[k + 1]!, f[k + FAR_N]!, f[k + FAR_N + 1]!, u - i, v - j);
  }
  /** Survey, with the places below buildings filled in */
  private raw(x: number, z: number): number {
    for (const [ring, points] of PATCHES) if (inside(x, z, ring)) { let sum = 0, all = 0; for (const [px, pz, y] of points) { const w = 1 / ((x - px) ** 2 + (z - pz) ** 2 + 0.5); sum += w * y; all += w; } return sum / all; }
    const u = Math.min(COLS - 1.001, Math.max(0, (x - X0) / STEP)), v = Math.min(ROWS - 1.001, Math.max(0, (z - Z0) / STEP)), i = Math.floor(u), j = Math.floor(v), k = j * COLS + i, f = this.near;
    return (f[k]! * (1 - u + i) + f[k + 1]! * (u - i)) * (1 - v + j) + (f[k + COLS]! * (1 - u + i) + f[k + COLS + 1]! * (u - i)) * (v - j);
  }
  /** Close to a wall the height comes from further away on the same side: the survey blurs edges, here they are sharp. */
  private shape(x: number, z: number): number {
    if (!this.busy[this.cell(x, z)]) return this.raw(x, z);
    let best: { d: number; x: number; z: number; side: number; cliff: Cliff } | null = null, top = Infinity;
    for (const cliff of this.cliffs) {
      if (!hits(cliff.box, x, z)) continue;
      const p = nearest(x, z, cliff.path, cliff.closed), within = cliff.closed && inside(x, z, cliff.path);
      if (within && cliff.roof) top = Math.min(top, cliff.roof(x, z) - 0.12);
      if (p.d > REACH) continue;
      if (!best || p.d < best.d) best = { ...p, side: cliff.closed ? 1 : p.side, cliff };
    }
    if (!best) return Math.min(this.raw(x, z), top);
    let nx = x - best.x, nz = z - best.z; const l = Math.hypot(nx, nz);
    if (l < 0.01) { const q = nearest(best.x + 0.01, best.z + 0.01, best.cliff.path, best.cliff.closed); nx = 0.01 * q.side * best.side; nz = nx; }
    else if (best.cliff.closed && inside(x, z, best.cliff.path)) { nx = -nx; nz = -nz; }
    const k = REACH / (Math.hypot(nx, nz) || 1);
    return Math.min(this.raw(best.x + nx * k, best.z + nz * k), top);
  }
  /** Height of the bare ground */
  land(x: number, z: number): number {
    const u = (x - X0) / STEP, v = (z - Z0) / STEP;
    if (!(u > 0 && v > 0 && u < COLS - 1 && v < ROWS - 1)) return this.distant(x, z);
    const i = Math.floor(u), j = Math.floor(v), c = j * COLS + i, a = this.small.get(c);
    if (a) { const p = Math.min(FINE - 1e-6, (u - i) * FINE), q = Math.min(FINE - 1e-6, (v - j) * FINE), s = Math.floor(p), t = Math.floor(q), w = FINE + 1, k = t * w + s; return this.triangle(a[k]!, a[k + 1]!, a[k + w]!, a[k + w + 1]!, p - s, q - t); }
    const h = this.heights;
    return this.triangle(h[c]!, h[c + 1]!, h[c + COLS]!, h[c + COLS + 1]!, u - i, v - j);
  }
  /** Height that people walk on: stairs, balconies and towers as well. Called many times per picture. */
  floor(x: number, z: number): number {
    const list = this.platforms.get(this.cell(x, z));
    if (list) for (let i = list.length - 1; i >= 0; i--) if (inside(x, z, list[i]!.ring)) return list[i]!.y(x, z);
    return this.land(x, z);
  }
  slope(x: number, z: number): THREE.Vector3 {
    const e = 1.2, n = new THREE.Vector3(this.land(x - e, z) - this.land(x + e, z), 2 * e, this.land(x, z - e) - this.land(x, z + e)).normalize();
    return n.y < 0.75 ? n.set(0, 1, 0) : n; // next to a wall
  }
  /** The visible land. Squares below buildings are left out. */
  mesh(near: THREE.Material, far: THREE.Material): THREE.Group {
    const group = new THREE.Group(), covered = [UPPER_WALL, SCIENCE_WALL, GYM_WALL, HALL, ELEMENTARY, KIGA_WALL].map((ring) => grow(ring, -0.3));
    {
      const p: number[] = [], n: number[] = [], index: number[] = [], h = this.heights;
      const vertex = (x: number, y: number, z: number) => { const s = this.slope(x, z); p.push(x, y, z); n.push(s.x, s.y, s.z); return p.length / 3 - 1; };
      const grid = Int32Array.from(h, (y, k) => vertex(X0 + (k % COLS) * STEP, y, Z0 + Math.floor(k / COLS) * STEP));
      const square = (a: number, b: number, c: number, d: number) => index.push(a, c, b, b, c, d);
      for (let j = 0; j < ROWS - 1; j++) for (let i = 0; i < COLS - 1; i++) {
        const c = j * COLS + i, x = X0 + i * STEP, z = Z0 + j * STEP, a = this.small.get(c);
        if (covered.some((r) => inside(x, z, r) && inside(x + STEP, z, r) && inside(x, z + STEP, r) && inside(x + STEP, z + STEP, r))) continue;
        if (!a) { square(grid[c]!, grid[c + 1]!, grid[c + COLS]!, grid[c + COLS + 1]!); continue; }
        const w = FINE + 1, k0 = p.length / 3;
        a.forEach((y, k) => vertex(x + ((k % w) * STEP) / FINE, y, z + (Math.floor(k / w) * STEP) / FINE));
        for (let v = 0; v < FINE; v++) for (let u = 0; u < FINE; u++) { const k = k0 + v * w + u; square(k, k + 1, k + w, k + w + 1); }
      }
      group.add(geometry(p, n, index, near));
    }
    {
      const p: number[] = [], n: number[] = [], index: number[] = [];
      for (let j = 0; j < FAR_N; j++) for (let i = 0; i < FAR_N; i++) { const x = FAR0 + i * FAR_STEP, z = FAR0 + j * FAR_STEP, e = FAR_STEP, s = new THREE.Vector3(this.distant(x - e, z) - this.distant(x + e, z), 2 * e, this.distant(x, z - e) - this.distant(x, z + e)).normalize(); p.push(x, this.far[j * FAR_N + i]!, z); n.push(s.x, s.y, s.z); }
      for (let j = 0; j < FAR_N - 1; j++) for (let i = 0; i < FAR_N - 1; i++) {
        const x = FAR0 + i * FAR_STEP, z = FAR0 + j * FAR_STEP, k = j * FAR_N + i;
        if (x >= AREA.x0 && x < AREA.x0 + AREA.w && z >= AREA.z0 && z < AREA.z0 + AREA.d) continue;
        index.push(k, k + FAR_N, k + 1, k + 1, k + FAR_N, k + FAR_N + 1);
      }
      group.add(geometry(p, n, index, far));
    }
    return group;
  }
}
function geometry(p: number[], n: number[], index: number[], material: THREE.Material): THREE.Mesh {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setIndex(index);
  const mesh = new THREE.Mesh(g, material);
  mesh.receiveShadow = true;
  mesh.matrixAutoUpdate = false;
  return mesh;
}
