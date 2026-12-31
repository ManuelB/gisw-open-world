import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { Builder } from '../../kit';
import type { Model } from '../../assets';

/** Surface and colour. The colour goes into the vertices, so everything with the same surface is drawn at once. */
export interface Skin { on: THREE.MeshStandardMaterial; tint: THREE.Color; rough: number }
export const skin = (on: THREE.MeshStandardMaterial, tint: THREE.ColorRepresentation = '#fff', rough = on.roughness): Skin => ({ on, tint: new THREE.Color(tint), rough });

/** The brightest light that fits into the baked numbers. bake.mjs uses the same one. */
const BRIGHTEST = 12;
/** Tuning without a new bake */
const GAIN = { value: 1.5 };
/**
 * Material that takes its soft light from the baked numbers (see bake.mjs) instead of the environment picture.
 * Only the sun is computed live, so that players and leaves throw real shadows.
 */
export function lit(material: THREE.MeshStandardMaterial): THREE.MeshStandardMaterial {
  const shell = !!material.lightMap;
  material.vertexColors = !shell;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.gain = GAIN;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${shell ? '' : 'attribute vec4 light; varying vec4 vLight;'} varying vec3 vToWindow;`)
      .replace('#include <uv_vertex>', `#include <uv_vertex>\n${shell ? '' : 'vLight = light;'} vToWindow = (viewMatrix * vec4(0.82, 0.55, 0.16, 0.0)).xyz;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${shell ? '' : 'varying vec4 vLight;'} varying vec3 vToWindow; uniform float gain;`)
      .replace('#include <roughnessmap_fragment>', shell ? '#include <roughnessmap_fragment>' : 'float roughnessFactor = vLight.a;')
      .replace('#include <lights_fragment_maps>', `
        ${shell ? 'vec3 baked = texture2D( lightMap, vLightMapUv ).rgb;' : 'vec3 baked = vLight.rgb;'}
        baked *= baked * ${BRIGHTEST.toFixed(1)} * gain;
        irradiance = baked * max( 0.0, 1.0 + 0.8 * dot( geometryNormal - nonPerturbedNormal, vToWindow ) );
        #if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
          radiance = getIBLRadiance( geometryViewDir, geometryNormal, material.roughness ) * min( 1.0, dot( baked, vec3( 0.16 ) ) );
        #endif`);
  };
  material.customProgramCacheKey = () => `grund${shell ? '-shell' : ''}`;
  return material;
}

interface Part { geometry: THREE.BufferGeometry; skin: Skin; matrix: THREE.Matrix4; cast: boolean }
const RIGHT_UP = [[2, 1], [0, 2], [0, 1]] as const;

/** Builder that collects parts with a colour each and welds them into one mesh per surface */
export class Room extends Builder {
  readonly parts: Part[] = [];
  at(x = 0, y = 0, z = 0, yaw = 0, tilt = 0, roll = 0, size = 1): Frame { return new Frame(this, new THREE.Matrix4()).at(x, y, z, yaw, tilt, roll, size); }

