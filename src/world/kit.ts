import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export type Point = [x: number, z: number];
export type ZoneId = 'campus' | 'kiga' | 'grund' | 'ober' | 'gym' | 'aula';
export const ZONES: ZoneId[] = ['campus', 'kiga', 'grund', 'ober', 'gym', 'aula'];
export interface Box { x0: number; x1: number; z0: number; z1: number }
/** `yaw`: where people look who come in through this door. Without it they start at the usual place of the room. */
export interface Spot { x: number; z: number; r: number; to?: ZoneId; yaw?: number; station?: string; talk?: true }
/** Something hidden that rewards curiosity. See `Builder.feather`. */
export interface Find { id: string; x: number; y: number; z: number; mesh: THREE.Object3D }
type Triple = [x: number, y: number, z: number];
export interface Light {
  /** File in public/assets/env. Lights and mirrors itself in all materials. */
  env?: string; envIntensity?: number;
  sky: number; sun: number; exposure?: number;
  /** Where the sun stands, seen from the player */
  sunFrom?: [x: number, y: number, z: number];
  /** The sun casts its shadows in exactly this part of the world, instead of around the player. For halls that can be seen as a whole. */
  hall?: { from: Triple; to: Triple };
  background?: string; fog?: { color: string; near: number; far: number };
}
export interface Zone {
  id: ZoneId;
  group: THREE.Group;
  /** Where players and, indoors, the camera can be */
  bounds: Box;
  /** Keeps the camera in a smaller part of the room, for example out of a store room */
  camera?: Box;
  height?: number;
  boxes: Box[];
  walls: Point[][];
  posts: { x: number; z: number; r: number }[];
  spots: Spot[];
  spawn: { x: number; z: number; yaw: number };
  light: Light;
  finds: Find[];
  /** Height of the floor in metres, for steps, stages and hills. Nobody can walk up more than STEP at once. */
  /** `from`: only what is below this height counts. The camera under a balcony asks for the ground, not for the balcony. */
  ground?: (x: number, z: number, from?: number) => number;
  /** Height of whatever stands there: columns, parapets, galleries. The camera stays in front of it or looks over it. */
  top?: (x: number, z: number) => number;
  /** Runs before every picture while somebody is here. Must be cheap. `people` are the players in this place, ourselves first. */
  update?: (dt: number, seconds: number, people: readonly THREE.Vector3[]) => void;
}
export const STEP = 0.45;

const materials = new Map<string, THREE.MeshStandardMaterial>();
export function paint(color: string, extra: THREE.MeshStandardMaterialParameters = {}): THREE.MeshStandardMaterial {
  const key = color + JSON.stringify(extra);
  let material = materials.get(key);
  if (!material) materials.set(key, (material = new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...extra })));
  return material;
}

export function picture(width: number, height: number, draw: (c: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const canvas = Object.assign(document.createElement('canvas'), { width, height });
  draw(canvas.getContext('2d')!);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}
export const tiled = (texture: THREE.Texture, x = 1, y = 1) => {
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(x, y);
  return texture;
};
export const textured = (map: THREE.Texture, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ map, roughness: 0.8, ...extra });

const unitBox = new THREE.BoxGeometry(1, 1, 1);
const cylinders = new Map<string, THREE.CylinderGeometry>();
type Material = THREE.Material | THREE.Material[];

/** Builds a room or a corner of the campus out of simple shapes. Everything stands on `y`, not around it. */
export class Builder {
  readonly group = new THREE.Group();
  readonly boxes: Box[] = [];
  readonly finds: Find[] = [];
  constructor(readonly ox = 0, readonly oz = 0) { this.group.position.set(ox, 0, oz); }

