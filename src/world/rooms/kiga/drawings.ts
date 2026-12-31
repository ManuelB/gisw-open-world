import * as THREE from 'three';
import { lang, say } from '../../../i18n';
import { seeded } from '../../../games/questions';
import type { Tile } from './craft';

/** Every picture in the kindergarten is drawn here by code. No photo, no name of a real child. */
type C = CanvasRenderingContext2D;
type Draw = (c: C, w: number, h: number) => void;
const EMOJI = '"Noto Color Emoji", "Apple Color Emoji", "Segoe UI Emoji", sans-serif';
const RED = '#cf4231', BLUE = '#2566ae', YELLOW = '#f2b92d', GREEN = '#4d9a4b', ORANGE = '#e27a2c', VIOLET = '#7a63b0', PINK = '#e38bab', BROWN = '#7b5232', INK = '#2c2a33';

/** Many pictures on one sheet need only one draw call. */
export class Sheet {
  readonly c: C;
  private x = 0; private y = 0; private row = 0;
  constructor(readonly name: string, readonly w = 1024, readonly h = 1024) { this.c = Object.assign(document.createElement('canvas'), { width: w, height: h }).getContext('2d')!; }
  tile(w: number, h: number, draw: Draw): Tile {
    if (this.x + w > this.w) { this.x = 0; this.y += this.row; this.row = 0; }
    if (this.y + h > this.h) throw new Error(`Sheet ${this.name} is full`);
    const { c, x, y } = this;
    c.save(); c.beginPath(); c.rect(x + 1, y + 1, w - 2, h - 2); c.clip(); c.translate(x, y); c.lineCap = c.lineJoin = 'round'; draw(c, w, h); c.restore();
    this.x += w; this.row = Math.max(this.row, h);
    const e = 2;
    return { sheet: this.name, u0: (x + e) / this.w, u1: (x + w - e) / this.w, v0: 1 - (y + h - e) / this.h, v1: 1 - (y + e) / this.h, ratio: w / h };
  }
  texture(): THREE.CanvasTexture {
    const texture = new THREE.CanvasTexture(this.c.canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    return texture;
  }
}

const fill = (c: C, color: string, path: () => void) => { c.fillStyle = color; c.beginPath(); path(); c.fill(); };
const line = (c: C, color: string, width: number, path: () => void) => { c.strokeStyle = color; c.lineWidth = width; c.beginPath(); path(); c.stroke(); };
const dot = (c: C, color: string, x: number, y: number, r: number, q = r, turn = 0) => fill(c, color, () => c.ellipse(x, y, r, q, turn, 0, 7));
const words = (c: C, text: string, x: number, y: number, size: number, color: string, { weight = 700, italic = false, align = 'center' as CanvasTextAlign, max = undefined as number | undefined } = {}) => {
  c.font = `${italic ? 'italic ' : ''}${weight} ${size}px Andika, ${EMOJI}`; c.textAlign = align; c.fillStyle = color;
  const wide = c.measureText(text).width;
  if (max && wide > max) { c.save(); c.translate(x, y); c.scale(max / wide, max / wide); c.fillText(text, 0, 0); c.restore(); } else c.fillText(text, x, y);
};
/** Coloured in with a wax crayon: strokes in one direction, some paper shines through */
function crayon(c: C, color: string, seed: number, x: number, y: number, w: number, h: number, path: () => void, angle = -0.7): void {
  const r = seeded(seed), l = Math.hypot(w, h);
  c.save(); c.beginPath(); path(); c.clip();
  c.globalAlpha = 0.55; c.fillStyle = color; c.fillRect(x, y, w, h);
  c.globalAlpha = 0.75; c.strokeStyle = color; c.lineWidth = Math.max(2, l / 40);
  c.translate(x + w / 2, y + h / 2); c.rotate(angle); c.beginPath();
  for (let i = -l / 2; i < l / 2; i += l / 34) { c.moveTo(-l / 2, i + r() * 3); c.quadraticCurveTo(0, i + r() * 9 - 4, l / 2, i + r() * 5); }
  c.stroke(); c.restore();
}
/** Outline as children draw it: twice and never quite the same */
function sketch(c: C, color: string, width: number, seed: number, points: [number, number][], closed = false): void {
  const r = seeded(seed);
  c.strokeStyle = color; c.lineWidth = width;
  for (let k = 0; k < 2; k++) {
    c.globalAlpha = k ? 0.5 : 0.95; c.beginPath();
    points.forEach(([x, y], i) => { const px = x + (r() - 0.5) * width, py = y + (r() - 0.5) * width; if (i) c.lineTo(px, py); else c.moveTo(px, py); });
    if (closed) c.closePath();
    c.stroke();
  }
  c.globalAlpha = 1;
}
const ring = (x: number, y: number, r: number, q = r, steps = 18): [number, number][] => Array.from({ length: steps + 1 }, (_, i) => [x + Math.cos((i / steps) * 6.4) * r, y + Math.sin((i / steps) * 6.4) * q]);
function paper(c: C, w: number, h: number, color = '#fbf8ef'): void { c.fillStyle = color; c.fillRect(0, 0, w, h); }
/** A child with a round head, seen from the front */
function kid(c: C, x: number, y: number, s: number, dress: string, hair: string, skin = '#f0c39e', arms = -0.6): void {
  c.save(); c.translate(x, y); c.scale(s, s);
  line(c, skin, 5, () => { c.moveTo(-10, -34); c.lineTo(-24, -34 + arms * 26); c.moveTo(10, -34); c.lineTo(24, -34 + arms * 26); c.moveTo(-6, -8); c.lineTo(-7, 8); c.moveTo(6, -8); c.lineTo(8, 8); });
  fill(c, dress, () => { c.moveTo(-9, -40); c.lineTo(9, -40); c.lineTo(17, -6); c.lineTo(-17, -6); });
  dot(c, hair, 0, -54, 15, 15); dot(c, skin, 0, -51, 12, 12);
  dot(c, INK, -4, -52, 1.6); dot(c, INK, 4, -52, 1.6); line(c, '#b0473a', 1.6, () => c.arc(0, -49, 4, 0.3, 2.8));
  c.restore();
}

// ---------------------------------------------------------------- Zebra, the animal of this group

function stripes(c: C, x0: number, x1: number, y0: number, y1: number, step: number, lean: number, width = step * 0.45): void {
  c.fillStyle = INK;
  for (let x = x0, i = 0; x < x1; x += step, i++) { c.beginPath(); c.moveTo(x, y0); c.quadraticCurveTo(x + lean + (i % 2 ? 4 : -3), (y0 + y1) / 2, x + lean * 0.4, y1); c.lineTo(x + lean * 0.4 + width * 0.4, y1); c.quadraticCurveTo(x + lean + width + 3, (y0 + y1) / 2, x + width, y0); c.fill(); }
}
/** Zebra looking to the right, about 200 x 190 */
export function zebra(c: C, x: number, y: number, s: number, white = '#fdfbf4', eye = true): void {
  c.save(); c.translate(x, y); c.scale(s, s); c.lineCap = c.lineJoin = 'round';
  const body = () => {
    c.moveTo(28, 92); c.bezierCurveTo(20, 66, 44, 58, 70, 62); c.bezierCurveTo(92, 66, 104, 62, 116, 50); c.lineTo(132, 22); c.bezierCurveTo(138, 8, 156, 8, 166, 20); c.lineTo(186, 42); c.bezierCurveTo(192, 52, 182, 60, 172, 56);
    c.lineTo(154, 50); c.bezierCurveTo(150, 66, 146, 78, 142, 90); c.bezierCurveTo(140, 104, 138, 110, 136, 116); c.lineTo(134, 172); c.lineTo(120, 172); c.lineTo(118, 120); c.lineTo(108, 118); c.lineTo(106, 172); c.lineTo(93, 172); c.lineTo(92, 118);
    c.lineTo(66, 118); c.lineTo(62, 172); c.lineTo(49, 172); c.lineTo(50, 118); c.lineTo(42, 114); c.lineTo(36, 172); c.lineTo(23, 172); c.closePath();
  };
  line(c, INK, 5, () => { c.moveTo(29, 80); c.quadraticCurveTo(8, 90, 12, 122); }); dot(c, INK, 12, 126, 5, 9);
  c.fillStyle = INK; for (let i = 0; i < 7; i++) { c.save(); c.translate(112 + i * 4.6, 52 - i * 7.6); c.rotate(-0.55); c.fillRect(-9, -4, 12, 6.4); c.restore(); }
  fill(c, INK, () => { c.moveTo(142, 14); c.lineTo(138, -6); c.lineTo(151, 9); c.moveTo(154, 11); c.lineTo(156, -8); c.lineTo(163, 14); });
  fill(c, white, body);
  c.save(); c.beginPath(); body(); c.clip(); stripes(c, 30, 116, 56, 124, 14, 8, 6.5);
  c.fillStyle = INK; for (let i = 0; i < 5; i++) { c.save(); c.translate(120 + i * 7, 74 - i * 12); c.rotate(0.5); c.fillRect(-14, 0, 42, 4.6); c.restore(); }
  for (const lx of [22, 48, 92, 119]) for (let i = 0; i < 4; i++) c.fillRect(lx, 126 + i * 11, 18, 4.4);
  c.fillRect(20, 166, 120, 8); dot(c, '#4b4650', 184, 50, 11, 12);
  c.restore();
  line(c, INK, 2.6, body);
  if (eye) { dot(c, INK, 160, 27, 4); dot(c, '#fff', 161.4, 25.6, 1.4); }
  c.restore();
}

// ---------------------------------------------------------------- Paper: posters, cards, cut-outs

export interface Papers { owl: Tile; acorn: Tile; ghosts: Tile[]; seasons: Tile; abc: Tile; numbers: Tile; moon: Tile; stage: Tile; articles: Tile; hello: Tile; count: Tile; bus: Tile; stop: Tile; clock: Tile; keys: Tile; white: Tile }
export function papers(): { sheet: Sheet; tiles: Papers } {
  const s = new Sheet('papers');
  const copper = '#c8652a', dark = '#8f3f16';
  const moon = s.tile(272, 340, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#123f86'); g.addColorStop(1, '#4fa0d8'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    const r = seeded(5); for (let i = 0; i < 34; i++) dot(c, '#ffffffcc', r() * w, r() * h * 0.8, 0.8 + r() * 1.6);
    c.save(); c.shadowColor = '#fff8d0'; c.shadowBlur = 26;
    fill(c, '#fdf3cf', () => { c.arc(136, 132, 78, 0.95, 5.15); c.bezierCurveTo(128, 92, 118, 104, 122, 122); c.lineTo(108, 138); c.lineTo(124, 146); c.bezierCurveTo(122, 172, 146, 192, 181, 196); });
    c.restore();
    line(c, '#6b7fb0', 3.5, () => { c.arc(96, 116, 11, 0.3, 2.6); }); line(c, '#c4847a', 3.5, () => { c.arc(104, 156, 14, 0.5, 2); }); dot(c, '#f2c7b4', 84, 146, 10, 7);
    c.save(); c.translate(196, 196); line(c, '#cfe0f4', 2, () => { c.moveTo(-18, -90); c.lineTo(-10, -30); });
    fill(c, '#ffe08a', () => { for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 - 1.8, q = i % 2 ? 13 : 30; c.lineTo(-6 + Math.cos(a) * q, Math.sin(a) * q); } }); c.restore();
    for (const [x, y, q] of [[40, 262, 24], [70, 250, 30], [104, 262, 26], [190, 282, 22], [218, 270, 28], [246, 284, 22]] as const) dot(c, '#ffffffb0', x, y, q, q * 0.7);
    words(c, say('Gute Nacht, Zebra!', 'Good night, zebra!'), w / 2, 320, 25, '#fff', { italic: true, max: 240 });
  });
  const stage = s.tile(384, 288, (c, w, h) => { // picture in the Kamishibai
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#263a78'); g.addColorStop(0.55, '#d96a4a'); g.addColorStop(0.75, '#f7c35c'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    dot(c, '#ffe9a6', 286, 150, 44); const r = seeded(9); for (let i = 0; i < 24; i++) dot(c, '#fff', r() * w, r() * 80, 1 + r());
    dot(c, '#a5502f', 90, 250, 190, 48); dot(c, '#7d3a28', 330, 262, 160, 48); fill(c, '#5a2b22', () => { c.rect(0, 252, w, 40); });
    line(c, '#3a1d1a', 11, () => { c.moveTo(60, 250); c.quadraticCurveTo(66, 180, 52, 120); c.moveTo(58, 170); c.quadraticCurveTo(86, 140, 96, 112); });
    for (const [x, y, q] of [[30, 108, 44], [74, 92, 52], [112, 106, 36]] as const) dot(c, '#33261f', x, y, q, q * 0.36);
    zebra(c, 140, 116, 0.86); zebra(c, 318, 194, 0.42);
    for (let i = 0; i < 46; i++) line(c, '#2f1a17', 2.4, () => { const x = r() * w; c.moveTo(x, h); c.quadraticCurveTo(x + 4, 268, x + r() * 18 - 9, 246 + r() * 14); });
    words(c, say('Es war einmal …', 'Once upon a time …'), 200, 42, 31, '#fff3cf', { italic: true });
  });
  const seasons = s.tile(212, 288, (c, w, h) => {
    const part = [['#dff0a8', '#8cc152', say('FRÜHLING', 'SPRING'), PINK, '#5b3a1f'], ['#a9d76b', '#5da23a', say('SOMMER', 'SUMMER'), '#fff', '#dcb35a'], ['#eef4f7', '#c9dbe6', 'WINTER', RED, '#7a4a2a'], ['#f0d977', '#b98a35', say('HERBST', 'AUTUMN'), ORANGE, '#a8462c']] as const, r = seeded(4);
    part.forEach(([sky, ground, word, dress, hair], i) => {
      const x = (i % 2) * (w / 2), y = i < 2 ? 0 : h / 2, q = w / 2, k = h / 2;
      c.save(); c.beginPath(); c.rect(x, y, q, k); c.clip(); c.fillStyle = sky; c.fillRect(x, y, q, k); dot(c, ground, x + q / 2, y + k + 8, q * 0.8, 50);
      for (let n = 0; n < 26; n++) { const px = x + r() * q, py = y + (i === 2 ? r() * k : k * 0.6 + r() * k * 0.4); if (i === 3) dot(c, [RED, ORANGE, YELLOW][n % 3]!, px, py - r() * 50, 4, 2.4, r() * 3); else dot(c, i === 2 ? '#fff' : [YELLOW, '#fff', PINK][n % 3]!, px, py, i === 2 ? 3 : 2.6); }
      kid(c, x + q / 2, y + k - 18, 0.95, dress, hair, i % 2 ? '#c98d62' : '#f0c39e', i === 2 ? -0.9 : 0.5);
      words(c, word, x + q / 2, y + 30, 19, i === 2 ? BLUE : RED, { max: q - 12 }); c.restore();
    });
  });
  const clock = s.tile(156, 156, (c) => {
    dot(c, '#fffdf6', 78, 78, 74); line(c, BLUE, 7, () => c.arc(78, 78, 71, 0, 7));
    for (let i = 1; i <= 12; i++) { const a = (i / 6) * Math.PI - Math.PI / 2; words(c, String(i), 78 + Math.cos(a) * 52, 78 + Math.sin(a) * 52 + 7, 21, [RED, BLUE, GREEN, VIOLET][i % 4]!); }
  });
  const owl = s.tile(152, 184, (c) => {
    fill(c, copper, () => { c.moveTo(30, 10); c.quadraticCurveTo(76, 34, 122, 10); c.quadraticCurveTo(128, 42, 118, 58); c.bezierCurveTo(156, 92, 150, 132, 134, 146); c.lineTo(122, 122); c.quadraticCurveTo(116, 152, 98, 162); c.lineTo(100, 176); c.lineTo(84, 170); c.lineTo(68, 170); c.lineTo(52, 176); c.lineTo(54, 162); c.quadraticCurveTo(36, 152, 30, 122); c.lineTo(18, 146); c.bezierCurveTo(2, 132, -4, 92, 34, 58); c.quadraticCurveTo(24, 42, 30, 10); });
    for (const x of [54, 98]) { for (let i = 0; i < 12; i++) line(c, dark, 3, () => { const a = i * 0.524; c.moveTo(x + Math.cos(a) * 13, 50 + Math.sin(a) * 13); c.lineTo(x + Math.cos(a) * 20, 50 + Math.sin(a) * 20); }); dot(c, '#fbead2', x, 50, 11); dot(c, INK, x, 50, 5.5); }
    fill(c, YELLOW, () => { c.moveTo(68, 58); c.lineTo(84, 58); c.lineTo(76, 74); });
    for (let row = 0; row < 3; row++) line(c, dark, 3.4, () => { for (let i = 0; i < 4 - (row % 2); i++) c.arc(46 + (row % 2) * 10 + i * 20, 92 + row * 20, 10, Math.PI, 0, true); });
  });
  const acorn = s.tile(136, 184, (c) => {
    fill(c, dark, () => { c.moveTo(60, 30); c.quadraticCurveTo(58, 14, 70, 4); c.lineTo(80, 10); c.quadraticCurveTo(72, 18, 76, 30); });
    fill(c, copper, () => { c.moveTo(22, 76); c.bezierCurveTo(18, 130, 44, 156, 68, 178); c.bezierCurveTo(92, 156, 118, 130, 114, 76); });
    line(c, '#e39257', 6, () => { c.moveTo(92, 96); c.quadraticCurveTo(92, 124, 76, 146); });
    fill(c, '#a34d1d', () => { c.moveTo(8, 74); c.bezierCurveTo(8, 34, 40, 26, 68, 26); c.bezierCurveTo(96, 26, 128, 34, 128, 74); c.quadraticCurveTo(68, 92, 8, 74); });
    for (let row = 0; row < 3; row++) line(c, '#d98a4c', 3, () => { for (let i = 0; i < 6 - row; i++) { const x = 22 + row * 8 + i * 18.5; c.moveTo(x - 7, 70 - row * 14); c.arc(x, 70 - row * 14, 7, Math.PI, 0, true); } });
  });
  // Ghosts of finger paint with the hands of the children beside them
  const ghosts = Array.from({ length: 6 }, (_, i) => s.tile(116, 148, (c, w) => {
    const r = seeded(60 + i); c.fillStyle = ['#7a68b8', '#6d5cab', '#8472c0'][i % 3]!; c.beginPath(); c.moveTo(14, 5); c.lineTo(w - 13, 3 + r() * 5); c.lineTo(w - 15, 143); c.lineTo(15, 141 - r() * 4); c.fill();
    c.globalAlpha = 0.8; for (let k = 0; k < 26; k++) line(c, ['#fff', '#f1eefa', '#e4def4'][k % 3]!, 9, () => { const x = 34 + r() * 46; c.moveTo(x, 30 + Math.abs(x - 58) * 0.7 + r() * 8); c.quadraticCurveTo(x + r() * 10 - 5, 76, x + r() * 12 - 6, 118 + r() * 14); });
    c.globalAlpha = 1; dot(c, '#fff', 57, 44, 26, 28);
    for (const [x, m] of [[17, 1], [w - 17, -1]] as const) { const y = 74 + r() * 14; dot(c, '#fff', x, y, 9, 10); for (let f = 0; f < 5; f++) line(c, '#fff', 4.6, () => { const a = -1.57 + m * (f - 2.4) * 0.44; c.moveTo(x, y); c.lineTo(x + Math.cos(a) * 18, y + Math.sin(a) * 18); }); }
    dot(c, INK, 47, 42, 4, 5 + r() * 3); dot(c, INK, 67, 41, 4, 5 + r() * 3); if (i % 2) line(c, INK, 3, () => c.arc(57, 54, 8, 0.2, 2.9)); else dot(c, INK, 57, 60, 5, 7);
  }));
  const numbers = s.tile(84, 306, (c, w, h) => { // one to six, each with as many frogs
    c.fillStyle = '#2b2c33'; c.beginPath(); c.roundRect(2, 2, w - 4, h - 4, 7); c.fill();
    for (let i = 0; i < 6; i++) { const y = 8 + i * 49.4; c.fillStyle = '#fdfdfa'; c.fillRect(6, y, 32, 45); c.fillRect(40, y, 38, 45); words(c, String(i + 1), 22, y + 34, 32, INK); for (let k = 0; k <= i; k++) dot(c, [GREEN, RED, BLUE, ORANGE, VIOLET, '#2b9aa0'][i]!, 50 + (k % 2) * 17, y + 10 + Math.floor(k / 2) * 13, 5); }
  });
  const abc = s.tile(384, 306, (c, w, h) => {
    paper(c, w, h, '#fffbe6'); line(c, YELLOW, 9, () => c.rect(4, 4, w - 8, h - 8));
    const list = (lang === 'de' ? 'A🍎 B🐻 C🖥️ D🐉 E🦆 F🐟 G🦒 H🏠 I🦔 J🧥 K🐱 L🦁 M🐭 N👃 O👂 P🍄 Q🪼 R🌧️ S☀️ T🍅 U⌚ V🐦 W☁️ X🎼 Y🧘 Z🦓' : 'A🍎 B🐻 C🐱 D🦆 E🐘 F🐟 G🦒 H🏠 I🍦 J🧃 K🔑 L🦁 M🐭 N👃 O🐙 P🐧 Q👑 R🌧️ S☀️ T🍅 U☂️ V🎻 W🐳 X🎼 Y🪀 Z🦓').split(' ');
    list.forEach((entry, i) => { const x = 40 + (i % 7) * 51, y = 34 + Math.floor(i / 7) * 70, letter = entry[0]!; words(c, `${letter}${letter.toLowerCase()}`, x, y + 2, 23, [RED, BLUE, GREEN, ORANGE, VIOLET][i % 5]!); c.font = `27px ${EMOJI}`; c.fillText(entry.slice(1), x, y + 33); });
    words(c, lang === 'de' ? 'Äö' : 'Hi', 298, 262, 25, RED); words(c, lang === 'de' ? 'Üß' : '!', 346, 262, 25, BLUE);
  });
  const articles = s.tile(320, 150, (c) => { // blue, red and green, as in every German class
    [['der', say('Mond', 'Mond'), '🌙', BLUE], ['die', 'Eule', '🦉', RED], ['das', 'Zebra', '🦓', GREEN]].forEach(([a, word, e, color], i) => {
      const x = i * 107; c.fillStyle = color!; c.beginPath(); c.roundRect(x + 3, 3, 101, 144, 10); c.fill(); c.fillStyle = '#fffdf5'; c.beginPath(); c.roundRect(x + 10, 40, 87, 100, 6); c.fill();
      words(c, a!, x + 53, 32, 27, '#fff'); c.textAlign = 'center'; c.font = `50px ${EMOJI}`; c.fillText(e!, x + 53, 97); words(c, word!, x + 53, 130, 23, color!);
    });
  });
  const hello = s.tile(230, 150, (c, w, h) => {
    paper(c, w, h, '#fff'); [['red', RED], ['blue', BLUE], ['yellow', '#e9ab12'], ['green', GREEN], ['orange', ORANGE], ['purple', VIOLET]].forEach(([word, color], i) => { const x = 40 + (i % 3) * 75, y = 66 + Math.floor(i / 3) * 52; dot(c, color!, x, y, 25, 19, 0.3 * i); dot(c, color!, x + 23, y - 13, 5); words(c, word!, x, y + 6, 17, '#fff', { max: 42 }); });
    words(c, 'Colors!', w / 2, 32, 28, BLUE);
  });
  const count = s.tile(300, 150, (c, w, h) => {
    paper(c, w, h, '#eaf5ff');
    ['🐸', '🐝', '🦉', '🐞'].forEach((e, i) => { const y = 34 + i * 35; words(c, String(i + 1), 26, y, 34, [GREEN, ORANGE, BROWN, RED][i]!); c.font = `29px ${EMOJI}`; for (let k = 0; k <= i; k++) c.fillText(e, 74 + k * 43, y - 2); for (let k = 0; k <= i; k++) line(c, INK, 3, () => { const x = 256 + k * 8; c.moveTo(x, y - 22); c.lineTo(x + (k % 2 ? 2 : -1), y); }); });
  });
  const stop = s.tile(120, 120, (c) => { const oct = (r: number) => { for (let i = 0; i < 8; i++) { const a = (i + 0.5) * (Math.PI / 4); c.lineTo(60 + Math.cos(a) * r, 60 + Math.sin(a) * r); } c.closePath(); }; fill(c, '#fff', () => oct(58)); fill(c, '#c8202c', () => oct(53)); words(c, 'STOP', 60, 73, 35, '#fff'); });
  const bus = s.tile(420, 64, (c, w, h) => { paper(c, w, h, '#1d1c20'); words(c, 'SCHOOL BUS', w / 2, 49, 48, '#ffc62e'); });
  const keys = s.tile(150, 64, (c, w, h) => { paper(c, w, h, '#f3b92b'); words(c, 'ABC 123', w / 2, 44, 32, '#2a2320'); });
  const white = s.tile(16, 16, (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, 16, 16); });
  return { sheet: s, tiles: { owl, acorn, ghosts, seasons, abc, numbers, moon, stage, articles, hello, count, bus, stop, clock, keys, white } };
}

