import * as THREE from 'three';
import type { Wardrobe } from './wardrobe';

/** How a character moves: walking and running come from recorded clips, everything else is worked out here. Metres, seconds, radians. */
export type Side = 'l' | 'r';
const { sin, cos, PI, abs, min, max } = Math, X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), TILT = PI / 4;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number, lo = 0, hi = 1) => min(hi, max(lo, v));
/** Share of the way in `dt` for something that takes about `time` seconds */
const ease = (dt: number, time: number) => 1 - Math.exp(-dt / time);
const smooth = (v: number) => { const t = clamp(v); return t * t * (3 - 2 * t); };
const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), q3 = new THREE.Quaternion(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), m1 = new THREE.Matrix4();

export class Rig {
  readonly names: string[];
  readonly clips: Record<'walk' | 'jog' | 'sprint', Clip>;
  constructor(readonly all: Wardrobe) {
    this.names = all.bones.map((b) => b.name);
    const find = (name: string) => new Clip(all.animations.find((a) => a.name.startsWith(name))!, this.names);
    this.clips = { walk: find('walk'), jog: find('jog'), sprint: find('sprint') };
  }
  id = (name: string): number => this.names.indexOf(name);
  at = (name: string): THREE.Vector3 => this.all.bones[this.id(name)]!.world;
}

/** Recorded movement. All clips begin when the left foot carries, so they can be mixed at the same moment of the step. */
class Clip {
  /** Metres for a left and a right step together */
  readonly stride: number;
  private readonly tracks: { bone: number; values: ArrayLike<number>; }[] = [];
  private readonly hips: ArrayLike<number>;
  private readonly frames: number;
  constructor(animation: THREE.AnimationClip, names: string[]) {
    this.stride = Number(animation.name.split('|')[1]);
    let hips: ArrayLike<number> = [];
    for (const track of animation.tracks) { const [bone, what] = track.name.split('.') as [string, string]; if (what === 'position') hips = track.values; else this.tracks.push({ bone: names.indexOf(bone), values: track.values }); }
    this.hips = hips;
    this.frames = hips.length / 3 - 1;
  }
  /** Adds the pose at `u` (0 … 1) with a weight. `sofar`: weights added before */
  add(pose: Pose, u: number, weight: number, sofar: number): void {
    const f = (u - Math.floor(u)) * this.frames, i = min(this.frames - 1, Math.floor(f)), t = f - i, share = weight / (sofar + weight), h = this.hips;
    v1.set(h[i * 3]!, h[i * 3 + 1]!, h[i * 3 + 2]!).lerp(v2.set(h[i * 3 + 3]!, h[i * 3 + 4]!, h[i * 3 + 5]!), t);
    pose.hips.lerp(v1, share);
    for (const { bone, values: v } of this.tracks) { const k = i * 4; q1.set(v[k]!, v[k + 1]!, v[k + 2]!, v[k + 3]!); q2.set(v[k + 4]!, v[k + 5]!, v[k + 6]!, v[k + 7]!); blend(pose.q[bone]!, blend(q1, q2, t), share); }
  }
}
/** Shortest way between two turns, cheaper than slerp and just as good for small steps */
function blend(a: THREE.Quaternion, b: THREE.Quaternion, t: number): THREE.Quaternion {
  const s = a.dot(b) < 0 ? -t : t, r = 1 - t;
  return a.set(a.x * r + b.x * s, a.y * r + b.y * s, a.z * r + b.z * s, a.w * r + b.w * s).normalize();
}

