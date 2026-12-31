// The mascot: the griffin of the school as everybody knows it, a plush suit with a big white eagle head. 1.7 m tall, looking to +z, the left hand at +x.
// Sculpted with the arms 30 degrees down, the wings hanging like a cape and the beak open.
import { add, carve, common, cone, cross, cushion, egg, either, grow, half, hit, lock, melt, mix, ramp, ring, sheet, turned, twin, unit, warp } from './sdf.mjs';

const { sin, cos, PI, abs, atan2, hypot, exp } = Math, TILT = PI / 3, D = PI / 180;
const S = [0.165, 1.055, 0], ELBOW = [0.165, 0.85, 0], WRIST = [0.165, 0.665, 0.004], HIP = [0.105, 0.58, 0], KNEE = [0.138, 0.335, 0.012], ANKLE = [0.148, 0.095, 0];
const EAR = [0.192, 1.53, -0.012], WING = [0.085, 1.045, -0.176], JAW = [0, 1.299, 0.176];
const swing = ([x, y, z]) => { const dx = x - S[0], dy = y - S[1]; return [S[0] + dx * cos(TILT) - dy * sin(TILT), S[1] + dx * sin(TILT) + dy * cos(TILT), z]; };
const sides = (list) => list.flatMap(([name, parent, [x, y, z]]) => [[`${name}_l`, parent.replace('*', '_l'), [x, y, z]], [`${name}_r`, parent.replace('*', '_r'), [-x, y, z]]]);

// The wing is a flat piece of cloth: u goes outwards, v down, l to the front
const down = unit([0.3, -1, -0.17]), front = unit(cross(down, unit([1, 0.3, 0]))), across = cross(front, down);
const onWing = (u, v, l = 0) => add(add(add(WING, across, u), down, v), front, l);
const wingAt = (x, y, z) => { const a = x - WING[0], b = y - WING[1], c = z - WING[2]; return [a * across[0] + b * across[1] + c * across[2], a * down[0] + b * down[1] + c * down[2], a * front[0] + b * front[1] + c * front[2]]; };

export const BONES = [
  ['hips', null, [0, 0.64, 0]], ['chest', 'hips', [0, 0.86, 0]], ['head', 'chest', [0, 1.185, 0]], ['jaw', 'head', JAW],
  ...sides([['ear', 'head', EAR], ['lobe', 'head', EAR], ['arm', 'chest', S], ['fore', 'arm*', swing(ELBOW)], ['hand', 'fore*', swing(WRIST)], ['leg', 'hips', HIP], ['shin', 'leg*', KNEE], ['foot', 'shin*', ANKLE], ['wing', 'chest', WING], ['tip', 'wing*', onWing(0.05, 0.27)]]),
  ...['eyes', 'blink', 'glad'].map((name) => [name, 'head', [0, 1.455, 0]]),
];
const only = (bone) => () => ({ [bone]: 1 }), side = (p) => (p[0] >= 0 ? '_l' : '_r');
const above = (y) => half([0, y, 0], [0, 1, 0]), arm = (f) => turned(f, S, 0, 0, TILT);

// ---------------------------------------------------------------- Head: a tall cushion with a flat top, a little narrower at the neck
const width = (y) => 1.02 - 0.09 * ramp(y, 1.405, 1.625) - 0.13 * ramp(y, 1.345, 1.145);
const box = cushion([0, 1.35, 0], [0.224, 0.262, 0.212], 0.17, 0.11);
const cushioned = (x, y, z) => { const w = width(y); return box(x / w, y + 0.35 * (x * x + z * z), z / w) * 0.84; };
const skull = melt(0.05, cushioned, cone([0, 1.205, 0], [0, 1.095, 0], 0.168, 0.16));
const leaf = (points, w, t) => lock(points, (s) => w * (s < 0.55 ? 0.45 + 0.55 * ramp(s, -0.1, 0.55) : Math.sqrt(1 - 0.78 * ((s - 0.55) / 0.45) ** 2)), (s) => t * (1 - 0.35 * ramp(s, 0.4, 1)), () => [0.12, 0, 1], 24);
/** An ear is a soft leaf with a hollow in front */
const ear = (points, w) => carve(0.022, leaf(points, w, 0.021), leaf(points.map((p, i) => add(p, [0, 0, 1], i ? 0.03 : 0.05)), w * 0.7, 0.0125));
const upperEar = twin(ear([[0.182, 1.533, -0.012], [0.226, 1.59, -0.006], [0.278, 1.636, -0.01], [0.342, 1.656, -0.024]], 0.05));
const lowerEar = twin(ear([[0.192, 1.525, -0.01], [0.254, 1.516, 0.002], [0.306, 1.477, 0.008], [0.336, 1.412, 0.002]], 0.046));

