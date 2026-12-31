import { describe, expect, it } from 'vitest';
import { progress, RepCounter, visible, type Landmark } from '../src/pose/exercise';
import type { Exercise } from '../src/games/stations';
import clips from './fixtures/jumping-jacks.json';

/** A person made of sticks, in metres, y down, hips at the origin. `k` runs from 0 (standing) to 1 (turning point). */
function person(exercise: Exercise, k: number, side: -1 | 1 = 1): Landmark[] {
  const w: Landmark[] = Array.from({ length: 33 }, () => ({ x: 0, y: 0, z: 0, visibility: 0.95 }));
  const set = (left: number, x: number, y: number, z = 0) => { w[left] = { x, y, z, visibility: 0.95 }; w[left + 1] = { x: -x, y, z, visibility: 0.95 }; };
  set(11, 0.18, -0.5); set(23, 0.1, 0); set(25, 0.1, 0.42); set(27, 0.1, 0.84);
  const lift = exercise === 'arms' || exercise === 'jack' ? k * Math.PI * 0.95 : 0;
  set(13, 0.18 + Math.sin(lift) * 0.28, -0.5 + Math.cos(lift) * 0.28); set(15, 0.18 + Math.sin(lift) * 0.55, -0.5 + Math.cos(lift) * 0.55);
  if (exercise === 'jack') { set(27, 0.1 + 0.25 * k, 0.8); set(25, 0.1 + 0.12 * k, 0.4); }
  if (exercise === 'squat') { const a = (k * 80 * Math.PI) / 180; set(25, 0.12, Math.cos(a) * 0.42, -Math.sin(a) * 0.42); set(27, 0.12, Math.cos(a) * 0.42 + 0.41, -Math.sin(a) * 0.42 + 0.08); }
  if (exercise === 'knee') { const a = (k * 85 * Math.PI) / 180, i = side > 0 ? 25 : 26; w[i] = { x: side * 0.1, y: Math.cos(a) * 0.42, z: -Math.sin(a) * 0.42, visibility: 0.95 }; }
  return w;
}
const FPS = 24;
function perform(exercise: Exercise, reps: number, seconds: number, depth = 1, noise = 0.01): number {
  const counter = new RepCounter();
  let r = 1;
  const jitter = () => ((r = (r * 16807) % 2147483647) / 2147483647 - 0.5) * 2 * noise;
  for (let i = 0; i <= reps * seconds * FPS; i++) {
    const at = i / FPS / seconds, k = ((1 - Math.cos(at * 2 * Math.PI)) / 2) * depth;
    const pose = person(exercise, k, Math.floor(at) % 2 ? 1 : -1).map((p) => ({ ...p, x: p.x + jitter(), y: p.y + jitter(), z: p.z + jitter() }));
    counter.update(progress(pose, exercise), (i / FPS) * 1000);
  }
  return counter.count;
}
describe('counting', () => {
  for (const [exercise, seconds] of [['squat', 2], ['jack', 1], ['knee', 0.8], ['arms', 1.5]] as const) {
    it(`${exercise}: counts ten repetitions`, () => expect(perform(exercise, 10, seconds)).toBe(10));
    it(`${exercise}: does not count standing around or half-hearted attempts`, () => { expect(perform(exercise, 10, seconds, 0.02, 0.03)).toBe(0); expect(perform(exercise, 10, seconds, 0.4)).toBe(0); });
  }
  it('asks for the whole body', () => {
    const pose = person('squat', 0);
    expect(visible(pose, 'squat')).toBe(true);
    pose[27]!.visibility = 0.1;
    expect([visible(pose, 'squat'), visible(pose, 'arms'), visible(null, 'arms')]).toEqual([false, true, false]);
  });
});

describe('real people doing jumping jacks (landmarks MediaPipe found in two videos)', () => {
  const count = (clip: (typeof clips)[number], exercise: Exercise, fps: number) => {
    const counter = new RepCounter();
    let next = 0;
    for (const [time, ...values] of clip.frames as number[][]) {
      if (time! < next) continue;
      next += 1000 / fps;
      const pose: Landmark[] = Array.from({ length: 33 }, () => ({ x: 0, y: 0, z: 0 }));
      clip.points.forEach((p, i) => { pose[p] = { x: values[i * 3]!, y: values[i * 3 + 1]!, z: values[i * 3 + 2]! }; });
      counter.update(progress(pose, exercise), time!);
    }
    return counter.count;
  };
  for (const clip of clips) for (const fps of [20, 14, 10, 8]) {
    it(`${clip.reps} repetitions at ${fps} pictures per second`, () => {
      expect(Math.abs(count(clip, 'jack', fps) - clip.reps)).toBeLessThanOrEqual(fps < 10 ? 1 : 0);
      expect(Math.abs(count(clip, 'arms', fps) - clip.reps)).toBeLessThanOrEqual(fps < 10 ? 1 : 0);
      expect(count(clip, 'squat', fps)).toBeLessThanOrEqual(1);
      expect(count(clip, 'knee', fps)).toBe(0);
    });
  }
});
