import * as THREE from 'three';
import type { Exercise } from './games/stations';
import { floating, paint } from './world/kit';
import { HAIR_COLORS, LOOKS, SCARF_COLORS, SIZES, SKINS, TOP_COLORS, unpack } from './avatar/looks';
import { Rig, Motion } from './avatar/motion';
import { dress, fabric, wardrobe } from './avatar/wardrobe';

export { LOOKS };
export const ANIMS: ('' | Exercise | 'wave' | 'cheer')[] = ['', 'squat', 'jack', 'knee', 'arms', 'wave', 'cheer'];

/** Everything the pupils are made of. Loaded once, when the first one appears. */
let rig: Rig | null = null, loading: Promise<Rig> | null = null;
export function loadPupils(): Promise<Rig> {
  loading ??= wardrobe('avatar/pupils').then((all) => (rig = new Rig(all)));
  loading.catch(() => { loading = null; }); // the next one tries again
  return loading;
}

/** Metres from the camera: from here on simpler, without a shadow, and moving only every few pictures */
const SIMPLE = 13, NO_SHADOW = 32;
let turn = 0;
const eye = new THREE.Vector3();

export class Avatar {
  readonly group = new THREE.Group();
  anim: (typeof ANIMS)[number] = '';
  phase = 0;
  private label: THREE.Sprite | null = null;
  private standIn: THREE.Group | null = null;
  private body: { mesh: THREE.SkinnedMesh; motion: Motion; shapes: [THREE.BufferGeometry, THREE.BufferGeometry] } | null = null;
  private gone = false;
  /** Seconds since the camera saw it, and how far away that was */
  private unseen = 0;
  private away = 0;
  private waited = 0;
  private readonly order = turn++;

  constructor(private look: number, name: string) {
    this.wear(look);
    if (!rig) {
      const retry = () => { if (!this.gone) loadPupils().then((r) => { if (!this.gone) this.build(r); }, () => setTimeout(retry, 4000)); };
      retry();
    }
    this.rename(name);
  }
  /** Changes clothes without stopping what the character is doing */
  wear(look: number): void {
    this.look = look;
    if (this.standIn) this.group.remove(this.standIn);
    this.standIn = null;
    if (this.body) { for (const shape of this.body.shapes) shape.dispose(); this.body.shapes = dress(rig!.all, look); this.body.mesh.geometry = this.body.shapes[0]; }
    else if (rig) this.build(rig);
    else this.group.add((this.standIn = standIn(look)));
  }
  private build(from: Rig): void {
    if (this.standIn) { this.group.remove(this.standIn); this.standIn = null; }
    const motion = new Motion(from), shapes = dress(from.all, this.look), mesh = new THREE.SkinnedMesh(shapes[0], fabric());
    // The bones live outside of the scene, in the space of the character, so that nobody has to move them when nothing moves.
    mesh.bindMode = THREE.DetachedBindMode;
    mesh.bind(new THREE.Skeleton(motion.bones, from.all.bones.map((b) => new THREE.Matrix4().makeTranslation(-b.world.x, -b.world.y, -b.world.z))), new THREE.Matrix4());
    mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.85, 0), 1.15);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.onBeforeRender = (_r, _s, camera) => { this.unseen = 0; this.away = eye.setFromMatrixPosition(camera.matrixWorld).distanceTo(this.group.position); };
    this.body = { mesh, motion, shapes };
    this.group.add(mesh);
    motion.update(0, 0, '', 0, this.group.rotation.y);
    motion.root.updateMatrixWorld(true);
  }

  rename(name: string): void {
    const hidden = this.label?.visible === false;
    if (this.label) { this.group.remove(this.label); this.label.material.map?.dispose(); this.label.material.dispose(); }
    this.label = floating(name, 0.26, { background: 'rgba(22,40,46,.78)' });
    this.label.position.y = 1.82;
    this.label.visible = !hidden;
    this.group.add(this.label);
  }
  /** From close by, the sign does not grow any more, or it would hide the others. */
  signFrom(distance: number): void {
    const map = this.label?.material.map?.image as { width: number; height: number } | undefined, size = 0.26 * Math.min(1, distance / 6);
    if (map) this.label!.scale.set((size * map.width) / map.height, size, 1);
  }
  /** Nobody needs a sign above their own head, it only blocks the view. */
  hideLabel(): void { if (this.label) this.label.visible = false; }
  dispose(): void {
    this.gone = true;
    this.label?.material.map?.dispose(); this.label?.material.dispose();
    if (this.body) { this.body.mesh.skeleton.dispose(); for (const shape of this.body.shapes) shape.dispose(); }
  }

  /** `speed` in metres per second */
  update(dt: number, speed: number): void {
    if (!this.body) return;
    const { mesh, motion, shapes } = this.body;
    this.waited += dt; this.unseen += dt;
    // Far away or behind the camera every second, fourth … picture is enough.
    const pause = !this.group.visible || this.unseen > 0.4 ? 12 : this.away > 45 ? 4 : this.away > 22 ? 2 : 1;
    if ((tick() + this.order) % pause) return;
    mesh.geometry = shapes[this.away > SIMPLE ? 1 : 0];
    mesh.castShadow = this.away < NO_SHADOW;
    motion.update(Math.min(0.1, this.waited), speed, this.anim, this.phase, this.group.rotation.y);
    motion.root.updateMatrixWorld(true);
    this.waited = 0;
  }
}
/** Number of the picture */
let picture = 0, since = -1;
function tick(): number { const now = performance.now(); if (now - since > 4) { picture++; since = now; } return picture; }

/** Simple figure until the real one has arrived */
const blobs = { body: new THREE.CapsuleGeometry(0.15, 0.5, 6, 14), head: new THREE.SphereGeometry(0.175, 20, 14), hair: new THREE.SphereGeometry(0.19, 20, 10, 0, 7, 0, 1.8) };
function standIn(number: number): THREE.Group {
  const group = new THREE.Group(), look = unpack(number), add = (shape: THREE.BufferGeometry, color: string, y: number) => { const mesh = new THREE.Mesh(shape, paint(color)); mesh.position.y = y; mesh.castShadow = true; group.add(mesh); return mesh; };
  add(blobs.body, TOP_COLORS[look.topColor]!, 0.6); add(blobs.head, SKINS[look.skin]!, 1.27);
  add(blobs.hair, (look.hair === SIZES.hair - 1 ? SCARF_COLORS : HAIR_COLORS)[look.hairColor]!, 1.29).rotation.x = -0.35;
  return group;
}
