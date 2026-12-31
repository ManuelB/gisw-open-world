import { say } from '../../i18n';
import { inside, type Point } from '../kit';
import { coffers, Front, line, type Signs } from './facade';
import { type Looks, TONE } from './looks';
import { type Face, grow, shift, type Mold, type V3 } from './mold';
import { BALCONY_OPEN, DECK_EDGE, DOORS, HIGH, LEVEL0, LEVEL1, LEVEL2, LOW, PLAZA_Y, ROOF_HIGH, ROOF_LOW, TOWER, TOWERS, towerPoint, UPPER_ROOF, UPPER_WALL } from './plan';
import type { Relief } from './relief';

const OUT = 2, SLAB = 0.32;
/** Corners in the west and north, where all three storeys are free, then the low wing next to the Greentop */
const roof = (i: number): Point => UPPER_ROOF[i % UPPER_ROOF.length]!, wall = (i: number): Point => UPPER_WALL[i % UPPER_WALL.length]!;
const HIGH_ROOF = [9, 10, 0, 1, 2, 3].map(roof), HIGH_WALL = [9, 10, 0, 1, 2, 3].map(wall), LOW_ROOF = [3, 4, 5, 6, 7, 8, 9].map(roof);

export function mainBuilding(m: Mold, L: Looks, R: Relief, signs: Signs): void {
  storeys(m, L);
  wing(m, L, R);
  for (const i of [0, 1]) tower(m, L, R, i);
  m.pipe(L.metal, TONE.kerb, Array.from({ length: 9 }, (_, k): V3 => { const s = k / 8, [a, b] = BALCONY_END as [Point, Point]; return [a[0] + (b[0] - a[0]) * s, LEVEL1 + 0.9 - Math.sin(Math.PI * s) * 0.2, a[1] + (b[1] - a[1]) * s]; }), 0.025, 5);
  roofs(m, L);
  entrances(m, L, signs);
}

