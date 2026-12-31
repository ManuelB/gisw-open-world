import { shuffler } from './room';

type C = CanvasRenderingContext2D;
type P = [x: number, y: number];
const TAU = Math.PI * 2;

/** Wax crayon on paper. Everything is drawn in a field of 80 x 100. */
class Crayon {
  private readonly random: () => number;
  constructor(private readonly c: C, seed: number) { this.random = shuffler(seed); }
  private shake(v: number, by: number): number { return v + (this.random() - 0.5) * by; }
  line(points: P[], color: string, width = 1.6, closed = false): this {
    const { c } = this;
    c.strokeStyle = color; c.lineCap = c.lineJoin = 'round';
    for (let pass = 0; pass < 3; pass++) {
      c.globalAlpha = 0.55; c.lineWidth = width * (0.6 + this.random() * 0.5); c.beginPath();
      const list = closed ? [...points, points[0]!] : points;
      list.forEach(([x, y], i) => {
        const px = this.shake(x, 0.9), py = this.shake(y, 0.9);
        if (!i) { c.moveTo(px, py); return; }
        const [ox, oy] = list[i - 1]!;
        c.quadraticCurveTo(this.shake((ox + x) / 2, 1.4), this.shake((oy + y) / 2, 1.4), px, py);
      });
      c.stroke();
    }
    c.globalAlpha = 1;
    return this;
  }
  /** Fills with quick strokes, as children do, and draws the outline */
  fill(points: P[], color: string, edge = color, slope = 0.5): this {
    const { c } = this, xs = points.map((p) => p[0]), ys = points.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    c.save(); c.beginPath(); points.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y)); c.closePath();
    c.globalAlpha = 0.5; c.fillStyle = color; c.fill(); c.clip();
    c.strokeStyle = color; c.lineWidth = 1.7; c.globalAlpha = 0.62; c.beginPath();
    const reach = (x1 - x0) * slope;
    let left = true;
    c.moveTo(x0 - 2, y0 - 2);
    for (let y = y0 - reach; y < y1 + reach + 2; y += 1.25) { c.lineTo(left ? x1 + 2 : x0 - 2, this.shake(left ? y + reach : y, 1)); left = !left; }
    c.stroke(); c.restore();
    return this.line(points, edge, 1.3, true);
  }
  ring(x: number, y: number, rx: number, ry = rx, from = 0, to = TAU, n = 18): P[] { return Array.from({ length: n + 1 }, (_, i): P => { const a = from + ((to - from) * i) / n; return [x + Math.cos(a) * rx, y + Math.sin(a) * ry]; }); }
  dot(x: number, y: number, r: number, color: string): this { return this.fill(this.ring(x, y, r, r, 0, TAU, 12), color); }
  sun(x: number, y: number, r = 8): this {
    this.dot(x, y, r, '#f6b80c');
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; this.line([[x + Math.cos(a) * r * 1.35, y + Math.sin(a) * r * 1.35], [x + Math.cos(a) * r * 2, y + Math.sin(a) * r * 2]], '#f2a20a', 1.3); }
    return this;
  }
  grass(y: number, color = '#4b9a3c'): this { this.fill([[-2, y], [30, y - 2], [60, y + 1], [82, y - 1], [82, 102], [-2, 102]], color); for (let x = 2; x < 80; x += 5) this.line([[x, y + 1], [this.shake(x, 3), y - 4]], color, 1); return this; }
  cloud(x: number, y: number, color = '#8fc1e8'): this { return this.line([[x - 9, y + 3], [x - 8, y - 3], [x - 3, y - 4], [x, y - 8], [x + 5, y - 4], [x + 10, y - 2], [x + 9, y + 3]], color, 1.5, true); }
  tree(x: number, y: number, crown: string, r = 11): this { this.fill([[x - 2.5, y], [x - 2, y - 18], [x + 2, y - 18], [x + 3, y]], '#8a5a2c'); return this.fill(this.ring(x, y - 24, r, r * 0.95), crown); }
  flower(x: number, y: number, color: string, h = 16): this { this.line([[x, y], [x + 1, y - h]], '#3e8f3c', 1.4).line([[x, y - h * 0.4], [x + 5, y - h * 0.6]], '#3e8f3c', 1.8); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; this.dot(x + 1 + Math.cos(a) * 3.6, y - h + Math.sin(a) * 3.6, 1.9, color); } return this.dot(x + 1, y - h, 1.8, '#f6c51c'); }
  person(x: number, y: number, h: number, shirt: string, hair: string, skin = '#f0c39c'): this {
    const r = h * 0.17;
    this.line([[x - h * 0.1, y], [x - h * 0.05, y - h * 0.35]], '#33507f', 2.2).line([[x + h * 0.1, y], [x + h * 0.05, y - h * 0.35]], '#33507f', 2.2);
    this.fill([[x - h * 0.09, y - h * 0.65], [x + h * 0.09, y - h * 0.65], [x + h * 0.17, y - h * 0.3], [x - h * 0.17, y - h * 0.3]], shirt);
    this.line([[x - h * 0.09, y - h * 0.6], [x - h * 0.3, y - h * 0.45]], skin, 1.7).line([[x + h * 0.09, y - h * 0.6], [x + h * 0.3, y - h * 0.45]], skin, 1.7);
    this.fill(this.ring(x, y - h * 0.82, r), skin, '#8a5a3a').line(this.ring(x, y - h * 0.86, r * 1.05, r, Math.PI, TAU, 8), hair, 2.6);
    return this.face(x, y - h * 0.82, r);
  }
  face(x: number, y: number, r: number): this { const { c } = this; c.fillStyle = '#222'; for (const s of [-1, 1]) { c.beginPath(); c.arc(x + s * r * 0.35, y - r * 0.1, Math.max(0.55, r * 0.11), 0, TAU); c.fill(); } return this.line(this.ring(x, y + r * 0.1, r * 0.45, r * 0.4, 0.3, Math.PI - 0.3, 5), '#b03030', 0.9); }
  write(text: string, x: number, y: number, size: number, color: string): this { const { c } = this; c.save(); c.translate(x, y); c.rotate(this.shake(0, 0.06)); c.fillStyle = color; c.font = `700 ${size}px Andika, sans-serif`; c.textAlign = 'center'; c.fillText(text, 0, 0); c.restore(); return this; }
}

