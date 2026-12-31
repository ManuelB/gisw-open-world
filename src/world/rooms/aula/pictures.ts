import { seeded } from '../../../games/questions';
import { say } from '../../../i18n';
import { Sheet, type Print } from './form';

type C = CanvasRenderingContext2D;
const FONT = 'Andika, sans-serif', SIGN = 'Helvetica, Arial, sans-serif';
const text = (c: C, words: string, x: number, y: number, size: number, color: string, weight = 700, font = FONT) => { c.fillStyle = color; c.font = `${weight} ${size}px ${font}`; c.fillText(words, x, y); };
const fill = (c: C, color: string, ...path: [number, number][]) => { c.fillStyle = color; c.beginPath(); path.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.fill(); };
const disc = (c: C, color: string, x: number, y: number, r: number) => { c.fillStyle = color; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
/** Largest size at which the words fit */
function fit(c: C, words: string, width: number, size: number, weight = 700): number { c.font = `${weight} ${size}px ${FONT}`; return Math.min(size, (size * width) / c.measureText(words).width); }

export type Painted = Record<'6' | '7' | '8' | '9' | '10' | '11' | '12' | 'K' | 'C' | 'chain' | 'N' | 'flask' | 'cell' | 'library', Print>;
/** Painted straight onto the walls: numbers and large letters, white, green, blue and red */
export function painted(): { sheet: Sheet; prints: Painted } {
  const sheet = new Sheet(), prints = {} as Painted;
  const letter = (word: string, w: number, h: number, size: number, color: string) => sheet.put(w, h, (c) => { c.textAlign = 'center'; c.textBaseline = 'middle'; text(c, word, w / 2, h / 2 + size * 0.04, size, color, 700, SIGN); });
  for (const n of ['6', '7', '8', '9'] as const) prints[n] = letter(n, 110, 150, 160, '#f4f1ea');
  for (const n of ['10', '11', '12'] as const) prints[n] = letter(n, 180, 150, 150, '#f4f1ea');
  prints.K = letter('K', 300, 300, 360, '#1f9a3c'); prints.C = letter('C', 300, 300, 350, '#1f2c52'); prints.N = letter('N', 300, 300, 360, '#f4f1ea');
  // Links of a chain: every part of the school holds on to the next
  prints.chain = sheet.put(800, 190, (c) => {
    c.lineCap = 'butt'; c.lineWidth = 74;
    const link = (color: string, ...path: [number, number][]) => { c.strokeStyle = color; c.beginPath(); path.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); };
    link('#156b35', [0, 142], [190, 142], [262, 100]); disc(c, '#156b35', 262, 100, 37);
    link('#c4201c', [372, 80], [420, 52], [800, 52]); disc(c, '#c4201c', 372, 80, 37);
    disc(c, '#cdc8bb', 566, 52, 37); c.lineWidth = 13; c.strokeStyle = '#c4201c'; c.beginPath(); c.arc(566, 52, 23, 0, 7); c.stroke();
  });
  // Own signs for the science corner: a flask full of hexagons and a cell
  prints.flask = sheet.put(300, 300, (c) => {
    c.lineWidth = 12; c.strokeStyle = '#1f2c52'; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(120, 24); c.lineTo(120, 110); c.lineTo(36, 268); c.lineTo(264, 268); c.lineTo(180, 110); c.lineTo(180, 24); c.stroke(); c.beginPath(); c.moveTo(98, 24); c.lineTo(202, 24); c.stroke();
    const hex = (x: number, y: number, r: number, color: string) => fill(c, color, ...Array.from({ length: 6 }, (_, i): [number, number] => [x + r * Math.cos((i * Math.PI) / 3), y + r * Math.sin((i * Math.PI) / 3)]));
    for (const [x, y, k] of [[96, 236, 0], [150, 236, 1], [204, 236, 2], [123, 204, 3], [177, 204, 0], [150, 172, 1], [150, 118, 2]]) hex(x, y, 17, ['#c4201c', '#f0a51c', '#1f9a3c', '#2f78b8'][k]);
  });
  prints.cell = sheet.put(300, 300, (c) => {
    for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; disc(c, i % 2 ? '#c4201c' : '#f0a51c', 150 + Math.cos(a) * 130, 150 + Math.sin(a) * 130, 15); }
    disc(c, '#1f2c52', 150, 150, 104); disc(c, '#ece8dd', 150, 150, 88); disc(c, '#1f9a3c', 128, 138, 36); disc(c, '#ece8dd', 128, 138, 16);
    for (const [x, y] of [[196, 110], [204, 168], [168, 204], [112, 204]]) { c.save(); c.translate(x, y); c.rotate(x); c.fillStyle = '#c4201c'; c.beginPath(); c.ellipse(0, 0, 20, 10, 0, 0, 7); c.fill(); c.restore(); }
  });
  prints.library = sheet.put(400, 72, (c, w) => { c.textBaseline = 'middle'; c.textAlign = 'center'; const words = say('Bibliothek', 'Library'); text(c, words, w / 2, 39, 64, '#f4f1ea', 700, SIGN); });
  return { sheet, prints };
}

