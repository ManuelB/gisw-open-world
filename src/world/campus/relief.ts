import * as THREE from 'three';
import { inside, type Point } from '../kit';
import { area, fine } from './mold';
import { ELEMENTARY, GYM_WALL, HALL, KIGA_WALL, NEIGHBOUR, PATCHES, PLANT, PLATFORMS, RAISED, SCIENCE_WALL, UPPER_WALL, WALLS, type Platform } from './plan';

/** The land in steps of 2 m, further out in steps of 16 m */
const STEP = 2, X0 = -208, Z0 = -192, COLS = 169, ROWS = 153, FAR_STEP = 16, FAR0 = -640, FAR_N = 81, FINE = 4, REACH = 2.4;
export const AREA = { x0: X0, z0: Z0, w: (COLS - 1) * STEP, d: (ROWS - 1) * STEP };
interface Cliff { path: Point[]; closed: boolean; box: [number, number, number, number]; roof?: (x: number, z: number) => number }
interface Edge { cliff: Cliff; ax: number; az: number; ex: number; ez: number; l2: number }
const boxOf = (path: Point[], more: number): [number, number, number, number] => { const xs = path.map((p) => p[0]), zs = path.map((p) => p[1]); return [Math.min(...xs) - more, Math.max(...xs) + more, Math.min(...zs) - more, Math.max(...zs) + more]; };
const hits = ([x0, x1, z0, z1]: [number, number, number, number], x: number, z: number) => x > x0 && x < x1 && z > z0 && z < z1;

/** Real heights from an airborne survey, cut to shape for walls, stairs, terraces and buildings */
export class Relief {
  private near: Float32Array; private far: Float32Array;
  /** Cells that a wall goes through have 4 x 4 small ones with two triangles each. Every triangle has its own three heights, so the ground can jump at the wall. */
  private small = new Map<number, Float32Array>();
  private platforms = new Map<number, Platform[]>();
  private cliffs: Cliff[];
  /** Walls near a square. Everywhere else the survey is good enough. */
  private busy = new Map<number, Edge[]>();
  private roofs = new Map<number, Cliff[]>();
  readonly heights: Float32Array;