// ---------------------------------------------------------------- Pictures by the children, covers of books

export function gallery(): { sheet: Sheet; pictures: Tile[]; covers: Tile[]; label: Tile; plate: Tile } {
  const s = new Sheet('gallery');
  const art: Draw[] = [
    (c, w, h) => { paper(c, w, h); crayon(c, '#7cc3ea', 1, 0, 0, w, 60, () => c.rect(0, 0, w, 50), 0.05); crayon(c, GREEN, 2, 0, 140, w, 60, () => c.rect(0, 146, w, 50), 0.1); crayon(c, '#d9552f', 3, 60, 40, 130, 60, () => { c.moveTo(66, 96); c.lineTo(118, 46); c.lineTo(172, 96); }); crayon(c, YELLOW, 4, 76, 90, 90, 70, () => c.rect(78, 96, 82, 62)); sketch(c, INK, 3, 5, [[78, 96], [78, 158], [160, 158], [160, 96], [78, 96], [118, 46], [160, 96]]); crayon(c, BROWN, 6, 106, 118, 30, 44, () => c.rect(108, 122, 24, 36)); sketch(c, BLUE, 3, 7, [[86, 106], [100, 106], [100, 120], [86, 120]], true); crayon(c, YELLOW, 8, 200, 6, 50, 50, () => c.arc(224, 32, 22, 0, 7)); for (let i = 0; i < 9; i++) sketch(c, ORANGE, 3, i, [[224 + Math.cos(i * 0.7) * 27, 32 + Math.sin(i * 0.7) * 27], [224 + Math.cos(i * 0.7) * 40, 32 + Math.sin(i * 0.7) * 40]]); },
    (c, w, h) => { paper(c, w, h); [RED, ORANGE, YELLOW, GREEN, BLUE, VIOLET].forEach((q, i) => { for (let k = 0; k < 2; k++) line(c, q, 9, () => c.ellipse(128, 160 + k * 2, 108 - i * 11, 118 - i * 12, 0, Math.PI, 0)); }); for (const x of [30, 226]) for (let i = 0; i < 4; i++) sketch(c, '#8fb7dc', 4, i + x, ring(x - 16 + i * 11, 164 - (i % 2) * 9, 13)); },
    (c, w, h) => { paper(c, w, h, '#fdf6e0'); crayon(c, '#9bc46b', 12, 0, 150, w, 50, () => c.rect(0, 160, w, 40), 0.05); zebra(c, 26, 6, 0.95, '#fff'); for (const x of [18, 220, 240]) { line(c, GREEN, 4, () => { c.moveTo(x, 186); c.lineTo(x + 2, 154); }); dot(c, PINK, x + 2, 148, 9); dot(c, YELLOW, x + 2, 148, 4); } },
    (c, w, h) => { paper(c, w, h); [['#d1618f', '#5b3a1f', 0.95, 48], [BLUE, '#2a1c14', 1.35, 104], [GREEN, '#dcb35a', 1.5, 164], [ORANGE, '#8d3b22', 0.8, 216]].forEach(([d, hair, z, x], i) => kid(c, x as number, 168, z as number, d as string, hair as string, i % 2 ? '#c98d62' : '#f0c39e', 0.35)); sketch(c, GREEN, 5, 8, Array.from({ length: 34 }, (_, i) => [i * 8, 184 - (i % 2) * 9])); fill(c, RED, () => { c.moveTo(128, 40); c.bezierCurveTo(100, 16, 116, 2, 128, 16); c.bezierCurveTo(140, 2, 156, 16, 128, 40); }); },
    (c, w, h) => { paper(c, w, h, '#f4fbff'); crayon(c, '#6cb8d9', 21, 0, 40, w, 150, () => c.rect(0, 36, w, 160), 0.08); const fish = (x: number, y: number, z: number, q: string) => { crayon(c, q, x, x - 40 * z, y - 22 * z, 84 * z, 44 * z, () => { c.ellipse(x, y, 32 * z, 19 * z, 0, 0, 7); c.moveTo(x - 26 * z, y); c.lineTo(x - 50 * z, y - 18 * z); c.lineTo(x - 50 * z, y + 18 * z); }); sketch(c, INK, 2.4, y, ring(x, y, 32 * z, 19 * z)); dot(c, '#fff', x + 16 * z, y - 4, 5 * z); dot(c, INK, x + 17 * z, y - 4, 2.4 * z); }; fish(90, 90, 1.25, ORANGE); fish(190, 130, 0.9, VIOLET); fish(176, 66, 0.6, RED); for (let i = 0; i < 5; i++) sketch(c, '#2f7f4a', 4, i, Array.from({ length: 7 }, (_, k) => [20 + i * 54 + (k % 2) * 9, 194 - k * 9])); },
    (c, w, h) => { paper(c, w, h, '#fffaf0'); for (let i = 0; i < 5; i++) { const x = 34 + i * 47, y = 62 + (i % 2) * 26, q = [RED, YELLOW, PINK, ORANGE, VIOLET][i]!; line(c, GREEN, 5, () => { c.moveTo(x, 190); c.quadraticCurveTo(x + 8, 130, x, y); }); dot(c, GREEN, x + 12, 146, 12, 5, -0.5); for (let k = 0; k < 7; k++) dot(c, q, x + Math.cos(k * 0.9) * 15, y + Math.sin(k * 0.9) * 15, 10); dot(c, i === 1 ? BROWN : YELLOW, x, y, 9); } },
    (c, w, h) => { paper(c, w, h, '#10214d'); const r = seeded(31); for (let i = 0; i < 40; i++) dot(c, '#fff', r() * w, r() * h, 1 + r() * 1.8); dot(c, '#f1e2a4', 214, 40, 24); dot(c, '#d9c582', 206, 34, 5); dot(c, '#d9c582', 222, 48, 4); c.save(); c.translate(112, 104); c.rotate(0.5); fill(c, '#f3efe6', () => { c.moveTo(-22, 52); c.bezierCurveTo(-34, -10, -14, -52, 0, -72); c.bezierCurveTo(14, -52, 34, -10, 22, 52); }); fill(c, RED, () => { c.moveTo(-15, -42); c.quadraticCurveTo(-6, -64, 0, -72); c.quadraticCurveTo(6, -64, 15, -42); c.moveTo(-24, 14); c.lineTo(-46, 58); c.lineTo(-21, 48); c.moveTo(24, 14); c.lineTo(46, 58); c.lineTo(21, 48); }); dot(c, '#7cc3ea', 0, -10, 12); line(c, BLUE, 4, () => c.arc(0, -10, 13, 0, 7)); fill(c, ORANGE, () => { c.moveTo(-16, 54); c.lineTo(0, 92); c.lineTo(16, 54); }); fill(c, YELLOW, () => { c.moveTo(-8, 54); c.lineTo(0, 76); c.lineTo(8, 54); }); c.restore(); },
    (c, w, h) => { paper(c, w, h, '#eef6ff'); crayon(c, '#c9d3da', 41, 0, 150, w, 50, () => c.rect(0, 154, w, 46), 0.04); crayon(c, YELLOW, 42, 30, 62, 200, 90, () => c.roundRect(34, 66, 184, 78, 14), 0.2); sketch(c, INK, 3, 43, [[34, 70], [214, 68], [218, 144], [34, 144]], true); for (let i = 0; i < 4; i++) { dot(c, '#a9d7ee', 60 + i * 40, 92, 14, 12); dot(c, ['#5b3a1f', '#2a1c14', '#dcb35a', '#8d3b22'][i]!, 60 + i * 40, 92, 8); dot(c, '#f0c39e', 60 + i * 40, 95, 6); } for (const x of [76, 178]) { dot(c, INK, x, 148, 17); dot(c, '#c9d3da', x, 148, 7); } words(c, 'BUS', 126, 134, 26, INK); },
    (c, w, h) => { paper(c, w, h); const wing = (x: number, m: number) => { crayon(c, VIOLET, 51 + m, x - 60, 26, 120, 84, () => c.ellipse(x, 66, 48, 38, m * 0.5, 0, 7)); crayon(c, ORANGE, 55 + m, x - 50, 100, 100, 70, () => c.ellipse(x - m * 6, 128, 34, 28, -m * 0.5, 0, 7)); dot(c, YELLOW, x, 64, 14); dot(c, PINK, x - m * 6, 128, 10); }; wing(80, -1); wing(176, 1); line(c, INK, 11, () => { c.moveTo(128, 56); c.lineTo(128, 150); }); line(c, INK, 3, () => { c.moveTo(126, 52); c.quadraticCurveTo(118, 26, 104, 22); c.moveTo(130, 52); c.quadraticCurveTo(138, 26, 152, 22); }); },
    (c, w, h) => { paper(c, w, h, '#fbf3df'); line(c, BROWN, 22, () => { c.moveTo(128, 192); c.lineTo(128, 116); c.moveTo(128, 130); c.lineTo(92, 90); c.moveTo(128, 126); c.lineTo(166, 86); }); const r = seeded(71); for (let i = 0; i < 26; i++) { const x = 48 + r() * 160, y = 22 + r() * 82, q = [RED, ORANGE, YELLOW, '#a8b03a'][i % 4]!; c.save(); c.translate(x, y); c.rotate(r() * 6); dot(c, q, 0, 0, 7, 8); for (let f = 0; f < 5; f++) line(c, q, 4, () => { const a = -1.57 + (f - 2) * 0.42; c.moveTo(0, 0); c.lineTo(Math.cos(a) * 15, Math.sin(a) * 15); }); c.restore(); } },
    (c, w, h) => { paper(c, w, h, '#bfe0f2'); // the griffin of the school: white head, yellow beak, red suit
      crayon(c, GREEN, 80, 0, 166, w, 34, () => c.rect(0, 172, w, 28), 0.06);
      for (const m of [-1, 1]) { fill(c, '#fff', () => { c.moveTo(128 + m * 18, 100); c.lineTo(128 + m * 62, 112); c.lineTo(128 + m * 70, 160); c.lineTo(128 + m * 54, 146); c.lineTo(128 + m * 46, 160); c.lineTo(128 + m * 20, 140); }); line(c, RED, 8, () => { c.moveTo(128 + m * 20, 100); c.lineTo(128 + m * 62, 113); c.lineTo(128 + m * 66, 132); }); line(c, RED, 17, () => { c.moveTo(128 + m * 26, 104); c.lineTo(128 + m * 66, 84); }); dot(c, YELLOW, 128 + m * 76, 78, 12); for (const k of [-1, 0, 1]) line(c, YELLOW, 6, () => { c.moveTo(128 + m * 78, 76); c.lineTo(128 + m * (90 - k * k * 4) + k * 3, 64 + k * 10 * m); }); }
      crayon(c, RED, 81, 88, 88, 80, 90, () => c.ellipse(128, 130, 36, 42, 0, 0, 7)); for (const m of [-1, 1]) { line(c, RED, 24, () => { c.moveTo(128 + m * 17, 150); c.lineTo(128 + m * 20, 180); }); dot(c, RED, 128 + m * 26, 187, 19, 8); }
      for (const m of [-1, 1]) { dot(c, '#fff', 128 + m * 46, 18, 19, 9, m * -0.7); dot(c, '#fff', 128 + m * 50, 38, 19, 9, m * 0.35); } fill(c, '#fff', () => c.roundRect(92, 8, 72, 86, 26)); for (let i = 0; i < 5; i++) fill(c, '#fff', () => { c.moveTo(90 + i * 15, 86); c.lineTo(98 + i * 15, 106); c.lineTo(106 + i * 15, 86); });
      sketch(c, INK, 2.2, 84, [[96, 88], [92, 40], [98, 14], [128, 8], [158, 14], [164, 40], [160, 88]]); fill(c, INK, () => c.ellipse(128, 68, 22, 15, 0, 0, 7)); line(c, YELLOW, 6, () => c.arc(128, 62, 24, 0.25, 2.9)); fill(c, YELLOW, () => { c.moveTo(100, 62); c.quadraticCurveTo(106, 34, 128, 32); c.quadraticCurveTo(150, 34, 156, 62); c.quadraticCurveTo(138, 62, 128, 74); c.quadraticCurveTo(118, 62, 100, 62); });
      for (const m of [-1, 1]) fill(c, INK, () => { c.moveTo(128 + m * 14, 34); c.lineTo(128 + m * 31, 25); c.quadraticCurveTo(128 + m * 33, 46, 128 + m * 23, 45); c.quadraticCurveTo(128 + m * 16, 44, 128 + m * 14, 34); }); },
    (c, w, h) => { paper(c, w, h, '#dff0fb'); crayon(c, '#fff', 90, 0, 140, w, 60, () => c.ellipse(128, 200, 170, 48, 0, 0, 7)); for (const [y, r] of [[148, 38], [94, 28], [54, 20]] as const) { dot(c, '#fff', 128, y, r); sketch(c, '#7f9fc0', 3, y, ring(128, y, r)); } fill(c, ORANGE, () => { c.moveTo(128, 52); c.lineTo(156, 58); c.lineTo(128, 61); }); dot(c, INK, 121, 48, 3); dot(c, INK, 135, 48, 3); fill(c, INK, () => { c.rect(106, 32, 44, 6); c.rect(114, 10, 28, 24); }); line(c, RED, 7, () => { c.moveTo(108, 74); c.lineTo(148, 74); c.lineTo(156, 100); }); const r = seeded(6); for (let i = 0; i < 30; i++) dot(c, '#fff', r() * w, r() * h, 3); },
    (c, w, h) => { paper(c, w, h, '#fff8ec'); [[78, 88, RED], [178, 78, BLUE], [128, 140, YELLOW], [58, 158, GREEN], [208, 146, PINK]].forEach(([x, y, q], i) => { const px = x as number, py = y as number; c.save(); c.translate(px, py); c.rotate(i * 0.7 - 1); dot(c, q as string, 0, 0, 17, 19); for (let f = 0; f < 5; f++) line(c, q as string, 9, () => { const a = -1.57 + (f - 2) * 0.42; c.moveTo(0, 0); c.lineTo(Math.cos(a) * 37, Math.sin(a) * 37); }); c.restore(); }); },
    (c, w, h) => { paper(c, w, h, '#f3fbe9'); dot(c, '#62ad45', 128, 128, 66, 46); dot(c, '#62ad45', 92, 72, 25); dot(c, '#62ad45', 164, 72, 25); dot(c, '#fff', 92, 68, 15); dot(c, '#fff', 164, 68, 15); dot(c, INK, 95, 70, 7); dot(c, INK, 161, 70, 7); line(c, '#2f6a26', 5, () => c.arc(128, 104, 36, 0.35, 2.8)); dot(c, PINK, 78, 118, 9, 6); dot(c, PINK, 178, 118, 9, 6); for (const x of [66, 190]) dot(c, '#4b9035', x, 166, 26, 10); sketch(c, '#2f6a26', 3, 3, ring(128, 128, 66, 46)); },
    (c, w, h) => { paper(c, w, h); const r = seeded(91); for (const q of [BLUE, RED, YELLOW, GREEN, VIOLET]) { c.globalAlpha = 0.85; line(c, q, 5, () => { let x = 50 + r() * 150, y = 40 + r() * 110; c.moveTo(x, y); for (let i = 0; i < 24; i++) { x = Math.min(236, Math.max(20, x + r() * 120 - 60)); y = Math.min(178, Math.max(16, y + r() * 100 - 50)); c.quadraticCurveTo(r() * 220 + 18, r() * 160 + 16, x, y); } }); } c.globalAlpha = 1; },
    (c, w, h) => { paper(c, w, h, '#eef8ff'); crayon(c, GREEN, 61, 0, 150, w, 50, () => c.rect(0, 160, w, 40), 0.06); for (const [x, y, z] of [[80, 78, 1.2], [180, 112, 0.85], [196, 46, 0.6]] as const) { dot(c, '#d7ecf5', x - 8 * z, y - 24 * z, 17 * z, 10 * z, 0.5); dot(c, '#d7ecf5', x + 14 * z, y - 26 * z, 17 * z, 10 * z, -0.4); dot(c, YELLOW, x, y, 32 * z, 21 * z); c.save(); c.beginPath(); c.ellipse(x, y, 32 * z, 21 * z, 0, 0, 7); c.clip(); c.fillStyle = INK; for (let i = 0; i < 3; i++) c.fillRect(x - 22 * z + i * 15 * z, y - 24 * z, 7 * z, 48 * z); c.restore(); dot(c, '#fff', x + 22 * z, y - 5 * z, 5 * z); dot(c, INK, x + 23 * z, y - 5 * z, 2.5 * z); } },
  ];
  const pictures = art.map((draw) => s.tile(256, 198, draw));
  const cover = (color: string, title: string, draw: Draw): Tile => s.tile(128, 160, (c, w, h) => { paper(c, w, h, color); draw(c, w, h); words(c, title, w / 2, 27, 19, '#fff', { max: w - 14 }); c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(0, 0, 6, h); });
  const icon = (e: string, size = 70) => (c: C, w: number, h: number) => { dot(c, 'rgba(255,255,255,.85)', w / 2, h * 0.6, 48); c.font = `${size}px ${EMOJI}`; c.textAlign = 'center'; c.fillText(e, w / 2, h * 0.6 + size * 0.36); };
  const covers = [cover('#e0712c', say('Dinos', 'Dinos'), icon('🦕')), cover('#2b7f7a', say('Im Wald', 'In the woods'), icon('🦔')), cover('#2566ae', say('Der Mond', 'The moon'), icon('🌙')), cover('#c8402f', say('Feuerwehr', 'Fire engine'), icon('🚒')), cover('#7a63b0', say('Kleine Eule', 'Little owl'), icon('🦉')), cover('#4d9a4b', say('Frosch Fritz', 'Fred the frog'), icon('🐸')), cover('#d98f1f', say('Bienchen', 'Busy bee'), icon('🐝')), cover('#31434f', 'Zebra', (c) => { dot(c, 'rgba(255,255,255,.85)', 64, 96, 50); zebra(c, 22, 54, 0.42); })];
  const label = s.tile(384, 56, (c, w, h) => { // signs at the coat hooks
    paper(c, w, h, '#fffdf4'); ['🦊', '🐸', '🐝', '🦉', '🐢', '🐞', '🦋', '🐳'].forEach((e, i) => { c.strokeStyle = '#d8c49a'; c.lineWidth = 2; c.strokeRect(i * 48 + 2, 2, 44, 52); c.font = `32px ${EMOJI}`; c.textAlign = 'center'; c.fillText(e, i * 48 + 24, 40); });
  });
  const plate = s.tile(220, 56, (c, w, h) => { paper(c, w, h, '#fffaf0'); line(c, '#c8652a', 5, () => c.rect(4, 4, w - 8, h - 8)); words(c, say('Zebra-Turm', 'Zebra tower'), w / 2, 40, 32, '#7b3d17', { max: 196 }); });
  return { sheet: s, pictures, covers, label, plate };
}

