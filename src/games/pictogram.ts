import type { Landmark } from '../pose/exercise';
import type { Exercise } from './stations';

/**
 * The signs of the exercises: start position, end position, arrows for the way between them.
 * Every figure is a body in space, with the joints the webcam looks for, so tests can ask the counter whether the drawn position counts.
 * The panel shows the drawing as SVG, the gym paints the same paths on its boards.
 */
export type Side = 'l' | 'r';
type Point = readonly [x: number, y: number];
type Joint = readonly [x: number, y: number, z: number];
type Limb = readonly [Joint, Joint, Joint];
export interface Body { shoulders: Record<Side, Joint>; hips: Record<Side, Joint>; head: Joint; arms: Record<Side, Limb>; legs: Record<Side, readonly [Joint, Joint, Joint, Joint]> }

const { sin, cos, PI, hypot, max, min } = Math, rad = (degrees: number) => (degrees * PI) / 180;
/** Metres of a child, a little long in the limbs, because that is easier to read */
const TORSO = 0.46, SHOULDER = 0.165, HIP = 0.08, UPPER = 0.25, FORE = 0.25, THIGH = 0.38, SHIN = 0.38, FOOT = 0.13, NECK = 0.245, HEAD = 0.122;
const ARM = 0.1, LEG = 0.13, FRONT = 0.115, SOLE = 0.075;

interface Stance {
  /** Upper body leans forward */
  lean?: number;
  /** Per side, left first: how far upper arm and forearm (thigh and shin) point away from hanging down, forwards and to the side, in degrees */
  arms: readonly [Angles, Angles]; legs: readonly [Angles, Angles];
}
type Angles = readonly [front1: number, front2: number, out1?: number, out2?: number];
/** From the hips, y down, x to the left hand of the figure, z away from who is looking: just like the landmarks of the webcam */
export function body({ lean = 0, arms, legs }: Stance): Body {
  const a = rad(lean), up = (l: number, x: number): Joint => [x, -l * cos(a), -l * sin(a)];
  const go = ([x, y, z]: Joint, l: number, front: number, out = 0): Joint => { const f = rad(front), o = rad(out); return [x + l * sin(o), y + l * cos(o) * cos(f), z - l * cos(o) * sin(f)]; };
  const pair = <T>(f: (s: 1 | -1, i: 0 | 1) => T): Record<Side, T> => ({ l: f(1, 0), r: f(-1, 1) });
  const shoulders = pair((s) => up(TORSO, s * SHOULDER)), hips = pair((s): Joint => [s * HIP, 0, 0]);
  return {
    shoulders, hips, head: up(TORSO + NECK, 0),
    arms: pair((s, i) => { const [f1, f2, o1 = 0, o2 = o1] = arms[i], from = shoulders[s > 0 ? 'l' : 'r'], elbow = go(from, UPPER, f1, s * o1); return [from, elbow, go(elbow, FORE, f2, s * o2)]; }),
    legs: pair((s, i) => { const [f1, f2, o1 = 0, o2 = o1] = legs[i], from = hips[s > 0 ? 'l' : 'r'], knee = go(from, THIGH, f1, s * o1), ankle = go(knee, SHIN, f2, s * o2); return [from, knee, ankle, [ankle[0] + s * FOOT * 0.35, ankle[1] + (LEG - SOLE) / 2, ankle[2] - FOOT]]; }),
  };
}
/** The figure as the webcam would find it */
export function landmarks(b: Body): Landmark[] {
  const w: Landmark[] = Array.from({ length: 33 }, () => ({ x: 0, y: 0, z: 0, visibility: 1 })), set = (i: number, [x, y, z]: Joint) => { w[i] = { x, y, z, visibility: 1 }; };
  (['l', 'r'] as const).forEach((s, i) => { set(11 + i, b.shoulders[s]); set(13 + i, b.arms[s][1]); set(15 + i, b.arms[s][2]); set(23 + i, b.hips[s]); set(25 + i, b.legs[s][1]); set(27 + i, b.legs[s][2]); });
  return w;
}

