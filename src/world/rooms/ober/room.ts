import * as THREE from 'three';
import type { Builder } from '../../kit';
import { lathe, pipe, prism, sheet, type P3, type Workshop } from './make';
import { BLACK, STEEL } from './things';

/** Size of the room and of everything in it that one can climb. Middle of the room = 0, north = -z. */
export const ROOM = { w: 21, d: 15, h: 3.9 }, CELL = 1.5;
export const WINDOW = { z0: -6.3, z1: 2.7, y0: 0.98, y1: 3.15 };
export const DECK = { x: -6.5, z: -0.6, h: 1.2 }, STAIRS = { x: -8.9, z: 1.38, n: 6, tread: 0.33 }, ROW = { z0: -5, z1: -2.2, deep: 0.7 }, STAGE = { x: 5.9, z: 4, h: 0.36, step: 0.35 };
/** Two cubes in the corner of the gallery: from the upper one the whole room can be seen. */
export const CUBES = { x: -9.7, z0: -6.7, z1: -5.9 };

export function ground(x: number, z: number): number {
  if (z < DECK.z && x < DECK.x) return DECK.h + (x < CUBES.x && z < CUBES.z1 ? (z < CUBES.z0 ? 0.8 : 0.4) : 0);
  if (x < STAIRS.x && z < STAIRS.z) return ((Math.floor((STAIRS.z - z) / STAIRS.tread) + 1) * DECK.h) / (STAIRS.n + 1);
  if (z > ROW.z0 && z < ROW.z1 && x < DECK.x + 2 * ROW.deep) return x < DECK.x + ROW.deep ? 0.8 : 0.4;
  if (x > STAGE.x && z > STAGE.z - STAGE.step) return z > STAGE.z ? STAGE.h : STAGE.h / 2;
  return 0;
}

const tone = new THREE.Color(), WALL = new THREE.Color('#e9ebcb'), CEILING = new THREE.Color('#dad7cc'), LIT = new THREE.Color('#fffaf0');
/** Corners get a little darker, as in every real room. */
const nook = (distance: number, deep: number, wide: number) => 1 - deep * Math.exp(-Math.max(0, distance) / wide);

export function walls(w: Workshop): void {
  const { w: W, d: D, h: H } = ROOM, T = 0.3, plain = '#d9d9cd';
  // Outer walls: they keep the sun out, so that it only comes in through the windows.
  const top = H + 0.7;
  w.box('matte', W + 2 * T, top, T, 0, 0, -D / 2 - T / 2 - 0.02, plain, 0.001); w.box('matte', W + 2 * T, top, T, 0, 0, D / 2 + T / 2 + 0.02, plain, 0.001); w.box('matte', T, top, D + 2 * T, -W / 2 - T / 2 - 0.02, 0, 0, plain, 0.001);
  const { z0, z1, y0, y1 } = WINDOW, x = W / 2 + T / 2;
  w.box('matte', T, y0, D + 2 * T, x, 0, 0, WALL.getStyle(), 0.001); w.box('matte', T, top - y1, D + 2 * T, x, y1, 0, '#f0f1d9', 0.001);
  for (const [a, b] of [[-D / 2 - T, z0], [z1, D / 2 + T]] as const) w.box('matte', T, y1 - y0, b - a, x, y0, (a + b) / 2, '#f0f1d9', 0.001);
  w.box('matte', W + 4 * T, 0.2, D + 4 * T, 0, H + 0.62, 0, plain, 0.001);
  // What one sees
  const lines = (length: number) => { const near = [0, 0.13, 0.35, 0.75, 1.5].filter((v) => v < length / 2); return [...near, ...near.map((v) => length - v).reverse()]; }; // close together where the shade changes
  const face = (length: number, px: number, pz: number, yaw: number, from = 0, to = H) => {
    const xs = lines(length), ys = lines(to - from), geometry = new THREE.PlaneGeometry(length, to - from, xs.length - 1, ys.length - 1), at = geometry.attributes.position!;
    for (let i = 0; i < at.count; i++) at.setXY(i, xs[i % xs.length]! - length / 2, (to - from) / 2 - ys[Math.floor(i / xs.length)]!);
    w.put('wall', geometry, (vx, y, vz) => { const along = Math.abs(Math.sin(yaw)) > 0.5 ? D / 2 - Math.abs(vz) : W / 2 - Math.abs(vx); return tone.copy(WALL).multiplyScalar(nook(along, 0.2, 0.4) * nook(y, 0.2, 0.3) * nook(H - y, 0.24, 0.35)); }, px, (from + to) / 2, pz, [0, yaw, 0]);
  };
  face(W, 0, -D / 2, 0); face(W, 0, D / 2, Math.PI); face(D, -W / 2, 0, Math.PI / 2);
  const east = (from: number, to: number, a: number, b: number) => face(b - a, W / 2 - 0.002, (a + b) / 2, -Math.PI / 2, from, to);
  east(0, y0, -D / 2, D / 2); east(y1, H, -D / 2, D / 2); east(y0, y1, -D / 2, z0); east(y0, y1, z1, D / 2);
  const skirt = '#3a4046';
  w.box('satin', W, 0.09, 0.016, 0, 0, -D / 2 + 0.008, skirt, 0.003); w.box('satin', 0.016, 0.09, D, -W / 2 + 0.008, 0, 0, skirt, 0.003); w.box('satin', 0.016, 0.09, D, W / 2 - 0.008, 0, 0, skirt, 0.003);
  for (const s of [-1, 1]) w.box('satin', W / 2 - 1.05, 0.09, 0.016, s * (W / 4 + 0.52), 0, D / 2 - 0.008, skirt, 0.003);
}