// ---------------------------------------------------------------- Chalk on the board, paint on walls and floor

export interface Chalk { welcome: Tile; zebras: Tile; names: Tile[]; day: Tile; sums: Tile; garden: Tile; tree: Tile; hop: Tile; animals: Tile }
/** Takes tiny bits away, so that it looks like chalk on a rough board */
function dusty(c: C, w: number, h: number, seed: number, amount: number): void {
  const r = seeded(seed); c.save(); c.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < w * h * amount; i++) { c.globalAlpha = 0.3 + r() * 0.6; c.fillRect(r() * w, r() * h, 1 + r() * 1.6, 1 + r() * 1.2); }
  c.restore();
}
export function chalks(): { sheet: Sheet; tiles: Chalk } {
  const s = new Sheet('chalk');
  const cream = '#f4e3a8', white = '#f6f5ef', sky = '#b9cdf0', rose = '#f0a9a0', mint = '#a9dcb0', peach = '#f3bd86';
  const zebras = s.tile(560, 210, (c, w, h) => { // white letters with stripes, as on the board of the group
    const x = [62, 148, 238, 329, 418, 500], turn = [-0.05, 0.03, -0.02, 0.04, -0.03, 0.06];
    [...'ZEBRAS'].forEach((letter, i) => { c.save(); c.translate(x[i]!, 160 + (i % 2) * 6); c.rotate(turn[i]!); c.font = '700 156px Andika, sans-serif'; c.textAlign = 'center'; c.fillStyle = '#c9ccc9'; c.fillText(letter, 0, 0); c.lineWidth = 7; c.strokeStyle = white; c.strokeText(letter, 0, 0); c.restore(); });
    c.save(); c.globalCompositeOperation = 'source-atop'; c.globalAlpha = 0.55; for (let i = -10; i < 48; i++) line(c, '#33525e', 5, () => { c.moveTo(i * 15, 0); c.quadraticCurveTo(i * 15 + 22, h / 2, i * 15 - 50, h); }); c.restore();
    [...'ZEBRAS'].forEach((letter, i) => { c.save(); c.translate(x[i]!, 160 + (i % 2) * 6); c.rotate(turn[i]!); c.font = '700 156px Andika, sans-serif'; c.textAlign = 'center'; c.lineWidth = 4; c.strokeStyle = white; c.strokeText(letter, 0, 0); c.restore(); });
    line(c, white, 5, () => { c.moveTo(500, 186); c.bezierCurveTo(440, 206, 200, 176, 40, 198); }); dusty(c, w, h, 3, 0.05);
  });
  const welcome = s.tile(460, 210, (c, w, h) => {
    c.save(); c.translate(w / 2, 104); c.rotate(-0.05); words(c, say('Willkommen', 'Welcome'), 0, 0, 84, cream, { italic: true, max: 430 }); line(c, cream, 4, () => { c.moveTo(-190, 22); c.bezierCurveTo(-80, 6, 60, 34, 196, 8); }); c.restore();
    words(c, say('bei den', 'to the'), w / 2 + 10, 186, 52, sky, { italic: true, weight: 400 }); dusty(c, w, h, 4, 0.045);
  });
  // The ghosts have names. They are sounds, not names of children.
  const names = ['Buh', 'Huhu', 'Hui', 'Uuuh', 'Wusch', 'Hihi'].map((name, i) => s.tile(140, 62, (c, w, h) => { const q = [mint, rose, peach, cream, sky, '#d7b4e8'][i]!; words(c, name, w / 2, 41, 40, q, { italic: true }); line(c, q, 2.6, () => { c.moveTo(26, 52); c.bezierCurveTo(54, 44, 84, 60, 112, 49); c.arc(108, 46, 4, 0, 5); }); dusty(c, w, h, i, 0.025); }));
  const day = s.tile(330, 200, (c, w, h) => {
    words(c, say('Heute ist', 'Today is'), w / 2, 44, 38, sky); words(c, new Date().toLocaleDateString(lang, { weekday: 'long' }), w / 2, 98, 52, peach, { max: 310 });
    c.save(); c.translate(w / 2, 150); for (let i = 0; i < 12; i++) line(c, cream, 4, () => { const a = i * 0.524; c.moveTo(Math.cos(a) * 28, Math.sin(a) * 28); c.lineTo(Math.cos(a) * (i % 2 ? 40 : 46), Math.sin(a) * (i % 2 ? 40 : 46)); }); line(c, cream, 5, () => c.arc(0, 0, 21, 0, 7)); dot(c, cream, -7, -4, 2.6); dot(c, cream, 7, -4, 2.6); line(c, cream, 3, () => c.arc(0, 1, 10, 0.4, 2.7)); c.restore(); dusty(c, w, h, 7, 0.045);
  });
  const sums = s.tile(250, 200, (c, w, h) => {
    [['1 + 1 = 2', rose], ['2 + 1 = 3', mint], ['2 + 2 = ?', cream]].forEach(([text, q], i) => words(c, text!, w / 2, 52 + i * 58, 50, q!)); dusty(c, w, h, 8, 0.045);
  });
  const garden = s.tile(420, 200, (c, w, h) => { // along the lower edge of the board
    for (let i = 0; i < 7; i++) { const x = 34 + i * 58, y = 78 + (i % 3) * 20, q = [rose, cream, '#d7b4e8', peach][i % 4]!; line(c, mint, 5, () => { c.moveTo(x, h); c.quadraticCurveTo(x + (i % 2 ? 12 : -12), 150, x, y); c.moveTo(x, 164); c.quadraticCurveTo(x + 18, 150, x + 24, 136); }); for (let k = 0; k < 6; k++) line(c, q, 4, () => c.ellipse(x + Math.cos(k * 1.05) * 15, y + Math.sin(k * 1.05) * 15, 11, 7, k * 1.05, 0, 7)); dot(c, cream, x, y, 6); }
    line(c, sky, 4, () => { c.moveTo(300, 34); c.bezierCurveTo(270, 0, 262, 50, 300, 38); c.bezierCurveTo(338, 50, 332, 0, 300, 34); c.lineTo(300, 52); }); dusty(c, w, h, 9, 0.045);
  });
  const animals = s.tile(250, 200, (c, w, h) => { line(c, white, 4, () => { c.moveTo(20, 186); c.lineTo(230, 186); }); zebra(c, 24, 16, 0.98, '#e9ebe6'); dusty(c, w, h, 12, 0.05); });
  const tree = s.tile(494, 380, (c) => { // wall painting above the tower
    c.scale(0.95, 0.95); 
    dot(c, '#fff0b0', 418, 92, 76); dot(c, '#ffd84a', 418, 92, 56);
    dot(c, '#b9cf7c', 120, 420, 220, 74); dot(c, '#a4c169', 400, 424, 240, 66);
    line(c, '#8a5a35', 26, () => { c.moveTo(196, 372); c.bezierCurveTo(206, 290, 186, 240, 200, 190); }); line(c, '#8a5a35', 13, () => { c.moveTo(196, 262); c.quadraticCurveTo(150, 210, 116, 150); c.moveTo(198, 236); c.quadraticCurveTo(250, 200, 284, 140); });
    const r = seeded(17); for (let i = 0; i < 150; i++) { const a = r() * 6.3, k = Math.sqrt(r()), x = 200 + Math.cos(a) * k * 168, y = 118 + Math.sin(a) * k * 82; dot(c, ['#7fae52', '#94be5e', '#6a9a45', '#d9b33e', '#de8a3a'][Math.floor(r() * 5)]!, x, y, 14 + r() * 10, 9 + r() * 7, r() * 3); }
    // a giraffe looks into the tree
    c.save(); c.translate(388, 372); fill(c, '#f0bd55', () => { c.moveTo(-46, -92); c.quadraticCurveTo(-8, -112, 20, -96); c.lineTo(-22, -214); c.lineTo(-52, -210); c.quadraticCurveTo(-68, -218, -52, -230); c.lineTo(-22, -240); c.quadraticCurveTo(-4, -240, 0, -222); c.lineTo(46, -98); c.quadraticCurveTo(64, -84, 60, -56); c.lineTo(56, 0); c.lineTo(44, 0); c.lineTo(40, -50); c.lineTo(-22, -50); c.lineTo(-26, 0); c.lineTo(-38, 0); }); for (const [x, y, q] of [[-20, -84, 9], [4, -78, 11], [30, -80, 10], [16, -104, 8], [6, -140, 7], [-6, -172, 7], [36, -98, 7], [-12, -204, 6], [44, -58, 7]] as const) dot(c, '#b9762e', x, y, q, q * 0.8); dot(c, INK, -30, -228, 3.4); line(c, '#b9762e', 4, () => { c.moveTo(-18, -238); c.lineTo(-20, -254); c.moveTo(-8, -238); c.lineTo(-6, -254); }); c.restore();
    for (const [x, y] of [[300, 60], [336, 38], [270, 30]] as const) line(c, '#6d7f92', 4, () => { c.moveTo(x - 14, y - 6); c.quadraticCurveTo(x - 6, y - 12, x, y); c.quadraticCurveTo(x + 6, y - 12, x + 14, y - 6); });
  });
  const hop = s.tile(700, 170, (c) => { // hopscotch towards the counting corner, read from right to left on the floor
    const boxes: [number, number][] = [[0, 0.5], [1, 0.5], [2, 0], [2, 1], [3, 0.5], [4, 0], [4, 1], [5, 0.5], [6, 0], [6, 1]], q = [RED, ORANGE, YELLOW, GREEN, '#2b9aa0', BLUE, VIOLET, PINK, RED, ORANGE];
    boxes.forEach(([column, row], i) => { const x = 618 - column * 96, y = 4 + row * 82; c.fillStyle = q[i]!; c.globalAlpha = 0.9; c.beginPath(); c.roundRect(x, y, 76, 76, 12); c.fill(); c.globalAlpha = 1; c.save(); c.translate(x + 38, y + 38); c.rotate(-Math.PI / 2); words(c, String(i + 1), 0, 19, 54, '#fff'); c.restore(); });
  });
  return { sheet: s, tiles: { welcome, zebras, names, day, sums, garden, tree, hop, animals } };
}