  mesh(geometry: THREE.BufferGeometry, material: Material, x: number, y: number, z: number, shadow = true): THREE.Mesh {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    this.group.add(mesh);
    return mesh;
  }
  box(w: number, h: number, d: number, x: number, y: number, z: number, material: Material | string, shadow = true): THREE.Mesh {
    const mesh = this.mesh(unitBox, typeof material === 'string' ? paint(material) : material, x, y + h / 2, z, shadow);
    mesh.scale.set(w, h, d);
    return mesh;
  }
  /** A box nobody can walk through */
  solid(w: number, h: number, d: number, x: number, y: number, z: number, material: Material | string): THREE.Mesh {
    this.block(x, z, w, d);
    return this.box(w, h, d, x, y, z, material);
  }
  block(x: number, z: number, w: number, d: number): void {
    this.boxes.push({ x0: this.ox + x - w / 2, x1: this.ox + x + w / 2, z0: this.oz + z - d / 2, z1: this.oz + z + d / 2 });
  }
  tube(top: number, bottom: number, h: number, x: number, y: number, z: number, material: Material | string, sides = 14): THREE.Mesh {
    const key = `${top},${bottom},${h},${sides}`;
    let geometry = cylinders.get(key);
    if (!geometry) cylinders.set(key, (geometry = new THREE.CylinderGeometry(top, bottom, h, sides)));
    return this.mesh(geometry, typeof material === 'string' ? paint(material) : material, x, y + h / 2, z);
  }
  /** Something flat on a wall. `yaw` is the direction it faces: 0 = south (+z), PI/2 = east. */
  panel(w: number, h: number, x: number, y: number, z: number, yaw: number, material: Material): THREE.Mesh {
    const mesh = this.mesh(new THREE.PlaneGeometry(w, h), material, x, y, z, false);
    mesh.rotation.y = yaw;
    return mesh;
  }
  rug(w: number, d: number, x: number, z: number, material: Material, round = false): THREE.Mesh {
    const mesh = this.mesh(round ? new THREE.CircleGeometry(w / 2, 48) : new THREE.PlaneGeometry(w, d), material, x, 0.015, z, false);
    mesh.rotation.x = -Math.PI / 2;
    return mesh;
  }
  /** Hides a golden griffin feather. `id` must never change, players keep their finds. */
  feather(id: string, x: number, y: number, z: number): void {
    gold ??= new THREE.MeshStandardMaterial({ color: '#ffc933', emissive: '#c98a00', emissiveIntensity: 0.55, metalness: 0.5, roughness: 0.3, side: THREE.DoubleSide });
    plume ??= featherShape();
    const mesh = this.mesh(plume, gold, x, y, z);
    mesh.userData.live = true;
    this.finds.push({ id, x: this.ox + x, y, z: this.oz + z, mesh });
  }
  /**
   * Merges everything that never moves into one mesh per material, which is many times faster to draw. Call it once at the end.
   * Left alone: sprites, instances, skinned and invisible meshes, and whatever has `userData.live = true` (also on a parent).
   */
  bake(): void {
    this.group.updateMatrixWorld(true);
    const home = this.group.matrixWorld.clone().invert(), lots = new Map<string, { material: THREE.Material; cast: boolean; receive: boolean; order: number; parts: THREE.BufferGeometry[] }>(), gone: THREE.Mesh[] = [];
    const visit = (o: THREE.Object3D): void => {
      if (o.userData.live || !o.visible) return;
      if (o instanceof THREE.Mesh && !(o instanceof THREE.InstancedMesh) && !(o instanceof THREE.SkinnedMesh) && !Array.isArray(o.material) && !Object.keys(o.geometry.morphAttributes).length) {
        const key = [o.material.uuid, o.castShadow, o.receiveShadow, o.renderOrder, 'color' in o.geometry.attributes].join();
        let lot = lots.get(key);
        if (!lot) lots.set(key, (lot = { material: o.material, cast: o.castShadow, receive: o.receiveShadow, order: o.renderOrder, parts: [] }));
        lot.parts.push(plain(o.geometry, home.clone().multiply(o.matrixWorld)));
        gone.push(o);
      }
      for (const child of o.children) visit(child);
    };
    visit(this.group);
    for (const mesh of gone) { if (mesh.children.length) { const rest = new THREE.Group(); rest.applyMatrix4(mesh.matrix); rest.add(...mesh.children); mesh.parent!.add(rest); } mesh.removeFromParent(); }
    for (const { material, cast, receive, order, parts } of lots.values()) {
      const mesh = new THREE.Mesh(mergeGeometries(parts), material);
      Object.assign(mesh, { castShadow: cast, receiveShadow: receive, renderOrder: order });
      this.group.add(mesh);
    }
  }
}
let gold: THREE.Material | null = null, plume: THREE.BufferGeometry | null = null;
function featherShape(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.26); shape.bezierCurveTo(0.02, -0.1, 0.13, -0.08, 0.12, 0.08); shape.bezierCurveTo(0.11, 0.2, 0.05, 0.27, 0, 0.32);
  shape.bezierCurveTo(-0.09, 0.24, -0.12, 0.14, -0.1, 0.02); shape.lineTo(-0.055, 0.03); shape.bezierCurveTo(-0.08, -0.06, -0.03, -0.1, -0.012, -0.26);
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: 0.012, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 1, curveSegments: 8 });
  return geometry.rotateZ(-0.35);
}
/** Copy in the place where it is seen, with only the attributes that merging needs */
function plain(source: THREE.BufferGeometry, matrix: THREE.Matrix4): THREE.BufferGeometry {
  const geometry = new THREE.BufferGeometry(), count = source.attributes.position!.count;
  for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]] as const) {
    const from = source.attributes[name];
    if (!from && name === 'color') continue;
    const to = new Float32Array(count * size);
    if (from) for (let i = 0; i < count; i++) for (let k = 0; k < size; k++) to[i * size + k] = from.getComponent(i, k); // packed numbers become ordinary ones
    geometry.setAttribute(name, new THREE.BufferAttribute(to, size));
  }
  geometry.setIndex(source.index ? [...source.index.array] : Array.from({ length: count }, (_, i) => i));
  if (!source.attributes.normal) geometry.computeVertexNormals();
  geometry.applyMatrix4(matrix);
  if (matrix.determinant() < 0) { const index = geometry.index!; for (let i = 0; i < index.count; i += 3) { const a = index.getX(i); index.setX(i, index.getX(i + 2)); index.setX(i + 2, a); } }
  return geometry;
}