/** Coffered concrete ceiling of 1975 with lamps in some of its coffers */
export function ceiling(w: Workshop): void {
  const nx = Math.round(ROOM.w / CELL), nz = Math.round(ROOM.d / CELL), lit = (i: number, j: number) => (i % 4 === 1 && j % 4 === 1) || (i % 4 === 3 && j % 4 === 3);
  const steps = 2, square = (half: number, r: number): [number, number][] => [0, 1, 2, 3].flatMap((k) => Array.from({ length: steps + 1 }, (_, i): [number, number] => { const a = ((k + i / steps) * Math.PI) / 2, sx = [1, -1, -1, 1][k]!, sz = [1, 1, -1, -1][k]!; return [sx * (half - r) + Math.cos(a) * r, sz * (half - r) + Math.sin(a) * r]; }));
  // half width, height, radius of the corners, brightness
  const rings = [[0.75, 0.018, 0, 0.5], [0.735, 0, 0.004, 0.96], [0.655, 0.004, 0.1, 1], [0.545, 0.32, 0.075, 0.74], [0.475, 0.35, 0.02, 0.6], [0.462, 0.4, 0.012, 0.42]] as const;
  const outline = rings.map(([half, , r]) => square(half, Math.max(0.0005, r)));
  const cell = (lamp: boolean) => {
    const g = new THREE.BufferGeometry(), position: number[] = [], shade: number[] = [], index: number[] = [], n = outline[0]!.length;
    rings.forEach(([, y, , light], k) => outline[k]!.forEach(([x, z]) => { position.push(x, y, z); shade.push(lamp && k > 2 ? 1.5 : light); }));
    for (let k = 0; k + 1 < rings.length; k++) for (let i = 0; i < n; i++) { const m = (i + 1) % n, a = k * n; index.push(a + i, a + m, a + n + m, a + i, a + n + m, a + n + i); }
    const last = (rings.length - 1) * n; for (let i = 1; i + 1 < n; i++) index.push(last, last + i, last + i + 1);
    g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3)); g.setIndex(index); g.computeVertexNormals();
    return { g, shade };
  };
  const dark = cell(false), light = cell(true), panel = new THREE.PlaneGeometry(0.94, 0.94);
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const x = -ROOM.w / 2 + (i + 0.5) * CELL, z = -ROOM.d / 2 + (j + 0.5) * CELL, lamp = lit(i, j), { g, shade } = lamp ? light : dark;
    let k = 0; const edge = nook(Math.min(ROOM.w / 2 - Math.abs(x), ROOM.d / 2 - Math.abs(z)), 0.12, 0.9);
    w.put('wall', g, () => tone.copy(lamp ? LIT : CEILING).multiplyScalar(shade[k++]! * edge), x, ROOM.h, z);
    if (lamp) w.put('glow', panel, '#fffdf6', x, ROOM.h + 0.3, z, [Math.PI / 2, 0, 0]);
  }
  // Black pipes below the ribs
  for (const z of [-3, 3]) { w.pipe('satin', [[-ROOM.w / 2, ROOM.h - 0.09, z], [ROOM.w / 2, ROOM.h - 0.09, z]], 0.028, BLACK, 0, 8); for (let x = -9; x <= 9; x += 3) { w.box('satin', 0.03, 0.09, 0.03, x, ROOM.h - 0.09, z, BLACK, 0.003); w.round('metal', [[0, -0.06], [0.018, -0.055], [0.01, -0.03], [0.02, 0]], '#a9793f', x + 1.5, ROOM.h - 0.115, z, 8); } }
  w.pipe('satin', [[4.5, ROOM.h - 0.05, -ROOM.d / 2], [4.5, ROOM.h - 0.05, ROOM.d / 2]], 0.02, BLACK, 0, 8);
}

