import type { Point } from '../kit';
import { line } from './facade';
import { fine, type V3 } from './mold';
import { CLIMB, COURT_Y, HILL, slideY } from './plan';
import { bench, fence, goal, type Site } from './site';

const RED = '#d8433a', YELLOW = '#f0b429', BLUE = '#2f7fc0', GREEN = '#4f9a48', WOOD = '#a8794a', DARK = '#3d4346', TAN = '#d9c39a';
/** Everything to climb, slide and turn */
export function playgrounds(s: Site): void {
  climb(s); lower(s); upper(s); kindergarten(s); hill(s);
}

/** Two houses with a bridge and a slide. Players can walk up. */
function climb({ m, L, solid }: Site): void {
  const { x, base, low, high, z } = CLIMB, bars = (x0: number, z0: number, x1: number, z1: number, y0: number, y1: number, n: number) => { for (const h of [0.12, 0.95]) m.beam(L.plain, GREEN, [x0, y0 + h, z0], [x1, y1 + h, z1], 0.06); for (let i = 1; i < n; i++) { const k = i / n, a = x0 + (x1 - x0) * k, b = z0 + (z1 - z0) * k, y = y0 + (y1 - y0) * k; m.beam(L.plain, GREEN, [a, y + 0.12, b], [a, y + 0.95, b], 0.035); } };
  // Stairs
  for (let i = 0; i < 7; i++) m.box(L.plain, WOOD, 1.3, 0.07, 0.36, x, base + low - i * 0.2 - 0.07, z.one + (i + 0.5) * ((z.stairs - z.one) / 7));
  for (const k of [-0.68, 0.68]) { m.beam(L.plain, DARK, [x + k, base + low - 0.14, z.one], [x + k, base - 0.1, z.stairs], 0.08, 0.2); bars(x + k, z.one, x + k, z.stairs, base + low, base + 0.12, 5); m.post(L.plain, DARK, 0.05, 1.2, x + k, base - 0.1, z.stairs, 8); }
  const house = (z0: number, z1: number, h: number, wall: string, open: [w: number, side: string][]) => {
    const y = base + h, c = (z0 + z1) / 2, d = 1.2, top = y + 2.55;
    m.box(L.plain, WOOD, 2.4, 0.12, 2.4, x, y - 0.12, c);
    for (let i = 1; i < 8; i++) m.box(L.decal, '#7d5832', 0.015, 0.004, 2.4, x - 1.2 + i * 0.3, y, c, 'b');
    for (const a of [-1, 1]) for (const b of [-1, 1]) m.post(L.plain, DARK, 0.075, top - base + 0.4, x + a * d, base - 0.4, c + b * d, 10);
    // Below the floor: colourful boards, so that nobody walks in
    for (let k = 0; k < 4; k++) m.put(x, 0, c, (k * Math.PI) / 2, () => { for (let i = 0; i < 6; i++) m.box(L.plain, [RED, YELLOW, BLUE, wall][(i + k) % 4]!, 0.37, h - 0.42 + (i % 2) * 0.12, 0.05, -1 + i * 0.4, base - 0.1, d); });
    // Roof with a dark tip, as on the playground of the school
    for (let k = 0; k < 4; k++) m.put(x, top, c, (k * Math.PI) / 2, () => { m.quad(L.cloth, '#4a5357', [-1.55, 0, 1.55], [1.55, 0, 1.55], [0, 1.7, 0], [0, 1.7, 0]); m.quad(L.cloth, '#31383b', [1.55, 0, 1.55], [-1.55, 0, 1.55], [0, 0.05, 0], [0, 0.05, 0]); m.beam(L.plain, TAN, [-1.55, -0.02, 1.55], [1.55, -0.02, 1.55], 0.1); });
    m.ball(L.plain, YELLOW, 0.14, x, top + 1.74, c, 10);
    for (const side of ['n', 's', 'e', 'w']) {
      const gap = open.find((o) => o[1] === side)?.[0], line = (u: number): Point => (side === 'n' ? [x + u, c - d] : side === 's' ? [x + u, c + d] : side === 'e' ? [x + d, c + u] : [x - d, c + u]);
      const parts: [number, number][] = gap ? [[-d, -gap], [gap, d]] : [[-d, d]];
      for (const [a, b] of parts) { const p = line(a), q = line(b); bars(p[0], p[1], q[0], q[1], y, y, Math.round((b - a) / 0.16)); solid.fence([p, q]); }
    }
  };
  house(z.one, z.bridge, low, GREEN, [[0.62, 's'], [0.55, 'n']]); house(z.two, z.slide, high, BLUE, [[0.55, 's'], [0.45, 'n']]);
  // Hanging bridge
  const y = (v: number) => base + low + (high - low) * ((z.bridge - v) / (z.bridge - z.two)), n = 13;
  for (let i = 0; i < n; i++) { const v = z.bridge + ((z.two - z.bridge) * (i + 0.5)) / n; m.box(L.plain, i % 2 ? WOOD : '#94683d', 1.16, 0.06, 0.2, x, y(v) - 0.07, v); }
  for (const k of [-0.6, 0.6]) { bars(x + k, z.bridge, x + k, z.two, y(z.bridge), y(z.two), 14); solid.fence([[x + k, z.bridge], [x + k, z.two]]); solid.fence([[x + k * 1.1, z.stairs], [x + k * 1.1, z.one]]); }
  // Slide
  const steps = Array.from({ length: 19 }, (_, i) => z.slide + ((z.end - z.slide) * i) / 18);
  for (let i = 0; i < 18; i++) { const a = steps[i]!, b = steps[i + 1]!, p = slideY(a), q = slideY(b); m.quad(L.metal, '#6fc04e', [x - 0.42, p, a], [x + 0.42, p, a], [x + 0.42, q, b], [x - 0.42, q, b]); m.quad(L.plain, '#3f8a35', [x + 0.42, p - 0.06, a], [x - 0.42, p - 0.06, a], [x - 0.42, q - 0.06, b], [x + 0.42, q - 0.06, b]); for (const k of [-1, 1]) m.beam(L.plain, '#57a63e', [x + k * 0.46, p + 0.1, a], [x + k * 0.46, q + 0.1, b], 0.09, 0.34); }
  for (const k of [-0.5, 0.5]) solid.fence([[x + k, z.slide], [x + k, z.end + 0.5]]);
  for (const v of [-98.4, -100.6]) m.post(L.plain, DARK, 0.05, slideY(v) - base + 0.3, x, base - 0.4, v, 8);
}

