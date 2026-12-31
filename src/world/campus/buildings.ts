import type * as THREE from 'three';
import { seeded } from '../../games/questions';
import type { Point } from '../kit';
import { coffers, Front, type Pane, type Signs } from './facade';
import { type Looks, TONE } from './looks';
import { portal, railing } from './main-building';
import { fine, grow, type Mold, shift, type V3 } from './mold';
import { DECK_EDGE, deckY, ELEMENTARY, GYM, GYM_WALL, HALL, KIGA_ROOF, KIGA_WALL, LEVEL1, NEIGHBOUR, PITCH_FRONT, PITCH_Y, PLANT, PLAZA_Y, SCIENCE, SCIENCE_WALL, WEST_Y, YARD_Y } from './plan';
import type { Relief } from './relief';

const edge = (ring: Point[], i: number): [Point, Point] => [ring[i]!, ring[(i + 1) % ring.length]!];
const lowest = (R: Relief, a: Point, b: Point) => Math.min(...[0, 0.25, 0.5, 0.75, 1].map((k) => R.land(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k))) - 0.5;
/** Light roof edge that runs round a building */
function rim(m: Mold, L: Looks, ring: Point[], y0: number, y1: number, inward: number, color: string = TONE.white): void {
  m.sweep(L.concrete, color, ring, [[-0.4, y0], [0, y0], [0.02, y0 + (y1 - y0) * 0.68], [-inward, y1], [-inward - 0.3, y1], [-inward - 0.3, y1 - 0.4]], { closed: true, shade: [0.75, 0.86, 1, 1, 1, 0.8] });
}

/** Lawns on the roofs of the science building and the elementary school */
export function lawns(m: Mold, grass: THREE.Material): void {
  m.cap(grass, '#fff', grow(SCIENCE, -0.25), SCIENCE_TOP + 0.02); m.cap(grass, '#fff', grow(ELEMENTARY, -0.25), WEST_Y + 4.14);
}
const SCIENCE_TOP = 9.2;

