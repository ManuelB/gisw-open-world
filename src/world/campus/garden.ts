import { seeded } from '../../games/questions';
import { inside, type Point } from '../kit';
import { area, nearest } from './mold';
import { closed, DOORS, ELEMENTARY, GYM_WALL, HALL, HILL, KIGA_TERRACE, KIGA_WALL, NEIGHBOUR, PLAN, PLANT, PLATFORMS, RAISED, ring, SCIENCE, TREES, UPPER_ROOF } from './plan';
import type { Relief } from './relief';
import { SPECIES, type Kind, type Tree } from './trees';

const at = (kind: Kind, size: number, ...list: Point[]) => list.map(([x, z]) => ({ kind, size, x, z }));
/** Trees that everybody at school knows, from the aerial picture */
const KNOWN = [
  ...at('ginkgo', 1, [-118.5, -27], [-117.3, -21], [-116.1, -15], [-114.9, -9], [-113.7, -3.5], [-107.4, -6.6], [-104.6, 1]), ...at('ginkgo', 0.86, [-121.6, -44.6], [-124.8, -56.5]),
  ...at('oak', 0.95, [-138, -70], [-136, -62], [-130, -72]), ...at('oak', 0.72, [-133, -29.6], [-130.6, -19.6], [-126, -11.6]), ...at('birch', 0.9, [-137.6, -26], [-136.4, -24.6], [-128.4, -64.4]),
  ...at('linden', 0.72, [-138.6, -114], [-137.4, -108.8], [-136.2, -103.6], [-135.2, -98.4], [-134.1, -93.4], [-132.9, -88.3]), ...at('linden', 1, [-156, -99.5], [-143, -82.4], [-139.8, -80], [-153.4, -88], [-157, -66], [-128, -131], [-132, -128], [-122.6, -137.4]),
  ...at('maple', 0.95, [-65, -119.4], [-63.8, -111.5]), ...at('locust', 0.95, [-62.8, -104.6], [-61.8, -97.6]), ...at('locust', 0.9, [-44, -85], [-39.6, -86], [-34, -89.4], [-29.6, -90.4]),
  ...at('conifer', 1, [-28, -78], [-22, -72.6], [-14.4, -81]), ...at('magnolia', 1.05, [-24.8, -63.6], [-22.6, -57.4]), ...at('maple', 0.9, [-20, -66], [-21.4, -49.6]),
  ...at('oak', 1.12, [-19, -42.6], [8, -46.4], [13.4, -64.4]), ...at('linden', 0.8, [-30.4, -13], [8.6, -19.4]), ...at('oak', 0.8, [8.4, -108.4], [9.4, -99.4]),
  ...at('maple', 1.02, [-114.6, 15.8], [-105.4, 15], [-107, 66], [-94.6, 70.6]), ...at('maple', 0.85, [-111.4, 24], [-109.6, 34], [-107.8, 44], [-106.1, 54]), ...at('maple', 1, [-82, 78.6], [-120.6, 40], [-118.4, 54]),
  ...at('oak', 0.75, [-78.4, 52], [-71, 53], [-63, 51.4]), ...at('linden', 0.8, [-55, 49.6], [-45, 48.4], [-35, 40.4], [-33.6, 30]),
  ...at('locust', 0.8, [-69, 25.4], [-46.4, 24.6], [-52.6, 35]), ...at('maple', 0.8, [-88.6, 9], [-87.6, 14.4], [-85, 24.4]), ...at('maple', 0.9, [-79, 72.4], [-67, 71.6], [-53, 67.8], [-40, 66]),
  ...at('conifer', 1.1, [40, -52], [46.4, -28.6], [51, -53]), ...at('oak', 1, [-9, -130.6], [-31, -150]), ...at('birch', 1, [-23.4, -80.8], [-17.6, -76.6]), ...at('ginkgo', 0.9, [-79.4, -128.4], [-74, -129.6]),
];
/** Trees of the campus and the woods around it */
export function plantTrees(R: Relief): Tree[] {
  const r = seeded(19), trees: Tree[] = [], pick = <T>(list: readonly T[]): T => list[Math.floor(r() * list.length)]!;
  const add = (x: number, z: number, kind: Kind, size: number) => trees.push({ x, z, y: R.land(x, z) - 0.08, kind, size: size * (0.92 + r() * 0.16), yaw: r() * 6.283, tint: pick(SPECIES[kind].tints) });
  for (const [x, z] of TREES) add(x, z, 'locust', 0.86);
  for (const { x, z, kind, size } of KNOWN) add(x, z, kind, size);
  const woods = [...PLAN.filter((w) => w.kind === 'wood').map(ring), [[14, -34], [38, -40], [62, -44], [112, -40], [112, 12], [84, 6], [60, 20], [44, 34], [30, 88], [6, 88], [4, 22], [16, 6]] as Point[], [[-30, 62], [-4, 40], [4, 88], [-30, 90]] as Point[]].map((p) => area(p));
  const open = [...PLAN.filter((w) => closed(w) && !['wood', 'school', 'scrub'].includes(w.kind)).map((w) => area(ring(w), 1.6)), ...[UPPER_ROOF, SCIENCE, GYM_WALL, HALL, ELEMENTARY, KIGA_TERRACE, KIGA_WALL, PLANT, NEIGHBOUR].map((p) => area(p, 2.2)), ...[...PLATFORMS, ...RAISED].map((p) => area(p.ring, 1.5)), area([[-38, -36], [-23, -40], [12, -42], [40, -47], [42, -36], [18, -14], [12, 6], [-36, 16], [-48, 8]])];
  const lines = PLAN.filter((w) => w.kind === 'road' || w.kind === 'path').map((w) => { const d = w.kind === 'road' ? 5.4 : 2.4, xs = w.points.map((p) => p[0]), zs = w.points.map((p) => p[1]), b = [Math.min(...xs) - d, Math.max(...xs) + d, Math.min(...zs) - d, Math.max(...zs) + d] as const; return (x: number, z: number) => x > b[0] && x < b[1] && z > b[2] && z < b[3] && nearest(x, z, w.points).d < d; });
  const cells = new Map<string, Point[]>(), key = (x: number, z: number) => `${Math.floor(x / 8)},${Math.floor(z / 8)}`;
  for (const t of trees) cells.set(key(t.x, t.z), [...(cells.get(key(t.x, t.z)) ?? []), [t.x, t.z]]);
  const free = (x: number, z: number, gap: number) => { const i = Math.floor(x / 8), j = Math.floor(z / 8); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const [u, v] of cells.get(`${i + a},${j + b}`) ?? []) if (Math.hypot(u - x, v - z) < gap) return false; return true; };
  const kinds: Kind[] = ['oak', 'linden', 'linden', 'maple', 'oak', 'birch', 'linden', 'conifer', 'maple'];
  const put = (x: number, z: number, kind: Kind, size: number) => { cells.set(key(x, z), [...(cells.get(key(x, z)) ?? []), [x, z]]); add(x, z, kind, size); };
  for (let i = 0; i < 9000; i++) {
    const x = -208 + r() * 340, z = -192 + r() * 310, wood = woods.some((w) => w(x, z));
    const rim = x < -168 || x > 104 || z < -176 || z > 80;
    if (!wood && !(rim && r() < 0.5)) continue;
    const gap = wood ? 5.2 : 6;
    if (!free(x, z, gap) || open.some((o) => o(x, z)) || Math.hypot(x - HILL.x, z - HILL.z) < 7 || lines.some((l) => l(x, z)) || (Math.abs(x + 20) < 4.4 && Math.abs(z + 77) < 4.4)) continue;
    const kind = pick(kinds); put(x, z, kind, kind === 'oak' ? 0.8 + r() * 0.45 : 0.85 + r() * 0.55);
  }
  // Far away: thinner and thinner up to the horizon
  for (let i = 0; i < 5200; i++) {
    const a = r() * 6.283, d = 130 + 430 * Math.sqrt(r()), x = -45 + Math.cos(a) * d, z = -50 + Math.sin(a) * d;
    if ((x > -208 && x < 132 && z > -192 && z < 118) || lines.some((l) => l(x, z)) || !free(x, z, 6.5)) continue;
    const kind = pick(kinds); put(x, z, kind, kind === 'oak' ? 0.9 + r() * 0.4 : 1 + r() * 0.5);
  }
  return trees;
}