export function windows(w: Workshop, b: Builder, outside: THREE.Texture[]): void {
  const { z0, z1, y0, y1 } = WINDOW, x = ROOM.w / 2 + 0.12, n = 6, step = (z1 - z0) / n, frame = '#23282c';
  for (let i = 0; i <= n; i++) w.box('satin', 0.12, y1 - y0, 0.07, x, y0, z0 + i * step, frame, 0.006);
  for (const [y, h] of [[y0, 0.07], [y1 - 0.07, 0.07], [y0 + 1.5, 0.05]] as const) w.box('satin', 0.12, h, z1 - z0, x, y, (z0 + z1) / 2, frame, 0.006);
  w.box('satin', 0.32, 0.03, z1 - z0 + 0.04, ROOM.w / 2 + 0.12, y0 - 0.02, (z0 + z1) / 2, '#f4f4ee', 0.006);
  w.put('glass', new THREE.PlaneGeometry(z1 - z0, y1 - y0), '#e6f3f2', x + 0.02, (y0 + y1) / 2, (z0 + z1) / 2, [0, -Math.PI / 2, 0]);
  // Venetian blinds, as in 1975, let down in two places
  for (const [i, down] of [[0, 1.35], [3, 0.5], [5, 0.9]] as const) { const mid = z0 + (i + 0.5) * step; w.box('satin', 0.05, 0.04, step - 0.1, x - 0.1, y1 - 0.1, mid, '#f4f3ec', 0.004); for (let k = 0; k * 0.05 < down; k++) w.box('satin', 0.042, 0.002, step - 0.12, x - 0.1, y1 - 0.14 - k * 0.05, mid, '#f4f3ec', 0.0008, [0, 0, 0.5]); w.box('satin', 0.045, 0.018, step - 0.12, x - 0.1, y1 - 0.16 - down, mid, '#e4e3da', 0.004); }
  // Balcony of the building: white sheet metal with holes, bent posts
  w.box('concrete', 1.6, 0.16, 12, ROOM.w / 2 + 1.1, -0.22, -1.8, '#f2efe6', 0.01);
  for (let z = -7.5; z <= 4; z += 1.9) w.pipe('satin', [[12.1, -0.1, z], [12.32, 0.35, z], [12.32, 0.8, z], [12.1, 1.08, z]], 0.025, '#f7f7f4', 0.3, 7);
  w.pipe('satin', [[12.1, 1.1, -7.8], [12.1, 1.1, 4.2]], 0.032, '#f7f7f4', 0, 8);
  const dots = document.createElement('canvas'); dots.width = dots.height = 64;
  const c = dots.getContext('2d')!; c.fillStyle = '#fff'; c.fillRect(0, 0, 64, 64); c.globalCompositeOperation = 'destination-out'; for (const [px, py] of [[16, 16], [48, 16], [32, 48], [0, 48], [64, 48]] as const) { c.beginPath(); c.arc(px, py, 9, 0, 7); c.fill(); }
  const holes = new THREE.CanvasTexture(dots); holes.wrapS = holes.wrapT = THREE.RepeatWrapping; holes.repeat.set(120, 9); holes.anisotropy = 4;
  const railing = b.panel(12, 0.9, 12.28, 0.55, -1.8, -Math.PI / 2, new THREE.MeshStandardMaterial({ map: holes, color: '#f7f7f4', transparent: true, roughness: 0.5, side: THREE.DoubleSide }));
  railing.receiveShadow = false;
  outside.forEach((map, i) => { // trees far away, seen from an upper floor
    const far = b.mesh(new THREE.CylinderGeometry(27, 27, 19.6, 24, 1, true, Math.PI / 2 - 0.9 + (1 - i) * 0.9, 0.9), new THREE.MeshBasicMaterial({ map, color: new THREE.Color(1.25, 1.25, 1.2), side: THREE.BackSide, toneMapped: false }), 1.5, 3.5, -1.8, false);
    map.wrapS = THREE.RepeatWrapping; map.repeat.x = -1; far.receiveShadow = false; // seen from the inside
  });
}

