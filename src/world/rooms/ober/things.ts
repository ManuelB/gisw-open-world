import * as THREE from 'three';
import { seeded } from '../../../games/questions';
import { ball, blob, lathe, pipe, plate, sheet, softBox, tube, type P3, type Workshop } from './make';

export const TOP = '#4a4d53', WHITE = '#eceae2', STEEL = '#c3c8cc', BLACK = '#1d2124', GREY = '#8b9299', ORANGE = '#e8762b', YELLOW = '#f2bd2c', RED = '#c8402f', BLUE = '#1d5fa8', OAK = '#ffffff';
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

// ---------------------------------------------------------------- Glassware (a third larger than real, so that one can see it)

const CLEAR = '#eefaf6';
export function beaker(w: Workshop, x: number, y: number, z: number, r: number, h: number, color?: string, level = 0.55): void {
  w.round('glass', [[0, 0], [r * 0.95, 0], [r, 0.008], [r, h * 0.96], [r * 1.07, h]], CLEAR, x, y, z, 20);
  if (color) w.round('liquid', [[r * 0.93, 0.006], [r * 0.93, h * level], [0, h * level]], color, x, y, z, 16);
  for (let i = 1; i < 5; i++) w.box('matte', r * 0.4, 0.003, 0.002, x, y + h * (0.12 + i * 0.13), z + r * 1.0, '#ffffff', 0.0005);
}
export function erlenmeyer(w: Workshop, x: number, y: number, z: number, r: number, h: number, color?: string, level = 0.4): void {
  const neck = r * 0.36, shoulder = h * 0.72, at = (k: number) => r + ((neck - r) * k * h) / shoulder;
  w.round('glass', [[0, 0], [r * 0.94, 0], [r, 0.01], [neck, shoulder], [neck, h * 0.96], [neck * 1.25, h]], CLEAR, x, y, z, 20);
  if (color) w.round('liquid', [[r * 0.92, 0.006], [at(level) * 0.92, h * level], [0, h * level]], color, x, y, z, 16);
}
export function roundFlask(w: Workshop, x: number, y: number, z: number, r: number, neck: number, color?: string, level = 0.55, turn?: P3): void {
  const arc = (from: number, to: number, k: number): [number, number][] => Array.from({ length: 11 }, (_, i): [number, number] => { const a = from + ((to - from) * i) / 10; return [Math.max(0, Math.sin(a) * r * k), r - Math.cos(a) * r * k]; });
  w.round('glass', [...arc(0, Math.PI - 0.32, 1), [r * 0.31, r * 2 + neck], [r * 0.4, r * 2 + neck + 0.008]], CLEAR, x, y, z, 20, turn);
  if (color) { const a = Math.acos(1 - 2 * level); w.round('liquid', [...arc(0, a, 0.94), [0, r - Math.cos(a) * r * 0.94]], color, x, y, z, 18, turn); }
}
export function cylinder(w: Workshop, x: number, y: number, z: number, r: number, h: number, color: string, level = 0.6): void {
  w.round('glass', [[r * 2, 0], [r * 2, 0.012], [r, 0.02], [r, h], [r * 1.2, h + 0.005]], CLEAR, x, y, z, 14);
  w.round('liquid', [[r * 0.9, 0.022], [r * 0.9, h * level], [0, h * level]], color, x, y, z, 12);
}
export function testTubes(w: Workshop, x: number, y: number, z: number, yaw: number, colors: string[]): void {
  w.at(x, y, z, yaw, () => {
    const n = colors.length, wide = n * 0.058 + 0.04;
    for (const h of [0.012, 0.075, 0.135]) w.box('oak', wide, 0.012, 0.07, 0, h, 0, '#d9a066', 0.003);
    for (const s of [-1, 1]) w.box('oak', 0.014, 0.165, 0.08, (s * wide) / 2, 0, 0, '#d9a066', 0.004);
    colors.forEach((color, i) => { const px = (i - (n - 1) / 2) * 0.058; w.round('glass', [[0, 0.026], [0.012, 0.03], [0.018, 0.045], [0.018, 0.205], [0.021, 0.208]], CLEAR, px, 0, 0, 10); w.round('liquid', [[0, 0.028], [0.011, 0.031], [0.0165, 0.045], [0.0165, 0.1 + 0.04 * ((i * 7) % 3) / 2], [0, 0.1 + 0.04 * ((i * 7) % 3) / 2]], color, px, 0, 0, 10); });
  });
}
/** Bottle for chemicals: brown glass or white plastic with a label */
export function bottle(w: Workshop, x: number, y: number, z: number, r: number, h: number, color: string, cap = '#22262a', label = '#f6f3e8', sides = 12): void {
  w.round('satin', [[0, 0], [r * 0.94, 0], [r, r * 0.08], [r, h * 0.62], [r * 0.82, h * 0.72], [r * 0.42, h * 0.8], [r * 0.42, h * 0.86]], color, x, y, z, sides);
  w.round('satin', [[r * 0.5, h * 0.84], [r * 0.5, h * 0.99], [0, h]], cap, x, y, z, sides);
  if (label) w.round('matte', [[r * 1.012, h * 0.16], [r * 1.012, h * 0.52]], label, x, y, z, sides);
}
export function dish(w: Workshop, x: number, y: number, z: number, color: string): void {
  w.round('glass', [[0, 0], [0.055, 0], [0.055, 0.018]], CLEAR, x, y, z, 18); w.round('liquid', [[0.051, 0.003], [0.051, 0.008], [0, 0.008]], color, x, y, z, 16);
}
/** Stand with a heavy foot. Returns nothing, clamps are added by hand. */
export function stand(w: Workshop, x: number, y: number, z: number, h: number): void {
  w.box('satin', 0.16, 0.018, 0.24, x, y, z + 0.06, '#3b4248', 0.005); w.round('metal', [[0.007, 0], [0.007, h], [0, h + 0.004]], STEEL, x, y + 0.015, z, 8);
}
export const clamp = (w: Workshop, from: P3, to: P3) => { w.pipe('metal', [from, to], 0.006, STEEL, 0, 6); w.box('satin', 0.03, 0.034, 0.03, from[0], from[1] - 0.017, from[2], '#3f464c', 0.006); };