// ---------------------------------------------------------------- Carpets

export function carpets(): { sheet: Sheet; leaves: Tile; pond: Tile; dots: Tile } {
  const s = new Sheet('rugs');
  const leaves = s.tile(1024, 540, (c, w, h) => { // cream with outlines of leaves, where everybody sits in the morning
    paper(c, w, h, '#efe8d2'); const r = seeded(21);
    for (let i = 0; i < 9; i++) dot(c, ['#e2e7bd', '#dfe8c8', '#eadfb9'][i % 3]!, r() * w, r() * h, 70 + r() * 60, 40 + r() * 30, r() * 3);
    for (let row = 0; row < 7; row++) for (let i = 0; i < 9; i++) {
      const x = 56 + i * 118 + (row % 2) * 52 + r() * 16, y = 42 + row * 78 + r() * 12, l = 38 + r() * 15, q = ['#7ea34a', '#b98532', '#a4a03c', '#7fb0b5', '#8d5b45', '#93b85a'][Math.floor(r() * 6)]!;
      c.save(); c.translate(x, y); c.rotate((r() - 0.5) * 0.7 + (i % 3 ? 0 : Math.PI)); if (r() < 0.24) fill(c, `${q}66`, () => { c.moveTo(-l, 0); c.quadraticCurveTo(0, l * 0.75, l, 0); });
      line(c, q, 3.2, () => { c.moveTo(-l, 0); c.quadraticCurveTo(0, -l * 0.75, l, 0); c.quadraticCurveTo(0, l * 0.75, -l, 0); c.lineTo(l + 11, 0); for (let k = -2; k < 3; k++) { c.moveTo(k * l * 0.28, 0); c.lineTo(k * l * 0.28 - 9, -l * 0.24); c.moveTo(k * l * 0.28, 0); c.lineTo(k * l * 0.28 - 9, l * 0.24); } }); c.restore();
    }
    line(c, '#c9bf98', 12, () => c.rect(5, 5, w - 10, h - 10));
  });
  const pond = s.tile(520, 440, (c, w, h) => { // blue with green and light blue circles, reading corner
    paper(c, w, h, '#1f4fa3'); const r = seeded(8);
    for (const [x, y, q, color, inner] of [[108, 116, 78, '#8fbf3f', '#b6d765'], [330, 86, 58, '#2f86cf', '#5cabe4'], [446, 214, 82, '#8fbf3f', '#6fa52f'], [226, 262, 92, '#3b99d8', '#1f4fa3'], [70, 336, 60, '#2f86cf', '#8fd0ef'], [388, 372, 56, '#46a89a', '#8fd6c4'], [186, 410, 34, '#8fbf3f', '#b6d765'], [474, 58, 32, '#46a89a', '#1f4fa3']] as const) { dot(c, color, x, y, q); dot(c, inner, x + q * 0.1, y - q * 0.06, q * 0.52); dot(c, color, x + q * 0.16, y - q * 0.08, q * 0.2); }
    for (let i = 0; i < 26; i++) dot(c, '#5cabe4', r() * w, r() * h, 3 + r() * 4); line(c, '#163b80', 12, () => c.rect(4, 4, w - 8, h - 8));
  });
  const dots = s.tile(500, 440, (c, w, h) => { // grey-blue with red dots, counting corner
    paper(c, w, h, '#a9bcc6'); const r = seeded(33), placed: [number, number, number][] = [];
    for (let i = 0; i < 900 && placed.length < 62; i++) { const q = 12 + r() * 24, x = 24 + r() * (w - 48), y = 24 + r() * (h - 48); if (placed.some(([a, b, k]) => Math.hypot(a - x, b - y) < k + q + 7) || x * 0.5 + y < 150 + r() * 160) continue; placed.push([x, y, q]); dot(c, x + y > 560 ? '#c8322c' : x > 260 ? '#e0762a' : r() < 0.3 ? '#e8b13a' : '#cf4a34', x, y, q * 1.08, q * 0.92, r() * 3); }
    line(c, '#8da3af', 10, () => c.rect(4, 4, w - 8, h - 8));
  });
  return { sheet: s, leaves, pond, dots };
}

