// The pupils: one skeleton, one body, and many heads of hair, tops, trousers and extras to choose from.
// Metres, looking to +z, the left hand at +x. Sculpted with the arms 45 degrees down.
import { ball, block, carve, clamp, common, cone, egg, either, grow, half, hit, lock, melt, ramp, ring, sheet, turned, twin, unit, warp, add, mix, onto } from './sdf.mjs';

const { sin, cos, PI, abs, atan2, hypot, max } = Math, TILT = PI / 4;
/** From an arm that hangs straight down to the pose of the sculpture */
const swing = ([x, y, z]) => { const dx = x - SHOULDER[0], dy = y - SHOULDER[1]; return [SHOULDER[0] + dx * cos(TILT) - dy * sin(TILT), SHOULDER[1] + dx * sin(TILT) + dy * cos(TILT), z]; };
const SHOULDER = [0.142, 1.0, 0], ELBOW = [0.142, 0.812, 0], WRIST = [0.142, 0.642, 0.01];
const sides = (list) => list.flatMap(([name, parent, [x, y, z]]) => [[`${name}_l`, parent.replace('*', '_l'), [x, y, z]], [`${name}_r`, parent.replace('*', '_r'), [-x, y, z]]]);
export const BONES = [
  ['hips', null, [0, 0.655, 0]], ['spine', 'hips', [0, 0.745, 0]], ['chest', 'spine', [0, 0.86, 0]], ['neck', 'chest', [0, 1.035, -0.01]], ['head', 'neck', [0, 1.095, -0.005]],
  ...sides([['clav', 'chest', [0.035, 0.995, 0]], ['arm', 'clav*', SHOULDER], ['fore', 'arm*', swing(ELBOW)], ['hand', 'fore*', swing(WRIST)], ['leg', 'hips', [0.075, 0.63, 0]], ['shin', 'leg*', [0.078, 0.345, 0.006]], ['foot', 'shin*', [0.08, 0.075, -0.006]], ['toe', 'foot*', [0.082, 0.03, 0.07]]]),
  // Hair that swings
  ['tail1', 'head', [0, 1.33, -0.185]], ['tail2', 'tail1', [0, 1.19, -0.235]], ...sides([['lock', 'head', [0.165, 1.2, -0.03]]]),
  // Switched on and off by their size
  ...['eyes', 'blink', 'glad', 'smile', 'laugh'].map((name) => [name, 'head', [0, 1.27, 0]]), ['brow', 'head', [0, 1.27, 0]],
];

// ---------------------------------------------------------------- Which bone moves which point
const armT = (p) => { const x = abs(p[0]) - SHOULDER[0], y = p[1] - SHOULDER[1], t = (x - y) * Math.SQRT1_2; return { t, off: hypot(x - t * Math.SQRT1_2, y + t * Math.SQRT1_2, p[2]) }; };
const side = (p) => (p[0] >= 0 ? '_l' : '_r');
function trunk([, y]) {
  const a = ramp(y, 0.66, 0.77), b = ramp(y, 0.78, 0.9), c = ramp(y, 1.03, 1.075), d = ramp(y, 1.07, 1.115);
  return { hips: 1 - a, spine: a * (1 - b), chest: a * b * (1 - c), neck: a * b * c * (1 - d), head: a * b * c * d };
}
function armOnly(p) {
  const { t } = armT(p), s = side(p), e = ramp(t, 0.188 - 0.034, 0.188 + 0.034), w = ramp(t, 0.358 - 0.02, 0.358 + 0.02);
  return { [`arm${s}`]: 1 - e, [`fore${s}`]: e * (1 - w), [`hand${s}`]: e * w };
}
function top(p) {
  const { t, off } = armT(p), a = ramp(t, -0.045, 0.045) * (1 - ramp(off, 0.078, 0.115)), clav = ramp(abs(p[0]), 0.045, 0.12) * ramp(p[1], 0.92, 0.99) * 0.8, out = {};
  for (const [k, v] of Object.entries(trunk(p))) out[k] = v * (1 - a) * (1 - clav);
  out[`clav${side(p)}`] = (1 - a) * clav;
  for (const [k, v] of Object.entries(armOnly(p))) out[k] = v * a;
  return out;
}
function legs(p, from = 0.665, to = 0.55, blend = 0.018) {
  const [x, y] = p, down = ramp(y, from, to), l = ramp(x, -blend, blend), out = { hips: 1 - down };
  for (const [s, w] of [['_l', l * down], ['_r', (1 - l) * down]]) {
    const k = ramp(y, 0.345 + 0.04, 0.345 - 0.04), f = ramp(y, 0.1, 0.055);
    out[`leg${s}`] = w * (1 - k); out[`shin${s}`] = w * k * (1 - f); out[`foot${s}`] = w * k * f;
  }
  return out;
}
/** The front lies on the thighs when they are lifted, the back hangs down. */
const skirtW = (p) => { const down = ramp(p[1], 0.65, 0.5) * mix(0.36, 0.74, ramp(p[2], -0.1, 0.1)), l = ramp(p[0], -0.1, 0.1); return { hips: 1 - down, leg_l: down * l, leg_r: down * (1 - l) }; };
const shoeW = (p) => { const s = side(p), t = ramp(p[2], 0.05, 0.095), a = ramp(p[1], 0.085, 0.125); return { [`shin${s}`]: a, [`foot${s}`]: (1 - a) * (1 - t), [`toe${s}`]: (1 - a) * t }; };
const only = (bone) => () => ({ [bone]: 1 });
const head = only('head');