/** Columns below the balconies, for the collisions */
export const COLUMNS: Point[] = [];
/** Two storeys with balconies above a ground floor with columns */
function storeys(m: Mold, L: Looks): void {
  COLUMNS.length = 0;
  for (let e = 0; e < HIGH_WALL.length - 1; e++) {
    const f = m.face(HIGH_WALL[e]!, HIGH_WALL[e + 1]!), F = new Front(m, L, f), l = f.length;
    // Upper storeys: orange panels, black frames, doors to the balcony
    for (const [level, y0] of [[1, LEVEL1], [2, LEVEL2]] as const) {
      const n = Math.max(1, Math.round(l / 6.4)), s = l / n, top = level === 1 ? LEVEL2 - SLAB : 6.02, head = top - 0.52;
      f.slab(L.plain, TONE.frame, 0, l, y0, y0 + 0.09, 0, 0.06, 'lrb');
      for (let i = 0; i < n; i++) {
        const u = i * s, wide = 0.95, ochre = (i * 5 + e * 3 + level) % 7 === 3 ? TONE.ochre : TONE.orange;
        f.rect(L.plain, ochre, u, u + wide, y0, head, 0.03);
        for (const x of [u, u + wide - 0.05]) f.slab(L.plain, TONE.frame, x, x + 0.05, y0, head, 0, 0.09, 'tb');
        if ((i + level) % 3 === 0) for (let k = 0; k < 9; k++) f.slab(L.plain, TONE.rust, u + 0.12, u + wide - 0.12, y0 + 1.25 + k * 0.13, y0 + 1.33 + k * 0.13, 0.03, 0.075); // ventilation grille
        else f.slab(L.plain, TONE.frame, u + 0.05, u + wide - 0.05, y0 + 1.02, y0 + 1.06, 0.03, 0.05);
        const door = u + wide + (s - wide) * 0.5, a = u + wide, b = u + s;
        F.glass({ u0: a, u1: door - 0.52, y0, y1: head }, { bars: 2, rows: [0.9], floor: y0 }); F.glass({ u0: door + 0.52, u1: b, y0, y1: head }, { bars: 2, rows: [0.9], floor: y0 });
        F.door(door, y0, { w: 1.04, h: head - y0, frame: '#b7bcc0', floor: y0 });
        // Row of small panels above
        for (let k = 0; k < 5; k++) { const p = u + (k * s) / 5; f.rect(L.plain, k % 4 === 2 ? TONE.rust : TONE.orange, p, p + s / 5, head, top, 0.03); f.slab(L.plain, TONE.frame, p - 0.025, p + 0.025, head, top, 0, 0.08, 'tb'); }
        f.slab(L.plain, TONE.frame, u, u + s, head - 0.03, head + 0.03, 0, 0.1, 'lr');
      }
    }
    // Ground floor: glass above orange panels, columns of concrete at the edge of the balcony
    const n = Math.max(1, Math.round(l / 5.2)), s = l / n, y0 = LEVEL0, top = LEVEL1 - SLAB;
    for (let i = 0; i < n; i++) {
      const u = i * s, doorway = i % 4 === 2;
      if ((i + e) % 5 === 4) { f.rect(L.brick, TONE.brick, u, u + s, y0 - 0.8, top, 0.02); continue; }
      f.rect(L.brick, TONE.brick, u, u + s, y0 - 0.8, y0 + 0.1, 0.03);
      for (let k = 0; k < 4; k++) { const p = u + (k * s) / 4, q = p + s / 4; if (doorway && k === 1) { F.door((p + q) / 2, y0 + 0.1, { w: s / 4, h: 2.2, frame: '#b7bcc0', floor: y0 }); f.rect(L.plain, TONE.orange, p, q, y0 + 2.3, top, 0.02); continue; } f.rect(L.plain, (k + i) % 4 === 1 ? TONE.ochre : TONE.orange, p + 0.03, q - 0.03, y0 + 0.1, y0 + 0.85, 0.03); F.glass({ u0: p, u1: q, y0: y0 + 0.85, y1: top }, { bars: 1, rows: [1.3], floor: y0 }); }
    }
    for (let i = 1; i < n; i++) { const p = f.at(i * s, 0, OUT - 0.75); COLUMNS.push([p[0], p[2]]); m.put(p[0], y0 - 0.9, p[2], f.yaw, () => m.box(L.concrete, '#d8c9a8', 0.42, top - y0 + 0.9, 0.42, 0, 0, 0, 'bt')); }
    // Concrete ceilings with their square hollows
    const g = m.face(HIGH_WALL[e]!, HIGH_WALL[e + 1]!), cut = 0.2;
    for (const y of [LEVEL1 - SLAB, LEVEL2 - SLAB, 6.02]) coffers(m, L, g, cut, l - cut, y, 0, OUT - 0.02);
  }
  // Floors of the balconies run round the corners
  const band = (y: number, down: boolean, color: string) => m.cap(L.concrete, color, [...HIGH_ROOF, ...[...HIGH_WALL].reverse()], y, down);
  for (const y of [LEVEL1, LEVEL2]) {
    band(y, false, '#d6cfc1'); band(y - SLAB + 0.3, true, TONE.soffit);
    m.sweep(L.concrete, TONE.concrete, HIGH_ROOF, [[-0.3, y - SLAB], [0, y - SLAB], [0, y], [-0.02, y]]);
  }
  band(6.3, true, TONE.soffit);
  // Balustrades
  for (const [y, path] of [[LEVEL2, HIGH_ROOF], [LEVEL1, HIGH_ROOF]] as const) for (let e = 0; e < path.length - 1; e++) {
    const f = m.face(path[e]!, path[e + 1]!), cuts: [number, number][] = [];
    for (const i of [0, 1]) { const w = TOWER.out + TOWER.wall, [a, b] = [towerPoint(i, y === LEVEL1 ? -w : TOWER.spine, 0), towerPoint(i, w, 0)], along = (p: Point) => ((p[0] - f.a[0]) * (f.b[0] - f.a[0]) + (p[1] - f.a[1]) * (f.b[1] - f.a[1])) / f.length, off = f.at(along(a), 0, 0), u0 = Math.min(along(a), along(b)), u1 = Math.max(along(a), along(b)); if (Math.hypot(off[0] - a[0], off[2] - a[1]) < 1.2 && u1 > 0 && u0 < f.length) cuts.push([Math.max(0, u0), Math.min(f.length, u1)]); }
    // The north balcony is open where it meets the terrace above the football pitch
    if (e === 0 && y === LEVEL1) cuts.push([0, BALCONY_OPEN]);
    let u = 0;
    for (const [a, b] of [...cuts.sort((p, q) => p[0] - q[0]), [f.length, f.length] as [number, number]]) { if (a - u > 0.4) railing(m, L, f, u, a, y); u = Math.max(u, b); }
  }
}

