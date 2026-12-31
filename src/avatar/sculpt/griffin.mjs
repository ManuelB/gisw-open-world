// The mascot: a young griffin, front half bird, back half lion, in a red jumper. One metre tall, looking to +z, the left hand at +x.
// Sculpted with the arms 30 degrees down and the wings half open.
import { add, ball, carve, common, cone, cross, egg, either, grow, half, hit, lock, melt, mix, ramp, sheet, turned, twin, unit, warp } from './sdf.mjs';

const { sin, cos, PI, abs, atan2, hypot } = Math, TILT = PI / 3, D = PI / 180;
const S = [0.112, 0.485, 0.008], C = [0, 0.75, 0.005];
const swing = ([x, y, z]) => { const dx = x - S[0], dy = y - S[1]; return [S[0] + dx * cos(TILT) - dy * sin(TILT), S[1] + dx * sin(TILT) + dy * cos(TILT), z]; };
const sides = (list) => list.flatMap(([name, parent, [x, y, z]]) => [[`${name}_l`, parent.replace('*', '_l'), [x, y, z]], [`${name}_r`, parent.replace('*', '_r'), [-x, y, z]]]);
const ELBOW = [0.112, 0.4, 0.008], WRIST = [0.112, 0.312, 0.014], WING = [0.062, 0.455, -0.115], WINGTIP = [0.19, 0.56, -0.19];
export const BONES = [
  ['hips', null, [0, 0.25, 0]], ['chest', 'hips', [0, 0.37, 0]], ['head', 'chest', [0, 0.575, 0]], ['jaw', 'head', [0, 0.7, 0.155]], ['crest', 'head', [0, 0.91, -0.01]],
  ...sides([['ear', 'head', [0.118, 0.885, -0.02]], ['arm', 'chest', S], ['fore', 'arm*', swing(ELBOW)], ['hand', 'fore*', swing(WRIST)], ['leg', 'hips', [0.076, 0.2, 0]], ['foot', 'leg*', [0.082, 0.062, 0]], ['wing', 'chest', WING], ['tip', 'wing*', WINGTIP], ['brow', 'head', [0.085, 0.84, 0.17]]]),
  ['tail1', 'hips', [0, 0.235, -0.115]], ['tail2', 'tail1', [0, 0.2, -0.225]], ['tail3', 'tail2', [0, 0.265, -0.345]],
  ...['eyes', 'blink', 'glad'].map((name) => [name, 'head', [0, 0.76, 0]]),
];
const only = (bone) => () => ({ [bone]: 1 }), side = (p) => (p[0] >= 0 ? '_l' : '_r');
const above = (y) => half([0, y, 0], [0, 1, 0]), below = (y) => half([0, y, 0], [0, -1, 0]), arm = (f) => turned(f, S, 0, 0, TILT);