// ---------------------------------------------------------------- Lab furniture

export function stool(w: Workshop, x: number, z: number, turn: number, h = 0.52): void { // like the ones here since 1975
  w.at(x, 0, z, turn, () => {
    w.round('satin', [[0, h - 0.035], [0.155, h - 0.035], [0.172, h - 0.02], [0.172, h - 0.008], [0.15, h], [0, h - 0.006]], '#26292c', 0, 0, 0, 20);
    w.round('metal', [[0.017, 0.24], [0.017, h - 0.03]], STEEL, 0, 0, 0, 10); w.round('satin', [[0.03, 0.05], [0.03, 0.26], [0.022, 0.28], [0, 0.28]], '#26292c', 0, 0, 0, 12);
    for (let i = 0; i < 4; i++) w.at(0, 0, 0, (i * Math.PI) / 2, () => { w.pipe('metal', [[0.02, 0.075, 0], [0.13, 0.055, 0], [0.215, 0.022, 0]], 0.013, STEEL, 0, 5); w.round('satin', [[0.017, 0], [0.017, 0.022], [0, 0.026]], '#26292c', 0.21, 0, 0, 6); });
  });
}
/** Swan-neck tap */
function tap(w: Workshop, x: number, y: number, z: number, yaw: number, color: string): void {
  w.small(() => w.at(x, y, z, yaw, () => {
    w.round('metal', [[0.022, 0], [0.022, 0.012], [0.012, 0.02], [0.012, 0.06]], STEEL, 0, 0, 0, 12);
    w.pipe('metal', [[0, 0.05, 0], [0, 0.27, 0], [0, 0.3, 0.07], [0, 0.27, 0.14], [0, 0.19, 0.145]], 0.0095, STEEL, 0.07, 9);
    w.pipe('metal', [[0, 0.05, 0], [0, 0.05, -0.035]], 0.007, STEEL, 0, 7); w.round('satin', [[0, 0], [0.02, 0.002], [0.02, 0.014], [0, 0.018]], color, 0, 0.05, -0.05, 10, [Math.PI / 2, 0, 0]);
  }));
}
/** Gas tap: yellow handle, as on every lab bench */
function gas(w: Workshop, x: number, y: number, z: number, yaw: number): void {
  w.small(() => w.at(x, y, z, yaw, () => { w.round('metal', [[0.02, 0], [0.02, 0.008], [0.01, 0.012], [0.01, 0.05]], STEEL, 0, 0, 0, 10, [Math.PI / 2, 0, 0]); w.pipe('metal', [[0, 0, 0.045], [0, -0.005, 0.075], [0, -0.04, 0.095]], 0.007, STEEL, 0.02, 7); w.box('satin', 0.012, 0.012, 0.05, 0, 0.012, 0.04, YELLOW, 0.004); }));
}
const socket = (w: Workshop, x: number, y: number, z: number, yaw: number) => w.at(x, y, z, yaw, () => { w.box('satin', 0.07, 0.07, 0.008, 0, -0.035, 0.003, '#f7f7f4', 0.003); w.round('matte', [[0.024, 0.0075], [0, 0.0075]], '#b9bdbd', 0, 0, 0, 14, [Math.PI / 2, 0, 0]); });

