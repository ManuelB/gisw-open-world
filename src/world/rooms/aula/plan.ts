import type { Box, Point } from '../../kit';

/**
 * Ground plan of the hall, metres from its middle, z points south (to the entrance).
 * One point has one floor: whatever carries a floor above is closed below (folding wall, stage curtain, science wall, planter under the drum).
 *
 *            library | gallery with the classrooms 6 7 8 9              |
 *            (deck)  | landing, stage ......................... drum    |  deck 10 11 12
 *                    | pit with chairs                          stairs  |
 *            stairs  | sitting steps                 sitting steps      |
 *            nook    | entrance (level 0)                               |
 */
export const HALF = { x: 18, z: 15 }, HEIGHT = 6.55;
/** Heights of the floors. `RAIL`: top of the concrete parapets around the decks. */
export const PIT = -1.4, STAGE = -0.4, LANDING = 1.83, DECK = 3.3, RAIL = 4.3, BAND = 2.5;
/** Edges of the decks and of the stage */
export const WEST = -13.2, EAST = 13.2, NORTH = -11.1, STAGE_FRONT = -5.6, STAGE_WEST = -9.5;
export const LIBRARY_END = 5, NOOK = -15.7, STAIR_W_FOOT = 13.3;
export const FLIGHT = 10.9, FLIGHT_FOOT = 2.5, DRUM = { x: 10.9, z: -5.2, r: 2.35, from: -7.5, to: -2.9 };
export const CURTAIN = { z: -9.3, x0: -8.3, x1: -2.3, x2: 5.2, x3: 8.1 };
/** Sitting steps: `n` steps, each `rise` high and `tread` deep, around the pit in the south and east with a slanted corner */
export const SEATS = { s: 6.2, e: 8.2, corner: 11.9, n: 4, rise: 0.35, tread: 0.9, end: 1.2 };
export const AISLE = 1.3;

/** Distance from the pit, along the slanted corner too */
export const away = (x: number, z: number): number => Math.max(z - SEATS.s, z > SEATS.end ? Math.max(x - SEATS.e, (x + z - SEATS.corner) * Math.SQRT1_2) : -9);
const climb = (from: number, to: number, share: number, steps: number) => from + ((to - from) * Math.min(steps, Math.max(0, Math.floor(share * steps) + 1))) / steps;
export const STAIR_W = 18, FLIGHT_1 = 10, FLIGHT_2 = 8, LANDING_STEPS = 5;

export function ground(x: number, z: number): number {
  if (z < NORTH || x > EAST || (x < WEST && z < LIBRARY_END) || x < NOOK) return DECK;
  if (x < WEST) return z >= STAIR_W_FOOT ? 0 : climb(0, DECK, (STAIR_W_FOOT - z) / (STAIR_W_FOOT - LIBRARY_END), STAIR_W);
  if (Math.hypot(x - DRUM.x, z - DRUM.z) < DRUM.r || (x > FLIGHT && z >= DRUM.from && z <= DRUM.to)) return LANDING;
  if (x > FLIGHT && z < FLIGHT_FOOT) return z > DRUM.to ? climb(0, LANDING, (FLIGHT_FOOT - z) / (FLIGHT_FOOT - DRUM.to), FLIGHT_1) : climb(LANDING, DECK, (DRUM.from - z) / (DRUM.from - NORTH), FLIGHT_2);
  if (z < STAGE_FRONT && x > STAGE_WEST) return STAGE;
  if (x <= STAGE_WEST && z < -6.4) return climb(PIT, STAGE, (-6.4 - z) / 1.75, LANDING_STEPS);
  if (x > 5.2 && x < 6.8 && z < -4.7) return climb(PIT, STAGE - 0.25, (-4.7 - z) / 0.9, 3); // small white steps in front of the stage
  const d = away(x, z), half = SEATS.tread / 2;
  if (Math.abs(x) < AISLE && d > -half) return Math.min(0, PIT + (SEATS.rise / 2) * (Math.floor((d + half) / half) + 1)); // half as high in the middle
  return d <= 0 ? PIT : Math.min(0, PIT + SEATS.rise * (Math.floor(d / SEATS.tread) + 1));
}

const box = (x0: number, x1: number, z0: number, z1: number): Box => ({ x0, x1, z0, z1 });
/** Parapets and walls. The furniture blocks its own places. */
export const PARAPETS: Box[] = [
  box(WEST - 0.15, FLIGHT + 0.1, NORTH - 0.15, NORTH + 0.15), box(EAST - 0.15, EAST + 0.15, NORTH - 0.15, HALF.z),
  box(WEST - 0.15, WEST + 0.15, NORTH, STAIR_W_FOOT), box(NOOK - 0.15, NOOK + 0.15, LIBRARY_END, HALF.z),
  box(FLIGHT - 0.15, FLIGHT + 0.1, DRUM.to, FLIGHT_FOOT + 0.1), box(FLIGHT - 0.15, FLIGHT + 0.1, NORTH, DRUM.from),
  box(SEATS.e, FLIGHT, SEATS.end - 0.25, SEATS.end),
  box(CURTAIN.x0, CURTAIN.x1, CURTAIN.z - 0.08, CURTAIN.z + 0.08), box(CURTAIN.x2, CURTAIN.x3, CURTAIN.z - 0.08, CURTAIN.z + 0.08),
];
/** Wall of the drum, there and back again, because walls are closed rings */
export const drumWall = (ox: number): Point[] => {
  const arc = Array.from({ length: 21 }, (_, i): Point => { const a = Math.PI / 2 + (i / 20) * Math.PI; return [ox + DRUM.x + Math.cos(a) * (DRUM.r - 0.12), DRUM.z + Math.sin(a) * (DRUM.r - 0.12)]; });
  return [...arc, ...arc.slice(1, -1).reverse()];
};

/** Columns, as [x, z] of their middle, half a metre wide. The ones on parapets start there, the others on the floor. */
export const COLUMNS: Point[] = [[STAGE_WEST - 0.1, NORTH], [CURTAIN.x1 + 0.1, NORTH], [CURTAIN.x2 - 0.15, NORTH], [FLIGHT, NORTH], [WEST, -5.5], [WEST, LIBRARY_END - 0.1], [EAST, FLIGHT_FOOT + 0.1], [EAST, 9]];
export const SCREEN = { x: 3.95, z: -7.9 }, NOOK_SHELF = { x: -17.42, z: 9.95 };

/** Up to which height something stands here that hides the player or that the camera must not enter */
export function solid(x: number, z: number): number {
  if (COLUMNS.some(([cx, cz]) => Math.abs(x - cx) < 0.3 && Math.abs(z - cz) < 0.3)) return 99;
  if (Math.abs(z - CURTAIN.z) < 0.3 && x > CURTAIN.x0 - 0.4 && x < CURTAIN.x3 + 0.4) return BAND; // curtains and the beam with the lamps
  if (Math.abs(z - SCREEN.z) < 0.1 && Math.abs(x - SCREEN.x) < 1.15) return STAGE + 2.4;
  if (Math.abs(z - NOOK_SHELF.z) < 0.3 && x < NOOK_SHELF.x + 0.6) return DECK + 1.95;
  const floor = ground(x, z), open = floor <= 0 && !(x < WEST && z < STAIR_W_FOOT);
  return open ? floor : floor + 1.1;
}
