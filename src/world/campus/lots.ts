import type { Point } from '../kit';

/**
 * Car parks after the aerial pictures of the State of Maryland (leaf-off, six inches per pixel): bays, islands, paths, arrows and crossings.
 * Metres of the game, x east, z south.
 */
export interface Row { /** Line at the front of the cars */ a: Point; b: Point; bays: number; depth: number; /** Side on which the bays are, seen from a to b: 1 = right */ side: 1 | -1; /** Bays with a car, as in the picture */ cars: number[] }
export const ROWS: Row[] = [
  // Drive in front of the main building
  { a: [-25.7, -11.6], b: [6.1, -18.3], bays: 12, depth: 5.5, side: 1, cars: [1, 2, 3, 4, 6, 7, 9, 10, 11] },
  { a: [-18.8, -14.1], b: [10.3, -20.2], bays: 11, depth: 5.4, side: -1, cars: [0, 3, 4, 5, 6, 8, 9, 10] },
  // Big car park in the south-west
  { a: [-115.2, 19.4], b: [-107, 62.5], bays: 16, depth: 5, side: 1, cars: [0, 2, 3, 4, 6, 7, 9, 10, 12, 13] },
  { a: [-107, 18], b: [-98, 66], bays: 18, depth: 5, side: -1, cars: [1, 2, 4, 5, 6, 8, 9, 11, 14, 16, 17] },
  { a: [-89.3, 9.5], b: [-80.5, 54], bays: 17, depth: 5, side: 1, cars: [3, 4, 6, 7, 8, 10, 11, 12, 16] },
  // Car park in the south
  { a: [-78, 56], b: [-33, 46.6], bays: 17, depth: 5.3, side: 1, cars: [4, 11, 13, 15] }, { a: [-29.5, 44.8], b: [-19, 42.9], bays: 4, depth: 5.3, side: 1, cars: [0, 1, 3] },
  { a: [-75.5, 73], b: [-28.5, 64.5], bays: 18, depth: 5.5, side: -1, cars: [0, 9, 11, 13, 14, 16] }, { a: [-26.5, 63.9], b: [-16, 61.6], bays: 4, depth: 5.5, side: -1, cars: [1, 2, 3] },
  { a: [-66, 73.8], b: [-29, 66.4], bays: 14, depth: 5.5, side: 1, cars: [1, 2, 4, 5, 7, 8, 9, 11] }, { a: [-25.3, 65.7], b: [-17.5, 64], bays: 3, depth: 5.5, side: 1, cars: [0, 2] },
  { a: [-52, 90], b: [-30, 85.8], bays: 8, depth: 5.3, side: -1, cars: [5, 7] }, { a: [-22.5, 84], b: [-12.5, 81.8], bays: 4, depth: 5.3, side: -1, cars: [0, 2] },
  // School bus lot below the kindergarten
  { a: [-35.2, 15.3], b: [-31.3, 33.3], bays: 7, depth: 5.2, side: -1, cars: [] },
];
/** School buses with their noses at the wall: x and z of the middle, number */
export const BUSES: [x: number, z: number, number: number][] = [[-29.1, 15.9, 7], [-28, 21.1, 12], [-26.9, 26.3, 3], [-25.8, 31.4, 9]];
/** Direction of the bays there: nose to the west */
export const BUS_YAW = Math.atan2(-0.977, 0.213);

type Fill = 'mulch' | 'lawn' | 'concrete';
/** Islands with a yellow kerb. They are painted first, then the paths and beds on them. */
export const ISLANDS: { ring: Point[]; fill: Fill }[] = [
  { ring: [[-30.5, -16], [-31.3, -12], [-30.6, -8.5], [-28.5, -6], [-26, -5.2], [-25.2, -6.5], [-25.8, -10], [-26.6, -14], [-27.2, -17.2], [-28.7, -17.8]], fill: 'mulch' },
  { ring: [[10.2, -25.3], [14.5, -26.3], [16.7, -25], [16.2, -22.8], [12, -16.5], [9.5, -13], [7.8, -12.8], [7.6, -15], [9.4, -20]], fill: 'lawn' },
  { ring: [[-121.5, 20.5], [-121, 17.5], [-117, 14.8], [-111, 13.2], [-106, 13.3], [-102.4, 15], [-102.8, 17], [-107, 17.8], [-114.6, 19.3]], fill: 'lawn' },
  { ring: [[-112.5, 63.8], [-111, 66.5], [-105, 72], [-98, 76], [-93.5, 77.7], [-91, 76.3], [-90, 73], [-91.3, 68], [-92.7, 65.7], [-98, 67], [-107, 62.4]], fill: 'lawn' },
  { ring: [[-85.2, 55], [-84, 60.5], [-81.5, 62], [-78, 61.5], [-77.2, 60], [-78.3, 55]], fill: 'mulch' },
  { ring: [[-76.5, 69], [-79.5, 69.3], [-81.7, 71.5], [-81, 75], [-78.5, 79], [-75, 80.7], [-71, 81.5], [-67, 80], [-66, 75], [-75, 73.5]], fill: 'mulch' },
  { ring: [[-16.5, 56], [-15.5, 55.3], [-14.3, 56], [-12, 67.5], [-12.3, 69.5], [-13.7, 69.7]], fill: 'mulch' },
];
/** The path through the big car park: `u` metres to the east of its middle, at height z */
const across = (u: number, z: number): Point => [-112.3 + 0.2055 * (z - 15) + u, z - 0.2055 * u];
const bed = (u0: number, u1: number, z0: number, z1: number): Point[] => [across(u0, z0), across(u1, z0), across(u1, z1), across(u0, z1)];
export const BEDS: { ring: Point[]; fill: Fill }[] = [
  { ring: [[-24.6, -13.1], [10.2, -20.4], [10, -21.2], [7, -18.7], [-24.8, -11.9]], fill: 'mulch' }, // between the rows of the drive
  { ring: [[-75.6, 73.2], [-28.4, 64.7], [-28.8, 66.3], [-66, 73.9], [-75.4, 75.2]], fill: 'mulch' }, { ring: [[-26.4, 64.1], [-15.8, 61.7], [-15.4, 63.4], [-25.2, 65.6]], fill: 'mulch' },
  { ring: bed(-3.7, 5, 19.2, 62), fill: 'concrete' }, { ring: bed(1.2, 8.4, 13.6, 17), fill: 'mulch' }, { ring: bed(1.2, 8.6, 67.2, 72.4), fill: 'mulch' },
  ...([[20, 23.7], [25, 29], [30.6, 34.6], [36, 40], [41.5, 45.5], [47, 61.4]] as const).map(([p, q]) => ({ ring: bed(-3.6, -1.2, p, q), fill: 'lawn' as const })),
  ...([[19, 22.7], [24, 28.4], [29.5, 33.8], [34.9, 39.1], [40.5, 44.5], [45.7, 49.5], [51.2, 55], [56.3, 60], [61.4, 66.4]] as const).map(([p, q]) => ({ ring: bed(1.2, 4.5, p, q), fill: 'mulch' as const })),
];
export const LOT_PATH: Point[] = [across(0, 13.6), across(0, 70.6)];
/** Young trees in the beds along the path */
export const LOT_TREES: Point[] = [21, 26.2, 31.6, 37, 42.5, 47.6, 53, 58.2].map((z) => across(2.9, z));