export type Pictures = Record<'banner' | 'tree' | 'poster1' | 'poster2' | 'poster3' | 'notes' | 'german' | 'american' | 'european' | 'lectern' | 'vent' | 'castle', Print>;
export function pictures(): { sheet: Sheet; prints: Pictures } {
  const sheet = new Sheet(), prints = {} as Pictures, r = seeded(5);
  const bird = (c: C, x: number, y: number, s: number, color: string, dark: string) => { fill(c, color, [x - s, y - s * 0.55], [x + s * 0.1, y - s * 0.1], [x - s * 0.1, y + s * 0.4]); fill(c, dark, [x + s * 0.1, y - s * 0.1], [x + s, y - s * 0.7], [x - s * 0.1, y + s * 0.4]); };
  prints.banner = sheet.put(800, 260, (c, w, h) => {
    c.fillStyle = '#f7f5ef'; c.fillRect(0, 0, w, h);
    ['#c4201c', '#f0a51c', '#1f9a3c', '#2f78b8', '#e2622a', '#1f2c52'].forEach((color, i) => bird(c, 70 + (i % 2) * 74, 60 + Math.floor(i / 2) * 68, 34, color, ['#8e1613', '#c07f0c', '#14682a', '#1f5482', '#a8431a', '#0f1730'][i]));
    // Our own banner, on purpose not the word mark of the school
    const title = say('Unsere Aula', 'Our Aula'), line = say('Platz für alle!', 'Room for everyone!'), name = 'German International School Washington D.C.';
    text(c, title, 226, 112, fit(c, title, w - 262, 100), '#1f2c52', 800);
    ['#c4201c', '#f0a51c', '#1f9a3c', '#2f78b8'].forEach((color, i) => { c.fillStyle = color; c.fillRect(226 + (i * (w - 262)) / 4, 134, (w - 262) / 4, 8); });
    text(c, line, 226, 188, fit(c, line, w - 262, 42), '#1f2c52'); text(c, name, 226, 230, fit(c, name, w - 262, 28), '#5a6072', 400);
  });
  prints.vent = sheet.put(200, 100, (c, w, h) => { c.fillStyle = '#8f8c84'; c.fillRect(0, 0, w, h); c.fillStyle = '#2a2927'; for (let y = 14; y < 86; y += 10) c.fillRect(12, y, w - 24, 6); });
  prints.lectern = sheet.put(200, 150, (c, w, h) => { c.fillStyle = '#c4201c'; c.fillRect(0, 0, 40, h); c.fillStyle = '#f7f5ef'; c.fillRect(40, 0, w - 80, h); c.fillStyle = '#f0a51c'; c.fillRect(w - 40, 0, 40, h); bird(c, 100, 60, 42, '#1f2c52', '#c4201c'); c.textAlign = 'center'; text(c, 'AULA', w / 2, 128, 34, '#1f2c52'); });
  // A tree with a leaf for every child, on yellow like the one beside the steps
  prints.tree = sheet.put(480, 340, (c, w, h) => {
    c.fillStyle = '#f2c21d'; c.fillRect(0, 0, w, h); c.strokeStyle = '#2b2116'; c.lineCap = 'round';
    const leaves: [number, number][] = [];
    const grow = (x: number, y: number, a: number, l: number, wide: number) => { const x1 = x + Math.cos(a) * l, y1 = y + Math.sin(a) * l; c.lineWidth = wide; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo((x + x1) / 2 + (r() - 0.5) * 14, (y + y1) / 2, x1, y1); c.stroke(); if (wide < 3) { leaves.push([x1, y1]); return; } const n = wide > 12 ? 5 : 3; for (let i = 0; i < n; i++) grow(x1, y1, a + (i / (n - 1) - 0.5) * (wide > 12 ? 2.7 : 1.25), l * (0.68 + r() * 0.2), wide * 0.55); };
    grow(w / 2, h + 10, -Math.PI / 2, 118, 34);
    leaves.forEach(([x, y], i) => disc(c, ['#c4201c', '#1f9a3c', '#2f78b8', '#e2622a', '#f7f5ef'][i % 5], x, y, 8));
  });
  // Scenery that waits behind the curtain for the next play
  prints.castle = sheet.put(300, 240, (c, w, h) => { c.fillStyle = '#7d86a8'; c.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 24) for (let x = (y / 24) % 2 ? -20 : 0; x < w; x += 40) { c.fillStyle = ['#8a93b4', '#747da0', '#828bac'][Math.floor(r() * 3)]; c.fillRect(x + 1, y + 1, 38, 22); } c.fillStyle = '#2a2233'; c.beginPath(); c.arc(150, 170, 38, Math.PI, 0); c.lineTo(188, 240); c.lineTo(112, 240); c.fill(); for (const x of [56, 244]) { c.beginPath(); c.arc(x, 90, 14, Math.PI, 0); c.lineTo(x + 14, 122); c.lineTo(x - 14, 122); c.fill(); } });
  const poster = (base: string, title: string, draw: (c: C) => void) => sheet.put(200, 280, (c, w, h) => { c.fillStyle = base; c.fillRect(0, 0, w, h); draw(c); c.textAlign = 'center'; text(c, title, w / 2, 262, fit(c, title, w - 24, 30), '#fff'); });
  prints.poster1 = poster('#1f2c52', say('Schulkonzert', 'School concert'), (c) => { for (let i = 0; i < 5; i++) { c.strokeStyle = '#8fa0cf'; c.lineWidth = 2; c.beginPath(); c.moveTo(14, 80 + i * 18); c.bezierCurveTo(70, 50 + i * 18, 130, 120 + i * 18, 186, 84 + i * 18); c.stroke(); } for (const [x, y, color] of [[44, 128, '#f0a51c'], [92, 118, '#c4201c'], [140, 146, '#7fd08f']] as const) { disc(c, color, x, y, 13); c.fillStyle = color; c.fillRect(x + 9, y - 58, 5, 58); } });
  prints.poster2 = poster('#c4201c', say('Theater-AG', 'Theatre club'), (c) => { for (const [x, y, color, up] of [[72, 100, '#f7f5ef', 1], [130, 142, '#f0a51c', -1]] as const) { c.fillStyle = color; c.beginPath(); c.moveTo(x - 44, y - 46); c.quadraticCurveTo(x, y - 30, x + 44, y - 46); c.quadraticCurveTo(x + 46, y + 40, x, y + 62); c.quadraticCurveTo(x - 46, y + 40, x - 44, y - 46); c.fill(); disc(c, '#2b2116', x - 17, y - 8, 7); disc(c, '#2b2116', x + 17, y - 8, 7); c.strokeStyle = '#2b2116'; c.lineWidth = 6; c.beginPath(); if (up > 0) c.arc(x, y + 14, 18, 0.3, 2.8); else c.arc(x, y + 40, 18, 3.5, 5.9); c.stroke(); } });
  prints.poster3 = poster('#156b35', say('Lesenacht', 'Reading night'), (c) => { disc(c, '#f7e9a0', 140, 70, 34); disc(c, '#156b35', 126, 62, 30); for (let i = 0; i < 9; i++) disc(c, '#f7e9a0', 20 + r() * 160, 20 + r() * 90, 2.5); fill(c, '#f7f5ef', [100, 170], [30, 148], [30, 212], [100, 232]); fill(c, '#dcd7c8', [100, 170], [170, 148], [170, 212], [100, 232]); });
  prints.notes = sheet.put(400, 240, (c, w, h) => {
    c.fillStyle = '#b98a57'; c.fillRect(0, 0, w, h); for (let i = 0; i < 500; i++) { c.fillStyle = i % 2 ? '#a87a49' : '#c99b68'; c.fillRect(r() * w, r() * h, 3, 3); }
    for (let i = 0; i < 9; i++) { const x = 16 + (i % 5) * 76 + (i > 4 ? 34 : 0), y = 16 + Math.floor(i / 5) * 112; c.save(); c.translate(x + 32, y + 44); c.rotate((r() - 0.5) * 0.12); c.fillStyle = ['#fbfaf4', '#fff1b8', '#fbfaf4', '#cfe6f5', '#f8d3cd'][i % 5]; c.fillRect(-32, -44, 64, 88); c.fillStyle = '#7b7f86'; for (let k = 0; k < 6; k++) c.fillRect(-24, -26 + k * 11, 48 - (k % 3) * 9, 3); disc(c, '#c4201c', 0, -38, 4); c.restore(); }
  });
  // Flags as they hang on their poles
  prints.german = sheet.put(96, 120, (c) => { c.scale(1, 120 / 220); ['#111', '#c8102e', '#ffce00'].forEach((color, i) => { c.fillStyle = color; c.fillRect(i * 32, 0, 32, 220); }); });
  prints.american = sheet.put(96, 120, (c) => { c.scale(1, 120 / 220); for (let i = 0; i < 13; i++) { c.fillStyle = i % 2 ? '#fff' : '#b22234'; c.fillRect(i * 7.4, 0, 7.5, 220); } c.fillStyle = '#26305e'; c.fillRect(0, 0, 52, 92); for (let y = 0; y < 8; y++) for (let x = 0; x < 5; x++) disc(c, '#fff', 6 + x * 10, 7 + y * 11, 2.2); });
  prints.european = sheet.put(96, 120, (c) => { c.scale(1, 120 / 220); c.fillStyle = '#123a94'; c.fillRect(0, 0, 96, 220); for (let i = 0; i < 12; i++) disc(c, '#ffcc00', 48 + Math.cos((i * Math.PI) / 6) * 32, 96 + Math.sin((i * Math.PI) / 6) * 52, 5); });
  return { sheet, prints };
}