// ---------------------------------------------------------------- Head
const skull = melt(0.06, egg(C, [0.196, 0.172, 0.178]), twin(ball(0.092, 0.688, 0.082, 0.088)), egg([0, 0.71, 0.13], [0.075, 0.055, 0.06]));
/** Point over the head: angle around (0 = front, 90 = left), angle up, distance from the surface */
const on = (around, up, lift = 0.01) => { const o = [sin(around * D) * cos(up * D), sin(up * D), cos(around * D) * cos(up * D)], p = hit(skull, add(C, o, 0.4), o.map((c) => -c)); return add(p, o, lift); };
const outward = (_, p) => add(p, C, -1);
/** A soft feather: narrow, wide, pointed */
const feather = (points, w, t, up = outward, n = 9) => lock(points, (s) => w * (0.5 + 0.62 * sin(PI * Math.min(1, 0.12 + s * 0.8))) * (1 - 0.55 * ramp(s, 0.72, 1)), (s) => t * (1 - 0.5 * s), up, n);
const crest = [[0, 0.055, 0.044, 0.135, 0], [-0.034, 0.04, 0.036, 0.1, 0.01], [0.036, 0.04, 0.036, 0.108, 0.01], [-0.062, 0.02, 0.03, 0.06, 0.02], [0.064, 0.02, 0.03, 0.066, 0.02], [0.004, 0.095, 0.032, 0.062, -0.01]].map(([x, z, w, h, back]) => feather([[x * 0.45, 0.888, z], [x * 0.85, 0.915 + h * 0.5, z - 0.018 - back], [x * 1.55, 0.918 + h, z - 0.085 - back]], w * 0.72, 0.017, () => [x * 3, 0.35, 1]));
const cheek = twin(either(...[[58, -14, 82, -20, 0.05], [62, -30, 88, -42, 0.046], [66, 4, 94, 4, 0.036]].map(([a, u, b, v, l]) => feather([on(a, u, -0.006), on((a + b) / 2, (u + v) / 2, 0.016), on(b, v, l)], 0.034, 0.017))));
const nape = [180, 150, -150, 122, -122].map((a, i) => feather([on(a, 66, -0.024), on(a, 32, 0.002), on(a, 0, 0.016), on(a, -34 - (i % 2) * 5, 0.036)], 0.056, 0.019, outward, 12));
const headShape = melt(0.007, melt(0.022, skull, cheek, ...nape), ...crest);
const ear = twin(carve(0.012, turned(egg([0.128, 0.945, -0.02], [0.044, 0.088, 0.03]), [0.118, 0.885, -0.02], 0.1, 0, -0.38), turned(egg([0.128, 0.945, 0.012], [0.026, 0.06, 0.022]), [0.118, 0.885, -0.02], 0.1, 0, -0.38)));
const inner = twin(turned(egg([0.128, 0.94, -0.012], [0.028, 0.058, 0.012]), [0.118, 0.885, -0.02], 0.1, 0, -0.38));
// Ruff of feathers over the collar
const ruff = either(...Array.from({ length: 15 }, (_, i) => { const a = (i * 360) / 15, x = sin(a * D), z = cos(a * D), low = i % 2; return feather([[x * 0.085, 0.612, z * 0.08], [x * 0.128, 0.574, z * 0.118], [x * (0.158 + 0.008 * low), 0.532 - 0.012 * low, z * (0.146 + 0.008 * low)]], 0.036, 0.015, () => [x, 0.75, z], 7); }));

const beakTop = melt(0.018, egg([0, 0.727, 0.182], [0.056, 0.036, 0.058]), cone([0, 0.728, 0.2], [0, 0.706, 0.246], 0.031, 0.02), cone([0, 0.706, 0.246], [0, 0.678, 0.254], 0.018, 0.0065));
const upper = carve(0.004, beakTop, (x, y, z) => (y - (0.7005 + 0.35 * x * x * 12 - 0.1 * ramp(z, 0.225, 0.25) * 0.3)) * 0.85);
const lower = common(0.005, melt(0.012, egg([0, 0.702, 0.18], [0.047, 0.03, 0.05]), cone([0, 0.696, 0.19], [0, 0.692, 0.222], 0.022, 0.012)), (x, y) => (y - (0.6985 + 4.2 * x * x)) * 0.85);
const nostrils = twin(egg([0.02, 0.742, 0.224], [0.0065, 0.0045, 0.0065]));
const gullet = common(0.004, egg([0, 0.7, 0.172], [0.043, 0.026, 0.05]), (x, y) => y - 0.7035), tongue = egg([0, 0.7, 0.186], [0.022, 0.007, 0.032]);
const brow = twin(lock([[0.054, 0.856, 0.3], [0.084, 0.867, 0.3], [0.115, 0.85, 0.3]].map(([x, y]) => add(hit(skull, [x, y, 0.5], [0, 0, -1]), [0, 0, 1], 0.004)), (t) => 0.0078 * (0.55 + 0.7 * sin(PI * (0.15 + 0.7 * t))), () => 0.0065, () => [0, 0, 1], 9));

