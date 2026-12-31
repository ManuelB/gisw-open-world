import type { Point, ZoneId } from '../kit';
import osm from '../osm.json';
import { grow, miters, shift } from './mold';

export interface Way { id: number; kind: string; name?: string; sport?: string; surface?: string; highway?: string; levels?: number; points: Point[] }
export const PLAN = osm.plan as unknown as Way[];
export const TREES = osm.trees as Point[];
export const closed = (way: Way) => way.points[0]!.join() === way.points.at(-1)!.join();
export const ring = (way: Way): Point[] => (closed(way) ? way.points.slice(0, -1) : way.points);
/** Corners in the order that makes the outside of the walls visible */
export function outward(points: Point[]): Point[] {
  const area = points.reduce((sum, [x, z], i) => { const [u, v] = points[(i + 1) % points.length]!; return sum + x * v - u * z; }, 0);
  return area > 0 ? [...points].reverse() : points;
}
const way = (id: number) => outward(ring(PLAN.find((w) => w.id === id)!));

// ---------------------------------------------------------------- Heights
// Metres above the drive in front of the main entrance. The school stands on a slope: seen from the Greentop the main building has one storey, from the west three.
export const PLAZA_Y = 1.8, WEST_Y = -3.8, LEVEL0 = -3.45, LEVEL1 = -0.4, LEVEL2 = 3, ROOF_HIGH = 8.7, ROOF_LOW = 6.7, PITCH_Y = -5, COURT_Y = -1.2, YARD_Y = -0.95;

// ---------------------------------------------------------------- Buildings. OpenStreetMap has the edges of the roofs, the walls stand further in.
export const IDS = { UPPER: 1549002133, ELEMENTARY: 689792012, KINDERGARTEN: 689793497, SCIENCE: 689792014, GYM: 1548718124, SMALL_GYM: 1548740494, POOL: 1548740495, PLANT: 1548997903, HUT: 1554354189, NEIGHBOUR: 1197370491 };
/** Western part of the main building with three storeys */
export const HIGH: Point[] = outward([[-123.8, -74.9], [-84.3, -84.1], [-71.2, -19.6], [-110.6, -11.4], [-116.3, -39.9], [-118.2, -47.9]]);
/** Its eastern part, one storey next to the Greentop */
export const LOW: Point[] = outward([[-84.3, -84.1], [-61.6, -88.2], [-59.7, -80.5], [-50.5, -32.4], [-49.1, -27.6], [-72.8, -22.9]]);
export const UPPER_ROOF: Point[] = outward([[-123.8, -74.9], [-84.3, -84.1], [-61.6, -88.2], [-59.7, -80.5], [-50.5, -32.4], [-49.1, -27.6], [-72.3, -22.9], [-71.2, -19.6], [-110.6, -11.4], [-116.3, -39.9], [-118.2, -47.9]]);
export const UPPER_WALL = grow(UPPER_ROOF, -2);
export const SCIENCE = way(IDS.SCIENCE), SCIENCE_WALL = grow(SCIENCE, -1.3), GYM = way(IDS.GYM), GYM_WALL = grow(GYM, -0.8), ELEMENTARY = way(IDS.ELEMENTARY), PLANT = way(IDS.PLANT), NEIGHBOUR = way(IDS.NEIGHBOUR);
/** Small gym and swimming pool are one long hall above the football pitch */
export const HALL = outward([[-106.5, -117.4], [-92.6, -121.1], [-88.7, -103.3], [-84.9, -86.5], [-99.4, -83], [-103, -100.5]]);
export const KIGA_ROOF = outward([[-45, -9.3], [-60.1, -6.3], [-61.3, -12.1], [-69.3, -10.6], [-63.9, 20.2], [-40.2, 15.5]]), KIGA_WALL = grow(KIGA_ROOF, -1.1);
/** Kindergarten with its playground on the terrace */
export const KIGA_TERRACE = way(IDS.KINDERGARTEN).flatMap((p): Point[] => {
  // In the map it reaches to the edge of the roof. Here it ends at the walls.
  const inner: [number, number, ...Point[]][] = [[-40.2, 15.5, [-42.2, 13.9]], [-45, -9.3, [-46.3, -7.4]], [-57.1, -6.9, [-57.4, -5.2]], [-60.1, -6.3, [-61.6, -4.4]], [-61.3, -12.1, [-62.7, -9.8]], [-69.3, -10.6, [-68, -9], [-69.3, -10.5]]];
  const hit = inner.find(([x, z]) => Math.hypot(p[0] - x, p[1] - z) < 0.5);
  return hit ? (hit.slice(2) as Point[]) : [p];
});