/** Bunch of autumn leaves for the trees outside */
export function foliage(): THREE.CanvasTexture {
  const s = new Sheet('foliage', 256, 256), r = seeded(77);
  s.tile(256, 256, (c) => { for (let i = 0; i < 190; i++) { const a = r() * 6.3, k = Math.sqrt(r()) * 112; c.save(); c.translate(128 + Math.cos(a) * k, 128 + Math.sin(a) * k); c.rotate(r() * 6); const l = 62 + r() * 38; dot(c, `rgb(${l * 2.4},${l * 2.4},${l * 2.4})`, 0, 0, 12, 7); c.restore(); } });
  return s.texture();
}
/** Soft dark spot: shade below a tree */
export function blot(): THREE.CanvasTexture {
  const s = new Sheet('blot', 64, 64), g = s.c.createRadialGradient(32, 32, 4, 32, 32, 32); g.addColorStop(0, 'rgba(38,34,14,.62)'); g.addColorStop(0.55, 'rgba(38,34,14,.34)'); g.addColorStop(1, 'rgba(38,34,14,0)');
  s.c.fillStyle = g; s.c.fillRect(0, 0, 64, 64);
  return s.texture();
}
/** Meadow in front of the window, as brown and green as the edge of the photo behind it, with fallen leaves and shade below the trees */
export function meadow(): THREE.CanvasTexture {
  const s = new Sheet('meadow', 512, 1024), r = seeded(5), { c } = s;
  c.fillStyle = '#93874c'; c.fillRect(0, 0, 512, 1024);
  for (let i = 0; i < 9000; i++) { c.globalAlpha = 0.35; c.fillStyle = ['#7d7d3c', '#a89a58', '#6d7434', '#b0a468'][i % 4]!; c.fillRect(r() * 512, r() * 1024, 2 + r() * 5, 1 + r() * 2); }
  for (let i = 0; i < 700; i++) { c.globalAlpha = 0.8; dot(c, ['#d9a02c', '#c8682a', '#b8482c'][i % 3]!, r() * 512, r() * 1024, 1.4, 1); }
  return s.texture();
}
/** Speckled vinyl. Grey-blue with a hint of violet, as in the group room */
export function vinyl(): THREE.CanvasTexture {
  const s = new Sheet('vinyl', 256, 256), r = seeded(3);
  s.tile(256, 256, () => {});
  s.c.fillStyle = '#c5c3bc'; s.c.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1500; i++) { s.c.fillStyle = ['#adadaa', '#d9d7cf', '#9fa2a6', '#e6e3da'][i % 4]!; s.c.globalAlpha = 0.4; const q = 0.8 + r() * 1.5; s.c.fillRect(r() * 256, r() * 256, q, q); }
  const texture = s.texture(); texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
}