// ---------------------------------------------------------------- Body
const body = melt(0.05, egg([0, 0.4, 0], [0.124, 0.16, 0.112]), egg([0, 0.3, 0.012], [0.146, 0.13, 0.135]));
const bottom = melt(0.04, egg([0, 0.262, 0.004], [0.142, 0.105, 0.13]), twin(cone([0.076, 0.215, 0.004], [0.081, 0.07, 0], 0.066, 0.047)));
const paw = melt(0.014, egg([0.086, 0.036, 0.03], [0.053, 0.038, 0.066]), ...[-0.031, 0, 0.031].map((x) => egg([0.088 + x, 0.026, 0.09 - abs(x) * 0.35], [0.0205, 0.025, 0.027])));
const pawShape = common(0.006, paw, above(0.0));
const sleeve = arm(melt(0.03, cone(S, ELBOW, 0.054, 0.05), cone(ELBOW, [0.112, 0.34, 0.012], 0.05, 0.045)));
const folds = (x, y, z) => 0.0026 * sin(34 * y + 11 * x + 13 * z + 2 * sin(17 * x)) * ramp(y, 0.5, 0.36) + 0.0024 * sin(60 * (abs(x) * 0.7 - y * 0.7)) * ramp(abs(x), 0.15, 0.19);
const jumper = common(0.012, warp(melt(0.024, grow(body, 0.017), twin(sleeve), cone([0, 0.5, 0], [0, 0.575, 0], 0.09, 0.082)), folds), above(0.24));
const rib = (f, n, about = 0) => warp(f, (x, y, z) => 0.0011 * cos(n * atan2(z, x - about)));
const band = rib(common(0.007, grow(body, 0.0215), common(0.007, above(0.212), below(0.254))), 40);
const cuffs = twin(arm(warp(common(0.006, cone([0.112, 0.35, 0.012], [0.112, 0.3, 0.014], 0.052, 0.044), below(0.337)), (x, y, z) => 0.0009 * cos(15 * atan2(z - 0.012, x - 0.112)))));
// Bird hands, but soft ones: palm, three fingers, thumb
const hand = arm(melt(0.012, egg([0.112, 0.274, 0.016], [0.026, 0.036, 0.034]), ...[[-0.022, 0.222], [0.003, 0.21], [0.028, 0.222]].map(([z, y]) => melt(0.006, cone([0.112, 0.262, 0.016 + z * 0.8], [0.108, y + 0.012, 0.016 + z * 1.15], 0.0165, 0.0145), cone([0.108, y + 0.012, 0.016 + z * 1.15], [0.098, y, 0.016 + z * 1.2], 0.0135, 0.0085))), cone([0.108, 0.285, 0.042], [0.098, 0.254, 0.064], 0.0155, 0.0105)));

// ---------------------------------------------------------------- Wings and tail
const along = unit(add(WINGTIP, WING, -1)), across = unit(cross(along, [0.25, 0.1, 1])), flat = cross(along, across), down = across[1] < 0 ? across : across.map((c) => -c);
const at = (t, d, lift = 0) => add(add(add(WING, along, t), down, d), flat, lift);
const wing = (() => {
  const quills = Array.from({ length: 5 }, (_, i) => { const t = 0.055 + i * 0.04, long = [0.115, 0.145, 0.17, 0.175, 0.15][i], lean = [0.25, 0.4, 0.62, 0.95, 1.45][i], u = unit(add(down, along, lean)); return feather([at(t, 0.005), add(at(t, 0.005), u, long * 0.55), add(at(t, 0.005), u, long)], 0.035, 0.0095, () => flat, 8); });
  const small = Array.from({ length: 4 }, (_, i) => { const t = 0.045 + i * 0.045, u = unit(add(down, along, 0.45 + i * 0.12)); return feather([at(t, -0.005, 0.004), add(at(t, 0, 0.011), u, 0.045), add(at(t, 0, 0.004), u, 0.082)], 0.033, 0.0125, () => flat, 7); });
  return melt(0.012, lock([at(-0.02, 0), at(0.08, -0.026), at(0.2, 0.0)], (s) => 0.034 - 0.012 * s, (s) => 0.024 - 0.008 * s, () => flat, 8), either(...quills), either(...small));
})();
const tailPath = [[0, 0.25, -0.09], [0, 0.205, -0.2], [0, 0.215, -0.31], [0, 0.315, -0.375], [0, 0.42, -0.36]];
const tail = lock(tailPath, (t) => 0.026 - 0.008 * t, (t) => 0.026 - 0.008 * t, () => [1, 0, 0], 20);
const tuft = melt(0.014, egg([0, 0.44, -0.352], [0.036, 0.05, 0.036]), ...[0, 72, 144, 216, 288].map((a) => { const x = sin(a * D), z = cos(a * D); return feather([[x * 0.012, 0.41, -0.358 + z * 0.012], [x * 0.04, 0.45, -0.352 + z * 0.04], [x * 0.012, 0.53 - 0.012 * (a % 5), -0.325 + z * 0.012]], 0.026, 0.02, () => [x, 0.1, z], 7); }));

