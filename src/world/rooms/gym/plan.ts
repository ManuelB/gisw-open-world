/** Measures of the sports hall in metres. x to the east, z to the south, the door is in the middle of the south wall. */
export const HALL = { w: 32, d: 22, x: 16, z: 11, ceiling: 7.7, beam: 6.75, store: -19 };
/** The north side: five windows of the same width between six piers */
export const WINDOW = { bay: 6.4, half: 2.4, post: 0.8, z: -10.85, sill: 0.45, rail: 2.75, top: 5.2, head: 5.9 };
/** Heights on the short sides: panelling and the band of windows above it */
export const SIDE = { wood: 3.4, band: 5.4, wall: 6.2 };
/** Basketball after the rules of US high schools, a little shorter across, and volleyball 18 x 9 m */
export const COURT = { x: 12.8, z: 7, rim: 11.2, free: 7.01, lane: 1.83, arc: 6.02 };
/** Towards the sun, which stands outside the windows */
export const SUN: [number, number, number] = [17, 31, -36];
