import * as THREE from 'three';
import type { Exercise } from './games/stations';
import { floating, paint } from './world/kit';

const SKIN = ['#f3cfb3', '#e0ac85', '#c0835a', '#8f5a3a', '#5f3a26'];
const HAIR = ['#2a1c14', '#5b3a1f', '#a8622c', '#dcb35a', '#8d3b22', '#1c1c22'];
const SHIRT = ['#c8402f', '#1d5fa8', '#f0b323', '#2f7a4d', '#7a4fa0', '#e0762a', '#3fa3a0', '#d1618f'];
const TROUSERS = ['#2b3a55', '#4b5257', '#6b4c35', '#1f2a35'];
export const LOOKS = SKIN.length * HAIR.length * SHIRT.length * TROUSERS.length * 3;
export const ANIMS: ('' | Exercise | 'wave')[] = ['', 'squat', 'jack', 'knee', 'arms', 'wave'];

const geometry = {
  body: new THREE.CapsuleGeometry(0.2, 0.32, 4, 12), head: new THREE.SphereGeometry(0.19, 18, 14), hair: new THREE.SphereGeometry(0.205, 18, 10, 0, 7, 0, 1.75),
  tail: new THREE.SphereGeometry(0.09, 10, 8), limb: new THREE.CapsuleGeometry(0.065, 0.25, 3, 8), shoe: new THREE.BoxGeometry(0.13, 0.09, 0.24), eye: new THREE.SphereGeometry(0.024, 8, 6), pack: new THREE.BoxGeometry(0.3, 0.36, 0.15),
};

export class Avatar {
  readonly group = new THREE.Group();
  anim: (typeof ANIMS)[number] = '';
  phase = 0;
  private readonly root = new THREE.Group();
  private readonly arms: Limb[];
  private readonly legs: Limb[];
  private label: THREE.Sprite | null = null;
  private stride = 0;

  constructor(look: number, name: string) {
    const take = <T>(list: T[]): T => { const item = list[look % list.length]!; look = Math.floor(look / list.length); return item; };
    const skin = paint(take(SKIN)), hair = paint(take(HAIR)), shirt = paint(take(SHIRT)), trousers = paint(take(TROUSERS)), style = look % 3;
    const add = (shape: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number) => {
      const mesh = new THREE.Mesh(shape, material);
      mesh.position.set(x, y, z);
      mesh.castShadow = true;
      this.root.add(mesh);
      return mesh;
    };
    add(geometry.body, shirt, 0, 0.92, 0).scale.z = 0.8;
    add(geometry.head, skin, 0, 1.42, 0);
    add(geometry.hair, hair, 0, 1.44, -0.015).rotation.x = -0.35;
    if (style === 1) add(geometry.tail, hair, 0, 1.4, -0.24).scale.set(1, 1.7, 1);
    if (style === 2) for (const s of [-1, 1]) add(geometry.tail, hair, s * 0.21, 1.36, -0.04).scale.set(1, 1.5, 1);
    for (const s of [-1, 1]) add(geometry.eye, paint('#1b1b1b'), s * 0.07, 1.43, 0.178);
    add(geometry.pack, paint('#2b4f7f'), 0, 0.98, -0.22);
    this.arms = [-1, 1].map((s) => new Limb(this.root, s * 0.27, 1.12, shirt, skin, null));
    this.legs = [-1, 1].map((s) => new Limb(this.root, s * 0.11, 0.7, trousers, trousers, paint('#f2f2ee')));
    this.group.add(this.root);
    this.rename(name);
  }

  rename(name: string): void {
    if (this.label) { this.group.remove(this.label); this.label.material.map?.dispose(); this.label.material.dispose(); }
    this.label = floating(name, 0.26, { background: 'rgba(22,40,46,.78)' });
    this.label.position.y = 1.95;
    this.group.add(this.label);
  }
  /** Nobody needs a sign above their own head, it only blocks the view. */
  hideLabel(): void { if (this.label) this.label.visible = false; }
  dispose(): void { this.label?.material.map?.dispose(); this.label?.material.dispose(); }

  /** `speed` in metres per second */
  update(dt: number, speed: number): void {
    this.stride += dt * speed * 3.1;
    const swing = Math.sin(this.stride) * Math.min(0.85, speed * 0.2), p = this.phase;
    let y = Math.abs(Math.cos(this.stride)) * Math.min(0.05, speed * 0.012);
    const [la, ra] = this.arms as [Limb, Limb], [ll, rl] = this.legs as [Limb, Limb];
    la.pose(-swing, 0.08, 0.25); ra.pose(swing, 0.08, 0.25); ll.pose(swing, 0, Math.max(0, -swing) * 1.1); rl.pose(-swing, 0, Math.max(0, swing) * 1.1);
    switch (this.anim) {
      case 'squat': for (const leg of [ll, rl]) leg.pose(-1.45 * p, 0.05, 2.1 * p); for (const arm of [la, ra]) arm.pose(-1.5 * p, 0.05, 0); y = -0.32 * p; break;
      case 'jack': for (const arm of [la, ra]) arm.pose(0, 0.1 + 2.8 * p, 0); for (const leg of [ll, rl]) leg.pose(0, 0.5 * p, 0); y = 0.08 * p; break;
      case 'arms': for (const arm of [la, ra]) arm.pose(-3 * p, 0.12, 0); break;
      case 'knee': ll.pose(-1.5 * p, 0, 1.6 * p); la.pose(0.7 * p, 0.05, 1); ra.pose(-0.9 * p, 0.05, 1); break;
      case 'wave': ra.pose(0, 2.6 + Math.sin(performance.now() / 90) * 0.3, 0.2); break;
    }
    this.root.position.y = y;
  }
}

/** Arm or leg with one joint, hanging down from (x, y) */
class Limb {
  private readonly upper = new THREE.Group();
  private readonly lower = new THREE.Group();
  private readonly side: number;
  constructor(root: THREE.Group, x: number, y: number, top: THREE.Material, bottom: THREE.Material, shoe: THREE.Material | null) {
    this.side = Math.sign(x);
    const part = (material: THREE.Material, parent: THREE.Group) => { const m = new THREE.Mesh(geometry.limb, material); m.position.y = -0.16; m.castShadow = true; parent.add(m); };
    this.upper.position.set(x, y, 0);
    this.lower.position.y = -0.31;
    part(top, this.upper);
    part(bottom, this.lower);
    if (shoe) { const m = new THREE.Mesh(geometry.shoe, shoe); m.position.set(0, -0.34, 0.05); m.castShadow = true; this.lower.add(m); }
    this.upper.add(this.lower);
    root.add(this.upper);
  }
  /** Radians: forwards (negative) or backwards, away from the body, bend of the joint */
  pose(swing: number, out: number, bend: number): void {
    this.upper.rotation.set(swing, 0, this.side * out);
    this.lower.rotation.x = this.lower.children.length > 1 ? bend : -bend;
  }
}
