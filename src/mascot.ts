import * as THREE from 'three';
import { fabric, merge, type Paint, type Wardrobe, wardrobe } from './avatar/wardrobe';
import { patternAt } from './avatar/atlas';

/** The griffin of the school that greets everybody. 1.7 m tall, looks to +z. Drawn once for all: sculpt/griffin.mjs. */
type Mood = 'idle' | 'talk' | 'cheer' | 'fly';
type Side = 'l' | 'r';
const { sin, cos, acos, PI, max, min, abs } = Math, TILT = PI / 3, X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1), HANDS: Side[] = ['l', 'r'], MOODS: Mood[] = ['idle', 'talk', 'cheer', 'fly'];
const ease = (dt: number, time: number) => 1 - Math.exp(-dt / time);
const smooth = (v: number) => { const t = min(1, max(0, v)); return t * t * (3 - 2 * t); };

const WHITE = '#f4f2ee', RED = '#b40316';
const PAINTS: Record<string, Paint> = {
  plush: [WHITE, WHITE, 0.92], suit: [RED, RED, 0.9], beak: ['#f7a200', '#f7a200', 0.62], glove: ['#f29a00', '#f29a00', 0.88], claw: ['#ffffff', '#ffffff', 0.5], dark: ['#080405', '#080405', 1],
  eye: [WHITE, WHITE, 0.92], blink: [WHITE, WHITE, 0.92], glad: [WHITE, WHITE, 0.92],
};
interface Model { all: Wardrobe; shapes: [THREE.BufferGeometry, THREE.BufferGeometry] }
let loading: Promise<Model> | null = null;
function griffin(): Promise<Model> {
  loading ??= wardrobe('avatar/griffin').then((all) => {
    const sew = (detail: 0 | 1) => merge([...all.pieces.values()].flatMap((p) => (detail ? [...p[1], ...p[0].filter((n) => ['eye', 'blink', 'glad'].includes(n.slot))] : p[0])), PAINTS, { eye: 'beast', blink: 'shut', glad: 'joy' }, patternAt('plain', false));
    return { all, shapes: [sew(0), sew(1)] };
  });
  loading.catch(() => { loading = null; }); // the next try loads again
  return loading;
}

/** Everything that moves, in radians and metres. Moods are mixed value by value.
 *  An arm hangs at 0 and is lifted sideways by `out`; `turn` decides whether the elbow bends to the front (0) or upwards (PI / 2). */
const REST = {
  up: 0, sink: 0, sway: 0, lean: 0, twist: 0, roll: 0, breath: 0, nod: 0, look: 0, tilt: 0, jaw: 0, ears: 0, lobes: 0,
  front_l: 0, front_r: 0, out_l: 0, out_r: 0, bend_l: 0, bend_r: 0, turn_l: 0, turn_r: 0, hand_l: 0, hand_r: 0, wings: 0, open: 0, tips: 0, leg_l: 0, leg_r: 0, knee_l: 0, knee_r: 0, toes: 0, glad: 0,
};
type Pose = typeof REST;
const KEYS = Object.keys(REST) as (keyof Pose)[];

export class Mascot {
  readonly group = new THREE.Group();
  anim: Mood = 'idle';
  private body: { mesh: THREE.SkinnedMesh; bones: Record<string, THREE.Bone>; rest: Record<string, THREE.Vector3>; shapes: Model['shapes'] } | null = null;
  private readonly share: Record<Mood, number> = { idle: 1, talk: 0, cheer: 0, fly: 0 };
  private time = Math.random() * 50;
  private blinkAt = 2;
  private glance = { at: 0, look: 0, nod: 0, tilt: 0, x: 0, y: 0, z: 0 };
  private word = { at: 0, open: 0, now: 0, arm: 0, armNow: 0 };
  private unseen = 0;
  private waited = 0;
  private picture = 0;
  private away = 0;
  private gone = false;