// ---------------------------------------------------------------- Beak
const dome = melt(0.06, egg([0, 1.333, 0.15], [0.166, 0.106, 0.208]), egg([0, 1.357, 0.16], [0.116, 0.124, 0.204]));
const hooked = melt(0.06, dome, cone([0, 1.32, 0.315], [0, 1.28, 0.358], 0.064, 0.032));
const lip = (x, z) => 1.295 + 0.007 * exp(-(((abs(x) - 0.085) / 0.045) ** 2)) * ramp(z, 0.16, 0.24) - 0.04 * exp(-((x / 0.06) ** 2)) * ramp(z, 0.25, 0.35);
const upper = carve(0.014, hooked, (x, y, z) => (y - lip(x, z)) * 0.8);
// The lower beak hangs open. It is a scoop: a yellow rim around the dark
const OPEN = 0.6, chin = egg([0, 1.307, 0.15], [0.161, 0.08, 0.198]), scoop = turned(chin, JAW, OPEN);
const lower = turned(carve(0.008, common(0.014, chin, (x, y) => (y - 1.302) * 0.95), egg([0, 1.31, 0.15], [0.138, 0.056, 0.174])), JAW, OPEN);
const gullet = common(0.012, either(grow(scoop, -0.017), grow(hooked, -0.018)), (x, y, z) => (y - lip(x, z) - 0.012) * 0.8);
const nostrils = twin((() => { const p = hit(upper, [0.036, 1.605, 0.4], unit([0, -1, -0.95])); return turned(egg(p, [0.0062, 0.005, 0.0125]), p, 0.75, 0.35, 0); })());

// ---------------------------------------------------------------- Suit
const trunk = melt(0.07, egg([0, 0.7, 0.004], [0.232, 0.2, 0.188]), egg([0, 0.9, 0.004], [0.198, 0.27, 0.166]), cone([-0.115, 1.055, -0.004], [0.115, 1.055, -0.004], 0.092));
const trousers = melt(0.03, ...[1, -1].map((s) => { const at = ([x, y, z]) => [s * x, y, z]; return melt(0.05, cone(at(add(HIP, [0, 0.02, 0])), at(KNEE), 0.13, 0.108), cone(at(KNEE), at(add(ANKLE, [0, 0.045, 0])), 0.11, 0.097)); }));
const sleeve = twin(arm(melt(0.03, cone(add(S, [0, 0.01, 0]), ELBOW, 0.084, 0.073), cone(ELBOW, add(WRIST, [0, 0.055, 0]), 0.073, 0.064))));
/** Plush does not lie flat: rings above the ankles, creases at the crotch, knees and elbows */
const folds = (x, y, z) => {
  const a = abs(x), out = 2 * ramp(x, -0.05, 0.05) - 1, ankle = ramp(y, 0.3, 0.17) * ramp(y, 0.09, 0.13), groin = exp(-(((y - 0.56) / 0.1) ** 2)) * ramp(z, 0, 0.1), elbow = ramp(a, 0.27, 0.33) * ramp(a, 0.46, 0.38) * ramp(y, 0.8, 0.85);
  return 0.0052 * ankle * sin(66 * y + 11 * x * out + 21 * z + 2.6 * sin(17 * z + 5 * out)) + 0.005 * groin * sin(46 * (y - a * 0.75) + 1.2 * out) + 0.003 * elbow * sin(70 * (a * 0.87 - y * 0.5) + 12 * z + out) + 0.0024 * sin(17 * y + 9 * x + 12 * z) * ramp(y, 1.05, 0.9);
};
const suit = warp(melt(0.028, melt(0.075, trunk, trousers), sleeve), folds);
const foot = turned(melt(0.02, egg([0.162, 0.056, 0.03], [0.096, 0.07, 0.115]), ...[[-0.078, 0.148], [0, 0.186], [0.078, 0.148]].map(([x, z]) => cone([0.162 + x * 0.5, 0.048, 0.05], [0.162 + x, 0.03, z], 0.05, 0.028))), ANKLE, 0, 0.22, 0);
const footShape = common(0.008, foot, above(0));