// ---------------------------------------------------------------- Which bone moves which point
const armT = (p) => { const x = abs(p[0]) - S[0], y = p[1] - S[1], t = x * sin(TILT) - y * cos(TILT); return { t, off: hypot(x - t * sin(TILT), y + t * cos(TILT), p[2]) }; };
const trunk = ([, y]) => { const a = ramp(y, 0.27, 0.4), b = ramp(y, 0.55, 0.6); return { hips: 1 - a, chest: a * (1 - b), head: a * b }; };
const armOnly = (p) => { const { t } = armT(p), s = side(p), e = ramp(t, 0.055, 0.115), w = ramp(t, 0.158, 0.182); return { [`arm${s}`]: 1 - e, [`fore${s}`]: e * (1 - w), [`hand${s}`]: e * w }; };
const top = (p) => { const { t, off } = armT(p), wide = mix(0.09, 0.062, ramp(t, 0.02, 0.1)), a = ramp(t, -0.045, 0.05) * (1 - ramp(off, wide - 0.008, wide + 0.024)), out = {}; for (const [k, v] of Object.entries(trunk(p))) out[k] = v * (1 - a); for (const [k, v] of Object.entries(armOnly(p))) out[k] = v * a; return out; };
const legs = (p) => { const d = ramp(p[1], 0.215, 0.14), l = ramp(p[0], -0.015, 0.015), f = ramp(p[1], 0.075, 0.045); return { hips: 1 - d, leg_l: d * l * (1 - f), leg_r: d * (1 - l) * (1 - f), foot_l: d * l * f, foot_r: d * (1 - l) * f }; };
const wings = (p) => { const v = add([abs(p[0]), p[1], p[2]], WING, -1), t = v[0] * along[0] + v[1] * along[1] + v[2] * along[2], k = ramp(t, 0.09, 0.2); return { [`wing${side(p)}`]: 1 - k, [`tip${side(p)}`]: k }; };
const tails = (p) => { const t = ramp(p[2], -0.13, -0.09) , a = p[1] < 0.24 || p[2] > -0.2 ? ramp(p[2], -0.17, -0.27) : 1, b = ramp(p[1], 0.23, 0.31) * ramp(p[2], -0.28, -0.32); return { hips: t * 0.5, tail1: (1 - t * 0.5) * (1 - a), tail2: (1 - t * 0.5) * a * (1 - b), tail3: (1 - t * 0.5) * a * b }; };
const headW = (p) => { const c = ramp(p[1], 0.915, 0.97) * ramp(abs(p[0]), 0.1, 0.06); return { head: 1 - c, crest: c }; };