// ---------------------------------------------------------------- Body
const skull = egg([0, 1.305, -0.008], [0.166, 0.152, 0.166]);
const face = melt(0.07, skull, egg([0, 1.205, 0.022], [0.128, 0.122, 0.13]), twin(ball(0.075, 1.19, 0.075, 0.066)));
const ears = twin(turned(carve(0.012, egg([0.166, 1.25, -0.012], [0.02, 0.041, 0.031]), egg([0.182, 1.252, -0.006], [0.012, 0.026, 0.018])), [0.16, 1.25, -0.012], 0, 0.35, -0.12));
const nose = melt(0.012, ball(0, 1.222, 0.158, 0.0165), cone([0, 1.255, 0.15], [0, 1.226, 0.156], 0.007, 0.011));
const neck = cone([0, 0.99, -0.012], [0, 1.13, -0.008], 0.052, 0.049);
const headSkin = melt(0.022, melt(0.014, face, ears), nose);
const skinHead = melt(0.03, headSkin, neck);
const torso = melt(0.07, egg([0, 0.93, -0.002], [0.128, 0.125, 0.09]), egg([0, 0.79, 0.006], [0.118, 0.13, 0.099]), egg([0, 0.685, 0], [0.124, 0.095, 0.1]), cone([-0.095, 0.99, 0], [0.095, 0.99, 0], 0.044));
const arm = (f) => turned(f, SHOULDER, 0, 0, TILT);
const hand = melt(0.012, egg([0.142, 0.598, 0.014], [0.0205, 0.045, 0.036]), cone([0.142, 0.66, 0.01], [0.142, 0.61, 0.012], 0.0245, 0.024),
  ...[[-0.014, 0.543], [0.003, 0.531], [0.0205, 0.533], [0.037, 0.545]].map(([z, y]) => melt(0.006, cone([0.14, 0.576, z], [0.136, (y + 0.572) / 2, z * 1.05], 0.0118, 0.0112), cone([0.136, (y + 0.572) / 2, z * 1.05], [0.126, y, z * 1.05], 0.0112, 0.0098))),
  melt(0.008, cone([0.138, 0.622, 0.036], [0.131, 0.59, 0.056], 0.0135, 0.012), cone([0.131, 0.59, 0.056], [0.125, 0.567, 0.06], 0.012, 0.0102)));
const bare = melt(0.02, cone(SHOULDER, ELBOW, 0.04, 0.0325), cone(ELBOW, WRIST, 0.0335, 0.0245), hand);
const leg = melt(0.03, cone([0.075, 0.62, 0], [0.078, 0.36, 0.006], 0.062, 0.0465), cone([0.078, 0.36, 0.008], [0.08, 0.09, -0.006], 0.0455, 0.0335), egg([0.08, 0.255, -0.012], [0.043, 0.075, 0.043]));

// ---------------------------------------------------------------- Clothes
const folds = (x, y, z) => 0.0022 * sin(26 * y + 9 * x + 14 * z + 2.2 * sin(17 * x - 6 * y)) * ramp(y, 0.98, 0.72);
const above = (y) => half([0, y, 0], [0, 1, 0]), below = (y) => half([0, y, 0], [0, -1, 0]);
/** Cloth does not follow the body below the belly, it hangs straight over the hips. */
const hanging = melt(0.05, torso, egg([0, 0.635, 0], [0.142, 0.12, 0.108]));
/** Shirt with sleeves of a given length. Hollow at the ends, so that it looks like cloth and not like clay. */
function shirt({ sleeve, wide, loose = 0.013, hem = 0.612, flare = 0.006 }) {
  const body = warp(grow(hanging, loose), (x, y, z) => folds(x, y, z) - flare * ramp(y, 0.74, 0.62));
  const s = arm(melt(0.03, ...sleeve)), cloth = melt(0.035, body, twin(s));
  const inside = either(grow(hanging, loose - 0.012), twin(arm(wide)), cone([0, 1.0, -0.006], [0, 1.09, 0.004], 0.06, 0.071));
  return common(0.008, carve(0.006, cloth, common(0.004, inside, either(below(hem + 0.02), above(1.028), twin(arm(below(SHOULDER[1] - sleeveEnd(sleeve) + 0.022)))))), either(above(hem), twin(half([0.2, 0.7, 0], [1, 0, 0]))));
}
const sleeveEnd = (sleeve) => sleeve.end;
const short = Object.assign([cone([0.142, 1.0, 0], [0.147, 0.893, 0], 0.05, 0.0575)], { end: 0.128 });
const cut = (list, end) => Object.assign([common(0.006, melt(0.03, ...list), above(SHOULDER[1] - end))], { end });
const smoothShirt = (loose, sleeve) => melt(0.035, grow(torso, loose), twin(arm(melt(0.03, ...sleeve))));
const tee = shirt({ sleeve: cut(short, 0.128), wide: cone([0.142, 0.93, 0], [0.147, 0.84, 0], 0.0455, 0.051) });
const long = [cone([0.142, 1.0, 0], [0.143, 0.812, -0.002], 0.05, 0.044), cone([0.143, 0.812, -0.002], [0.142, 0.655, 0.01], 0.044, 0.037)];
const longTop = shirt({ sleeve: cut(long, 0.352), wide: cone([0.142, 0.72, 0.006], [0.142, 0.6, 0.012], 0.03, 0.0325) });
const thick = [cone([0.142, 0.998, 0], [0.144, 0.812, -0.002], 0.056, 0.0515), cone([0.144, 0.812, -0.002], [0.142, 0.672, 0.008], 0.052, 0.045)];
const puffy = (x, y, z) => 0.0028 * sin(38 * (abs(x) * 0.7 - y * 0.7) + 6 * z) * ramp(abs(x), 0.17, 0.22);
const sweat = warp(shirt({ sleeve: cut(thick, 0.335), wide: cone([0.142, 0.72, 0.006], [0.142, 0.6, 0.012], 0.03, 0.036), loose: 0.021, hem: 0.636, flare: 0.004 }), puffy);
const cuff = (r, y0, y1) => twin(arm(cone([0.142, y0, 0.0085], [0.142, y1, 0.0105], r, r - 0.002)));
const ribs = (f, n, depth) => warp(f, (x, y, z) => depth * cos(n * atan2(z, x)));
const waistband = ribs(common(0.006, carve(0.004, grow(hanging, 0.018), grow(hanging, 0.004)), common(0.004, above(0.598), below(0.642))), 44, 0.0009);
/** Ribbed collar that lies on the edge of the opening, all around the neck or open in front (`gap` in radians) */
const collar = (r, R, on, gap = 0) => { const n = 28, path = Array.from({ length: n + 1 }, (_, i) => { const a = gap / 2 + (i / n) * (2 * PI - gap + (gap ? 0 : 0.12)); return add(hit(on, [R * sin(a), 1.16, R * cos(a) - 0.004], [0, -1, 0]), [0, 1, 0], r * 0.25); }); return warp(lock(path, () => r, () => r, () => [0, 1, 0], n * 2), (x, y, z) => 0.0008 * cos(46 * atan2(z, x))); };
const hood = carve(0.02, melt(0.03, egg([0, 1.045, -0.085], [0.115, 0.05, 0.075]), turned(ring([0, 1.045, -0.005], 0.085, 0.024), [0, 1.045, 0], 0.32)), melt(0.02, cone([0, 0.95, -0.01], [0, 1.2, -0.012], 0.066, 0.072), egg([0, 1.085, -0.085], [0.085, 0.04, 0.05])));
const pouch = common(0.006, grow(sweat, 0.006), melt(0.02, block([0, 0.715, 0.12], [0.075, 0.045, 0.08], 0.02), block([0, 0.695, 0.12], [0.092, 0.024, 0.08], 0.015)));
const strings = twin(melt(0.004, lock([[0.03, 1.02, 0.088], [0.034, 0.98, 0.112], [0.034, 0.915, 0.118]], () => 0.0042, () => 0.0042, () => [0, 0, 1], 8), cone([0.034, 0.915, 0.118], [0.034, 0.9, 0.118], 0.0058, 0.0058)));
// Open jacket with a shirt below
const open = (x, y, z) => { const w = 0.034 + 0.028 * ramp(y, 0.72, 1.0); return z < 0 ? Math.hypot(max(0, abs(x) - w), z) : abs(x) - w; };
const jacket = carve(0.006, warp(shirt({ sleeve: cut(thick, 0.335), wide: cone([0.142, 0.72, 0.006], [0.142, 0.6, 0.012], 0.03, 0.036), loose: 0.024, hem: 0.638, flare: 0.003 }), puffy), either(common(0.004, open, half([0, 0, 0.02], [0, 0, 1])), grow(hanging, 0.0135)));
const jacketBand = carve(0.004, waistband, common(0.004, open, half([0, 0, 0.02], [0, 0, 1])));
const jacketCollar = collar(0.0155, 0.077, smoothShirt(0.024, thick), 0.9);
const buttons = either(...[0.67, 0.745, 0.82, 0.895].map((y) => { const p = onto(grow(hanging, 0.0265), [0.05 + 0.022 * ramp(y, 0.72, 1), y, 0.12]); return egg(p, [0.0075, 0.0075, 0.005]); }));