// Collar: lies on the shoulders and ends in points. `fall` is the way from the neck over the cloth.
const points = 10, zig = (x, z) => { const t = ((atan2(x, z) / (2 * PI)) * points + points + 0.5) % 1; return 1.06 - hypot(2 * (t - 0.5), 0.18); };
const fall = (x, y, z) => hypot(x * 0.86, z) - 0.15 + 1.165 - y;
const shoulders = melt(0.03, trunk, sleeve, cone([0, 1.24, 0], [0, 1.1, 0], 0.152, 0.158));
const collar = common(0.008, (x, y, z) => shoulders(x, y, z) - 0.01 - 0.045 * Math.max(0, fall(x, y, z)), common(0.01, (x, y, z) => (fall(x, y, z) - 0.092 - 0.062 * zig(x, z)) * 0.5, above(1.0)));
const neck = melt(0.025, skull, collar);

// Gloves: a thick cuff, a soft palm, three fingers and a thumb with white claws
const FINGERS = [[[0.165, 0.55, -0.036], [0.157, 0.468, -0.058], 0.0255], [[0.168, 0.545, 0.004], [0.16, 0.446, 0.006], 0.027], [[0.165, 0.55, 0.042], [0.157, 0.468, 0.066], 0.0255], [[0.16, 0.6, 0.044], [0.14, 0.532, 0.102], 0.0255]];
const cuffs = twin(arm(warp(melt(0.02, ring([0.165, 0.672, 0.004], 0.047, 0.031), cone([0.165, 0.68, 0.004], [0.165, 0.625, 0.004], 0.058, 0.05)), (x, y, z) => 0.0011 * cos(6 * atan2(z - 0.004, x - 0.165) + 20 * y))));
const hand = arm(melt(0.018, egg([0.165, 0.58, 0.004], [0.039, 0.07, 0.058]), ...FINGERS.map(([a, b, r]) => cone(a, b, r * 1.04, r * 0.9))));
const claws = arm(either(...FINGERS.map(([a, b, r]) => { const u = unit(add(b, a, -1)), k = add(add(b, u, r * 1.45), [-1, 0, 0], 0.004); return melt(0.008, cone(add(b, u, r * 0.3), k, r * 0.66, r * 0.4), cone(k, add(add(b, u, r * 2.45), [-1, 0, 0], 0.013), r * 0.4, 0.003)); })));

