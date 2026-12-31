import * as THREE from 'three';

/** Colour of a part, or a function of the place on the part (for stripes and patches) */
export type Tint = THREE.ColorRepresentation | ((x: number, y: number, z: number) => THREE.ColorRepresentation);
export interface Turn { rx?: number; ry?: number; rz?: number; sx?: number; sy?: number; sz?: number }
/** Part of a picture sheet, see drawings.ts */
export interface Tile { sheet: string; u0: number; v0: number; u1: number; v1: number; ratio: number }
interface Lot { position: number[]; normal: number[]; uv: number[]; color: number[]; index: number[] }

const color = new THREE.Color(), v = new THREE.Vector3(), n = new THREE.Vector3(), box = new THREE.Box3();

/**
 * Collects hundreds of small parts and turns them into one mesh for each material. Colours sit in the corners of the triangles,
 * so all painted things share one material. `shade` then darkens corners and undersides, as in a real room.
 */
export class Maker {
  readonly lots = new Map<string, Lot>();
  private m = new THREE.Matrix4();
  private seed = 1;

  /** Everything built inside of `build` counts from this place. */
  at(x: number, y: number, z: number, yaw: number, build: () => void, turn: Turn = {}): void {
    const before = this.m.clone();
    this.m.multiply(matrix(x, y, z, { ry: yaw, ...turn }));
    build();
    this.m = before;
  }
  add(stuff: string, geometry: THREE.BufferGeometry, tint: Tint, x = 0, y = 0, z = 0, turn: Turn = {}, keepUv = false): void {
    let lot = this.lots.get(stuff);
    if (!lot) this.lots.set(stuff, (lot = { position: [], normal: [], uv: [], color: [], index: [] }));
    const local = matrix(x, y, z, turn), all = this.m.clone().multiply(local), rotate = new THREE.Matrix3().getNormalMatrix(all);
    const from = geometry.attributes.position!, normals = geometry.attributes.normal!, uvs = geometry.attributes.uv, start = lot.position.length / 3;
    const sx = turn.sx ?? 1, sy = turn.sy ?? 1, sz = turn.sz ?? 1;
    geometry.computeBoundingBox();
    box.copy(geometry.boundingBox!);
    const size = [(box.max.x - box.min.x) * sx, (box.max.y - box.min.y) * sy, (box.max.z - box.min.z) * sz], grain = size.indexOf(Math.max(...size));
    const shift = (this.seed = (this.seed * 16807) % 2147483647) / 2147483647;
    if (typeof tint !== 'function') color.set(tint);
    for (let i = 0; i < from.count; i++) {
      v.fromBufferAttribute(from, i); n.fromBufferAttribute(normals, i);
      if (typeof tint === 'function') color.set(tint(v.x, v.y, v.z));
      lot.color.push(color.r, color.g, color.b);
      if (keepUv && uvs) lot.uv.push(uvs.getX(i), uvs.getY(i));
      else { // like cut from one board: the grain runs along the longest side
        const p = [v.x * sx, v.y * sy, v.z * sz], a = [Math.abs(n.x), Math.abs(n.y), Math.abs(n.z)], out = a.indexOf(Math.max(...a)), rest = [0, 1, 2].filter((k) => k !== out);
        const [along, across] = rest[1] === grain || (rest[0] !== grain && size[rest[1]!]! > size[rest[0]!]!) ? [rest[1]!, rest[0]!] : [rest[0]!, rest[1]!];
        lot.uv.push(p[along]! / 1.5 + shift, p[across]! / 0.8 + shift * 7);
      }
      v.applyMatrix4(all); n.applyMatrix3(rotate).normalize();
      lot.position.push(v.x, v.y, v.z); lot.normal.push(n.x, n.y, n.z);
    }
    const flip = all.determinant() < 0, at = geometry.index, count = at?.count ?? from.count;
    for (let i = 0; i < count; i += 3) {
      const a = start + (at?.getX(i) ?? i), b = start + (at?.getX(i + 1) ?? i + 1), c = start + (at?.getX(i + 2) ?? i + 2);
      if (flip) lot.index.push(a, c, b); else lot.index.push(a, b, c);
    }
  }
  /** Box with soft edges. It stands on `y`. */
  box(stuff: string, w: number, h: number, d: number, x: number, y: number, z: number, tint: Tint, r = 0.008, turn: Turn = {}): void {
    this.add(stuff, bevelled(w, h, d, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), tint, x, y + h / 2, z, turn);
  }
  /** Round post, cup or plate, standing on `y` */
  rod(stuff: string, r: number, h: number, x: number, y: number, z: number, tint: Tint, top = r, sides = 12, turn: Turn = {}): void {
    const e = Math.min(0.012, r * 0.3, h * 0.3);
    this.add(stuff, turned([[0, 0], [r - e, 0], [r, e], [top, h - e], [top - e, h], [0, h]], sides), tint, x, y, z, turn);
  }
  ball(stuff: string, r: number, x: number, y: number, z: number, tint: Tint, turn: Turn = {}, detail = 12): void {
    this.add(stuff, sphere(detail), tint, x, y, z, { ...turn, sx: r * (turn.sx ?? 1), sy: r * (turn.sy ?? 1), sz: r * (turn.sz ?? 1) });
  }
  /** Bent pipe, wire or handle */
  wire(stuff: string, points: [number, number, number][], r: number, tint: Tint, steps = 10, sides = 6): void {
    this.add(stuff, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), steps, r, sides), tint);
  }
  /** Board cut along a drawing, standing upright in the x-y plane, `d` thick */
  board(stuff: string, shape: THREE.Shape, d: number, x: number, y: number, z: number, tint: Tint, turn: Turn = {}, curves = 8): void {
    const e = Math.min(0.006, d / 3);
    this.add(stuff, new THREE.ExtrudeGeometry(shape, { depth: d - 2 * e, bevelSize: e, bevelThickness: e, bevelOffset: -e, bevelSegments: 1, curveSegments: curves }).translate(0, 0, -d / 2 + e), tint, x, y, z, turn);
  }
  /** Picture of a sheet, `w` wide, around its middle, facing +z */
  picture(tile: Tile, w: number, x: number, y: number, z: number, turn: Turn = {}, tint: Tint = '#ffffff'): void {
    const h = w / tile.ratio, plane = new THREE.PlaneGeometry(w, h), uv = plane.attributes.uv!;
    for (let i = 0; i < 4; i++) uv.setXY(i, uv.getX(i) ? tile.u1 : tile.u0, uv.getY(i) ? tile.v1 : tile.v0);
    this.add(tile.sheet, plane, tint, x, y, z, turn, true);
  }

  /** Measures how much of the room each point sees (up to `reach` metres) and darkens hidden ones. Returns that measure for the floor. */
  shade(w: number, h: number, d: number, open: (x: number, y: number, z: number) => boolean, skip: string[]): (x: number, y: number, z: number, nx: number, ny: number, nz: number, reach?: number) => number {
    const cell = 0.1, nx = Math.ceil(w / cell), ny = Math.ceil(h / cell), nz = Math.ceil(d / cell), full = new Uint8Array(nx * ny * nz);
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    for (const [stuff, lot] of this.lots) {
      if (skip.includes(stuff)) continue;
      const p = lot.position;
      for (let i = 0; i < lot.index.length; i += 3) {
        a.fromArray(p, lot.index[i]! * 3); b.fromArray(p, lot.index[i + 1]! * 3).sub(a); c.fromArray(p, lot.index[i + 2]! * 3).sub(a);
        const steps = Math.ceil(Math.max(b.length(), c.length()) / 0.08) || 1;
        for (let s = 0; s <= steps; s++) for (let t = 0; t <= steps - s; t++) {
          const x = Math.floor((a.x + (b.x * s + c.x * t) / steps + w / 2) / cell), y = Math.floor((a.y + (b.y * s + c.y * t) / steps) / cell), z = Math.floor((a.z + (b.z * s + c.z * t) / steps + d / 2) / cell);
          if (x >= 0 && y >= 0 && z >= 0 && x < nx && y < ny && z < nz) full[(z * ny + y) * nx + x] = 1;
        }
      }
    }
    const ways: [number, number, number][] = [];
    for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) if (x || y || z) { const l = Math.hypot(x, y, z); ways.push([x / l, y / l, z / l]); }
    const hidden = (px: number, py: number, pz: number, ax: number, ay: number, az: number, reach = 0.7): number => {
      let sum = 0, weight = 0;
      const step = reach / 6;
      for (const [x, y, z] of ways) {
        const facing = x * ax + y * ay + z * az;
        if (facing < 0.15) continue;
        weight += facing;
        for (let i = 0; i < 6; i++) {
          const far = 0.02 + i * step, qx = px + ax * 0.11 + x * far, qy = py + ay * 0.11 + y * far, qz = pz + az * 0.11 + z * far;
          const cx = Math.floor((qx + w / 2) / cell), cy = Math.floor(qy / cell), cz = Math.floor((qz + d / 2) / cell);
          const wall = cx < 0 || cy < 0 || cz < 0 || cx >= nx || cy >= ny || cz >= nz;
          if (wall ? !open(qx, qy, qz) : full[(cz * ny + cy) * nx + cx]) { sum += facing * (1 - i / 7); break; }
          if (wall) break;
        }
      }
      return sum / weight;
    };
    const pictures = ['chalk', 'papers', 'gallery']; // too few corners for soft shadows
    for (const [stuff, { position: p, normal: q, color: k }] of this.lots) {
      if (skip.includes(stuff)) continue;
      for (let i = 0; i < p.length; i += 3) {
        const light = 1 - (stuff === 'wall' ? 0.5 : pictures.includes(stuff) ? 0.2 : 0.72) * hidden(p[i]!, p[i + 1]!, p[i + 2]!, q[i]!, q[i + 1]!, q[i + 2]!);
        k[i] = k[i]! * light; k[i + 1] = k[i + 1]! * light ** 1.04; k[i + 2] = k[i + 2]! * light ** 1.1; // shadows in a room full of wood are warm
      }
    }
    return hidden;
  }
  /** One mesh per material, two if parts of it stand where the sun never comes: those need no shadow. */
  finish(materials: Record<string, THREE.Material>, flat: string[] = [], dark: (x: number, y: number, z: number) => boolean = () => false): THREE.Mesh[] {
    return [...this.lots].flatMap(([stuff, lot]) => {
      const geometry = new THREE.BufferGeometry(), sunny: number[] = [], hidden: number[] = [], p = lot.position;
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      geometry.setAttribute('normal', new THREE.Float32BufferAttribute(lot.normal, 3));
      geometry.setAttribute('uv', new THREE.Float32BufferAttribute(lot.uv, 2));
      geometry.setAttribute('color', new THREE.Float32BufferAttribute(lot.color, 3));
      for (let i = 0; i < lot.index.length; i += 3) { const k = lot.index[i]! * 3; (flat.includes(stuff) || (stuff !== 'wall' && stuff !== 'ceiling' && dark(p[k]!, p[k + 1]!, p[k + 2]!)) ? hidden : sunny).push(lot.index[i]!, lot.index[i + 1]!, lot.index[i + 2]!); }
      return [sunny, hidden].filter((index) => index.length).map((index) => {
        const mesh = new THREE.Mesh(index === sunny ? geometry : new THREE.BufferGeometry().copy(geometry), materials[stuff]);
        mesh.geometry.setIndex(index);
        mesh.name = stuff;
        mesh.receiveShadow = true;
        mesh.castShadow = index === sunny;
        mesh.userData.live = true; // already merged, `bake` has nothing to do here
        return mesh;
      });
    });
  }
}