/** Net of ropes, spinning bowl, balance beams next to the climbing tower */
function lower(s: Site): void {
  const { m, L, R, solid } = s;
  { // Rope pyramid
    const [x, z] = [-160, -102.4], y = R.land(x, z), h = 4.2, r = 3; m.post(L.metal, '#c9ced2', 0.09, h + 0.1, x, y, z, 10); m.ball(L.plain, RED, 0.16, x, y + h + 0.18, z, 10); solid.post(x, z, 1.7);
    const p = (a: number, k: number): V3 => [x + Math.sin(a) * r * k, y + h * (1 - k) + 0.05, z + Math.cos(a) * r * k];
    for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283, b = ((i + 1) / 8) * 6.283; m.beam(L.plain, i % 2 ? RED : BLUE, p(a, 0), p(a, 1), 0.035); for (let k = 1; k < 7; k++) m.beam(L.plain, i % 2 ? RED : BLUE, p(a, k / 6.6), p(b, k / 6.6), 0.028); }
  }
  { // Frame of the round swings, the seats are in life.ts
    for (const [a, b] of [[[-153, -119.4], [-154.9, -116.2]], [[-154.9, -116.2], [-156.8, -113]]] as const) { const y0 = R.land(...(a as Point)), y1 = R.land(...(b as Point)), h = 2.7; m.beam(L.plain, YELLOW, [a[0], y0 + h, a[1]], [b[0], y1 + h, b[1]], 0.13); }
    for (const [x, z] of [[-153, -119.4], [-154.9, -116.2], [-156.8, -113]] as const) { const y = R.land(x, z); for (const k of [-1, 1]) m.pipe(L.plain, YELLOW, [[x + k * 0.86 * 0.86, y - 0.1, z + k * 0.5 * 0.86], [x, y + 2.72, z]], 0.055, 8); solid.post(x, z, 0.5); }
  }
  // Green bowl that turns, stepping posts, a balance beam
  { const [x, z] = [-158.4, -119.4], y = R.land(x, z); m.lathe(L.plain, '#7fc04a', [[0.14, 0.12], [0.62, 0.3], [0.78, 0.66], [0.72, 0.68], [0.58, 0.38], [0.02, 0.24]], x, y, z, 20); m.post(L.metal, '#c9ced2', 0.12, 0.2, x, y, z, 10); solid.post(x, z, 0.75); }
  for (let i = 0; i < 6; i++) { const x = -151.6 + Math.sin(i * 0.9) * 0.9, z = -112.6 + i * 0.72, h = 0.18 + (i % 3) * 0.09, y = R.land(x, z); m.post(L.plain, [RED, YELLOW, BLUE][i % 3]!, 0.17, h + 0.1, x, y - 0.1, z, 12); }
  { const y = R.land(-141.6, -99); m.beam(L.plain, WOOD, [-141.5, y + 0.28, -97.2], [-142, y + 0.28, -101.6], 0.16); for (const v of [-97.6, -101.2]) m.box(L.plain, DARK, 0.1, 0.3, 0.4, -141.75, y, v); }
  // Six-sided shelter in white
  { const [x, z] = [-152.3, -123.2], y = R.land(x, z), h = 2.5; for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283, b = ((i + 1) / 6) * 6.283, p = (t: number, d: number, yy: number): V3 => [x + Math.sin(t) * d, y + yy, z + Math.cos(t) * d]; m.post(L.plain, '#e8e6de', 0.06, h + 0.1, ...p(a, 1.75, -0.1), 8); solid.post(x + Math.sin(a) * 1.75, z + Math.cos(a) * 1.75, 0.12); m.quad(L.cloth, '#f3f1ea', p(a, 2.2, h - 0.1), p(b, 2.2, h - 0.1), p(b, 0.01, h + 1), p(a, 0.01, h + 1)); } m.lathe(L.plain, WOOD, [[1, 0.4], [1.3, 0.4], [1.3, 0.46], [1, 0.46]], x, y, z, 6, 1.2, 6.6); }
  for (const [x, z, yaw] of [[-147.4, -103.4, 1.1], [-141.4, -110.4, 1.6], [-149, -118.6, 0.8]] as const) bench(s, x, z, yaw, BLUE);
  goal(s, -141.4, -118.4, 0.2, 2.2, 1.4, 0.7);
  fence(s, [[-164.4, -96], [-163.6, -108], [-162.4, -118.6], [-160.4, -124.4], [-154, -127]], 1.2, '#4b5b50');
}