const same = (a: Angles): readonly [Angles, Angles] => [a, a], down = same([13, 24]), straight = same([0, 0]);
interface Sign {
  /** Seen from the front, or from the side, walking to the right */
  view: 'front' | 'side';
  frames: Body[];
  /** Where the movement has to get to: a dashed line at the height of this joint of the end position */
  goal: (end: Body) => number;
  /** Arrows of the end positions, in metres from the middle of the hips: from, over, to */
  moves: readonly (readonly [Point, Point, Point])[][];
}
export const SIGNS: Record<Exercise, Sign> = {
  // Sit down on a chair that is not there: hips back, heels on the floor, arms forward
  squat: {
    view: 'side', frames: [body({ arms: down, legs: straight }), body({ lean: 36, arms: same([88, 90]), legs: same([76, -20]) })],
    goal: (end) => end.legs.r[1][1],
    moves: [[[[-0.2, -0.56], [-0.2, -0.4], [-0.2, -0.16]]]],
  },
  jack: {
    view: 'front', frames: [body({ arms: same([0, 0, 10, 4]), legs: same([0, 0, 0]) }), body({ arms: same([0, 0, 142, 164]), legs: same([0, 0, 25]) })],
    goal: (end) => end.head[1] - HEAD,
    moves: [[[[0.42, -0.13], [0.62, -0.42], [0.5, -0.78]], [[-0.42, -0.13], [-0.62, -0.42], [-0.5, -0.78]], [[0.05, 0.6], [0.1, 0.6], [0.23, 0.6]], [[-0.05, 0.6], [-0.1, 0.6], [-0.23, 0.6]]]],
  },
  // One knee after the other, the arm of the other side swings along
  knee: {
    view: 'side', frames: [body({ arms: down, legs: straight }), body({ arms: [[42, 125], [-38, 40]], legs: [[0, 0], [92, -2]] }), body({ arms: [[-38, 40], [42, 125]], legs: [[92, -2], [0, 0]] })],
    goal: (end) => end.hips.r[1],
    moves: [[[[0.19, 0.46], [0.19, 0.3], [0.19, 0.12]]], [[[0.19, 0.46], [0.19, 0.3], [0.19, 0.12]]]],
  },
  arms: {
    view: 'front', frames: [body({ arms: same([0, 0, 10, 4]), legs: same([0, 0, 4]) }), body({ arms: same([0, 0, 156, 172]), legs: same([0, 0, 4]) })],
    goal: (end) => end.head[1] - HEAD,
    moves: [[[[0.4, -0.08], [0.66, -0.42], [0.46, -0.8]], [[-0.4, -0.08], [-0.66, -0.42], [-0.46, -0.8]]]],
  },
};

export type Tone = 'start' | 'startFar' | 'end' | 'endFar' | 'move' | 'way' | 'goal' | 'paper';
export type Palette = Record<Tone, string>;
/** One path. With a width it is a line, otherwise an area. `frame`: which position it belongs to, −1 = between them */
export interface Mark { d: string; tone: Tone; frame: number; width?: number; dash?: string }
/** Size of the drawing in metres of the figure. All four have the same. */
export const SIZE = { w: 2.7, h: 2.08 } as const;

const n = (v: number) => String(Math.round(v * 1000) / 1000), line = (points: readonly Point[]) => points.map(([x, y], i) => `${i ? 'L' : 'M'}${n(x)} ${n(y)}`).join('');
const disc = ([x, y]: Point, r: number) => `M${n(x - r)} ${n(y)}a${n(r)} ${n(r)} 0 1 0 ${n(2 * r)} 0a${n(r)} ${n(r)} 0 1 0 ${n(-2 * r)} 0Z`;
/** Bent arrow with a solid head */
function arrow(from: Point, over: Point, to: Point, width: number, tone: Tone, frame: number): Mark[] {
  const dx = to[0] - over[0], dy = to[1] - over[1], l = hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, head = width * 1.9, wide = width * 1.45, neck: Point = [to[0] - ux * head * 0.8, to[1] - uy * head * 0.8], base: Point = [to[0] - ux * head, to[1] - uy * head];
  return [{ d: `M${n(from[0])} ${n(from[1])}Q${n(over[0])} ${n(over[1])} ${n(neck[0])} ${n(neck[1])}`, tone, frame, width }, { d: `${line([to, [base[0] - uy * wide, base[1] + ux * wide], [base[0] + uy * wide, base[1] - ux * wide]])}Z`, tone, frame }];
}