// ---------------------------------------------------------------- Wings: white cloth with feathers at the end, red cloth on the back and around the upper edge
const plumes = [[-0.085, 0.465, 0.037], [-0.006, 0.52, 0.039], [0.076, 0.575, 0.041], [0.164, 0.625, 0.045]].map(([u, v, w], i) => lock([onWing(-0.01 + i * 0.018, 0.03), onWing(u * 0.66 + 0.008, v * 0.42), onWing(u * 0.95, v * 0.74), onWing(u + 0.014, v)], (s) => w * (0.75 + 0.42 * ramp(s, 0, 0.6)) * (1 - 0.84 * ramp(s, 0.62, 1) ** 1.25), () => 0.011, () => front, 16));
const sail = lock([onWing(0.005, 0), onWing(0.03, 0.12), onWing(0.045, 0.25), onWing(0.055, 0.34)], (s) => 0.052 + 0.07 * ramp(s, 0, 0.75), () => 0.011, () => front, 10);
const outline = melt(0.006, sail, ...plumes);
/** Stuffed cloth with a round rim, thinner along the edges of the feathers */
const stuffed = (more) => (x, y, z) => { const [u, v, l] = wingAt(x, y, z), d = outline(...onWing(u, v)), thick = 0.005 + 0.007 * ramp(-d, 0, 0.02); return hypot(Math.max(d + thick, 0), l) - thick - more; };
/** The red goes down almost to the feathers on the back, but in front only around the upper and outer edge */
const behind = (u) => 0.405 + 0.2 * u + 0.022 * cos((u + 0.004) * 76), before = (u) => 0.05 + 1.3 * Math.max(0, u + 0.045);
const red = (hem, turnedTo) => common(0.004, stuffed(0.0065), (x, y, z) => { const [u, v, l] = wingAt(x, y, z); return Math.max((v - hem(u)) * 0.6, -turnedTo * l - 0.003); });
const lining = either(red(behind, -1), red(before, 1));
/** Under the red there is no white, so that neither shines through the other */
const cloth = common(0.002, stuffed(0), (x, y, z) => { const [u, v, l] = wingAt(x, y, z); return Math.max(Math.min(-l - 0.002, (behind(u) - 0.035 - v) * 0.6), (before(u) - 0.035 - v) * 0.6); });

// ---------------------------------------------------------------- Which bone moves which point
const along = (p) => { const x = abs(p[0]) - S[0], y = p[1] - S[1], t = x * sin(TILT) - y * cos(TILT); return { t, off: hypot(x - t * sin(TILT), y + t * cos(TILT), p[2]) }; };
const spine = ([, y]) => { const a = ramp(y, 0.7, 0.92), b = ramp(y, 1.13, 1.23); return { hips: 1 - a, chest: a * (1 - b), head: a * b }; };
const blend = (a, b, k) => { const out = {}; for (const [n, v] of Object.entries(a)) out[n] = v * (1 - k); for (const [n, v] of Object.entries(b)) out[n] = (out[n] ?? 0) + v * k; return out; };
const armOnly = (p) => { const { t } = along(p), s = side(p), e = ramp(t, 0.155, 0.255), w = ramp(t, 0.365, 0.405); return { [`arm${s}`]: 1 - e, [`fore${s}`]: e * (1 - w), [`hand${s}`]: e * w }; };
const legOnly = (p) => { const s = side(p), k = ramp(p[1], 0.41, 0.26), f = ramp(p[1], 0.13, 0.075); return { [`leg${s}`]: 1 - k, [`shin${s}`]: k * (1 - f), [`foot${s}`]: k * f }; };
/** How much of the cloth goes with the arm: a long, soft way over the shoulder, a short one in the armpit */
const lifted = (p) => {
  const { t, off } = along(p), over = ramp((abs(p[0]) - S[0]) * cos(TILT) + (p[1] - S[1]) * sin(TILT), -0.05, 0.05), wide = mix(0.12, 0.085, ramp(t, 0.03, 0.14));
  return ramp(t, mix(-0.03, -0.12, over), mix(0.1, 0.13, over)) * (1 - ramp(off, mix(wide - 0.012, 0.1, over), mix(wide + 0.04, 0.18, over))) * ramp(p[1], 0.72, 0.8);
};
const draped = (p) => blend(spine(p), armOnly(p), lifted(p));
const whole = (p) => {
  const l = ramp(p[1], 0.66, 0.5) * (p[1] < 0.5 ? 1 : ramp(abs(p[0]), -0.02 + 0.05 * ramp(p[1], 0.5, 0.6), 0.07));
  return blend(blend(spine(p), legOnly(p), l), armOnly(p), lifted(p));
};
const wings = (p) => { const k = ramp(wingAt(abs(p[0]), p[1], p[2])[1], 0.16, 0.42); return { [`wing${side(p)}`]: 1 - k, [`tip${side(p)}`]: k }; };
const jawed = (p) => { const k = ramp(Math.atan2(JAW[1] - p[1], Math.max(0.02, p[2] - JAW[2])), 0.08, 0.42); return { head: 1 - k, jaw: k }; };