class Pose {
  readonly q: THREE.Quaternion[];
  readonly hips = new THREE.Vector3();
  /** Lifted shoulders also move up, otherwise short arms do not get past a big head. */
  readonly shrug = { l: 0, r: 0 };
  constructor(private readonly rig: Rig) { this.q = rig.names.map(() => new THREE.Quaternion()); this.reset(); }
  reset(): void { for (const q of this.q) q.identity(); this.shrug.l = this.shrug.r = 0; this.hips.copy(this.rig.at('hips')); }
  mix(other: Pose, t: number): void { if (t <= 0) return; this.hips.lerp(other.hips, t); for (const s of ['l', 'r'] as const) this.shrug[s] = mix(this.shrug[s], other.shrug[s], t); this.q.forEach((q, i) => blend(q, other.q[i]!, t)); }
  turn(bone: string, x: number, y = 0, z = 0): void { this.q[this.rig.id(bone)]!.premultiply(q1.setFromEuler(euler.set(x, y, z))); }
  /**
   * Arm from hanging down: `front` swings it forwards, `out` away from the body (PI = straight up), `bend` is the elbow.
   * The elbow bends forwards; with `roll` = 1 it bends to where the arm goes when it is lifted, for waving. `lift` raises the shoulder.
   */
  arm(side: Side, front: number, out: number, bend: number, roll = 0, lift = 0, share = 1): void {
    const s = side === 'l' ? 1 : -1, id = this.rig.id;
    const upper = q1.setFromAxisAngle(X, -front).multiply(q2.setFromAxisAngle(Z, s * out)).multiply(q2.setFromAxisAngle(Y, s * roll * (PI / 2))).multiply(q2.setFromAxisAngle(Z, -s * TILT));
    blend(this.q[id(`arm_${side}`)]!, upper, share);
    blend(this.q[id(`fore_${side}`)]!, q1.setFromAxisAngle(v1.set(-Math.SQRT1_2, -s * Math.SQRT1_2, 0), bend), share);
    blend(this.q[id(`clav_${side}`)]!, q1.setFromAxisAngle(Z, s * lift), share);
    this.shrug[side] = mix(this.shrug[side], lift, share);
    blend(this.q[id(`hand_${side}`)]!, q1.identity(), share);
  }
  /** Puts the ankle to a point and bends the knee as needed. `splay`: how far foot and knee point outwards, `toes`: up (−) or down */
  foot(side: Side, x: number, y: number, z: number, splay = 0.1, toes = 0): void {
    const s = side === 'l' ? 1 : -1, { id, at } = this.rig, hipsQ = this.q[id('hips')]!, hip = v1.copy(at(`leg_${side}`)).sub(at('hips')).applyQuaternion(hipsQ).add(this.hips);
    const l1 = at(`leg_${side}`).distanceTo(at(`shin_${side}`)), l2 = at(`shin_${side}`).distanceTo(at(`foot_${side}`)), way = v2.set(s * x, y, z).sub(hip), d = clamp(way.length(), 0.12, l1 + l2 - 0.0005);
    way.normalize();
    const hinge = v3.set(s * sin(splay), 0, cos(splay)).cross(way).normalize(), a = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), k = PI - Math.acos(clamp((l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2), -1, 1));
    const up = way.applyAxisAngle(hinge, -a).negate(), back = v1.crossVectors(hinge, up), thigh = q3.setFromRotationMatrix(m1.makeBasis(hinge, up, back));
    this.q[id(`shin_${side}`)]!.setFromAxisAngle(X, k);
    const shin = q2.copy(thigh).multiply(this.q[id(`shin_${side}`)]!);
    this.q[id(`foot_${side}`)]!.copy(shin.invert()).multiply(q1.setFromAxisAngle(Y, s * splay)).multiply(q1.setFromAxisAngle(X, toes));
    this.q[id(`leg_${side}`)]!.copy(hipsQ).invert().multiply(thigh);
    this.q[id(`toe_${side}`)]!.setFromAxisAngle(X, -max(0, toes) * 0.8);
  }
}
const euler = new THREE.Euler();

export type Move = '' | 'squat' | 'jack' | 'knee' | 'arms' | 'wave' | 'cheer';
/** Eyes and mouth are little sheets that are shown by their size. */
const FACES = ['eyes', 'blink', 'glad', 'smile', 'laugh'] as const;

export class Motion {
  readonly root: THREE.Bone;
  readonly bones: THREE.Bone[];
  private readonly now: Pose;
  private readonly other: Pose;
  private readonly rig: Rig;
  /** Everybody breathes, blinks and looks around at their own time. */
  private readonly own = Math.random() * 100;
  private time = this.own;
  private step = Math.random();
  private going = 0;
  private pace = 0;
  private sport: Move = '';
  private sporting = 0;
  private waving = 0;
  private cheering = 0;
  private knee: Side = 'l';
  private wasUp = false;
  private lowest = 0;
  private readonly lifts = { l: 0, r: 0 };
  private blinkAt = 1 + Math.random() * 3;
  private glance = { at: 0, yaw: 0, pitch: 0, x: 0, y: 0 };
  private yaw = 0;
  private lean = 0;
  private readonly hair = { x: 0, vx: 0, z: 0, vz: 0, y: 0, vy: 0 };