/** Playground of the older children next to the science building: swings, climbing frame, slide */
function upper(s: Site): void {
  const { m, L, R, solid } = s;
  const y = R.land(-4, -100);
  // Low climbing frame with a tunnel
  for (const [x, z, c] of [[-6.4, -95.4, RED], [-2.8, -96.2, BLUE]] as const) {
    for (const a of [-0.9, 0.9]) for (const b of [-0.9, 0.9]) m.post(L.plain, DARK, 0.06, 3.5, x + a, y - 0.2, z + b, 8);
    m.box(L.plain, WOOD, 1.9, 0.1, 1.9, x, y + 1.4, z); for (let k = 0; k < 4; k++) m.put(x, y + 3.2, z, (k * Math.PI) / 2, () => m.quad(L.plain, c, [-1.15, 0, 1.15], [1.15, 0, 1.15], [0, 1.05, 0], [0, 1.05, 0]));
    for (const [a, b] of [[-0.9, 0.9], [-0.9, -0.9]] as const) { m.box(L.plain, YELLOW, 1.8, 0.06, 0.05, x, y + 2.3, z + b); m.box(L.plain, YELLOW, 1.8, 0.5, 0.04, x, y + 1.5, z + a * Math.sign(b)); }
    solid.block(x, z, 2, 2);
  }
  m.pipe(L.metal, YELLOW, [[-5.5, y + 1.98, -95.6], [-3.7, y + 1.98, -96]], 0.48, 14);
  { const x = -7.3, z = -95.2; for (let i = 0; i < 12; i++) { const k = i / 12, q = (i + 1) / 12, at = (t: number): V3 => [x - 3.4 * t, y + 1.45 * (1 - t) ** 1.2 + 0.25, z + 0.6 * t], a = at(k), b = at(q); m.beam(L.metal, GREEN, a, b, 0.62, 0.05); for (const o of [-0.33, 0.33]) m.beam(L.plain, '#3f8a35', [a[0], a[1] + 0.1, a[2] + o], [b[0], b[1] + 0.1, b[2] + o], 0.05, 0.22); } solid.fence([[-7.4, -95.2], [-10.6, -94.6]]); }
  // Monkey bars
  for (const [x, z] of [[-8.6, -104], [-8.9, -105.2], [-4.4, -104.9], [-4.7, -106.1]] as const) { m.post(L.plain, BLUE, 0.05, 2.5, x, y - 0.1, z, 8); solid.post(x, z, 0.12); }
  for (const [a, b] of [[[-8.6, -104], [-4.4, -104.9]], [[-8.9, -105.2], [-4.7, -106.1]]] as const) m.beam(L.plain, BLUE, [a[0], y + 2.36, a[1]], [b[0], y + 2.36, b[1]], 0.07);
  for (let i = 1; i < 10; i++) { const k = i / 10; m.beam(L.metal, '#d5d9db', [-8.6 + 4.2 * k, y + 2.36, -104 - 0.9 * k], [-8.9 + 4.2 * k, y + 2.36, -105.2 - 0.9 * k], 0.045); }
  // Frame of the two swings that life.ts moves
  for (const x of [-1.6, 2.2]) { const zz = -100.4 - (x + 1.6) * 0.21; for (const k of [-1, 1]) m.pipe(L.plain, RED, [[x + k * 0.18, y - 0.1, zz + k * 0.95], [x, y + 2.62, zz]], 0.05, 8); solid.post(x, zz, 0.6); }
  m.beam(L.plain, RED, [-1.8, y + 2.6, -100.36], [2.4, y + 2.6, -101.24], 0.1);
  for (const [x, z, yaw] of [[-10.6, -99.6, 1.78], [-11.4, -103.6, 1.78]] as const) bench(s, x, z, yaw, '#3c5b45');
}