const cache = new Map<Exercise, Mark[]>();
/** Everything that has to be drawn, from back to front */
export function marks(exercise: Exercise): Mark[] {
  const known = cache.get(exercise);
  if (known) return known;
  const { view, frames, goal, moves } = SIGNS[exercise], side = view === 'side', out: Mark[] = [];
  const flat = ([x, y, z]: Joint): Point => (side ? [-z, y] : [x, y]);
  const spans = frames.map((b, i) => {
    const points = [...Object.values(b.arms).flat(), ...Object.values(b.legs).flat(), b.head].map((p) => flat(p)[0]), arrows = i ? moves[i - 1]!.flat().map((p) => p[0]) : [];
    return [min(...points.map((x) => x - LEG / 2), ...arrows.map((x) => x - 0.07)), max(...points.map((x) => x + LEG / 2), ...arrows.map((x) => x + 0.07))] as const;
  });
  const gap = frames.length > 2 ? 0.28 : 0.5, total = spans.reduce((sum, [a, b]) => sum + b - a, 0) + gap * (frames.length - 1), floor = SIZE.h - 0.16;
  let left = (SIZE.w - total) / 2;
  frames.forEach((b, frame) => {
    const [from, to] = spans[frame]!, x0 = left - from, y0 = floor - max(b.legs.l[2][1], b.legs.r[2][1]) - LEG / 2, tone: Tone = frame ? 'end' : 'start', far: Tone = frame ? 'endFar' : 'startFar';
    const put = (p: Joint): Point => { const [x, y] = flat(p); return [x + x0, y + y0]; }, at = ([x, y]: Point): Point => [x + x0, y + y0];
    /** A thin gap in the colour of the paper keeps limbs apart that lie on top of each other. */
    const limb = (joints: readonly Joint[], width: number, t: Tone, apart = false) => { const d = line(joints.map(put)); if (apart) out.push({ d, tone: 'paper', frame, width: width + 0.066 }); out.push({ d, tone: t, frame, width }); };
    const leg = (s: Side, t: Tone, apart = false) => { limb(b.legs[s].slice(0, 3), LEG, t, apart); if (side) limb(b.legs[s].slice(2), SOLE, t); };
    if (frame) { const y = goal(b) + y0; out.push({ d: line([[left, y], [left + to - from, y]]), tone: 'goal', frame, width: 0.022, dash: '0.05 0.045' }); }
    if (side) {
      // Whatever is on the far side is lighter
      const bent = b.legs.l[1][1] !== b.legs.r[1][1];
      limb(b.arms.l, ARM, bent ? far : tone); if (bent) leg('l', far);
      const hip: Joint = [0, 0, 0], chest: Joint = [0, (b.shoulders.l[1] + b.shoulders.r[1]) / 2 + 0.035, b.shoulders.l[2]];
      if (bent) limb([hip, chest], 0.19, 'paper'); // cuts the far arm off the body
      leg('r', tone, bent); limb([hip, chest], 0.17, tone); limb(b.legs.r.slice(0, 2), LEG, tone);
      limb(b.arms.r, ARM, tone, true);
    } else {
      const [sl, sr, hl, hr] = [b.shoulders.l, b.shoulders.r, b.hips.l, b.hips.r].map(put) as [Point, Point, Point, Point], inset = FRONT / 2 - ARM / 2;
      for (const s of ['l', 'r'] as const) { leg(s, tone); limb(b.arms[s], ARM, tone); }
      const chest = `${line([[sl[0] - inset, sl[1] + 0.008], [hl[0] - 0.005, hl[1]], [hr[0] + 0.005, hr[1]], [sr[0] + inset, sr[1] + 0.008]])}Z`;
      out.push({ d: chest, tone, frame, width: FRONT }, { d: chest, tone, frame });
    }
    out.push({ d: disc(put(b.head), HEAD), tone, frame });
    if (frame) for (const [a, o, z] of moves[frame - 1]!) out.push(...arrow(at(a), at(o), at(z), 0.062, 'move', frame));
    // There and back again
    if (frame) { const x = left - gap / 2, r = gap * 0.36, y = floor - 1.06; out.push(...arrow([x - r, y - 0.07], [x, y - 0.07], [x + r, y - 0.07], 0.05, 'way', -1), ...arrow([x + r, y + 0.09], [x, y + 0.09], [x - r, y + 0.09], 0.05, 'way', -1)); }
    left += to - from + gap;
  });
  cache.set(exercise, out);
  return out;
}