  constructor(rig: Rig) {
    this.rig = rig;
    this.now = new Pose(rig); this.other = new Pose(rig);
    this.bones = rig.all.bones.map(({ name, at }) => { const bone = new THREE.Bone(); bone.name = name; bone.position.copy(at); return bone; });
    rig.all.bones.forEach(({ parent }, i) => { if (parent >= 0) this.bones[parent]!.add(this.bones[i]!); });
    this.root = this.bones[0]!;
  }

  /** `yaw`: where the character looks, to lean into bends */
  update(dt: number, speed: number, move: Move, phase: number, yaw: number): void {
    this.time += dt;
    const { now, other, rig } = this, t = this.time, sporty = move === 'squat' || move === 'jack' || move === 'knee' || move === 'arms';
    this.pace += (speed - this.pace) * ease(dt, 0.07);
    this.going += (clamp(speed / 0.5) - this.going) * ease(dt, speed > 0.2 ? 0.07 : 0.1);
    this.waving += (Number(move === 'wave') - this.waving) * ease(dt, 0.1);
    this.cheering += (Number(move === 'cheer') - this.cheering) * ease(dt, 0.1);
    if (sporty) this.sport = move;
    this.sporting += (Number(sporty) - this.sporting) * ease(dt, 0.09);

    this.stand(now, t);
    if (this.going > 0.003) { this.walk(other, dt); now.mix(other, smooth(this.going)); } else this.step = this.step % 1;
    if (this.sporting > 0.003) { this.exercise(other, phase, dt); now.mix(other, smooth(this.sporting)); }
    if (this.cheering > 0.003) { this.cheer(other, t); now.mix(other, smooth(this.cheering)); }
    if (this.waving > 0.003) this.wave(now, t, smooth(this.waving));
    this.lookAround(now, dt, t, yaw);

    now.q.forEach((q, i) => this.bones[i]!.quaternion.copy(q));
    this.root.position.copy(now.hips);
    for (const s of ['l', 'r'] as const) { const i = rig.id(`clav_${s}`); this.bones[i]!.position.y = rig.all.bones[i]!.at.y + max(0, now.shrug[s]) * 0.13; }
    this.swing(dt);
    this.face(dt, phase);
  }

  /** Relaxed on both feet, breathing, the weight moves slowly from one leg to the other */
  private stand(p: Pose, t: number): void {
    p.reset();
    const breath = sin(t * 1.9), sway = sin(t * 0.43 + this.own) * 0.75 + sin(t * 0.71) * 0.25, s = sway > 0 ? 1 : -1, w = smooth(abs(sway) * 1.6) * s;
    p.hips.x += w * 0.017; p.hips.y -= 0.0025 + abs(w) * 0.002; p.hips.z -= 0.004;
    p.turn('hips', 0, 0.03 * w, -0.035 * w);
    p.turn('spine', 0.02 + breath * 0.006, 0, 0.045 * w); p.turn('chest', -0.03 - breath * 0.018, -0.03 * w, 0.015 * w); p.turn('neck', 0.03 + breath * 0.008, 0, -0.02 * w);
    for (const side of ['l', 'r'] as const) { const k = side === 'l' ? 1 : -1; p.arm(side, 0.03 + 0.02 * sin(t * 0.8 + k), 0.2 + breath * 0.012 - 0.02 * w * k, 0.26 + 0.03 * sin(t * 0.6 + 2 * k), 0, breath * 0.018); p.foot(side, 0.088, 0.075, k * 0.012 - 0.006, 0.17); }
  }

  /** The clips are mixed by speed and played so fast that the feet stay where they touch the ground. */
  private walk(p: Pose, dt: number): void {
    const { walk, jog, sprint } = this.rig.clips, v = this.pace, a = smooth((v - 1) / 3.6), b = smooth((v - 4.6) / 3.2), parts = [[walk, 1 - a], [jog, a * (1 - b)], [sprint, a * b]] as const;
    this.step += (dt * v) / parts.reduce((sum, [clip, w]) => sum + clip.stride * w, 0);
    p.reset();
    let sofar = 0;
    for (const [clip, w] of parts) if (w > 0.001) { clip.add(p, this.step, w, sofar); sofar += w; }
  }