/** Terrace of the kindergarten: round white shade roofs, a long blue one, houses, sand, a little road */
function kindergarten(s: Site): void {
  const { m, L, signs, solid } = s, Y = COURT_Y, sail = '#4f8fc9';
  for (const [x, z, r, h] of [[-82, 2.8, 2.8, 2.6], [-49.6, 30.2, 4.3, 3]] as const) {
    for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283 + 0.2, b = ((i + 1) / 12) * 6.283 + 0.2, p = (t: number, d: number, y: number): V3 => [x + Math.sin(t) * d, Y + y, z + Math.cos(t) * d]; m.quad(L.cloth, i % 2 ? '#f4f1e8' : '#ebe7dc', p(a, r, h), p(b, r, h), p(b, 0.02, h + r * 0.42), p(a, 0.02, h + r * 0.42)); if (i % 2) m.beam(L.cloth, '#d8d4c8', p(a, r, h), p(a, 0, h + r * 0.42), 0.04); if (i % (r > 3 ? 2 : 4) === 0) { m.post(L.metal, '#e8eced', 0.06, h, ...p(a, r - 0.12, 0), 8); solid.post(x + Math.sin(a) * (r - 0.12), z + Math.cos(a) * (r - 0.12), 0.12); } }
  }
  // Long round roof along the rim
  const path: Point[] = fine([[-59.4, 27], [-57.6, 33.6], [-54, 37.8], [-49, 39.6], [-44.2, 38.2], [-41, 34.4], [-40.3, 29.6], [-42.2, 18.8]], 1.6), at = (i: number, k: number): V3 => { const [x, z] = path[i]!, [ax, az] = path[Math.max(0, i - 1)]!, [bx, bz] = path[Math.min(path.length - 1, i + 1)]!, l = Math.hypot(bx - ax, bz - az), a = (k / 8) * Math.PI, w = -Math.cos(a) * 1.25; return [x - ((bz - az) / l) * w, Y + 2.35 + Math.sin(a) * 0.85, z + ((bx - ax) / l) * w]; };
  for (let i = 0; i < path.length - 1; i++) { for (let k = 0; k < 8; k++) m.quad(L.cloth, k === 3 || k === 4 ? '#74aede' : sail, at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1)); if (i % 3 === 0) for (const k of [0, 8]) { const p = at(i, k); m.post(L.metal, '#e8eced', 0.045, 2.4, p[0], Y, p[2], 7); solid.post(p[0], p[2], 0.1); } }
  // Little houses, seesaw animals, sandpit
  const house = (x: number, z: number, yaw: number, c: string, roof: string) => { m.put(x, Y, z, yaw, () => { m.box(L.plain, c, 1.5, 1.25, 1.3, 0, 0, 0, 'b'); m.box(L.plain, '#2d3336', 0.5, 0.95, 0.02, -0.3, 0, 0.655); m.box(L.plain, '#bfe0ee', 0.42, 0.4, 0.02, 0.38, 0.62, 0.655); for (const k of [-1, 1]) m.quad(L.cloth, roof, [k * -0.95, 1.12, 0.85 * k], [k * 0.95, 1.12, 0.85 * k], [k * 0.95, 1.95, 0], [k * -0.95, 1.95, 0]); for (const k of [-1, 1]) m.quad(L.cloth, c, [k * 0.75, 1.25, -0.65], [k * 0.75, 1.25, 0.65], [k * 0.75, 1.9, 0], [k * 0.75, 1.9, 0]); }); solid.block(x, z, 1.6, 1.4, yaw); };
  house(-70.6, 1.4, -1.35, YELLOW, RED); house(-69.4, 8.2, -1.35, '#7fb7d8', GREEN); house(-68, 15.4, -1.35, '#e58f6f', BLUE);
  { const [x, z] = [-77.4, 26.6]; m.lathe(L.plain, WOOD, [[2.1, 0], [2.1, 0.32], [1.85, 0.32], [1.85, 0.1]], x, Y, z, 8); m.lathe(L.plain, '#e6d2a4', [[1.85, 0.16], [0.9, 0.2], [0.01, 0.34]], x, Y, z, 16); for (const [a, b, c] of [[0.6, 0.5, RED], [-0.7, 0.2, YELLOW]] as const) m.lathe(L.plain, c, [[0.1, 0], [0.15, 0.22], [0.13, 0.22], [0.09, 0.04]], x + a, Y + 0.2, z + b, 10); for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283, b = ((i + 1) / 8) * 6.283; solid.fence([[x + Math.sin(a) * 2.1, z + Math.cos(a) * 2.1], [x + Math.sin(b) * 2.1, z + Math.cos(b) * 2.1]]); } }
  { // Small climbing arch with a slide
    const [x, z] = [-77.6, 11.8]; for (const k of [-0.6, 0.6]) m.pipe(L.plain, BLUE, Array.from({ length: 13 }, (_, i): V3 => { const a = (i / 12) * Math.PI; return [x + Math.cos(a) * 1.5, Y + Math.sin(a) * 1.5, z + k]; }), 0.05, 7); for (let i = 1; i < 12; i++) { const a = (i / 12) * Math.PI; m.beam(L.plain, YELLOW, [x + Math.cos(a) * 1.5, Y + Math.sin(a) * 1.5, z - 0.6], [x + Math.cos(a) * 1.5, Y + Math.sin(a) * 1.5, z + 0.6], 0.05); } solid.block(x, z, 3, 1.3);
    const [u, v] = [-75.6, 20]; m.box(L.plain, WOOD, 1.3, 0.1, 1.3, u, Y + 1.1, v); for (const a of [-0.6, 0.6]) for (const b of [-0.6, 0.6]) m.post(L.plain, RED, 0.05, 2, u + a, Y, v + b, 8); for (let i = 0; i < 4; i++) m.box(L.plain, WOOD, 0.8, 0.06, 0.2, u, Y + 0.24 * (i + 1) - 0.06, v - 1.5 + i * 0.24); m.beam(L.metal, YELLOW, [u, Y + 1.12, v + 0.6], [u, Y + 0.25, v + 2.4], 0.6, 0.05); for (const o of [-0.32, 0.32]) m.beam(L.plain, '#c98f1f', [u + o, Y + 1.24, v + 0.6], [u + o, Y + 0.36, v + 2.4], 0.05, 0.2); solid.block(u, v + 0.3, 1.4, 4);
  }
  for (const [x, z, c] of [[-63, 24.6, RED], [-60.8, 22.6, BLUE]] as const) { m.pipe(L.metal, '#5d6468', Array.from({ length: 22 }, (_, i): V3 => [x + Math.sin(i * 1.2) * 0.09, Y + i * 0.018, z + Math.cos(i * 1.2) * 0.09]), 0.022, 5); m.put(x, Y + 0.42, z, 0.8, () => { m.ball(L.plain, c, 0.3, 0, 0.16, 0, 12, 0.7); m.ball(L.plain, c, 0.17, 0, 0.44, 0.27, 10); m.box(L.plain, YELLOW, 0.44, 0.04, 0.04, 0, 0.36, 0.12); m.ball(L.plain, '#1b1b1b', 0.03, 0.08, 0.5, 0.42, 6); m.ball(L.plain, '#1b1b1b', 0.03, -0.08, 0.5, 0.42, 6); }); solid.post(x, z, 0.35); }
  // Hopscotch and a round of numbers near the door
  { const uv = signs.add(256, 256, (c) => { c.fillStyle = '#f4f1e6'; c.beginPath(); c.arc(128, 128, 124, 0, 7); c.fill(); ['#d8433a', '#f0b429', '#4f9a48', '#2f7fc0', '#8a5a9c', '#e58f2f'].forEach((k, i) => { c.fillStyle = k; c.beginPath(); c.moveTo(128, 128); c.arc(128, 128, 114, (i / 6) * 6.283, ((i + 1) / 6) * 6.283); c.fill(); }); for (let i = 0; i < 6; i++) line(c, String(i + 1), 128 + Math.cos(((i + 0.5) / 6) * 6.283) * 74, 132 + Math.sin(((i + 0.5) / 6) * 6.283) * 74, 58, 80, '#fff'); }), y = Y + 0.014; m.quad(signs.material, '#ffffff', [-73.4, y, 21.6], [-70.4, y, 21.6], [-70.4, y, 18.6], [-73.4, y, 18.6], uv); }
}