const seat = egg([0, 0.668, 0], [0.12, 0.075, 0.1]);
const crease = (x, y, z) => 0.0019 * sin(52 * y + 10 * z + 7 * x) * (ramp(y, 0.42, 0.36) * ramp(y, 0.26, 0.33) + 0.9 * ramp(y, 0.2, 0.12));
const legsOf = (r0, r1, r2, end) => melt(0.03, cone([0.073, 0.62, 0], [0.079, 0.35, 0.006], r0, r1), cone([0.079, 0.35, 0.006], [0.081, end, -0.004], r1, r2));
const tube = (f, y0, y1) => common(0.005, f, common(0.004, above(y0), below(y1)));
const jeans = common(0.006, warp(melt(0.035, seat, twin(legsOf(0.0715, 0.0565, 0.0535, 0.1))), crease), above(0.098));
const turnup = twin(tube(carve(0.003, cone([0.0805, 0.18, -0.002], [0.081, 0.06, -0.004], 0.0575, 0.0605), cone([0.0805, 0.18, -0.002], [0.081, 0.06, -0.004], 0.05, 0.05)), 0.084, 0.122));
const joggers = common(0.006, warp(melt(0.035, seat, twin(legsOf(0.0745, 0.0605, 0.05, 0.14))), (x, y, z) => crease(x, y, z) * 1.5), above(0.13));
const jogCuff = twin(tube(cone([0.081, 0.18, -0.003], [0.081, 0.07, -0.005], 0.0475, 0.0445), 0.088, 0.14));
const shorts = carve(0.005, common(0.006, warp(melt(0.03, seat, twin(cone([0.074, 0.62, 0], [0.084, 0.39, 0.004], 0.0745, 0.079))), (x, y, z) => 0.002 * sin(30 * y + 25 * z + 9 * x) * ramp(y, 0.62, 0.45)), above(0.41)), twin(cone([0.079, 0.45, 0.004], [0.08, 0.3, 0.005], 0.064, 0.072)));
const pleats = 18, skirt = (() => {
  const wall = (x, y, z) => { const a = atan2(z, x * 0.86), t = (0.632 - y) / 0.197, R = 0.1175 + 0.08 * max(0, t) + 0.0105 * ramp(t, 0.12, 0.75) * cos(pleats * a + 0.9 * sin(pleats * a)); return (hypot(x * 0.93, z * 1.02) - R) * 0.72; };
  return common(0.004, common(0.004, (x, y, z) => abs(wall(x, y, z)) - 0.0055, above(0.435)), below(0.69));
})();
const tights = melt(0.03, egg([0, 0.655, 0], [0.108, 0.06, 0.09]), twin(grow(leg, 0.002)));
const sock = twin(tube(grow(leg, 0.0045), 0.05, 0.168)), sockTop = twin(tube(grow(leg, 0.0065), 0.148, 0.172));

// Trainers: a white sole, the shoe, a toe cap and laces
const last = (x, z) => { const t = (z + 0.055) / 0.19, c = 0.083 + 0.006 * ramp(t, 0.4, 0.8), w = 0.034 + 0.01 * ramp(t, 0.15, 0.62), a = [0.0815, -0.022], b = [c, 0.092]; const px = x - a[0], pz = z - a[1], bx = b[0] - a[0], bz = b[1] - a[1], h = Math.min(1, max(0, (px * bx + pz * bz) / (bx * bx + bz * bz))); return hypot(px - bx * h, pz - bz * h) - w; };
const slab = (grown, y0, y1, r) => (x, y, z) => { const a = last(x, z) - grown + r, b = abs(y - (y0 + y1) / 2) - (y1 - y0) / 2 + r; return hypot(max(a, 0), max(b, 0)) + Math.min(max(a, b), 0) - r; };
const soleShape = melt(0.006, slab(0.005, 0, 0.026, 0.008), common(0.004, slab(0.006, 0.0, 0.037, 0.008), half([0, 0, 0.1], [0, 0, 1])));
const upper = common(0.004, melt(0.03, egg([0.0835, 0.03, 0.082], [0.041, 0.041, 0.052]), egg([0.0815, 0.045, -0.01], [0.0385, 0.055, 0.045]), cone([0.082, 0.06, 0.012], [0.083, 0.034, 0.075], 0.032, 0.029)), above(0.014));
const shoeBody = carve(0.006, melt(0.008, upper, turned(ring([0.0815, 0.094, -0.01], 0.0345, 0.0085), [0.0815, 0.094, -0.01], -0.18)), cone([0.0815, 0.09, -0.01], [0.081, 0.16, -0.01], 0.031, 0.036));
const toecap = common(0.003, grow(upper, 0.0022), melt(0.004, half([0, 0, 0.108], [0, 0.25, 1]), half([0, 0, 0.108], [0, 0.25, 1])));
const tongue = turned(egg([0.082, 0.095, 0.028], [0.021, 0.026, 0.007]), [0.082, 0.095, 0.028], -0.45);
const laces = either(...[0.03, 0.045, 0.06].map((z, i) => { const w = 0.017 + i * 0.001, q = (x) => onto(upper, [0.082 + x, 0.09, z], 8, 0.03); return lock([q(-w), add(q(0), [0, 1, 0.4], 0.002), q(w)], () => 0.0042, () => 0.0036, () => [0, 1, 0.5], 6); }));