/** Concrete gallery like the one around the assembly hall: stairs, balustrade with a round corner, seats down to the lab */
export function gallery(w: Workshop, b: Builder): void {
  const { x: X, z: Z, h: G } = DECK, T = 0.16, RAIL = 0.85, top = G + RAIL, west = -ROOM.w / 2, north = -ROOM.d / 2, tint = '#e8e4da', floor = '#c3c7cc';
  // Front with the round corner, then the piece beyond the seats
  const r = 0.55, path: [number, number][] = [[-7.05, Z], [X - r, Z], ...Array.from({ length: 9 }, (_, i): [number, number] => { const a = ((i + 1) / 10) * (Math.PI / 2); return [X - r + Math.sin(a) * r, Z - r + Math.cos(a) * r]; }), [X, Z - r], [X, ROW.z1]];
  const deck = [[west, north], [X, north], [X, Z - r], ...path.slice(2, -2).reverse(), [X - r, Z], [west, Z]] as [number, number][];
  w.put('concrete', prism(deck, deck, 0.05, 0.001), floor, 0, G - 0.025, 0); w.box('concrete', 0.1, G - 0.06, ROW.z1 - ROW.z0, X - 0.05, 0, (ROW.z0 + ROW.z1) / 2, tint, 0.001);
  const wall = (line: [number, number][], from: number, to: number) => w.put('concrete', sheet([from, (from + to) / 2, to].map((y) => line.map(([x, z]) => new THREE.Vector3(x, y, z))), T), tint);
  wall(path, 0, top); wall([[X, ROW.z0], [X, (ROW.z0 + north) / 2], [X, north]], 0, top);
  // South face with the window of the aquarium
  w.box('concrete', 1.86, 0.3, T, -7.97, 0, Z, tint, 0.01); w.box('concrete', 1.86, top - 1.04, T, -7.97, 1.04, Z, tint, 0.01); w.box('concrete', 0.12, 0.76, T, -8.84, 0.29, Z, tint, 0.01); w.box('concrete', 0.12, 0.76, T - 0.006, -7.03, 0.29, Z, tint, 0.004);
  // Balustrade beside the stairs
  const slope = [[0, Z], [-top, Z], [-(RAIL + 0.12), STAIRS.z + 0.02], [0, STAIRS.z + 0.02]] as [number, number][];
  w.put('concrete', prism(slope, slope, 0.14, 0.002), tint, STAIRS.x, 0, 0, [0, 0, -Math.PI / 2]);
  // Handrails: black, on short pins
  const rail = (points: P3[]) => { w.put('satin', pipe(points, 0.024, 0.4, 9, 8), BLACK); points.forEach(([x, y, z]) => w.round('metal', [[0.007, 0], [0.007, 0.08]], STEEL, x, y - 0.08, z, 6)); };
  rail([[STAIRS.x, RAIL + 0.19, STAIRS.z], [STAIRS.x, top + 0.07, Z], [X, top + 0.07, Z], [X, top + 0.07, ROW.z1 - 0.04]]); rail([[X, top + 0.07, ROW.z0 - 0.04], [X, top + 0.07, north + 0.04]]);
  rail([[west + 0.07, 0.95, STAIRS.z], [west + 0.07, G + 0.8, Z - 0.1]]);
  // Stairs
  const wide = STAIRS.x - 0.07 - west;
  for (let i = 0; i < STAIRS.n; i++) { const h = ((i + 1) * G) / (STAIRS.n + 1), z = STAIRS.z - (i + 0.5) * STAIRS.tread; w.box('concrete', wide, h, STAIRS.tread, west + wide / 2, 0, z, '#d9d5cb', 0.004); w.box('matte', wide - 0.02, 0.004, 0.05, west + wide / 2, h, z + STAIRS.tread / 2 - 0.03, '#2b3035', 0.001); }
  // Seats: concrete with wooden tops
  const mid = (ROW.z0 + ROW.z1) / 2, length = ROW.z1 - ROW.z0;
  [0.8, 0.4].forEach((h, i) => { const x = X + (i + 0.5) * ROW.deep; w.box('concrete', ROW.deep, h - 0.04, length, x, 0, mid, tint, 0.008); for (let k = 0; k < 4; k++) w.box('oak', ROW.deep / 4 - 0.012, 0.045, length - 0.03, X + i * ROW.deep + ((k + 0.5) * ROW.deep) / 4, h - 0.045, mid, '#ffffff', 0.006); });
  // Cubes to climb
  const q = CUBES.x - west; w.box('oak', q, 0.4, CUBES.z1 - CUBES.z0 - 0.01, west + q / 2, G, (CUBES.z0 + CUBES.z1) / 2, '#ffffff', 0.012); w.box('oak', q, 0.8, CUBES.z0 - north - 0.01, west + q / 2, G, (CUBES.z0 + north) / 2, '#f6e6cc', 0.012);
  // Nobody falls down
  b.block((STAIRS.x + X) / 2, Z, X - STAIRS.x + T, T); b.block(X, (Z + ROW.z1) / 2, T, Z - ROW.z1); b.block(X, (ROW.z0 + north) / 2, T, ROW.z0 - north); b.block(STAIRS.x, (Z + STAIRS.z) / 2, 0.14, STAIRS.z - Z + 0.04);
}