/** Glass ground floor behind slanted columns, above it panels in white and three greys, windows that stick out */
export function science(m: Mold, L: Looks, R: Relief): void {
  const r = seeded(21), Y = PLAZA_Y, first = 5.1, top = SCIENCE_TOP, greys = [TONE.grey1, TONE.grey1, '#dde1e3', TONE.grey2, TONE.grey2, TONE.grey3, '#f5f6f6'];
  SCIENCE_WALL.forEach((_, e) => {
    const f = m.face(...edge(SCIENCE_WALL, e)), F = new Front(m, L, f), l = f.length, base = lowest(R, f.a, f.b), brick = e === 0 ? 5.5 : 0;
    // Ground floor
    if (brick) f.rect(L.brick, TONE.brick, 0, brick, base, first, 0.02);
    f.rect(L.concrete, TONE.concrete, brick, l, base, Y + 0.12, 0.05);
    const n = Math.max(1, Math.round((l - brick) / 1.35)), s = (l - brick) / n, solid = e === 9 || e === 7;
    for (let i = 0; i < n; i++) {
      const a = brick + i * s, b = a + s;
      if (solid && i % 6 > 3) { f.rect(L.brick, TONE.brick, a, b, Y + 0.12, first, 0.02); continue; }
      if (i % 7 === 5 && s > 1) F.door((a + b) / 2, Y + 0.05, { w: s - 0.05, h: 2.3, frame: '#e7eaeb' });
      F.glass({ u0: a, u1: b, y0: i % 7 === 5 && s > 1 ? Y + 2.35 : Y + 0.12, y1: first }, { bars: 1, rows: i % 7 === 5 ? [] : [0.9, 2.25], frame: '#eceeef', floor: Y });
    }
  });
  SCIENCE.forEach((_, e) => {
    const f = m.face(...edge(SCIENCE, e)), F = new Front(m, L, f), l = f.length;
    // Boxes with windows
    const boxes: Pane[] = [];
    if (l > 8) for (let u = 3 + (e % 2) * 1.5; u + 5.5 < l; u += 9.4) boxes.push({ u0: u, u1: u + 5.2, y0: 5.75, y1: 7.75 });
    // Rows of panels with different lengths
    const rows = 5, h = (top - first) / rows;
    for (let k = 0; k < rows; k++) {
      let u = 0;
      while (u < l - 0.02) { let w = Math.min(l - u, 0.9 + r() * 1.7); if (l - u - w < 0.5) w = l - u; const y0 = first + k * h; f.slab(L.plain, greys[Math.floor(r() * greys.length)]!, u + 0.012, u + w - 0.012, y0 + 0.012, y0 + h - 0.012, 0, 0.035); u += w; }
    }
    f.rect(L.plain, '#4c5256', 0, l, first, top, 0.004);
    for (const p of boxes) {
      const d = 0.95, dark = '#3a4247';
      f.slab(L.plain, dark, p.u0 - 0.12, p.u1 + 0.12, p.y0 - 0.14, p.y0, 0, d); f.slab(L.plain, dark, p.u0 - 0.12, p.u1 + 0.12, p.y1, p.y1 + 0.14, 0, d);
      f.slab(L.plain, dark, p.u0 - 0.12, p.u0, p.y0, p.y1, 0, d, 'tb'); f.slab(L.plain, dark, p.u1, p.u1 + 0.12, p.y0, p.y1, 0, d, 'tb');
      F.glass(p, { d: d - 0.18, bars: 4, rows: [0.45], floor: first + 0.4, frame: '#3a4247' });
      for (let k = 0; k < 7; k++) f.slab(L.plain, '#2f363a', p.u0 + 0.1 + k * 0.72, p.u0 + 0.16 + k * 0.72, p.y0 - 0.2, p.y0 - 0.14, 0, d - 0.05);
    }
    if (l > 3) coffers(m, L, f, 0.02, l - 0.02, first, -1.3, 0, 2.6, 0.7, 0.1, '#d9d6cf');
    // Slanted columns in the colour of salmon
    if (l > 6 && e !== 9) for (let u = 1.6; u < l - 0.8; u += 4.3) { const lean = ((u / 4.3) | 0) % 2 ? 0.55 : -0.55; m.pipe(L.plain, TONE.salmon, [f.at(u - lean, Y - 0.1, -0.35), f.at(u + lean, first + 0.02, -0.3)], 0.15, 10); }
    f.slab(L.plain, '#c9cdd0', 0, l, top, top + 0.22, -0.3, 0.06, 'lr');
  });
  m.cap(L.concrete, TONE.soffit, SCIENCE, first + 0.12, true);
  m.sweep(L.plain, '#c9cdd0', SCIENCE, [[-0.3, top + 0.22], [-0.3, top - 0.1]], { closed: true });
}