/** Top of the hill behind the science building: the highest place of the campus */
function hill(s: Site): void {
  const { m, L, R, signs, solid } = s, { x, z } = HILL, y = R.land(x, z);
  for (const a of [0.6, 2.7, 4.8]) bench(s, x + Math.sin(a) * 2.7, z + Math.cos(a) * 2.7, a + Math.PI, WOOD);
  // Post with arms that name distant places
  m.post(L.plain, WOOD, 0.08, 3, x, y - 0.1, z, 9); m.ball(L.plain, RED, 0.12, x, y + 2.95, z, 10); solid.post(x, z, 0.16);
  const places: [string, number, string][] = [['Berlin 6700 km', 0.78, YELLOW], ['Washington 17 km', 2.36, '#f3f1ea'], ['Wien 7100 km', 0.86, '#e58f6f'], ['Zürich 6650 km', 0.94, '#b9d7e6']];
  places.forEach(([text, north, c], i) => { const uv = signs.add(420, 64, (k) => { k.fillStyle = c; k.fillRect(0, 0, 420, 64); line(k, text, 210, 34, 42, 390, '#2b2d2f'); }), yaw = Math.PI / 2 - north, h = 0.21, w = 1.4; m.put(x, y + 2.45 - i * 0.27, z, yaw, () => { m.box(L.plain, c, w, h, 0.03, w / 2 + 0.06, 0, 0); for (const k of [1, -1]) m.quad(signs.material, '#ffffff', [k > 0 ? 0.06 : w + 0.06, 0, k * 0.017], [k > 0 ? w + 0.06 : 0.06, 0, k * 0.017], [k > 0 ? w + 0.06 : 0.06, h, k * 0.017], [k > 0 ? 0.06 : w + 0.06, h, k * 0.017], uv); }); });
}