// School bag
const bagBody = warp(melt(0.02, block([0, 0.85, -0.172], [0.118, 0.142, 0.064], 0.05), block([0, 0.795, -0.18], [0.124, 0.085, 0.07], 0.045)), (x, y, z) => 0.0018 * sin(30 * y + 18 * x) * ramp(z, -0.18, -0.13));
const seam = (x, y, z) => abs(hypot(max(0, abs(x) - 0.06), max(0, y - 0.9)) - 0.045) + max(0, 0.86 - y) * 2;
const bag = warp(bagBody, (x, y, z) => 0.0035 * ramp(seam(x, y, z), 0.007, 0.002) * ramp(z, -0.14, -0.2));
const pocket = warp(block([0, 0.782, -0.243], [0.086, 0.066, 0.026], 0.024), (x, y, z) => 0.003 * ramp(abs(y - 0.822), 0.006, 0.0015) * ramp(z, -0.24, -0.25));
const sidePockets = twin(block([0.122, 0.765, -0.17], [0.02, 0.055, 0.045], 0.018));
const handle = lock([[-0.03, 0.985, -0.165], [-0.024, 1.014, -0.168], [0.024, 1.014, -0.168], [0.03, 0.985, -0.165]], () => 0.009, () => 0.005, () => [0, 1, 0], 14);
const over = (d) => (p) => onto(grow(smoothShirt(0.021, thick), d), p, 10, 0.03);
const strap = twin(lock([[0.074, 0.945, -0.12], [0.08, 1.015, -0.085], [0.082, 1.03, -0.02], [0.084, 1.0, 0.055], [0.09, 0.92, 0.09], [0.107, 0.83, 0.075], [0.128, 0.765, 0.0], [0.108, 0.74, -0.12]].map((p, i) => (i && i < 7 ? over(0.0045)(p) : p)), (t) => 0.0185 - 0.008 * ramp(t, 0.6, 0.75), () => 0.0072, (_, p) => [p[0] * 0.5, (p[1] - 0.86) * 0.9, p[2]], 26));
const zipper = either(cone([0.052, 0.822, -0.271], [0.052, 0.802, -0.273], 0.0045, 0.0055), cone([0.084, 0.915, -0.238], [0.09, 0.893, -0.24], 0.0045, 0.0055));
const reflector = common(0.002, grow(pocket, 0.002), block([0, 0.757, -0.27], [0.2, 0.0065, 0.03], 0.002));
const charm = either(turned(egg([-0.06, 0.755, -0.285], [0.0145, 0.0145, 0.007]), [0, 0, 0]), ring([-0.06, 0.774, -0.281], 0.005, 0.0018), cone([-0.06, 0.822, -0.271], [-0.06, 0.779, -0.281], 0.0022));

// ---------------------------------------------------------------- Hair
const C = [0, 1.29, -0.008], D = PI / 180;
/** Point above the head: angle around (0 = front, 90 = left), angle up, distance from the skin */
const on = (around, up, lift = 0.02) => { const o = [sin(around * D) * cos(up * D), sin(up * D), cos(around * D) * cos(up * D)], p = hit(face, add(C, o, 0.4), o.map((c) => -c)); return add(p, o, lift); };
const outward = (_, p) => add(p, C, -1);
const tress = (list, w, t, n = 9) => lock(list.map((p) => Array.isArray(p) ? on(...p) : p.at), typeof w === 'function' ? w : (s) => w * (0.45 + 0.55 * sin(PI * Math.min(1, 0.22 + s * 0.78))), typeof t === 'function' ? t : (s) => t * (1 - 0.55 * s), outward, n);
/** Hair on the head with an opening for the face. `line`: height of the forehead line */
const opening = (lineY = 1.375, wide = 0.132) => either(melt(0.03, egg([0, lineY - 0.19, 0.16], [wide, 0.19, 0.2]), egg([0, lineY - 0.145, 0.155], [0.23, 0.125, 0.112])), melt(0.03, egg([0, 1.13, 0.05], [0.2, 0.12, 0.09]), egg([0, 1.19, 0.076], [0.22, 0.096, 0.082])));
const earhole = twin(egg([0.18, 1.238, -0.012], [0.05, 0.046, 0.04]));
const cap = (lift, { line = 1.375, wide = 0.132, nape = 1.135, ears = true, volume = [0, 0, 0] } = {}) => {
  const shell = melt(0.03, grow(face, lift), egg([0, 1.315, -0.02], [0.168 + lift + volume[0], 0.156 + lift + volume[1], 0.17 + lift + volume[2]]));
  return carve(0.014, common(0.02, shell, half([0, nape, -0.1], [0, 1, 0.12])), ears ? either(opening(line, wide), earhole) : opening(line, wide));
};
/** Fine grooves along the hair, running away from a pole */
const combed = (f, pole, n, depth) => { const p = unit(pole), a = unit(abs(p[1]) < 0.9 ? [p[2], 0, -p[0]] : [1, 0, 0]), b = [p[1] * a[2] - p[2] * a[1], p[2] * a[0] - p[0] * a[2], p[0] * a[1] - p[1] * a[0]]; return warp(f, (x, y, z) => { const v = [x - C[0], y - C[1], z - C[2]], u = v[0] * a[0] + v[1] * a[1] + v[2] * a[2], w = v[0] * b[0] + v[1] * b[1] + v[2] * b[2], t = atan2(u, w); return depth * (0.6 * sin(n * t) + 0.4 * sin(n * 2.3 * t + 1)) * ramp(hypot(u, w), 0.01, 0.07); }); };
const spots = (n, keep) => { const list = []; for (let i = 0; i < n; i++) { const y = 1 - (2 * i + 1) / n, r = Math.sqrt(1 - y * y), a = i * 2.39996; const o = [r * sin(a), y, r * cos(a)]; if (keep(o)) list.push([atan2(o[0], o[2]) / D, Math.asin(y) / D, i]); } return list; };
const noise = (i, k = 1) => { const s = sin(i * 127.1 * k + 311.7) * 43758.5453; return s - Math.floor(s); };
const covered = (o, line = 0.42) => (o[2] > 0.15 ? o[1] > line + (abs(o[0]) > 0.6 ? -0.35 : 0) : o[2] > -0.25 ? o[1] > 0.05 : o[1] > -0.62);

