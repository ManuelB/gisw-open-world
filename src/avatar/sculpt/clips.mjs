// Walking and running from Quaternius' Universal Animation Library (CC0), carried over to the pupils' skeleton.
// Turns of the bones are taken over in world space, so different proportions do not matter; then the feet are put back onto the ground
// and the length of a stride is measured. With it the game plays each clip exactly as fast as the character moves.
import { readFileSync } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { Quaternion, Vector3 } from 'three';

const FPS = 30;
const MAP = { hips: 'pelvis', spine: 'spine_01', chest: 'spine_03', neck: 'neck_01', head: 'Head', ...Object.fromEntries(['l', 'r'].flatMap((s) => Object.entries({ clav: 'clavicle', arm: 'upperarm', fore: 'lowerarm', hand: 'hand', leg: 'thigh', shin: 'calf', foot: 'foot', toe: 'ball' }).map(([a, b]) => [`${a}_${s}`, `${b}_${s}`]))) };
/** The end of a bone, where its direction matters */
const NEXT = { arm: 'fore', fore: 'hand', leg: 'shin', shin: 'foot' };
export const MOVED = Object.keys(MAP);

/** @param clips {name: [clip in the file, how much of the forward lean stays]} */
export async function borrow(file, clips, BONES) {
  const root = (await new NodeIO().readBinary(new Uint8Array(readFileSync(file)))).getRoot(), nodes = Object.fromEntries(root.listNodes().map((n) => [n.getName(), n]));
  const parents = new Map(root.listNodes().flatMap((n) => n.listChildren().map((c) => [c, n]))), rest = Object.fromEntries(BONES.map(([b, , p]) => [b, new Vector3(...p)])), parentOf = Object.fromEntries(BONES.map(([b, p]) => [b, p]));
  const world = (node, local) => { const own = local(node), up = parents.get(node); if (!up) return own; const p = world(up, local); return { q: p.q.clone().multiply(own.q), p: own.p.clone().multiply(p.s).applyQuaternion(p.q).add(p.p), s: p.s.clone().multiply(own.s) }; };
  const still = (n) => ({ q: new Quaternion(...n.getRotation()), p: new Vector3(...n.getTranslation()), s: new Vector3(...n.getScale()) }), source = (bone, local) => world(nodes[MAP[bone]], local);
  const restQ = Object.fromEntries(MOVED.map((b) => [b, source(b, still).q.invert()])), align = {};
  for (const b of MOVED) {
    const [kind, s] = b.split('_'), next = NEXT[kind] && `${NEXT[kind]}_${s}`;
    align[b] = kind === 'hand' ? align[`fore_${s}`] : next ? new Quaternion().setFromUnitVectors(rest[next].clone().sub(rest[b]).normalize(), source(next, still).p.sub(source(b, still).p).normalize()) : new Quaternion();
  }
  const size = (rest.leg_l.y - rest.foot_l.y) / (source('leg_l', still).p.y - source('foot_l', still).p.y), hips0 = source('hips', still).p, out = {};
  for (const [name, [clip, lean]] of Object.entries(clips)) {
    const animation = root.listAnimations().find((a) => a.getName() === clip), tracks = new Map();
    for (const c of animation.listChannels()) { const s = c.getSampler(); (tracks.get(c.getTargetNode()) ?? tracks.set(c.getTargetNode(), {}).get(c.getTargetNode()))[c.getTargetPath()] = { t: s.getInput().getArray(), v: s.getOutput().getArray() }; }
    const seconds = Math.max(...animation.listSamplers().map((s) => s.getInput().getMax([])[0])), n = Math.round(seconds * FPS), frames = [];
    for (let f = 0; f < n; f++) {
      const time = (f / n) * seconds, read = (track, k) => { let i = 0; while (i < track.t.length - 2 && track.t[i + 1] <= time) i++; const u = Math.min(1, Math.max(0, (time - track.t[i]) / (track.t[i + 1] - track.t[i] || 1))), at = (j) => [...track.v.slice(j * k, j * k + k)]; return [at(i), at(Math.min(i + 1, track.t.length - 1)), u]; };
      const cache = new Map(), local = (node) => {
        let own = cache.get(node); if (own) return own;
        own = still(node); const t = tracks.get(node);
        if (t?.rotation) { const [a, b, u] = read(t.rotation, 4); own.q = new Quaternion(...a).slerp(new Quaternion(...b), u); }
        if (t?.translation) { const [a, b, u] = read(t.translation, 3); own.p = new Vector3(...a).lerp(new Vector3(...b), u); }
        cache.set(node, own); return own;
      };
      const q = {}, turnQ = {}; let pelvis;
      for (const b of MOVED) {
        const w = source(b, local); if (b === 'hips') pelvis = w.p.sub(hips0).multiplyScalar(size);
        turnQ[b] = w.q.multiply(restQ[b]).multiply(align[b]);
      }
      // Children run upright: take away a part of the lean of the back, the head stays level
      if (lean < 1) for (const b of ['spine', 'chest', 'neck', 'head']) turnQ[b].slerp(new Quaternion(), 1 - lean);
      for (const b of MOVED) { let p = parentOf[b]; while (p && !turnQ[p]) p = parentOf[p]; q[b] = p ? turnQ[p].clone().invert().multiply(turnQ[b]) : turnQ[b].clone(); }
      frames.push({ q, hips: rest.hips.clone().add(new Vector3(pelvis.x, pelvis.y, 0)) });
    }
    // Where the feet are
    const whole = (frame, b) => { const p = parentOf[b]; if (!p) return { q: frame.q[b].clone(), p: frame.hips.clone() }; const up = whole(frame, p); return { q: up.q.clone().multiply(frame.q[b]), p: rest[b].clone().sub(rest[p]).applyQuaternion(up.q).add(up.p) }; };
    const pointsOf = (frame, s) => { const foot = whole(frame, `foot_${s}`), toe = whole(frame, `toe_${s}`); return { heel: new Vector3(0, -0.075, -0.05).applyQuaternion(foot.q).add(foot.p), ball: new Vector3(0, -0.03, 0).applyQuaternion(toe.q).add(toe.p), tip: new Vector3(0, -0.026, 0.055).applyQuaternion(toe.q).add(toe.p), ankle: foot.p }; };
    const calm = (frame, lift) => {
      const old = ['l', 'r'].map((s) => ({ s, foot: whole(frame, `foot_${s}`), knee: whole(frame, `shin_${s}`).p }));
      frame.hips.y += lift;
      for (const { s, foot, knee } of old) {
        const hip = whole(frame, `leg_${s}`).p, l1 = rest[`leg_${s}`].distanceTo(rest[`shin_${s}`]), l2 = rest[`shin_${s}`].distanceTo(rest[`foot_${s}`]), way = foot.p.clone().sub(hip), d = Math.min(way.length(), l1 + l2 - 0.001);
        way.normalize();
        const pole = knee.clone().sub(hip); pole.addScaledVector(way, -pole.dot(way)).normalize();
        const a = Math.acos(Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))), bend = hip.clone().addScaledVector(way, Math.cos(a) * l1).addScaledVector(pole, Math.sin(a) * l1), end = hip.clone().addScaledVector(way, d);
        const swing = (bone, next, from, to) => { const now = whole(frame, bone), goal = new Quaternion().setFromUnitVectors(rest[next].clone().sub(rest[bone]).applyQuaternion(now.q).normalize(), to.clone().sub(from).normalize()).multiply(now.q), up = parentOf[bone]; frame.q[bone] = whole(frame, up).q.invert().multiply(goal); };
        swing(`leg_${s}`, `shin_${s}`, hip, bend); swing(`shin_${s}`, `foot_${s}`, bend, end);
        frame.q[`foot_${s}`] = whole(frame, `shin_${s}`).q.invert().multiply(foot.q);
      }
    };
    const lowest = (frame) => Math.min(...['l', 'r'].flatMap((s) => { const p = pointsOf(frame, s); return [p.heel.y, p.ball.y, p.tip.y]; }));
    const least = frames.map(lowest), floor = [...least].sort((a, b) => a - b)[Math.floor(n * 0.12)];
    frames.forEach((frame, i) => { const h = least[i] - floor; frame.hips.y -= floor + (name === 'walk' ? h : Math.min(0, h)); });
    // Adults sink deep into their knees when they run. Children bounce less: the hips stay higher, the feet stay where they are.
    if (name !== 'walk') { const high = Math.max(...frames.map((f) => f.hips.y)); for (const frame of frames) calm(frame, (high - frame.hips.y) * 0.5); }
    // Speed of the feet while they carry
    const feet = ['l', 'r'].map((s) => frames.map((frame) => pointsOf(frame, s))), speeds = [];
    feet.forEach((list) => list.forEach((p, i) => { const next = list[(i + 1) % n]; for (const k of ['heel', 'ball']) if (p[k].y < 0.012 && next[k].y < 0.012) speeds.push((p[k].z - next[k].z) * (n / seconds)); }));
    speeds.sort((a, b) => a - b); const speed = speeds.slice(Math.floor(speeds.length * 0.2), Math.ceil(speeds.length * 0.8)).reduce((a, b, _, l) => a + b / l.length, 0);
    // Every clip starts when the left foot is below the body and carries
    let start = 0, best = Infinity; feet[0].forEach((p, i) => { const back = p.ankle.z - feet[0][(i + 1) % n].ankle.z; if (back > 0 && Math.abs(p.ankle.z) < best) { best = Math.abs(p.ankle.z); start = i; } });
    const turned = frames.map((_, i) => frames[(i + start) % n]);
    out[name] = { seconds, stride: speed * seconds, frames: turned };
    console.log(`${name}: ${clip}, ${n} frames, ${speed.toFixed(2)} m/s, stride ${(speed * seconds).toFixed(2)} m, starts at frame ${start}`);
  }
  return out;
}