export function door(w: Workshop): void {
  const z = ROOM.d / 2;
  w.box('satin', 2.14, 2.42, 0.1, 0, 0, z - 0.03, BLACK, 0.01);
  for (const s of [-1, 1]) {
    w.box('satin', 0.96, 2.26, 0.05, s * 0.49, 0.03, z - 0.085, '#c9652a', 0.008);
    w.box('satin', 0.42, 1.24, 0.012, s * 0.52, 0.86, z - 0.112, BLACK, 0.004); w.box('glow', 0.36, 1.18, 0.012, s * 0.52, 0.89, z - 0.115, '#cfe0dc', 0.002);
    w.box('metal', 0.94, 0.2, 0.008, s * 0.49, 0.05, z - 0.113, STEEL, 0.002);
    w.pipe('metal', [[s * 0.12, 0.98, z - 0.11], [s * 0.12, 0.98, z - 0.17], [s * 0.86, 0.98, z - 0.17], [s * 0.86, 0.98, z - 0.11]], 0.016, STEEL, 0.03, 8);
  }
  w.box('satin', 0.03, 2.3, 0.06, 0, 0.02, z - 0.09, BLACK, 0.004);
  w.box('matte', 2.6, 0.012, 1.3, 0, 0, z - 0.85, '#30363b', 0.004);
}

