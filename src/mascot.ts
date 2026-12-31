import * as THREE from 'three';
import { fabric, merge, type Paint, type Wardrobe, wardrobe } from './avatar/wardrobe';
import { patternAt } from './avatar/atlas';

/** The young griffin that greets everybody. About one metre tall, looks to +z. Drawn once for all: sculpt/griffin.mjs. */
type Mood = 'idle' | 'talk' | 'cheer' | 'fly';
type Side = 'l' | 'r';
const { sin, cos, PI, max, min, abs } = Math, TILT = PI / 3, X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1), HANDS: Side[] = ['l', 'r'], MOODS: Mood[] = ['idle', 'talk', 'cheer', 'fly'];
const ease = (dt: number, time: number) => 1 - Math.exp(-dt / time);
const smooth = (v: number) => { const t = min(1, max(0, v)); return t * t * (3 - 2 * t); };

const FUR = '#b98350', CREAM = '#f7e6c4', YELLOW = '#ffbe26', ORANGE = '#f28a1c';
const PAINTS: Record<string, Paint> = {
  fur: [FUR, CREAM, 0.72], inner: [CREAM, CREAM, 0.8], ruff: ['#c99a66', CREAM, 0.75], wing: ['#a06c3c', CREAM, 0.7], tuft: ['#7a4a26', FUR, 0.75], dark: ['#4e2c17', FUR, 0.7], brow: ['#74451f', FUR, 0.75],
  beak: [YELLOW, ORANGE, 0.38], hand: [YELLOW, ORANGE, 0.5], gullet: ['#7c1f28', '#7c1f28', 0.6], tongue: ['#ef7f86', '#ef7f86', 0.5], jumper: ['#cf2a2c', '#cf2a2c', 0.88], trim: ['#fbf3e0', '#fbf3e0', 0.85],
  eye: [FUR, CREAM, 0.72], blink: [FUR, CREAM, 0.72], glad: [FUR, CREAM, 0.72], print: ['#cf2a2c', '#cf2a2c', 0.88],
};
interface Model { all: Wardrobe; shapes: [THREE.BufferGeometry, THREE.BufferGeometry] }
let loading: Promise<Model> | null = null;
function griffin(): Promise<Model> {
  loading ??= wardrobe('avatar/griffin').then((all) => {
    const sew = (detail: 0 | 1) => merge([...all.pieces.values()].flatMap((p) => (detail ? [...p[1], ...p[0].filter((n) => ['eye', 'blink', 'glad', 'print', 'brow'].includes(n.slot))] : p[0])), PAINTS, { eye: 'beast', blink: 'blink', glad: 'glad', print: 'plume' }, patternAt('plain', false));
    return { all, shapes: [sew(0), sew(1)] };
  });
  loading.catch(() => { loading = null; }); // the next try loads again
  return loading;
}