export const BENCH = 0.8, SINK = BENCH + 0.17;
/** Lab island: black steel frame, white shelves, dark top, sink block in the middle with two taps */
export function island(w: Workshop, x: number, z: number, wide = 2.4, deep = 1.5): void {
  w.at(x, 0, z, 0, () => {
    w.put('satin', plate(wide, 0.035, deep, 0.05, 0.008), TOP, 0, BENCH - 0.0175, 0);
    for (const sx of [-1, 0, 1]) for (const sz of [-1, 1]) w.box('satin', 0.045, BENCH - 0.035, 0.045, sx * (wide / 2 - 0.06), 0, sz * (deep / 2 - 0.06), BLACK, 0.004);
    for (const sz of [-1, 1]) { w.box('satin', wide - 0.1, 0.045, 0.03, 0, BENCH - 0.085, sz * (deep / 2 - 0.06), BLACK, 0.004); w.box('satin', wide / 2 - 0.2, 0.018, 0.3, -wide / 4, BENCH - 0.24, sz * (deep / 2 - 0.25), WHITE, 0.003); w.box('satin', wide / 2 - 0.2, 0.018, 0.3, wide / 4, BENCH - 0.24, sz * (deep / 2 - 0.25), WHITE, 0.003); }
    for (const sx of [-1, 1]) w.box('satin', 0.03, 0.045, deep - 0.1, sx * (wide / 2 - 0.06), BENCH - 0.085, 0, BLACK, 0.004);
    w.box('oak', 1, BENCH - 0.12, 0.52, 0, 0.06, 0, OAK, 0.006); w.box('matte', 0.94, 0.06, 0.46, 0, 0, 0, BLACK, 0.003);
    // Sink block
    const bw = 0.86, bd = 0.56, h = SINK - BENCH;
    for (const s of [-1, 1]) { w.box('satin', bw, h - 0.02, 0.03, 0, BENCH, s * (bd / 2 - 0.015), WHITE, 0.004); w.box('satin', 0.03, h - 0.02, bd - 0.05, s * (bw / 2 - 0.015), BENCH, 0, WHITE, 0.004); w.box('satin', bw + 0.03, 0.024, 0.11, 0, SINK - 0.024, s * (bd / 2 - 0.045), '#f6f5ef', 0.006); w.box('satin', 0.13, 0.024, bd - 0.18, s * (bw / 2 - 0.055), SINK - 0.024, 0, '#f6f5ef', 0.005); }
    w.box('satin', bw - 0.1, 0.01, bd - 0.1, 0, BENCH + 0.004, 0, '#c9cfd0', 0.002); w.round('metal', [[0.03, 0.016], [0.026, 0.017], [0, 0.0165]], '#8d9498', 0, BENCH, 0.04, 14);
    tap(w, -0.1, SINK, -0.225, 0, BLUE); tap(w, 0.1, SINK, -0.225, 0, RED);
    for (const s of [-1, 1]) { gas(w, 0.14 * s, BENCH + 0.085, s * (bd / 2), s > 0 ? 0 : Math.PI); socket(w, -0.16 * s, BENCH + 0.085, s * (bd / 2), s > 0 ? 0 : Math.PI); }
    gas(w, bw / 2, BENCH + 0.085, 0, Math.PI / 2); gas(w, -bw / 2, BENCH + 0.085, 0, -Math.PI / 2);
  });
}
/** Bench of the teacher: dark top on a light oak front, as in the chemistry room of today */
export function demoBench(w: Workshop, x: number, z: number, wide: number, deep = 0.85, h = 0.86): void {
  w.at(x, 0, z, 0, () => {
    w.put('satin', plate(wide + 0.1, 0.05, deep + 0.1, 0.025, 0.01), TOP, 0, h - 0.025, 0);
    w.box('oak', wide, h - 0.13, deep, 0, 0.08, 0, OAK, 0.005); w.box('matte', wide - 0.1, 0.08, deep - 0.1, 0, 0, 0, BLACK, 0.003);
    const parts = Math.round(wide / 0.75);
    for (let i = 0; i <= parts; i++) for (const s of [-1, 1]) w.box('oak', 0.05, h - 0.13, 0.016, -wide / 2 + 0.025 + (i * (wide - 0.05)) / parts, 0.08, s * (deep / 2 + 0.006), '#f3dcbb', 0.003);
    for (let i = 0; i < parts; i++) { const px = -wide / 2 + ((i + 0.5) * wide) / parts; w.pipe('metal', [[px - 0.07, h - 0.2, -deep / 2 - 0.004], [px - 0.07, h - 0.2, -deep / 2 - 0.035], [px + 0.07, h - 0.2, -deep / 2 - 0.035], [px + 0.07, h - 0.2, -deep / 2 - 0.004]], 0.006, STEEL, 0.015, 6); }
    // Basin at the right end
    w.at(wide / 2 - 0.42, 0, -0.03, 0, () => { w.put('metal', plate(0.52, 0.012, 0.42, 0.04, 0.004), STEEL, 0, h + 0.004, 0); w.put('satin', plate(0.44, 0.004, 0.34, 0.05, 0.001), '#7c858a', 0, h + 0.0105, 0); w.round('metal', [[0.03, 0], [0, 0]], '#3d4448', 0, h + 0.0135, 0, 14); tap(w, 0, h + 0.008, -0.17, 0, BLUE); });
  });
}
/** Bunsen burner under a tripod with a flask on it. The flame is made elsewhere. */
export function tripod(w: Workshop, x: number, y: number, z: number, liquid: string): void {
  w.at(x, y, z, 0.4, () => {
    for (let i = 0; i < 3; i++) { const a = (i * Math.PI * 2) / 3; w.pipe('metal', [[Math.cos(a) * 0.075, 0.235, Math.sin(a) * 0.075], [Math.cos(a) * 0.115, 0, Math.sin(a) * 0.115]], 0.005, '#6d757b', 0, 6); }
    w.put('metal', new THREE.TorusGeometry(0.078, 0.006, 6, 20), '#6d757b', 0, 0.235, 0, [Math.PI / 2, 0, 0]);
    w.box('matte', 0.17, 0.004, 0.17, 0, 0.24, 0, '#a9adad', 0.001);
    w.round('satin', [[0, 0], [0.05, 0], [0.05, 0.012], [0.02, 0.026], [0.012, 0.028]], '#2a50a0', 0, 0, 0, 16); w.round('metal', [[0.0115, 0.02], [0.0115, 0.05], [0.016, 0.052], [0.016, 0.07], [0.0115, 0.072], [0.0115, 0.13], [0.009, 0.13]], '#c79a55', 0, 0, 0, 12);
    roundFlask(w, 0, 0.243, 0, 0.075, 0.09, liquid, 0.5);
  });
}