// ---------------------------------------------------------------- Built ground
/** `below`: height that the land keeps under, if it differs from the surface */
export interface Platform { ring: Point[]; y: (x: number, z: number) => number; below?: (x: number, z: number) => number; bare?: boolean }
export interface Stairs { x: number; z: number; dx: number; dz: number; width: number; run: number; top: number; bottom: number; lip?: number; rest?: number }
/** Straight stairs. x, z: middle of the upper edge; dx, dz: direction downhill; lip: paved length before the first step; rest: length of a landing in the middle */
export const STAIRS: Record<'entrance' | 'deck' | 'passage' | 'north' | 'kiga' | 'terrace', Stairs> = {
  entrance: { x: -52.9, z: -24.7, dx: 0.978, dz: -0.207, width: 4.6, run: 4.2, top: PLAZA_Y, bottom: 0.2 },
  deck: { x: -102.6, z: -84.2, dx: -0.996, dz: 0.09, width: 2.4, run: 8.4, top: LEVEL1, bottom: -3.3, lip: 0.55, rest: 1.5 },
  passage: { x: -83.6, z: -85.4, dx: -0.98, dz: 0.2, width: 2.6, run: 2.4, top: PLAZA_Y, bottom: 0.9 },
  north: { x: -90.3, z: -124.3, dx: -0.972, dz: 0.235, width: 3.2, run: 2.6, top: PLAZA_Y, bottom: 0.8 },
  kiga: { x: -46.83, z: -13.53, dx: -0.981, dz: 0.193, width: 2.4, run: 6.4, top: 0.1, bottom: YARD_Y }, // long and flat along the wall of the square, as in the aerial picture
  terrace: { x: -83.2, z: -0.6, dx: -0.8, dz: -0.6, width: 2, run: 4.4, top: COURT_Y, bottom: -3, lip: 1.5 },
};
export const steps = (s: Stairs) => Math.max(1, Math.round((s.top - s.bottom) / 0.165));
export const lipOf = (s: Stairs) => s.lip ?? 0.3;
export const stairRing = (s: Stairs): Point[] => { const { x, z, dx, dz, run } = s, w = s.width / 2, l = -lipOf(s), at = (u: number, t: number): Point => [x + dz * u + dx * t, z - dx * u + dz * t]; return outward([at(-w, l), at(w, l), at(w, run), at(-w, run)]); };
/** Where step `i` starts. A landing (`rest`) makes the step in the middle deeper. */
export const treadStart = (s: Stairs, i: number): number => { const n = steps(s), rest = s.rest ?? 0; return (i * (s.run - rest)) / n + (i > Math.floor(n / 2) ? rest : 0); };
const treadAt = (s: Stairs, d: number): number => { const n = steps(s), rest = s.rest ?? 0, deep = (s.run - rest) / n, h = Math.floor(n / 2); return d < (h + 1) * deep ? Math.floor(d / deep + 1e-6) : Math.max(h, Math.floor((d - rest) / deep + 1e-6)); };
const stairY = (s: Stairs, first = 0) => { const n = steps(s), rise = (s.top - s.bottom) / n; return (x: number, z: number) => s.top - Math.min(n - 1, Math.max(0, first + treadAt(s, (x - s.x) * s.dx + (z - s.z) * s.dz))) * rise; };

