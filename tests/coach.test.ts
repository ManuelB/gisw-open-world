import { readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { COACH, clip } from '../src/games/coach';
import { COLORS, landmarks, marks, SIGNS, SIZE } from '../src/games/pictogram';
import { STATIONS } from '../src/games/stations';
import { HIGH, LOW, progress, RepCounter, visible } from '../src/pose/exercise';
import { choose } from '../src/world/rooms/gym/screens';

const EXERCISES = STATIONS.flatMap((s) => (s.exercise ? [s.exercise] : []));
/** Length and size of a film, read from its head */
function mp4(file: string): { seconds: number; width: number; height: number; fast: boolean; sound: boolean } {
  const data = readFileSync(file), at = (name: string) => data.indexOf(name, 0, 'latin1'), head = at('mvhd') + 4, track = at('tkhd') + 4;
  return { seconds: data.readUInt32BE(head + 16) / data.readUInt32BE(head + 12), width: data.readUInt32BE(track + 76) / 65536, height: data.readUInt32BE(track + 80) / 65536, fast: at('moov') < at('mdat'), sound: at('soun') >= 0 };
}

describe('every exercise is explained', () => {
  for (const exercise of EXERCISES) {
    it(`${exercise}: steps, mistakes and descriptions in both languages`, () => {
      const { steps, mistakes, sign, video } = COACH[exercise];
      for (const list of steps) { expect(list.length).toBeGreaterThanOrEqual(2); expect(list.length).toBeLessThanOrEqual(4); for (const step of list) { expect(step.length).toBeGreaterThan(10); expect(step.length).toBeLessThan(100); expect(step).toMatch(/\.$/); } }
      expect(steps[0].length).toBe(steps[1].length);
      for (const [de, en] of [mistakes, sign, video]) { expect(de.length).toBeGreaterThan(20); expect(en.length).toBeGreaterThan(20); expect(de).not.toBe(en); }
    });
    it(`${exercise}: a short film without sound that starts at once and is small`, () => {
      const file = `public/${clip(exercise).video.replace(/^\//, '')}`, film = mp4(file);
      expect(film.seconds).toBeGreaterThan(5.5); expect(film.seconds).toBeLessThan(10.5);
      expect([film.width, film.height, film.fast, film.sound]).toEqual([640, 640, true, false]);
      expect(statSync(file).size).toBeLessThan(400 * 1024); expect(statSync(file.replace('.mp4', '.jpg')).size).toBeLessThan(60 * 1024);
    });
  }
});

describe('the pictograms show what the camera counts', () => {
  for (const exercise of EXERCISES) {
    const { frames } = SIGNS[exercise], values = frames.map((b) => progress(landmarks(b), exercise));
    it(`${exercise}: from the start all the way to the turning point`, () => {
      expect(frames.length).toBeGreaterThanOrEqual(2);
      for (const b of frames) expect(visible(landmarks(b), exercise)).toBe(true);
      expect(Math.max(...values[0]!)).toBeLessThan(0.1);
      for (const v of values.slice(1)) expect(Math.max(...v)).toBeGreaterThan(0.95);
    });
    it(`${exercise}: doing what is drawn is counted`, () => {
      const counter = new RepCounter();
      let time = 0;
      // Stands still at each position for half a second: start, turning point, start, (other knee, start)
      for (const v of [...values.slice(1).flatMap((end) => [values[0]!, end]), values[0]!]) for (let i = 0; i < 12; i++) counter.update(v, (time += 40));
      expect(counter.count).toBe(frames.length - 1);
    });
    it(`${exercise}: everything lies inside of the drawing`, () => {
      for (const { d, width = 0 } of marks(exercise)) {
        const points = [...d.replace(/a[^M]*Z/g, '').matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map((m) => [Number(m[1]), Number(m[2])] as const);
        expect(points.length).toBeGreaterThan(0);
        for (const [x, y] of points) { expect(x - width / 2).toBeGreaterThanOrEqual(0); expect(x + width / 2).toBeLessThanOrEqual(SIZE.w); expect(y - width / 2).toBeGreaterThanOrEqual(0); expect(y + width / 2).toBeLessThanOrEqual(SIZE.h); }
      }
      expect(COLORS[exercise][0]).toMatch(/^#[0-9a-f]{6}$/);
    });
  }
  it('for the knees: first one, then the other', () => {
    const [, first, second] = SIGNS.knee.frames.map((b) => progress(landmarks(b), 'knee'));
    expect(first!.map((v) => v > HIGH)).toEqual([false, true]); expect(second!.map((v) => v > HIGH)).toEqual([true, false]);
    expect(Math.min(...first!)).toBeLessThan(LOW);
  });
});

describe('the screens in the gym', () => {
  it('play for whoever comes close, and only the nearest one', () => {
    expect(choose(-1, [20, 14, 9, 12])).toBe(-1);
    expect(choose(-1, [20, 14, 7.9, 12])).toBe(2);
    expect(choose(2, [20, 14, 8.6, 12])).toBe(2); // does not flicker at the border
    expect(choose(2, [20, 14, 9.1, 12])).toBe(-1);
    expect(choose(0, [3.4, 3, 9, 12])).toBe(0); expect(choose(0, [4, 3, 9, 12])).toBe(1);
  });
});
