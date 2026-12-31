import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * Small workshop for this room: hundreds of parts with their own colours end up in one mesh per surface,
 * because the colour sits in the corners of the triangles and not in the material.
 */
export type Stuff = 'matte' | 'satin' | 'metal' | 'glass' | 'liquid' | 'oak' | 'concrete' | 'wall' | 'cloth' | 'glow' | 'air';
export type P3 = [x: number, y: number, z: number];
type Tint = string | ((x: number, y: number, z: number) => THREE.Color);
interface Lot { stuff: Stuff; shadow: boolean; position: number[]; normal: number[]; uv: number[]; color: number[]; index: number[] }
/** Metres that one picture of the surface covers */
const GRAIN: Partial<Record<Stuff, number>> = { oak: 1.4, concrete: 2.7 };
const HARD = new THREE.BoxGeometry(1, 1, 1);
const NO_SHADOW = new Set<Stuff>(['glass', 'liquid', 'glow', 'air', 'wall', 'cloth']);
/** The low sun comes in through the windows in the east and ends here. Whatever stands further in throws no shadow anyway, so it need not be drawn a second time. */
const SUN_ENDS = 4.4;
const up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), n = new THREE.Vector3(), c = new THREE.Color(), box = new THREE.Box3(), one = new THREE.Vector3(1, 1, 1);

export class Workshop {
  private readonly lots = new Map<string, Lot>();
  private here = new THREE.Matrix4();
  private light = false;
  /** `grounded`: part of the room itself. Its parts get a little darker close to the floor, as real light does it. Moving things say false. */
  constructor(private readonly grounded = true) {}

  /** Everything built inside stands around the given place. */
  at(x: number, y: number, z: number, yaw: number, build: () => void, size = 1): void {
    const before = this.here;
    this.here = before.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(up, yaw), new THREE.Vector3().setScalar(size)));
    build();
    this.here = before;
  }
  /** Small things without a shadow of their own, that halves their price. */
  small(build: () => void): void { const before = this.light; this.light = true; build(); this.light = before; }
  put(stuff: Stuff, geometry: THREE.BufferGeometry, tint: Tint, x = 0, y = 0, z = 0, turn: P3 = [0, 0, 0], size: P3 | number = 1): void {
    const local = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)), typeof size === 'number' ? new THREE.Vector3().setScalar(size) : new THREE.Vector3(...size));
    const matrix = this.here.clone().multiply(local), forNormals = new THREE.Matrix3().getNormalMatrix(matrix);
    if (!geometry.boundingBox) geometry.computeBoundingBox();
    const shadow = this.grounded && !this.light && !NO_SHADOW.has(stuff) && box.copy(geometry.boundingBox!).applyMatrix4(matrix).max.x > SUN_ENDS, key = `${stuff}|${shadow}`;
    let lot = this.lots.get(key);
    if (!lot) this.lots.set(key, (lot = { stuff, shadow, position: [], normal: [], uv: [], color: [], index: [] }));
    const first = lot.position.length / 3;
    const { position, normal, uv } = geometry.attributes, grain = GRAIN[stuff], sx = typeof size === 'number' ? size : size[0], sy = typeof size === 'number' ? size : size[1], sz = typeof size === 'number' ? size : size[2];
    if (typeof tint === 'string') c.set(tint);
    for (let i = 0; i < position!.count; i++) {
      v.fromBufferAttribute(position!, i); n.fromBufferAttribute(normal!, i);
      if (grain) { // seen from the side it faces most, in real size
        const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z), px = v.x * sx + x, py = v.y * sy + y, pz = v.z * sz + z;
        const [a, b] = ax > ay && ax > az ? [pz, py] : ay > az ? [pz, px] : [px, py];
        lot.uv.push(a / grain, b / grain);
      } else lot.uv.push(uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0);
      v.applyMatrix4(matrix); n.applyMatrix3(forNormals).normalize();
      lot.position.push(v.x, v.y, v.z); lot.normal.push(n.x, n.y, n.z);
      const color = typeof tint === 'string' ? c : tint(v.x, v.y, v.z), dark = this.grounded && !NO_SHADOW.has(stuff) ? 0.7 + 0.3 * Math.min(1, Math.max(0, v.y) / 0.55) : 1;
      lot.color.push(color.r * dark, color.g * dark, color.b * dark);
    }
    const flip = matrix.determinant() < 0, { index } = geometry, count = index ? index.count : position!.count;
    for (let i = 0; i < count; i += 3) {
      const [p, q, r] = index ? [index.getX(i), index.getX(i + 1), index.getX(i + 2)] : [i, i + 1, i + 2];
      lot.index.push(first + p, first + (flip ? r : q), first + (flip ? q : r));
    }
  }
  /** Box with soft edges that stands on `y`. Up to 2 mm the edge is not worth its triangles. */
  box(stuff: Stuff, w: number, h: number, d: number, x: number, y: number, z: number, tint: Tint, edge = 0.006, turn?: P3): void {
    if (edge <= 0.002) this.put(stuff, HARD, tint, x, y + h / 2, z, turn, [w, h, d]); else this.put(stuff, softBox(w, h, d, Math.min(edge, w / 2.1, h / 2.1, d / 2.1)), tint, x, y + h / 2, z, turn);
  }
  /** Round thing that stands on `y`: list of [radius, height] from bottom to top */
  round(stuff: Stuff, profile: [number, number][], tint: Tint, x: number, y: number, z: number, sides = 16, turn?: P3): void {
    this.put(stuff, lathe(profile, sides), tint, x, y, z, turn);
  }
  pipe(stuff: Stuff, points: P3[], radius: number, tint: Tint, bend = 0.05, sides = 8): void { this.put(stuff, pipe(points, radius, bend, sides), tint); }

  meshes(materials: Record<Stuff, THREE.Material>): THREE.Mesh[] {
    return [...this.lots.values()].map((lot) => {
      const { stuff } = lot;
      const geometry = new THREE.BufferGeometry();
      for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]] as const) geometry.setAttribute(name, new THREE.BufferAttribute(new Float32Array(lot[name]), size));
      geometry.setIndex(lot.index);
      const mesh = new THREE.Mesh(geometry, materials[stuff]);
      mesh.castShadow = lot.shadow;
      mesh.receiveShadow = stuff !== 'glow' && stuff !== 'air';
      mesh.renderOrder = stuff === 'glass' ? 3 : stuff === 'air' ? 4 : 0;
      mesh.userData.live = true; // is one piece already, bake() need not copy it
      return mesh;
    });
  }
  /** For things that move: one group of its own */
  group(materials: Record<Stuff, THREE.Material>): THREE.Group {
    const group = new THREE.Group();
    group.add(...this.meshes(materials));
    group.userData.live = true;
    return group;
  }
}