/** Tall cupboard with glass doors, open to look at. `fill` puts things on its shelves: called with the shelf's height and number. */
export function cupboard(w: Workshop, wide: number, fill: (y: number, shelf: number, wide: number) => void, h = 2.15, deep = 0.42): void {
  const low = 0.82, inner = '#e4e6df';
  w.box('satin', wide, low, deep, 0, 0.06, 0, WHITE, 0.004); w.box('matte', wide - 0.02, 0.06, deep - 0.05, 0, 0, -0.01, BLACK, 0.002);
  for (const s of [-1, 1]) { w.box('satin', wide / 2 - 0.02, low - 0.06, 0.018, (s * wide) / 4, 0.09, deep / 2 + 0.006, '#f7f5ee', 0.004); w.box('satin', 0.014, 0.14, 0.02, s * 0.05, low - 0.22, deep / 2 + 0.022, '#6d757b', 0.004); }
  w.box('matte', wide, h - low - 0.06, 0.016, 0, low + 0.06, -deep / 2 + 0.008, inner, 0.002);
  for (const s of [-1, 1]) w.box('satin', 0.03, h - low - 0.06, deep, s * (wide / 2 - 0.015), low + 0.06, 0, WHITE, 0.003);
  w.box('satin', wide, 0.045, deep + 0.02, 0, h - 0.045, 0, WHITE, 0.005);
  const levels = [low + 0.075, low + 0.4, low + 0.71, low + 0.99];
  levels.forEach((y, i) => { if (i) w.box('satin', wide - 0.06, 0.015, deep - 0.08, 0, y - 0.015, -0.01, '#f7f5ee', 0.002); fill(y, i, wide - 0.14); });
  for (const s of [-1, 1]) { w.put('glass', softBox(wide / 2 - 0.02, h - low - 0.12, 0.006, 0.001), '#dff0ee', (s * wide) / 4, (h + low + 0.02) / 2, deep / 2 - 0.012 - (s > 0 ? 0.012 : 0)); w.box('satin', 0.022, h - low - 0.12, 0.014, s * 0.012, low + 0.08, deep / 2 - 0.012 - (s > 0 ? 0.012 : 0), '#c9ccc8', 0.003); }
}
export function brownBottles(w: Workshop, seed: number, colors = ['#5a2c0e', '#4b250d', '#6b3813', '#f2f0e8', '#3b2010']) {
  const r = seeded(seed);
  return (y: number, _shelf: number, wide: number) => { for (let x = -wide / 2; x < wide / 2;) { const big = r(), radius = 0.036 + big * 0.022, h = 0.15 + big * 0.09; x += radius; const color = colors[Math.floor(r() * colors.length)]!; bottle(w, x, y, -0.05 + r() * 0.1, radius, h, color, ['#1d2124', '#c8402f', '#1d5fa8', '#1d2124'][Math.floor(r() * 4)], ['#f6f3e8', '#fffdf4', '#f2d98a'][Math.floor(r() * 3)], 9); x += radius + 0.012 + (r() < 0.12 ? 0.08 : 0); } };
}
export function minerals(w: Workshop, seed: number) {
  const r = seeded(seed), colors = ['#7b4fb0', '#4fa3a0', '#c98b4a', '#d6d2c4', '#5f7f3f', '#b0503c', '#3f5fa8', '#e2b93b'];
  return (y: number, shelf: number, wide: number) => { for (let i = 0; i < 6; i++) { const x = -wide / 2 + 0.09 + (i * (wide - 0.18)) / 5, color = colors[(i * 3 + shelf * 5) % colors.length]!; if ((i + shelf) % 3 === 0) crystal(w, x, y, 0, 0.07 + r() * 0.05, color, seed + i + shelf * 7); else if ((i + shelf) % 3 === 1) w.put('matte', rock(seed + i), color, x, y + 0.045, 0, [0, r() * 6, 0], 0.055 + r() * 0.02); else ammonite(w, x, y + 0.075, 0.02, 0.07, color); } };
}
export function crystal(w: Workshop, x: number, y: number, z: number, size: number, color: string, seed: number): void {
  const r = seeded(seed);
  w.put('matte', rock(seed), '#6f6a63', x, y + size * 0.14, z, [0, 0, 0], [size * 0.75, size * 0.3, size * 0.55]);
  for (let i = 0; i < 6; i++) { const h = size * (0.8 + r() * 1.1), q = size * (0.13 + r() * 0.1); w.round('liquid', [[q, 0], [q, h * 0.78], [0, h]], color, x + (r() - 0.5) * size * 0.7, y + size * 0.15, z + (r() - 0.5) * size * 0.4, 6, [(r() - 0.5) * 0.9, r() * 3, (r() - 0.5) * 0.9]); }
}
const rock = (seed: number) => { const r = seeded(seed), g = new THREE.IcosahedronGeometry(1, 1), at = g.attributes.position!, moved = new Map<string, number>(); for (let i = 0; i < at.count; i++) { const key = [at.getX(i), at.getY(i), at.getZ(i)].map((n) => n.toFixed(2)).join(), k = moved.get(key) ?? 0.75 + r() * 0.4; moved.set(key, k); at.setXYZ(i, at.getX(i) * k, at.getY(i) * k * 0.8, at.getZ(i) * k); } g.computeVertexNormals(); return g; };
function ammonite(w: Workshop, x: number, y: number, z: number, size: number, color: string): void {
  const path = Array.from({ length: 29 }, (_, i) => { const a = i * 0.55, q = size * 0.14 * Math.exp(i * 0.0627); return V(Math.cos(a) * q, Math.sin(a) * q, 0); });
  w.put('matte', tube(path, (t) => size * (0.05 + 0.3 * t * t), 6), color, x, y, z);
}

// ---------------------------------------------------------------- Classroom furniture