/** Large gym: brick, a high band of windows, a light roof with solar panels */
export function gym(m: Mold, L: Looks, R: Relief, signs: Signs): void {
  const Y = PLAZA_Y, soffit = 6.9, top = 9.4;
  GYM_WALL.forEach((_, e) => {
    const f = m.face(...edge(GYM_WALL, e)), F = new Front(m, L, f), l = f.length, base = lowest(R, f.a, f.b), doors = F.doors(2), n = Math.max(1, Math.round(l / 5)), s = l / n;
    const holes: Pane[] = l < 3 ? [] : Array.from({ length: n }, (_, i) => ({ u0: i * s + 0.55, u1: (i + 1) * s - 0.55, y0: 4.9, y1: 6.45 })), low: Pane[] = doors.map(([a, b]) => ({ u0: a + 0.2, u1: b - 0.2, y0: Y - 0.05, y1: 4.75 }));
    F.wall(L.brick, TONE.brick, 0, l, 4.8, soffit, holes, 0.25);
    F.wall(L.brick, TONE.brick, 0, l, base, 4.8, low, 0.25);
    for (const p of holes) F.glass(p, { d: -0.25, bars: 4, floor: 3.2 });
    for (let i = 0; i <= n; i++) { const u = Math.min(l - 0.3, Math.max(0.3, i * s)); if (doors.some(([a, b]) => u > a - 0.4 && u < b + 0.4)) continue; f.slab(L.brick, TONE.brick, u - 0.3, u + 0.3, base, soffit, 0, 0.28); }
    f.slab(L.concrete, TONE.concrete, 0, l, 4.72, 4.84, 0, 0.12, 'lr');
    if (l > 3) coffers(m, L, f, 0.02, l - 0.02, soffit, 0, 0.8, 2.5, 0.4, 0.12);
  });
  portal(m, L, signs, 'gym', { width: 3.4, height: 2.7, canopy: 2, d: -0.2 });
  rim(m, L, GYM, soffit, top, 0.9);
  m.cap(L.concrete, TONE.roof, grow(GYM, -1), top - 0.4);
  // Four small groups of solar panels
  for (const [x, z] of [[-76.2, -115.9], [-75, -110.1], [-73.9, -104.8], [-72.8, -99]] as const) m.put(x, top - 0.4, z, 0.21, () => { m.quad(L.solar, '#16233d', [-3.1, 0.2, 1.3], [3.1, 0.2, 1.3], [3.1, 0.9, -1.2], [-3.1, 0.9, -1.2], [0, 0, 6, 2]); m.quad(L.plain, '#9aa0a5', [3.1, 0.2, -1.2], [-3.1, 0.2, -1.2], [-3.1, 0.9, -1.2], [3.1, 0.9, -1.2]); });
}