/** Balustrade of bent metal sheet with small holes, two white rails above it, small brackets below the slab */
export function railing(m: Mold, L: Looks, f: Face, u0: number, u1: number, level: number | ((u: number) => number), teeth = true): void {
  const Y = typeof level === 'number' ? () => level : level;
  const profile: Point[] = [[-0.04, 0.02], [0.1, 0.2], [0.17, 0.42], [0.1, 0.66], [-0.02, 0.84]], n = Math.max(1, Math.round((u1 - u0) / 1.5)), s = (u1 - u0) / n;
  for (let i = 0; i < n; i++) for (let k = 0; k < profile.length - 1; k++) {
    const [d0, h0] = profile[k]!, [d1, h1] = profile[k + 1]!, a = u0 + i * s + 0.03, b = a + s - 0.06, shade = 0.86 + 0.05 * k, ya = Y(a), yb = Y(b);
    m.quad(L.holes, TONE.steel, f.at(a, ya + h0, d0), f.at(b, yb + h0, d0), f.at(b, yb + h1, d1), f.at(a, ya + h1, d1), [a, h0, b, h1], [shade, shade, shade + 0.05, shade + 0.05]);
  }
  for (let i = 0; i <= n; i++) {
    const u = Math.min(u1 - 0.03, Math.max(u0 + 0.03, u0 + i * s)), y = Y(u);
    for (let k = 0; k < profile.length - 1; k++) m.beam(L.metal, TONE.rail, f.at(u, y + profile[k]![1], profile[k]![0]), f.at(u, y + profile[k + 1]![1], profile[k + 1]![0]), 0.045);
    f.slab(L.metal, TONE.rail, u - 0.025, u + 0.025, y, y + 1.08, -0.1, -0.05, 'b');
    if (teeth) f.slab(L.plain, TONE.white, u - 0.07, u + 0.07, y - 0.24, y - 0.02, 0, 0.16);
  }
  for (const [h, d] of [[0.9, -0.075], [1.08, -0.075]] as const) m.pipe(L.metal, TONE.rail, [f.at(u0, Y(u0) + h, d), f.at(u1, Y(u1) + h, d)], 0.03, 6);
  m.beam(L.metal, TONE.rail, f.at(u0, Y(u0), 0.02), f.at(u1, Y(u1), 0.02), 0.08, 0.05);
}