/** Grey shell chair with the oval handle and swinging steel frame */
let shell: { seat: THREE.BufferGeometry; back: THREE.BufferGeometry; frame: THREE.BufferGeometry } | null = null;
function shellChair() {
  const side = new THREE.CatmullRomCurve3([V(0, 0.4, 0.225), V(0, 0.43, 0.195), V(0, 0.438, 0.1), V(0, 0.428, -0.04), V(0, 0.44, -0.14), V(0, 0.5, -0.2), V(0, 0.6, -0.225), V(0, 0.71, -0.25), V(0, 0.835, -0.292)], false, 'centripetal');
  const L = side.getLength(), half = (s: number) => 0.2 - 0.028 * Math.exp(-(((s - L * 0.56) / 0.09) ** 2)) + 0.006 * (s / L);
  const at = (x: number, s: number) => { const t = Math.min(1, Math.max(0, s / L)), p = side.getPointAt(t), d = side.getTangentAt(t), q = x / 0.2; return p.add(V(x, 0, 0)).addScaledVector(V(0, -d.z, d.y), q * q * 0.022); };
  const split = L - 0.2, rows = 13, cols = 8;
  const seat = Array.from({ length: rows }, (_, i) => { const s = (split * i) / (rows - 1), corner = Math.max(0, 0.05 - s), k = half(s) - (0.05 - Math.sqrt(Math.max(0, 0.0025 - corner * corner))); return Array.from({ length: cols + 1 }, (_c, j) => at(((j / cols) * 2 - 1) * k, s)); });
  // Around the hole
  const hx = 0.078, hs = 0.021, middle = L - 0.072, top = L - middle, bottom = middle - split, r = 0.06, angles = new Set<number>();
  for (let i = 0; i < 28; i++) angles.add((i / 28) * Math.PI * 2);
  const wide = half(split);
  for (const a of [Math.atan2(-bottom, wide), Math.atan2(-bottom, -wide)]) angles.add((a + Math.PI * 2) % (Math.PI * 2));
  const outline = (a: number): [number, number] => { const cx = Math.cos(a), cy = Math.sin(a), k = Math.min(wide / Math.max(1e-6, Math.abs(cx)), (cy > 0 ? top : bottom) / Math.max(1e-6, Math.abs(cy))); let x = cx * k, y = cy * k; if (y > top - r && Math.abs(x) > wide - r) { const ox = Math.sign(x) * (wide - r), oy = top - r, l = Math.hypot(x - ox, y - oy); if (l > r) { x = ox + ((x - ox) * r) / l; y = oy + ((y - oy) * r) / l; } } return [x, y]; };
  const around = [...angles].sort((a, b) => a - b), rings = [0, 0.3, 1].map((k) => around.map((a) => { const [x, y] = outline(a), l = Math.hypot(Math.cos(a) / hx, Math.sin(a) / hs), ix = Math.cos(a) / l, iy = Math.sin(a) / l; return at(ix + (x - ix) * k, middle + iy + (y - iy) * k); }));
  const frame = pipe([[-0.15, 0.405, -0.12], [-0.15, 0.415, 0.17], [-0.17, 0.012, 0.2], [-0.19, 0.012, -0.24], [0.19, 0.012, -0.24], [0.17, 0.012, 0.2], [0.15, 0.415, 0.17], [0.15, 0.405, -0.12]], 0.011, 0.06, 7, 4);
  return { seat: sheet(seat, 0.009), back: sheet(rings, 0.009, true), frame };
}
export function chair(w: Workshop, x: number, z: number, yaw: number, y = 0, color = '#959b9f'): void {
  shell ??= shellChair();
  w.at(x, y, z, yaw, () => { w.put('satin', shell!.seat, color); w.put('satin', shell!.back, color); w.put('metal', shell!.frame, STEEL); });
}
/** White table with steel feet */
export function whiteTable(w: Workshop, x: number, z: number, wide = 1.3, deep = 0.65, h = 0.7): void {
  w.at(x, 0, z, 0, () => {
    w.put('satin', plate(wide, 0.026, deep, 0.03, 0.006), '#f4f4f0', 0, h - 0.013, 0); w.put('satin', plate(wide + 0.006, 0.014, deep + 0.006, 0.032, 0.004), '#b9bfc3', 0, h - 0.014, 0);
    for (const s of [-1, 1]) { w.box('metal', 0.05, h - 0.06, 0.03, s * (wide / 2 - 0.12), 0.03, -deep * 0.18, STEEL, 0.006); w.box('metal', 0.05, 0.03, deep - 0.06, s * (wide / 2 - 0.12), 0, 0, STEEL, 0.008); w.box('metal', 0.045, 0.028, deep - 0.12, s * (wide / 2 - 0.12), h - 0.055, 0, STEEL, 0.006); }
    w.box('metal', wide - 0.26, 0.05, 0.02, 0, h - 0.09, -deep * 0.18, STEEL, 0.004);
  });
}
export function books(w: Workshop, wide: number, x: number, y: number, z: number, seed: number, colors = ['#b03a2e', '#2e6da4', '#e2b93b', '#3b7d4f', '#f0ece0', '#7a4b8c', '#d87a2c', '#31434f', '#5fa8b0'], tall = 0.24): void {
  const r = seeded(seed);
  for (let px = -wide / 2; px < wide / 2 - 0.05;) {
    const t = 0.018 + r() * 0.032, h = tall * (0.72 + r() * 0.28), d = 0.15 + r() * 0.05, color = colors[Math.floor(r() * colors.length)]!, lean = r() < 0.07 ? 0.22 : 0;
    if (r() < 0.05) { px += 0.07; continue; }
    w.box('matte', t, h, d, x + px + t / 2 + lean * 0.08, y, z, color, 0.001, [0, 0, -lean]); w.box('matte', t * 0.7, 0.012, 0.002, x + px + t / 2 + lean * 0.11, y + h * 0.75, z + d / 2 + 0.0005, r() < 0.5 ? '#f3e9c9' : '#20262c', 0.0004, [0, 0, -lean]);
    px += t + 0.002 + lean * 0.24;
  }
}
/** Open book */
export function openBook(w: Workshop, x: number, y: number, z: number, yaw: number, cover: string, size = 1): void {
  const page = (s: number) => sheet(Array.from({ length: 6 }, (_, i) => { const t = i / 5; return [-0.11, 0.11].map((pz) => V(s * t * 0.16, 0.012 + 0.018 * Math.sin(Math.min(1, t * 1.4) * Math.PI) * (1 - t * 0.6), pz)); }), 0.004);
  w.at(x, y, z, yaw, () => { w.box('matte', 0.34, 0.006, 0.235, 0, 0, 0, cover, 0.002); for (const s of [-1, 1]) { w.put('matte', page(s), '#fbf7ea'); for (let i = 0; i < 6; i++) w.box('matte', 0.11, 0.0006, 0.004, s * 0.085, 0.0245, -0.075 + i * 0.028, '#a5a39b', 0.0002); } }, size);
}
export function cushion(w: Workshop, x: number, y: number, z: number, color: string, yaw = 0, size = 0.24): void {
  w.put('matte', blob(14, (p) => { const k = 1 / Math.max(Math.abs(p.x), Math.abs(p.z), 0.72); p.x *= 0.55 + 0.45 * k; p.z *= 0.55 + 0.45 * k; p.y *= 0.34; }), color, x, y + size * 0.3, z, [0, yaw, 0], size);
}

// ---------------------------------------------------------------- Bones

