import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { Motion, Rig } from '../src/avatar/motion';
import type { BoneAt } from '../src/avatar/wardrobe';
import { STATIONS, type Exercise } from '../src/games/stations';
import { progress, type Landmark } from '../src/pose/exercise';

/** The bones of the characters, read from the head of the file */
function bones(): BoneAt[] {
  const data = readFileSync('public/assets/avatar/pupils.glb'), json = JSON.parse(data.subarray(20, 20 + data.readUInt32LE(12)).toString()) as { scenes: { nodes: number[] }[]; nodes: { name: string; mesh?: number; translation?: [number, number, number]; children?: number[] }[] }, out: BoneAt[] = [];
  const read = (i: number, parent: number, base: THREE.Vector3) => { const n = json.nodes[i]!, at = new THREE.Vector3(...(n.translation ?? [0, 0, 0])), world = at.clone().add(base), id = out.push({ name: n.name, parent, at, world }) - 1; n.children?.forEach((c) => read(c, id, world)); };
  for (const i of json.scenes[0]!.nodes) if (json.nodes[i]!.mesh === undefined) read(i, -1, new THREE.Vector3());
  return out;
}
const clip = (name: string) => new THREE.AnimationClip(`${name}|1`, 1, [new THREE.VectorKeyframeTrack('hips.position', [0, 1], [0, 0.655, 0, 0, 0.655, 0])]);
const rig = new Rig({ bones: bones(), pieces: new Map(), animations: ['walk', 'jog', 'sprint'].map(clip) });
const MARKS: [number, string][] = [[11, 'arm_l'], [12, 'arm_r'], [13, 'fore_l'], [14, 'fore_r'], [15, 'hand_l'], [16, 'hand_r'], [23, 'leg_l'], [24, 'leg_r'], [25, 'shin_l'], [26, 'shin_r'], [27, 'foot_l'], [28, 'foot_r']];

/** What the webcam would see of a character that performs `exercise` */
function perform(exercise: Exercise, phases: number[]): { w: Landmark[]; at: (bone: string) => THREE.Vector3 }[] {
  const motion = new Motion(rig);
  for (let i = 0; i < 60; i++) motion.update(1 / 30, 0, exercise, phases[0]!, 0);
  return phases.map((phase) => {
    for (let i = 0; i < 6; i++) motion.update(1 / 30, 0, exercise, phase, 0);
    motion.root.updateMatrixWorld(true);
    const all = new Map(motion.bones.map((b) => [b.name, new THREE.Vector3().setFromMatrixPosition(b.matrixWorld)])), w: Landmark[] = Array.from({ length: 33 }, () => ({ x: 0, y: 0, z: 0 }));
    for (const [i, name] of MARKS) { const p = all.get(name)!; w[i] = { x: p.x, y: -p.y, z: -p.z }; }
    return { w, at: (bone) => all.get(bone)! };
  });
}
describe('the characters show the exercises so that the camera would count them', () => {
  for (const { exercise } of STATIONS) if (exercise) {
    it(exercise, () => {
      const [start, half, end] = perform(exercise, [0, 0.5, 1]).map(({ w }) => Math.max(...progress(w, exercise))) as [number, number, number];
      expect(start).toBeLessThan(0.1); expect(half).toBeGreaterThanOrEqual(start); expect(half).toBeLessThan(1.01); expect(end).toBeGreaterThan(0.95);
    });
    it(`${exercise}: feet stay on the floor and do not slide`, () => {
      const poses = perform(exercise, [0, 0.2, 0.4, 0.6, 0.8, 1]), ankles = poses.map(({ at }) => (['foot_l', 'foot_r'] as const).map((f) => at(f)));
      for (const pair of ankles) for (const a of pair) expect(a.y).toBeGreaterThan(0.06);
      // In a jumping jack both feet move, and one of them when a knee goes up.
      const slide = [0, 1].map((side) => Math.max(...ankles.map((pair) => pair[side]!.distanceTo(ankles[0]![side]!))));
      if (exercise !== 'jack') expect(Math.min(...slide)).toBeLessThan(0.015);
      if (exercise === 'squat' || exercise === 'arms') expect(Math.max(...slide)).toBeLessThan(0.015);
    });
  }
  it('squats go down to the height of the knees, with level arms and the shoulders above the feet', () => {
    const { at } = perform('squat', [1])[0]!;
    expect(at('leg_l').y - at('shin_l').y).toBeLessThan(0.08);
    expect(Math.abs(at('arm_l').y - at('hand_l').y)).toBeLessThan(0.08);
    expect(at('arm_l').z).toBeGreaterThan(-0.05); expect(at('arm_l').z).toBeLessThan(0.12);
  });
  it('lifts one knee after the other, also when somebody is so quick that the feet hardly touch the floor', () => {
    const up = (phases: number[]) => perform('knee', phases).map(({ at }) => at('shin_l').y - at('shin_r').y);
    for (const phases of [[1, 0.5, 0, 0.5, 1], [1, 0.6, 0.35, 0.6, 1]]) { const high = up(phases); expect(Math.sign(high[0]!)).toBe(-Math.sign(high[4]!)); expect(Math.abs(high[4]!)).toBeGreaterThan(0.2); }
  });
  it('no leg jumps from one picture to the next', () => {
    const motion = new Motion(rig), foot = () => { motion.root.updateMatrixWorld(true); return (['foot_l', 'foot_r'] as const).map((f) => new THREE.Vector3().setFromMatrixPosition(motion.bones.find((b) => b.name === f)!.matrixWorld)); };
    for (let i = 0; i < 60; i++) motion.update(1 / 30, 0, 'knee', 0, 0);
    let last = foot(), most = 0;
    for (let i = 0; i < 90; i++) { motion.update(1 / 30, 0, 'knee', (1 - Math.cos((i / 30) * 2 * Math.PI)) / 2, 0); const now = foot(); most = Math.max(most, ...now.map((p, s) => p.distanceTo(last[s]!))); last = now; }
    expect(most).toBeLessThan(0.075);
  });
});
