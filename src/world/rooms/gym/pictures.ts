import * as THREE from 'three';
import { seeded } from '../../../games/questions';
import type { Exercise } from '../../../games/stations';
import { picture, tiled } from '../../kit';

const loader = new THREE.TextureLoader();
export async function image(name: string, color: boolean): Promise<THREE.Texture> {
  const texture = tiled(await loader.loadAsync(`${import.meta.env.BASE_URL}assets/gym/${name}.webp`));
  texture.anisotropy = 8;
  if (color) texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
/** Artificial grass in lighter and darker lanes, 12 x 12 m */
export const turf = () => tiled(picture(256, 256, (c) => {
  c.fillStyle = '#5a8f66'; c.fillRect(0, 0, 256, 256); c.fillStyle = '#528660'; c.fillRect(0, 0, 128, 256);
  const r = seeded(5);
  for (let i = 0; i < 6000; i++) { c.fillStyle = r() < 0.5 ? 'rgba(40,90,55,.22)' : 'rgba(150,200,150,.2)'; c.fillRect(r() * 256, r() * 256, 1.5, 3); }
}));

type C = CanvasRenderingContext2D;
type P = [x: number, y: number];
const font = (c: C, px: number, align: CanvasTextAlign = 'center') => { c.font = `700 ${px}px Andika, sans-serif`; c.textAlign = align; c.textBaseline = 'middle'; };
/** Makes the letters smaller until they fit */
export function word(c: C, text: string, x: number, y: number, px: number, width: number): void {
  do font(c, px); while (c.measureText(text).width > width && px-- > 8);
  c.fillText(text, x, y);
}

// ---------------------------------------------------------------- Pictograms of the exercises. One unit is the height of the figure.
interface Pose { neck: P; hip: P; arms: [P, P][]; legs: [P, P][] }
const both = (elbow: P, hand: P): [P, P][] => [[elbow, hand], [[-elbow[0], elbow[1]], [-hand[0], hand[1]]]];
const POSES: Record<Exercise, [Pose, Pose]> = {
  jack: [{ neck: [0, 0.22], hip: [0, 0.55], arms: both([0.13, 0.37], [0.15, 0.55]), legs: both([0.05, 0.77], [0.05, 0.98]) }, { neck: [0, 0.22], hip: [0, 0.55], arms: both([0.19, 0.13], [0.2, -0.06]), legs: both([0.14, 0.75], [0.24, 0.95]) }],
  arms: [{ neck: [0, 0.22], hip: [0, 0.55], arms: both([0.14, 0.37], [0.16, 0.55]), legs: both([0.07, 0.77], [0.08, 0.98]) }, { neck: [0, 0.22], hip: [0, 0.55], arms: both([0.15, 0.08], [0.11, -0.12]), legs: both([0.07, 0.77], [0.08, 0.98]) }],
  squat: [{ neck: [0, 0.22], hip: [0, 0.55], arms: [[[0.14, 0.29], [0.3, 0.27]]], legs: [[[0.02, 0.77], [0, 0.98]]] }, { neck: [0.03, 0.43], hip: [-0.17, 0.72], arms: [[[0.18, 0.47], [0.34, 0.45]]], legs: [[[0.13, 0.75], [0, 0.98]]] }],
  knee: [{ neck: [0.01, 0.22], hip: [0, 0.55], arms: [[[-0.13, 0.35], [-0.06, 0.5]], [[0.12, 0.35], [0.24, 0.24]]], legs: [[[0, 0.77], [-0.02, 0.98]], [[0.2, 0.5], [0.19, 0.72]]] }, { neck: [0.01, 0.22], hip: [0, 0.55], arms: [[[0.13, 0.37], [0.26, 0.3]], [[-0.13, 0.34], [-0.13, 0.17]]], legs: [[[0.21, 0.53], [0.17, 0.75]], [[-0.02, 0.77], [-0.05, 0.98]]] }],
};
export function figure(c: C, pose: Pose, x: number, y: number, h: number, front: string, back = front): void {
  const at = ([px, py]: P): P => [x + px * h, y + py * h], limb = (points: P[], width: number, color: string) => { c.strokeStyle = color; c.lineWidth = width * h; c.lineCap = c.lineJoin = 'round'; c.beginPath(); points.map(at).forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](...p)); c.stroke(); };
  const { neck, hip, arms, legs } = pose, one = arms.length === 1;
  legs.forEach((leg, i) => limb([hip, ...leg], 0.085, i || one ? front : back));
  if (Math.abs(neck[0] - hip[0]) < 0.05 && legs.length === 2 && legs[0]![1][0] === -legs[1]![1][0]) { limb([[-0.06, neck[1] + 0.045], [0.06, neck[1] + 0.045], [0.03, hip[1]], [-0.03, hip[1]], [-0.06, neck[1] + 0.045]], 0.1, front); }
  else limb([[neck[0], neck[1] + 0.05], hip], 0.15, front);
  arms.forEach((arm, i) => limb([[neck[0] + Math.sign(arm[0][0]) * (legs.length === 2 && legs[0]![1][0] === -legs[1]![1][0] ? 0.08 : 0), neck[1] + 0.04], ...arm], 0.068, i || one ? front : back));
  c.fillStyle = front; c.beginPath(); c.arc(...at([neck[0] + 0.01, neck[1] - 0.115]), 0.088 * h, 0, 7); c.fill();
}
/** Two arrows that chase each other: again and again */
function again(c: C, x: number, y: number, r: number, color: string): void {
  c.strokeStyle = c.fillStyle = color; c.lineWidth = r * 0.3; c.lineCap = 'butt';
  for (const a of [0, Math.PI]) {
    c.beginPath(); c.arc(x, y, r, a + 0.35, a + 2.5); c.stroke();
    const e = a + 2.55, ex = x + Math.cos(e) * r, ey = y + Math.sin(e) * r, tx = -Math.sin(e), ty = Math.cos(e);
    c.beginPath(); c.moveTo(ex + tx * r * 0.6, ey + ty * r * 0.6); c.lineTo(ex + Math.cos(e) * r * 0.42, ey + Math.sin(e) * r * 0.42); c.lineTo(ex - Math.cos(e) * r * 0.42, ey - Math.sin(e) * r * 0.42); c.fill();
  }
}
/** Mat with both positions of an exercise. It is read from the side of the hall. */
export function matPicture(c: C, w: number, h: number, exercise: Exercise, title: string, color: string, dark: string): void {
  c.fillStyle = color; c.fillRect(0, 0, w, h);
  c.fillStyle = dark; c.fillRect(0, 0, w, h * 0.04); c.fillRect(0, h * 0.96, w, h * 0.04); c.fillRect(0, 0, h * 0.04, h); c.fillRect(w - h * 0.04, 0, h * 0.04, h);
  const [a, b] = POSES[exercise];
  figure(c, a, w * 0.27, h * 0.2, h * 0.52, '#ffffff', 'rgba(255,255,255,.62)'); figure(c, b, w * (exercise === 'squat' ? 0.73 : 0.72), h * 0.2, h * 0.52, '#ffffff', 'rgba(255,255,255,.62)');
  again(c, w / 2, h * 0.12, h * 0.045, '#ffd34d');
  c.fillStyle = '#ffffff'; word(c, title, w / 2, h * 0.84, h * 0.105, w * 0.8);
}
export function signPicture(c: C, w: number, h: number, exercise: Exercise, title: string, color: string): void {
  c.fillStyle = '#fbfaf5'; c.beginPath(); c.roundRect(0, 0, w, h, w * 0.05); c.fill();
  c.fillStyle = color; c.beginPath(); c.roundRect(w * 0.035, w * 0.035, w * 0.93, h * 0.2, w * 0.03); c.fill();
  c.fillStyle = '#ffffff'; word(c, title, w / 2, h * 0.135, h * 0.13, w * 0.82);
  const [a, b] = POSES[exercise], light = '#9aa6ad';
  figure(c, a, w * 0.27, h * 0.38, h * 0.54, '#22303a', light); figure(c, b, w * 0.73, h * 0.38, h * 0.54, color, light);
}

