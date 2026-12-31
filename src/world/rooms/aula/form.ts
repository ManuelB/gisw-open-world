import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

type Geometry = THREE.BufferGeometry;
type V3 = [x: number, y: number, z: number];

/** Picture coordinates in metres, seen along the main direction of every face, so that a surface looks the same on all walls */
export function metric(source: Geometry, size: number, turn = false): Geometry {
  const g = source.index ? source.toNonIndexed() : source;
  g.computeBoundingBox();
  const p = g.attributes.position, uv = new Float32Array(p.count * 2), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2);
    n.crossVectors(b.clone().sub(a), c.clone().sub(a));
    const nx = Math.abs(n.x), ny = Math.abs(n.y), nz = Math.abs(n.z);
    [a, b, c].forEach((v, k) => {
      let [s, t] = ny >= nx && ny >= nz ? [v.x, -v.z] : nx > nz ? [v.z, v.y] : [v.x, v.y];
      if (turn) [s, t] = [t, s];
      uv[(i + k) * 2] = s / size; uv[(i + k) * 2 + 1] = t / size;
    });
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}

export const slab = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): Geometry =>
  new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
/** Box with round edges that stands on `y` */
export const soft = (w: number, h: number, d: number, r: number, x: number, y: number, z: number, yaw = 0, segments = 2): Geometry =>
  new RoundedBoxGeometry(w, h, d, segments, r).rotateY(yaw).translate(x, y + h / 2, z);
export const rod = (r: number, h: number, x: number, y: number, z: number, sides = 10, top = r): Geometry => new THREE.CylinderGeometry(top, r, h, sides).translate(x, y + h / 2, z);
export const plate = (w: number, h: number, x: number, y: number, z: number, yaw = 0): Geometry => new THREE.PlaneGeometry(w, h).rotateY(yaw).translate(x, y, z);
export const floor = (x0: number, x1: number, y: number, z0: number, z1: number): Geometry => new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, y, (z0 + z1) / 2);

function extrude(points: [number, number][], depth: number, bevel: number): Geometry {
  const shape = new THREE.Shape(points.map(([u, v]) => new THREE.Vector2(u, v)));
  return new THREE.ExtrudeGeometry(shape, { depth: depth - bevel * 2, bevelEnabled: bevel > 0, bevelSize: bevel, bevelOffset: -bevel, bevelThickness: bevel, bevelSegments: 1, curveSegments: 10 }).translate(0, 0, bevel);
}
/** Side view (z, y) that is as thick as x0 … x1, with chamfered edges */
export const sideways = (points: [z: number, y: number][], x0: number, x1: number, bevel = 0.025): Geometry => extrude(points.map(([z, y]) => [-z, y]), x1 - x0, bevel).rotateY(Math.PI / 2).translate(x0, 0, 0);
/** Front view (x, y) from z0 to z1 */
export const frontal = (points: [x: number, y: number][], z0: number, z1: number, bevel = 0.025): Geometry => extrude(points, z1 - z0, bevel).translate(0, 0, z0);
/** Plan (x, z) from y0 to y1 */
export const upright = (points: [x: number, z: number][], y0: number, y1: number, bevel = 0): Geometry => extrude(points.map(([x, z]) => [x, -z]), y1 - y0, bevel).rotateX(-Math.PI / 2).translate(0, y0, 0);

/** Round bar along a line with corners */
export function pipe(points: V3[], r: number, sides = 8): Geometry {
  const parts: Geometry[] = [], up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion();
  points.forEach((p, i) => {
    const a = new THREE.Vector3(...p);
    if (i && i < points.length - 1 && r > 0.012) parts.push(new THREE.SphereGeometry(r, sides, Math.max(4, sides >> 1)).translate(...p));
    if (i === points.length - 1) return;
    const d = new THREE.Vector3(...points[i + 1]).sub(a), l = d.length();
    parts.push(new THREE.CylinderGeometry(r, r, l, sides).translate(0, l / 2, 0).applyQuaternion(q.setFromUnitVectors(up, d.normalize())).translate(...p));
  });
  return mergeGeometries(parts.map((g) => g.toNonIndexed()));
}