/** Crossings: middle line, width, `rungs` between the two lines and how far they slant */
export const CROSSINGS: { path: Point[]; width: number; rungs: boolean; slant?: number }[] = [
  { path: [[-31.4, 46.5], [-23, 83.5]], width: 2.4, rungs: true, slant: 0.7 },
  { path: [[-104.4, -0.9], [-91.4, -1.2]], width: 2.6, rungs: true, slant: 0.7 },
  { path: [[-114, 6.2], [-112.8, 13.6]], width: 2.6, rungs: false },
];
/** Places without cars next to the spaces for people with a disability */
export const HATCHES: Point[][] = [[[-24.6, -18.7], [-21.6, -19.3], [-20.9, -14], [-23.9, -13.4]], [[-95.4, 6.6], [-90.6, 5.6], [-90.2, 7.5], [-95, 8.5]]];
export const WHEELCHAIRS: [x: number, z: number, yaw: number][] = [[-26, -17.6, 0.21], [-20.6, -18.7, 0.21], [-94.2, 9.6, 1.78]];
/** Yellow bars on the tarmac slow the traffic down */
export const BARS: [Point, Point][] = [[[-107.7, 6.5], [-106.7, 11]], [[-35.4, 53.5], [-34, 59.3]], [[-24.6, 51.5], [-23.5, 57]], [[-30.7, 73.5], [-29.4, 79.5]]];
/** Arrows: place and direction */
export const ARROWS: [x: number, z: number, dx: number, dz: number][] = [
  [-26.5, -23, -1, 0.15], [-6.5, -27.2, -1, 0.15], [12.5, -31, -1, 0.15], [21, -25.3, 0.55, -0.83], [-2.5, -5, 1, -0.15], [-21, -1.2, 1, -0.15],
  [-115.8, 9.6, -1, 0.15], [-104.6, 7.8, -1, 0.1], [-124, 16, -0.25, 1], [-124.7, 27.4, 0.12, 1], [-122.2, 40.6, 0.16, 1], [-119.7, 53.2, 0.18, 1], [-97.2, 19.6, -0.18, -1], [-94.3, 34.3, -0.18, -1], [-91.4, 49.8, -0.18, -1], [-88.3, 64.6, -0.18, -1], [-88.8, 77.4, 0.6, -0.8], [-91.6, 81.3, 1, -0.3],
  [-51, 59.6, -1, 0.2], [-14, 52.3, -1, 0.1], [-4.4, 70.4, -1, 0.3],
];

/** Middle and direction of a bay. The nose of a car points to the line a–b. */
export function bay(row: Row, i: number): { x: number; z: number; yaw: number } {
  const [ax, az] = row.a, l = Math.hypot(row.b[0] - ax, row.b[1] - az), tx = (row.b[0] - ax) / l, tz = (row.b[1] - az) / l, wide = l / row.bays, u = (i + 0.5) * wide, nx = -tz * row.side, nz = tx * row.side;
  return { x: ax + tx * u + nx * row.depth * 0.5, z: az + tz * u + nz * row.depth * 0.5, yaw: Math.atan2(-nx, -nz) };
}
/** Lines between the bays */
export function lines(row: Row): [Point, Point][] {
  const [ax, az] = row.a, l = Math.hypot(row.b[0] - ax, row.b[1] - az), tx = (row.b[0] - ax) / l, tz = (row.b[1] - az) / l, wide = l / row.bays, nx = -tz * row.side * row.depth, nz = tx * row.side * row.depth;
  return Array.from({ length: row.bays + 1 }, (_, i) => { const x = ax + tx * wide * i, z = az + tz * wide * i; return [[x, z], [x + nx, z + nz]]; });
}
