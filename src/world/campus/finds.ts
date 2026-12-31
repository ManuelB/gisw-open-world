import type { Builder } from '../kit';
import { SECRET } from './garden';
import { CLIMB, HILL } from './plan';
import type { Site } from './site';

/** Things that do not belong here. They make people curious. */
export function oddities({ m, L, R, solid }: Site): void {
  { // A huge rubber duck in the sand of the volleyball court
    const [x, z] = [5.6, -60.6], y = R.land(x, z) - 0.12, yellow = '#ffd21f';
    m.put(x, y, z, 2.5, () => {
      m.lathe(L.plain, yellow, [[0.5, 0], [0.92, 0.18], [1.08, 0.5], [0.98, 0.86], [0.6, 1.08], [0.01, 1.14]], 0, 0, 0, 26);
      m.put(0, 0.72, -0.86, 0, () => m.lathe(L.plain, yellow, [[0.46, -0.2], [0.4, 0.14], [0.2, 0.44], [0.01, 0.56]], 0, 0, 0, 16), 1, -0.6);
      m.ball(L.plain, yellow, 0.62, 0, 1.5, 0.46, 24); for (const k of [-1, 1]) { m.ball(L.plain, '#ffc400', 0.44, k * 0.88, 0.68, -0.06, 14, 0.75); m.ball(L.plain, '#ffffff', 0.13, k * 0.27, 1.68, 0.96, 12); m.ball(L.plain, '#16181a', 0.075, k * 0.29, 1.69, 1.055, 10); }
      m.put(0, 1.42, 1.02, 0, () => { m.ball(L.plain, '#f07818', 0.25, 0, 0.05, 0.08, 14, 0.4); m.ball(L.plain, '#d9620f', 0.22, 0, -0.05, 0.05, 14, 0.35); });
    });
    solid.post(x, z, 1.15);
  }
  { // A snowman in autumn, far away at the end of the running track
    const [x, z] = [55.6, -170.6], y = R.land(x, z) - 0.1, white = '#f7fafc';
    m.put(x, y, z, 2.7, () => {
      m.ball(L.plain, white, 0.66, 0, 0.52, 0, 20, 0.9); m.ball(L.plain, white, 0.47, 0, 1.33, 0, 18, 0.92); m.ball(L.plain, white, 0.33, 0, 1.94, 0, 18);
      for (const [a, b] of [[-0.12, 2.03], [0.12, 2.03]] as const) m.ball(L.plain, '#17191b', 0.045, a, b, 0.31, 8); for (let i = 0; i < 5; i++) m.ball(L.plain, '#17191b', 0.025, (i - 2) * 0.065, 1.83 - (2 - Math.abs(i - 2)) * 0.02, 0.31, 6);
      for (const b of [1.18, 1.36, 1.52]) m.ball(L.plain, '#17191b', 0.045, 0, b, 0.45 - (b - 1.18) * 0.12, 8);
      m.pipe(L.plain, '#f07a1c', [[0, 1.94, 0.3], [0, 1.93, 0.45], [0, 1.92, 0.62]], [0.06, 0.04, 0.005], 8);
      m.pipe(L.plain, '#c8322a', Array.from({ length: 16 }, (_, i): [number, number, number] => { const a = (i / 16) * 6.283; return [Math.sin(a) * 0.31, 1.68, Math.cos(a) * 0.31]; }), 0.085, 8, true); m.beam(L.plain, '#c8322a', [0.16, 1.66, 0.33], [0.27, 1.16, 0.45], 0.16, 0.05);
      m.lathe(L.plain, '#24272a', [[0.42, 0], [0.42, 0.04], [0.26, 0.05], [0.25, 0.42], [0.01, 0.43]], 0, 2.18, 0, 18); m.lathe(L.plain, '#c8322a', [[0.267, 0.06], [0.264, 0.14]], 0, 2.18, 0, 18);
      for (const k of [-1, 1]) m.pipe(L.plain, '#6b4a30', [[k * 0.4, 1.4, 0], [k * 0.8, 1.66, 0.06], [k * 1.02, 1.92, 0.1]], [0.03, 0.022, 0.012], 6);
    });
    solid.post(x, z, 0.7);
  }
}

/** Eight feathers. `p` is the height of the ground, a feather floats 0.8 m above it. */
export function feathers(b: Builder, p: (x: number, z: number) => number): void {
  const hide = (n: number, x: number, z: number) => b.feather(`campus-${n}`, x, p(x, z) + 0.8, z);
  hide(1, HILL.x - 1.1, HILL.z + 0.2); // extreme point: top of the hill, the highest place
  hide(2, CLIMB.x + 0.7, CLIMB.z.two - 1.2); // extreme point: upper house of the climbing tower
  hide(3, SECRET.x - 1.4, SECRET.z - 0.6); // blocked view: clearing behind high hedges, the gap is on the far side
  hide(4, -59.6, -9.4); // blocked view: sunken yard behind the brick wall of the main square
  hide(5, 7, -59.2); // out of place: behind a rubber duck in the sand
  hide(6, 57.2, -171.6); // out of place: a snowman in autumn, at the far end of the track
  hide(7, -121.9, -73.1); // connection: balcony that only the round stairs or the terrace above the football pitch lead to
  hide(8, -159.6, -52.4); // connection: way round the back of the elementary school
}