const HAIR = {
  short: { hair: melt(0.014, combed(cap(0.017, { nape: 1.15 }), [-0.45, 0.85, 0.2], 22, 0.0022),
    ...[[-34, 62, 60, 26, 0.045], [-30, 58, 36, 24, 0.046], [-32, 54, 12, 26, 0.044], [-36, 50, -14, 30, 0.036], [-50, 62, 88, 42, 0.05], [-44, 54, -52, 28, 0.034]].map(([a, u, b, v, w], i) => tress([[a, u, 0.016], [(a * 0.45 + b * 0.55), (u * 0.42 + v * 0.58) + 9, 0.046], [b, v, 0.022 + 0.004 * (i % 2)]], w, 0.024)),
    ...[[100, 70], [140, 74], [180, 76], [-140, 74], [-100, 70]].map(([a, u]) => tress([[-20, 88, 0.02], [a, u, 0.032], [a, 26, 0.022]], 0.05, 0.02))) },
  tousled: { hair: melt(0.012, cap(0.016, { nape: 1.15, line: 1.38 }), ...spots(74, (o) => covered(o, 0.5)).map(([a, u, i]) => {
    const r = noise(i), front = cos(a * D) > 0.35 && u < 62, da = (r - 0.35) * 46, du = front ? -13 : u > 45 ? -8 : -30; return tress([[a, Math.min(88, u + 8), 0.004], [a + da * 0.5, u + du * 0.3, 0.036 + r * 0.014], [a + da, u + du, 0.044 + noise(i, 3) * 0.026]], 0.027 + r * 0.008, 0.018, 6);
  })) },
  buzz: { hair: warp(cap(0.0075, { nape: 1.16, line: 1.385, wide: 0.126 }), (x, y, z) => 0.0007 * sin(210 * x) * sin(210 * y) * sin(210 * z)) },
  curls: { hair: melt(0.007, cap(0.022, { nape: 1.17, line: 1.395 }), ...spots(118, (o) => covered(o, 0.46)).map(([a, u, i]) => {
    // Each curl is a thick comma that lies on the head and lifts off at its end.
    const c = on(a, u, 0.02 + 0.014 * noise(i)), n = unit(add(c, C, -1)), t = unit([n[2] + 0.01, 0.3 * (noise(i, 3) - 0.5), -n[0]]), b = [n[1] * t[2] - n[2] * t[1], n[2] * t[0] - n[0] * t[2], n[0] * t[1] - n[1] * t[0]], turn = noise(i, 5) * 6.3, way = noise(i, 6) > 0.5 ? 1 : -1, R = 0.021 + 0.006 * noise(i, 2);
    return lock([0, 1, 2, 3, 4].map((k) => { const w = turn + way * k * 1.05; return add(add(add(c, t, R * cos(w)), b, R * sin(w)), n, 0.006 * k - 0.004); }), (s) => 0.0215 - 0.009 * s, (s) => 0.0225 - 0.009 * s, outward, 7);
  })) },
  afro: { hair: carve(0.02, common(0.03, warp(egg([0, 1.345, -0.03], [0.24, 0.215, 0.225]), (x, y, z) => 0.0042 * (sin(74 * x + 3 * sin(40 * y)) * sin(78 * y + 1) * sin(76 * z + 2 * sin(36 * x)) + 0.6 * sin(41 * x + 2) * sin(43 * y) * sin(39 * z))), half([0, 1.165, -0.1], [0, 1, 0.1])), either(opening(1.385, 0.136), egg([0, 1.15, 0.09], [0.25, 0.13, 0.12]))) },
  puffs: { hair: melt(0.014, combed(cap(0.012, { line: 1.385, nape: 1.15 }), [1, 0.5, -0.1], 26, 0.0016), twin(warp(ball(0.165, 1.44, -0.055, 0.088), (x, y, z) => 0.0042 * sin(84 * x + 2 * sin(50 * y)) * sin(86 * y + 1) * sin(82 * z)))), tie: twin(turned(ring([0.118, 1.395, -0.045], 0.046, 0.012), [0.118, 1.395, -0.045], 0, 0, -0.95)) },
  bob: { hair: melt(0.012, combed(carve(0.016, common(0.02, melt(0.04, cap(0.024, { ears: false, nape: 1.09, volume: [0.004, 0.006, 0.004] }), carve(0.02, egg([0, 1.2, -0.035], [0.2, 0.15, 0.176]), egg([0, 1.12, 0.04], [0.142, 0.2, 0.165]))), half([0, 1.105, 0], [0, 1, 0.1])), egg([0, 1.17, 0.16], [0.134, 0.17, 0.2])), [0, 1, 0.1], 26, 0.0024),
    ...[-44, -26, -9, 9, 26, 44].map((a, i) => tress([[a * 0.35, 80, 0.018], [a * 0.8, 52, 0.036], [a, 24 - (i % 2) * 2, 0.021]], 0.034, 0.018)), ...[-1, 1].map((s) => tress([[s * 40, 72, 0.02], [s * 66, 34, 0.034], [s * 68, 2, 0.03], [s * 58, -36, 0.036]], 0.04, 0.022))) },
  long: { hair: melt(0.012, combed(cap(0.021, { ears: false, nape: 1.12, volume: [0.002, 0.004, 0.004] }), [0.2, 1, 0.1], 26, 0.0022),
    ...[[96, 0.052], [122, 0.056], [150, 0.058], [180, 0.06], [-150, 0.058], [-122, 0.056], [-96, 0.052]].map(([a, w], i) => { const x = sin(a * D), z = cos(a * D); return tress([[a * 0.7 + 10, 74, 0.02], [a, 30, 0.032], { at: [x * 0.175, 1.2, z * 0.19 - 0.02] }, { at: [x * 0.165, 1.06, z * 0.15 - 0.07] }, { at: [x * 0.15, 0.935 + 0.012 * (i % 2), z * 0.1 - 0.105] }], (s) => w * (0.75 + 0.35 * sin(PI * Math.min(1, s * 0.9 + 0.1))) * (1 - 0.35 * ramp(s, 0.8, 1)), (s) => 0.024 * (1 - 0.3 * s), 14); }),
    ...[[14, 74, 40, 40, 72, 6], [8, 72, -28, 44, -70, 6], [14, 74, 16, 50, 46, 24], [8, 72, -8, 52, -40, 24]].map(([a, u, b, v, c, w], i) => tress([[a, u, 0.02], [b, v, 0.036], [c, w, 0.03], ...(i < 2 ? [[Math.sign(c) * 82, -28, 0.034]] : [])], i < 2 ? 0.038 : 0.036, 0.018, 10))),
    swing: (p) => [ramp(p[1], 1.24, 1.08) * ramp(p[2], 0.03, -0.05), ramp(p[1], 1.08, 0.96)] },
  ponytail: { hair: melt(0.012, combed(cap(0.016, { nape: 1.15, line: 1.385 }), [0, 0.35, -1], 30, 0.0024), ...[[22, 62, 58, 20], [-14, 64, -54, 20], [6, 66, 24, 25]].map(([a, u, b, v]) => tress([[a, u, 0.015], [(a + b) / 2, (u + v) / 2 + 8, 0.032], [b, v, 0.02]], 0.036, 0.018)),
    combed(lock([[0, 1.385, -0.165], [0, 1.41, -0.225], [0, 1.35, -0.285], [0, 1.22, -0.29], [0, 1.09, -0.255], [0, 1.0, -0.235]], (t) => 0.03 + 0.036 * sin(PI * ramp(t, 0, 0.95)) * (1 - 0.3 * t) - 0.02 * ramp(t, 0.8, 1), (t) => 0.026 + 0.022 * sin(PI * t) - 0.012 * ramp(t, 0.8, 1), () => [0, 0.2, -1], 18), [0, 1, 0], 9, 0.003)), tie: turned(ring([0, 1.392, -0.182], 0.03, 0.0125), [0, 1.392, -0.182], -1.15), swing: (p) => [ramp(p[2], -0.17, -0.2), ramp(p[1], 1.27, 1.08) * ramp(p[2], -0.19, -0.22)] },
  braids: { hair: melt(0.01, combed(cap(0.0165, { nape: 1.13, line: 1.385, ears: true }), [1, 0.15, -0.2], 24, 0.0022), ...[-1, 1].flatMap((s) => [tress([[s * 4, 72, 0.012], [s * 34, 48, 0.034], [s * 64, 18, 0.024]], 0.034, 0.018),
    ...Array.from({ length: 9 }, (_, i) => { const t = i / 8, y = 1.17 - 0.225 * t, k = 0.03 * (1 - 0.32 * t); return turned(egg([s * (0.168 + 0.01 * sin(t * 3) + 0.006 * (i % 2 ? 1 : -1)), y, -0.02 + 0.05 * t], [k, 0.024, k * 0.95]), [s * 0.17, y, 0], 0, 0, (i % 2 ? 1 : -1) * 0.55); }), egg([s * 0.166, 0.905, 0.034], [0.02, 0.034, 0.02])])),
    tie: twin(ring([0.167, 0.934, 0.031], 0.0155, 0.009)), locks: (p) => ramp(p[1], 1.2, 1.13) * ramp(abs(p[0]), 0.12, 0.14) },
  bun: { hair: melt(0.012, combed(cap(0.0155, { nape: 1.15, line: 1.385 }), [0, 1, -0.45], 30, 0.0024), warp(egg([0, 1.505, -0.075], [0.074, 0.06, 0.072]), (x, y, z) => 0.005 * sin(5 * atan2(z + 0.075, x) + 38 * (y - 1.5))), ...[[-10, 60, -52, 14], [12, 60, 54, 14]].map(([a, u, b, v]) => tress([[a, u, 0.012], [(a + b) / 2, (u + v) / 2 + 9, 0.029], [b, v, 0.02]], 0.03, 0.016)), ...[-1, 1].map((s) => tress([[s * 66, 22, 0.014], [s * 72, -4, 0.022], [s * 66, -26, 0.018]], 0.011, 0.009))), tie: turned(ring([0, 1.462, -0.066], 0.052, 0.013), [0, 1.462, -0.066], -0.35) },
  locs: { hair: melt(0.007, cap(0.014, { nape: 1.15, line: 1.39 }), ...Array.from({ length: 34 }, (_, i) => {
    const a = -178 + (i * 356) / 33, back = abs(a) > 62, u = 58 + 20 * noise(i, 2), r = 0.0165 + 0.003 * noise(i, 4), x = sin(a * D), z = cos(a * D), out = 0.206 + 0.014 * noise(i, 3), end = back ? 1.085 - 0.045 * noise(i, 7) : 1.345 + 0.02 * noise(i, 7);
    const path = back ? [on(a * 0.9, u, 0.012), on(a, 26, 0.03), [x * out, 1.225, z * out - 0.012], [x * (out - 0.004), end, z * (out - 0.01) - 0.012]] : [on(a * 0.6, u, 0.012), on(a, 46, 0.036), on(a * 1.12, 27, 0.028)];
    return warp(lock(path, (t) => r * (1 - 0.2 * t), (t) => r * (1 - 0.2 * t), outward, 10), (px, py, pz) => 0.0016 * sin(300 * py + 3 * atan2(pz - z * out, px - x * out)));
  }), ...Array.from({ length: 12 }, (_, i) => { const a = i * 30 + 12; return tress([[a, 84, 0.012], [a + 6, 62, 0.034], [a + 4, 36, 0.024]], () => 0.0175, () => 0.0165); })), tie: either(...[-104, 78, 141].map((a) => ring([sin(a * D) * 0.208, 1.125, cos(a * D) * 0.206 - 0.012], 0.0125, 0.0085))) , locks: (p) => 0.75 * ramp(p[1], 1.24, 1.1) },
  scarf: { hair: (() => {
    const wrap = melt(0.05, grow(face, 0.023), egg([0, 1.32, -0.03], [0.184, 0.168, 0.186]), cone([0, 1.12, -0.012], [0, 1.03, -0.01], 0.108, 0.118)), cape = common(0.02, melt(0.04, grow(torso, 0.036), cone([0, 1.12, -0.01], [0, 1.0, 0], 0.095, 0.12), twin(ball(0.128, 0.985, 0, 0.082))), half([0, 0.955, 0.06], [0, 1, -0.32]));
    const cloth = warp(melt(0.05, wrap, cape), (x, y, z) => 0.0042 * sin(46 * (y - 1.05) + 5 * x + 2 * sin(9 * x)) * ramp(y, 1.17, 1.1) * ramp(z, -0.05, 0.05) + 0.003 * sin(20 * atan2(x, z + 0.02) * 0.6 + 26 * y) * ramp(z, 0.02, -0.08));
    const oval = egg([0, 1.232, 0.18], [0.129, 0.152, 0.17]);
    return carve(0.014, cloth, either(oval, egg([0, 1.235, 0.005], [0.1, 0.1, 0.1]), cone([0, 0.9, -0.01], [0, 1.1, -0.01], 0.07, 0.056)));
  })(), tie: (() => { const w = grow(face, 0.0235); return common(0.003, common(0.006, w, half([0, 1.36, 0.1], [0, 0.8, 0.7])), carve(0.004, grow(face, 0.02), egg([0, 1.22, 0.18], [0.119, 0.152, 0.17]))); })(), cape: true },
};
const hairW = ({ swing: s, locks, cape }) => (p) => {
  if (cape) return p[1] > 1.12 ? { head: 1 } : (() => { const h = ramp(p[1], 1.04, 1.12), out = { head: h }; for (const [k, v] of Object.entries(top([p[0] * 0.7, Math.min(p[1], 1.03), p[2]]))) out[k] = (out[k] ?? 0) + v * (1 - h); return out; })();
  if (s) { const [a, b] = s(p); return { head: 1 - a, tail1: a * (1 - b), tail2: a * b }; }
  if (locks) { const a = locks(p); return { head: 1 - a, [`lock${side(p)}`]: a }; }
  return { head: 1 };
};

