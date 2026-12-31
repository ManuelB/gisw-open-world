import * as THREE from 'three';
import { AISLE, away, BAND, COLUMNS, CURTAIN, DECK, DRUM, EAST, FLIGHT, FLIGHT_1, FLIGHT_2, FLIGHT_FOOT, HALF, LANDING, LANDING_STEPS, LIBRARY_END, NOOK, NORTH, PIT, RAIL, SEATS, STAGE, STAGE_FRONT, STAGE_WEST, STAIR_W, STAIR_W_FOOT, WEST } from './plan';
import { cloth, floor, frontal, metric, pipe, plate, rod, roundWall, shade, sideways, slab, upright, type Works } from './form';

export interface Materials {
  concrete: THREE.Material; carpet: THREE.Material; planks: THREE.Material; ceiling: THREE.Material; beech: THREE.Material;
  /** Painted things: normal, dull, shiny like a piano, metal, and what shines itself */
  paint: THREE.Material; dull: THREE.Material; gloss: THREE.Material; metal: THREE.Material; glow: THREE.Material; velvet: THREE.Material;
}
export const RED = '#b81a17', NAVY = '#1c2748', GREEN = '#1c8a34', GREEN_DARK = '#125a2b', YELLOW = '#f0a51c', WHITE = '#e9e6df', BLACK = '#17181a', GREY = '#8c8f92';
const TILE = 2.71, ROOF = 7.6, SOFFIT = 6.35;
type Quad = [number, number, number][];

/** Flat pieces with four corners each */
function quads(list: Quad[]): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry(), p = list.flatMap(([a, b, c, d]) => [...a, ...b, ...c, ...a, ...c, ...d]);
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((p.length / 3) * 2), 2));
  g.computeVertexNormals();
  return g;
}

