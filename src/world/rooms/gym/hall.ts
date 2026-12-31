import * as THREE from 'three';
import { E, S, W } from '../shared';
import { daylight, pane, varnished, type Mirror, type Parquet } from './light';
import { bar, pipe, rod, soft, type Atlas, type Maker } from './make';
import { HALL, SIDE, WINDOW } from './plan';

const N = Math.PI, BLACK = '#14171a', CREAM = '#efe8da', RUST = '#8a2a1a', WHITE = '#f2f1ec', BLUE = '#0d4da6', YELLOW = '#f2b51d', OAK = '#ffd29a';
const down = new THREE.Vector3(0, -1, 0);
/** How bright a corner of the building is: far from the windows and close to other walls it gets darker. */
export function shell(p: THREE.Vector3, n: THREE.Vector3): number {
  if (p.x < -HALL.x - 0.05) return 0.5 + 0.08 * n.z;
  const near = Math.min(HALL.x - Math.abs(p.x) + Math.abs(n.x) * 9, HALL.z - Math.abs(p.z) + Math.abs(n.z) * 9, p.y + Math.abs(n.y) * 9);
  return Math.min(1.12, 0.66 + 1.7 * daylight(p, n)) * (0.8 + 0.2 * Math.min(1, near / 0.9));
}