const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
/** `share` of colour `a` on `b`, both as #rrggbb */
const blend = (a: string, b: string, share: number) => { const [p, q] = [channels(a), channels(b)]; return `#${p.map((v, i) => Math.round(v * share + q[i]! * (1 - share)).toString(16).padStart(2, '0')).join('')}`; };
export const palette = (paper: string, start: string, end: string, move: string): Palette => ({ paper, start, startFar: blend(start, paper, 0.45), end, endFar: blend(end, paper, 0.45), move, way: blend(start, paper, 0.72), goal: move });
/** Colours of the stations, light and dark */
export const COLORS: Record<Exercise, readonly [string, string]> = { squat: ['#c8402f', '#93261a'], jack: ['#1d5fa8', '#123f74'], knee: ['#2f7a4d', '#1c5231'], arms: ['#8a4fa0', '#5e3070'] };
export const onPaper = (exercise: Exercise): Palette => palette('#fbfaf5', '#2b3942', COLORS[exercise][0], '#ea8a00');

/** On a canvas, as large as it fits into the box */
export function paint(c: CanvasRenderingContext2D, exercise: Exercise, x: number, y: number, w: number, h: number, colors: Palette): void {
  const k = min(w / SIZE.w, h / SIZE.h);
  c.save();
  c.translate(x + (w - SIZE.w * k) / 2, y + (h - SIZE.h * k) / 2); c.scale(k, k);
  c.lineCap = c.lineJoin = 'round';
  for (const { d, tone, width, dash } of marks(exercise)) {
    const path = new Path2D(d);
    if (width === undefined) { c.fillStyle = colors[tone]; c.fill(path); continue; }
    c.strokeStyle = colors[tone]; c.lineWidth = width; c.setLineDash(dash ? dash.split(' ').map(Number) : []); c.stroke(path);
  }
  c.restore();
}

const NS = 'http://www.w3.org/2000/svg';
/** For the page: sharp at every size. `data-frame` tells which position a part belongs to. */
export function drawing(exercise: Exercise, label: string, colors = onPaper(exercise)): SVGSVGElement {
  const make = (tag: string, props: Record<string, string>) => { const node = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(props)) node.setAttribute(k, v); return node; };
  const svg = make('svg', { viewBox: `0 0 ${SIZE.w} ${SIZE.h}`, role: 'img', 'aria-label': label, class: 'pictogram' }) as SVGSVGElement, groups = new Map<number, SVGElement>();
  for (const { d, tone, width, dash, frame } of marks(exercise)) {
    let group = groups.get(frame);
    if (!group) { groups.set(frame, (group = make('g', { 'data-frame': String(frame), 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }))); svg.append(group); }
    group.append(make('path', width === undefined ? { d, fill: colors[tone] } : { d, fill: 'none', stroke: colors[tone], 'stroke-width': String(width), ...(dash ? { 'stroke-dasharray': dash } : {}) }));
  }
  return svg;
}