/** Low part in the east: brick piers, a band of windows, a broad light roof */
function wing(m: Mold, L: Looks, R: Relief): void {
  const Y = PLAZA_Y, soffit = 4.62;
  for (let e = 3; e < 9; e++) {
    const f = m.face(wall(e), wall(e + 1)), F = new Front(m, L, f), l = f.length, skip = F.doors(2.1), low = Math.min(...[0, 0.5, 1].map((k) => { const p = f.at(l * k, 0, 0.5); return R.land(p[0], p[2]); })) - 0.4;
    if (l > 3) coffers(m, L, f, 0.2, l - 0.2, soffit, 0, OUT - 0.02, 1.8, 1.15);
    const n = Math.max(1, Math.round(l / 4.9)), s = l / n;
    for (let i = 0; i < n; i++) {
      const u = i * s, pier = Math.min(1.1, s * 0.3), a = u + pier, b = u + s;
      if (skip.some(([p, q]) => p < b && q > a - pier)) { // Glass front around the entrances
        const [p, q] = skip.find(([p, q]) => p < b && q > a - pier)!;
        for (const [x0, x1] of [[u, Math.min(b, p)], [Math.max(u, q), b]] as const) if (x1 - x0 > 0.3) { f.rect(L.plain, TONE.orange, x0, x1, low, Y + 0.7, 0.03); F.glass({ u0: x0, u1: x1, y0: Y + 0.7, y1: soffit }, { bars: Math.max(1, Math.round((x1 - x0) / 1.1)), rows: [1.6], floor: Y }); }
        continue;
      }
      f.slab(L.brick, TONE.brick, u, a, low, soffit, 0, 0.34, 'b');
      const closed = (i * 7 + e * 5) % 6 === 4;
      if (closed) { f.rect(L.brick, TONE.brick, a, b, low, soffit, 0.02); continue; }
      f.slab(L.brick, TONE.brick, a, b, low, Y + 0.82, 0, 0.12, 'lrb'); f.slab(L.concrete, TONE.concrete, a, b, Y + 0.82, Y + 0.9, 0, 0.18, 'lr');
      F.glass({ u0: a, u1: b, y0: Y + 0.9, y1: soffit - 0.36 }, { bars: Math.max(2, Math.round((b - a) / 1.15)), rows: [1.15], floor: Y });
      for (let k = 0, c = Math.max(2, Math.round((b - a) / 1.15)); k < c; k++) { const w = (b - a) / c; f.rect(L.plain, (k + i) % 5 === 2 ? TONE.ochre : TONE.orange, a + k * w, a + (k + 1) * w - 0.05, soffit - 0.36, soffit, 0.03); }
    }
  }
  m.cap(L.concrete, TONE.soffit, [...LOW_ROOF, ...[4, 5, 6, 7, 8].reverse().map(wall), [-74.9, -24.4], [-73.8, -21.1]], soffit + 0.28, true);
}

