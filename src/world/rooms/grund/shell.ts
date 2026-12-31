import * as THREE from 'three';
import * as print from './prints';
import { lit, shape, skin, slab, type Room, type Skin } from './room';
import type { Surfaces } from './furniture';

/** Half the width and depth, height of the ribs and of the panels between them */
export const X = 9, Z = 6.5, H = 4.2, TOP = 4.58, SILL = 3.42;
/** Direction of the sun and the coffers that are open to the sky, as [column, row] */
export const SUN: [number, number, number] = [62, 50, 21];
export const SKYLIGHTS: [number, number][] = [[7, 3], [7, 4], [4, 3], [5, 5]];
const NX = 10, NZ = 7, CX = (2 * X) / NX, CZ = (2 * Z) / NZ, ATLAS = 256;

/** Floor and walls: large, plain and close to everything, so their baked light is a picture (shell.webp) and not just points. */
export function walls(b: Room, light: THREE.Texture): void {
  light.colorSpace = ''; light.flipY = false; light.channel = 1; light.generateMipmaps = false; light.minFilter = THREE.LinearFilter;
  const rug = print.carpet(), block = print.blocks();
  for (const t of [rug.map, rug.bump, block.map, block.bump]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; }
  const floor = lit(new THREE.MeshStandardMaterial({ map: rug.map, bumpMap: rug.bump, bumpScale: 1.2, roughness: 0.96, lightMap: light }));
  const wall = lit(new THREE.MeshStandardMaterial({ map: block.map, bumpMap: block.bump, bumpScale: 1.6, color: '#f3eee2', roughness: 0.75, lightMap: light }));
  const face = (material: THREE.Material, w: number, h: number, metres: [number, number], [px, py, pw, ph]: [number, number, number, number], at: [number, number, number], turn: [number, number], cast: boolean) => {
    const geometry = new THREE.PlaneGeometry(w, h), uv = geometry.attributes.uv!, own = new Float32Array(8);
    for (let i = 0; i < 4; i++) { own[i * 2] = (px + 0.5 + uv.getX(i) * (pw - 1)) / ATLAS; own[i * 2 + 1] = (py + 0.5 + (1 - uv.getY(i)) * (ph - 1)) / ATLAS; uv.setXY(i, (uv.getX(i) * w) / metres[0], (uv.getY(i) * h) / metres[1]); }
    geometry.setAttribute('uv1', new THREE.BufferAttribute(own, 2));
    const mesh = b.mesh(geometry, material, ...at, cast);
    mesh.rotation.set(turn[0], turn[1], 0);
    mesh.userData = { live: true, shell: [px, py, pw, ph] };
  };
  face(floor, 2 * X, 2 * Z, [1, 1], [0, 0, 238, 172], [0, 0, 0], [-Math.PI / 2, 0], false);
  face(wall, 2 * X, H, [0.8, 0.8], [0, 173, 150, 40], [0, H / 2, -Z], [0, 0], true);
  face(wall, 2 * X, H, [0.8, 0.8], [0, 214, 150, 40], [0, H / 2, Z], [0, Math.PI], true);
  face(wall, 2 * Z, H, [0.8, 0.8], [151, 173, 105, 40], [-X, H / 2, 0], [0, Math.PI / 2], true);
}