// ---------------------------------------------------------------- Face and extras
const brows = twin(lock([[0.036, 1.341, 0.2], [0.069, 1.3465, 0.2], [0.104, 1.329, 0.2]].map(([x, y]) => add(hit(face, [x, y, 0.4], [0, 0, -1]), [0, 0, 1], 0.001)), (t) => 0.0058 * (0.55 + 0.75 * sin(PI * (0.12 + 0.75 * t))), () => 0.0042, () => [0, 0, 1], 10));
const eyeAt = [0.0655, 1.263, 0.16], eyeOut = unit([0.3, -0.02, 1]);
/** The glasses are bent around the face a little. */
const bent = (x, z) => z - 0.1845 + 0.27 * max(0, abs(x) - 0.024);
const temples = twin(lock([[0.111, 1.272, 0.159], [0.15, 1.273, 0.115], [0.1755, 1.271, 0.03], [0.176, 1.255, -0.03]], () => 0.0058, () => 0.0046, () => [1, 0, 0], 12)), bridge = lock([[-0.03, 1.268, 0.186], [0, 1.277, 0.19], [0.03, 1.268, 0.186]], () => 0.0036, () => 0.0036, () => [0, 0, 1], 8);
const roundLens = (x, y, z) => { const q = hypot(x - 0.0675, y - 1.262) - 0.0455; return hypot(q, bent(x, z)) - 0.0048; };
const squareLens = (x, y, z) => { const a = abs(x - 0.0675) - 0.026, b = abs(y - 1.262) - 0.018, q = hypot(max(a, 0), max(b, 0)) + Math.min(max(a, b), 0) - 0.021; return hypot(q, bent(x, z)) - 0.0056; };