// ---------------------------------------------------------------- Griffin
/** Head of an eagle with the ears of a lion on a shield. Our own drawing, not the emblem of the school. `s`: height */
export function griffin(c: C, x: number, y: number, s: number): void {
  c.save(); c.translate(x, y); c.scale(s / 240, s / 240);
  const shield = (k: number) => { c.beginPath(); c.moveTo(-100 * k, -112 * k); c.quadraticCurveTo(0, -92 * k, 100 * k, -112 * k); c.bezierCurveTo(112 * k, 10 * k, 82 * k, 82 * k, 0, 122 * k); c.bezierCurveTo(-82 * k, 82 * k, -112 * k, 10 * k, -100 * k, -112 * k); c.fill(); };
  c.fillStyle = '#ffffff'; shield(1); c.fillStyle = '#c8232c'; shield(0.94); c.fillStyle = '#0d4da6'; shield(0.86);
  // Neck with feathers
  c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(-34, -46); c.bezierCurveTo(-70, -20, -72, 20, -58, 62); c.lineTo(-40, 44); c.lineTo(-34, 78); c.lineTo(-14, 54); c.lineTo(-2, 92); c.lineTo(14, 56); c.lineTo(36, 74); c.lineTo(34, 40); c.bezierCurveTo(30, 22, 34, 12, 44, 4); c.lineTo(30, -44); c.fill();
  // Head, ear and beak
  c.beginPath(); c.moveTo(-42, -30); c.lineTo(-52, -88); c.lineTo(-18, -62); c.bezierCurveTo(0, -72, 34, -68, 46, -44); c.lineTo(44, 4); c.lineTo(-30, 10); c.fill();
  c.fillStyle = '#f2b51d'; c.beginPath(); c.moveTo(36, -52); c.bezierCurveTo(72, -52, 88, -26, 76, 10); c.bezierCurveTo(70, -6, 58, -8, 46, -4); c.lineTo(28, -8); c.fill();
  c.fillStyle = '#c98f0c'; c.beginPath(); c.moveTo(28, -8); c.lineTo(48, -4); c.bezierCurveTo(54, 4, 50, 14, 40, 16); c.fill();
  c.fillStyle = '#0d4da6'; c.beginPath(); c.moveTo(6, -40); c.lineTo(36, -34); c.bezierCurveTo(32, -20, 14, -20, 6, -40); c.fill();
  c.fillStyle = '#ffffff'; c.beginPath(); c.arc(24, -31, 4, 0, 7); c.fill();
  c.strokeStyle = '#0d4da6'; c.lineWidth = 5; c.lineCap = 'round';
  for (const [ax, ay] of [[-36, 0], [-10, 8], [-26, 26], [0, 30], [16, 14]] as const) { c.beginPath(); c.moveTo(ax - 9, ay); c.quadraticCurveTo(ax, ay + 12, ax + 10, ay); c.stroke(); }
  c.strokeStyle = '#c8232c'; c.beginPath(); c.moveTo(-42, -72); c.lineTo(-34, -48); c.stroke();
  c.restore();
}
export function cheer(c: C, w: number, h: number): void {
  c.lineJoin = 'round'; font(c, h * 0.94); const text = 'GO GRIFFINS!', wide = c.measureText(text).width, k = Math.min(1, (w - 24) / wide);
  c.save(); c.translate(w / 2, h * 0.54); c.scale(k, 1); c.strokeStyle = '#f2b51d'; c.lineWidth = h * 0.13; c.strokeText(text, 0, 0); c.fillStyle = '#0d4da6'; c.fillText(text, 0, 0); c.restore();
}
/** Pennant of a team. The words are the teams the school really has. */
export function banner(c: C, w: number, h: number, team: string, red: boolean): void {
  const ground = red ? '#c3202a' : '#f5c02c', ink = red ? '#ffd44a' : '#b81f28';
  c.fillStyle = ground; c.beginPath(); c.moveTo(0, 0); c.lineTo(w, 0); c.lineTo(w, h * 0.8); c.lineTo(w / 2, h); c.lineTo(0, h * 0.8); c.fill();
  c.strokeStyle = ink; c.lineWidth = 3; c.beginPath(); c.moveTo(7, 9); c.lineTo(w - 7, 9); c.lineTo(w - 7, h * 0.78); c.lineTo(w / 2, h * 0.955); c.lineTo(7, h * 0.78); c.closePath(); c.stroke();
  griffin(c, w / 2, h * 0.3, h * 0.36);
  c.fillStyle = ink; word(c, 'GRIFFINS', w / 2, h * 0.56, 24, w - 24); word(c, team, w / 2, h * 0.68, 30, w - 22);
  c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 5 : 12; c[i ? 'lineTo' : 'moveTo'](w / 2 + Math.cos(a) * r, h * 0.82 + Math.sin(a) * r); } c.fill();
}