/** Writes them as animations of the glb. The stride travels along in the name: "walk|1.23". */
export function store(doc, buffer, nodes, clips) {
  for (const [name, { seconds, stride, frames }] of Object.entries(clips)) {
    const animation = doc.createAnimation(`${name}|${stride.toFixed(3)}`), n = frames.length, loop = [...frames, frames[0]];
    const times = doc.createAccessor().setBuffer(buffer).setType('SCALAR').setArray(new Float32Array(loop.map((_, i) => (i / n) * seconds)));
    const track = (bone, path, array, type, normalized) => { const s = doc.createAnimationSampler().setInput(times).setOutput(doc.createAccessor().setBuffer(buffer).setType(type).setArray(array).setNormalized(normalized)); animation.addSampler(s).addChannel(doc.createAnimationChannel().setTargetNode(nodes[bone]).setTargetPath(path).setSampler(s)); };
    track('hips', 'translation', new Float32Array(loop.flatMap((f) => f.hips.toArray())), 'VEC3', false);
    for (const b of MOVED) {
      let before = null;
      track(b, 'rotation', new Int16Array(loop.flatMap((f) => { const q = f.q[b].clone().normalize(); if (before && q.dot(before) < 0) q.set(-q.x, -q.y, -q.z, -q.w); before = q; return q.toArray().map((c) => Math.round(c * 32767)); })), 'VEC4', true);
    }
  }
}