/** Glass that is bright along its edges and in its highlights and clear where one looks straight through. No second picture of the room needed. */
function glass(): THREE.MeshStandardMaterial {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.06, metalness: 0, transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, envMapIntensity: 1.1 });
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
      float rim = 1.0 - abs(dot(normalize(vViewPosition), normal));
      diffuseColor.a = clamp(opacity + 0.6 * rim * rim * rim + dot(totalSpecular, vec3(0.5)), 0.0, 0.92);
      #include <opaque_fragment>`);
  };
  return material;
}
/** Coloured water shines from the inside. Walls and ceiling get the light that a real room throws back and forth. */
function shining(share: number, extra: THREE.MeshStandardMaterialParameters): THREE.MeshStandardMaterial {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, ...extra });
  material.onBeforeCompile = (shader) => { shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n totalEmissiveRadiance += vColor.rgb * ${share.toFixed(2)};`); };
  return material;
}
export function materials(oak: THREE.MeshStandardMaterial, concrete: THREE.MeshStandardMaterial): Record<Stuff, THREE.Material> {
  oak.vertexColors = concrete.vertexColors = true;
  return {
    matte: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }), satin: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.36 }),
    metal: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.24, metalness: 1, envMapIntensity: 1.7 }), glass: glass(), liquid: shining(0.35, { roughness: 0.12 }), wall: shining(0.1, { roughness: 0.9 }), cloth: shining(0.16, { roughness: 0.95, side: THREE.DoubleSide }), oak, concrete,
    glow: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), air: new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, forceSinglePass: true }),
  };
}

// ---------------------------------------------------------------- Shapes

/** Puts triangles together and turns each of them to the outside. */
class Skin {
  readonly position: number[] = []; readonly normal: number[] = []; readonly index: number[] = [];
  vertex(p: P3, m: P3): number { this.position.push(...p); this.normal.push(...m); return this.position.length / 3 - 1; }
  face(...corners: number[]): void { // convex
    const at = (list: number[], i: number) => new THREE.Vector3().fromArray(list, i * 3);
    for (let i = 1; i + 1 < corners.length; i++) {
      const [p, q, r] = [corners[0]!, corners[i]!, corners[i + 1]!], a = at(this.position, p);
      const out = at(this.position, q).sub(a).cross(at(this.position, r).sub(a));
      if (out.lengthSq() < 1e-16) continue;
      if (out.dot(at(this.normal, p).add(at(this.normal, q)).add(at(this.normal, r))) < 0) this.index.push(p, r, q); else this.index.push(p, q, r);
    }
  }
  done(): THREE.BufferGeometry {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.position, 3)); geometry.setAttribute('normal', new THREE.Float32BufferAttribute(this.normal, 3));
    geometry.setIndex(this.index);
    return geometry;
  }
}
const shapes = new Map<string, THREE.BufferGeometry>();
const keep = (key: string, make: () => THREE.BufferGeometry) => { let shape = shapes.get(key); if (!shape) shapes.set(key, (shape = make())); return shape; };

/** 44 triangles, but the light runs softly around every edge */
export const softBox = (w: number, h: number, d: number, r: number) => keep(`box${[w, h, d, r].join()}`, () => {
  const skin = new Skin(), half = [w / 2, h / 2, d / 2], ids = new Map<string, number>();
  const signs = [-1, 1];
  for (let a = 0; a < 3; a++) for (const s of signs) for (const t of signs) for (const u of signs) {
    const b = (a + 1) % 3, e = (a + 2) % 3, p: P3 = [0, 0, 0], m: P3 = [0, 0, 0];
    p[a] = s * half[a]!; p[b] = t * (half[b]! - r); p[e] = u * (half[e]! - r); m[a] = s;
    const corner = [0, 0, 0]; corner[a] = s; corner[b] = t; corner[e] = u;
    ids.set(`${a}|${corner.join()}`, skin.vertex(p, m));
  }
  const id = (a: number, x: number, y: number, z: number) => ids.get(`${a}|${[x, y, z].join()}`)!;
  for (const s of signs) {
    skin.face(id(0, s, -1, -1), id(0, s, 1, -1), id(0, s, 1, 1), id(0, s, -1, 1));
    skin.face(id(1, -1, s, -1), id(1, 1, s, -1), id(1, 1, s, 1), id(1, -1, s, 1));
    skin.face(id(2, -1, -1, s), id(2, 1, -1, s), id(2, 1, 1, s), id(2, -1, 1, s));
    for (const t of signs) {
      skin.face(id(0, s, t, -1), id(0, s, t, 1), id(1, s, t, 1), id(1, s, t, -1));
      skin.face(id(0, s, -1, t), id(0, s, 1, t), id(2, s, 1, t), id(2, s, -1, t));
      skin.face(id(1, -1, s, t), id(1, 1, s, t), id(2, 1, s, t), id(2, -1, s, t));
      for (const u of signs) skin.face(id(0, s, t, u), id(1, s, t, u), id(2, s, t, u));
    }
  }
  return skin.done();
});

/** Plate with round corners, for table tops, screens and rugs. Its middle is in the middle. */
export const plate = (w: number, h: number, d: number, corner: number, edge = 0.006, steps = 4) => keep(`plate${[w, h, d, corner, edge, steps].join()}`, () => {
  const ring = (inset: number): [number, number][] => [0, 1, 2, 3].flatMap((k) => Array.from({ length: steps + 1 }, (_, i): [number, number] => {
    const a = ((k + i / steps) * Math.PI) / 2, sx = [1, -1, -1, 1][k]!, sz = [1, 1, -1, -1][k]!;
    return [sx * (w / 2 - corner) + Math.cos(a) * (corner - inset), sz * (d / 2 - corner) + Math.sin(a) * (corner - inset)];
  }));
  return prism(ring(0), ring(edge), h, edge);
});
/** Upright body over an outline, `inner` is the outline of the slightly smaller flat top and bottom. */
export function prism(outline: [number, number][], inner: [number, number][], h: number, edge: number): THREE.BufferGeometry {
  const skin = new Skin(), count = outline.length;
  const sides = outline.map(([x, z], i) => { const [ax, az] = outline[(i + count - 1) % count]!, [bx, bz] = outline[(i + 1) % count]!, l = Math.hypot(bx - ax, bz - az) || 1; const sign = area(outline) > 0 ? 1 : -1; return [(sign * (bz - az)) / l, (-sign * (bx - ax)) / l, x, z] as const; });
  const rings = ([[inner, h / 2, 1], [outline, h / 2 - edge, 0], [outline, -h / 2 + edge, 0], [inner, -h / 2, -1]] as const).map(([ring, y, ny]) => ring.map(([x, z], i) => skin.vertex([x, y, z], ny ? [0, ny, 0] : [sides[i]![0], 0, sides[i]![1]])));
  for (let k = 0; k < 3; k++) for (let i = 0; i < count; i++) skin.face(rings[k]![i]!, rings[k]![(i + 1) % count]!, rings[k + 1]![(i + 1) % count]!, rings[k + 1]![i]!);
  skin.face(...rings[0]!); skin.face(...rings[3]!);
  return skin.done();
}
const area = (ring: [number, number][]) => ring.reduce((sum, [x, z], i) => { const [a, b] = ring[(i + 1) % ring.length]!; return sum + x * b - a * z; }, 0);

/** Like LatheGeometry, but sharp corners of the profile stay sharp. */
export function lathe(profile: [number, number][], sides = 16): THREE.BufferGeometry {
  return keep(`lathe${profile.join(';')}|${sides}`, () => {
    const skin = new Skin(), parts = profile.slice(1).map(([r, y], i) => { const dr = r - profile[i]![0], dy = y - profile[i]![1], l = Math.hypot(dr, dy) || 1; return [dy / l, -dr / l] as const; });
    const blend = (i: number, k: number): readonly [number, number] => { // normal of part i at its lower (k = 0) or upper end
      const [a, b] = parts[i]!, other = parts[i + (k ? 1 : -1)];
      if (!other || a * other[0] + b * other[1] < 0.6) return [a, b];
      const l = Math.hypot(a + other[0], b + other[1]); return [(a + other[0]) / l, (b + other[1]) / l];
    };
    parts.forEach((_, i) => {
      const rows = [0, 1].map((k) => { const [r, y] = profile[i + k]!, [nr, ny] = blend(i, k); return Array.from({ length: sides + 1 }, (_s, j) => { const a = (j / sides) * Math.PI * 2; return skin.vertex([Math.cos(a) * r, y, Math.sin(a) * r], [Math.cos(a) * nr, ny, Math.sin(a) * nr]); }); });
      for (let j = 0; j < sides; j++) { const [p, q, r, s] = [rows[0]![j]!, rows[0]![j + 1]!, rows[1]![j + 1]!, rows[1]![j]!]; if (profile[i]![0] > 0) skin.index.push(p, r, q); if (profile[i + 1]![0] > 0) skin.index.push(p, s, r); }
    });
    return skin.done();
  });
}

/** Tube along a line whose corners are rounded with the radius `bend` */
export function pipe(points: P3[], radius: number, bend = 0.05, sides = 8, steps = bend > 0.08 ? 5 : 3): THREE.BufferGeometry {
  const corners = points.map((p) => new THREE.Vector3(...p)), path: THREE.Vector3[] = [corners[0]!];
  for (let i = 1; i + 1 < corners.length; i++) {
    const p = corners[i]!, before = corners[i - 1]!.clone().sub(p), after = corners[i + 1]!.clone().sub(p), r = Math.min(bend, before.length() * 0.48, after.length() * 0.48);
    const a = p.clone().add(before.setLength(r)), b = p.clone().add(after.setLength(r));
    if (r < 1e-4) { path.push(p); continue; }
    for (let k = 0; k <= steps; k++) { const t = k / steps; path.push(a.clone().multiplyScalar((1 - t) ** 2).addScaledVector(p, 2 * t * (1 - t)).addScaledVector(b, t * t)); }
  }
  path.push(corners.at(-1)!);
  return tube(path, () => radius, sides);
}
/** Tube through all points with a radius that may change */
export function tube(path: THREE.Vector3[], radius: (t: number) => number, sides = 8): THREE.BufferGeometry {
  const skin = new Skin(), side = new THREE.Vector3(), other = new THREE.Vector3();
  const way = (i: number) => path[Math.min(path.length - 1, i + 1)]!.clone().sub(path[Math.max(0, i - 1)]!).normalize();
  const start = way(0);
  side.set(0, 1, 0); if (Math.abs(start.y) > 0.9) side.set(1, 0, 0);
  const rings = path.map((p, i) => {
    const d = way(i), r = radius(i / (path.length - 1));
    side.addScaledVector(d, -side.dot(d)).normalize(); other.crossVectors(d, side);
    return Array.from({ length: sides }, (_, k) => { const a = (k / sides) * Math.PI * 2, m = side.clone().multiplyScalar(Math.cos(a)).addScaledVector(other, Math.sin(a)); return skin.vertex(p.clone().addScaledVector(m, r).toArray(), m.toArray()); });
  });
  for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < sides; k++) { const m = (k + 1) % sides; skin.index.push(rings[i]![k]!, rings[i]![m]!, rings[i + 1]![m]!, rings[i]![k]!, rings[i + 1]![m]!, rings[i + 1]![k]!); }
  for (const [i, sign] of [[0, -1], [path.length - 1, 1]] as const) { const d = way(i).multiplyScalar(sign), r = radius(i ? 1 : 0); if (r > 0.001) skin.face(...rings[i]!.map((id) => skin.vertex(new THREE.Vector3().fromArray(skin.position, id * 3).toArray(), d.toArray()))); }
  return skin.done();
}

/** Bent sheet of the given thickness. Rows and columns of points; `closed` joins the last column to the first. */
export function sheet(rows: THREE.Vector3[][], thickness: number, closed = false): THREE.BufferGeometry {
  const skin = new Skin(), last = rows[0]!.length - 1, col = (i: number) => (closed ? (i + last + 1) % (last + 1) : Math.min(last, Math.max(0, i)));
  const normals = rows.map((row, i) => row.map((_, j) => { const a = rows[Math.min(rows.length - 1, i + 1)]![j]!.clone().sub(rows[Math.max(0, i - 1)]![j]!), b = row[col(j + 1)]!.clone().sub(row[col(j - 1)]!); return a.cross(b).normalize(); }));
  const layers = [1, -1].map((s) => rows.map((row, i) => row.map((p, j) => skin.vertex(p.clone().addScaledVector(normals[i]![j]!, (s * thickness) / 2).toArray(), normals[i]![j]!.clone().multiplyScalar(s).toArray()))));
  const wide = closed ? last + 1 : last;
  for (const layer of layers) for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j < wide; j++) skin.face(layer[i]![j]!, layer[i]![col(j + 1)]!, layer[i + 1]![col(j + 1)]!, layer[i + 1]![j]!);
  if (thickness > 0) {
    const rim = (i: number, j: number, k: number, m: number, out: THREE.Vector3) => { const o = out.clone().normalize().toArray(), p = (l: number, a: number, b: number) => skin.vertex(new THREE.Vector3().fromArray(skin.position, layers[l]![a]![b]! * 3).toArray(), o); skin.face(p(0, i, j), p(0, k, m), p(1, k, m), p(1, i, j)); };
    for (const [i, inside] of [[0, 1], [rows.length - 1, rows.length - 2]] as const) for (let j = 0; j < wide; j++) rim(i, j, i, col(j + 1), rows[i]![j]!.clone().sub(rows[inside]![j]!));
    if (!closed) for (const [j, inside] of [[0, 1], [last, last - 1]] as const) for (let i = 0; i + 1 < rows.length; i++) rim(i, j, i + 1, j, rows[i]![j]!.clone().sub(rows[i]![inside]!));
  }
  return skin.done();
}
/** Ball that was pushed and pulled into shape */
export function blob(sides: number, change: (p: THREE.Vector3) => void): THREE.BufferGeometry {
  const ball = new THREE.SphereGeometry(1, sides, Math.round(sides * 0.7));
  ball.deleteAttribute('uv'); ball.deleteAttribute('normal');
  const geometry = mergeVertices(ball, 1e-3), p = new THREE.Vector3(), at = geometry.attributes.position!;
  for (let i = 0; i < at.count; i++) { change(p.fromBufferAttribute(at, i)); at.setXYZ(i, p.x, p.y, p.z); }
  geometry.computeVertexNormals();
  return geometry;
}
export const ball = (sides = 14) => keep(`ball${sides}`, () => new THREE.SphereGeometry(1, sides, Math.max(6, Math.round(sides * 0.7))));
export { one };