// ---------------------------------------------------------------- Scoreboard with the real time
const SEGMENTS = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgedc', 'abc', 'abcdefg', 'abcdfg'];
function digit(c: C, n: number, x: number, y: number, h: number, on: string): void {
  const w = h * 0.52, t = h * 0.11, m = h / 2, bars: Record<string, [number, number, number, number]> = { a: [t, 0, w - t, 0], b: [w, t, w, m - t], c: [w, m + t, w, h - t], d: [t, h, w - t, h], e: [0, m + t, 0, h - t], f: [0, t, 0, m - t], g: [t, m, w - t, m] };
  c.lineWidth = t; c.lineCap = 'round';
  for (const [name, [x0, y0, x1, y1]] of Object.entries(bars)) { c.strokeStyle = SEGMENTS[n]!.includes(name) ? on : 'rgba(255,255,255,.05)'; c.beginPath(); c.moveTo(x + x0, y + y0); c.lineTo(x + x1, y + y1); c.stroke(); }
}
export const BOARD: P = [512, 272];
export function scoreboard(c: C, now: Date): void {
  const [w, h] = BOARD, two = (n: number, x: number, y: number, s: number, color: string) => { digit(c, Math.floor(n / 10), x, y, s, color); digit(c, n % 10, x + s * 0.76, y, s, color); };
  c.fillStyle = '#0a1a33'; c.fillRect(0, 0, w, h);
  c.strokeStyle = '#e9ecef'; c.lineWidth = 6; c.strokeRect(7, 7, w - 14, h - 14);
  c.fillStyle = '#f2b51d'; word(c, 'GERMAN SCHOOL', w / 2, 42, 50, w - 60);
  c.strokeRect(136, 76, 240, 98); c.fillStyle = '#05070a'; c.fillRect(139, 79, 234, 92);
  two(now.getHours(), 158, 91, 68, '#ff3b2f'); two(now.getMinutes(), 266, 91, 68, '#ff3b2f');
  c.fillStyle = '#ff3b2f'; for (const y of [111, 139]) { c.beginPath(); c.arc(256, y, 5.5, 0, 7); c.fill(); }
  c.fillStyle = '#ffffff'; word(c, 'HOME', 72, 98, 26, 90); word(c, 'GUEST', 440, 98, 26, 90); word(c, 'PERIOD', w / 2, 200, 22, 100);
  // 1961: the year in which the school was founded
  c.fillStyle = '#05070a'; c.fillRect(28, 118, 88, 74); c.fillRect(396, 118, 88, 74); c.fillRect(236, 216, 40, 40);
  two(19, 37, 130, 50, '#ffc23a'); two(61, 405, 130, 50, '#ffc23a'); digit(c, 4, 249, 222, 28, '#ffc23a');
}

