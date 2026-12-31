import type { Exercise } from '../games/stations';

export interface Landmark { x: number; y: number; z: number; visibility?: number }

const LM = { nose: 0, shoulder: [11, 12], wrist: [15, 16], hip: [23, 24], knee: [25, 26], ankle: [27, 28] } as const;
const MIN_VISIBILITY = 0.5;
type P = Landmark;
const mid = (a: P, b: P): P => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2 });
const clamp = (v: number) => Math.min(1, Math.max(0, v));
/** 0 at `from`, 1 at `to` */
const ramp = (v: number, from: number, to: number) => clamp((v - from) / (to - from));

/** Angle at b in degrees */
export function angle(a: P, b: P, c: P): number {
  const u = [a.x - b.x, a.y - b.y, a.z - b.z] as const, v = [c.x - b.x, c.y - b.y, c.z - b.z] as const;
  const dot = u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
  return (Math.acos(Math.min(1, Math.max(-1, dot / (Math.hypot(...u) * Math.hypot(...v) || 1)))) * 180) / Math.PI;
}

/** Whether everything an exercise needs is in the picture */
export function visible(image: P[] | null, exercise: Exercise): boolean {
  if (!image) return false;
  const needed = exercise === 'arms' ? [...LM.shoulder, ...LM.wrist, ...LM.hip]
    : exercise === 'jack' ? [...LM.shoulder, ...LM.wrist, ...LM.hip, ...LM.ankle] : [...LM.shoulder, ...LM.hip, ...LM.knee, ...(exercise === 'squat' ? LM.ankle : [])];
  // Wrists may leave the top of the picture when they are stretched up, so they only have to be found.
  return needed.every((i) => (image[i]?.visibility ?? 1) >= ((LM.wrist as readonly number[]).includes(i) ? 0.2 : MIN_VISIBILITY));
}

/**
 * How far along the movement is, for every counter of the exercise: 0 = starting position, 1 = turning point.
 * Uses MediaPipe's world landmarks, which are in metres with y pointing down, so distance to the camera does not matter.
 */
export function progress(w: P[], exercise: Exercise): number[] {
  const at = (i: number) => w[i]!;
  const [ls, rs] = LM.shoulder.map(at) as [P, P], [lh, rh] = LM.hip.map(at) as [P, P], [lk, rk] = LM.knee.map(at) as [P, P];
  const [la, ra] = LM.ankle.map(at) as [P, P], [lw, rw] = LM.wrist.map(at) as [P, P];
  const shoulders = mid(ls, rs), hips = mid(lh, rh), torso = Math.hypot(shoulders.x - hips.x, shoulders.y - hips.y, shoulders.z - hips.z) || 0.5;
  /** 0 = hands at the hips, 1 = hands at the height of the head. Bent elbows are fine. */
  const arms = Math.min(...[lw, rw].map((hand) => ramp((shoulders.y - hand.y) / torso, -0.5, 0.5)));
  switch (exercise) {
    case 'squat': return [ramp((angle(lh, lk, la) + angle(rh, rk, ra)) / 2, 165, 105)];
    case 'arms': return [arms];
    case 'jack': {
      const legs = ramp(Math.abs(la.x - ra.x) / torso, 0.45, 0.95);
      return [Math.min(arms, legs)];
    }
    case 'knee': return [[lh, lk], [rh, rk]].map(([hip, knee]) => ramp((knee!.y - hip!.y) / torso, 0.7, 0.2));
  }
}

/** From HIGH on somebody is at the turning point, below LOW back again. `SMOOTH_MS`: time constant, so that slow devices with few pictures per second count just as well. */
export const HIGH = 0.75, LOW = 0.3;
const SMOOTH_MS = 35, MIN_REP_MS = 250;
/** Counts a repetition when somebody was at the turning point and is back again. */
export class RepCounter {
  count = 0;
  /** For the bar on the screen and the avatar */
  phase = 0;
  private last = 0;
  private readonly tracks: { value: number; high: boolean; at: number }[] = [];

  update(values: number[], time: number): boolean {
    let counted = false;
    const share = 1 - Math.exp(-(time - this.last) / SMOOTH_MS);
    this.last = time;
    values.forEach((value, i) => {
      const track = (this.tracks[i] ??= { value, high: false, at: -Infinity });
      track.value += (value - track.value) * share;
      if (!track.high && track.value > HIGH) track.high = true;
      else if (track.high && track.value < LOW) {
        track.high = false;
        if (time - track.at < MIN_REP_MS) return;
        track.at = time;
        this.count++;
        counted = true;
      }
    });
    this.phase = Math.max(0, ...this.tracks.map((t) => t.value));
    return counted;
  }
}