const BONE = '#e8ddc0', DARK = '#2a2019';
export function skull(w: Workshop, x: number, y: number, z: number, yaw: number, size = 1): void {
  w.at(x, y, z, yaw, () => {
    w.put('satin', blob(18, (p) => { p.x *= 0.074 * (1 - 0.16 * Math.max(0, p.z)); p.z *= 0.094; p.y *= p.y > 0 ? 0.078 : 0.055; if (p.y < -0.02 && p.z > 0.02) p.x *= 0.82; }), BONE, 0, 0.125, -0.01);
    w.put('satin', blob(12, (p) => { p.x *= 0.047 - 0.008 * p.y; p.y *= 0.05; p.z *= 0.042; }), BONE, 0, 0.076, 0.047); // upper jaw
    for (const s of [-1, 1]) {
      w.put('matte', ball(12), DARK, s * 0.03, 0.112, 0.071, [0, s * 0.3, 0], [0.0195, 0.0185, 0.014]);
      w.put('satin', new THREE.TorusGeometry(0.0205, 0.0045, 6, 14), BONE, s * 0.03, 0.112, 0.0755, [0, s * 0.32, 0]);
      w.pipe('satin', [[s * 0.05, 0.095, 0.064], [s * 0.068, 0.092, 0.03], [s * 0.069, 0.095, -0.005]], 0.0055, BONE, 0.03, 6);
      w.pipe('satin', [[s * 0.063, 0.08, 0.0], [s * 0.058, 0.03, 0.012], [s * 0.022, 0.014, 0.078]], 0.0085, BONE, 0.03, 7); // lower jaw
    }
    w.pipe('satin', [[-0.024, 0.014, 0.077], [0, 0.012, 0.086], [0.024, 0.014, 0.077]], 0.011, BONE, 0.02, 7);
    w.put('matte', ball(8), DARK, 0, 0.083, 0.086, [0.3, 0, 0], [0.0085, 0.013, 0.006]);
    for (let i = 0; i < 8; i++) { const a = (i - 3.5) * 0.23; for (const [ty, tr] of [[0.041, 0.074], [0.027, 0.073]] as const) w.box('satin', 0.0085, 0.013, 0.006, Math.sin(a) * tr * 0.55, ty, 0.016 + Math.cos(a) * tr, '#fbf6e6', 0.002, [0, a * 0.8, 0]); }
  }, size);
}
/** Skeleton on a stand, 1.62 m tall, seen from +z. The right hand is raised as if it wanted to write. Returns where that hand is. */
export function skeleton(w: Workshop): P3 {
  const bone = (a: P3, b: P3, r: number, ends = 1.7) => { const p = V(...a), q = V(...b); w.put('satin', tube([0, 0.06, 0.14, 0.5, 0.86, 0.94, 1].map((t) => p.clone().lerp(q, t)), (t) => r * (1 + (ends - 1) * Math.max(0, (Math.abs(t - 0.5) - 0.32) / 0.18)), 7), BONE); };
  skull(w, 0, 1.43, 0.02, 0);
  for (let i = 0; i < 20; i++) { const t = i / 19, y = 0.9 + t * 0.53, z = -0.035 - 0.03 * Math.sin(t * Math.PI * 2) + 0.02 * t; w.put('satin', lathe([[0, 0], [0.019, 0.001], [0.016, 0.009], [0.019, 0.018], [0, 0.019]], 8), BONE, 0, y, z, [0, 0, 0], 1.15 - t * 0.35); w.box('satin', 0.055 - t * 0.02, 0.008, 0.01, 0, y + 0.004, z - 0.018, BONE, 0.003); }
  for (let i = 0; i < 10; i++) { // ribs
    const y = 1.335 - i * 0.027, wide = [0.062, 0.088, 0.104, 0.115, 0.122, 0.126, 0.127, 0.124, 0.116, 0.1][i]!, drop = 0.02 + i * 0.006, front = i < 7;
    for (const s of [-1, 1]) w.put('satin', tube(Array.from({ length: 11 }, (_, k) => { const a = (k / 10) * (front ? Math.PI * 0.93 : Math.PI * 0.68); return V(s * Math.sin(a) * wide, y - drop * (k / 10) * 1.5, -0.045 - Math.cos(a) * 0.082 + 0.045); }), () => 0.0062, 5), BONE);
  }
  w.box('satin', 0.03, 0.15, 0.01, 0, 1.16, 0.078, BONE, 0.004, [-0.06, 0, 0]);
  for (const s of [-1, 1]) {
    w.pipe('satin', [[s * 0.012, 1.325, 0.07], [s * 0.08, 1.345, 0.045], [s * 0.165, 1.335, -0.01]], 0.0075, BONE, 0.06, 6);
    w.put('satin', blob(10, (p) => { p.x *= 0.045 * (1 + 0.5 * p.y); p.y *= 0.075; p.z *= 0.008; }), BONE, s * 0.09, 1.25, -0.105, [0, 0, s * 0.25]);
    w.put('satin', blob(14, (p) => { const a = p.y; p.x *= 0.062; p.y *= 0.085; p.z *= 0.03; p.x += s * 0.022 * a; }), BONE, s * 0.072, 0.885, -0.03, [0.2, s * 0.5, s * 0.25]);
    w.put('satin', new THREE.TorusGeometry(0.03, 0.009, 6, 12), BONE, s * 0.045, 0.795, -0.01, [0.2, s * 0.4, 0]);
    // Leg
    w.put('satin', ball(10), BONE, s * 0.1, 0.835, -0.01, [0, 0, 0], 0.022);
    bone([s * 0.115, 0.82, -0.01], [s * 0.085, 0.455, 0.005], 0.0125, 2); w.put('satin', ball(8), BONE, s * 0.085, 0.445, 0.028, [0, 0, 0], [0.018, 0.02, 0.01]);
    bone([s * 0.082, 0.435, 0], [s * 0.08, 0.075, -0.02], 0.0105, 2); bone([s * 0.108, 0.42, -0.012], [s * 0.1, 0.075, -0.028], 0.006, 1.6);
    w.put('satin', ball(8), BONE, s * 0.085, 0.045, -0.04, [0, 0, 0], [0.02, 0.024, 0.032]);
    for (let k = 0; k < 5; k++) bone([s * (0.07 + k * 0.009), 0.045, 0], [s * (0.058 + k * 0.019), 0.016, 0.135 - Math.abs(k - 1) * 0.011], 0.0055, 1.5);
  }
  // Left arm hangs, right arm is raised
  const arm = (shoulder: P3, elbow: P3, wrist: P3, fingers: P3[]) => { w.put('satin', ball(9), BONE, ...shoulder, [0, 0, 0], 0.02); bone(shoulder, elbow, 0.0105, 1.9); bone([elbow[0] - 0.008, elbow[1], elbow[2]], [wrist[0] - 0.01, wrist[1], wrist[2]], 0.0065, 1.8); bone([elbow[0] + 0.008, elbow[1], elbow[2]], [wrist[0] + 0.01, wrist[1], wrist[2]], 0.0065, 1.8); w.put('satin', ball(8), BONE, ...wrist, [0, 0, 0], [0.02, 0.014, 0.012]); for (const tip of fingers) bone(wrist, tip, 0.0045, 1.4); };
  arm([0.175, 1.315, -0.02], [0.21, 1.05, -0.03], [0.215, 0.83, 0.02], [0, 1, 2, 3, 4].map((k): P3 => [0.19 + k * 0.014, 0.69 + Math.abs(k - 2) * 0.012 + (k === 0 ? 0.045 : 0), 0.035]));
  arm([-0.175, 1.315, -0.02], [-0.25, 1.09, 0.03], [-0.225, 1.2, 0.225], [[-0.2, 1.26, 0.27], [-0.215, 1.29, 0.285], [-0.232, 1.292, 0.283], [-0.248, 1.28, 0.275], [-0.18, 1.225, 0.285]]);
  // Stand
  w.round('metal', [[0.011, 0.05], [0.011, 0.93]], STEEL, 0, 0, -0.085, 10); w.pipe('metal', [[0, 0.93, -0.085], [0, 0.9, -0.05]], 0.009, STEEL, 0, 6);
  for (let i = 0; i < 5; i++) w.at(0, 0, -0.085, (i * Math.PI * 2) / 5 + 0.3, () => { w.pipe('metal', [[0, 0.075, 0], [0.24, 0.052, 0]], 0.012, STEEL, 0, 7); w.put('satin', ball(8), BLACK, 0.23, 0.024, 0, [0, 0, 0], 0.023); });
  return [-0.215, 1.27, 0.28];
}
/** Safety goggles */
export function goggles(w: Workshop, x: number, y: number, z: number, yaw: number, color: string, size = 1, pitch = 0): void {
  w.at(x, y, z, yaw, () => {
    const front = Array.from({ length: 9 }, (_, i) => { const a = (i / 8 - 0.5) * 1.9; return [V(Math.sin(a) * 0.082, 0.026, Math.cos(a) * 0.05), V(Math.sin(a) * 0.086, 0, Math.cos(a) * 0.052), V(Math.sin(a) * 0.078, -0.024, Math.cos(a) * 0.048)]; });
    w.put('glass', sheet(front, 0.002), '#d9f1fa', 0, 0, 0, [pitch, 0, 0]);
    w.put('satin', tube(front.map((r) => r[0]!), () => 0.0045, 6), color, 0, 0, 0, [pitch, 0, 0]);
    for (const s of [-1, 1]) w.put('satin', tube([V(s * 0.078, 0.02, 0.028), V(s * 0.082, 0.018, -0.03), V(s * 0.074, 0.002, -0.09)], () => 0.004, 6), color, 0, 0, 0, [pitch, 0, 0]);
  }, size);
}
/** White coat on a hook, seen from +z; hangs down from the origin. */
export function coat(w: Workshop, seed: number): void {
  const r = seeded(seed), wide = 0.2 + r() * 0.03, long = 0.98 + r() * 0.1, wave = r() * 6, shade = ['#fbfaf6', '#f1f1ec', '#f7f4ea'][seed % 3]!;
  const front = Array.from({ length: 9 }, (_, i) => { const t = (i / 8) ** 1.3, half = t < 0.13 ? 0.06 + (wide - 0.06) * Math.sqrt(t / 0.13) : wide + (t - 0.13) * 0.09; return Array.from({ length: 19 }, (_c, j) => { const u = (j / 18) * 2 - 1; return V(u * half, -0.02 - t * long - 0.035 * (1 - Math.abs(u)) * (t < 0.1 ? 1 - t * 10 : 0), 0.075 + (1 - u * u) * 0.07 + Math.sin(u * 13 + wave) * 0.011 * (0.25 + t) - 0.02 * (t < 0.1 ? 1 : 0)); }); });
  w.put('cloth', sheet(front, 0.006), shade);
  for (const s of [-1, 1]) {
    w.put('cloth', tube([V(s * (wide - 0.06), -0.085, 0.085), V(s * (wide - 0.015), -0.17, 0.1), V(s * (wide + 0.015), -0.32, 0.105), V(s * (wide + 0.03), -0.52, 0.115), V(s * (wide + 0.02), -0.7, 0.12)], (t) => (t < 0.1 ? 0.035 : 0.056 - t * 0.012), 9), shade);
    w.put('cloth', sheet([[V(s * 0.02, -0.03, 0.128), V(s * 0.085, -0.035, 0.115)], [V(s * 0.03, -0.14, 0.156), V(s * 0.1, -0.12, 0.146)], [V(s * 0.006, -0.32, 0.166), V(s * 0.012, -0.31, 0.166)]], 0.006), '#ffffff');
    w.box('cloth', 0.12, 0.12, 0.006, s * 0.12, -0.72, 0.146, '#e6e5de', 0.003);
  }
  w.box('matte', 0.004, long - 0.36, 0.004, 0, -long + 0.02, 0.155, '#c9c8bf', 0.001);
  for (let i = 0; i < 4; i++) w.round('satin', [[0, 0], [0.008, 0], [0.008, 0.004], [0, 0.005]], '#d9d8cf', 0.018, -0.38 - i * 0.14, 0.155, 8, [Math.PI / 2, 0, 0]);
}