// ---------------------------------------------------------------- Parts
const uv = (s, t) => [s, t], mirrorSheet = (m) => ({ ...m, points: m.points.map(([x, y, z]) => [-x, y, z]), normals: m.normals.map(([x, y, z]) => [-x, y, z]), index: [...m.index].reverse() });
const eyeSheet = (lift) => { const one = sheet(skull, [0.128, 1.462, 0.17], unit([0.36, 0.05, 1]), 0.15, 0.166, lift, uv, 8, 8); return [one, mirrorSheet(one)]; };
const HEADBOX = [[-0.43, 0.98, -0.3], [0.43, 1.78, 0.28]], BEAKBOX = [[-0.19, 1.14, 0.05], [0.19, 1.52, 0.42]], BODYBOX = [[-0.56, 0.05, -0.24], [0.56, 1.18, 0.24]], WINGBOX = [[-0.06, 0.34, -0.36], [0.5, 1.13, -0.1]], HANDBOX = [[0.42, 0.64, -0.12], [0.84, 0.98, 0.17]];
const part = (name, slot, f, box, tris, weights, more = {}) => ({ name, slot, f, box, tris, weights, cell: 0.0065, reach: 0.13, ...more });
const head = either(neck, upper, lower, upperEar, lowerEar), body = either(suit, collar);
export const PARTS = [
  part('head', 'plush', neck, HEADBOX, 2240, draped, { around: either(head, suit), lod: 0.2 }), part('head', 'plush', upperEar, HEADBOX, 760, (p) => ({ [`ear${side(p)}`]: 1 }), { around: head, cell: 0.004, lod: 0.17 }), part('head', 'plush', lowerEar, HEADBOX, 720, (p) => ({ [`lobe${side(p)}`]: 1 }), { around: head, cell: 0.004, lod: 0.17 }),
  part('head', 'beak', upper, BEAKBOX, 900, only('head'), { cell: 0.004, around: either(skull, upper), reach: 0.07 }), part('head', 'beak', lower, BEAKBOX, 560, only('jaw'), { cell: 0.0035, around: either(skull, lower), reach: 0.07 }),
  part('head', 'dark', gullet, BEAKBOX, 260, jawed, { cell: 0.0045, around: either(upper, lower) }), part('head', 'dark', nostrils, [[-0.07, 1.34, 0.18], [0.07, 1.52, 0.38]], 100, only('head'), { cell: 0.002, lod: false }),
  part('body', 'suit', suit, BODYBOX, 3400, whole, { around: body, keep: 0.35, lod: 0.2 }), part('body', 'suit', footShape, [[0.02, -0.012, -0.12], [0.35, 0.16, 0.27]], 480, legOnly, { both: true, cell: 0.0045, around: either(footShape, suit) }),
  part('body', 'glove', cuffs, [[-0.6, 0.68, -0.11], [0.6, 0.97, 0.11]], 960, armOnly, { cell: 0.005, around: either(cuffs, suit), reach: 0.06 }), part('body', 'glove', hand, HANDBOX, 620, armOnly, { both: true, cell: 0.004, around: either(hand, cuffs), reach: 0.07 }), part('body', 'claw', claws, HANDBOX, 200, armOnly, { both: true, cell: 0.0025, around: either(claws, hand), reach: 0.04 }),
  part('body', 'plush', cloth, WINGBOX, 520, wings, { both: true, cell: 0.0045, error: 0.022, lod: 0.2, around: either(cloth, lining), reach: 0.08 }), part('body', 'suit', lining, WINGBOX, 560, wings, { both: true, cell: 0.0045, error: 0.018, lod: 0.24, reach: 0.08 }),
  ...[['eyes', 'eye', 0.0016], ['blink', 'blink', 0.003], ['glad', 'glad', 0.003]].map(([bone, slot, lift]) => ({ name: 'head', slot, around: head, reach: 0.13, sheets: eyeSheet(lift), weights: only(bone) })),
];