export interface Low { x: number; y: number; z: number; yaw: number; size: number | [number, number, number]; tint: string }
export interface Beds { hedge: Low[]; bush: Low[]; reed: Low[]; flowers: Low[]; fences: Point[][] }
/** The hidden place: a clearing between hedges in the copse next to the Greentop */
export const SECRET = { x: -20, z: -77 };
export function plantBeds(R: Relief): Beds {
  const r = seeded(23), beds: Beds = { hedge: [], bush: [], reed: [], flowers: [], fences: [] }, pick = <T>(list: readonly T[]): T => list[Math.floor(r() * list.length)]!;
  const greens = ['#5f7a3a', '#6b8440', '#557036'], golds = ['#d9b45a', '#cfa64c', '#e3c878', '#c79a4a'], reds = ['#b5432c', '#a63a2c', '#c9602f', '#8f3a30'];
  const built = PLATFORMS.map((p) => area(p.ring, 0.3)), blocked = (x: number, z: number) => built.some((p) => p(x, z)) || DOORS.some((d) => Math.hypot(d.x - x, d.z - z) < 3.6);
  const hedge = (path: Point[], h = 1, solid = true, tints = greens) => {
    for (let i = 0; i < path.length - 1; i++) { const [ax, az] = path[i]!, [bx, bz] = path[i + 1]!, l = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(l)); for (let k = 0; k < n; k++) { const s = (k + 0.5) / n, x = ax + (bx - ax) * s, z = az + (bz - az) * s; beds.hedge.push({ x, z, y: R.land(x, z) - 0.05, yaw: Math.atan2(-(bz - az), bx - ax), size: [l / n, h * (0.94 + r() * 0.12), 1], tint: pick(tints) }); } }
    if (solid) beds.fences.push(path);
    // The pieces are open at their ends: a bush closes the first and the last one
    for (const [[x, z], [tx, tz]] of [[path[0]!, path[1]!], [path[path.length - 1]!, path[path.length - 2]!]] as const) { const l = Math.hypot(tx - x, tz - z) || 1, px = x + ((tx - x) / l) * 0.12, pz = z + ((tz - z) / l) * 0.12; beds.bush.push({ x: px, z: pz, y: R.land(px, pz) - 0.05, yaw: r() * 6.283, size: h * 0.92, tint: pick(tints) }); }
  };
  const row = (list: Low[], path: Point[], step: number, wide: number, size: number, tints: string[]) => { for (let i = 0; i < path.length - 1; i++) { const [ax, az] = path[i]!, [bx, bz] = path[i + 1]!, l = Math.hypot(bx - ax, bz - az); for (let u = 0; u < l; u += step) { const x = ax + ((bx - ax) * u) / l + (r() - 0.5) * wide, z = az + ((bz - az) * u) / l + (r() - 0.5) * wide; if (!blocked(x, z)) list.push({ x, z, y: R.land(x, z) - 0.03, yaw: r() * 6.283, size: size * (0.75 + r() * 0.5), tint: pick(tints) }); } } };
  // In front of the main building in the west: dark hedge, in front of it golden grass below the ginkgos
  hedge([[-119.4, -26.4], [-112.2, 4.6]], 1.05); row(beds.reed, [[-121, -26.6], [-114, 5]], 0.55, 1.1, 0.95, golds);
  hedge([[-121, -48.2], [-122.2, -53.4]], 0.95); hedge([[-123.6, -61.6], [-126, -73.4]], 0.95); row(beds.reed, [[-122.6, -47], [-124.2, -54]], 0.6, 0.9, 0.9, golds); row(beds.reed, [[-125.6, -62], [-128.4, -76]], 0.6, 0.9, 0.9, golds);
  hedge([[-108.6, -9.4], [-78, -15.8]], 0.9); row(beds.bush, [[-107, -7.6], [-80, -13.2]], 1.6, 1, 0.9, [...reds, ...greens]);
  // Hedge above the football pitch, beds next to science and gym
  row(beds.reed, [[-61.8, -122], [-57.6, -101]], 0.8, 0.9, 1.2, golds); row(beds.bush, [[-62.8, -120], [-59.6, -104]], 2.2, 0.8, 0.9, [...reds, ...greens]);
  row(beds.bush, [[-63.2, -95.6], [-68.6, -121]], 2.4, 0.4, 0.75, greens);
  // Along the edge of the Greentop and around its corners
  row(beds.bush, [[-24.6, -41.6], [-26.6, -55], [-28.8, -69]], 1.7, 1.4, 1.05, [...reds, ...greens]); row(beds.reed, [[-25.4, -43], [-27.6, -57], [-30.6, -71]], 1.9, 1, 1, golds);
  row(beds.flowers, [[-49.6, -35.4], [-25.6, -40.4]], 0.9, 0.35, 0.55, ['#d8553f', '#e6a532', '#c9506f', '#e8d9b8']); hedge([[-31, -72.6], [-46.4, -78.2]], 0.85, false);
  // Entrance, kindergarten, elementary school
  row(beds.bush, [[-46.2, -13.4], [-44.2, -10.6]], 0.9, 0.7, 0.7, greens); hedge([[-40.4, 6], [-38.6, 14]], 0.75, false); hedge([[-43, -7], [-42, -1.6]], 0.75, false);
  row(beds.flowers, [[-28.6, -17.6], [-34.6, -16], [-34.8, -11.4], [-28.4, -9.8]], 0.8, 1.4, 0.6, ['#e6a532', '#d8553f', '#c9506f', '#e8d9b8']);
  row(beds.bush, [[-129.2, -44], [-134.4, -47.4]], 1.5, 0.3, 0.8, ['#5f7a3a', '#7b3b52', '#6b8440']); row(beds.bush, [[-144.6, -54], [-143.8, -70]], 1.9, 0.5, 0.85, greens); row(beds.bush, [[-137.8, -21.6], [-134, -14.4], [-130.6, -9.6]], 1.8, 0.5, 0.8, [...greens, ...reds]);
  row(beds.reed, [[-31, 14], [-2, 8.4]], 1.4, 0.8, 0.95, golds); row(beds.reed, [[3, -21], [14, -23]], 0.9, 2, 0.9, golds);
  // Copse with the hidden clearing. The only gap in the hedge is in the east, away from the path.
  const { x, z } = SECRET, c: Point[] = Array.from({ length: 15 }, (_, i): Point => { const a = 1.95 + (i / 14) * 5.2; return [x + Math.sin(a) * 4, z + Math.cos(a) * 4]; });
  hedge(c, 1.9, true, ['#4e6b35', '#5a7439', '#486331']);
  for (const wood of PLAN.filter((w) => (w.kind === 'scrub' || w.kind === 'wood') && closed(w))) {
    const p = ring(wood), xs = p.map((q) => q[0]), zs = p.map((q) => q[1]), [x0, x1, z0, z1] = [Math.max(-185, Math.min(...xs)), Math.min(112, Math.max(...xs)), Math.max(-178, Math.min(...zs)), Math.min(92, Math.max(...zs))], n = Math.min(90, ((x1 - x0) * (z1 - z0)) / (wood.kind === 'scrub' ? 9 : 80));
    for (let i = 0; i < n; i++) { const u = x0 + r() * (x1 - x0), v = z0 + r() * (z1 - z0); if (inside(u, v, p) && !blocked(u, v) && Math.hypot(u - x, v - z) > 5) beds.bush.push({ x: u, z: v, y: R.land(u, v) - 0.05, yaw: r() * 6.283, size: 0.8 + r() * 0.8, tint: pick([...greens, ...greens, ...reds, ...golds]) }); }
  }
  return beds;
}