/** Low armchair of steel tube with a quilted cushion, as in the staff room of 1975. Opens towards +z. */
let padding: THREE.BufferGeometry | null = null;
export function lounger(w: Workshop, x: number, y: number, z: number, yaw: number, color: string): void {
  if (!padding) {
    const line = new THREE.CatmullRomCurve3([V(0, 0.4, 0.36), V(0, 0.39, 0.1), V(0, 0.32, -0.16), V(0, 0.4, -0.28), V(0, 0.6, -0.36), V(0, 0.86, -0.46)], false, 'centripetal');
    padding = sheet(Array.from({ length: 19 }, (_, i) => { const t = i / 18, a = line.getPointAt(t), d = line.getTangentAt(t); return Array.from({ length: 11 }, (_c, j) => { const u = (j / 10) * 2 - 1, puff = 0.03 * Math.abs(Math.sin(t * Math.PI * 4)) * (0.55 + 0.45 * Math.abs(Math.cos(u * Math.PI))) - 0.02 * u ** 6; return a.clone().add(V(u * 0.29, 0, 0)).addScaledVector(V(0, -d.z, d.y), puff); }); }), 0.075);
  }
  w.at(x, y, z, yaw, () => {
    w.put('matte', padding!, color);
    for (const s of [-1, 1]) w.pipe('metal', [[s * 0.3, 0.88, -0.5], [s * 0.3, 0.24, -0.24], [s * 0.3, 0.34, 0.36], [s * 0.3, 0.016, 0.36], [s * 0.3, 0.016, -0.42], [0, 0.016, -0.42]], 0.0145, STEEL, 0.08, 8);
    w.pipe('metal', [[-0.3, 0.86, -0.495], [0.3, 0.86, -0.495]], 0.0125, STEEL, 0, 8); w.pipe('metal', [[-0.3, 0.33, 0.34], [0.3, 0.33, 0.34]], 0.0125, STEEL, 0, 8);
  });
}
/** Magic cube, well shuffled */
export function magicCube(w: Workshop, x: number, y: number, z: number, yaw: number, q: number): void {
  const colors = ['#f4f4f0', '#d92f2f', '#2563c8', '#f07f1e', '#2aa24a', '#f4d01e'], r = seeded(12), k = q * 0.84, flat = 0.002;
  w.at(x, y, z, yaw, () => {
    w.box('satin', q * 3.04, q * 3.04, q * 3.04, 0, 0, 0, '#111418', 0.006);
    const tile = (px: number, py: number, pz: number, a: number, h: number, d: number) => w.box('satin', a, h, d, px, py - h / 2, pz, colors[Math.floor(r() * 6)]!, 0.001);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { tile(i * q, q * 3.05, j * q, k, flat, k); for (const s of [-1, 1]) { tile(i * q, q * (1.52 + j), s * q * 1.525, k, k, flat); tile(s * q * 1.525, q * (1.52 + j), i * q, flat, k, k); } }
  });
}
export function tablet(w: Workshop, x: number, y: number, z: number, yaw: number): void {
  w.at(x, y, z, yaw, () => { w.put('satin', plate(0.26, 0.012, 0.18, 0.015, 0.003), '#20242a', 0, 0.006, 0); w.put('glow', new THREE.PlaneGeometry(0.235, 0.155), '#9fc4dd', 0, 0.0125, 0, [-Math.PI / 2, 0, 0]); });
}
export function calculator(w: Workshop, x: number, y: number, z: number, yaw: number): void {
  w.at(x, y, z, yaw, () => { w.put('satin', plate(0.085, 0.016, 0.16, 0.012, 0.004), '#2b3036', 0, 0.008, 0); w.box('satin', 0.066, 0.002, 0.034, 0, 0.0155, -0.05, '#a9bda0', 0.001); for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) w.box('satin', 0.012, 0.004, 0.01, -0.025 + i * 0.0167, 0.0155, -0.018 + j * 0.0165, j === 0 ? RED : '#e8e8e2', 0.001); });
}
/** Giant set square for the board */
export function setSquare(w: Workshop, x: number, y: number, z: number, yaw: number): void {
  const corners = (list: [number, number][]) => list.map(([a, c]) => new THREE.Vector2(a, c)), shape = new THREE.Shape(corners([[-0.52, 0], [0.52, 0], [0, 0.52]]));
  shape.holes.push(new THREE.Path(corners([[-0.14, 0.09], [0, 0.23], [0.14, 0.09]])));
  w.at(x, y, z, yaw, () => { w.at(0, 0, 0, 0, () => { w.put('satin', new THREE.ExtrudeGeometry(shape, { depth: 0.014, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: 1 }), YELLOW, 0, 0.004, 0, [-0.16, 0, 0]); for (let i = -9; i <= 9; i++) w.box('matte', 0.004, i % 5 ? 0.022 : 0.036, 0.002, i * 0.05, 0.006, 0.0165, BLACK, 0.0005, [-0.16, 0, 0]); }); });
}
export function backpack(w: Workshop, x: number, y: number, z: number, yaw: number, color: string): void {
  w.at(x, y, z, yaw, () => { w.box('matte', 0.3, 0.42, 0.17, 0, 0, 0, color, 0.05); w.box('matte', 0.23, 0.2, 0.07, 0, 0.04, 0.1, color, 0.025); w.pipe('matte', [[-0.05, 0.41, 0], [-0.05, 0.47, 0], [0.05, 0.47, 0], [0.05, 0.41, 0]], 0.01, BLACK, 0.03, 6); w.box('satin', 0.2, 0.01, 0.005, 0, 0.21, 0.136, '#d9d9d4', 0.001); });
}
/** Shower for accidents: stand under it and pull */
export function emergencyShower(w: Workshop, x: number, wall: number): void {
  const z = wall - 0.42, green = '#1f9a52';
  w.pipe('satin', [[x, 0, wall - 0.12], [x, 2.62, wall - 0.12], [x, 2.62, z - 0.2]], 0.026, green, 0.12, 10); w.round('satin', [[0.15, 0], [0.13, 0.05], [0.03, 0.1]], green, x, 2.5, z - 0.2, 20);
  w.pipe('metal', [[x + 0.16, 2.62, wall - 0.12], [x + 0.16, 2.6, z - 0.06], [x + 0.16, 1.98, z - 0.06]], 0.006, STEEL, 0.03, 6); w.put('satin', pipe([[x + 0.16, 1.98, z - 0.06], [x + 0.08, 1.84, z - 0.06], [x + 0.24, 1.84, z - 0.06], [x + 0.16, 1.98, z - 0.06]], 0.008, 0.02, 6), green);
  w.round('satin', [[0, 0], [0.06, 0], [0.17, 0.07], [0.18, 0.075], [0.16, 0.07], [0, 0.02]], '#f2f2ec', x, 0.92, z, 20); w.pipe('satin', [[x, 0.95, wall - 0.12], [x, 0.93, z]], 0.02, green, 0, 8);
}
/** Crown of paste, for kings on the stage */
export function crown(w: Workshop, x: number, y: number, z: number): void {
  w.round('metal', [[0.115, 0], [0.12, 0.012], [0.12, 0.03], [0.112, 0.045], [0.125, 0.07]], '#e9b93a', x, y, z, 24);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, cx = x + Math.cos(a) * 0.12, cz = z + Math.sin(a) * 0.12; w.put('metal', lathe([[0.03, 0], [0.012, 0.03], [0, 0.07]], 6), '#e9b93a', cx, y + 0.06, cz); w.put('liquid', ball(8), i % 2 ? '#d02545' : '#2f6fe0', cx, y + 0.025, cz, [0, 0, 0], 0.014); }
}