/** Small gym and swimming pool. The lower gym lies below its terrace, with a long glass front to the football pitch. */
export function hall(m: Mold, L: Looks, R: Relief): void {
  const soffit = 3.6, top = 5.4;
  HALL.forEach((_, e) => {
    const f = m.face(...edge(HALL, e)), F = new Front(m, L, f), l = f.length, base = lowest(R, f.a, f.b), west = e === 0 || e === 5, floor = west ? LEVEL1 : e === 1 ? 0.9 : PLAZA_Y, n = Math.max(1, Math.round(l / 4.3)), s = l / n;
    const holes = Array.from({ length: n }, (_, i) => ({ u0: i * s + 0.5, u1: (i + 1) * s - 0.5, y0: west ? floor + 0.5 : 2.15, y1: soffit - 0.25 })).filter((_, i) => west || i % 3 !== 2);
    F.wall(L.brick, TONE.brick, 0, l, base, soffit, holes, 0.22);
    for (const p of holes) F.glass(p, { d: -0.22, bars: west ? 3 : 2, rows: west ? [1.1] : [], floor });
    if (west) for (const p of holes) for (let k = 0; k < 3; k++) { const w = (p.u1 - p.u0) / 3; f.rect(L.plain, k === 1 ? TONE.ochre : TONE.orange, p.u0 + k * w + 0.04, p.u0 + (k + 1) * w - 0.04, p.y0, p.y0 + 0.62, -0.13); }
  });
  rim(m, L, grow(HALL, 0.7), soffit, top, 0.6);
  m.cap(L.concrete, TONE.soffit, grow(HALL, 0.68), soffit + 0.05, true);
  m.cap(L.concrete, TONE.roof, HALL, top - 0.4);
  // Slanted glass roof in the east lets the sun into the pool
  const a: V3 = [-90, top - 0.4, -112], u: V3 = [0.207, 0, 0.978], s: V3 = [0.978, 0, -0.207], at = (i: number, d: number, y: number): V3 => [a[0] + u[0] * i + s[0] * d, a[1] + y, a[2] + u[2] * i + s[2] * d];
  m.quad(L.solar, '#26363e', at(20, 0, 0.1), at(0, 0, 0.1), at(0, -4, 2), at(20, -4, 2)); m.quad(L.concrete, TONE.white, at(0, -4, 0), at(20, -4, 0), at(20, -4, 2), at(0, -4, 2)); m.quad(L.concrete, TONE.white, at(20, 0, 0), at(20, -4, 2), at(20, -4, 0), at(20, 0, 0)); m.quad(L.concrete, TONE.white, at(0, -4, 0), at(0, -4, 2), at(0, 0, 0), at(0, 0, 0));
  for (let i = 0; i <= 10; i++) m.beam(L.plain, '#d7d5cd', at(i * 2, 0, 0.14), at(i * 2, -4, 2.04), 0.1);

  // Front of the lower gym at the pitch
  const Y = PITCH_Y, front = PITCH_FRONT;
  for (let e = 0; e < front.length - 1; e++) {
    const f = m.face(front[e]!, front[e + 1]!), F = new Front(m, L, f), l = f.length, base = lowest(R, f.a, f.b) - 0.6, land = (u: number) => { const p = f.at(u, 0, 0.8); return R.land(p[0], p[2]); };
    if (e === 0) { f.rect(L.brick, TONE.brick, 0, l, base, -1.3, 0); f.slab(L.concrete, TONE.concrete, 0, l, -1.3, -1.15, -0.4, 0.06); continue; }
    if (l < 3) { f.rect(L.brick, TONE.brick, 0, l, base, -1.9, 0); continue; }
    const n = Math.max(1, Math.round(l / 3.6)), s = l / n;
    for (let i = 0; i < n; i++) {
      const p = i * s, q = p + s, y = Math.max(Y, land(p + s / 2)), cols = 3, w = (s - 0.3) / cols;
      f.slab(L.concrete, '#e4d8bd', p, p + 0.3, base, -1.85, -0.1, 0.22, 'b');
      f.rect(L.brick, TONE.brick, p, q, base, y + 0.15, 0);
      if (i % 5 === 3) { f.rect(L.brick, TONE.brick, p + 0.3, q, y + 0.15, -1.85, 0.01); continue; }
      for (let k = 0; k < cols; k++) f.rect(L.plain, (i + k) % 4 === 2 ? TONE.ochre : TONE.orange, p + 0.32 + k * w, p + 0.28 + (k + 1) * w, y + 0.15, y + 0.95, 0.02);
      F.glass({ u0: p + 0.3, u1: q, y0: y + 0.95, y1: -1.85 }, { bars: cols, rows: [1.1], floor: y });
    }
  }
  m.sweep(L.concrete, TONE.cream, front.slice(1), [[-0.2, -1.95], [0.75, -1.95], [0.8, -1.7], [0.55, 0.1], [0.1, 0.1], [0.1, LEVEL1 - 0.3]], { shade: [0.7, 0.8, 1, 1, 1, 1] });
  const line = fine(front, 1.5), inner = shift(line, -0.95); // paved edge: hides where the lawn ends
  m.sweep(L.concrete, TONE.concrete, line, [[0.12, 0.09], [-0.85, 0.09], [-1, -0.06]], { lift: (_x, _z, i) => R.floor(...inner[i]!) });
  const rail = [shift(DECK_EDGE.slice(0, 2), -2.9)[0]!, ...DECK_EDGE];
  for (let i = 0; i < rail.length - 1; i++) { const f = m.face(rail[i]!, rail[i + 1]!); railing(m, L, f, 0, f.length, (u) => { const p = f.at(u, 0, 0); return deckY(p[0], p[2]); }, false); }
}