/** What the children of the class drew. The size of a sheet is 80 x 100. */
const DRAWINGS: [paper: string, draw: (d: Crayon, c: C) => void][] = [
  ['#fffdf6', (d) => { d.sun(14, 15).cloud(56, 16).grass(80).fill([[24, 80], [24, 52], [58, 52], [58, 80]], '#e8b06a', '#7a4a20').fill([[19, 53], [41, 33], [63, 53]], '#c8402f').fill([[37, 80], [37, 65], [46, 65], [46, 80]], '#6a4424'); d.fill([[28, 58], [34, 58], [34, 65], [28, 65]], '#8fd0ee', '#4a4a4a').fill([[49, 58], [55, 58], [55, 65], [49, 65]], '#8fd0ee', '#4a4a4a').flower(9, 90, '#d8418a').flower(70, 92, '#7a4fc0'); }],
  ['#fffdf6', (d) => { ['#d8362c', '#f08a1c', '#f6cf1c', '#46a040', '#2f78c8', '#7a4aa8'].forEach((color, i) => d.line(d.ring(40, 74, 36 - i * 3.6, 46 - i * 3.8, Math.PI, TAU, 14), color, 4)); d.cloud(10, 76, '#6ab0e0').cloud(68, 76, '#6ab0e0').person(40, 95, 24, '#d8418a', '#7a4a20').sun(66, 12, 6); }],
  // The griffin of the school: white head, yellow beak, red suit
  ['#d9ecc9', (d) => {
    d.grass(88).sun(69, 11, 5);
    for (const s of [-1, 1]) d.fill([[40 + s * 10, 48], [40 + s * 28, 56], [40 + s * 31, 80], [40 + s * 25, 74], [40 + s * 21, 80], [40 + s * 17, 72], [40 + s * 10, 74]], '#ffffff', '#8a8a96').line([[40 + s * 10, 48], [40 + s * 28, 56], [40 + s * 30, 66]], '#d02626', 3);
    d.fill([[31, 44], [49, 44], [54, 70], [51, 90], [43, 90], [40, 74], [37, 90], [29, 90], [26, 70]], '#e0261f', '#8f1512');
    for (const s of [-1, 1]) { d.fill([[40 + s * 4, 90], [40 + s * 11, 88], [40 + s * 17, 94], [40 + s * 4, 95]], '#e0261f', '#8f1512').line([[40 + s * 9, 49], [40 + s * 24, 42]], '#e0261f', 5).dot(40 + s * 27, 40, 3.6, '#f6b80c'); for (const k of [-1, 0, 1]) d.line([[40 + s * 28, 39], [40 + s * (33 - Math.abs(k)), 37 + k * 4]], '#f6b80c', 1.8); }
    for (const s of [-1, 1]) d.fill(d.ring(40 + s * 19, 9, 7, 4.4), '#ffffff', '#55555f').fill(d.ring(40 + s * 20, 20, 7, 4), '#ffffff', '#55555f');
    d.fill([[27, 14], [31, 9], [49, 9], [53, 14], [52, 42], [48, 47], [44, 43], [40, 48], [36, 43], [32, 47], [28, 42]], '#ffffff', '#55555f');
    d.fill([[31, 28], [35, 21], [40, 19], [45, 21], [49, 28], [44, 31], [40, 34], [36, 31]], '#f8b80a', '#a86a08').line([[32, 31], [36, 37], [44, 37], [48, 31]], '#f8b80a', 2);
    for (const s of [-1, 1]) d.fill([[40 + s * 5, 19], [40 + s * 11, 15], [40 + s * 11, 21], [40 + s * 8, 23]], '#1b1b1b');
  }],
  ['#22305e', (d, c) => { for (let i = 0; i < 26; i++) { c.fillStyle = '#f8e48a'; c.beginPath(); c.arc((i * 37) % 78 + 1, (i * 53) % 96 + 2, 0.7 + (i % 3) * 0.35, 0, TAU); c.fill(); } d.dot(64, 18, 9, '#f2e2a8').fill([[33, 66], [32, 40], [40, 20], [48, 40], [47, 66]], '#eceff4', '#c0c8d8').fill([[34, 34], [40, 20], [46, 34]], '#e0402f').dot(40, 44, 4, '#5ab4e8').fill([[33, 54], [23, 68], [33, 66]], '#e0402f').fill([[47, 54], [57, 68], [47, 66]], '#e0402f').fill([[35, 67], [40, 88], [45, 67]], '#f8b01c', '#f06a1c'); }],
  ['#d3ecf7', (d) => { d.fill([[-2, 88], [30, 84], [60, 90], [82, 86], [82, 102], [-2, 102]], '#e6c878'); d.fill([...d.ring(36, 42, 18, 12)], '#f08a1c', '#b0500c').fill([[53, 42], [68, 31], [68, 54]], '#f08a1c', '#b0500c').dot(27, 39, 1.6, '#222').line([[37, 32], [33, 42], [38, 52]], '#b0500c', 1.2); d.fill(d.ring(54, 70, 10, 6), '#d8418a').fill([[63, 70], [72, 65], [72, 76]], '#d8418a').dot(49, 69, 1.2, '#222'); for (const [x, y] of [[16, 20], [13, 12], [18, 5], [43, 62]] as P[]) d.line(d.ring(x, y, 2.2), '#4a9cd0', 0.9); for (const x of [10, 16, 72]) d.line([[x, 90], [x + 3, 78], [x - 2, 66], [x + 2, 56]], '#3a9a4a', 2.4); }],
  ['#fff6ee', (d) => { d.fill([[24, 46], [26, 24], [35, 34], [46, 34], [55, 24], [57, 46], [50, 58], [31, 58]], '#8f8a88', '#444').fill([[30, 58], [52, 58], [58, 90], [24, 90]], '#8f8a88', '#444').line([[58, 86], [70, 80], [70, 62], [64, 58]], '#8f8a88', 4); for (const s of [-1, 1]) d.dot(40.5 + s * 7, 43, 2.6, '#7cc850').line([[40 + s * 6, 51], [40 + s * 24, 48]], '#444', 0.9).line([[40 + s * 6, 53], [40 + s * 24, 55]], '#444', 0.9); d.fill([[38, 49], [43, 49], [40.5, 52]], '#e88aa0').write('MIMI', 40, 14, 11, '#d8418a'); }],
  ['#fffdf6', (d) => { d.sun(68, 13, 6).grass(84); for (const x of [18, 62]) { d.fill([[x - 8, 84], [x - 8, 40], [x + 8, 40], [x + 8, 84]], '#b4b0ac', '#5a5a5a').fill([[x - 10, 40], [x, 20], [x + 10, 40]], '#3a68b8'); d.fill([[x - 3, 52], [x + 3, 52], [x + 3, 60], [x - 3, 60]], '#444'); } d.fill([[26, 84], [26, 56], [31, 56], [31, 52], [36, 52], [36, 56], [44, 56], [44, 52], [49, 52], [49, 56], [54, 56], [54, 84]], '#c8c4be', '#5a5a5a').fill([[34, 84], ...d.ring(40, 70, 6, 6, Math.PI, TAU, 6), [46, 84]], '#7a4a20').line([[40, 52], [40, 38]], '#444', 1).fill([[40, 38], [52, 41], [40, 45]], '#e0402f'); }],
  ['#fffdf6', (d) => { d.grass(86); ['#d8362c', '#f08a1c', '#7a4fc0', '#d8418a', '#2f78c8'].forEach((color, i) => d.flower(9 + i * 15, 92, color, 24 + ((i * 7) % 16))); for (const s of [-1, 1]) d.fill([[40, 34], [40 + s * 6, 18], [40 + s * 22, 14], [40 + s * 23, 30], [40 + s * 8, 36]], '#f0a01c', '#7a3a10').fill([[40, 35], [40 + s * 14, 38], [40 + s * 13, 50], [40 + s * 3, 44]], '#e8602c', '#7a3a10').dot(40 + s * 15, 24, 2.6, '#3a88d8'); d.line([[40, 24], [40, 48]], '#3a2a1a', 2.8).line([[40, 25], [35, 14]], '#3a2a1a', 0.8).line([[40, 25], [45, 14]], '#3a2a1a', 0.8); }],
  ['#fffdf6', (d) => { d.grass(68).line([[52, 68], [52, 38], [78, 38], [78, 68]], '#8a8a8a', 2.2); for (let i = 1; i < 6; i++) d.line([[52 + i * 4.4, 39], [52 + i * 4.4, 67]], '#c0c0c0', 0.6).line([[53, 38 + i * 5], [77, 38 + i * 5]], '#c0c0c0', 0.6); d.person(22, 88, 46, '#e0402f', '#5a3418').dot(46, 84, 5, '#f4f4f4').line(d.ring(46, 84, 5), '#222', 1).dot(46, 84, 1.6, '#222').write(' TOR!', 38, 16, 14, '#2f78c8').sun(70, 10, 5); }],
  ['#fffdf6', (d) => { d.grass(88).person(16, 90, 48, '#2f78c8', '#5a3418').person(36, 90, 44, '#d8418a', '#c88a2c').person(53, 90, 28, '#f0a01c', '#c88a2c').person(68, 90, 22, '#46a040', '#5a3418').line(d.ring(40, 20, 7, 6), '#e0402f', 0.1).fill([[40, 30], [29, 18], [31, 11], [37, 11], [40, 15], [43, 11], [49, 11], [51, 18]], '#e0402f'); }],
  ['#e4f2fa', (d) => { d.fill([[-2, 72], [20, 69], [40, 73], [60, 69], [82, 72], [82, 102], [-2, 102]], '#2f78c8').fill([[14, 60], [66, 60], [57, 76], [23, 76]], '#a8622c', '#5a3010').line([[40, 60], [40, 16]], '#5a3010', 2).fill([[42, 20], [64, 54], [42, 54]], '#fdf6e8', '#c8402f').fill([[38, 26], [20, 54], [38, 54]], '#f6c51c', '#c8402f').fill([[40, 16], [50, 12], [40, 9]], '#e0402f').sun(12, 14, 6); for (const x of [8, 34, 60]) d.line([[x, 86], [x + 5, 83], [x + 10, 86], [x + 15, 83]], '#9ad0f0', 1.4); }],
  ['#fbf4e4', (d) => { d.grass(84, '#c88a3c').fill([[14, 80], ...d.ring(40, 74, 26, 34, Math.PI, TAU, 14), [66, 80]], '#8a5a34', '#4a2c14'); for (let i = 0; i < 9; i++) { const a = Math.PI + (i / 8) * Math.PI; d.line([[40 + Math.cos(a) * 24, 74 + Math.sin(a) * 31], [40 + Math.cos(a) * 34, 74 + Math.sin(a) * 42]], '#4a2c14', 1.4); } d.fill([[62, 66], [76, 78], [60, 82]], '#e8c090', '#4a2c14').dot(75.5, 78, 1.8, '#222').dot(66, 74, 1.1, '#222').dot(32, 34, 4, '#d8362c').dot(50, 38, 3.4, '#f08a1c').write(' IGEL', 38, 16, 11, '#8a5a34'); }],
  ['#fffdf6', (d) => { d.grass(88).tree(40, 90, '#e0762a', 1); d.fill([[36, 88], [37, 50], [43, 50], [45, 88]], '#7a4a24').line([[40, 58], [22, 42]], '#7a4a24', 2.6).line([[40, 54], [60, 38]], '#7a4a24', 2.6); for (let i = 0; i < 44; i++) { const a = i * 2.4, r = 5 + Math.sqrt(i) * 4.4; d.dot(40 + Math.cos(a) * r, 35 + Math.sin(a) * r * 0.8, 2.3, ['#d8362c', '#f08a1c', '#f6c51c', '#b8501c'][i % 4]!); } for (const [x, y] of [[14, 84], [62, 88], [22, 92], [54, 80]] as P[]) d.dot(x, y, 2.2, '#d8362c'); }],
  // The Capitol in Washington
  ['#eaf4fb', (d) => { d.grass(84).fill([[6, 84], [6, 62], [74, 62], [74, 84]], '#f4f2ec', '#6a6a6a').fill([[26, 62], [26, 52], [54, 52], [54, 62]], '#f4f2ec', '#6a6a6a').fill([[28, 52], ...d.ring(40, 46, 12, 18, Math.PI, TAU, 10), [52, 52]], '#f4f2ec', '#6a6a6a').line([[40, 28], [40, 18]], '#6a6a6a', 1.8); for (let x = 10; x < 74; x += 6) d.line([[x, 66], [x, 82]], '#9a9a9a', 1.6); d.line([[66, 62], [66, 40]], '#5a5a5a', 1.2); for (let i = 0; i < 4; i++) d.line([[67, 41 + i * 2.6], [78, 41 + i * 2.6]], i % 2 ? '#fff' : '#d8362c', 1.8); d.fill([[67, 40], [71, 40], [71, 45], [67, 45]], '#2f4f9a').sun(12, 12, 6); }],
  ['#f2f8e8', (d) => { d.sun(12, 13, 6).grass(84).fill([[14, 84], [20, 60], [34, 50], [48, 56], [56, 40], [58, 22], [70, 20], [74, 30], [64, 36], [62, 62], [54, 84], [47, 84], [46, 74], [28, 74], [27, 84]], '#56a848', '#1f5a24').line([[14, 80], [4, 66]], '#56a848', 4).dot(66, 26, 1.4, '#222'); for (let i = 0; i < 6; i++) d.fill([[20 + i * 7, 58 - (i < 3 ? i * 3.4 : 7 - i * 1.4)], [24 + i * 6.6, 48 - (i < 3 ? i * 3.6 : 8 - i)], [28 + i * 6.6, 56 - (i < 3 ? i * 3.2 : 6 - i)]], '#f08a1c'); }],
  ['#fffdf6', (d, c) => { ([['#d8362c', 22, 30, -0.3], ['#2f78c8', 56, 34, 0.25], ['#f0b01c', 26, 72, 0.1], ['#46a040', 58, 76, -0.2]] as [string, number, number, number][]).forEach(([color, x, y, turn]) => { c.save(); c.translate(x, y); c.rotate(turn); d.fill(d.ring(0, 6, 8.5, 9), color); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * 0.44 + (i === 0 ? -0.35 : 0); d.line([[Math.cos(a) * 7, 5 + Math.sin(a) * 7], [Math.cos(a) * (i ? 19 : 14), 5 + Math.sin(a) * (i ? 19 : 14)]], color, 4.4); } c.restore(); }); }],
  // Prints that were folded in the middle, like the ones on the folding wall in the photo of 1975
  ...(['#d8418a|#5a2a8a', '#2f9ac8|#f0b01c', '#e8602c|#7a1c14', '#46a040|#1f4a7a'].map((pair, k): [string, (d: Crayon, c: C) => void] => ['#fffdf6', (d) => {
    const [a, b] = pair.split('|') as [string, string], k2 = k * 1.5;
    for (const s of [-1, 1]) {
      const m = (x: number, y: number): P => [40 + s * x, y];
      d.fill([m(1, 44), m(8, 24 - k2), m(26, 12 + k2), m(35, 24), m(32, 44), m(14, 52)], a).fill([m(1, 52), m(18, 54), m(30, 66 + k2), m(24, 84), m(10, 80), m(2, 62)], b).fill(d.ring(40 + s * 22, 30, 5 + k, 6), b).fill(d.ring(40 + s * 17, 70, 4.5, 5), a).line([m(0, 34), m(5, 20), m(10, 14)], '#2a2018', 1.1);
    }
    d.fill([[38, 34], [42, 34], [42.5, 74], [40, 80], [37.5, 74]], '#2a2018');
  }])),
];
export const DRAWN = DRAWINGS.length;
export function drawing(c: C, i: number, x: number, y: number, w: number, h: number): void {
  const [paper, draw] = DRAWINGS[i]!;
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  c.fillStyle = paper; c.fillRect(x, y, w, h);
  c.translate(x, y); c.scale(w / 80, h / 100);
  draw(new Crayon(c, 100 + i), c);
  c.restore();
}