// ---------------------------------------------------------------- Parts. The second colour of the fur is cream.
const near = (p, [x, y, z], a, b) => ramp(hypot(abs(p[0]) - x, p[1] - y, p[2] - z), b, a);
const mask = (p) => Math.min(1, Math.max(near(p, [0.082, 0.762, 0.165], 0.07, 0.1), near(p, [0.05, 0.69, 0.17], 0.065, 0.1), 0.75 * ramp(p[1], 0.6, 0.56)));
const tips = (p) => 0.85 * ramp(p[1], 0.565, 0.532), toes = (p) => ramp(p[2], 0.05, 0.085);
const plume = (p) => { const v = add([abs(p[0]), p[1], p[2]], WING, -1), d = v[0] * down[0] + v[1] * down[1] + v[2] * down[2], t = v[0] * along[0] + v[1] * along[1] + v[2] * along[2]; return ramp(Math.max(d, t * 0.55 + d * 0.5), 0.07, 0.135); };
const uv = (s, t) => [s, t], mirrorSheet = (m) => ({ ...m, points: m.points.map(([x, y, z]) => [-x, y, z]), normals: m.normals.map(([x, y, z]) => [-x, y, z]), index: [...m.index].reverse() });
const eyeSheet = (lift) => { const one = sheet(skull, [0.086, 0.766, 0.15], unit([0.36, 0.05, 1]), 0.125, 0.135, lift, uv, 6, 6); return [one, mirrorSheet(one)]; };
const HEADBOX = [[-0.31, 0.53, -0.3], [0.31, 1.1, 0.24]], BODYBOX = [[-0.36, 0.16, -0.2], [0.36, 0.62, 0.2]], WINGBOX = [[0.02, 0.24, -0.36], [0.42, 0.72, -0.04]];
const part = (name, slot, f, box, tris, weights, more = {}) => ({ name, slot, f, box, tris, weights, cell: 0.0045, ...more });
const withRuff = either(headShape, ruff);
export const PARTS = [
  part('head', 'fur', headShape, HEADBOX, 2900, headW, { tint: mask, around: withRuff, keep: 0.25 }), part('head', 'fur', ear, HEADBOX, 360, (p) => ({ [`ear${side(p)}`]: 1 }), { around: either(headShape, ear), cell: 0.004 }), part('head', 'inner', inner, HEADBOX, 160, (p) => ({ [`ear${side(p)}`]: 1 }), { cell: 0.004, around: ear, reach: 0.03, lod: 0.4 }),
  part('head', 'ruff', ruff, HEADBOX, 1000, only('head'), { tint: tips, around: either(withRuff, jumper), reach: 0.05, keep: 0.25 }),
  part('head', 'beak', upper, [[-0.09, 0.62, 0.08], [0.09, 0.8, 0.29]], 420, only('head'), { cell: 0.0028, around: either(skull, upper), reach: 0.05, tint: (p) => 0.7 * ramp(p[1], 0.7, 0.67) }), part('head', 'beak', lower, [[-0.09, 0.62, 0.08], [0.09, 0.8, 0.29]], 240, only('jaw'), { cell: 0.0028, around: either(skull, lower), reach: 0.05, tint: () => 0.35 }),
  part('head', 'dark', nostrils, [[-0.04, 0.72, 0.2], [0.04, 0.76, 0.25]], 60, only('head'), { cell: 0.0015, lod: false }), part('head', 'gullet', gullet, [[-0.07, 0.65, 0.1], [0.07, 0.73, 0.25]], 90, only('jaw'), { cell: 0.003, lod: false }), part('head', 'tongue', tongue, [[-0.05, 0.68, 0.13], [0.05, 0.72, 0.24]], 90, only('jaw'), { cell: 0.0025, lod: false }),
  part('head', 'brow', brow, [[-0.15, 0.8, 0.1], [0.15, 0.9, 0.24]], 120, (p) => ({ [`brow${side(p)}`]: 1 }), { cell: 0.0025, lod: false }),
  part('body', 'jumper', jumper, BODYBOX, 1250, top, { around: either(jumper, ruff) }), part('body', 'trim', either(band, cuffs), BODYBOX, 520, top, { cell: 0.004, keep: 0.12, around: either(jumper, bottom) }),
  part('body', 'fur', bottom, [[-0.2, 0.04, -0.18], [0.2, 0.4, 0.18]], 420, legs, { around: either(bottom, grow(jumper, 0.004)) }), part('body', 'fur', pawShape, [[0.01, -0.012, -0.06], [0.17, 0.1, 0.14]], 420, legs, { both: true, cell: 0.0035, tint: toes, around: either(pawShape, bottom) }),
  part('body', 'hand', hand, [[0.1, 0.1, -0.06], [0.42, 0.56, 0.12]], 320, armOnly, { both: true, cell: 0.0032, tint: (p) => 0.75 * ramp(armT(p).t, 0.22, 0.27), reach: 0.04 }),
  part('body', 'wing', wing, WINGBOX, 700, wings, { both: true, cell: 0.0035, tint: plume, reach: 0.045, keep: 0.25 }),
  part('body', 'fur', tail, [[-0.06, 0.14, -0.43], [0.06, 0.45, -0.06]], 260, tails, { cell: 0.004, around: either(tail, bottom) }), part('body', 'tuft', tuft, [[-0.1, 0.37, -0.46], [0.1, 0.57, -0.24]], 360, only('tail3'), { cell: 0.004, tint: (p) => 0.8 * ramp(p[1], 0.45, 0.4) }),
  ...[['eyes', 'eye', 0.0012], ['blink', 'blink', 0.0022], ['glad', 'glad', 0.0022]].map(([bone, slot, lift]) => ({ name: 'head', slot, tint: mask, around: withRuff, sheets: eyeSheet(lift), weights: only(bone) })),
  { name: 'body', slot: 'print', around: jumper, reach: 0.05, sheets: [sheet(jumper, [0, 0.405, 0.1], [0, 0.1, 1], 0.14, 0.14, 0.0022, uv, 7, 7)], weights: top },
];