/** Everything that moves, in radians and metres. Moods are mixed value by value. */
const REST = {
  up: 0, sink: 0, sway: 0, lean: 0, twist: 0, roll: 0, breath: 0, nod: 0, look: 0, tilt: 0, jaw: 0, crest: 0, ears: 0, earTurn: 0, brows: 0,
  front_l: 0, front_r: 0, out_l: 0, out_r: 0, bend_l: 0, bend_r: 0, spread: 0, flap: 0, tip: 0, leg_l: 0, leg_r: 0, toes: 0, tailUp: 0, tailSide: 0, tailCurl: 0, glad: 0,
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
    mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.75, 0), 1.1);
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
    const g = this.glance, breath = sin(t * 2), sway = sin(t * 0.6), shake = smooth(sin(t * 0.37) * 9 - 8);
    return {
      breath, sway: sway * 0.012, roll: -sway * 0.03, look: g.x, nod: g.y + breath * 0.012, tilt: g.z, crest: 0.05 * sin(t * 1.3), ears: 0.07 * sin(t * 0.9) + 0.35 * smooth(sin(t * 0.83 + 1) * 12 - 11), earTurn: g.x * 0.5,
      front_l: 0.12, front_r: 0.12, out_l: 0.42 + 0.025 * breath, out_r: 0.42 + 0.025 * breath, bend_l: 0.55, bend_r: 0.55,
      spread: -0.62 + 0.03 * breath + 0.35 * shake, flap: 0.22 * shake * sin(t * 26), tip: -0.35, tailSide: 0.42 * sin(t * 1.35), tailUp: 0.06 * sin(t * 0.8), tailCurl: 0.3 * sin(t * 1.35 - 0.9),
    };
  }
  private talk(t: number): Partial<Pose> {
    const { now, armNow: a } = this.word, base = this.idle(t), beat = sin(t * 5.2), right = max(0, 1 - abs(a - 1)), left = max(0, 1 - abs(a - 2));
    return {
      ...base, look: this.glance.x * 0.28, nod: 0.05 * sin(t * 3.1) - 0.05 * now, tilt: this.glance.z * 0.7, jaw: 0.42 * now, crest: 0.12 * now, brows: 0.6 + 0.4 * sin(t * 1.7), lean: 0.04 + 0.02 * beat, twist: 0.08 * sin(t * 1.1),
      front_r: 0.45 + 0.75 * right, out_r: 0.42 + 0.25 * right, bend_r: 0.95 + (0.55 + 0.22 * beat) * right, front_l: 0.45 + 0.75 * left, out_l: 0.42 + 0.25 * left, bend_l: 0.95 + (0.55 + 0.22 * beat) * left,
      spread: -0.45, flap: 0.05 * beat,
    };
  }
  private cheer(t: number): Partial<Pose> {
    const u = (t * 1.9) % 1, air = u > 0.34 ? sin(((u - 0.34) / 0.66) * PI) : 0, crouch = u < 0.34 ? sin((u / 0.34) * PI) : 0;
    return {
      up: air * 0.2, sink: crouch * 0.045, lean: 0.12 * crouch - 0.08 * air, nod: -0.16 * air + 0.06 * crouch, jaw: 0.34 + 0.1 * air, crest: 0.25 - 0.4 * crouch, ears: 0.12 - 0.3 * air, brows: 1, glad: 1, tilt: 0.09 * sin(t * 1.9 * PI),
      front_l: 0.3, front_r: 0.3, out_l: 2.15 + 0.25 * sin(t * 17), out_r: 2.15 + 0.25 * sin(t * 17 + 1), bend_l: 0.35 + 0.3 * crouch, bend_r: 0.35 + 0.3 * crouch,
      spread: 0.35, flap: 0.5 * sin(t * 24), tip: 0.2 * sin(t * 24 - 1), leg_l: 0.3 * air, leg_r: -0.25 * air, toes: 0.6 * air, tailUp: 0.45 + 0.2 * air, tailSide: 0.55 * sin(t * 9), tailCurl: 0.35 * sin(t * 9 - 1),
    };
  }
  private fly(t: number): Partial<Pose> {
    const w = t * 15, beat = sin(w);
    return {
      up: 0.42 + 0.05 * sin(t * 1.6) + 0.014 * cos(w), lean: 0.2 + 0.03 * sin(t * 1.1), roll: 0.07 * sin(t * 1.25), twist: 0.07 * sin(t * 0.9), nod: -0.17 + this.glance.y, look: this.glance.x * 0.6, tilt: this.glance.z * 0.5, breath: sin(t * 2), jaw: 0.1, crest: -0.2 + 0.05 * beat, ears: 0.22 + 0.05 * beat, brows: 0.7,
      front_l: 0.35, front_r: 0.35, out_l: 0.95 + 0.08 * sin(t * 2.3), out_r: 0.95 + 0.08 * sin(t * 2.3 + 0.8), bend_l: 0.35, bend_r: 0.35,
      spread: 0.42, flap: 0.78 * beat, tip: 0.45 * sin(w - 1.1), leg_l: 0.38 + 0.12 * sin(t * 3.1), leg_r: 0.38 + 0.12 * sin(t * 3.1 + 2.2), toes: 0.7, tailUp: -0.12 + 0.1 * sin(t * 1.9), tailSide: 0.3 * sin(t * 2.2), tailCurl: 0.3 * sin(t * 2.2 - 0.9),
    };
  }

  private show(p: Pose, dt: number): void {
    const { bones: b, rest, mesh } = this.body!, turn = (name: string, x: number, y = 0, z = 0) => b[name]!.rotation.set(x, y, z);
    b.hips!.position.set(p.sway, rest.hips!.y + p.up - p.sink, 0);
    turn('hips', p.lean, p.twist * 0.4, p.roll); turn('chest', -0.012 * p.breath, p.twist * 0.6 + p.look * 0.12, -p.roll * 0.6); b.chest!.scale.set(1 + 0.008 * p.breath, 1, 1 + 0.018 * p.breath);
    b.head!.scale.set(1 / (1 + 0.008 * p.breath), 1, 1 / (1 + 0.018 * p.breath));
    turn('head', p.nod - p.lean * 0.7, p.look * 0.88, p.tilt - p.roll * 0.4); turn('jaw', p.jaw); turn('crest', -p.crest);
    for (const side of HANDS) {
      const s = side === 'l' ? 1 : -1, q = b[`arm_${side}`]!.quaternion;
      turn(`ear_${side}`, p.ears * 0.4, s * p.earTurn * 0.4, -s * p.ears); b[`brow_${side}`]!.position.y = rest[`brow_${side}`]!.y + 0.013 * p.brows;
      // Hanging arm, swung to the front, then lifted sideways. The model has them TILT away from hanging.
      q.setFromAxisAngle(X, -p[`front_${side}`]).multiply(QA.setFromAxisAngle(Z, s * (p[`out_${side}`] - TILT)));
      b[`fore_${side}`]!.quaternion.setFromAxisAngle(AXIS.set(-cos(TILT), -s * sin(TILT), 0), p[`bend_${side}`]);
      // Feet stay on the ground: when the hips sink or sway, the short legs slide into the body.
      const leg = b[`leg_${side}`]!, foot = b[`foot_${side}`]!, back = p.up > 0.02 ? 0 : 1;
      leg.position.y = rest[`leg_${side}`]!.y + p.sink; leg.rotation.set(p[`leg_${side}`] - p.lean * back, 0, -Math.atan2(p.sway, 0.16) - p.roll); foot.rotation.set(p.toes, 0, Math.atan2(p.sway, 0.16));
      b[`wing_${side}`]!.rotation.set(0, s * p.spread, s * p.flap, 'YZX'); b[`tip_${side}`]!.rotation.set(0, s * p.tip * 0.6, s * p.tip * 0.7, 'YZX');
    }
    turn('tail1', p.tailUp, p.tailSide * 0.6); turn('tail2', p.tailUp * 0.6, p.tailSide * 0.6); turn('tail3', p.tailUp * 0.3, p.tailCurl, p.tailCurl * 0.6);
    this.blinkAt -= dt;
    if (this.blinkAt < -0.12) this.blinkAt = Math.random() < 0.2 ? 0.13 : 1.6 + Math.random() * 3.5;
    const glad = p.glad > 0.5, shut = !glad && this.blinkAt < 0;
    for (const [name, on] of [['eyes', !glad && !shut], ['blink', shut], ['glad', glad]] as const) b[name]!.scale.setScalar(on ? 1 : 0.001);
    b.hips!.updateMatrixWorld(true);
    mesh.boundingSphere!.center.y = 0.6 + p.up;
  }
}
const QA = new THREE.Quaternion(), AXIS = new THREE.Vector3();