export function building(w: Works, m: Materials): void {
  const concrete = (g: THREE.BufferGeometry, tone: THREE.ColorRepresentation = '#fff') => w.add(m.concrete, metric(g, TILE), tone);
  const carpet = (g: THREE.BufferGeometry, tone: THREE.ColorRepresentation = '#fff') => w.add(m.carpet, metric(g, 0.9), tone);

  // ---- Parapets: one long profile with chamfered edges
  const profile = (at: number): [number, number][] => [[at - 0.15, BAND], [at + 0.15, BAND], [at + 0.15, RAIL - 0.03], [at + 0.12, RAIL], [at - 0.12, RAIL], [at - 0.15, RAIL - 0.03]];
  concrete(sideways(profile(NORTH), WEST - 0.15, FLIGHT + 0.1, 0));
  concrete(frontal(profile(WEST), NORTH - 0.15, LIBRARY_END - 0.15, 0)); concrete(frontal(profile(EAST), NORTH - 0.15, HALF.z + 0.3, 0)); concrete(frontal(profile(NOOK), LIBRARY_END - 0.15, HALF.z + 0.3, 0));
  concrete(sideways([[HALF.z, BAND], [HALF.z + 0.3, BAND], [HALF.z + 0.3, RAIL], [HALF.z + 0.03, RAIL], [HALF.z, RAIL - 0.03]], NOOK, EAST, 0));

  // ---- Stairs and their slanted walls
  concrete(sideways([[LIBRARY_END - 0.15, PIT], [STAIR_W_FOOT + 0.05, PIT], [STAIR_W_FOOT + 0.05, 0.7], [STAIR_W_FOOT - 0.3, 1.14], [LIBRARY_END + 0.25, RAIL], [LIBRARY_END - 0.15, RAIL]], WEST - 0.15, WEST + 0.15));
  concrete(slab(NOOK - 0.15, NOOK + 0.15, 0, BAND, LIBRARY_END, HALF.z + 0.3));
  concrete(sideways([[FLIGHT_FOOT + 0.1, PIT], [FLIGHT_FOOT + 0.1, 0.7], [FLIGHT_FOOT - 0.25, 1.1], [DRUM.to + 0.15, LANDING + 1.05], [DRUM.to - 0.05, LANDING + 1.05], [DRUM.to - 0.05, PIT]], FLIGHT - 0.15, FLIGHT + 0.1));
  concrete(sideways([[DRUM.from + 0.05, STAGE - 0.1], [DRUM.from + 0.05, LANDING + 1.05], [DRUM.from - 0.15, LANDING + 1.05], [NORTH + 0.35, RAIL], [NORTH - 0.1, RAIL], [NORTH - 0.1, STAGE - 0.1]], FLIGHT - 0.15, FLIGHT + 0.1));
  concrete(slab(EAST - 0.15, EAST + 0.15, 0, BAND, NORTH - 0.15, FLIGHT_FOOT + 0.1));
  concrete(frontal([[7.9, PIT], [FLIGHT - 0.1, PIT], [FLIGHT - 0.1, 0.85], [FLIGHT - 0.4, 0.85], [8.25, -0.42], [7.9, -0.75]], SEATS.end - 0.25, SEATS.end));
  const stairs = (x0: number, x1: number, zFoot: number, zTop: number, yFoot: number, yTop: number, n: number, rough = true) => {
    const tread = (zTop - zFoot) / n, rise = (yTop - yFoot) / n;
    for (let i = 0; i < n; i++) {
      const a = zFoot + i * tread, b = a + tread, y = yFoot + (i + 1) * rise, [z0, z1] = [Math.min(a, b), Math.max(a, b)], front = tread < 0 ? z1 : z0;
      if (rough) concrete(slab(x0, x1, y - rise - 0.25, y - 0.012, z0 - (tread < 0 ? 0.02 : 0), z1), '#d8d6d2'); else carpet(slab(x0, x1, y - rise - 0.02, y - 0.012, z0, z1));
      carpet(slab(x0, x1, y - 0.012, y, z0, z1), rough ? '#8a8a8e' : '#fff');
      w.add(m.dull, slab(x0, x1, y - 0.045, y + 0.004, Math.min(front - Math.sign(tread) * 0.006, front + Math.sign(tread) * 0.055), Math.max(front - Math.sign(tread) * 0.006, front + Math.sign(tread) * 0.055)), '#26272b');
    }
  };
  stairs(NOOK + 0.15, WEST - 0.15, STAIR_W_FOOT, LIBRARY_END, 0, DECK, STAIR_W);
  stairs(FLIGHT + 0.1, EAST - 0.15, FLIGHT_FOOT, DRUM.to, 0, LANDING, FLIGHT_1);
  stairs(FLIGHT + 0.1, EAST - 0.15, DRUM.from, NORTH, LANDING, DECK, FLIGHT_2);
  stairs(WEST - 0.3, STAGE_WEST, -6.4, -8.15, PIT, STAGE, LANDING_STEPS, false);

  // ---- The drum: it hangs over the hall, half a cylinder with a landing inside
  const half = (r: number): [number, number][] => Array.from({ length: 25 }, (_, i) => { const a = Math.PI / 2 + (i / 24) * Math.PI; return [DRUM.x + Math.cos(a) * r, DRUM.z + Math.sin(a) * r]; });
  const low = LANDING - 1.1;
  w.add(m.concrete, roundWall(DRUM.x, DRUM.z, DRUM.r - 0.25, DRUM.r, low, LANDING + 1.05, Math.PI / 2, Math.PI * 1.5, TILE, 40));
  concrete(upright([...half(DRUM.r - 0.02), [EAST - 0.1, DRUM.z - DRUM.r], [EAST - 0.1, DRUM.z + DRUM.r]], low - 0.006, low + 0.2), '#8f8c85'); // a little below the rim, or the two would flicker
  carpet(upright([...half(DRUM.r - 0.24), [EAST - 0.1, DRUM.from], [EAST - 0.1, DRUM.to]], LANDING - 0.2, LANDING), '#8a8a8e');
  concrete(rod(0.75, low - PIT, 10.35, PIT, -4.9, 28), '#a5a29b');
  w.add(m.dull, slab(11.2, 11.5, PIT, low + 0.1, DRUM.from - 0.1, DRUM.to + 0.1), '#5a1512');
  // Round planter below it, so that nobody runs under the landing
  w.add(m.concrete, roundWall(DRUM.x, DRUM.z, 2, 2.25, PIT, PIT + 0.45, Math.PI * 0.5, Math.PI * 1.07, TILE, 24));
  w.add(m.dull, upright([...half(2.02).slice(0, 15), [DRUM.x + 0.3, DRUM.z]], PIT, PIT + 0.36), '#3a2a1e');

  // ---- Columns and beams
  for (const [x, z] of COLUMNS) concrete(slab(x - 0.25, x + (x === FLIGHT ? 0.2 : 0.25), x === FLIGHT || (x === WEST && z > 0) ? RAIL - 0.02 : x === WEST ? PIT : x === EAST ? 0 : STAGE, SOFFIT, z - 0.25, z + 0.25), '#f4f1ea');
  const beam = '#f6f3ec';
  concrete(slab(WEST - 0.15, WEST + 0.15, SOFFIT, ROOF, NORTH - 0.15, HALF.z + 0.3), beam); concrete(slab(EAST - 0.15, EAST + 0.15, SOFFIT, ROOF, NORTH - 0.15, HALF.z + 0.3), beam);
  concrete(slab(WEST - 0.15, EAST + 0.15, SOFFIT, ROOF, NORTH - 0.15, NORTH + 0.15), beam);

  // ---- Floors. The sitting steps follow the pit around the slanted corner.
  carpet(floor(WEST - 0.35, 11.3, PIT, STAGE_FRONT, SEATS.s + 0.1)); carpet(floor(WEST - 0.35, STAGE_WEST, PIT, -6.5, STAGE_FRONT));
  const edge = (d: number): [number, number][] => { const z = SEATS.s + d, x = SEATS.e + d, k = SEATS.corner + d * Math.SQRT2; return [[WEST + 0.1, z], [k - z, z], [x, k - x], [x, SEATS.end - 0.02]]; };
  const strip = (d0: number, y0: number, d1: number, y1: number) => { const a = edge(d0), b = edge(d1); return quads(a.slice(1).map((_, i): Quad => [[b[i][0], y1, b[i][1]], [b[i + 1][0], y1, b[i + 1][1]], [a[i + 1][0], y0, a[i + 1][1]], [a[i][0], y0, a[i][1]]])); };
  for (let k = 0; k < SEATS.n; k++) {
    const d = k * SEATS.tread, y = PIT + SEATS.rise * (k + 1), dark = '#2a2b2f';
    carpet(strip(d, y - SEATS.rise, d, y), '#c9c7c4');
    if (k < SEATS.n - 1) carpet(strip(d, y, d + SEATS.tread, y));
    w.add(m.dull, [strip(d - 0.004, y - 0.05, d - 0.004, y + 0.004), strip(d - 0.004, y + 0.004, d + 0.07, y + 0.004)], dark);
    const z = SEATS.s + d, h = z - SEATS.tread / 2; // half steps in the middle
    carpet(slab(-AISLE, AISLE, y - SEATS.rise, y - SEATS.rise / 2, h, z + 0.01), '#dedcd9');
    w.add(m.dull, slab(-AISLE - 0.002, AISLE + 0.002, y - SEATS.rise / 2 - 0.05, y - SEATS.rise / 2 + 0.004, h - 0.004, h + 0.07), RED);
  }
  const last = edge(SEATS.tread * (SEATS.n - 1));
  carpet(upright([...last, [FLIGHT, FLIGHT_FOOT], [EAST + 0.4, FLIGHT_FOOT], [EAST + 0.4, HALF.z + 0.4], [NOOK, HALF.z + 0.4], [NOOK, STAIR_W_FOOT], [WEST + 0.1, STAIR_W_FOOT]], -0.05, 0));
  for (const [x0, x1, z0, z1] of [[-HALF.x, HALF.x, -HALF.z, NORTH + 0.05], [-HALF.x, WEST, NORTH, LIBRARY_END], [-HALF.x, NOOK, LIBRARY_END, HALF.z], [EAST, HALF.x, NORTH, HALF.z]]) carpet(floor(x0, x1, DECK, z0, z1));

  // ---- Stage
  w.add(m.planks, metric(floor(STAGE_WEST, FLIGHT - 0.1, STAGE, NORTH - 0.4, STAGE_FRONT + 0.04), 1.8, true), '#fff');
  w.add(m.paint, slab(STAGE_WEST - 0.04, 9.4, STAGE - 0.05, STAGE - 0.001, STAGE_FRONT - 0.1, STAGE_FRONT + 0.045), '#5d6064');
  for (let x = STAGE_WEST; x < 9; x += 1.9) w.add(m.paint, slab(x + 0.01, Math.min(9.4, x + 1.89), PIT, STAGE - 0.05, STAGE_FRONT - 0.05, STAGE_FRONT), '#a7a9ab');
  w.add(m.paint, slab(STAGE_WEST - 0.02, STAGE_WEST + 0.03, PIT, STAGE - 0.05, -8.15, STAGE_FRONT), '#a7a9ab');
  for (let i = 0; i < 3; i++) { const y = PIT + 0.25 * (i + 1); w.add(m.paint, [slab(5.2, 6.8, y - 0.05, y, -4.7 - 0.3 * (i + 1), -4.7 - 0.3 * i + 0.03), slab(5.22, 5.27, PIT, y - 0.05, -5 - 0.3 * i, -4.7 - 0.3 * i), slab(6.73, 6.78, PIT, y - 0.05, -5 - 0.3 * i, -4.7 - 0.3 * i), slab(5.25, 6.75, y - 0.25, y - 0.05, -4.98 - 0.3 * i, -4.96 - 0.3 * i)], '#c9cbcc'); }
  carpet(floor(WEST - 0.35, STAGE_WEST, STAGE, NORTH - 0.4, -8.15));
  concrete(plate(EAST - WEST + 0.4, BAND - STAGE + 0.1, 0, (BAND + STAGE) / 2, NORTH - 0.35), '#dcd9d2');
  w.add(m.dull, floor(WEST - 0.3, EAST, BAND, NORTH - 0.4, NORTH).rotateX(Math.PI).translate(0, BAND * 2, NORTH * 2 - 0.4), '#2c2422');

  // ---- Folding wall under the library, green and dark blue, with real folds
  const pleat = 0.17, north = NORTH - 0.35, south = LIBRARY_END - 0.15, count = Math.round((south - north) / pleat);
  const stripe = (z: number) => { const t = (z - north) / (south - north); return t < 0.16 ? NAVY : t < 0.24 ? GREEN_DARK : t < 0.3 ? GREEN : t < 0.36 ? GREEN_DARK : t < 0.66 ? NAVY : t < 0.71 ? GREEN_DARK : t < 0.76 ? GREEN : t < 0.8 ? GREEN_DARK : NAVY; };
  for (let i = 0; i < count; i++) {
    const z0 = north + i * pleat, z1 = z0 + pleat, x = WEST - 0.33, deep = 0.045, zm = (z0 + z1) / 2;
    w.add(m.paint, quads([[[x, PIT, zm], [x + deep, PIT, z0], [x + deep, BAND, z0], [x, BAND, zm]], [[x + deep, PIT, z1], [x, PIT, zm], [x, BAND, zm], [x + deep, BAND, z1]]]), stripe(zm));
  }
  w.add(m.paint, slab(WEST - 0.4, WEST - 0.15, BAND - 0.12, BAND, north, south), RED);

  // ---- The big V behind the stage: white, dark blue, red and yellow wall elements
  const vx0 = CURTAIN.x1 + 0.4, vx1 = CURTAIN.x2 - 0.45, vz = NORTH - 0.3, top = BAND - 0.02, c = (vx0 + vx1) / 2, s = 0.62;
  const layer = (points: [number, number][], n: number) => frontal(points, vz, vz + 0.02 + n * 0.004, 0);
  w.add(m.paint, layer([[vx0, STAGE], [vx1, STAGE], [vx1, top], [vx0, top]], 0), '#ded9cd');
  w.add(m.paint, layer([[c - 2.35, top], [c, STAGE + 0.9], [c + 2.35, top]], 1), YELLOW);
  w.add(m.paint, layer([[c - 3.1, top], [c - 2.1, top], [c, STAGE + 1.15], [c, STAGE + 0.05]], 2), NAVY); w.add(m.paint, layer([[c + 3.1, top], [c + 2.1, top], [c, STAGE + 1.15], [c, STAGE + 0.05]], 2), RED);
  w.add(m.paint, layer([[c - s, STAGE], [c, STAGE], [c, top], [c - s, top]], 3), NAVY); w.add(m.paint, layer([[c, STAGE], [c + s, STAGE], [c + s, top], [c, top]], 3), RED);
  for (let i = 0; i <= 5; i++) { const x = vx0 + ((vx1 - vx0) * i) / 5; w.add(m.dull, slab(x - 0.012, x + 0.012, STAGE, top, vz, vz + 0.05), '#141414'); }

  // ---- Curtains on a red beam in front of the parapet
  w.add(m.paint, [slab(CURTAIN.x0 - 0.35, CURTAIN.x3 + 0.35, BAND - 0.16, BAND + 0.04, CURTAIN.z - 0.07, CURTAIN.z + 0.09)], RED);
  for (let x = CURTAIN.x0 - 0.25; x < CURTAIN.x3 + 0.4; x += 2.82) w.add(m.paint, slab(x - 0.05, x + 0.05, BAND - 0.1, BAND + 0.02, NORTH, CURTAIN.z), RED);
  w.add(m.velvet, cloth(CURTAIN.x1 - CURTAIN.x0, STAGE + 0.03, BAND - 0.1, 17, 0.085, (CURTAIN.x0 + CURTAIN.x1) / 2, CURTAIN.z), '#7a0a11');
  w.add(m.velvet, cloth(CURTAIN.x3 - CURTAIN.x2, STAGE + 0.03, BAND - 0.1, 9, 0.085, (CURTAIN.x2 + CURTAIN.x3) / 2, CURTAIN.z), '#202024');
  // Spotlights hang on the beam
  for (const x of [-7, -4.4, -0.9, 1.4, 3.8, 6.6]) w.add(m.gloss, [rod(0.09, 0.24, 0, 0, 0, 12, 0.075).rotateX(0.7).translate(x, BAND - 0.42, CURTAIN.z + 0.16), slab(x - 0.012, x + 0.012, BAND - 0.3, BAND - 0.1, CURTAIN.z + 0.04, CURTAIN.z + 0.07)], BLACK);

  // ---- Ceiling with skylights over the open hall
  const holes: [number, number][] = [], size = 2.2;
  for (let i = 0; i < 6; i++) for (let k = 0; k < 7; k++) holes.push([-9.5 + i * 3.8, -8.9 + k * 3.4]);
  const sheet = new THREE.Shape([[WEST - 0.15, NORTH - 0.15], [EAST + 0.15, NORTH - 0.15], [EAST + 0.15, HALF.z + 0.35], [WEST - 0.15, HALF.z + 0.35]].map(([x, z]) => new THREE.Vector2(x, z)));
  for (const [x, z] of holes) sheet.holes.push(new THREE.Path([[-1, -1], [-1, 1], [1, 1], [1, -1]].map(([a, b]) => new THREE.Vector2(x + (a * size) / 2, z + (b * size) / 2))));
  w.add(m.ceiling, metric(new THREE.ShapeGeometry(sheet).rotateX(Math.PI / 2).translate(0, ROOF, 0), TILE), '#fff');
  for (const [x, z] of holes) {
    const h = size / 2, o = h - 0.12, y = ROOF, t = ROOF + 0.75;
    const wall = quads([[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]].map(([ax, az, bx, bz]): Quad => [[x + ax * h, y, z + az * h], [x + bx * h, y, z + bz * h], [x + bx * o, t, z + bz * o], [x + ax * o, t, z + az * o]]));
    w.add(m.glow, shade(wall, (_x, py) => (py > y + 0.1 ? 1.9 : 1.05)), '#eef1f2', false);
    w.add(m.glow, plate(o * 2, o * 2, 0, 0, 0).rotateX(Math.PI / 2).translate(x, t, z), new THREE.Color(6, 6.6, 7.4), false);
    w.add(m.glow, [slab(x - 0.02, x + 0.02, t - 0.06, t - 0.01, z - o, z + o), slab(x - o, x + o, t - 0.06, t - 0.01, z - 0.02, z + 0.02)], '#b9c0c4', false);
  }
  // Rows of lamps between them, sprinkler pipes below
  for (let i = 0; i < 7; i++) {
    const x = -11.4 + i * 3.8;
    w.add(m.dull, slab(x - 0.06, x + 0.06, ROOF - 0.06, ROOF, NORTH + 0.3, HALF.z - 0.2), '#d9d7d0', false);
    for (let z = NORTH + 0.95; z < HALF.z - 0.7; z += 1.27) { w.add(m.glow, rod(0.024, 1.16, 0, -0.58, 0, 6).rotateX(Math.PI / 2).translate(x, ROOF - 0.11, z), new THREE.Color(2.5, 2.4, 2.15), false); w.add(m.dull, slab(x - 0.035, x + 0.035, ROOF - 0.15, ROOF - 0.05, z + 0.59, z + 0.68), '#4a4a4a', false); }
  }
  const drop = ROOF - 0.42;
  w.add(m.paint, pipe([[WEST + 0.2, drop, -10.6], [WEST + 0.2, drop, 13.6]], 0.045), '#8e1f1c', false);
  for (const z of [-7.2, -0.4, 6.4, 13.2]) {
    w.add(m.paint, pipe([[WEST + 0.2, drop, z], [EAST - 0.4, drop, z]], 0.035), '#8e1f1c', false);
    for (const [i, x] of [-7.6, 0, 7.6].entries()) w.add(m.paint, pipe([[x + 0.4, drop, z], [x + 0.4, drop, z + (i % 2 ? 0.9 : -0.9)], [x + 0.4, ROOF, z + (i % 2 ? 0.9 : -0.9)]], 0.022, 6), '#8e1f1c', false);
  }
  // Coffers over the galleries
  const coffers = (x0: number, x1: number, z0: number, z1: number, nx: number, nz: number) => {
    const a = (x1 - x0) / nx, b = (z1 - z0) / nz, rib = 0.13, deep = 0.42, slope = 0.1, flat: Quad[] = [], inner: Quad[] = [], lamp: Quad[] = [];
    for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) {
      const [l, r, n, f] = [x0 + i * a, x0 + (i + 1) * a, z0 + k * b, z0 + (k + 1) * b], y = SOFFIT, t = y + deep, [l1, r1, n1, f1] = [l + rib, r - rib, n + rib, f - rib], [l2, r2, n2, f2] = [l1 + slope, r1 - slope, n1 + slope, f1 - slope];
      flat.push([[l, y, n], [r, y, n], [r1, y, n1], [l1, y, n1]], [[r, y, n], [r, y, f], [r1, y, f1], [r1, y, n1]], [[r, y, f], [l, y, f], [l1, y, f1], [r1, y, f1]], [[l, y, f], [l, y, n], [l1, y, n1], [l1, y, f1]]);
      inner.push([[l1, y, n1], [r1, y, n1], [r2, t, n2], [l2, t, n2]], [[r1, y, n1], [r1, y, f1], [r2, t, f2], [r2, t, n2]], [[r1, y, f1], [l1, y, f1], [l2, t, f2], [r2, t, f2]], [[l1, y, f1], [l1, y, n1], [l2, t, n2], [l2, t, f2]]);
      ((i + k * 2) % 3 === 0 ? lamp : inner).push([[l2, t, n2], [r2, t, n2], [r2, t, f2], [l2, t, f2]]);
    }
    w.add(m.ceiling, metric(quads(flat), TILE), '#fff'); w.add(m.ceiling, metric(quads(inner), TILE), '#d2d0ca'); w.add(m.glow, quads(lamp), new THREE.Color(1.9, 1.85, 1.7));
  };
  coffers(-HALF.x, HALF.x, -HALF.z, NORTH - 0.15, 24, 3); coffers(-HALF.x, WEST - 0.15, NORTH - 0.15, HALF.z + 0.3, 3, 18); coffers(EAST + 0.15, HALF.x, NORTH - 0.15, HALF.z + 0.3, 3, 18);

  // ---- Outer walls. Red band with the numbers above the doors, as it is today
  const wall = (l: number, x: number, z: number, yaw: number) => {
    w.add(m.dull, plate(l, 5.25 - DECK, x, (5.25 + DECK) / 2, z, yaw), WHITE);
    w.add(m.dull, plate(l, SOFFIT + 0.45 - 5.25, x, (SOFFIT + 0.45 + 5.25) / 2, z, yaw), RED);
  };
  wall(HALF.x * 2, 0, -HALF.z, 0); wall(HALF.z * 2, HALF.x, 0, -Math.PI / 2); wall(HALF.z * 2, -HALF.x, 0, Math.PI / 2);
  wall(HALF.x - EAST + 0.2, (HALF.x + EAST) / 2, HALF.z, Math.PI); wall(HALF.x + NOOK + 0.1, (NOOK - HALF.x) / 2, HALF.z, Math.PI);
  for (const [l, x, z, yaw] of [[HALF.x * 2, 0, -HALF.z + 0.02, 0], [HALF.z * 2, HALF.x - 0.02, 0, 1], [HALF.z * 2, -HALF.x + 0.02, 0, 1]]) w.add(m.dull, yaw ? slab(x - 0.02, x + 0.02, DECK, DECK + 0.12, z - l / 2, z + l / 2) : slab(x - l / 2, x + l / 2, DECK, DECK + 0.12, z - 0.02, z + 0.02), '#3a3b3e', false);
  // Below the galleries, set back a little
  w.add(m.dull, plate(HALF.z + 0.3 - FLIGHT_FOOT, BAND, EAST + 0.35, BAND / 2, (HALF.z + 0.3 + FLIGHT_FOOT) / 2, -Math.PI / 2), WHITE);
  w.add(m.dull, slab(EAST + 0.1, EAST + 0.4, BAND, BAND + 0.05, FLIGHT_FOOT, HALF.z + 0.3), '#77736b');
  w.add(m.dull, plate(EAST - NOOK + 0.5, BAND + 0.05, (EAST + NOOK) / 2, BAND / 2, HALF.z + 0.3, Math.PI), WHITE);
  w.add(m.dull, slab(NOOK, EAST + 0.3, 0, 0.12, HALF.z + 0.27, HALF.z + 0.3), '#3a3b3e', false);
  // Window band of the reading room above the entrance
  concrete(plate(EAST - NOOK, ROOF - SOFFIT + 0.05, (EAST + NOOK) / 2, (ROOF + SOFFIT) / 2, HALF.z + 0.1, Math.PI), beam);
  for (let x = NOOK; x < EAST + 0.1; x += (EAST - NOOK) / 18) w.add(m.gloss, slab(x - 0.035, x + 0.035, RAIL, SOFFIT, HALF.z + 0.08, HALF.z + 0.2), '#1b1d20', false);
  for (const y of [RAIL + 0.04, 5.55, SOFFIT - 0.02]) w.add(m.gloss, slab(NOOK, EAST, y - 0.035, y + 0.035, HALF.z + 0.08, HALF.z + 0.2), '#1b1d20', false);

  // ---- Red handrails
  const rail = (points: [number, number, number][]) => {
    w.add(m.gloss, pipe(points, 0.036), RED);
    points.slice(1).forEach((b, i) => { const a = points[i], l = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.round(l / 2.2)); for (let k = 0; k <= n; k++) { const t = Math.min(0.97, Math.max(0.03, k / n)); w.add(m.gloss, rod(0.014, 0.16, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 0.16, a[2] + (b[2] - a[2]) * t, 6), RED, false); } });
  };
  rail([[WEST - 0.06, RAIL + 0.13, LIBRARY_END - 0.1], [WEST - 0.06, RAIL + 0.13, NORTH - 0.06], [FLIGHT - 0.1, RAIL + 0.13, NORTH - 0.06]]);
  rail([[EAST + 0.06, RAIL + 0.13, NORTH + 0.1], [EAST + 0.06, RAIL + 0.13, HALF.z]]); rail([[NOOK - 0.06, RAIL + 0.13, LIBRARY_END], [NOOK - 0.06, RAIL + 0.13, HALF.z]]);
  for (const x of [NOOK + 0.24, WEST - 0.24]) w.add(m.gloss, pipe([[x, 0.88, STAIR_W_FOOT - 0.1], [x, DECK + 0.88, LIBRARY_END + 0.2]], 0.03), RED);
  for (const x of [FLIGHT + 0.19, EAST - 0.24]) { w.add(m.gloss, pipe([[x, 0.92, FLIGHT_FOOT - 0.2], [x, LANDING + 0.9, DRUM.to]], 0.03), RED); w.add(m.gloss, pipe([[x, LANDING + 0.92, DRUM.from], [x, DECK + 0.88, NORTH + 0.3]], 0.03), RED); }
  w.add(m.gloss, pipe(half(DRUM.r - 0.36).map(([x, z]): [number, number, number] => [x, LANDING + 0.9, z]), 0.03), RED);
  // Black railing with blue panels beside the steps to the stage
  for (const x of [STAGE_WEST - 0.12]) {
    const y = (z: number) => (z > -6.4 ? PIT : z < -8.15 ? STAGE : PIT + ((-6.4 - z) / 1.75) * (STAGE - PIT)), ends = [-5.7, -6.4, -8.15, -8.9];
    w.add(m.gloss, pipe(ends.map((z): [number, number, number] => [x, y(z) + 0.98, z]), 0.036), RED);
    for (const z of ends) w.add(m.gloss, rod(0.024, 0.98, x, y(z), z, 8), BLACK);
    ends.slice(1).forEach((b, i) => w.add(m.gloss, sideways([[ends[i] - 0.05, y(ends[i]) + 0.12], [b + 0.05, y(b) + 0.12], [b + 0.05, y(b) + 0.84], [ends[i] - 0.05, y(ends[i]) + 0.84]], x - 0.01, x + 0.01, 0), NAVY));
  }
  if (away(0, SEATS.s) !== 0) throw new Error('plan and steps do not fit');
}
