import * as THREE from 'three';
import { EYES, type Pattern, type Print } from './looks';

/** One picture with eyes, mouths, prints and stripes, painted here. Where it is transparent, the colour of the skin or the cloth shows. */
const CELL = 256, COLUMNS = 4, ROWS = 5, WIDE = CELL * COLUMNS, HIGH = CELL * ROWS;
const CELLS = ['eye0', 'eye1', 'eye2', 'eye3', 'blink', 'glad', 'smile', 'laugh', 'freckles', 'plaster', 'light', 'dark', 'star', 'seven', 'bolt', 'heart', 'beast', 'plume'] as const;
export type Cell = (typeof CELLS)[number];
/** Corner and size of a picture in texture coordinates; v runs upwards */
export function cell(name: Cell | Print): { u: number; v: number; du: number; dv: number } {
  const i = CELLS.indexOf(name as Cell), pad = 2;
  return { u: ((i % COLUMNS) * CELL + pad) / WIDE, v: 1 - ((Math.floor(i / COLUMNS) + 1) * CELL - pad) / HIGH, du: (CELL - 2 * pad) / WIDE, dv: (CELL - 2 * pad) / HIGH };
}
/** Stripes run down a column: v from the shoulder to the hem or the cuff. Each pattern has one column for the body and one for the sleeves. */
const PATTERNS: Record<Pattern, { body: [number, number][]; sleeve: [number, number][] }> = {
  plain: { body: [], sleeve: [] },
  stripes: { body: Array.from({ length: 9 }, (_, i) => [0.13 + i * 0.09, 0.172 + i * 0.09]), sleeve: Array.from({ length: 9 }, (_, i) => [0.13 + i * 0.09, 0.172 + i * 0.09]) },
  sport: { body: [[0.835, 0.858]], sleeve: [[0.258, 0.284], [0.304, 0.33]] },
  band: { body: [[0.2, 0.36], [0.385, 0.405]], sleeve: [[0.2, 0.36], [0.385, 0.405]] },
  sleeves: { body: [], sleeve: [[0, 1]] },
  knit: { body: [[0.09, 0.105], [0.135, 0.18], [0.21, 0.225], [0.255, 0.3], [0.33, 0.345], [0.82, 0.835]], sleeve: [[0.09, 0.105], [0.135, 0.18], [0.21, 0.225], [0.255, 0.3], [0.33, 0.345], [0.73, 0.745]] },
};
const NAMES = Object.keys(PATTERNS) as Pattern[], COLUMN = 16;
export const patternAt = (name: Pattern, dark: boolean): { u: number; du: number; v: number; dv: number } => {
  const { u, v, dv } = cell(dark ? 'dark' : 'light'), i = NAMES.indexOf(name);
  return { u: u + (i * 2 * COLUMN + COLUMN / 2) / WIDE, du: COLUMN / WIDE, v: v + dv, dv: -dv };
};

let texture: THREE.Texture | null = null;
export function atlas(): THREE.Texture {
  if (texture) return texture;
  const canvas = Object.assign(document.createElement('canvas'), { width: WIDE, height: HIGH }), c = canvas.getContext('2d')!;
  CELLS.forEach((name, i) => {
    c.save();
    c.translate((i % COLUMNS) * CELL, Math.floor(i / COLUMNS) * CELL);
    c.beginPath(); c.rect(0, 0, CELL, CELL); c.clip();
    if (name.startsWith('eye')) eye(c, EYES[Number(name[3])]!);
    else if (name === 'light' || name === 'dark') patterns(c, name === 'light' ? '#f6f1e4' : '#24406b');
    else DRAW[name as keyof typeof DRAW](c);
    c.restore();
  });
  texture = new THREE.CanvasTexture(canvas);
  Object.assign(texture, { colorSpace: THREE.SRGBColorSpace, anisotropy: 8, premultiplyAlpha: true });
  return texture;
}

function patterns(c: CanvasRenderingContext2D, color: string): void {
  c.fillStyle = color;
  NAMES.forEach((name, i) => (['body', 'sleeve'] as const).forEach((part, k) => { for (const [a, b] of PATTERNS[name][part]) c.fillRect((i * 2 + k) * COLUMN + 2, a * CELL, COLUMN, (b - a) * CELL); }));
}
const mixed = (a: string, b: string, t: number) => `#${new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString()}`;