/** Coffered concrete ceiling, painted white, as in the whole school. Some coffers hold light panels, some are open to the sky. */
export function ceiling(b: Room, m: Surfaces): void {
  const white = m.matt('#eceae4'), f = b.at();
  const glow = lit(new THREE.MeshStandardMaterial({ color: '#000', emissive: '#fff4e0', emissiveIntensity: 9 }));
  const quad = (points: [number, number, number][], on: Skin, n: number, cast = true) => { // a, b, c, d; divided n times between a-b and d-c
    const [p, q, r, s] = points.map((v) => new THREE.Vector3(...v)) as [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3], normal = q.clone().sub(p).cross(s.clone().sub(p)).normalize(), position: number[] = [], index: number[] = [];
    for (let i = 0; i <= n; i++) position.push(...p.clone().lerp(q, i / n).toArray(), ...s.clone().lerp(r, i / n).toArray());
    for (let i = 0; i < n; i++) { const k = i * 2; index.push(k, k + 2, k + 3, k, k + 3, k + 1); }
    f.put(shape(position, Array.from({ length: (n + 1) * 2 }, () => normal.toArray()).flat(), index), on, 0, 0, 0, cast);
  };
  for (let i = 0; i < NX; i++) for (let k = 0; k < NZ; k++) {
    const x = -X + (i + 0.5) * CX, z = -Z + (k + 0.5) * CZ, open = SKYLIGHTS.some(([a, c]) => a === i && c === k), lamp = !open && (i + 2 * k) % 4 === 1;
    // Rings from the middle of the ribs up to the panel: half width, half depth, height
    const rings: [number, number, number][] = [[CX / 2, CZ / 2, H], [CX / 2 - 0.09, CZ / 2 - 0.09, H], [CX / 2 - 0.12, CZ / 2 - 0.12, H + 0.03], [CX / 2 - 0.25, CZ / 2 - 0.25, TOP - 0.05]];
    if (lamp || open) rings.push([0.56, 0.56, TOP - 0.05], [0.54, 0.54, TOP + (open ? 0.12 : 0.03)]);
    for (let r = 0; r + 1 < rings.length; r++) {
      const [w0, d0, y0] = rings[r]!, [w1, d1, y1] = rings[r + 1]!;
      for (const [ax, az, bx, bz] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]] as const) quad([[x + ax * w0, y0, z + az * d0], [x + bx * w0, y0, z + bz * d0], [x + bx * w1, y1, z + bz * d1], [x + ax * w1, y1, z + az * d1]], white, r > 2 ? 1 : 2);
    }
    const [w, d, y] = rings[rings.length - 1]!;
    if (!open) quad([[x - w, y, z - d], [x + w, y, z - d], [x + w, y, z + d], [x - w, y, z + d]], lamp ? skin(glow, '#fff') : white, lamp ? 1 : 2);
    else for (const [ox, oz, bw, bd] of [[0, 0, 0.035, 1.08], [0, 0, 1.08, 0.035]] as const) f.box(bw, 0.05, bd, m.satin('#23282d'), x + ox, y - 0.06, z + oz);
  }
  // Seen from outside: roof and outer walls. Without them the sun would creep in along the edges.
  const plain = (w: number, h: number, d: number, x: number, y: number, z: number) => f.put(slab(w, h, d, 0, 99), white, x, y + h / 2, z), high = TOP + 0.125, side = 0.56, last = SKYLIGHTS.map(([i, k]) => [-X + (i + 0.5) * CX, -Z + (k + 0.5) * CZ, k] as const);
  for (let k = 0; k < NZ; k++) {
    const z = -Z + (k + 0.5) * CZ, holes = last.filter((h) => h[2] === k).map((h) => h[0]).sort((a, c) => a - c), stops = [-X - 0.4, ...holes.flatMap((x) => [x - side, x + side]), X + 0.4];
    for (let i = 0; i < stops.length; i += 2) plain(stops[i + 1]! - stops[i]!, 0.03, CZ, (stops[i]! + stops[i + 1]!) / 2, high, z);
    for (const x of holes) for (const s of [-1, 1]) plain(2 * side, 0.03, CZ / 2 - side, x, high, z + s * (CZ / 4 + side / 2));
  }
  for (const s of [-1, 1]) plain(2 * X + 0.8, high + 0.3, 0.2, 0, -0.2, s * (Z + 0.14));
  plain(0.2, high + 0.3, 2 * Z + 0.4, -X - 0.14, -0.2, 0);
  // Sprinkler pipes below the ribs
  const iron = m.satin('#3b3f43');
  for (const x of [-X + 3 * CX, -X + 8 * CX]) f.put(new THREE.CylinderGeometry(0.032, 0.032, 2 * Z, 10).rotateX(Math.PI / 2), iron, x, H - 0.07, 0);
  for (const z of [-Z + 2 * CZ, -Z + 5 * CZ]) {
    f.put(new THREE.CylinderGeometry(0.02, 0.02, 2 * X, 8).rotateZ(Math.PI / 2), iron, 0, H - 0.055, z);
    for (let x = -X + CX; x < X; x += 2 * CX) f.put(new THREE.CylinderGeometry(0.03, 0.03, 0.07, 8).rotateZ(Math.PI / 2), iron, x, H - 0.055, z).put(new THREE.CylinderGeometry(0.012, 0.012, 0.09, 6), iron, x, H - 0.13, z).put(new THREE.CylinderGeometry(0.034, 0.034, 0.006, 10), m.steel('#b8b8b0'), x, H - 0.18, z);
  }
}