// ---------------------------------------------------------------- Balls
/** Four balls next to each other as maps of the globe: basketball, volleyball, handball, football */
export const balls = () => picture(512, 256, (c) => {
  const image = c.createImageData(512, 256), golden = (1 + Math.sqrt(5)) / 2, faces: [number, number, number, number][] = [], r = seeded(9);
  for (const a of [-1, 1]) for (const b of [-1, 1]) for (let k = 0; k < 3; k++) { const l = Math.hypot(1, golden), v = [0, a / l, (b * golden) / l]; faces.push([v[k % 3]!, v[(k + 1) % 3]!, v[(k + 2) % 3]!, 2.327]); }
  for (const a of [-1, 1]) for (const b of [-1, 1]) for (const d of [-1, 1]) faces.push([a / Math.sqrt(3), b / Math.sqrt(3), d / Math.sqrt(3), 2.267]);
  for (const a of [-1, 1]) for (const b of [-1, 1]) for (let k = 0; k < 3; k++) { const l = Math.hypot(1 / golden, golden), v = [0, a / golden / l, (b * golden) / l]; faces.push([v[(k + 1) % 3]!, v[k % 3]!, v[(k + 2) % 3]!, 2.267]); }
  for (let py = 0; py < 256; py++) for (let px = 0; px < 512; px++) {
    const kind = (px >> 8) + (py >> 7) * 2, u = ((px & 255) + 0.5) / 256 * Math.PI * 2, t = ((py & 127) + 0.5) / 128 * Math.PI, x = Math.cos(u) * Math.sin(t), y = Math.cos(t), z = Math.sin(u) * Math.sin(t);
    let rgb = [0, 0, 0];
    if (kind === 0) { const seam = Math.min(Math.abs(y), Math.abs(x), Math.abs(Math.abs(z) - 0.42 - 0.32 * y * y - 0.12 * x * x)) < 0.022; rgb = seam ? [34, 24, 20] : [204, 98, 34].map((v) => v * (0.93 + r() * 0.12)); }
    else if (kind === 1) {
      const a = [x, y, z].map(Math.abs), m = a.indexOf(Math.max(...a)), s = [x, y, z][(m + 1) % 3]! / a[m]!, band = Math.floor((s + 1) * 1.5), line = Math.abs(((s + 1) * 1.5) % 1 - 0.5) > 0.46 || a[(m + 2) % 3]! / a[m]! > 0.96 || a[(m + 1) % 3]! / a[m]! > 0.97;
      rgb = line ? [70, 80, 96] : [[246, 246, 242], [246, 198, 40], [32, 84, 172]][(band + m) % 3]!;
    } else if (kind === 2) { const s = Math.sin(x * 4 + Math.sin(y * 5) * 1.2) + Math.cos(z * 4.5); rgb = Math.abs(s) < 0.07 ? [40, 20, 24] : s > 0 ? [198, 34, 44] : [240, 238, 230]; }
    else {
      let best = -1, second = -1, at = 0;
      faces.forEach(([fx, fy, fz, d], i) => { const v = (x * fx + y * fy + z * fz) / d; if (v > best) { second = best; best = v; at = i; } else if (v > second) second = v; });
      rgb = best - second < 0.004 ? [120, 122, 126] : at < 12 ? [26, 27, 30] : [244, 244, 240];
    }
    image.data.set([rgb[0]!, rgb[1]!, rgb[2]!, 255], (py * 512 + px) * 4);
  }
  c.putImageData(image, 0, 0);
});
/** Net of a volleyball court, 1 x 1 m */
export const mesh = () => tiled(picture(256, 256, (c) => { c.strokeStyle = '#ffffff'; c.lineWidth = 3.2; for (let i = 0; i <= 10; i++) { c.beginPath(); c.moveTo(i * 25.6, 0); c.lineTo(i * 25.6, 256); c.moveTo(0, i * 25.6); c.lineTo(256, i * 25.6); c.stroke(); } }));