/** Light stone, black windows with canopies on rods, lawn on the roof */
/** Wall with the name of the school */
const LETTERS = 24;
export function elementary(m: Mold, L: Looks, R: Relief, signs: Signs): void {
  const { block } = L;
  const Y = WEST_Y, soffit = Y + 4.1;
  ELEMENTARY.forEach((_, e) => {
    const f = m.face(...edge(ELEMENTARY, e)), F = new Front(m, L, f), l = f.length, base = lowest(R, f.a, f.b), deep = base < Y - 2, doors = F.doors(1.9);
    const holes: Pane[] = [];
    if (doors.length) holes.push({ u0: doors[0]![0] + 0.1, u1: doors[0]![1] - 0.1, y0: Y - 0.05, y1: Y + 2.95 });
    else if (l > 5.2) { const free = e === LETTERS ? 3.6 : 0, n = Math.max(1, Math.floor((l - free - 1) / 4.3)), s = (l - free) / n; for (let i = 0; i < n; i++) holes.push({ u0: free + i * s + s / 2 - Math.min(1.75, s / 2 - 0.6), u1: free + i * s + s / 2 + Math.min(1.75, s / 2 - 0.6), y0: Y + 0.25, y1: Y + 3.05 }); }
    else if (l > 2.8 && e % 2) holes.push({ u0: l / 2 - 0.7, u1: l / 2 + 0.7, y0: Y + 0.9, y1: Y + 3.05 });
    F.wall(block, '#efeade', 0, l, Y - 0.05, soffit, holes, 0.3);
    if (deep) F.wall(block, '#e3ddd0', 0, l, base, Y - 0.05, l > 4 ? [{ u0: l / 2 - 1.4, u1: l / 2 + 1.4, y0: Y - 2.9, y1: Y - 0.9 }] : [], 0.3); else f.rect(block, '#e3ddd0', 0, l, base, Y - 0.05, 0);
    if (deep && l > 4) F.glass({ u0: l / 2 - 1.4, u1: l / 2 + 1.4, y0: Y - 2.9, y1: Y - 0.9 }, { d: -0.3, bars: 3, rows: [1.2], floor: Y - 3.6 });
    if (!doors.length) for (const p of holes) {
      const wide = p.u1 - p.u0;
      F.glass(p, { d: -0.3, bars: Math.round(wide / 0.85), rows: [0.75, 2.05], floor: Y });
      if (wide > 2) { // Black canopy that hangs on two rods
        const y = p.y1 - 0.12, d = 1.15;
        for (let k = 0; k < 6; k++) f.slab(L.metal, '#1f2224', p.u0 - 0.2, p.u1 + 0.2, y + k * 0.035, y + 0.03 + k * 0.035, d - 0.2 * (k + 1), d - 0.2 * k);
        for (const u of [p.u0 - 0.18, p.u1 + 0.12]) { f.slab(L.metal, '#1f2224', u, u + 0.06, y, y + 0.08, 0, d); m.pipe(L.metal, '#1f2224', [f.at(u + 0.03, y + 0.06, d - 0.1), f.at(u + 0.03, soffit - 0.2, 0)], 0.018, 5); }
      }
    }
    f.slab(L.metal, '#d9d9d5', 0, l, soffit, soffit + 0.22, -0.3, 0.07, 'lr');
  });
  m.sweep(L.concrete, TONE.white, ELEMENTARY, [[-0.3, soffit + 0.22], [-0.3, soffit - 0.12]], { closed: true });
  // Skylight in the lawn on the roof
  m.put(-146, soffit, -38, 0.5, () => { m.box(L.solar, '#2b3a40', 3.2, 0.9, 12, 0, 0, 0, 'b'); for (let k = 0; k < 7; k++) m.box(L.plain, '#d7d5cd', 3.3, 0.95, 0.08, 0, 0, -6 + k * 2, 'b'); });
  portal(m, L, signs, 'grund', { width: 3.4, height: 2.75, canopy: 1.8, d: -0.25 });
  // Dark metal letters on the wall to the right of the entrance
  const f = m.face(...edge(ELEMENTARY, LETTERS)), uv = signs.add(900, 520, (c) => {
    const left = (text: string, y: number, size: number, width: number) => { c.font = `400 ${size}px Andika, sans-serif`; const k = width / c.measureText(text).width; c.save(); c.translate(30, y); c.scale(k, 1); c.fillStyle = '#2b2d2f'; c.textBaseline = 'middle'; c.fillText(text, 0, 0); c.lineWidth = 2.5; c.strokeStyle = '#2b2d2f'; c.strokeText(text, 0, 0); c.restore(); };
    left('GERMAN', 70, 118, 840); left('INTERNATIONAL', 172, 88, 840); left('SCHOOL', 276, 118, 840); left('WASHINGTON D.C.', 376, 82, 840);
    c.fillStyle = '#2b2d2f'; c.fillRect(30, 422, 840, 9); left('ELEMENTARY SCHOOL', 474, 78, 840);
  }), w = 2.6, h = 1.5, u0 = 0.6, y0 = Y + 1.4;
  for (let k = 0; k < 4; k++) m.quad(signs.material, k === 3 ? '#ffffff' : '#777777', f.at(u0, y0, 0.012 + k * 0.012), f.at(u0 + w, y0, 0.012 + k * 0.012), f.at(u0 + w, y0 + h, 0.012 + k * 0.012), f.at(u0, y0 + h, 0.012 + k * 0.012), uv);
}

