import * as THREE from 'three';

export type Point = [x: number, z: number];
export type ZoneId = 'campus' | 'kiga' | 'grund' | 'ober' | 'gym';
export const ZONES: ZoneId[] = ['campus', 'kiga', 'grund', 'ober', 'gym'];
export interface Box { x0: number; x1: number; z0: number; z1: number }
export interface Spot { x: number; z: number; r: number; to?: ZoneId; station?: string }
export interface Zone {
  id: ZoneId;
  group: THREE.Group;
  /** Where players and, indoors, the camera can be */
  bounds: Box;
  height?: number;
  boxes: Box[];
  walls: Point[][];
  posts: { x: number; z: number; r: number }[];
  spots: Spot[];
  spawn: { x: number; z: number; yaw: number };
}

const materials = new Map<string, THREE.MeshLambertMaterial>();
export function paint(color: string, extra: THREE.MeshLambertMaterialParameters = {}): THREE.MeshLambertMaterial {
  const key = color + JSON.stringify(extra);
  let material = materials.get(key);
  if (!material) materials.set(key, (material = new THREE.MeshLambertMaterial({ color, ...extra })));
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
export const textured = (map: THREE.Texture, extra: THREE.MeshLambertMaterialParameters = {}) => new THREE.MeshLambertMaterial({ map, ...extra });

const unitBox = new THREE.BoxGeometry(1, 1, 1);
const cylinders = new Map<string, THREE.CylinderGeometry>();
type Material = THREE.Material | THREE.Material[];

/** Builds a room or a corner of the campus out of simple shapes. Everything stands on `y`, not around it. */
export class Builder {
  readonly group = new THREE.Group();
  readonly boxes: Box[] = [];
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

/** Pushes a circle out of everything solid in a zone. */
export function collide(zone: Zone, x: number, z: number, r: number): Point {
  const b = zone.bounds;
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
    for (const ring of zone.walls) {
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