  constructor() {
    const load = () => { if (!this.gone) griffin().then((m) => { if (!this.gone) this.build(m); }, () => setTimeout(load, 4000)); };
    load();
  }
  private build({ all, shapes }: Model): void {
    const list = all.bones.map(({ name, at }) => { const bone = new THREE.Bone(); bone.name = name; bone.position.copy(at); return bone; });
    all.bones.forEach(({ parent }, i) => { if (parent >= 0) list[parent]!.add(list[i]!); });
    const mesh = new THREE.SkinnedMesh(shapes[0], fabric()), eye = new THREE.Vector3(), here = new THREE.Vector3();
    mesh.bindMode = THREE.DetachedBindMode; // as in avatar.ts
    mesh.bind(new THREE.Skeleton(list, all.bones.map((b) => new THREE.Matrix4().makeTranslation(-b.world.x, -b.world.y, -b.world.z))), new THREE.Matrix4());
    mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.35);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.onBeforeRender = (_r, _s, camera) => { this.unseen = 0; this.away = eye.setFromMatrixPosition(camera.matrixWorld).distanceTo(here.setFromMatrixPosition(mesh.matrixWorld)); };
    this.body = { mesh, shapes, bones: Object.fromEntries(list.map((b) => [b.name, b])), rest: Object.fromEntries(all.bones.map((b) => [b.name, b.at])) };
    this.group.add(mesh);
    this.move(0);
  }
  dispose(): void { this.gone = true; this.body?.mesh.skeleton.dispose(); }

  update(dt: number): void {
    this.waited += dt; this.unseen += dt;
    if (!this.body || this.picture++ % (this.unseen > 0.4 ? 12 : this.away > 40 ? 3 : 1)) return;
    this.body.mesh.geometry = this.body.shapes[this.away > 12 ? 1 : 0];
    this.move(min(0.1, this.waited));
    this.waited = 0;
  }

  private move(dt: number): void {
    this.time += dt;
    const t = this.time, sum: Pose = { ...REST }, all = MOODS.reduce((n, m) => n + (this.share[m] += (Number(m === this.anim) - this.share[m]) * ease(dt, 0.14)), 0);
    this.think(dt, t);
    for (const m of MOODS) { const w = this.share[m] / all; if (w < 0.002) continue; const pose: Partial<Pose> = this[m](t); for (const k of KEYS) sum[k] += (pose[k] ?? 0) * w; }
    this.show(sum, dt);
  }

  /** Where to look, when to open the beak, which hand to lift: decided now and then, followed softly */
  private think(dt: number, t: number): void {
    const g = this.glance, w = this.word, k = ease(dt, 0.14);
    if (t > g.at) { const home = Math.random() < 0.5; g.at = t + 1.2 + Math.random() * 2.8; g.look = home ? 0 : (Math.random() - 0.5) * 1.1; g.nod = home ? 0 : (Math.random() - 0.5) * 0.24; g.tilt = (Math.random() - 0.5) * 0.4; }
    g.x += (g.look - g.x) * k; g.y += (g.nod - g.y) * k; g.z += (g.tilt - g.z) * k;
    if (t > w.at) { const pause = Math.random() < 0.13; w.at = t + (pause ? 0.32 : 0.075 + Math.random() * 0.1); w.open = pause ? 0 : w.open > 0.45 ? Math.random() * 0.3 : 0.55 + Math.random() * 0.45; if (pause) w.arm = Math.floor(Math.random() * 3); }
    w.now += (w.open - w.now) * ease(dt, 0.035); w.armNow += (w.arm - w.armNow) * ease(dt, 0.16);
  }

  private idle(t: number): Partial<Pose> {
    const g = this.glance, breath = sin(t * 2), sway = sin(t * 0.6), shake = smooth(sin(t * 0.37) * 9 - 8), hello = smooth(sin(t * 0.45 + 1.1) * 5 - 3.4);
    return {
      breath, sway: sway * 0.018, roll: -sway * 0.025, look: g.x * (1 - 0.7 * hello), nod: g.y + breath * 0.01, tilt: g.z + 0.1 * hello, jaw: -0.02 + 0.02 * breath + 0.1 * hello,
      ears: 0.05 * sin(t * 0.9) + 0.3 * smooth(sin(t * 0.83 + 1) * 12 - 11), lobes: 0.06 * sin(t * 0.9 - 0.7) + 0.35 * smooth(sin(t * 0.83 + 0.8) * 12 - 11),
      front_l: 0.16, out_l: 0.62 + 0.02 * breath, bend_l: 0.85 + 0.03 * breath, turn_l: 0.35, hand_l: 0.1,
      // Now and then it waves with the right hand
      front_r: 0.16 + 0.1 * hello, out_r: 0.62 + 0.02 * breath + 0.86 * hello, bend_r: 0.85 + 0.03 * breath + (0.2 + 0.26 * sin(t * 9)) * hello, turn_r: 0.35 + 1.1 * hello, hand_r: 0.1 + 0.18 * sin(t * 9 - 0.6) * hello,
      wings: 0.1 + 0.025 * breath + 0.3 * shake + 0.16 * shake * sin(t * 24), tips: 0.04 * sin(t * 1.4) + 0.12 * shake * sin(t * 24 - 1),
    };
  }
  private talk(t: number): Partial<Pose> {
    const { now, armNow: a } = this.word, base = this.idle(t), beat = sin(t * 5.2), right = max(0, 1 - abs(a - 1)), left = max(0, 1 - abs(a - 2));
    return {
      ...base, look: this.glance.x * 0.28, nod: 0.045 * sin(t * 3.1) - 0.04 * now, tilt: this.glance.z * 0.7, jaw: -0.3 + 0.42 * now, lean: 0.03 + 0.015 * beat, twist: 0.08 * sin(t * 1.1),
      front_r: 0.35 + 0.35 * right, out_r: 0.6 + 0.4 * right, bend_r: 1.05 + (0.45 + 0.2 * beat) * right, turn_r: 0.3 + 0.5 * right, hand_r: 0.1 + 0.1 * beat * right,
      front_l: 0.35 + 0.35 * left, out_l: 0.6 + 0.4 * left, bend_l: 1.05 + (0.45 + 0.2 * beat) * left, turn_l: 0.3 + 0.5 * left, hand_l: 0.1 + 0.1 * beat * left,
      wings: 0.14 + 0.03 * beat,
    };
  }
  private cheer(t: number): Partial<Pose> {
    const u = (t * 1.7) % 1, air = u > 0.36 ? sin(((u - 0.36) / 0.64) * PI) : 0, crouch = u < 0.36 ? sin((u / 0.36) * PI) : 0, wave = (at: number) => sin(t * 13 + at);
    return {
      up: air * 0.24, sink: crouch * 0.07, lean: 0.1 * crouch - 0.05 * air, nod: -0.14 * air + 0.06 * crouch, jaw: 0.02 + 0.14 * air, ears: 0.25 * crouch - 0.22 * air, lobes: 0.35 * crouch - 0.4 * air, glad: 1, tilt: 0.09 * sin(t * 1.7 * PI),
      front_l: 0.18, front_r: 0.18, out_l: 1.68 + 0.13 * wave(0), out_r: 1.68 + 0.13 * wave(1), bend_l: 0.42 + 0.16 * wave(-0.7) + 0.2 * crouch, bend_r: 0.42 + 0.16 * wave(0.3) + 0.2 * crouch, turn_l: 1.3, turn_r: 1.3, hand_l: 0.2 * wave(-1.2), hand_r: 0.2 * wave(-0.2),
      wings: 0.95 + 0.32 * sin(t * 20), tips: 0.2 * sin(t * 20 - 1), leg_l: 0.55 * air, leg_r: -0.12 * air, knee_l: 0.75 * air, knee_r: 0.5 * air, toes: 0.45 * air,
    };
  }
  private fly(t: number): Partial<Pose> {
    const w = t * 12, beat = sin(w);
    return {
      up: 0.46 + 0.05 * sin(t * 1.6) + 0.02 * cos(w), lean: 0.24 + 0.03 * sin(t * 1.1), roll: 0.07 * sin(t * 1.25), twist: 0.07 * sin(t * 0.9), nod: -0.2 + this.glance.y, look: this.glance.x * 0.6, tilt: this.glance.z * 0.5, breath: sin(t * 2), jaw: -0.05, ears: 0.2 + 0.06 * beat, lobes: 0.1 + 0.1 * beat,
      front_l: 0.3, front_r: 0.3, out_l: 1.05 + 0.08 * sin(t * 2.3), out_r: 1.05 + 0.08 * sin(t * 2.3 + 0.8), bend_l: 0.45, bend_r: 0.45, turn_l: 0.5, turn_r: 0.5,
      wings: 1.02 + 0.5 * beat, open: 0.12 * cos(w), tips: 0.35 * sin(w - 1.1), leg_l: -0.12 + 0.12 * sin(t * 3.1), leg_r: -0.12 + 0.12 * sin(t * 3.1 + 2.2), knee_l: 0.5 + 0.1 * sin(t * 3.1 - 0.6), knee_r: 0.5 + 0.1 * sin(t * 3.1 + 1.6), toes: 0.6,
    };
  }

  private show(p: Pose, dt: number): void {
    const { bones: b, rest, mesh } = this.body!, turn = (name: string, x: number, y = 0, z = 0) => b[name]!.rotation.set(x, y, z);
    b.hips!.position.set(p.sway, rest.hips!.y + p.up - p.sink, 0);
    turn('hips', p.lean, p.twist * 0.4, p.roll); turn('chest', -0.012 * p.breath, p.twist * 0.6 + p.look * 0.12, -p.roll * 0.6); b.chest!.scale.set(1 + 0.006 * p.breath, 1, 1 + 0.014 * p.breath);
    b.head!.scale.set(1 / (1 + 0.006 * p.breath), 1, 1 / (1 + 0.014 * p.breath));
    turn('head', p.nod - p.lean * 0.7, p.look * 0.88, p.tilt - p.roll * 0.4); turn('jaw', p.jaw);
    // On the ground the knees give way when the hips sink, and the feet stay where they are.
    const stands = p.up > 0.02 ? 0 : 1, give = acos(max(0.6, 1 - p.sink / LEG)), aside = Math.atan2(p.sway, LEG);
    for (const side of HANDS) {
      const s = side === 'l' ? 1 : -1;
      const ear = p.ears + EARS[side][0], lobe = p.lobes * (s > 0 ? 0.5 : 1) + EARS[side][1];
      turn(`ear_${side}`, p.ears * 0.3, 0, -s * ear); turn(`lobe_${side}`, p.lobes * 0.3, 0, -s * lobe);
      // Hanging arm, lifted sideways, then swung to the front. The model has them TILT away from hanging. Most of the turning happens at the elbow, so that the shoulder stays smooth.
      const down = AXIS.set(s * sin(TILT), -cos(TILT), 0), spin = -s * p[`turn_${side}`];
      b[`arm_${side}`]!.quaternion.setFromAxisAngle(X, -p[`front_${side}`]).multiply(QA.setFromAxisAngle(Z, s * (p[`out_${side}`] - TILT))).multiply(QA.setFromAxisAngle(down, spin * 0.2));
      const fore = b[`fore_${side}`]!.quaternion.setFromAxisAngle(down, spin * 0.8), bend = AXIS.set(-cos(TILT), -s * sin(TILT), 0);
      fore.multiply(QA.setFromAxisAngle(bend, p[`bend_${side}`])); b[`hand_${side}`]!.quaternion.setFromAxisAngle(bend, p[`hand_${side}`]);
      turn(`leg_${side}`, -p[`leg_${side}`] - give - p.lean * stands, 0, -aside - p.roll); turn(`shin_${side}`, p[`knee_${side}`] + 2 * give); turn(`foot_${side}`, p.toes - give, 0, aside);
      b[`wing_${side}`]!.rotation.set(0, s * p.open, s * p.wings, 'YZX'); turn(`tip_${side}`, 0, 0, s * p.tips);
    }
    this.blinkAt -= dt;
    if (this.blinkAt < -0.12) this.blinkAt = Math.random() < 0.2 ? 0.13 : 1.6 + Math.random() * 3.5;
    const glad = p.glad > 0.5, shut = !glad && this.blinkAt < 0;
    for (const [name, on] of [['eyes', !glad && !shut], ['blink', shut], ['glad', glad]] as const) b[name]!.scale.setScalar(on ? 1 : 0.001);
    b.hips!.updateMatrixWorld(true);
    mesh.boundingSphere!.center.y = 0.9 + p.up;
  }
}
/** How far the upper and the lower part of each ear hang down: the left ear is a little tired, as on the costume */
const EARS: Record<Side, [number, number]> = { l: [0.34, 0.24], r: [0, -0.2] };
/** From the hip to the ankle */
const LEG = 0.487;
const QA = new THREE.Quaternion(), AXIS = new THREE.Vector3();