/** Low building with a broad light roof, brick below the windows, colourful doors to the playground */
export function kindergarten(m: Mold, L: Looks, R: Relief, signs: Signs): void {
  const Y = 0.25, soffit = 3.45, top = 5.2, tints = ['#d8433a', '#f0b429', '#3f8fc4', '#5aa657'];
  KIGA_WALL.forEach((_, e) => {
    const f = m.face(...edge(KIGA_WALL, e)), F = new Front(m, L, f), l = f.length, base = lowest(R, f.a, f.b) - 0.4, garden = e === 3 || e === 4, yard = e < 2, floor = garden ? -1.2 : yard ? YARD_Y : Y, sill = yard ? YARD_Y + 1 : Y + 0.75, doors = F.doors(2), n = Math.max(1, Math.round(l / 4.1)), s = l / n;
    const holes: Pane[] = Array.from({ length: n }, (_, i) => ({ u0: i * s + 0.45, u1: (i + 1) * s - 0.45, y0: sill, y1: soffit - (yard ? 0.9 : 0.3) })).filter((p) => p.u1 - p.u0 > 1 && !doors.some(([a, b]) => a < p.u1 + 0.3 && b > p.u0 - 0.3));
    for (const [a, b] of doors) holes.push({ u0: a + 0.2, u1: b - 0.2, y0: floor - 0.05, y1: floor + 2.75 });
    F.wall(L.brick, TONE.brick, 0, l, base, soffit, holes, 0.2);
    for (const p of holes) if (p.y0 === sill) F.glass(p, { d: -0.2, bars: 3, rows: [1.3], floor: yard ? YARD_Y : Y });
    if (garden) for (let i = 1; i < n; i += 3) { const u = i * s; f.slab(L.plain, tints[(i + e) % 4]!, u - 0.62, u + 0.62, floor - 0.05, floor + 2.3, 0, 0.05); F.door(u, floor, { w: 1.1, h: 2.2, frame: tints[(i + e) % 4]!, d: 0.05, floor }); }
    if (l > 3) coffers(m, L, f, 0.02, l - 0.02, soffit, 0, 1.08, 2, 0.6, 0.16);
  });
  portal(m, L, signs, 'kiga', { width: 3.4, height: 2.55, canopy: 1.5, d: -0.15 });
  rim(m, L, KIGA_ROOF, soffit, top, 0.7); m.cap(L.concrete, TONE.soffit, KIGA_ROOF, soffit + 0.16, true);
  m.cap(L.concrete, TONE.roof, grow(KIGA_ROOF, -0.8), top - 0.4);
  // Four pyramids of glass on the roof
  for (const [x, z] of [[-57.6, 1.4], [-53.7, 0.6], [-56.8, 5.3], [-52.9, 4.5]] as const) m.put(x, top - 0.4, z, 0.21, () => {
    m.box(L.concrete, TONE.white, 3.3, 0.4, 3.3, 0, 0, 0, 'b');
    for (let k = 0; k < 4; k++) m.put(0, 0.4, 0, (k * Math.PI) / 2, () => { m.quad(L.solar, '#5c7681', [-1.5, 0, 1.5], [1.5, 0, 1.5], [0, 1.5, 0], [0, 1.5, 0]); m.beam(L.plain, '#e8e8e4', [-1.5, 0, 1.5], [0, 1.52, 0], 0.09); });
  });
}