  /** `light`: three numbers per vertex in the order in which the parts were added */
  weld(light: Uint8Array | null): void {
    const lots = new Map<string, Part[]>();
    for (const part of this.parts) {
      const key = `${part.skin.on.uuid}${part.cast}`;
      if (lots.has(key)) lots.get(key)!.push(part); else lots.set(key, [part]);
    }
    let read = 0;
    const total = this.parts.reduce((n, p) => n + p.geometry.attributes.position!.count, 0);
    if (light && light.length !== total * 3) { console.warn(`grund/light.bin is out of date (${light.length / 3} instead of ${total} points), run src/world/rooms/grund/bake.mjs`); light = null; }
    const point = new THREE.Vector3(), normals = new THREE.Matrix3(), random = shuffler(5);
    for (const lot of lots.values()) {
      const count = lot.reduce((n, p) => n + p.geometry.attributes.position!.count, 0), corners = lot.reduce((n, p) => n + (p.geometry.index?.count ?? p.geometry.attributes.position!.count), 0);
      const position = new Float32Array(count * 3), normal = new Int8Array(count * 4), uv = new Float32Array(count * 2), color = new Uint8Array(count * 4), glow = new Uint8Array(count * 4), index = new (count > 65535 ? Uint32Array : Uint16Array)(corners);
      let v = 0, c = 0;
      for (const { geometry, skin: { tint, rough, on }, matrix } of lot) {
        const p = geometry.attributes.position!, n = geometry.attributes.normal!, t = geometry.attributes.uv, own = geometry.attributes.color, metres = on.userData.metres as number | undefined, flip = matrix.determinant() < 0;
        normals.getNormalMatrix(matrix);
        let grain = 0, shiftU = 0, shiftV = 0;
        if (metres) {
          geometry.computeBoundingBox();
          const size = geometry.boundingBox!.getSize(point).toArray();
          grain = size.indexOf(Math.max(...size)); shiftU = random(); shiftV = random();
        }
        for (let i = 0; i < p.count; i++) {
          const at = v + i;
          if (metres) { // wood grain runs along the longest side
            const a = [Math.abs(n.getX(i)), Math.abs(n.getY(i)), Math.abs(n.getZ(i))], face = a.indexOf(Math.max(...a)), [one, two] = RIGHT_UP[face]!;
            const along = two === grain ? two : one, across = along === one ? two : one, turn = on.userData.upright as boolean;
            uv[at * 2 + (turn ? 1 : 0)] = p.getComponent(i, along) / metres + shiftU; uv[at * 2 + (turn ? 0 : 1)] = p.getComponent(i, across) / metres + shiftV;
          } else if (t) { uv[at * 2] = t.getX(i); uv[at * 2 + 1] = t.getY(i); }
          point.fromBufferAttribute(p, i).applyMatrix4(matrix).toArray(position, at * 3);
          point.fromBufferAttribute(n, i).applyMatrix3(normals).normalize();
          normal[at * 4] = point.x * 127; normal[at * 4 + 1] = point.y * 127; normal[at * 4 + 2] = point.z * 127;
          // Linear colours in eight bits: enough for plain areas
          color[at * 4] = Math.min(255, tint.r * (own ? own.getX(i) : 1) * 255); color[at * 4 + 1] = Math.min(255, tint.g * (own ? own.getY(i) : 1) * 255); color[at * 4 + 2] = Math.min(255, tint.b * (own ? own.getZ(i) : 1) * 255);
          for (let k = 0; k < 3; k++) glow[at * 4 + k] = light ? light[(read + i) * 3 + k]! : 110;
          glow[at * 4 + 3] = rough * 255;
        }
        const list = geometry.index, corner = list?.count ?? p.count;
        for (let i = 0; i < corner; i += 3) for (let k = 0; k < 3; k++) { const j = i + (flip ? 2 - k : k); index[c++] = v + (list ? list.getX(j) : j); }
        v += p.count; read += p.count;
      }
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(position, 3)); geometry.setAttribute('normal', new THREE.BufferAttribute(normal, 4, true)); geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      geometry.setAttribute('color', new THREE.BufferAttribute(color, 4, true)); geometry.setAttribute('light', new THREE.BufferAttribute(glow, 4, true)); geometry.setIndex(new THREE.BufferAttribute(index, 1));
      const mesh = new THREE.Mesh(geometry, lot[0]!.skin.on);
      mesh.castShadow = lot[0]!.cast; mesh.receiveShadow = true;
      mesh.userData.welded = mesh.userData.live = true; // `live`: bake() leaves it alone
      this.group.add(mesh);
    }
  }
}