/** Square in front of the main entrance, up the wide stairs */
export const PLAZA: Point[] = outward([[-71.2, -19.6], [-69.3, -10.6], [-61.3, -12.1], [-47.1, -14.9], [-48.4, -23.2], [-52.4, -22.45], [-53.4, -26.95], [-50, -27.6], [-50.4, -29.4], [-52.2, -30.2], [-75.4, -25.5], [-74.2, -21], [-73.7, -19.1]]);
/** Ramp between the two brick walls below the Greentop */
export const RAMP: Point[] = [[-50.2, -28.5], [-46.6, -29.5], [-22, -34.8]];
const rampLine = (x: number, z: number) => { const s = ((x + 50.2) * 28.2 + (z + 28.5) * -6.3) / (28.2 * 28.2 + 6.3 * 6.3); return PLAZA_Y + (0.02 - PLAZA_Y) * Math.min(1, Math.max(0, s)); };

/** Edge of the low building at the football pitch. Its roof is a lawn that people can walk on. */
export const PITCH_FRONT: Point[] = [[-119.8, -139.2], [-124.2, -131.8], [-113.5, -125], [-111.3, -123.4], [-110.2, -121.6], [-103, -88.5], [-102.5, -85.5]];
/** Railing above the pitch, from the lawn on the roof to the deck stairs */
export const DECK_EDGE: Point[] = [[-119.8, -139.2], [-124.2, -131.8], [-111.3, -123.4], [-110.2, -121.6], [-103, -88.5], [-102.5, -85.5]];
/** The paved edge follows the lawn, which falls a little towards the north-west */
const clamp = (v: number) => Math.min(1, Math.max(0, v));
export const deckY = (_x: number, z: number): number => LEVEL1 - 0.42 * clamp((-123.4 - z) / 7.4);
/**
 * Two concrete stair towers in the west, after the aerial picture and photos from 1975: every storey has a flight that leads away from the building,
 * half a circle at half height and a flight back to the balcony. The towers mirror each other: `up` is the side of the flight that reaches the balcony.
 */
export const TOWERS: { x: number; z: number; sx: number; sz: number; up: 1 | -1 }[] = [{ x: -120.46, z: -58.8, sx: 0.203, sz: 0.979, up: -1 }, { x: -114.32, z: -30, sx: 0.196, sz: 0.981, up: 1 }];
/** Length of a flight, half of the wall between the flights, outer edge of the steps, thickness of the outer wall, free space in front of the first step */
export const TOWER = { arm: 3.4, spine: 0.3, out: 1.95, wall: 0.2, foot: 1.35, base: LEVEL0 + 0.1, n: 9 };
/** Point on a tower: `a` along the balcony to the side of the upper flight, `b` away from the building */
export const towerPoint = (i: number, a: number, b: number): Point => { const t = TOWERS[i]!, s = a * t.up; return [t.x + t.sx * s - t.sz * b, t.z + t.sz * s + t.sx * b]; };
const towerY = (i: number) => (x: number, z: number): number => {
  const t = TOWERS[i]!, { arm, foot, base, n } = TOWER, px = x - t.x, pz = z - t.z, a = (px * t.sx + pz * t.sz) * t.up, b = pz * t.sx - px * t.sz, rise = (LEVEL1 - base) / 2 / n;
  if (b >= arm) return base + rise * n;
  const k = a > 0 ? n + Math.floor(((arm - b) / arm) * n) + 1 : Math.floor(((b - foot) / (arm - foot)) * n) + 1;
  return base + rise * Math.min(2 * n, Math.max(0, k));
};
/** The half circle at the end of a tower, from the lower flight to the upper one */
export const towerArc = (i: number, r: number, n = 12): Point[] => Array.from({ length: n + 1 }, (_, k) => { const w = (Math.PI * k) / n; return towerPoint(i, -Math.cos(w) * r, TOWER.arm + Math.sin(w) * r); });
/** Paved ground between the towers: two long flat steps from the path up to the doors */
export const BANKS: { ring: Point[]; y: number }[] = [[3.1, LEVEL0 - 0.05], [1.75, TOWER.base]].map(([b, y]) => ({ ring: outward([towerPoint(0, -0.2, -2), towerPoint(0, -0.2, b!), towerPoint(1, -0.2, b!), towerPoint(1, -0.2, -2)]), y: y! }));

/** Balcony on the first floor: from the corner in the south-west to the deck above the pitch */
export const BALCONY: Point[] = [[-110.6, -11.4], [-116.3, -39.9], [-118.2, -47.9], [-123.8, -74.9], [-96.9, -81.17]];
/** So far the northern balcony is open to the landing, measured from its eastern end */
export const BALCONY_OPEN = 17.8;
const balconyRing: Point[] = outward([...BALCONY, ...shift(BALCONY, 2.1).reverse()]);