export type Slides = Record<'slide' | 'reading' | 'sky', Print>;
/** Pictures that shine themselves: the projector, the lit library behind glass, the daylight above the shelves */
export function slides(): { sheet: Sheet; prints: Slides } {
  const sheet = new Sheet(), prints = {} as Slides, r = seeded(21);
  prints.slide = sheet.put(560, 400, (c, w, h) => {
    c.fillStyle = '#f9f8f3'; c.fillRect(0, 0, w, h); c.fillStyle = '#1f2c52'; c.fillRect(0, 0, w, 92); ['#c4201c', '#f0a51c', '#2f78b8'].forEach((color, i) => { c.fillStyle = color; c.fillRect((i * w) / 3, 92, w / 3 + 1, 9); });
    c.textAlign = 'center'; const title = say('Treffpunkt Aula', 'Meet in the hall'); text(c, title, w / 2, 64, fit(c, title, w - 60, 54), '#fff');
    c.textAlign = 'left';
    [say('Setzt euch auf die Stufen.', 'Take a seat on the steps.'), say('Wer spricht heute am Pult?', 'Who speaks at the lectern today?'), say('Alle zusammen auf die Bühne!', 'Everybody up on the stage!')].forEach((line, i) => { disc(c, ['#c4201c', '#f0a51c', '#2f78b8'][i], 48, 164 + i * 80, 20); c.textAlign = 'center'; text(c, String(i + 1), 48, 175 + i * 80, 30, '#fff'); c.textAlign = 'left'; text(c, line, 86, 176 + i * 80, fit(c, line, w - 110, 38), '#1f2c52'); });
  });
  prints.reading = sheet.put(1000, 200, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#5b5346'); g.addColorStop(1, '#2c2620'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 62) { c.fillStyle = '#fff2cf'; c.fillRect(x + 8, 8, 44, 7); }
    for (let row = 0; row < 3; row++) for (let x = 4; x < w - 4;) { const b = 4 + r() * 6, t = 30 + r() * 12; c.fillStyle = ['#8c3a30', '#35607f', '#b8923a', '#3f6b48', '#b9b2a0', '#5d4468', '#9d5c2a'][Math.floor(r() * 7)]; c.fillRect(x, 82 + row * 46 - t, b - 1, t); x += r() < 0.05 ? 26 : b; }
    c.fillStyle = '#7d6647'; for (let row = 0; row < 3; row++) c.fillRect(0, 82 + row * 46, w, 5);
    c.fillStyle = 'rgba(210,225,235,.10)'; for (let x = -100; x < w; x += 190) { c.beginPath(); c.moveTo(x, h); c.lineTo(x + 120, 0); c.lineTo(x + 190, 0); c.lineTo(x + 70, h); c.fill(); }
  });
  prints.sky = sheet.put(1000, 100, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#a9d3f0'); g.addColorStop(1, '#f2f6f4'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 240; i++) { c.globalAlpha = 0.8; disc(c, ['#e2b32a', '#c65a2c', '#6d8f3b', '#4f7a35', '#8fa540'][i % 5], r() * w, 66 + r() * 40, 8 + r() * 13); } c.globalAlpha = 1;
  });
  return { sheet, prints };
}