/** A place with its own directions, to put furniture together */
export class Frame {
  constructor(readonly room: Room, readonly matrix: THREE.Matrix4) {}
  at(x = 0, y = 0, z = 0, yaw = 0, tilt = 0, roll = 0, size = 1): Frame {
    const local = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt, yaw, roll, 'YXZ')), new THREE.Vector3().setScalar(size));
    return new Frame(this.room, new THREE.Matrix4().multiplyMatrices(this.matrix, local));
  }
  put(geometry: THREE.BufferGeometry, skin: Skin, x = 0, y = 0, z = 0, cast = true): this {
    this.room.parts.push({ geometry, skin, matrix: this.matrix.clone().multiply(new THREE.Matrix4().makeTranslation(x, y, z)), cast });
    return this;
  }
  /** Box that stands on y */
  box(w: number, h: number, d: number, skin: Skin, x = 0, y = 0, z = 0, cut = 0, cast = true): this { return this.put(slab(w, h, d, cut), skin, x, y + h / 2, z, cast); }
  /** A loaded model. Its materials are copied once and get the baked light. */
  model({ scene }: Model, tint: THREE.ColorRepresentation = '#fff'): this {
    scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      let on = skins.get(o.material);
      if (!on) { on = lit((o.material as THREE.MeshStandardMaterial).clone()); on.aoMap = null; skins.set(o.material, on); }
      this.room.parts.push({ geometry: o.geometry, skin: skin(on, tint, on.roughness * 0.75), matrix: this.matrix.clone().multiply(o.matrixWorld), cast: true });
    });
    return this;
  }
}
const skins = new Map<THREE.Material, THREE.MeshStandardMaterial>();

export function shuffler(seed: number): () => number {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let x = Math.imul(a ^ (a >>> 15), 1 | a); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
}

// ---------------------------------------------------------------- Shapes

export function shape(position: number[], normal: number[], index: number[], uv?: number[]): THREE.BufferGeometry {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  if (uv) geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return geometry.setIndex(index);
}

const slabs = new Map<string, THREE.BufferGeometry>();
/** Box around its middle with bevelled edges on which the light runs round. Long sides get more points for the baked light. */
export function slab(w: number, h: number, d: number, cut = 0, step = 0.4): THREE.BufferGeometry {
  const key = [w, h, d, cut, step].join();
  let made = slabs.get(key);
  if (made) return made;
  const H = [w / 2, h / 2, d / 2], I = H.map((v) => Math.max(0, v - cut)), n = I.map((v) => Math.max(1, Math.ceil((2 * v) / step)));
  const position: number[] = [], normal: number[] = [], uv: number[] = [], index: number[] = [], start: number[][] = [[], [], []];
  for (let a = 0; a < 3; a++) for (const s of [0, 1]) {
    const u = (a + 1) % 3, v = (a + 2) % 3, side = s ? 1 : -1, base = (start[a]![s] = position.length / 3);
    for (let i = 0; i <= n[u]!; i++) for (let j = 0; j <= n[v]!; j++) {
      const p = [0, 0, 0], q = [0, 0, 0];
      p[a] = side * H[a]!; p[u] = I[u]! * ((2 * i) / n[u]! - 1); p[v] = I[v]! * ((2 * j) / n[v]! - 1); q[a] = side;
      position.push(...p); normal.push(...q);
      const [r, t] = RIGHT_UP[a]!; // so that a picture on a side stands upright
      uv.push(((r === 0 ? (a === 2 && !s ? -1 : 1) : s ? -1 : 1) * p[r]!) / (2 * H[r]!) + 0.5, ((a === 1 ? -side : 1) * p[t]!) / (2 * H[t]!) + 0.5);
      if (i < n[u]! && j < n[v]!) { const k = base + i * (n[v]! + 1) + j, m = k + n[v]! + 1; if (s) index.push(k, m, m + 1, k, m + 1, k + 1); else index.push(k, m + 1, m, k, k + 1, m + 1); }
    }
  }
  if (cut) {
    const id = (a: number, s: number, i: number, j: number) => start[a]![s]! + i * (n[(a + 2) % 3]! + 1) + j;
    for (let k = 0; k < 3; k++) for (const sa of [0, 1]) for (const sb of [0, 1]) {
      const a = (k + 1) % 3, b = (k + 2) % 3;
      for (let t = 0; t < n[k]!; t++) {
        const A = id(a, sa, sb * n[b]!, t), A1 = id(a, sa, sb * n[b]!, t + 1), B = id(b, sb, t, sa * n[a]!), B1 = id(b, sb, t + 1, sa * n[a]!);
        if (sa === sb) index.push(A, B, B1, A, B1, A1); else index.push(A, B1, B, A, A1, B1);
      }
    }
    for (const x of [0, 1]) for (const y of [0, 1]) for (const z of [0, 1]) {
      const X = id(0, x, y * n[1]!, z * n[2]!), Y = id(1, y, z * n[2]!, x * n[0]!), Z = id(2, z, x * n[0]!, y * n[1]!);
      if ((x + y + z) % 2) index.push(X, Y, Z); else index.push(X, Z, Y);
    }
  }
  slabs.set(key, (made = shape(position, normal, index, uv)));
  return made;
}