/** Fenced yard with machines, and the houses next door */
export function around(m: Mold, L: Looks, R: Relief): void {
  const fence = PLANT;
  fence.forEach((_, e) => { const f = m.face(...edge(fence, e)), base = lowest(R, f.a, f.b), y = base + 3; f.rect(L.brick, TONE.brick, 0, f.length, base, y, 0); f.slab(L.concrete, TONE.concrete, 0, f.length, y, y + 0.1, -0.25, 0.06); });
  m.put(-91.3, 0.9, -136.3, 0.21, () => { for (const [x, z, w, d, h] of [[-1.6, -2.6, 2.6, 3, 2.2], [1.7, -2.4, 2, 3.4, 1.9], [0, 2.4, 4.4, 2.4, 1.6]] as const) { m.box(L.metal, '#aab0b2', w, h, d, x, 0, z, 'b'); for (let k = 0; k < 6; k++) m.box(L.plain, '#6d7478', w + 0.04, 0.07, d + 0.04, x, 0.4 + k * 0.22, z); m.post(L.plain, '#50565a', 0.6, 0.14, x, h, z, 14); } });
  const house = (ring: Point[], y: number, h: number, wall: string, roof: string) => {
    ring.forEach((_, e) => {
      const f = m.face(...edge(ring, e)), F = new Front(m, L, f), l = f.length, base = lowest(R, f.a, f.b) - 0.5, holes: Pane[] = [];
      if (l > 5) { const n = Math.floor(l / 3.4), s = l / n; for (const floor of [y + 0.9, y + 3.8]) if (floor + 1.4 < y + h) for (let i = 0; i < n; i++) holes.push({ u0: i * s + s / 2 - 0.6, u1: i * s + s / 2 + 0.6, y0: floor, y1: floor + 1.4 }); }
      for (const [a, b] of [[base, y + 3], [y + 3, y + h]] as const) F.wall(L.plain, wall, 0, l, a, b, holes.filter((p) => p.y0 > a && p.y1 < b), 0.12);
      for (const p of holes) F.glass(p, { d: -0.12, bars: 2, rows: [0.68], frame: '#f7f7f4', floor: p.y0 - 0.9 });
      const o = 0.45, c: Point = [ring.reduce((s, p) => s + p[0], 0) / ring.length, ring.reduce((s, p) => s + p[1], 0) / ring.length];
      m.quad(L.plain, roof, f.at(-o * 0, y + h, o), f.at(l, y + h, o), [c[0], y + h + 3.4, c[1]], [c[0], y + h + 3.4, c[1]]); m.quad(L.plain, '#f3f1ea', f.at(0, y + h - 0.2, o), f.at(l, y + h - 0.2, o), f.at(l, y + h, o), f.at(0, y + h, o));
    });
  };
  house(NEIGHBOUR, -2, 5.8, '#d9cdb8', '#5b5450');
  for (const [x, z, yaw, w, d, tone, roof] of [[-196, 20, 0.3, 12, 9, '#c9b8a0', '#4f4a48'], [-190, 52, 0.1, 13, 9, '#e6dfd0', '#6b4a3e'], [-201, -20, 0.2, 11, 10, '#a9b4ae', '#4a4d50'], [96, 78, 0.8, 14, 10, '#e9e2d2', '#5f5751'], [-150, 98, 0.2, 14, 9, '#d3c4ac', '#4f4a48'], [-110, 103, 0.15, 13, 10, '#b9c2c6', '#5b5450']] as const) {
    const c = Math.cos(yaw), s = Math.sin(yaw), at = (a: number, b: number): Point => [x + a * c + b * s, z - a * s + b * c];
    house([at(-w / 2, d / 2), at(w / 2, d / 2), at(w / 2, -d / 2), at(-w / 2, -d / 2)], R.land(x, z), 5.6, tone, roof);
  }
}