  private exercise(p: Pose, phase: number, dt: number): void {
    p.reset();
    const k = clamp(phase), hands = ['l', 'r'] as const;
    switch (this.sport) {
      case 'squat':
        // Sits down on a chair that is not there: hips back, heels on the floor, arms level in front, however far the body leans
        p.hips.y -= 0.005 + 0.27 * k; p.hips.z -= 0.15 * k;
        p.turn('hips', 0.42 * k); p.turn('spine', 0.14 * k); p.turn('chest', 0.03 * k); p.turn('neck', -0.2 * k); p.turn('head', -0.3 * k);
        for (const s of hands) { p.arm(s, 2.14 * smooth(k * 1.15), 0.16 - 0.1 * k, 0.2 * (1 - k) + 0.05); p.foot(s, 0.125, 0.075, 0, 0.3); }
        break;
      case 'jack': {
        // Feet together and apart in the air, soft knees on landing, the arms swing in an arc past the sides
        const hop = 4 * k * (1 - k) * 0.075, wide = 0.08 + 0.185 * k;
        p.hips.y += hop - 0.004 - 0.042 * k; p.turn('chest', -0.05 * k); p.turn('head', -0.08 * k);
        for (const s of hands) { p.arm(s, 0.1 * sin(PI * k), 0.14 + 2.26 * k, 0.16 + 0.24 * sin(PI * k) - 0.1 * k, 0, 0.36 * k); p.foot(s, wide, 0.075 + hop * 1.05, -0.006, 0.14 + 0.2 * k, hop * 5.5); }
        break;
      }
      case 'arms':
        // Past the sides and not past the face, so that the camera sees the hands all the time
        p.hips.y -= 0.003; p.turn('chest', -0.07 * k); p.turn('neck', -0.04 * k); p.turn('head', -0.1 * k);
        for (const s of hands) { p.arm(s, 0.16 * sin(PI * k), 0.14 + 2.32 * k, 0.16 - 0.1 * k, 0, 0.4 * k * k); p.foot(s, 0.1, 0.075, 0, 0.15, 0); }
        break;
      case 'knee': {
        this.turns(k, dt);
        // `d`: which side is up, −1 … 1. The body stays upright over the standing leg.
        const { l, r } = this.lifts, d = l - r, m = max(l, r), id = this.rig.id;
        p.hips.x -= 0.028 * d; p.hips.y -= 0.002; p.turn('hips', -0.06 * m, 0, 0.05 * d); p.turn('spine', 0.05 * m, -0.1 * d, -0.05 * d); p.turn('chest', 0.02, -0.14 * d);
        for (const s of hands) {
          const up = this.lifts[s], cross = this.lifts[s === 'l' ? 'r' : 'l'], lifted = (bone: string, x: number) => blend(p.q[id(`${bone}_${s}`)]!, q1.setFromAxisAngle(X, x), smooth(up * 6));
          p.foot(s, 0.084, 0.075, 0, 0.1);
          if (up > 0) { lifted('leg', -1.75 * up); lifted('shin', 1.85 * up); lifted('foot', -0.12 * up); lifted('toe', 0); }
          p.arm(s, 0.12 - 0.62 * up + 0.72 * cross, 0.17 - 0.05 * cross, 0.35 + 0.95 * up + 1.05 * cross);
        }
      }
    }
  }
  /** One knee after the other: it is the turn of the next one when this one was up and is down again, or when a quick runner is on the way up again. */
  private turns(k: number, dt: number): void {
    if (!this.wasUp) { if (k > 0.5) { this.wasUp = true; this.lowest = k; } }
    else { this.lowest = min(this.lowest, k); if (k < 0.05 || (this.lowest < 0.5 && k > this.lowest + 0.1)) { this.wasUp = false; this.knee = this.knee === 'l' ? 'r' : 'l'; } }
    for (const s of ['l', 'r'] as const) this.lifts[s] += ((s === this.knee ? k : 0) - this.lifts[s]) * ease(dt, 0.03);
  }

  /** The right arm waves, whatever the rest of the body does. */
  private wave(p: Pose, t: number, share: number): void {
    const beat = sin(t * 11.5);
    p.arm('r', 0.3, 1.92 + 0.07 * beat, 0.5 + 0.38 * beat, 0.82, 0.22, share);
    blend(p.q[this.rig.id('hand_r')]!, q1.setFromAxisAngle(Z, 0.28 * sin(t * 11.5 - 0.7)), share);
    p.turn('chest', -0.03 * share, -0.06 * share, 0.05 * share); p.turn('head', -0.05 * share, 0, (0.1 + 0.02 * beat) * share);
  }
  /** Jumps for joy with both arms in the air */
  private cheer(p: Pose, t: number): void {
    p.reset();
    const u = (t * 1.75) % 1, air = u > 0.32 ? sin(((u - 0.32) / 0.68) * PI) : 0, crouch = u < 0.32 ? sin((u / 0.32) * PI) : 0, pump = sin(t * 1.75 * 2 * PI + 0.6);
    p.hips.y += air * 0.17 - crouch * 0.075 - 0.01; p.turn('chest', -0.12 * air + 0.1 * crouch); p.turn('head', -0.16 * air + 0.05);
    for (const s of ['l', 'r'] as const) { p.arm(s, 0.3, 2.22 - 0.3 * crouch + 0.08 * pump, 0.5 - 0.4 * air + 0.35 * crouch, 0.55, 0.32); p.foot(s, 0.095 + 0.02 * air, 0.075 + air * 0.155, -0.006 - air * 0.03, 0.2, air * 0.65); }
  }