type P3 = [number, number, number];
/** Tube along points, with rounded corners. `flat` squeezes it into a flat bar. */
export function pipe(points: P3[], radius: number, bend = 0.05, sides = 6, closed = false, flat = 1): THREE.BufferGeometry {
  const all = points.map((p) => new THREE.Vector3(...p)), way: THREE.Vector3[] = [], count = all.length;
  all.forEach((p, i) => {
    if (!closed && (i === 0 || i === count - 1)) { way.push(p); return; }
    const before = all[(i + count - 1) % count]!, after = all[(i + 1) % count]!, r = Math.min(bend, before.distanceTo(p) / 2.01, after.distanceTo(p) / 2.01);
    const from = p.clone().lerp(before, r / before.distanceTo(p)), to = p.clone().lerp(after, r / after.distanceTo(p));
    if (from.distanceTo(to) < 1e-4) { way.push(p); return; }
    for (const t of [0, 0.33, 0.67, 1]) way.push(from.clone().multiplyScalar((1 - t) ** 2).addScaledVector(p, 2 * t * (1 - t)).addScaledVector(to, t * t));
  });
  const position: number[] = [], normal: number[] = [], index: number[] = [], rings = way.length, forward = new THREE.Vector3(), side = new THREE.Vector3(), up = new THREE.Vector3();
  way.forEach((p, i) => {
    forward.copy(way[closed ? (i + 1) % rings : Math.min(rings - 1, i + 1)]!).sub(way[closed ? (i + rings - 1) % rings : Math.max(0, i - 1)]!).normalize();
    if (i === 0) up.set(Math.abs(forward.y) > 0.9 ? 1 : 0, Math.abs(forward.y) > 0.9 ? 0 : 1, 0);
    side.crossVectors(forward, up).normalize(); up.crossVectors(side, forward).normalize();
    for (let k = 0; k < sides; k++) {
      const a = ((k + 0.5) / sides) * Math.PI * 2, n = side.clone().multiplyScalar(Math.cos(a)).addScaledVector(up, Math.sin(a) / flat).normalize(), at = p.clone().addScaledVector(side, Math.cos(a) * radius).addScaledVector(up, Math.sin(a) * radius * flat);
      position.push(...at.toArray()); normal.push(...n.toArray());
    }
  });
  for (let i = 0; i < (closed ? rings : rings - 1); i++) for (let k = 0; k < sides; k++) {
    const a = i * sides + k, b = i * sides + ((k + 1) % sides), c = ((i + 1) % rings) * sides + k, d = ((i + 1) % rings) * sides + ((k + 1) % sides);
    index.push(a, b, d, a, d, c);
  }
  if (!closed) for (const [ring, s] of [[0, -1], [rings - 1, 1]] as const) {
    const base = position.length / 3, n = way[ring === 0 ? 1 : ring]!.clone().sub(way[ring === 0 ? 0 : ring - 1]!).normalize().multiplyScalar(s);
    for (let k = 0; k < sides; k++) { position.push(...position.slice((ring * sides + k) * 3, (ring * sides + k) * 3 + 3)); normal.push(...n.toArray()); }
    for (let k = 1; k < sides - 1; k++) if (s > 0) index.push(base, base + k, base + k + 1); else index.push(base, base + k + 1, base + k);
  }
  return shape(position, normal, index);
}