export interface Pictures { parquet: Parquet; trees: THREE.Texture; turf: THREE.Texture }
export function hall(m: Maker, mirror: Mirror, signs: Atlas, pictures: Pictures): void {
  const { b } = m, { x: X, z: Z, ceiling, beam, store } = HALL, { half, post, z: WZ, sill, rail, top, head, bay } = WINDOW;
  // ---- Floor
  const ground = new THREE.PlaneGeometry(X - store, 2 * Z, 64, 40).rotateX(-Math.PI / 2).translate((X + store) / 2, 0, 0), at = ground.attributes.position!, shades = new Float32Array(at.count * 3), p = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < at.count; i++) shades.fill(Math.min(1.1, shell(p.fromBufferAttribute(at, i), up) + 0.1), i * 3, i * 3 + 3);
  ground.setAttribute('color', new THREE.BufferAttribute(shades, 3));
  const floor = b.mesh(ground, varnished(pictures.parquet, mirror), 0, 0, 0, false);
  floor.userData.live = true;
  const dull = b.mesh(new THREE.PlaneGeometry(X - store, 2 * Z).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#b39a78' }), (X + store) / 2, -0.01, 0, false);
  dull.userData.live = true;
  mirror.watch(floor, b.group, dull);

  // ---- North: windows between piers
  for (let i = -2; i <= 2; i++) {
    const c = i * bay, door = i === -2, y0 = door ? 0 : sill;
    for (const s of [-1, 1]) {
      m.box('matte', 0.4, head - y0, 0.06, c + s * (half + 0.24), y0, -10.8, RUST, 0.005);
      for (const o of [half, post]) m.box('satin', 0.09, head - (door && o === post && s < 0 ? rail : y0), 0.13, c + s * o, door && o === post && s < 0 ? rail : y0, WZ, BLACK, 0.01);
    }
    for (const y of [y0 + 0.045, rail, top, head]) m.box('satin', 2 * half, 0.09, 0.13, c, y - 0.045, WZ, BLACK, 0.01);
    if (!door) continue;
    // Glass door to the field, with bars to push
    for (const s of [-1, 1]) {
      const dx = c - post + s * (post - 0.02) - 0.02;
      for (const o of [-1, 1]) m.box('satin', 0.1, rail - 0.12, 0.07, dx + o * (post / 2 + 0.31), 0.04, WZ + 0.03, '#2a2f33', 0.01);
      m.box('satin', 1.5, 0.3, 0.07, dx, 0.04, WZ + 0.03, '#2a2f33', 0.01); m.box('satin', 1.5, 0.1, 0.07, dx, 2.55, WZ + 0.03, '#2a2f33', 0.01);
      m.put('metal', bar(0.022, 1.35), '#c9ced2', [dx, 1.05, WZ + 0.12], [0, 0, Math.PI / 2]);
    }
  }
  for (const x of [-X, -9.6, -3.2, 3.2, 9.6, X]) m.box('pier', 0.9, beam + 0.05, 0.65, x, 0, -10.675, '#ffffff', 0.02);
  const ledge = 25.2, lx = 3.4;
  m.box('pier', ledge, sill - 0.05, 0.42, lx, 0, -10.78, '#f4ece2', 0.01); m.box('matte', ledge, 0.05, 0.52, lx, sill - 0.05, -10.74, '#cfc7b8', 0.012);
  for (let i = -1; i <= 2; i++) for (const o of [-1.5, 0, 1.5]) m.box('matte', 1.1, 0.15, 0.02, i * bay + o, 0.13, -10.565, '#2c2522', 0.004);
  m.wall('matte', 2 * X, ceiling - head, 0, head, -10.72, S, CREAM);
  m.put('matte', new THREE.PlaneGeometry(2 * X, 0.3, 20, 1), '#b8b0a2', [0, head, -10.87], [Math.PI / 2, 0, 0], false);
  coffers(m);

  // ---- Short sides: panelling, band of windows
  for (const s of [-1, 1]) {
    const x = s * X, yaw = s < 0 ? E : W, in_ = (d: number) => x - s * d;
    m.wall('matte', 2 * Z, SIDE.band - SIDE.wood, in_(0.01), SIDE.wood, 0, yaw, '#4a3524');
    for (let i = 0; i < 18; i++) m.wall('wood', 1.206, SIDE.band - SIDE.wood - 0.02, in_(0.03), SIDE.wood + 0.01, -Z + (i + 0.5) * (2 * Z / 18), yaw, ['#fff0d8', '#fbe6c8', '#fff3de', '#f6e2c4'][(i * 7) % 4]!, 1);
    m.wall('matte', 2 * Z, ceiling - SIDE.wall, in_(0), SIDE.wall, 0, yaw, '#dcd6c8');
    // The band looks into the trees
    m.wall('glow', 2 * Z, SIDE.wall - SIDE.band, in_(0), SIDE.band, 0, yaw, new THREE.Color(1.5, 1.62, 1.7));
    const leaves = new THREE.PlaneGeometry(2 * Z, SIDE.wall - SIDE.band), uv = leaves.attributes.uv!;
    for (let i = 0; i < 4; i++) uv.setXY(i, 0.02 + uv.getX(i) * 0.4, 0.5 + uv.getY(i) * 0.17);
    b.mesh(leaves, foliage(pictures.trees), in_(0.01), (SIDE.band + SIDE.wall) / 2, 0, false).rotation.y = yaw;
    for (let i = 0; i <= 18; i++) m.box('satin', 0.05, SIDE.wall - SIDE.band, 0.05, in_(0.03), SIDE.band, -Z + (i * 2 * Z) / 18, BLACK, 0.005);
    for (const y of [SIDE.band - 0.03, SIDE.wall - 0.03]) m.box('satin', 0.06, 0.06, 2 * Z, in_(0.03), y, 0, BLACK, 0.005);
  }
  // East, like in the smaller hall: white wall with pads
  m.wall('matte', 2 * Z, SIDE.wood, X, 0, 0, W, WHITE);
  m.box('matte', 0.03, 0.12, 2 * Z, X - 0.015, 0, 0, '#3a2a20', 0.004);
  for (let i = 0; i < 9; i++) m.put('satin', soft(0.07, 2.35, 2.02, 0.03, 2), i % 2 ? BLUE : '#0b479b', [X - 0.045, 1.33, -8.7 + i * 2.05 + (i > 6 ? 0.18 : 0)], [0, 0, 0], false);
  for (let i = 0; i < 7; i++) m.box('matte', 0.03, 0.16, 1, X - 0.015, 2.95, -8.4 + i * 2.8, RUST, 0.004);
  // West: glass wall of the store room
  const g0 = -10.35, g1 = 4.4, g2 = 6.4, cells = 14, step = (g1 - g0) / cells;
  for (let i = 0; i <= cells; i++) m.box('satin', 0.07, SIDE.wood, 0.07, -X, 0, g0 + i * step, BLACK, 0.01);
  for (const y of [0.05, 0.88, 1.72, 2.56, SIDE.wood - 0.035]) m.box('satin', 0.06, 0.06, g1 - g0, -X, y - 0.03, (g0 + g1) / 2, BLACK, 0.01);
  for (const y of [2.56, SIDE.wood - 0.035]) m.box('satin', 0.07, 0.07, g2 - g1, -X, y - 0.03, (g1 + g2) / 2, BLACK, 0.01);
  m.box('satin', 0.09, SIDE.wood, 0.09, -X, 0, g2, BLACK, 0.01);
  m.wall('blocks', Z - g2, SIDE.wood, -X, 0, (Z + g2) / 2, E, '#ffffff');
  const glass = b.mesh(new THREE.PlaneGeometry(g1 - g0, SIDE.wood - 0.05), pane(mirror, [1, 0, 0], 0.085), -X + 0.005, SIDE.wood / 2, (g0 + g1) / 2, false);
  glass.rotation.y = E; glass.userData.live = glass.userData.unseen = true;
  // Store room behind it
  const sw = -X - store, sx = (store - X) / 2, sd = g2 + Z, sz = (g2 - Z) / 2;
  m.wall('blocks', sd, SIDE.wood, store, 0, sz, E, '#f4f2ea'); m.wall('blocks', sw, SIDE.wood, sx, 0, -Z, S, '#f4f2ea'); m.wall('blocks', sw, SIDE.wood, sx, 0, g2, N, '#f4f2ea');
  m.put('matte', new THREE.PlaneGeometry(sw, sd), '#d8d2c4', [sx, SIDE.wood, sz], [Math.PI / 2, 0, 0], false);
  for (const z of [-8, -4, 0, 4]) m.put('glow', new THREE.PlaneGeometry(1.2, 0.3), new THREE.Color(1.6, 1.55, 1.45), [sx, SIDE.wood - 0.02, z], [Math.PI / 2, 0, 0]);

  // ---- South: white blocks with the stripes of the school, yellow door
  m.wall('blocks', 2 * X, ceiling, 0, 0, Z, N, '#ffffff');
  for (const [y, h, tint] of [[3.95, 0.42, BLUE], [4.37, 0.36, YELLOW], [4.73, 0.42, BLUE]] as const) m.wall('matte', 2 * X, h, 0, y, Z - 0.012, N, tint);
  m.box('matte', 2 * X, 0.12, 0.03, 0, 0, Z - 0.015, '#26425f', 0.004);
  for (const s of [-1, 1]) {
    m.box('satin', 0.3, 2.95, 0.16, s * 1.12, 0, Z - 0.07, YELLOW, 0.02);
    for (const o of [0.09, 0.89]) m.box('satin', 0.12, 2.3, 0.07, s * o, 0.02, Z - 0.09, '#2a2f33', 0.01);
    for (const [y, h] of [[0.02, 0.3], [1.1, 0.14], [2.18, 0.14]] as const) m.box('satin', 0.9, h, 0.07, s * 0.49, y, Z - 0.09, '#2a2f33', 0.01);
    m.put('metal', bar(0.022, 0.72), '#c9ced2', [s * 0.49, 1.17, Z - 0.17], [0, 0, Math.PI / 2]);
  }
  m.box('satin', 2.54, 0.6, 0.16, 0, 2.34, Z - 0.07, YELLOW, 0.02);
  // Behind the panes of the door: the way out between bushes
  m.wall('glow', 1.96, 2.2, 0, 0.1, Z - 0.05, N, new THREE.Color(1.5, 1.55, 1.5));
  const green = new THREE.PlaneGeometry(1.96, 1.75), gu = green.attributes.uv!;
  for (let i = 0; i < 4; i++) gu.setXY(i, 0.29 + gu.getX(i) * 0.16, 0.04 + gu.getY(i) * 0.95);
  b.mesh(green, foliage(pictures.trees), 0, 1.12, Z - 0.055, false).rotation.y = N;
  const exit = signs.plane(150, 60, 0.62, (c) => { c.fillStyle = '#f8f6f0'; c.fillRect(0, 0, 150, 60); c.fillStyle = '#d3222a'; c.font = '700 50px Andika, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('EXIT', 75, 33); });
  b.mesh(exit, sign(signs), 0, 2.64, Z - 0.16, false).rotation.y = N;

  // ---- Pipes under the ceiling
  m.put('satin', pipe([[-12.6, 7.15, -10.95], [-12.6, 7.15, -2.4], [-13.2, 7.15, -2], [-15.7, 7.15, -2]], 0.045, 8, 50, 0.05), '#b3261e', [0, 0, 0], [0, 0, 0], false);
  for (const z of [-9.4, -7, -4.6]) m.box('satin', 0.02, 0.5, 0.02, -12.6, 7.2, z, '#b3261e', 0.002);
  for (const x of [-6.4, 0, 6.4]) m.put('metal', rod([x + 0.9, 7.55, -10.6], [x + 0.9, 7.55, 10.9], 0.022, 6), '#9a9c98', [0, 0, 0], [0, 0, 0], false);

  outside(m, pictures);
}

let leaf: THREE.MeshBasicMaterial | null = null, board: THREE.MeshStandardMaterial | null = null;
const foliage = (map: THREE.Texture) => (leaf ??= new THREE.MeshBasicMaterial({ map, color: new THREE.Color(2.3, 2.3, 2.1), transparent: true, fog: false }));
export const sign = (atlas: Atlas) => (board ??= new THREE.MeshStandardMaterial({ map: atlas.texture, roughness: 0.6, transparent: true, emissiveMap: atlas.texture, emissive: '#ffffff', emissiveIntensity: 0.12 }));

/** White concrete with square hollows between the beams; in one row there are lamps */
function coffers(m: Maker): void {
  const { x: X, z: Z, ceiling: y0, beam } = HALL, width = 0.8, pz = (2 * Z) / 16;
  for (let i = -2; i <= 3; i++) {
    const x = i * 6.4 - 3.2, half = Math.abs(x) > X - 0.1;
    m.put('matte', new THREE.BoxGeometry(half ? width / 2 : width, y0 - beam, 2 * Z, 1, 1, 20), CREAM, [half ? x - Math.sign(x) * width / 4 : x, (y0 + beam) / 2, 0], [0, 0, 0], false);
  }
  const position: number[] = [], normal: number[] = [], color: number[] = [], tint = new THREE.Color(CREAM), dark = new THREE.Color('#3b352f'), p = new THREE.Vector3();
  const known = new Map<number, number>(), light = (x: number, z: number) => { const key = Math.round(x * 5) * 1000 + Math.round(z * 5); let s = known.get(key); if (s === undefined) known.set(key, (s = Math.min(1.05, 0.56 + 1.9 * daylight(p.set(x, y0, z), down)))); return s; };
  const quad = (points: number[][], n: number[], shades: number[], c = tint) => {
    const [a, b_, c_] = points.map((o) => new THREE.Vector3(...(o as [number, number, number]))) as [THREE.Vector3, THREE.Vector3, THREE.Vector3];
    const turn = b_.clone().sub(a).cross(c_.clone().sub(a)).dot(p.set(n[0]!, n[1]!, n[2]!)) < 0;
    for (const k of turn ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) {
      const s = light(points[k]![0]!, points[k]![2]!) * shades[k]!;
      position.push(...points[k]!); normal.push(...n); color.push(c.r * s, c.g * s, c.b * s);
    }
  };
  // Ring between two squares: the lower side of a step, or its upright faces
  const ring = (cx: number, cz: number, ax: number, az: number, ya: number, bx: number, bz: number, yb: number, sa: number, sb: number) => {
    const corner = (hx: number, hz: number, y: number) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, w]) => [cx + u! * hx, y, cz + w! * hz]), A = corner(ax, az, ya), B = corner(bx, bz, yb);
    for (let k = 0; k < 4; k++) { const l = (k + 1) % 4; quad([A[k]!, A[l]!, B[l]!, B[k]!], ya === yb ? [0, -1, 0] : [[0, 0, 1], [-1, 0, 0], [0, 0, -1], [1, 0, 0]][k]!, [sa, sa, sb, sb]); }
  };
  for (let bay = -2; bay <= 2; bay++) for (let i = 0; i < 4; i++) for (let k = 0; k < 16; k++) {
    const px = (6.4 - width) / 4, x = bay * 6.4 - 2.8 + (i + 0.5) * px, z = -Z + (k + 0.5) * pz, hx = px / 2, hz = pz / 2, lamp = i === 1 && k % 3 === 1, vent = i === 1 && k % 6 === 2;
    ring(x, z, hx, hz, y0, 0.55, 0.54, y0, 1, 0.97);
    ring(x, z, 0.55, 0.54, y0, 0.52, 0.51, y0 + 0.22, 0.86, 0.66);
    if (lamp || vent) {
      m.put(lamp ? 'glow' : 'matte', new THREE.PlaneGeometry(1.08, 1.06), lamp ? new THREE.Color(2.6, 2.5, 2.3) : dark, [x, y0 + 0.17, z], [Math.PI / 2, 0, 0], false);
      for (const o of [-0.18, 0.18]) { m.put('matte', new THREE.BoxGeometry(1.08, 0.04, 0.03), lamp ? '#ffffff' : '#6b625a', [x, y0 + 0.14, z + o], [0, 0, 0], false); m.put('matte', new THREE.BoxGeometry(0.03, 0.04, 1.06), lamp ? '#ffffff' : '#6b625a', [x + o, y0 + 0.14, z], [0, 0, 0], false); }
      continue;
    }
    ring(x, z, 0.52, 0.51, y0 + 0.22, 0.42, 0.41, y0 + 0.22, 0.68, 0.72);
    ring(x, z, 0.42, 0.41, y0 + 0.22, 0.39, 0.38, y0 + 0.5, 0.62, 0.44);
    quad([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, w]) => [x + u! * 0.39, y0 + 0.5, z + w! * 0.38]), [0, -1, 0], [0.46, 0.46, 0.46, 0.46]);
  }
  const g = new THREE.BufferGeometry();
  for (const [name, list] of [['position', position], ['normal', normal], ['color', color]] as const) g.setAttribute(name, new THREE.Float32BufferAttribute(list, 3));
  m.b.mesh(g, m.kinds.matte, 0, 0, 0, false);
}