/** Sunken yard in front of the kindergarten, between its wall and the wall of the square. The stairs lead down to it. */
export const YARD: Point[] = outward([[-46.55, -12.6], [-47.3, -14.8], [-61.4, -12], [-62.3, -10.7], [-61.1, -4.8], [-45.95, -7.8]]);

/** Climbing tower on the playground: stairs, a house, a rising bridge, a higher house and a slide in one line to the north */
export const CLIMB = { x: -143.1, base: -4.3, low: 1.4, high: 2.6, z: { stairs: -86.4, one: -88.6, bridge: -91, two: -94.2, slide: -96.6, end: -101.4 } };
const { z: cz, base: cy, low: cl, high: ch } = CLIMB, block = (w: number, a: number, b: number): Point[] => outward([[CLIMB.x - w, a], [CLIMB.x + w, a], [CLIMB.x + w, b], [CLIMB.x - w, b]]);
export const slideY = (z: number) => { const s = Math.min(1, Math.max(0, (cz.slide - z) / (cz.slide - cz.end))); return cy + 0.32 + (ch - 0.32) * (s < 0.12 ? 1 - s * 0.6 : s > 0.8 ? 0 : (1 - (s - 0.12) / 0.68) ** 1.25 * 0.928); };
const CLIMB_FLOORS: Platform[] = [
  { ring: block(0.65, cz.stairs, cz.one), y: (_x, z) => cy + cl - Math.min(6, Math.max(0, Math.floor(((z - cz.one) / (cz.stairs - cz.one)) * 7))) * 0.2 },
  { ring: block(1.2, cz.one, cz.bridge), y: () => cy + cl }, { ring: block(0.6, cz.bridge, cz.two), y: (_x, z) => cy + cl + (ch - cl) * ((cz.bridge - z) / (cz.bridge - cz.two)) },
  { ring: block(1.2, cz.two, cz.slide), y: () => cy + ch }, { ring: block(0.5, cz.slide, cz.end), y: (_x, z) => slideY(z) },
];

export const HILL = { x: -19.5, z: -142 };
/** Small paved place at the upper end of the deck stairs, between the balcony, the science building and the hall */
export const LANDING: Point[] = outward([[-102.75, -85.6], [-102.1, -82.9], [-101.35, -79.6], [-100.8, -77.2], [-99, -77.6], [-98.9, -83.1], [-99.5, -86.4]]);
export const PLATFORMS: Platform[] = [
  { ring: LANDING, y: () => LEVEL1 - 0.02 },
  { ring: PLAZA, y: () => PLAZA_Y },
  { ring: YARD, y: () => YARD_Y },
  ...BANKS.map(({ ring, y }) => ({ ring, y: () => y })),
  { ring: outward([...shift(RAMP, 0.95), ...shift(RAMP, -0.95).reverse()]), y: rampLine },
  ...Object.values(STAIRS).map((s) => ({ ring: stairRing(s), y: stairY(s), below: stairY(s, 1) })),
  { ring: KIGA_TERRACE, y: () => COURT_Y },
];
/** Places above the ground: nothing is changed below them */
export const RAISED: Platform[] = [
  { ring: outward([...DECK_EDGE, ...shift(DECK_EDGE, -1.9).reverse()]), y: deckY },
  { ring: outward([...DECK_EDGE.slice(2), ...shift(DECK_EDGE.slice(2), -3.4).reverse()]), y: deckY },
  { ring: balconyRing, y: () => LEVEL1 },
  ...[0, 1].map((i) => ({ ring: outward([towerPoint(i, 0, TOWER.foot), towerPoint(i, -TOWER.out, TOWER.foot), ...towerArc(i, TOWER.out), towerPoint(i, TOWER.out, -0.15), towerPoint(i, 0, -0.15)]), y: towerY(i) })),
  ...CLIMB_FLOORS,
];