/** Bent plate with rounded corners, such as a wooden seat. `bend` moves the points out of the plane (x, z) -> y. */
export function plate(w: number, d: number, thick: number, round: number, bend: (x: number, z: number) => number, nx = 6, nz = 4): THREE.BufferGeometry {
  const position: number[] = [], normal: number[] = [], index: number[] = [], uv: number[] = [], e = 0.004;
  const flat = (i: number, j: number): [number, number] => { // grid that ends in round corners
    let x = (i / nx - 0.5) * w, z = (j / nz - 0.5) * d;
    const cx = w / 2 - round, cz = d / 2 - round, ox = Math.abs(x) - cx, oz = Math.abs(z) - cz;
    if (ox > 0 && oz > 0) { const m = Math.max(ox, oz), l = Math.hypot(ox, oz); x = Math.sign(x) * (cx + (ox * m) / l); z = Math.sign(z) * (cz + (oz * m) / l); }
    return [x, z];
  };
  const up = (x: number, z: number) => new THREE.Vector3((bend(x - e, z) - bend(x + e, z)) / (2 * e), 1, (bend(x, z - e) - bend(x, z + e)) / (2 * e)).normalize();
  for (const s of [1, -1]) {
    const base = position.length / 3;
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) {
      const [x, z] = flat(i, j), n = up(x, z);
      position.push(x + (n.x * s * thick) / 2, bend(x, z) + (n.y * s * thick) / 2, z + (n.z * s * thick) / 2); normal.push(n.x * s, n.y * s, n.z * s); uv.push(x / w + 0.5, 0.5 - z / d);
      if (i < nx && j < nz) { const k = base + i * (nz + 1) + j, m = k + nz + 1; if (s > 0) index.push(k, k + 1, m + 1, k, m + 1, m); else index.push(k, m + 1, k + 1, k, m, m + 1); }
    }
  }
  const rim: [number, number][] = [];
  for (let i = 0; i < nx; i++) rim.push([i, 0]); for (let j = 0; j < nz; j++) rim.push([nx, j]); for (let i = nx; i > 0; i--) rim.push([i, nz]); for (let j = nz; j > 0; j--) rim.push([0, j]);
  const base = position.length / 3, under = (nx + 1) * (nz + 1);
  rim.forEach(([i, j], k) => {
    const top = i * (nz + 1) + j, [ax, az] = flat(...rim[(k + rim.length - 1) % rim.length]!), [bx, bz] = flat(...rim[(k + 1) % rim.length]!), l = Math.hypot(bx - ax, bz - az) || 1;
    for (const at of [top, top + under]) { position.push(...position.slice(at * 3, at * 3 + 3)); normal.push((bz - az) / l, 0, -(bx - ax) / l); uv.push(0.5, 0.5); }
    const a = base + k * 2, b = base + ((k + 1) % rim.length) * 2;
    index.push(a, b, b + 1, a, b + 1, a + 1);
  });
  return shape(position, normal, index, uv);
}

/** Turned shape: pairs of radius and height from bottom to top */
export const turned = (profile: [number, number][], sides = 16) => new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), sides);
/** Flat outline with thickness, standing upright, its middle plane at z = 0 */
export function cutout(outline: THREE.Shape, thick: number, bevel = 0, curve = 6): THREE.BufferGeometry {
  return mergeVertices(new THREE.ExtrudeGeometry(outline, { depth: thick - 2 * bevel, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: 1, curveSegments: curve }).translate(0, 0, -thick / 2 + bevel), 0.0005);
}
export function rounded(w: number, h: number, r: number, x = 0, y = 0): THREE.Shape {
  const s = new THREE.Shape(), a = w / 2, b = h / 2;
  s.moveTo(x - a + r, y - b); s.lineTo(x + a - r, y - b); s.absarc(x + a - r, y - b + r, r, -Math.PI / 2, 0); s.lineTo(x + a, y + b - r); s.absarc(x + a - r, y + b - r, r, 0, Math.PI / 2);
  s.lineTo(x - a + r, y + b); s.absarc(x - a + r, y + b - r, r, Math.PI / 2, Math.PI); s.lineTo(x - a, y - b + r); s.absarc(x - a + r, y - b + r, r, Math.PI, 1.5 * Math.PI);
  return s;
}
/** Picture on a flat sheet, facing +z. `cell`: part of the picture as x, y, width, height from the top left, 0 to 1. */
export function sheet(w: number, h: number, cell: [number, number, number, number] = [0, 0, 1, 1], nx = 1, ny = 1): THREE.BufferGeometry {
  const geometry = new THREE.PlaneGeometry(w, h, nx, ny), uv = geometry.attributes.uv!, [x, y, cw, ch] = cell;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, x + uv.getX(i) * cw, 1 - y - (1 - uv.getY(i)) * ch);
  return geometry;
}