/** Emoji or word that floats above a place and always faces the camera */
export function floating(text: string, size: number, style: { color?: string; background?: string } = {}): THREE.Sprite {
  const measure = document.createElement('canvas').getContext('2d')!;
  const font = `700 52px Andika, "Noto Color Emoji", sans-serif`;
  measure.font = font;
  const width = Math.ceil(measure.measureText(text).width) + 44, height = 84;
  const map = picture(width, height, (c) => {
    if (style.background) {
      c.fillStyle = style.background;
      c.beginPath();
      c.roundRect(2, 2, width - 4, height - 4, 26);
      c.fill();
    }
    c.font = font;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = style.color ?? '#fff';
    c.fillText(text, width / 2, height / 2 + 4);
  });
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map, depthWrite: false, fog: false }));
  sprite.scale.set((size * width) / height, size, 1);
  return sprite;
}

export function inside(x: number, z: number, ring: Point[]): boolean {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, zi] = ring[i]!, [xj, zj] = ring[j]!;
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) hit = !hit;
  }
  return hit;
}

/** Smallest and largest x and z of every wall, so that a step only looks at walls close by. Walls do not move once they stand. */
const EXTENTS = new WeakMap<Zone, Float64Array>();
function extents(zone: Zone): Float64Array {
  let e = EXTENTS.get(zone);
  if (e?.length === zone.walls.length * 4) return e;
  EXTENTS.set(zone, e = new Float64Array(zone.walls.length * 4));
  zone.walls.forEach((ring, i) => { const xs = ring.map((p) => p[0]), zs = ring.map((p) => p[1]); e!.set([Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)], i * 4); });
  return e;
}
/** Pushes a circle out of everything solid in a zone. */
export function collide(zone: Zone, x: number, z: number, r: number): Point {
  const b = zone.bounds, e = extents(zone);
  for (let pass = 0; pass < 2; pass++) {
    for (const box of zone.boxes) {
      const nx = Math.min(Math.max(x, box.x0), box.x1), nz = Math.min(Math.max(z, box.z0), box.z1);
      const dx = x - nx, dz = z - nz, d = Math.hypot(dx, dz);
      if (d >= r) continue;
      if (d > 1e-6) { x = nx + (dx / d) * r; z = nz + (dz / d) * r; continue; }
      const out = [x - box.x0, box.x1 - x, z - box.z0, box.z1 - z], least = out.indexOf(Math.min(...out));
      if (least === 0) x = box.x0 - r; else if (least === 1) x = box.x1 + r; else if (least === 2) z = box.z0 - r; else z = box.z1 + r;
    }
    for (const p of zone.posts) {
      const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz) || 1e-6;
      if (d < r + p.r) { x = p.x + (dx / d) * (r + p.r); z = p.z + (dz / d) * (r + p.r); }
    }
    for (let w = 0; w < zone.walls.length; w++) {
      if (x + r < e[w * 4]! || x - r > e[w * 4 + 1]! || z + r < e[w * 4 + 2]! || z - r > e[w * 4 + 3]!) continue;
      const ring = zone.walls[w]!;
      for (let i = 0; i < ring.length; i++) {
        const [ax, az] = ring[i]!, [bx, bz] = ring[(i + 1) % ring.length]!;
        const ex = bx - ax, ez = bz - az, s = Math.min(1, Math.max(0, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1)));
        const dx = x - (ax + s * ex), dz = z - (az + s * ez), d = Math.hypot(dx, dz) || 1e-6;
        if (d < r) { x += (dx / d) * (r - d); z += (dz / d) * (r - d); }
      }
    }
  }
  return [Math.min(b.x1 - r, Math.max(b.x0 + r, x)), Math.min(b.z1 - r, Math.max(b.z0 + r, z))];
}