const mirrorUv = (list) => [list[0], { ...list[0], points: list[0].points.map(([x, y, z]) => [-x, y, z]), normals: list[0].normals.map(([x, y, z]) => [-x, y, z]), index: [...list[0].index].reverse() }];
const plainUv = (s, t) => [s, t];
const onFace = (at, out, w, h, lift, n = 8, m = 8) => sheet(headSkin, at, out, w, h, lift, plainUv, n, m);
const HEADBOX = [[-0.22, 0.96, -0.22], [0.22, 1.5, 0.22]], HAIRBOX = [[-0.3, 0.84, -0.36], [0.3, 1.63, 0.26]], TOPBOX = [[-0.46, 0.58, -0.2], [0.46, 1.12, 0.2]], LEGBOX = [[-0.24, -0.01, -0.24], [0.24, 0.8, 0.24]], BAGBOX = [[-0.2, 0.62, -0.34], [0.2, 1.08, 0.16]];
/** 1 = as light as the colour itself, less = darker, tint: share of the second colour */
const blush = (p) => 0.9 * Math.exp(-((abs(p[0]) - 0.098) ** 2 + (p[1] - 1.2) ** 2) / 0.0011) * ramp(p[2], 0.04, 0.09) + 0.55 * Math.exp(-(p[0] ** 2 + (p[1] - 1.222) ** 2 + (p[2] - 0.172) ** 2) / 0.0004) + 0.7 * ramp(abs(p[0]), 0.165, 0.185) * ramp(p[1], 1.2, 1.25);
const handTint = (p) => 0.6 * ramp(armT(p).t, 0.42, 0.47);
const strand = (n) => (p) => { const a = atan2(p[0], p[2] + 0.01); return 0.5 + 0.5 * sin(n * a + 2 * sin(3 * a) + 6 * p[1]); };
const part = (name, slot, f, box, tris, weights, more = {}) => ({ name, slot, f, box, tris, weights, cell: 0.005, ...more });
/** Things that throw their soft shadow on others */
export const AROUND = { body: either(skinHead, grow(torso, 0.012)), low: either(seat, twin(legsOf(0.066, 0.052, 0.046, 0.1)), soleShape), arms: either(grow(torso, 0.012), twin(arm(bare))) };