/** The left eye, seen from the front: the outer corner is on the right. */
function eye(c: CanvasRenderingContext2D, color: string): void {
  const x = 126, y = 134;
  const shape = () => { c.beginPath(); c.moveTo(x - 76, y + 14); c.bezierCurveTo(x - 80, y - 62, x - 36, y - 88, x + 4, y - 88); c.bezierCurveTo(x + 52, y - 88, x + 84, y - 50, x + 78, y + 10); c.bezierCurveTo(x + 72, y + 62, x + 36, y + 84, x, y + 84); c.bezierCurveTo(x - 40, y + 84, x - 72, y + 60, x - 76, y + 14); c.closePath(); };
  // Warm shadow around the eye
  c.save(); c.filter = 'blur(7px)'; c.fillStyle = 'rgba(120,50,30,.32)'; shape(); c.fill(); c.restore();
  shape(); c.fillStyle = '#fffdf8'; c.fill();
  c.save(); shape(); c.clip();
  const iris = c.createLinearGradient(0, y - 70, 0, y + 74);
  iris.addColorStop(0, mixed(color, '#0c0705', 0.86)); iris.addColorStop(0.45, mixed(color, '#0c0705', 0.35)); iris.addColorStop(1, mixed(color, '#fff0c8', 0.3));
  c.fillStyle = mixed(color, '#0c0705', 0.8); c.beginPath(); c.ellipse(x - 3, y - 2, 63, 80, 0, 0, 7); c.fill();
  c.fillStyle = iris; c.beginPath(); c.ellipse(x - 3, y - 2, 57, 74, 0, 0, 7); c.fill();
  c.fillStyle = '#120b09'; c.beginPath(); c.ellipse(x - 3, y - 6, 31, 42, 0, 0, 7); c.fill();
  const lid = c.createLinearGradient(0, y - 90, 0, y - 34); lid.addColorStop(0, 'rgba(50,25,40,.55)'); lid.addColorStop(1, 'rgba(50,25,40,0)'); c.fillStyle = lid; c.fillRect(0, 0, CELL, y - 30);
  c.fillStyle = '#fff'; c.beginPath(); c.ellipse(x + 20, y - 34, 18, 21, 0, 0, 7); c.fill();
  c.globalAlpha = 0.75; c.beginPath(); c.ellipse(x - 26, y + 34, 9, 10, 0, 0, 7); c.fill();
  c.restore();
  // Lower lid and lashes
  c.globalAlpha = 0.55; line(c, '#5a2c20', 5, [x - 62, y + 48, x, y + 122, x + 64, y + 42]); c.globalAlpha = 1;
  c.fillStyle = '#23140f'; c.beginPath(); c.moveTo(x - 86, y + 6); c.bezierCurveTo(x - 84, y - 74, x - 40, y - 105, x + 5, y - 105); c.bezierCurveTo(x + 50, y - 105, x + 82, y - 78, x + 108, y - 64);
  c.bezierCurveTo(x + 101, y - 44, x + 92, y - 34, x + 83, y - 20); c.bezierCurveTo(x + 66, y - 62, x + 38, y - 79, x + 4, y - 79); c.bezierCurveTo(x - 34, y - 79, x - 64, y - 56, x - 71, y + 2); c.closePath(); c.fill();
}
const line = (c: CanvasRenderingContext2D, color: string, width: number, ...p: [number, number, number, number, number, number][]) => { c.strokeStyle = color; c.lineWidth = width; c.lineCap = 'round'; for (const [ax, ay, bx, by, x, y] of p) { c.beginPath(); c.moveTo(ax, ay); c.quadraticCurveTo(bx, by, x, y); c.stroke(); } };
const outlined = (c: CanvasRenderingContext2D, fill: string, edge: string, width: number, path: () => void) => { c.lineJoin = 'round'; path(); c.strokeStyle = edge; c.lineWidth = width; c.stroke(); path(); c.fillStyle = fill; c.fill(); };
const DRAW = {
  /** The mascot's eye: round, amber, wide awake */
  beast(c: CanvasRenderingContext2D): void {
    const disc = (x: number, y: number, a: number, b: number, fill: string | CanvasGradient) => { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, a, b, 0, 0, 7); c.fill(); };
    c.save(); c.filter = 'blur(6px)'; disc(128, 132, 98, 108, 'rgba(96,52,20,.4)'); c.restore();
    disc(128, 130, 92, 104, '#2a1710'); disc(130, 134, 84, 96, '#fffdf8');
    const iris = c.createLinearGradient(0, 50, 0, 226); iris.addColorStop(0, '#4a2208'); iris.addColorStop(0.5, '#a85a12'); iris.addColorStop(1, '#ffc04a');
    disc(122, 134, 74, 90, '#3a1c0a'); disc(122, 136, 67, 83, iris); disc(121, 130, 43, 56, '#140b08'); disc(146, 94, 23, 27, '#fff');
    c.globalAlpha = 0.8; disc(94, 172, 11, 12, '#fff'); c.globalAlpha = 1;
  },
  /** A feather like the ones hidden in the game */
  plume(c: CanvasRenderingContext2D): void {
    c.translate(126, 124); c.rotate(0.62);
    // Curved vane with notches, the bare quill below it
    outlined(c, '#ffc933', '#fff3d6', 20, () => {
      c.beginPath(); c.moveTo(20, -116); c.bezierCurveTo(56, -70, 54, -20, 44, 6); c.lineTo(26, 6); c.lineTo(38, 24); c.bezierCurveTo(32, 48, 18, 62, 4, 72);
      c.bezierCurveTo(-18, 62, -32, 40, -36, 18); c.lineTo(-18, 12); c.lineTo(-40, -6); c.bezierCurveTo(-46, -30, -44, -46, -38, -58); c.lineTo(-18, -54); c.lineTo(-32, -74); c.bezierCurveTo(-20, -98, 0, -112, 20, -116); c.closePath();
    });
    line(c, '#fff3d6', 20, [2, 60, 2, 90, -8, 118]); line(c, '#e08e1a', 8, [10, -78, 10, 20, -8, 118]);
  },
  blink(c: CanvasRenderingContext2D): void { line(c, '#23140f', 15, [48, 140, 126, 196, 208, 134]); line(c, '#23140f', 11, [200, 142, 212, 140, 224, 128]); },
  glad(c: CanvasRenderingContext2D): void { line(c, '#23140f', 18, [50, 160, 126, 62, 206, 158]); },
  smile(c: CanvasRenderingContext2D): void {
    line(c, '#8c3a2c', 13, [66, 104, 128, 172, 190, 104]); line(c, '#8c3a2c', 9, [56, 100, 64, 100, 71, 108], [200, 100, 192, 100, 185, 108]);
    c.globalAlpha = 0.28; line(c, '#8c3a2c', 9, [108, 176, 128, 184, 148, 176]); c.globalAlpha = 1;
  },
  laugh(c: CanvasRenderingContext2D): void {
    const mouth = () => { c.beginPath(); c.moveTo(48, 84); c.quadraticCurveTo(128, 104, 208, 84); c.bezierCurveTo(212, 168, 172, 218, 128, 218); c.bezierCurveTo(84, 218, 44, 168, 48, 84); c.closePath(); };
    mouth(); c.fillStyle = '#5c1620'; c.fill(); c.save(); mouth(); c.clip();
    c.fillStyle = '#e8737a'; c.beginPath(); c.ellipse(128, 214, 56, 44, 0, 0, 7); c.fill();
    c.fillStyle = '#fffaf2'; c.beginPath(); c.moveTo(48, 70); c.lineTo(208, 70); c.lineTo(200, 114); c.quadraticCurveTo(128, 134, 56, 114); c.closePath(); c.fill(); c.restore();
    mouth(); c.strokeStyle = '#7e2a26'; c.lineWidth = 8; c.lineJoin = 'round'; c.stroke();
  },
  freckles(c: CanvasRenderingContext2D): void {
    c.fillStyle = 'rgba(140,72,36,.62)';
    for (const s of [-1, 1]) for (const [x, y, r] of [[44, 84, 5], [58, 128, 5.5], [70, 74, 4.5], [84, 116, 6], [98, 78, 5], [74, 168, 4.5], [102, 150, 5], [48, 170, 4]] as const) { c.beginPath(); c.ellipse(128 + s * x, y * 1.05, r * 0.62, r * 2.3, 0, 0, 7); c.fill(); }
  },
  plaster(c: CanvasRenderingContext2D): void {
    c.translate(128, 128); c.rotate(-0.5); c.fillStyle = '#f3b98a'; c.beginPath(); c.roundRect(-104, -40, 208, 80, 40); c.fill();
    c.fillStyle = '#ffe3c6'; c.fillRect(-36, -40, 72, 80); c.fillStyle = '#c98652'; for (const x of [-82, -58, 58, 82]) for (const y of [-14, 14]) { c.beginPath(); c.arc(x, y, 6, 0, 7); c.fill(); }
  },
  star(c: CanvasRenderingContext2D): void { outlined(c, '#ffc933', '#fff8e6', 26, () => { c.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 48 : 100, a = (i * Math.PI) / 5; c[i ? 'lineTo' : 'moveTo'](128 + Math.sin(a) * r, 136 - Math.cos(a) * r); } c.closePath(); }); },
  seven(c: CanvasRenderingContext2D): void { outlined(c, '#fffaf0', '#1f3458', 24, () => { c.beginPath(); for (const [x, y] of [[62, 40], [198, 40], [198, 78], [138, 224], [92, 224], [150, 84], [62, 84]] as const) c.lineTo(x, y); c.closePath(); }); },
  bolt(c: CanvasRenderingContext2D): void { outlined(c, '#ffc933', '#1f3458', 20, () => { c.beginPath(); for (const [x, y] of [[150, 24], [66, 142], [120, 142], [100, 232], [192, 106], [136, 106]] as const) c.lineTo(x, y); c.closePath(); }); },
  heart(c: CanvasRenderingContext2D): void { outlined(c, '#ff6b7d', '#fff8e6', 24, () => { c.beginPath(); c.moveTo(128, 214); c.bezierCurveTo(20, 140, 30, 48, 88, 48); c.bezierCurveTo(112, 48, 124, 64, 128, 78); c.bezierCurveTo(132, 64, 144, 48, 168, 48); c.bezierCurveTo(226, 48, 236, 140, 128, 214); c.closePath(); }); },
};