/** White concrete roofs with a slanted edge, rows of solar panels, skylights */
function roofs(m: Mold, L: Looks): void {
  const edge = (path: Point[], y0: number, y1: number, closed: boolean, inward = 0.85) => {
    m.sweep(L.concrete, TONE.white, path, [[-0.5, y0], [0, y0], [0.02, y0 + (y1 - y0) * 0.7], [-inward, y1], [-inward - 0.35, y1], [-inward - 0.35, y1 - 0.45]], { closed, shade: [0.8, 0.86, 1, 1, 1, 0.8] });
  };
  edge(HIGH, 6, ROOF_HIGH, true); edge(LOW_ROOF, 4.6, ROOF_LOW, false, 0.65);
  m.cap(L.concrete, TONE.roof, grow(HIGH, -1), ROOF_HIGH - 0.4); m.cap(L.concrete, TONE.roof, grow(LOW, -0.8), ROOF_LOW - 0.4);
  // Wall of the high part above the low roof
  const east = m.face([-71.2, -19.6], [-84.3, -84.1]);
  east.rect(L.concrete, TONE.white, 0, east.length, ROOF_LOW - 1.2, 6.3, -0.3);
  // Hall with slanted dark skylights between both parts
  const U: V3 = [0.978, 0, -0.207], V: V3 = [0.207, 0, 0.978], at = (u: number, v: number, y: number): V3 => [-68.6 + U[0] * u + V[0] * v, y, -58 + U[2] * u + V[2] * v];
  const [w, h, base, top] = [4.2, 20, ROOF_LOW - 0.4, 8.5], corner = (u: number, v: number, y: number, r = 0) => at(u - Math.sign(u) * r, v - Math.sign(v) * r, y);
  for (const [a, b] of [[[-w, h], [w, h]], [[w, h], [w, -h]], [[w, -h], [-w, -h]], [[-w, -h], [-w, h]]] as const) {
    m.quad(L.concrete, TONE.white, corner(a[0], a[1], base), corner(b[0], b[1], base), corner(b[0], b[1], base + 0.6), corner(a[0], a[1], base + 0.6), [0, 0, 8, 0.6]);
    m.quad(L.solar, '#1d2a30', corner(a[0], a[1], base + 0.6), corner(b[0], b[1], base + 0.6), corner(b[0], b[1], top, 1.3), corner(a[0], a[1], top, 1.3));
    const n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.7);
    for (let i = 0; i <= n; i++) { const k = i / n, mix = (p: V3, q: V3): V3 => [p[0] + (q[0] - p[0]) * k, p[1], p[2] + (q[2] - p[2]) * k]; m.beam(L.plain, '#d7d5cd', mix(corner(a[0], a[1], base + 0.62), corner(b[0], b[1], base + 0.62)), mix(corner(a[0], a[1], top + 0.02, 1.3), corner(b[0], b[1], top + 0.02, 1.3)), 0.1); }
  }
  m.quad(L.concrete, TONE.roof, corner(-w, h, top, 1.3), corner(w, h, top, 1.3), corner(w, -h, top, 1.3), corner(-w, -h, top, 1.3), [0, 0, 6, 38]);
  // Skylights and solar panels in rows along the building
  const spot = (u: number, v: number, y: number): V3 => [-97.6 + U[0] * u + V[0] * v, y, -47.5 + U[2] * u + V[2] * v];
  const box = (u: number, v: number, w2: number, d: number, h2: number, y: number, top2: string, side: string) => { const p = spot(u, v, y); m.put(p[0], p[1], p[2], 0.21, () => { m.box(L.plain, side, w2, h2, d, 0, 0, 0, 'bt'); m.quad(L.solar, top2, [-w2 / 2, h2, d / 2], [w2 / 2, h2, d / 2], [w2 / 2, h2, -d / 2], [-w2 / 2, h2, -d / 2]); }); };
  for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) box(3 + j * 3.6, -25 + i * 6.1, 1.5, 1.5, 0.45, ROOF_HIGH - 0.4, '#8fa9b3', TONE.white);
  for (let i = 0; i < 11; i++) for (let j = 0; j < 3; j++) {
    const p = spot(-14.5 + j * 4.7, -26 + i * 5.2, ROOF_HIGH - 0.4);
    if (!inside(p[0], p[2], grow(HIGH, -3.4))) continue;
    m.put(p[0], p[1], p[2], 0.21, () => { m.quad(L.solar, '#16233d', [-2.1, 0.25, 1], [2.1, 0.25, 1], [2.1, 0.75, -0.9], [-2.1, 0.75, -0.9], [0, 0, 4, 2]); m.quad(L.plain, '#9aa0a5', [2.1, 0.25, -0.9], [-2.1, 0.25, -0.9], [-2.1, 0.75, -0.9], [2.1, 0.75, -0.9]); });
  }
  for (const [u, v] of [[16, -20], [17, 8], [15, 24]] as const) { const p = spot(u, v, ROOF_HIGH - 0.4); m.put(p[0], p[1], p[2], 0.21, () => { m.box(L.metal, '#b9bdc0', 2.6, 1.3, 2, 0, 0, 0, 'b'); for (let k = 0; k < 5; k++) m.box(L.plain, '#70767a', 2.3, 0.08, 0.04, 0, 0.25 + k * 0.2, 1.02); }); }
}