export const PARTS = [
  part('head', 'skin', carve(0.01, skinHead, below(1.0)), HEADBOX, 1400, trunk, { cell: 0.004, tint: blush, around: AROUND.body }),
  part('arms', 'skin', arm(common(0.01, bare, below(0.94))), [[0.09, 0.5, -0.07], [0.55, 1.07, 0.1]], 420, armOnly, { cell: 0.0035, both: true, tint: handTint, reach: 0.04 }),
  part('legs', 'skin', leg, [[0, 0.03, -0.09], [0.16, 0.7, 0.09]], 170, legs, { both: true }),
  part('brows', 'brow', brows, [[-0.13, 1.28, 0.08], [0.13, 1.37, 0.2]], 90, only('brow'), { cell: 0.0022, lod: false }),
  ...Object.entries(HAIR).flatMap(([name, h]) => [
    part(`hair-${name}`, 'hair', h.hair, HAIRBOX, { short: 2300, curls: 2600, locs: 2450, tousled: 2300, braids: 2300, afro: 1700, puffs: 1900, buzz: 500, scarf: 1500 }[name] ?? 2000, hairW(h), { cell: 0.0045, tint: strand(name === 'scarf' ? 0 : 13), around: either(h.hair, skinHead), reach: 0.06, error: 0.05, keep: 0.12 }),
    ...(h.tie ? [part(`hair-${name}`, 'tie', h.tie, HAIRBOX, 200, hairW(h), { cell: 0.0035 })] : [])]),

  part('top-tee', 'top', tee, TOPBOX, 1000, top, { stripes: true }), part('top-tee', 'trim', collar(0.0095, 0.0695, smoothShirt(0.013, short)), TOPBOX, 160, top, { cell: 0.004, keep: 0.1 }),
  part('top-long', 'top', longTop, TOPBOX, 1200, top, { stripes: true }), part('top-long', 'trim', collar(0.0105, 0.0695, smoothShirt(0.013, long)), TOPBOX, 160, top, { cell: 0.004, keep: 0.1 }),
  part('top-hoodie', 'top', melt(0.012, sweat, hood), TOPBOX, 1500, top, { stripes: true }), part('top-hoodie', 'top', pouch, TOPBOX, 160, top), part('top-hoodie', 'trim', either(cuff(0.0405, 0.676, 0.646), waistband), TOPBOX, 380, top, { cell: 0.004, keep: 0.08, error: 0.04 }), part('top-hoodie', 'white', strings, [[-0.06, 0.87, 0.05], [0.06, 1.05, 0.15]], 80, top, { cell: 0.003, lod: false, keep: 0.1, error: 0.05 }),
  part('top-jacket', 'top', jacket, TOPBOX, 1300, top, { stripes: true }), part('top-jacket', 'trim', either(cuff(0.0405, 0.676, 0.646), jacketBand, jacketCollar), TOPBOX, 560, top, { cell: 0.004, keep: 0.1 }), part('top-jacket', 'white', either(common(0.004, grow(hanging, 0.0145), common(0.002, above(0.63), common(0.002, below(1.07), common(0.002, (x) => abs(x) - 0.085, half([0, 0, 0.03], [0, 0, 1]))))), collar(0.0075, 0.0655, smoothShirt(0.0145, long))), TOPBOX, 300, top, { cell: 0.004 }), part('top-jacket', 'white', buttons, TOPBOX, 64, top, { cell: 0.0025, lod: false }),

  part('low-jeans', 'low', jeans, LEGBOX, 700, legs), part('low-jeans', 'low2', turnup, LEGBOX, 160, legs, { cell: 0.004, keep: 0.1 }),
  part('low-joggers', 'low', joggers, LEGBOX, 700, legs), part('low-joggers', 'low2', jogCuff, LEGBOX, 160, legs, { cell: 0.004 }),
  part('low-shorts', 'low', shorts, LEGBOX, 600, legs),
  part('low-skirt', 'low', skirt, LEGBOX, 900, skirtW, { cell: 0.0045, keep: 0.1, error: 0.05 }), part('low-skirt', 'tights', tights, LEGBOX, 480, legs),
  part('socks', 'white', either(sock, sockTop), LEGBOX, 200, legs, { cell: 0.004 }),
  part('shoes', 'sole', soleShape, [[0.02, -0.01, -0.09], [0.15, 0.06, 0.16]], 130, shoeW, { cell: 0.0035, both: true, keep: 0.2 }), part('shoes', 'shoe', either(shoeBody, tongue), [[0.02, 0, -0.09], [0.15, 0.14, 0.16]], 280, shoeW, { cell: 0.0035, both: true, keep: 0.2 }), part('shoes', 'sole', either(toecap, laces), [[0.02, 0.01, -0.09], [0.15, 0.14, 0.16]], 110, shoeW, { cell: 0.0025, both: true, lod: false, keep: 0.08, error: 0.04 }),

  part('bag', 'bag', either(bag, sidePockets), BAGBOX, 560, only('chest'), { around: either(bag, pocket, grow(torso, 0.012)) }), part('bag', 'bag2', either(pocket, handle), BAGBOX, 260, only('chest'), { cell: 0.004, keep: 0.2, around: either(bag, pocket) }),
  part('bag', 'bag2', strap, BAGBOX, 280, top, { cell: 0.004, keep: 0.2 }), part('bag', 'shine', either(zipper, reflector), BAGBOX, 80, only('chest'), { cell: 0.0025, keep: 0.05, lod: false }), part('bag', 'charm', charm, BAGBOX, 80, only('chest'), { cell: 0.0022, keep: 0.05, lod: false }),

  part('glasses-round', 'frame', either(twin(roundLens), temples, bridge), [[-0.2, 1.19, -0.05], [0.2, 1.33, 0.21]], 340, head, { cell: 0.003, lod: 0.5, keep: 0.15, error: 0.04 }),
  part('glasses-square', 'frame', either(twin(squareLens), temples, bridge), [[-0.2, 1.19, -0.05], [0.2, 1.33, 0.21]], 340, head, { cell: 0.003, lod: 0.5, keep: 0.15, error: 0.04 }),

  ...[['eyes', 'eye', 0.0011], ['blink', 'blink', 0.0024], ['glad', 'glad', 0.0024]].map(([name, slot, lift]) => ({ name: 'head', slot, tint: blush, around: AROUND.body, sheets: mirrorUv([onFace(eyeAt, eyeOut, 0.094, 0.104, lift, 6, 6)]), weights: only(name) })),
  ...[['smile', 0.0012], ['laugh', 0.0014]].map(([name, lift]) => ({ name: 'head', slot: name, tint: blush, around: AROUND.body, sheets: [onFace([0, 1.166, 0.15], [0, -0.12, 1], 0.11, 0.082, lift, 8, 5)], weights: only(name) })),
  { name: 'freckles', slot: 'freckles', tint: blush, around: AROUND.body, sheets: [onFace([0, 1.213, 0.16], [0, 0, 1], 0.2, 0.05, 0.0006, 14, 4)], weights: head },
  { name: 'plaster', slot: 'plaster', tint: blush, around: AROUND.body, sheets: [onFace([0.1, 1.193, 0.13], [0.62, 0, 1], 0.05, 0.05, 0.0012, 6, 6)], weights: head },
  { name: 'print-shirt', slot: 'print', around: AROUND.body, reach: 0.05, sheets: [sheet(either(tee, longTop), [0, 0.875, 0.1], [0, 0.06, 1], 0.135, 0.135, 0.0022, plainUv, 7, 7)], weights: top },
  { name: 'print-hoodie', slot: 'print', around: sweat, reach: 0.05, sheets: [sheet(sweat, [0, 0.86, 0.11], [0, 0.06, 1], 0.12, 0.12, 0.0022, plainUv, 7, 7)], weights: top },
];
/** How far along the sleeve or the body a point of a top is, for stripes */
export const along = (p) => { const { t, off } = armT(p), a = clamp(Math.min(t / 0.08 + 0.42, (0.105 - off) / 0.05)); return [a, mix((1.05 - p[1]) / 0.5, (t + 0.05) / 0.5, a)]; };