/** Behind the windows: green field with goals, fence, lamps with four globes and the autumn trees */
function outside(m: Maker, { trees, turf }: Pictures): void {
  const { b } = m, light = (r: number, g: number, bl: number) => new THREE.Color(r, g, bl);
  // Sky: almost white above the trees, like in the photos, where the hall is much darker than the day
  const sky = new THREE.PlaneGeometry(420, 90, 1, 6).translate(0, 40, -80), at = sky.attributes.position!, colors = new Float32Array(at.count * 3);
  for (let i = 0; i < at.count; i++) { const k = Math.min(1, Math.max(0, at.getY(i) / 60)); colors.set([2.9 - k * 1.6, 3 - k * 1.2, 3.1 - k * 0.6], i * 3); }
  sky.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  b.mesh(sky, m.kinds.glow, 0, 0, 0, false);
  // One picture, continued by its mirror image left and right, bent around the field
  const wood = new THREE.PlaneGeometry(270, 21.1, 48, 1), wp = wood.attributes.position!, wu = wood.attributes.uv!;
  for (let i = 0; i < wp.count; i++) { const x = wp.getX(i); wp.setXYZ(i, x, wp.getY(i) + 9.7, -66 + (x / 135) ** 2 * 40); wu.setXY(i, 0.42 + x / 135, wu.getY(i)); }
  b.mesh(wood, foliage(trees), 0, 0, 0, false);
  const field = new THREE.PlaneGeometry(270, 60, 1, 24).rotateX(-Math.PI / 2), fu = field.attributes.uv!;
  for (let i = 0; i < fu.count; i++) fu.setXY(i, fu.getX(i) * 22.5, fu.getY(i) * 5);
  // darker under the trees at the far end
  const shade = new Float32Array(fu.count * 3), fp = field.attributes.position!;
  for (let i = 0; i < fu.count; i++) shade.fill(1 - 0.5 * Math.max(0, Math.min(1, (-fp.getZ(i) - 6) / 14)), i * 3, i * 3 + 3);
  field.setAttribute('color', new THREE.BufferAttribute(shade, 3));
  b.mesh(field, new THREE.MeshBasicMaterial({ map: turf, color: light(1.8, 1.65, 1.65), vertexColors: true, fog: false }), 0, -0.12, -42, false);
  const flat = (w: number, d: number, x: number, z: number, y = -0.1) => m.put('glow', new THREE.PlaneGeometry(w, d), light(1.9, 1.95, 1.9), [x, y, z], [-Math.PI / 2, 0, 0]);
  m.put('glow', new THREE.PlaneGeometry(270, 3), light(1.05, 0.98, 0.9), [0, -0.08, -12.6], [-Math.PI / 2, 0, 0]); // path along the hall
  flat(84, 0.14, 0, -18); flat(84, 0.14, 0, -52); flat(0.14, 34, 0, -35);
  m.put('glow', new THREE.RingGeometry(6, 6.14, 48), light(1.9, 1.95, 1.9), [0, -0.1, -35], [-Math.PI / 2, 0, 0]);
  // White goals
  for (const [x, z, yaw] of [[-13, -30, 0.5], [9, -40, 0], [24, -26, -0.4]] as const) {
    const s = Math.sin(yaw), c = Math.cos(yaw), P = (u: number, y: number, w: number): [number, number, number] => [x + u * c + w * s, y, z - u * s + w * c], white = light(1.7, 1.7, 1.7), grey = light(1.1, 1.15, 1.15);
    for (const [a, e, r] of [[P(-1.5, -0.1, 0), P(-1.5, 2, 0), 0.05], [P(1.5, -0.1, 0), P(1.5, 2, 0), 0.05], [P(-1.5, 2, 0), P(1.5, 2, 0), 0.05]] as const) m.put('glow', rod(a, e, r, 6), white, [0, 0, 0]);
    for (let i = 0; i <= 10; i++) { const u = -1.5 + i * 0.3; m.put('glow', rod(P(u, 2, 0), P(u, -0.1, -1.1), 0.008, 3), grey, [0, 0, 0]); }
    for (let i = 1; i < 6; i++) { const k = i / 6; m.put('glow', rod(P(-1.5, 2 - 2.1 * k, -1.1 * k), P(1.5, 2 - 2.1 * k, -1.1 * k), 0.008, 3), grey, [0, 0, 0]); }
  }
  // Fence at the far end
  for (let i = -20; i <= 20; i++) m.put('glow', new THREE.CylinderGeometry(0.05, 0.05, 3, 5), light(0.5, 0.55, 0.55), [i * 3.2, 1.4, -57]);
  for (const y of [0.1, 1.5, 2.9]) m.put('glow', new THREE.BoxGeometry(128, 0.04, 0.04), light(0.6, 0.65, 0.65), [0, y, -57]);
  // Lamps with four white globes and orange cones
  for (const [x, z] of [[-20, -14.5], [16.5, -15.5]] as const) {
    m.put('glow', new THREE.CylinderGeometry(0.06, 0.09, 4.4, 8), light(0.12, 0.13, 0.14), [x, 2.1, z]);
    for (const [u, w] of [[-0.42, 0], [0.42, 0], [0, -0.42], [0, 0.42]] as const) m.put('glow', new THREE.SphereGeometry(0.24, 14, 10), light(2, 2, 1.95), [x + u, 4.3, z + w]);
  }
  for (const [x, z] of [[-5.2, -19], [-7.4, -21.5], [-3.4, -23], [11.5, -20]] as const) { m.put('glow', new THREE.ConeGeometry(0.16, 0.5, 12), light(1.9, 0.5, 0.12), [x, 0.17, z]); m.put('glow', new THREE.BoxGeometry(0.4, 0.04, 0.4), light(1.5, 0.4, 0.1), [x, -0.08, z]); }
  // The roof reaches out over the windows
  m.put('glow', new THREE.BoxGeometry(60, 0.5, 0.2), light(1.25, 1.2, 1.08), [0, 5.95, -13.2]);
  m.put('glow', new THREE.PlaneGeometry(60, 2.3), light(0.72, 0.68, 0.6), [0, 5.7, -12.05], [Math.PI / 2, 0, 0]);
}
export { BLACK, BLUE, CREAM, OAK, RUST, WHITE, YELLOW };
