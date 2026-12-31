import * as THREE from 'three';
import type { Surfaces } from './furniture';
import { pipe, shape, shuffler, turned, type Frame } from './room';

/** Leaf from the origin towards +z. `form`: how wide it is along its length, 0 to 1. `rise` and `droop`: angles in the beginning and lost until the tip. */
function leaf(long: number, wide: number, form: (t: number) => number, rise: number, droop: number, fold = 0.25, steps = 5): THREE.BufferGeometry {
  const position: number[] = [], color: number[] = [], index: number[] = [];
  let y = 0, z = 0;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, a = rise - droop * t, w = (wide / 2) * form(t);
    for (const s of [-1, 0, 1]) { position.push(s * w, y + Math.abs(s) * w * fold, z); const c = s ? 0.86 : 1.18; color.push(c, c, c * 0.95); }
    if (i < steps) { const k = i * 3; index.push(k, k + 3, k + 4, k, k + 4, k + 1, k + 1, k + 4, k + 5, k + 1, k + 5, k + 2); }
    y += (Math.sin(a) * long) / steps; z += (Math.cos(a) * long) / steps;
  }
  const g = shape(position, new Array(position.length).fill(0), index);
  g.setAttribute('color', new THREE.Float32BufferAttribute(color, 3)); g.computeVertexNormals();
  return g;
}
const OVAL = (t: number) => Math.sin(Math.PI * Math.min(1, 0.04 + t * 0.96) ** 0.75), STRAP = (t: number) => Math.min(1, (1 - t) * 2.4) * (0.6 + 0.4 * Math.sin(Math.PI * t)) + 0.02, HEART = (t: number) => (t < 0.25 ? 0.62 + t * 1.5 : Math.cos(((t - 0.25) / 0.75) * (Math.PI / 2)) ** 0.8);

/** Plants that stand in many classrooms: rubber plant, spider plant, philodendron, snake plant */
export function plant(f: Frame, m: Surfaces, kind: 'rubber' | 'spider' | 'heart' | 'snake', seed: number, pot = '#f2efe8', size = 1): void {
  const r = shuffler(seed), g = f.at(0, 0, 0, r() * 6, 0, 0, size), big = kind === 'rubber', R = big ? 0.17 : 0.085, h = big ? 0.3 : 0.15;
  g.put(turned([[0, 0], [R * 0.72, 0], [R * 0.76, 0.01], [R, h * 0.94], [R * 1.05, h * 0.95], [R * 1.05, h], [R * 0.93, h], [R * 0.9, h * 0.9]], 20), m.satin(pot)).put(new THREE.CircleGeometry(R * 0.92, 16).rotateX(-Math.PI / 2), m.matt('#4a3524'), 0, h * 0.9, 0);
  g.put(turned([[0, 0], [R * 0.95, 0], [R * 1.05, 0.018], [R, 0.018], [R * 0.9, 0.006]], 20), m.satin(pot), 0, 0.001, 0);
  const put = (at: Frame, geometry: THREE.BufferGeometry, tint: string) => at.put(geometry, m.leaf(tint));
  if (kind === 'rubber') for (let s = 0; s < 3; s++) {
    const a = s * 2.1 + r(), tall = 0.75 + s * 0.2, x = Math.cos(a) * 0.05, z = Math.sin(a) * 0.05, lean = 0.12;
    g.put(pipe([[x, h * 0.8, z], [x + Math.cos(a) * lean * 0.5, h + tall * 0.5, z + Math.sin(a) * lean * 0.5], [x + Math.cos(a) * lean, h + tall, z + Math.sin(a) * lean]], 0.009, 0.2, 5), m.matt('#6a4a30'));
    for (let i = 0; i < 11; i++) { const t = 0.18 + (i / 11) * 0.84; put(g.at(x + Math.cos(a) * lean * t, h + tall * t, z + Math.sin(a) * lean * t, i * 2.4 + s), leaf(0.25 - t * 0.06, 0.125 - t * 0.02, OVAL, 0.75 + t * 0.4, 1.0, 0.18), i > 8 ? '#5f9a3c' : i % 3 ? '#2f6a33' : '#397a38'); }
  }
  if (kind === 'spider') for (let i = 0; i < 30; i++) put(g.at(0, h * 0.9, 0, i * 2.4), leaf(0.2 + r() * 0.2, 0.02, STRAP, 1.45 - (i / 30) * 0.7, 2.0 + r() * 0.7, 0.35, 6), i % 3 ? '#8fc45a' : '#6fae44');
  if (kind === 'heart') for (let i = 0; i < 13; i++) {
    const a = i * 2.4, out = 0.05 + (i / 13) * 0.13, up = h + 0.3 - (i / 13) * 0.2 + r() * 0.04, x = Math.cos(a) * out, z = Math.sin(a) * out;
    g.put(pipe([[0, h * 0.85, 0], [x * 0.4, up * 0.8, z * 0.4], [x, up, z]], 0.003, 0.05, 4), m.matt('#6fa04a'));
    put(g.at(x, up, z, -a + Math.PI / 2), leaf(0.15 + r() * 0.04, 0.13, HEART, 0.1, 1.1, 0.22), i % 3 ? '#4f9a3e' : '#66ad48');
  }
  if (kind === 'snake') for (let i = 0; i < 9; i++) { const a = i * 2.4, q = 0.012 + i * 0.004; put(g.at(Math.cos(a) * q, h * 0.86, Math.sin(a) * q, a), leaf(0.3 + r() * 0.2, 0.046, (t) => (t > 0.75 ? Math.cos(((t - 0.75) / 0.25) * 1.55) : 0.8 + t * 0.25), 1.56 - i * 0.02, 0.1, 0.5, 5), i % 2 ? '#4c7d45' : '#6d9a4e'); }
}