/** Half round stairs of white concrete */
function tower(m: Mold, L: Looks, R: Relief, i: number): void {
  const { arm, spine, out, wall, foot, base, n } = TOWER, white = TONE.white, tread = '#d9d3c6', front = '#c3baa9', up = TOWERS[i]!.up;
  type P3 = [a: number, b: number, y: number];
  const at = ([a, b, y]: P3): V3 => { const [x, z] = towerPoint(i, a, b); return [x, y, z]; };
  // Corners counter-clockwise from outside for the southern tower; the northern one is its mirror image
  const q = (color: string, a: P3, b: P3, c: P3, d: P3, uv: [number, number, number, number] = [0, 0, 1, 1]) => { if (up > 0) m.quad(L.concrete, color, at(a), at(b), at(c), at(d), uv); else m.quad(L.concrete, color, at(b), at(a), at(d), at(c), [uv[2], uv[1], uv[0], uv[3]]); };
  const top = 1.08, low = 0.62, slab = 0.32;
  [[base, LEVEL1, foot], [LEVEL1, LEVEL2, 0]].forEach(([lo, hi, start]) => {
    const mid = (lo! + hi!) / 2, rise = (mid - lo!) / n, down = (arm - start!) / n, back = arm / n;
    for (let k = 0; k < n; k++) {
      const b0 = start! + k * down, y = lo! + (k + 1) * rise, c0 = arm - k * back, w = mid + (k + 1) * rise;
      q(tread, [-out, b0, y], [-out, b0 + down, y], [-spine, b0 + down, y], [-spine, b0, y], [0, b0, 1.6, b0 + down]); q(front, [-spine, b0, y - rise], [-out, b0, y - rise], [-out, b0, y], [-spine, b0, y], [0, 0, 1.6, rise]);
      q(tread, [spine, c0 - back, w], [spine, c0, w], [out, c0, w], [out, c0 - back, w], [0, c0, 1.6, c0 - back]); q(front, [spine, c0, w - rise], [out, c0, w - rise], [out, c0, w], [spine, c0, w], [0, 0, 1.6, rise]);
    }
    // One line of cross-sections: out, round the half circle and back. The walls and the ceiling below the steps follow it.
    const N = 18, line: { o: [number, number]; e: [number, number]; i: [number, number]; y: number; u: number }[] = [{ o: [-out, start!], e: [-out - wall, start!], i: [-spine, start!], y: lo!, u: 0 }];
    for (let k = 0; k <= N; k++) { const g = (Math.PI * k) / N, c = -Math.cos(g), s = Math.sin(g); line.push({ o: [c * out, arm + s * out], e: [c * (out + wall), arm + s * (out + wall)], i: [c * spine, arm], y: mid, u: arm - start! + g * out }); }
    line.push({ o: [out, 0], e: [out + wall, 0], i: [spine, 0], y: hi!, u: 2 * arm + Math.PI * out });
    for (let k = 0; k < line.length - 1; k++) {
      const p = line[k]!, r = line[k + 1]!, v = (e: [number, number], y: number): P3 => [e[0], e[1], y];
      q(white, v(p.e, p.y - low), v(r.e, r.y - low), v(r.e, r.y + top), v(p.e, p.y + top), [p.u, p.y - low, r.u, r.y + top]);
      q(white, v(r.o, r.y - low), v(p.o, p.y - low), v(p.o, p.y + top), v(r.o, r.y + top), [r.u, r.y - low, p.u, p.y + top]);
      q(white, v(p.o, p.y + top), v(p.e, p.y + top), v(r.e, r.y + top), v(r.o, r.y + top), [0, p.u, wall, r.u]);
      q(white, v(p.e, p.y - low), v(p.o, p.y - low), v(r.o, r.y - low), v(r.e, r.y - low), [0, p.u, wall, r.u]);
      q(TONE.soffit, v(p.o, p.y - slab), v(p.i, p.y - slab), v(r.i, r.y - slab), v(r.o, r.y - slab), [0, p.u, 1.6, r.u]);
      if (k && k < line.length - 2) q(tread, v(p.o, mid), v(r.o, mid), v(r.i, mid), v(p.i, mid), [p.o[0], p.o[1], r.i[0], r.i[1]]);
    }
    // Ends of the outer wall and the two thin walls in the middle, each as steep as its flight
    for (const [a, b, y] of [[-out - wall, start!, lo!], [out, 0, hi!]] as const) q(white, [a + wall, b, y - low], [a, b, y - low], [a, b, y + top], [a + wall, b, y + top], [0, 0, wall, top + low]);
    for (const [a0, a1, b0, y0] of [[-spine, 0, start!, lo!], [0, spine, 0, hi!]] as const) {
      const f = (a: number, turn: boolean) => { const c: P3[] = [[a, b0, y0 - low], [a, arm, mid - low], [a, arm, mid + top], [a, b0, y0 + top]], uv: [number, number, number, number] = [b0, y0 - low, arm, mid + top]; if (turn) q(white, c[1]!, c[0]!, c[3]!, c[2]!, [uv[2], uv[1], uv[0], uv[3]]); else q(white, c[0]!, c[1]!, c[2]!, c[3]!, uv); };
      f(a1, true); f(a0, false);
      q(white, [a0, b0, y0 + top], [a0, arm, mid + top], [a1, arm, mid + top], [a1, b0, y0 + top], [0, b0, spine, arm]); q(white, [a1, b0, y0 - low], [a1, arm, mid - low], [a0, arm, mid - low], [a0, b0, y0 - low], [0, b0, spine, arm]);
      q(white, [a0, arm, mid - low], [a1, arm, mid - low], [a1, arm, mid + top], [a0, arm, mid + top], [0, 0, spine, top + low]); q(white, [a1, b0, y0 - low], [a0, b0, y0 - low], [a0, b0, y0 + top], [a1, b0, y0 + top], [0, 0, spine, top + low]);
    }
    // Handrails on the outer wall
    for (const [a, b0, y0] of [[-out + 0.09, start! + 0.1, lo!], [out - 0.09, 0.1, hi!]] as const) m.pipe(L.metal, '#c9ced2', [at([a, b0, y0 + 0.92]), at([a, arm, mid + 0.92])], 0.025, 6);
  });
  // A round column carries the half circles
  const [px, pz] = towerPoint(i, 0, arm + 0.12), ground = R.land(px, pz) - 0.6; m.post(L.concrete, white, 0.24, (LEVEL1 + LEVEL2) / 2 - 0.3 - ground, px, ground, pz, 16);
  // The flights to the second floor are for the staff: a chain closes them
  m.pipe(L.metal, TONE.kerb, Array.from({ length: 9 }, (_, k) => { const s = k / 8; return at([-out + s * (out - spine), 0.12, LEVEL1 + 0.85 - Math.sin(Math.PI * s) * 0.18]); }), 0.025, 5);
}