  /** The head turns to something interesting now and then, and the body leans into bends. */
  private lookAround(p: Pose, dt: number, t: number, yaw: number): void {
    const g = this.glance, turn = ((((yaw - this.yaw) % (2 * PI)) + 3 * PI) % (2 * PI)) - PI;
    this.yaw = yaw;
    if (t > g.at) { const home = Math.random() < 0.45; g.at = t + 1.3 + Math.random() * 3.2; g.yaw = home ? 0 : (Math.random() - 0.5) * 1.3; g.pitch = home ? 0 : (Math.random() - 0.45) * 0.3; }
    const calm = (1 - this.going) * (1 - this.sporting) * (1 - this.waving * 0.8) * (1 - this.cheering), k = ease(dt, 0.13);
    g.x += (g.yaw * calm - g.x) * k; g.y += (g.pitch * calm - g.y) * k;
    p.turn('neck', g.y * 0.4, g.x * 0.35); p.turn('head', g.y * 0.6, g.x * 0.65, -g.x * 0.08); p.turn('chest', 0, g.x * 0.1);
    this.lean += (clamp((dt > 0 ? turn / dt : 0) * this.pace * 0.011, -0.24, 0.24) - this.lean) * ease(dt, 0.12);
    if (abs(this.lean) > 0.002) { const z = -this.lean; p.q[0]!.premultiply(q1.setFromAxisAngle(Z, z)); p.hips.applyAxisAngle(Z, z); }
  }

  /** Pony tails and plaits follow a moment later. */
  private swing(dt: number): void {
    const h = this.hair, y = this.root.position.y, steps = Math.ceil(dt / 0.02) || 1, d = min(dt, 0.1) / steps;
    if (dt > 0) {
      const vy = clamp((y - h.y) / dt, -2, 2), push = clamp((vy - h.vy) / dt, -30, 30); h.y = y; h.vy = vy;
      const back = min(0.62, this.pace * 0.085), beat = sin(this.step * 2 * PI) * 0.16 * this.going;
      for (let i = 0; i < steps; i++) { h.vx += (90 * (back - h.x) - 9 * h.vx + push * 0.9) * d; h.x = clamp(h.x + h.vx * d, -0.12, 1.1); h.vz += (80 * (beat - h.z - this.lean) - 8 * h.vz) * d; h.z = clamp(h.z + h.vz * d, -0.5, 0.5); }
    }
    const set = (name: string, x: number, z: number) => this.bones[this.rig.id(name)]?.rotation.set(x, 0, z);
    set('tail1', h.x * 0.55, h.z * 0.7); set('tail2', h.x * 0.6, h.z * 0.9); set('lock_l', h.x * 0.6, h.z * 0.6 + 0.03); set('lock_r', h.x * 0.6, h.z * 0.6 - 0.03);
  }

  private face(dt: number, phase: number): void {
    this.blinkAt -= dt;
    if (this.blinkAt < -0.11) this.blinkAt = Math.random() < 0.18 ? 0.12 : 1.4 + Math.random() * 4;
    const glad = this.cheering > 0.4, laugh = glad || this.waving > 0.35 || (this.sporting > 0.5 && phase > 0.8), shut = this.blinkAt < 0 && !glad;
    const on: Record<(typeof FACES)[number], boolean> = { eyes: !glad && !shut, blink: shut, glad, smile: !laugh, laugh };
    for (const name of FACES) this.bones[this.rig.id(name)]!.scale.setScalar(on[name] ? 1 : 0.001);
    const brow = this.bones[this.rig.id('brow')]!; brow.position.y = this.rig.all.bones[this.rig.id('brow')]!.at.y + 0.008 * max(this.waving, this.cheering) - (shut ? 0.003 : 0);
  }
}