  constructor(file: ArrayBuffer, more: Platform[] = []) {
    const all = new Int16Array(file), size = COLS * ROWS;
    this.near = Float32Array.from(all.subarray(0, size), (v) => v / 100); this.far = Float32Array.from(all.subarray(size), (v) => v / 100);
    const rings: [Point[], Platform['y']?][] = [[UPPER_WALL], [SCIENCE_WALL], [GYM_WALL], [HALL], [ELEMENTARY], [KIGA_WALL], [PLANT], [NEIGHBOUR], ...PLATFORMS.map((p): [Point[], Platform['y']] => [p.ring, p.below ?? p.y])];
    this.cliffs = [...rings.map(([path, roof]): Cliff => ({ path, closed: true, box: boxOf(path, REACH), ...(roof && { roof }) })), ...Object.values(WALLS).map((path): Cliff => ({ path, closed: false, box: boxOf(path, REACH) }))];
    const into = <T>(map: Map<number, T[]>, c: number, item: T) => { const list = map.get(c); if (!list) map.set(c, [item]); else if (!list.includes(item)) list.push(item); };
    for (const cliff of this.cliffs) {
      const { path, closed, roof, box } = cliff;
      for (let k = 0; k < path.length - (closed ? 0 : 1); k++) {
        const [ax, az] = path[k]!, [bx, bz] = path[(k + 1) % path.length]!, edge: Edge = { cliff, ax, az, ex: bx - ax, ez: bz - az, l2: (bx - ax) ** 2 + (bz - az) ** 2 || 1 };
        for (const [x, z] of fine([[ax, az], [bx, bz]], 1.6)) for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) into(this.busy, this.cell(x + i * STEP, z + j * STEP), edge);
      }
      if (roof) for (let x = box[0]; x < box[1] + STEP; x += STEP) for (let z = box[2]; z < box[3] + STEP; z += STEP) into(this.roofs, this.cell(x, z), cliff);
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
      const i = c % COLS, j = Math.floor(c / COLS), w = FINE + 1, y = new Float32Array(w * w), a = new Float32Array(FINE * FINE * 6), x0 = X0 + i * STEP, z0 = Z0 + j * STEP, s = STEP / FINE;
      const edge = (u: number, v: number) => (u === 0 && !cut.has(c - 1)) || (u === FINE && !cut.has(c + 1)) || (v === 0 && !cut.has(c - COLS)) || (v === FINE && !cut.has(c + COLS));
      const close = Array.from({ length: w * w }, () => false);
      for (let v = 0; v < w; v++) for (let u = 0; u < w; u++) { const k = v * w + u, x = x0 + u * s, z = z0 + v * s; if (edge(u, v)) y[k] = this.triangle(h[c]!, h[c + 1]!, h[c + COLS]!, h[c + COLS + 1]!, u / FINE, v / FINE); else { y[k] = this.shape(x, z); close[k] = this.gap < 0.75; } }
      for (let v = 0; v < FINE; v++) for (let u = 0; u < FINE; u++) for (const half of [0, 1]) {
        const corners = half ? [[1, 0], [0, 1], [1, 1]] : [[0, 0], [1, 0], [0, 1]], mx = x0 + (u + (half ? 2 : 1) / 3) * s, mz = z0 + (v + (half ? 2 : 1) / 3) * s;
        corners.forEach(([p, q], n) => { const k = (v + q!) * w + u + p!, x = x0 + (u + p!) * s, z = z0 + (v + q!) * s; a[(v * FINE + u) * 6 + half * 3 + n] = close[k] ? this.shape(x, z, mx, mz) : y[k]!; });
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
  /** Distance to the wall that the last call of `shape` found */
  private gap = Infinity; private hitX = 0; private hitZ = 0;
  /** Close to a wall the height comes from further away on the same side: the survey blurs edges, here they are sharp. */
  private shape(x: number, z: number, mx = x, mz = z): number { // mx, mz: which side of the wall counts
    const c = this.cell(x, z), edges = this.busy.get(c); let top = Infinity, best: Edge | null = null, d2 = REACH * REACH, bx = 0, bz = 0;
    for (const { roof, path, box } of this.roofs.get(c) ?? []) if (hits(box, mx, mz) && inside(mx, mz, path)) top = Math.min(top, roof!(x, z) - 0.12);
    if (edges) for (const e of edges) { const k = Math.min(1, Math.max(0, ((x - e.ax) * e.ex + (z - e.az) * e.ez) / e.l2)), px = e.ax + e.ex * k, pz = e.az + e.ez * k, d = (x - px) ** 2 + (z - pz) ** 2; if (d < d2) { d2 = d; best = e; bx = px; bz = pz; } }
    this.gap = best ? Math.sqrt(d2) : Infinity; this.hitX = bx; this.hitZ = bz;
    if (!best) return Math.min(this.raw(x, z), top);
    let nx = x - bx, nz = z - bz;
    if (best.cliff.closed) { if (this.gap < 0.3) { nx = -best.ez; nz = best.ex; } else if (inside(x, z, best.cliff.path)) { nx = -nx; nz = -nz; } } // buildings: always the ground outside
    else if (this.gap < 0.3) { const right = (mx - bx) * -best.ez + (mz - bz) * best.ex >= 0 ? 1 : -1; nx = -best.ez * right; nz = best.ex * right; }
    const k = REACH / (Math.hypot(nx, nz) || 1);
    return Math.min(this.raw(bx + nx * k, bz + nz * k), top);
  }
  /** Height of the bare ground */
  land(x: number, z: number): number {
    const u = (x - X0) / STEP, v = (z - Z0) / STEP;
    if (!(u > 0 && v > 0 && u < COLS - 1 && v < ROWS - 1)) return this.distant(x, z);
    const i = Math.floor(u), j = Math.floor(v), c = j * COLS + i, a = this.small.get(c);
    if (a) { const p = Math.min(FINE - 1e-6, (u - i) * FINE), q = Math.min(FINE - 1e-6, (v - j) * FINE), s = Math.floor(p), t = Math.floor(q), f = p - s, g = q - t, k = (t * FINE + s) * 6; return f + g < 1 ? a[k]! + (a[k + 1]! - a[k]!) * f + (a[k + 2]! - a[k]!) * g : a[k + 5]! + (a[k + 4]! - a[k + 5]!) * (1 - f) + (a[k + 3]! - a[k + 5]!) * (1 - g); }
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
    const group = new THREE.Group(), covered = [UPPER_WALL, SCIENCE_WALL, GYM_WALL, HALL, ELEMENTARY, KIGA_WALL].map((ring) => area(ring, -0.3));
    {
      const p: number[] = [], n: number[] = [], index: number[] = [], h = this.heights;
      const vertex = (x: number, y: number, z: number) => { const s = this.slope(x, z); p.push(x, y, z); n.push(s.x, s.y, s.z); return p.length / 3 - 1; };
      const grid = Int32Array.from(h, (y, k) => vertex(X0 + (k % COLS) * STEP, y, Z0 + Math.floor(k / COLS) * STEP));
      const square = (a: number, b: number, c: number, d: number) => index.push(a, c, b, b, c, d);
      for (let j = 0; j < ROWS - 1; j++) for (let i = 0; i < COLS - 1; i++) {
        const c = j * COLS + i, x = X0 + i * STEP, z = Z0 + j * STEP, a = this.small.get(c);
        if (covered.some((r) => r(x, z) && r(x + STEP, z) && r(x, z + STEP) && r(x + STEP, z + STEP))) continue;
        if (!a) { square(grid[c]!, grid[c + 1]!, grid[c + COLS]!, grid[c + COLS + 1]!); continue; }
        // Corners close to a wall move onto its line, so the edge is straight. The wall hides the jump.
        const w = FINE + 1, s = STEP / FINE, spot = Array.from({ length: w * w }, (_, k): Point => { const u = k % w, v = Math.floor(k / w), px = x + u * s, pz = z + v * s; if (u % FINE === 0 || v % FINE === 0) { this.shape(px, pz); return this.gap < 0.27 && !((u === 0 && !this.small.has(c - 1)) || (u === FINE && !this.small.has(c + 1)) || (v === 0 && !this.small.has(c - COLS)) || (v === FINE && !this.small.has(c + COLS))) ? [this.hitX, this.hitZ] : [px, pz]; } this.shape(px, pz); return this.gap < 0.27 ? [this.hitX, this.hitZ] : [px, pz]; }), moved = spot.map(([px, pz], k) => px !== x + (k % w) * s || pz !== z + Math.floor(k / w) * s), normal = spot.map(([px, pz]) => this.slope(px, pz));
        for (let v = 0; v < FINE; v++) for (let u = 0; u < FINE; u++) for (const half of [0, 1]) {
          const k = (v * FINE + u) * 6 + half * 3, o = v * w + u, ids = half ? [o + 1, o + w, o + w + 1] : [o, o + 1, o + w], first = p.length / 3, [A, B, C] = ids.map((id) => spot[id]!) as [Point, Point, Point], mx = (A[0] + B[0] + C[0]) / 3, mz = (A[1] + B[1] + C[1]) / 3;
          if (Math.abs((B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0])) < 0.012) continue; // flattened by the wall
          ids.forEach((id, i) => { p.push(spot[id]![0], moved[id] ? this.shape(spot[id]![0], spot[id]![1], mx, mz) : a[k + i]!, spot[id]![1]); n.push(normal[id]!.x, normal[id]!.y, normal[id]!.z); });
          index.push(first, first + 2 - half, first + 1 + half);
        }
        // Where two walls meet, some triangles vanish. A second, lower layer closes the holes.
        for (let v = 0; v < FINE; v++) for (let u = 0; u < FINE; u++) {
          const o = v * w + u, ids = [o, o + 1, o + w, o + w + 1], k = (v * FINE + u) * 6, first = p.length / 3, y = Math.min(...a.subarray(k, k + 6)) - 0.05;
          if (!ids.some((id) => moved[id])) continue;
          for (const id of ids) { p.push(x + (id % w) * s, y, z + Math.floor(id / w) * s); n.push(0, 1, 0); }
          index.push(first, first + 2, first + 1, first + 1, first + 2, first + 3);
        }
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