const NAMES: Record<string, [string, string]> = { aula: ['Haupteingang', 'Main entrance'], gym: ['Turnhalle', 'Gym'], kiga: ['Kindergarten', 'Kindergarten'], grund: ['Grundschule', 'Elementary school'] };
/** Glass doors with a frame in the colour of the place, a canopy, a mat and its name. Used for every building. */
export function portal(m: Mold, L: Looks, signs: Signs, to: string, o: { width?: number; height?: number; canopy?: number; d?: number; sign?: number; fill?: number } = {}): void {
  const door = DOORS.find((d) => d.to === to);
  if (!door) return;
  const { width = 3.6, height = 2.9, canopy = 1.9, d = 0, sign = 1 } = o, { x, z, yaw, y, color } = door, tx = Math.cos(yaw), tz = -Math.sin(yaw), f = m.face([x - tx * width * 0.5, z - tz * width * 0.5], [x + tx * width * 0.5, z + tz * width * 0.5]), F = new Front(m, L, f), side = (width - 2.2) / 2, h = height < 2.6 ? height : 2.3;
  F.glass({ u0: 0, u1: side, y0: y, y1: y + height }, { d, bars: 1, rows: [1], floor: y, frame: color }); F.glass({ u0: width - side, u1: width, y0: y, y1: y + height }, { d, bars: 1, rows: [1], floor: y, frame: color });
  if (h < height) F.glass({ u0: side, u1: width - side, y0: y + h, y1: y + height }, { d, bars: 1, floor: y, frame: color });
  F.door(width / 2, y, { w: 2.2, h, leaves: 2, frame: '#e9ecec', d, floor: y });
  for (const [u0, u1, y0, y1] of [[-0.16, 0.04, 0, height + 0.12], [width - 0.04, width + 0.16, 0, height + 0.12], [-0.16, width + 0.16, height, height + 0.14]] as const) f.slab(L.plain, color, u0, u1, y + y0, y + y1, d - 0.05, d + 0.2);
  if (o.fill) f.slab(L.plain, color, -0.16, width + 0.16, y + height + 0.14, o.fill, d - 0.05, d + 0.12); // up to the ceiling
  if (canopy) {
    f.slab(L.plain, color, -0.5, width + 0.5, y + height + 0.14, y + height + 0.32, d, d + canopy);
    f.slab(L.plain, TONE.white, -0.45, width + 0.45, y + height + 0.1, y + height + 0.14, d, d + canopy - 0.05);
  }
  f.slab(L.plain, '#3c4043', width / 2 - 1.1, width / 2 + 1.1, y - 0.05, y + 0.025, d, d + 1.3, 'b');
  const [de, en] = NAMES[to]!, word = say(de, en).toUpperCase(), uv = signs.add(520, 76, (c) => { c.fillStyle = color; c.fillRect(0, 0, 520, 76); line(c, word, 260, 41, 54, 490, '#ffffff'); }), w = 2.9 * sign, tall = 0.424 * sign;
  const yy = y + height + (canopy ? 0.36 : 0.18), dd = d + (canopy ? canopy - 0.12 : 0.2), u = width / 2 - w / 2;
  f.slab(L.plain, color, u - 0.06, u + w + 0.06, yy - 0.04, yy + tall + 0.036, dd - 0.08, dd);
  m.quad(signs.material, '#ffffff', f.at(u, yy, dd + 0.012), f.at(u + w, yy, dd + 0.012), f.at(u + w, yy + tall, dd + 0.012), f.at(u, yy + tall, dd + 0.012), uv);
}