function matrix(x: number, y: number, z: number, { rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1 }: Turn): THREE.Matrix4 {
  return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(sx, sy, sz));
}
function make(position: number[], normal: number[], index: number[]): THREE.BufferGeometry {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  geometry.setIndex(index);
  return geometry;
}

/** 24 corners, 44 triangles: the narrow edges borrow the direction of the big faces and therefore look round. */
export function bevelled(w: number, h: number, d: number, r: number): THREE.BufferGeometry {
  const half = [w / 2, h / 2, d / 2], position: number[] = [], normal: number[] = [], index: number[] = [];
  const id = (sx: number, sy: number, sz: number, axis: number) => ((sx > 0 ? 4 : 0) + (sy > 0 ? 2 : 0) + (sz > 0 ? 1 : 0)) * 3 + axis;
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) for (let axis = 0; axis < 3; axis++) {
    [sx, sy, sz].forEach((s, k) => { position.push(s * (half[k]! - (k === axis ? 0 : r))); normal.push(k === axis ? s : 0); });
  }
  const face = (...corners: number[]) => { // two triangles or one, always facing outwards
    const p = corners.map((c) => new THREE.Vector3().fromArray(position, c * 3)), out = corners.reduce((sum, c) => sum.add(new THREE.Vector3().fromArray(normal, c * 3)), new THREE.Vector3());
    const right = p[1]!.clone().sub(p[0]!).cross(p[2]!.clone().sub(p[0]!)).dot(out) > 0;
    for (let i = 1; i < corners.length - 1; i++) index.push(corners[0]!, corners[right ? i : i + 1]!, corners[right ? i + 1 : i]!);
  };
  for (const s of [-1, 1]) {
    face(id(s, -1, -1, 0), id(s, 1, -1, 0), id(s, 1, 1, 0), id(s, -1, 1, 0));
    face(id(-1, s, -1, 1), id(1, s, -1, 1), id(1, s, 1, 1), id(-1, s, 1, 1));
    face(id(-1, -1, s, 2), id(1, -1, s, 2), id(1, 1, s, 2), id(-1, 1, s, 2));
    for (const t of [-1, 1]) {
      face(id(s, t, -1, 0), id(s, t, 1, 0), id(s, t, 1, 1), id(s, t, -1, 1));
      face(id(s, -1, t, 0), id(s, 1, t, 0), id(s, 1, t, 2), id(s, -1, t, 2));
      face(id(-1, s, t, 1), id(1, s, t, 1), id(1, s, t, 2), id(-1, s, t, 2));
      for (const u of [-1, 1]) face(id(s, t, u, 0), id(s, t, u, 1), id(s, t, u, 2));
    }
  }
  return make(position, normal, index);
}
/** Shape from a lathe: [radius, height] from bottom to top. Wide parts keep flat light, narrow ones round it. `only`: a single ring of it, for stripes. */
export function turned(profile: [number, number][], sides: number, from = 0, to = Math.PI * 2, only?: number): THREE.BufferGeometry {
  const position: number[] = [], normal: number[] = [], index: number[] = [];
  const lines = profile.slice(1).map(([r, y], i) => { const [q, x] = profile[i]!; return [y - x, q - r] as const; }); // length times direction
  profile.forEach(([r, y], i) => {
    if (only !== undefined && i !== only && i !== only + 1) return;
    const a = lines[i - 1] ?? [0, 0], b = lines[i] ?? [0, 0], out = [a[0] + b[0], a[1] + b[1]] as const, l = Math.hypot(...out) || 1, row = position.length / 3;
    for (let s = 0; s <= sides; s++) {
      const angle = from + (s / sides) * (to - from), c = Math.cos(angle), k = Math.sin(angle);
      position.push(c * r, y, k * r); normal.push((c * out[0]) / l, out[1] / l, (k * out[0]) / l);
      if (row && s < sides) { const q = row + s, p = q - sides - 1; if (profile[i - 1]![0] > 0) index.push(p, q, p + 1); if (r > 0) index.push(p + 1, q, q + 1); }
    }
  });
  return make(position, normal, index);
}
const spheres = new Map<number, THREE.SphereGeometry>();
export function sphere(detail: number): THREE.BufferGeometry {
  let ball = spheres.get(detail);
  if (!ball) spheres.set(detail, (ball = new THREE.SphereGeometry(1, detail, Math.round(detail * 0.7))));
  return ball;
}
/** Board that is bent like the back of a chair: the middle lies `bend` metres further back than the edges. */
export function bent(w: number, h: number, d: number, bend: number, steps = 6): THREE.BufferGeometry {
  const board = new THREE.BoxGeometry(w, h, d, steps, 1, 1), p = board.attributes.position!;
  for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) - bend * (1 - (p.getX(i) / (w / 2)) ** 2));
  board.computeVertexNormals();
  return board;
}
/** Cushion: a rounded square, thick in the middle, thin at the seams */
export function cushion(w: number, d: number, h: number, detail = 16): THREE.BufferGeometry {
  const pad = new THREE.SphereGeometry(1, detail, Math.round(detail * 0.6)), p = pad.attributes.position!;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), k = (Math.hypot(x, z) / Math.max(Math.abs(x), Math.abs(z), 1e-6)) ** 0.8;
    p.setXYZ(i, (x * k * w) / 2, Math.sign(p.getY(i)) * Math.abs(p.getY(i)) ** 0.8 * (h / 2), (z * k * d) / 2);
  }
  pad.computeVertexNormals();
  return pad;
}
/** Subdivided wall, so that corners can become darker. Around its middle, facing +z */
export const wallpaper = (w: number, h: number) => new THREE.PlaneGeometry(w, h, Math.max(1, Math.round(w / 0.26)), Math.max(1, Math.round(h / 0.22)));
export function roundRect(w: number, h: number, r: number | [number, number, number, number], x = -w / 2, y = -h / 2): THREE.Shape {
  const [a, b, c, d] = typeof r === 'number' ? [r, r, r, r] : r, shape = new THREE.Shape(); // bottom left, bottom right, top right, top left
  shape.moveTo(x + a, y); shape.lineTo(x + w - b, y); if (b) shape.absarc(x + w - b, y + b, b, -Math.PI / 2, 0, false);
  shape.lineTo(x + w, y + h - c); if (c) shape.absarc(x + w - c, y + h - c, c, 0, Math.PI / 2, false);
  shape.lineTo(x + d, y + h); if (d) shape.absarc(x + d, y + h - d, d, Math.PI / 2, Math.PI, false);
  shape.lineTo(x, y + a); if (a) shape.absarc(x + a, y + a, a, Math.PI, Math.PI * 1.5, false);
  return shape;
}
export function hole(shape: THREE.Shape, outline: THREE.Shape | THREE.Path): THREE.Shape { shape.holes.push(outline); return shape; }