/** Part of a round wall. Angles as in cos/sin of (x, z). Pictures run around it. */
export function roundWall(cx: number, cz: number, r0: number, r1: number, y0: number, y1: number, a0: number, a1: number, size: number, segments = 32): Geometry {
  const position: number[] = [], uv: number[] = [], normal: number[] = [];
  const quad = (a: V3, b: V3, c: V3, d: V3, na: V3, nb: V3, ua: [number, number], ub: [number, number], v0: number, v1: number) => {
    for (const [p, n, u, v] of [[a, na, ua[0], v0], [b, nb, ub[0], v0], [c, nb, ub[1], v1], [a, na, ua[0], v0], [c, nb, ub[1], v1], [d, na, ua[1], v1]] as const) { position.push(...p); normal.push(...n); uv.push(u, v); }
  };
  for (let i = 0; i < segments; i++) {
    const s = a0 + ((a1 - a0) * i) / segments, e = a0 + ((a1 - a0) * (i + 1)) / segments, [cs, ss, ce, se] = [Math.cos(s), Math.sin(s), Math.cos(e), Math.sin(e)];
    const at = (r: number, c: number, sn: number, y: number): V3 => [cx + c * r, y, cz + sn * r], us = (s * r1) / size, ue = (e * r1) / size;
    quad(at(r1, ce, se, y0), at(r1, cs, ss, y0), at(r1, cs, ss, y1), at(r1, ce, se, y1), [ce, 0, se], [cs, 0, ss], [ue, ue], [us, us], y0 / size, y1 / size);
    quad(at(r0, cs, ss, y0), at(r0, ce, se, y0), at(r0, ce, se, y1), at(r0, cs, ss, y1), [-cs, 0, -ss], [-ce, 0, -se], [us, us], [ue, ue], y0 / size, y1 / size);
    quad(at(r1, ce, se, y1), at(r1, cs, ss, y1), at(r0, cs, ss, y1), at(r0, ce, se, y1), [0, 1, 0], [0, 1, 0], [ue, ue], [us, us], 0, (r1 - r0) / size);
    quad(at(r1, cs, ss, y0), at(r1, ce, se, y0), at(r0, ce, se, y0), at(r0, cs, ss, y0), [0, -1, 0], [0, -1, 0], [us, us], [ue, ue], 0, (r1 - r0) / size);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

/** Cloth with folds that hangs from y1. Broader below. */
export function cloth(w: number, y0: number, y1: number, folds: number, depth: number, x: number, z: number, yaw = 0): Geometry {
  const g = new THREE.PlaneGeometry(w, y1 - y0, folds * 8, 6), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) / w, down = 0.5 - p.getY(i) / (y1 - y0), a = u * folds * Math.PI * 2;
    p.setZ(i, Math.sin(a + Math.sin(u * 17) * 0.7) * depth * (0.55 + 0.45 * down) + Math.sin(u * 5.3 + down * 1.5) * depth * 0.5);
  }
  g.computeVertexNormals();
  return g.rotateY(yaw).translate(x, (y0 + y1) / 2, z);
}

const WHITE = new THREE.Color('#fff');
/** Collects shapes and makes one mesh for each material. Every shape has its own colour, so that all painted things together are one draw call. */
export class Works {
  private readonly lots = new Map<string, { material: THREE.Material; cast: boolean; parts: Geometry[] }>();
  add(material: THREE.Material, shapes: Geometry | Geometry[], color: THREE.ColorRepresentation = WHITE, cast = true): this {
    const c = new THREE.Color(color).toArray(), key = material.uuid + cast;
    let lot = this.lots.get(key);
    if (!lot) this.lots.set(key, (lot = { material, cast, parts: [] }));
    for (const shape of Array.isArray(shapes) ? shapes : [shapes]) {
      const g = shape.index ? shape.toNonIndexed() : shape, count = g.attributes.position.count, colors = new Float32Array(count * 3);
      const own = g.attributes.color; // shade that the shape brings along
      for (let i = 0; i < count; i++) for (let k = 0; k < 3; k++) colors[i * 3 + k] = c[k] * (own ? own.getComponent(i, k) : 1);
      const clean = new THREE.BufferGeometry();
      for (const name of ['position', 'normal', 'uv']) clean.setAttribute(name, g.attributes[name]);
      clean.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      lot.parts.push(clean);
    }
    return this;
  }
  finish(group: THREE.Group): Map<THREE.Material, THREE.Mesh> {
    const made = new Map<THREE.Material, THREE.Mesh>();
    for (const { material, cast, parts } of this.lots.values()) {
      const mesh = new THREE.Mesh(mergeGeometries(parts), material);
      mesh.castShadow = cast; mesh.receiveShadow = true;
      mesh.userData.live = true; // merged already
      group.add(mesh); made.set(material, mesh);
    }
    return made;
  }
}
/** Darker towards places where little light gets. `f` gives 0 … 1 for a point. */
export function shade(source: Geometry, f: (x: number, y: number, z: number) => number): Geometry {
  const g = source.index ? source.toNonIndexed() : source, p = g.attributes.position, colors = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) colors.fill(f(p.getX(i), p.getY(i), p.getZ(i)), i * 3, i * 3 + 3);
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return g;
}

export interface Print { u0: number; v0: number; u1: number; v1: number }
/** Many small pictures on one texture */
export class Sheet {
  readonly canvas: HTMLCanvasElement; private readonly c: CanvasRenderingContext2D; private x = 0; private y = 0; private row = 0;
  constructor(readonly size = 1024) { this.canvas = Object.assign(document.createElement('canvas'), { width: size, height: size }); this.c = this.canvas.getContext('2d')!; }
  put(w: number, h: number, draw: (c: CanvasRenderingContext2D, w: number, h: number) => void): Print {
    if (this.x + w > this.size) { this.x = 0; this.y += this.row + 4; this.row = 0; }
    if (this.y + h > this.size) throw new Error('sheet is full');
    const { c, x, y, size } = this;
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.translate(x, y); draw(c, w, h); c.restore();
    this.x += w + 4; this.row = Math.max(this.row, h);
    return { u0: (x + 0.5) / size, v0: 1 - (y + h - 0.5) / size, u1: (x + w - 0.5) / size, v1: 1 - (y + 0.5) / size };
  }
  texture(): THREE.CanvasTexture { const t = new THREE.CanvasTexture(this.canvas); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
}
/** Flat shape that shows one picture of a sheet */
export function print(g: Geometry, { u0, v0, u1, v1 }: Print): Geometry {
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + (u1 - u0) * uv.getX(i), v0 + (v1 - v0) * uv.getY(i));
  return g;
}