function entrances(m: Mold, L: Looks, signs: Signs): void {
  portal(m, L, signs, 'aula', { width: 4.2, height: 2.25, canopy: 0, sign: 0.86, fill: 4.66 });
  // The roof hides the door from the stairs, so large letters stand on its edge
  const f = m.face([-72.8, -22.9], [-49.1, -27.6]), w = 6.6, h = 0.9, u = 2.1, y = 4.98, uv = signs.add(924, 126, (c) => { line(c, 'HAUPTEINGANG', 300, 66, 78, 590, '#33383b'); line(c, 'MAIN ENTRANCE', 770, 70, 40, 300, '#b3441c'); });
  m.quad(signs.material, '#ffffff', f.at(u, y, 0.03), f.at(u + w, y, 0.03), f.at(u + w, y + h, 0.03), f.at(u, y + h, 0.03), uv);
}
const m2 = (a: Point, b: Point, u: number): Point => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [a[0] + ((b[0] - a[0]) * u) / l, a[1] + ((b[1] - a[1]) * u) / l]; };
/** Where nobody can fall from the balcony. It is open towards the flights of the two towers. */
export const railings = (): Point[][] => {
  const edge = shift(HIGH_ROOF, -0.12), north = m2(HIGH_ROOF[0]!, HIGH_ROOF[1]!, BALCONY_OPEN), t = (i: number, a: number) => towerPoint(i, a, -0.12), { out, spine } = TOWER, end = BALCONY_END;
  return [shift(DECK_EDGE, -0.12), [shift(DECK_EDGE.slice(0, 2), -2.9)[0]!, DECK_EDGE[0]!], [north, edge[1]!, t(0, out + 0.1)], [t(0, spine), edge[2]!, edge[3]!, t(1, spine)], [t(1, out + 0.1), edge[4]!, end[0]!, end[1]!], [m2(HIGH_WALL[5]!, HIGH_WALL[4]!, 5.4), m2(edge[5]!, edge[4]!, 7.6), [-73.6, -19.1], [-74.1, -21], [-75.2, -25.4]]];
};
/** In the south people get to the corner of the building; there a chain closes the balcony */
const BALCONY_END: Point[] = (() => { const [a, b] = [HIGH_ROOF[4]!, HIGH_ROOF[5]!], p = m2(a, b, 2.4), n = m2(a, HIGH_ROOF[3]!, 2.3); return [p, [p[0] + n[0] - a[0], p[1] + n[1] - a[1]]]; })();