/** Retaining walls: the ground is lower on their right side */
export const WALLS = {
  greentop: shift(RAMP, -0.95) as Point[],
  parking: [[4, 5], [-4.5, 5.6], [-36.3, 11.8]].reverse() as Point[],
  path: [[-36.3, 11.8], [-29.6, 44.5]].reverse() as Point[],
  pitch: shift(PITCH_FRONT, -0.35), // a little behind the glass, so that no grass sticks out
  north: [[-89.93, -122.75], [-92.55, -121.15]] as Point[], // between the northern stairs and the hall
  yard: [[-46.45, -12.15], [-45.87, -8.01]] as Point[],
  gap: [[-102.1, -82.9], [-101.4, -79.6], [-100.85, -77.2]] as Point[],
};
/** Ground that lidar cannot see because a building stands on it: [polygon, points with their height] */
export const PATCHES: [Point[], [number, number, number][]][] = [
  // Along the north wall of the hall
  [[[-111, -124], [-108.4, -115], [-92.5, -121], [-89.9, -122.7], [-92.6, -124.3]], [[-109, -122, -0.42], [-105, -121.5, -0.38], [-101.5, -122.5, 0], [-97.5, -123.2, 0.4], [-94, -124, 0.8], [-91.5, -122, 0.8]]],
  // On the other side of the small wall next to the northern stairs
  [[[-92.5, -121], [-89.9, -122.7], [-87.6, -121], [-89.6, -111.5], [-90.6, -111.5]], [[-89.5, -121, PLAZA_Y], [-89.5, -112, PLAZA_Y]]],
  [[[-111, -124.4], [-102.4, -84], [-101.4, -79.4], [-98, -80.6], [-99.4, -83], [-103, -100.5], [-106.5, -117.4], [-105.6, -121.2]], [[-105, -100, LEVEL1]]],
  [[[-98.2, -80.6], [-99.4, -83], [-84.9, -86.5], [-84.3, -84.1], [-86.3, -83.2]], [[-99, -82, LEVEL1], [-93, -83.4, 0.2], [-86, -85, 0.9]]],
  [[[-124.6, -132], [-113.7, -125.2], [-111, -124.4], [-105.6, -121.2], [-93, -124.9], [-91.7, -127.8], [-95.8, -127.1], [-97.6, -135.2], [-103.8, -136.8], [-116.2, -145.1], [-120, -139.4]], [[-124, -131.8, -0.9], [-111, -123.6, LEVEL1], [-106, -121.5, LEVEL1], [-99, -123.2, 0.3], [-93, -125.4, 0.8], [-91.9, -127.8, 1.6], [-97, -134, -0.3], [-104, -136, -0.7], [-116, -144.5, -1.5]]],
  [[[-138, -118.6], [-111.6, -124], [-103.6, -86.4], [-128.6, -82.6], [-132.4, -86.6]], [[-118, -104, PITCH_Y]]],
];

// ---------------------------------------------------------------- Places
/** Several players can stand in it together. A quest needs it. */
/** Where the griffin of the quests stands */
export const MASCOT = { x: -46.6, z: -18.6, yaw: 0.9 };
export const CIRCLE = { x: -36.5, z: -61.5, r: 3 };
export interface Door { to: ZoneId; x: number; z: number; yaw: number; y: number; color: string }
const facing = (a: Point, b: Point, share = 0.5): { x: number; z: number; yaw: number } => { const [m] = miters([a, b], false); return { x: a[0] + (b[0] - a[0]) * share, z: a[1] + (b[1] - a[1]) * share, yaw: Math.atan2(m![0], m![1]) }; };
export const DOORS: Door[] = [
  { to: 'kiga', ...facing([-45.87, -8.01], [-60.96, -5.01], 0.757), y: YARD_Y, color: '#2f6f78' },
  { to: 'grund', ...facing([-133.6, -36.8], [-129.7, -42.6]), y: WEST_Y, color: '#c8402f' },
  { to: 'aula', ...facing([-73.4, -24.85], [-51.6, -29.1], 0.25), y: PLAZA_Y, color: '#e0762a' }, // main entrance. The upper school has its door inside, in the assembly hall.
  { to: 'gym', ...facing([-78.2, -91.5], [-64, -94.3]), y: PLAZA_Y, color: '#1d5fa8' },
];
