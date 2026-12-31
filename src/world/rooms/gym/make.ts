import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { surface } from '../../assets';
import type { Builder } from '../../kit';
import { sunlit, type Mirror } from './light';

/** `matte` … `metal` are plain colours, the next ones have a picture that shows their tint, `glow` needs no light. */
export type Kind = 'matte' | 'satin' | 'metal' | 'wood' | 'pier' | 'blocks' | 'glow';
export type Materials = Record<Kind, THREE.Material>;
export type V3 = [x: number, y: number, z: number];

export async function materials(ox: number, mirror: Mirror): Promise<Materials> {
  const more: THREE.MeshStandardMaterialParameters = { vertexColors: true, envMap: mirror.soft.texture, envMapIntensity: 1.7 };
  const [wood, pier, blocks] = await Promise.all([surface('gym/wood', [1, 1], more), surface('gym/pier', [0.5, 0.5], more), surface('gym/blocks', [0.625, 0.625], more)]);
  wood.roughness = 0.75;
  const plain = (roughness: number, metalness = 0) => sunlit(new THREE.MeshStandardMaterial({ roughness, metalness, ...more }), ox);
  return { matte: plain(0.88), satin: plain(0.42), metal: plain(0.34, 0.85), wood: sunlit(wood, ox), pier: sunlit(pier, ox), blocks: sunlit(blocks, ox), glow: new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }) };
}

const boxes = new Map<string, THREE.BufferGeometry>();
/** Box with soft edges */
export function soft(w: number, h: number, d: number, radius = 0.02, segments = 1): THREE.BufferGeometry {
  const key = [w, h, d, radius, segments].join();
  let g = boxes.get(key);
  if (!g) boxes.set(key, (g = new RoundedBoxGeometry(w, h, d, segments, radius)));
  return g;
}
export const bar = (radius: number, length: number, sides = 10) => new THREE.CylinderGeometry(radius, radius, length, sides);
/** Bent pipe through all points */
export function pipe(points: V3[], radius: number, sides = 8, steps = points.length * 5, tension = 0.1): THREE.TubeGeometry {
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', tension), steps, radius, sides);
}
/** Straight rod between two points */
export function rod(a: V3, b: V3, radius: number, sides = 8): THREE.BufferGeometry {
  const from = new THREE.Vector3(...a), to = new THREE.Vector3(...b), way = to.clone().sub(from), g = new THREE.CylinderGeometry(radius, radius, way.length(), sides);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), way.normalize()));
  return g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
}

const color = new THREE.Color(), v = new THREE.Vector3(), n = new THREE.Vector3(), matrix = new THREE.Matrix4(), turn = new THREE.Euler(), q = new THREE.Quaternion(), normals = new THREE.Matrix3();
/** Puts shapes into the hall. Their colour lies in the corners, so that everything of one kind is a single draw call, and so does the light that a corner gets. */
export class Maker {
  constructor(readonly b: Builder, readonly kinds: Materials, private readonly shade: (p: THREE.Vector3, n: THREE.Vector3) => number) {}

  put(kind: Kind, shape: THREE.BufferGeometry, tint: THREE.ColorRepresentation, at: V3, rotate: V3 = [0, 0, 0], shadow = true): THREE.Mesh {
    // copy() and not clone(), which would build a default shape first
    const g = new THREE.BufferGeometry().copy(shape), position = g.attributes.position!, normal = g.attributes.normal!, colors = new Float32Array(position.count * 3), textured = kind === 'wood' || kind === 'pier' || kind === 'blocks';
    if (textured) metres(g, kind === 'blocks');
    matrix.compose(v.set(...at), q.setFromEuler(turn.set(...rotate)), n.set(1, 1, 1));
    normals.getNormalMatrix(matrix);
    color.set(tint);
    for (let i = 0; i < position.count; i++) {
      const s = kind === 'glow' ? 1 : this.shade(v.fromBufferAttribute(position, i).applyMatrix4(matrix), n.fromBufferAttribute(normal, i).applyMatrix3(normals).normalize());
      colors.set([color.r * s, color.g * s, color.b * s], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const mesh = this.b.mesh(g, this.kinds[kind], at[0], at[1], at[2], shadow && kind !== 'glow');
    mesh.rotation.set(...rotate);
    return mesh;
  }
  box(kind: Kind, w: number, h: number, d: number, x: number, y: number, z: number, tint: THREE.ColorRepresentation, radius = 0.015, rotate?: V3): THREE.Mesh {
    return this.put(kind, soft(w, h, d, radius), tint, [x, y + h / 2, z], rotate);
  }
  /** Flat piece of wall. `yaw`: where it faces. Fine enough for the light to change along it. */
  wall(kind: Kind, w: number, h: number, x: number, y: number, z: number, yaw: number, tint: THREE.ColorRepresentation, step = 1.1): THREE.Mesh {
    return this.put(kind, new THREE.PlaneGeometry(w, h, Math.max(1, Math.round(w / step)), Math.max(1, Math.round(h / step))), tint, [x, y + h / 2, z], [0, yaw, 0], false);
  }
}
let piece = 0;
/** Lays a picture on a shape so that one unit is one metre. The grain of wood follows the longest side. */
function metres(g: THREE.BufferGeometry, upright: boolean): void {
  g.computeBoundingBox();
  const size = g.boundingBox!.getSize(new THREE.Vector3()).toArray(), long = upright ? 0 : size.indexOf(Math.max(...size)), p = g.attributes.position!, m = g.attributes.normal!, uv = new Float32Array(p.count * 2), shift = upright ? 0 : (piece++ * 0.377) % 1;
  for (let i = 0; i < p.count; i++) {
    const at = [p.getX(i), p.getY(i), p.getZ(i)], face = [m.getX(i), m.getY(i), m.getZ(i)].map(Math.abs), out = face.indexOf(Math.max(...face));
    const along = out === long ? (long + 1) % 3 : long, across = 3 - out - along;
    uv[i * 2] = at[along]! + shift; uv[i * 2 + 1] = at[across]! + shift * 1.7;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

/** Many small drawings in one picture, so that all signs together are one draw call */
export class Atlas {
  readonly texture: THREE.CanvasTexture;
  private readonly c: CanvasRenderingContext2D;
  private x = 0; private y = 0; private row = 0;
  constructor(readonly w: number, readonly h: number) {
    const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h });
    this.c = canvas.getContext('2d')!;
    this.texture = new THREE.CanvasTexture(canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.anisotropy = 8;
  }
  /** Draws something `w` x `h` pixels large and gives a surface of `width` metres that shows it */
  plane(w: number, h: number, width: number, draw: (c: CanvasRenderingContext2D) => void): THREE.PlaneGeometry {
    const pad = 4;
    if (this.x + w + pad > this.w) { this.x = 0; this.y += this.row; this.row = 0; }
    if (this.y + h + pad > this.h) throw new Error('Atlas is full');
    const c = this.c, x = this.x + pad / 2, y = this.y + pad / 2;
    c.save(); c.translate(x, y); c.beginPath(); c.rect(0, 0, w, h); c.clip(); draw(c); c.restore();
    this.x += w + pad; this.row = Math.max(this.row, h + pad);
    const g = new THREE.PlaneGeometry(width, (width * h) / w), uv = g.attributes.uv!;
    for (let i = 0; i < 4; i++) uv.setXY(i, (x + uv.getX(i) * w) / this.w, 1 - (y + (1 - uv.getY(i)) * h) / this.h);
    return g;
  }
}