/** Glass from floor to ceiling in black frames, with the long reading desk of the library in front of it */
export function windows(b: Room, m: Surfaces): void {
  const f = b.at(X, 0, 0), black = m.satin('#1d2126'), ends = 0.2, bays = 8, long = 2 * Z - 2 * ends, step = long / bays, wall = m.matt('#efe8d8');
  f.put(slab(0.3, H + 0.5 - SILL, 2 * Z + 0.6, 0, 0.5), wall, 0.15, (H + 0.5 + SILL) / 2, 0);
  for (const s of [-1, 1]) f.put(slab(0.24, SILL, ends + 0.3, 0, 0.5), wall, 0.12, SILL / 2, s * (Z + 0.15 - ends / 2));
  for (let i = 0; i <= bays; i++) f.put(slab(0.13, SILL, 0.065, 0.004, 0.5), black, 0.05, SILL / 2, -long / 2 + i * step);
  for (const [y, h] of [[0, 0.09], [0.76, 0.06], [2.3, 0.06], [SILL - 0.07, 0.07]] as const) f.put(slab(0.12, h, long, 0.004, 0.5), black, 0.05, y + h / 2, 0);
  // Casements that open, with handles
  for (const i of [1, 3, 6]) {
    const z = -long / 2 + (i + 0.5) * step, w = step - 0.075, y0 = 0.82, h = 1.48;
    for (const s of [-1, 1]) f.box(0.08, h, 0.07, black, 0, y0, z + s * (w / 2 - 0.035), 0.006).box(0.08, 0.07, w - 0.14, black, 0, s < 0 ? y0 : y0 + h - 0.07, z, 0.006);
    f.box(0.03, 0.035, 0.03, m.steel(), -0.05, y0 + 0.72, z + w / 2 - 0.035).box(0.016, 0.022, 0.13, m.steel(), -0.07, y0 + 0.726, z + w / 2 - 0.085, 0.004);
  }
  // White blinds, rolled up at different heights
  f.box(0.1, 0.11, long, m.satin('#f4f3ef'), -0.06, SILL - 0.1, 0, 0.012);
  for (const [i, drop] of [[0, 0.16], [2, 0.34], [3, 0.12], [5, 0.2], [7, 0.62]] as const) { const z = -long / 2 + (i + 0.5) * step; f.box(0.006, drop, step - 0.09, m.matt('#f6f4ec'), -0.055, SILL - 0.1 - drop, z).box(0.022, 0.026, step - 0.08, m.satin('#dfdcd2'), -0.055, SILL - 0.12 - drop, z); }
}

/** Double door to the outside in the yellow wood of the school */
export function door(b: Room, m: Surfaces): void {
  const f = b.at(0, 0, Z, Math.PI), wood = m.beech('#ffc65c'), leaf = m.beech('#ffeccb'), pane = m.gloss('#bfd9e2'), seal = m.satin('#33404d');
  f.box(2.1, 0.12, 0.16, wood, 0, 2.38, 0.04, 0.008); for (const s of [-1, 1]) f.box(0.11, 2.38, 0.16, wood, s * 0.995, 0, 0.04, 0.008);
  for (const s of [-1, 1]) {
    f.box(0.925, 2.36, 0.05, leaf, s * 0.47, 0.01, 0.03, 0.004).box(0.6, 1.25, 0.012, seal, s * 0.47, 0.86, 0.055, 0.002).box(0.54, 1.19, 0.012, pane, s * 0.47, 0.89, 0.06);
    f.box(0.7, 0.05, 0.025, m.steel(), s * 0.47, 0.72, 0.075, 0.008).box(0.8, 0.22, 0.006, m.steel('#aeb4b8'), s * 0.47, 0.05, 0.058);
  }
  f.box(0.34, 0.16, 0.06, m.satin('#1c6b3a'), 0, 2.56, 0.04, 0.01);
}