/** Raised stage of the English corner with its curtain */
export function stage(w: Workshop, b: Builder): void {
  const { x: X, z: Z, h, step } = STAGE, east = ROOM.w / 2, south = ROOM.d / 2, wide = east - X, deep = south - Z;
  w.box('matte', wide, h - 0.03, deep, X + wide / 2, 0, Z + deep / 2, '#2a2d31', 0.004); w.box('matte', wide, h / 2 - 0.03, step, X + wide / 2, 0, Z - step / 2, '#2a2d31', 0.004);
  const boards = 14; for (let i = 0; i < boards; i++) w.box('oak', wide + 0.02, 0.032, deep / boards - 0.004, X + wide / 2, h - 0.032, Z + ((i + 0.5) * deep) / boards, ['#d6a873', '#c99a66', '#ddb181'][i % 3]!, 0.003);
  for (let i = 0; i < 2; i++) w.box('oak', wide + 0.02, 0.032, step / 2 - 0.004, X + wide / 2, h / 2 - 0.032, Z - step + ((i + 0.5) * step) / 2, ['#d6a873', '#c99a66'][i]!, 0.003);
  for (const [y, z] of [[h, Z], [h / 2, Z - step]] as const) w.box('metal', wide + 0.03, 0.012, 0.02, X + wide / 2, y - 0.01, z + 0.004, '#d8a63a', 0.003);
  // Curtain with folds, one half is pushed to the side
  const cloth = (x0: number, x1: number, z: number, folds: number, y0: number, y1: number, swing: number) => { const n = folds * 6; return sheet([0, 0.25, 0.6, 1].map((t) => Array.from({ length: n + 1 }, (_, i) => new THREE.Vector3(x0 + ((x1 - x0) * i) / n, y1 + (y0 - y1) * t, z + Math.sin((i / 6) * Math.PI * 2) * swing * (0.55 + 0.45 * t) + Math.sin(i * 0.37) * 0.015))), 0); };
  const red = (_x: number, _y: number, z: number) => tone.set('#a3141f').multiplyScalar(0.55 + 0.6 * THREE.MathUtils.clamp((6.45 - z) / 0.16, 0, 1));
  w.put('cloth', cloth(7, east, 6.37, 17, h + 0.02, 3.3, 0.07), red); w.put('cloth', cloth(X + 0.1, east, 6.2, 22, 2.86, 3.34, 0.045), (_x, y) => tone.set(y < 2.92 ? '#e0a92f' : '#8c101a'));
  w.pipe('satin', [[X, 3.36, 6.3], [east, 3.36, 6.3]], 0.03, BLACK, 0, 8); for (const x of [X + 0.3, 8, 10.2]) w.pipe('satin', [[x, 3.36, 6.3], [x, ROOM.h, 6.3]], 0.012, BLACK, 0, 6);
  b.block((7 + east) / 2, 6.37, east - 7, 0.14);
  // Lamp bar
  w.pipe('satin', [[X, 3.5, 3.6], [east, 3.5, 3.6]], 0.024, BLACK, 0, 8); for (const x of [X + 0.4, east - 0.4]) w.pipe('satin', [[x, 3.5, 3.6], [x, ROOM.h, 3.6]], 0.012, BLACK, 0, 6);
  for (const [x, color] of [[6.9, '#ffe2a8'], [8.2, '#ffe2a8'], [9.5, '#a8c6ff']] as const) w.at(x, 3.4, 3.6, 0, () => { w.put('satin', lathe([[0, 0], [0.05, 0], [0.075, 0.03], [0.085, 0.2], [0.1, 0.22]], 14), BLACK, 0, 0, 0, [0.95, 0, 0]); w.put('glow', new THREE.CircleGeometry(0.08, 14), color, 0, 0.115, 0.163, [0.95 - Math.PI / 2, 0, 0]); });
}
export const column = (w: Workshop, b: Builder, x: number, z: number) => { w.box('concrete', 0.46, ROOM.h + 0.05, 0.46, x, 0, z, '#f1efe8', 0.03); b.block(x, z, 0.46, 0.46); };
