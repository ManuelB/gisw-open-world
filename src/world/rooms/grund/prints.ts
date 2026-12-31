import type * as THREE from 'three';
import { lang, say } from '../../../i18n';
import { picture } from '../../kit';
import { DRAWN, drawing } from './drawings';
import { shuffler } from './room';

type C = CanvasRenderingContext2D;
/** Part of a picture: x, y, width, height from the top left, 0 to 1 */
export type Cell = [number, number, number, number];
const SIZE = 1024;
const px = (x: number, y: number, w: number, h: number, height = SIZE): Cell => [(x + 1) / SIZE, (y + 1) / height, (w - 2) / SIZE, (h - 2) / height];
const INK = '#2b2b33', PEN = '#2747a8';

function text(c: C, words: string, x: number, y: number, size: number, color: string, wide = 9999, align: CanvasTextAlign = 'center', bold = true): void {
  const font = (s: number) => `${bold ? 700 : 400} ${s}px Andika, "Noto Color Emoji", sans-serif`;
  c.font = font(size);
  const width = c.measureText(words).width;
  if (width > wide) c.font = font((size * wide) / width);
  c.textAlign = align; c.textBaseline = 'middle'; c.fillStyle = color; c.fillText(words, x, y);
}
/** Draws in a frame of its own, nothing runs over the edge */
function field(c: C, x: number, y: number, w: number, h: number, paper: string, draw: (w: number, h: number) => void): void {
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.translate(x, y); c.fillStyle = paper; c.fillRect(0, 0, w, h); draw(w, h); c.restore();
}
const disc = (c: C, x: number, y: number, r: number, color: string) => { c.fillStyle = color; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
const bar = (c: C, x: number, y: number, w: number, h: number, r: number, color: string) => { c.fillStyle = color; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };

// ---------------------------------------------------------------- Books

const COVERS = ['#c8372d', '#2a63a8', '#e8b62c', '#3c8a50', '#f1ece0', '#6f4a92', '#e07a28', '#27384a', '#56a6b4', '#d2578a', '#8fb83e', '#f7f4ec', '#14529a', '#b0231f', '#f3d9a4', '#3b9c98'];
const TITLES = ['Der kleine Drache', 'Sterne und Planeten', 'Ella im Wald', 'Wale', 'Das Geheimnis im Turm', 'Dinosaurier', 'Max baut ein Floß', 'The Lost Kite', 'Vulkane', 'Tiere der Nacht', 'Moon Garden', 'Ritter Rudi', 'Mein erstes Lexikon', 'Kochen für Kinder', 'The Brave Mouse', 'Piraten', 'Unser Wetter', 'Die Eulenschule', 'Detektiv Pfote', 'Big Bridges', 'Im alten Rom', 'Zirkus Zitrone', 'River Friends', 'Der Zahlenzauber', 'Bienen', 'Pippa fliegt', 'Trains', 'Märchen'];
export const SPINES = 64;
export const spine = (i: number): Cell => px((i % 32) * 32, Math.floor(i / 32) * 256, 32, 256);
export const spineColor = (i: number): string => COVERS[(i * 7 + Math.floor(i / 16)) % COVERS.length]!;
export const FRONTS = 12;
export const front = (i: number): Cell => px((i % 6) * 170, 512 + Math.floor(i / 6) * 256, 170, 256);

export const books = () => picture(SIZE, SIZE, (c) => {
  const r = shuffler(12);
  for (let i = 0; i < SPINES; i++) field(c, (i % 32) * 32, Math.floor(i / 32) * 256, 32, 256, spineColor(i), (w, h) => {
    const base = spineColor(i), light = /^#[ef]/.test(base), ink = light ? ['#a02a22', '#1f3f7a', '#2b2b2b'][i % 3]! : ['#ffffff', '#ffe49a', '#fff4d8'][i % 3]!;
    if (i % 4 === 1) { c.fillStyle = COVERS[(i * 5 + 3) % 16]!; c.fillRect(0, 0, w, 26 + r() * 30); }
    if (i % 5 === 2) { c.fillStyle = ink; c.globalAlpha = 0.8; c.fillRect(0, 14, w, 3); c.fillRect(0, 22, w, 2); c.fillRect(0, 196, w, 3); c.globalAlpha = 1; }
    if (i % 7 === 3) disc(c, w / 2, 26, 9, COVERS[(i + 6) % 16]!);
    c.save(); c.translate(w / 2 + 1, 112); c.rotate(i % 9 === 4 ? -Math.PI / 2 : Math.PI / 2); text(c, TITLES[i % TITLES.length]!, 0, 0, 19, ink, 142); c.restore();
    c.fillStyle = 'rgba(0,0,0,.16)'; c.fillRect(0, 0, 3, h); c.fillRect(w - 4, 0, 4, h); c.fillStyle = 'rgba(255,255,255,.2)'; c.fillRect(8, 0, 5, h);
    if (i % 6) { bar(c, 3, 214, w - 6, 30, 1, '#fdfcf6'); text(c, ['Kl', 'Ti', 'Ab', 'Sa', 'En', 'Mä'][i % 6]!, w / 2, 222, 11, INK, 24); text(c, String(1 + (i % 5)), w / 2, 235, 11, INK, 24); }
  });
  const art: [string, string, string, string][] = [
    ['#f0a02c', '🦕', '101 Dinos', '#7a2a10'], ['#1d3f74', '🌙', 'Moon Garden', '#ffe9a0'], ['#3f9a5c', '🐸', 'Fritz der Frosch', '#ffffff'], ['#c8372d', '🚂', 'Trains', '#fff2c8'], ['#7fc4e4', '🐳', 'Wale', '#12355f'], ['#f7ecd0', '🦊', 'Fuchs & Eule', '#8a3a14'],
    ['#7a4a9a', '🏰', 'Ritter Rudi', '#ffe49a'], ['#f3c62e', '🐝', 'Bienen', '#3a2a10'], ['#20545e', '🚀', 'Ab ins All', '#d8f4ff'], ['#e88ab0', '🦄', 'The Lost Unicorn', '#5a1a44'], ['#eaf2e2', '🦉', 'Die Eulenschule', '#33512a'], ['#e0662c', '🌋', 'Vulkane', '#fff0d0'],
  ];
  art.forEach(([color, icon, title, ink], i) => field(c, (i % 6) * 170, 512 + Math.floor(i / 6) * 256, 170, 256, color, (w, h) => {
    c.globalAlpha = 0.25; for (let k = 0; k < 7; k++) disc(c, r() * w, 90 + r() * 170, 14 + r() * 34, ink); c.globalAlpha = 1;
    text(c, icon, w / 2, 152, 96, INK); text(c, title, w / 2, 48, 32, ink, w - 22);
    c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(0, 0, 5, h); bar(c, w - 46, h - 26, 36, 14, 3, ink);
  }));
});

// ---------------------------------------------------------------- Paper, labels and small signs

const row = (y: number, w: number, h: number) => (i: number): Cell => px(i * w, y, w, h);
export const spread = row(0, 256, 184), booklet = row(186, 128, 180), shelfLabel = row(368, 128, 28), boxLabel = row(398, 128, 44), numberTile = row(444, 102, 102), letter = row(548, 100, 100), motif = row(650, 120, 120);
export const GLOBE = px(0, 772, 504, 252), BUS_SIGN = px(512, 842, 512, 60), STOP = px(512, 906, 116, 116), PLATE = px(632, 906, 200, 60), CARDBOARD = px(632, 970, 200, 52), PAPER = px(840, 910, 180, 110);
export const dice = (i: number): Cell => px(512 + i * 66, 772, 66, 66);
export const TILES = ['#e0402f', '#f08a1c', '#f3c62e', '#8fb83e', '#3c9a50', '#38a3a0', '#2f78c8', '#4a56b0', '#8a4fa8', '#d8518a'];
export const LETTERS = ['L', 'E', 'S', 'E', 'N', 'A', 'B', 'C'];
export const BAGS = ['#1f4f9a', '#d8518a', '#2d8a56', '#e0662c', '#5b3f94', '#c8322c'];

export const papers = () => picture(SIZE, SIZE, (c) => {
  const r = shuffler(77);
  const scrawl = (x: number, y: number, w: number, color = PEN, high = 5) => { c.strokeStyle = color; c.lineWidth = 1.3; c.beginPath(); c.moveTo(x, y); for (let k = x; k < x + w; k += 3) { if (r() < 0.12) { k += 4; c.moveTo(k, y); } c.quadraticCurveTo(k + 1, y - high * (0.3 + r()), k + 3, y - (r() < 0.2 ? -2 : 0)); } c.stroke(); };
  const fold = (w: number, h: number) => { const g = c.createLinearGradient(w / 2 - 22, 0, w / 2 + 22, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.5, 'rgba(40,30,20,.32)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); };
  // Workbook with words, sums, a picture book, handwriting on mint paper
  field(c, 0, 0, 256, 184, '#fdfcf8', (w, h) => {
    c.fillStyle = '#fbe7ae'; c.fillRect(196, 0, 60, h); c.fillStyle = '#f4c52a'; c.fillRect(240, 150, 16, 34); c.fillRect(0, 150, 10, 34);
    ['🦔', '🍎', '🌳'].forEach((e, i) => text(c, e, 226, 28 + i * 44, 24, INK)); text(c, 'Igel · Apfel · Baum', 226, 160, 8, INK, 54);
    for (let y = 22; y < 176; y += 13) { c.fillStyle = '#e9d9b4'; c.fillRect(14, y, 104, 1.6); c.fillRect(138, y, 52, 1.6); scrawl(16, y, 60 + r() * 40, y > 90 ? '#8b8b92' : PEN); if (y < 120) scrawl(140, y, 44, PEN); }
    fold(w, h);
  });
  field(c, 256, 0, 256, 184, '#fbfdff', (w, h) => {
    c.strokeStyle = '#a9c8e6'; c.lineWidth = 0.7; c.beginPath(); for (let x = 0; x <= w; x += 8) { c.moveTo(x, 0); c.lineTo(x, h); } for (let y = 0; y <= h; y += 8) { c.moveTo(0, y); c.lineTo(w, y); } c.stroke();
    c.strokeStyle = '#d8483a'; c.beginPath(); c.moveTo(112, 0); c.lineTo(112, h); c.moveTo(w - 14, 0); c.lineTo(w - 14, h); c.stroke();
    for (let i = 0; i < 9; i++) for (const x of [10, 142]) { const a = 2 + ((i * 3 + x) % 8), b = 3 + ((i * 5) % 7), good = (i + x) % 7 !== 3; text(c, `${a} · ${b} = ${good ? a * b : a * b + 2}`, x, 18 + i * 18, 14, PEN, 80, 'left'); text(c, good ? '✓' : 'f', x + 78, 18 + i * 18, 13, '#d8362c'); }
    fold(w, h);
  });
  field(c, 512, 0, 256, 184, '#cfeaf6', (w, h) => {
    c.fillStyle = '#7cbc58'; c.beginPath(); c.moveTo(0, 130); c.quadraticCurveTo(70, 96, 140, 128); c.quadraticCurveTo(200, 150, 256, 118); c.lineTo(256, 184); c.lineTo(0, 184); c.fill();
    text(c, '🏰', 54, 92, 60, INK); text(c, '🐉', 178, 84, 66, INK); text(c, '🌳', 108, 120, 34, INK); text(c, '🌞', 226, 26, 28, INK); bar(c, 14, 142, 100, 32, 4, 'rgba(255,255,255,.85)'); bar(c, 142, 142, 100, 32, 4, 'rgba(255,255,255,.85)');
    for (const x of [20, 148]) for (let i = 0; i < 3; i++) { c.fillStyle = '#5a5a62'; c.fillRect(x, 149 + i * 8, i === 2 ? 50 : 86, 2.4); }
    fold(w, h);
  });
  field(c, 768, 0, 256, 184, '#e3f3e8', (w, h) => {
    for (let y = 20; y < 180; y += 17) for (const x of [10, 138]) { c.strokeStyle = '#8fc3a2'; c.lineWidth = 0.9; c.strokeRect(x, y - 10, 108, 11); c.beginPath(); c.moveTo(x, y - 4.5); c.lineTo(x + 108, y - 4.5); c.stroke(); if (x < 100 || y < 96) scrawl(x + 5, y, 50 + r() * 45, PEN, 8); }
    fold(w, h);
  });
  ([['#2f78c8', 'Mathe'], ['#d8362c', 'Deutsch'], ['#3c9a50', 'Sachkunde'], ['#f0b01c', 'English'], ['#7a4fa8', 'Musik'], ['#c22a26', ''], ['#e8792a', 'Lesen'], ['#38a3a0', 'Kunst']] as const).forEach(([color, name], i) => field(c, i * 128, 186, 128, 180, color, (w, h) => {
    c.fillStyle = 'rgba(0,0,0,.14)'; c.fillRect(0, 0, 9, h); c.fillStyle = 'rgba(255,255,255,.12)'; for (let k = -h; k < w; k += 16) { c.beginPath(); c.moveTo(k, h); c.lineTo(k + h, 0); c.lineTo(k + h + 5, 0); c.lineTo(k + 5, h); c.fill(); }
    if (name) { bar(c, 26, 32, 82, 48, 4, '#fdfcf6'); text(c, name, 67, 48, 17, INK, 72); scrawl(38, 70, 56); } else { bar(c, 44, 60, 48, 28, 2, '#e8f0fa'); c.strokeStyle = '#3a62a8'; c.lineWidth = 2; c.strokeRect(46, 62, 44, 24); c.fillStyle = '#1c1c1c'; c.fillRect(w - 16, 0, 5, h); }
  }));
  ['Ti 1  Tiere', 'Mä 2  Märchen', 'Ku 1  Kunst', 'Ab 3  Abenteuer', 'En 1  English', 'Na 2  Natur', 'Co 1  Comics', 'Er 1  Erstleser'].forEach((name, i) => field(c, i * 128, 368, 128, 28, i % 3 === 2 ? '#d02f26' : '#f7e04a', (w, h) => { bar(c, 5, 4, w - 10, h - 8, 1, i % 3 === 2 ? '#d02f26' : '#fbf3a8'); text(c, name, w / 2, h / 2 + 1, 15, i % 3 === 2 ? '#fff' : INK, w - 14); }));
  ([['✏️', say('Stifte', 'Pencils')], ['✂️', say('Scheren', 'Scissors')], ['📏', say('Lineale', 'Rulers')], ['🎲', say('Würfel', 'Dice')], ['🖌️', say('Pinsel', 'Brushes')], ['🧩', say('Puzzle', 'Puzzles')], ['🧮', say('Rechnen', 'Counting')], ['🧵', say('Basteln', 'Crafts')]] as const).forEach(([icon, name], i) => field(c, i * 128, 398, 128, 44, '#fdfcf6', (w, h) => { text(c, icon, 20, h / 2 + 1, 24, INK); text(c, name, 38, h / 2 + 1, 20, INK, w - 44, 'left'); }));
  TILES.forEach((color, i) => field(c, i * 102, 444, 102, 102, color, (w, h) => { c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 3; c.setLineDash([7, 6]); c.beginPath(); c.roundRect(7, 7, w - 14, h - 14, 12); c.stroke(); text(c, String(i + 1), w / 2, h / 2 + 4, 66, '#fff'); }));
  (lang === 'de' ? LETTERS : ['B', 'O', 'O', 'K', 'S', 'A', 'B', 'C']).forEach((sign, i) => field(c, i * 100, 548, 100, 100, '#e6c08c', (w, h) => {
    for (let k = 0; k < 14; k++) { c.fillStyle = 'rgba(150,95,40,.14)'; c.fillRect(0, r() * h, w, 1 + r() * 2); }
    const ink = ['#c8372d', '#3c8a50', '#2a63a8', '#d06a1c', '#7a4a9a'][i % 5]!; c.strokeStyle = ink; c.lineWidth = 6; c.strokeRect(9, 9, w - 18, h - 18); text(c, sign, w / 2, h / 2 + 5, 72, ink);
  }));
  ['🦖', '🌸', '⚽', '🚀', '🦄', '🐞'].forEach((icon, i) => field(c, i * 120, 650, 120, 120, BAGS[i]!, () => { c.globalAlpha = 0.28; for (let k = 0; k < 8; k++) disc(c, r() * 120, r() * 120, 6 + r() * 14, '#fff'); c.globalAlpha = 1; text(c, icon, 60, 64, 74, INK); }));
  for (let i = 0; i < 6; i++) field(c, 512 + i * 66, 772, 66, 66, '#fbfaf4', () => { const at: [number, number][] = [[[33, 33]], [[17, 17], [49, 49]], [[17, 17], [33, 33], [49, 49]], [[17, 17], [49, 17], [17, 49], [49, 49]], [[17, 17], [49, 17], [33, 33], [17, 49], [49, 49]], [[17, 15], [49, 15], [17, 33], [49, 33], [17, 51], [49, 51]]][i] as [number, number][]; for (const [x, y] of at) disc(c, x, y, 7, '#23232b'); });
  field(c, 0, 772, 504, 252, '#3f8fc8', (w, h) => world(c, w, h));
  field(c, 512, 842, 512, 60, '#f7b718', (w, h) => { text(c, 'SCHOOL BUS', w / 2, h / 2 + 3, 50, '#1b1b1b', w - 30); });
  field(c, 512, 906, 116, 116, '#f7b718', () => { c.fillStyle = '#c8261f'; c.beginPath(); for (let i = 0; i < 8; i++) { const a = (i + 0.5) * (Math.PI / 4); c.lineTo(58 + Math.cos(a) * 54, 58 + Math.sin(a) * 54); } c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 4; c.beginPath(); for (let i = 0; i < 8; i++) { const a = (i + 0.5) * (Math.PI / 4); c.lineTo(58 + Math.cos(a) * 47, 58 + Math.sin(a) * 47); } c.closePath(); c.stroke(); text(c, 'STOP', 58, 61, 35, '#fff'); });
  field(c, 632, 906, 200, 60, '#fdfdfb', (w, h) => { c.fillStyle = '#c8261f'; c.fillRect(0, 0, w, 12); c.fillStyle = '#1d4f9a'; c.fillRect(0, h - 9, w, 9); text(c, 'KIDS 4A', w / 2, 33, 30, '#1d2f6a'); });
  field(c, 632, 970, 200, 52, '#c69a63', () => { for (let k = 0; k < 40; k++) { c.fillStyle = 'rgba(110,70,30,.16)'; c.fillRect(k * 5, 0, 2, 52); } });
  field(c, 840, 910, 180, 110, '#fbfaf5', () => {});
});

/** The continents, roughly, as pairs of longitude and latitude */
const LAND: [string, string][] = [
  ['#7fb24a', '-166,68 -140,70 -110,73 -82,72 -64,60 -56,52 -66,44 -76,36 -81,26 -84,30 -97,27 -97,18 -88,16 -83,9 -78,8 -84,14 -95,15 -106,21 -113,30 -122,37 -125,48 -135,58 -152,58 -165,60'],
  ['#e0a83c', '-78,8 -62,11 -50,0 -35,-7 -40,-22 -52,-33 -64,-42 -70,-54 -75,-48 -71,-30 -71,-18 -81,-5'],
  ['#e8c24a', '-16,28 -6,35 10,37 20,32 33,31 43,12 51,11 41,-3 40,-16 32,-28 20,-35 14,-22 9,-2 7,5 -8,5 -17,14'],
  ['#d8743c', '-9,37 0,43 -4,48 8,54 10,58 6,62 15,69 28,71 40,66 60,69 80,73 105,77 140,72 178,68 162,60 156,52 142,56 135,44 127,36 121,30 118,23 108,18 106,9 103,2 98,12 91,22 80,12 77,8 72,20 60,25 57,18 45,13 35,29 36,36 27,37 22,38 18,42 12,39 8,44 -1,37'],
  ['#c05a7a', '114,-22 122,-17 131,-12 137,-13 142,-11 146,-19 153,-28 149,-38 138,-35 130,-32 115,-34'],
  ['#fdfdf8', '-50,60 -42,62 -22,71 -20,80 -40,83 -62,80 -56,72'],
  ['#fdfdf8', '-180,-90 -180,-75 -120,-73 -60,-66 0,-70 60,-67 120,-66 180,-75 180,-90'],
];
function world(c: C, w: number, h: number): void {
  c.strokeStyle = 'rgba(255,255,255,.3)'; c.lineWidth = 1; for (let i = 1; i < 12; i++) { c.beginPath(); c.moveTo((i * w) / 12, 0); c.lineTo((i * w) / 12, h); c.stroke(); } for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(0, (i * h) / 6); c.lineTo(w, (i * h) / 6); c.stroke(); }
  for (const [color, points] of LAND) { c.beginPath(); for (const p of points.split(' ')) { const [lon, lat] = p.split(',').map(Number) as [number, number]; c.lineTo(((lon + 180) / 360) * w, ((90 - lat) / 180) * h); } c.closePath(); c.lineJoin = 'round'; c.fillStyle = color; c.fill(); c.strokeStyle = 'rgba(60,50,30,.45)'; c.lineWidth = 1.6; c.stroke(); }
  for (const [x, y, rx, ry] of [[138, 37, 5, 9], [47, -19, 4, 9], [-2, 54, 5, 6], [174, -41, 4, 9], [113, 0, 9, 7], [140, -5, 11, 4]] as const) { c.fillStyle = '#d8743c'; c.beginPath(); c.ellipse(((x + 180) / 360) * w, ((90 - y) / 180) * h, (rx / 360) * w, (ry / 180) * h, 0, 0, 7); c.fill(); }
}

// ---------------------------------------------------------------- Posters

export const ALPHABET = px(0, 0, 1024, 88), MAP = px(0, 90, 512, 320), ARTICLES = px(512, 90, 256, 320), RULES = px(768, 90, 256, 320), HUNDRED = px(0, 412, 320, 320), TIMES = px(322, 412, 300, 320), CALENDAR = px(624, 412, 400, 320), WORDS = px(0, 734, 340, 290), SIGN = px(342, 734, 360, 110), WORM = px(704, 734, 320, 290), WELCOME = px(342, 846, 360, 178);
const season = (month: number) => [2, 5, 8, 11].findIndex((m, i, all) => month >= m && month < (all[i + 1] ?? 14)); // -1 winter, 0 spring, 1 summer, 2 autumn, 3 winter

export const posters = () => picture(SIZE, SIZE, (c) => {
  field(c, 0, 0, 1024, 88, '#f7f1e2', (w, h) => {
    const signs = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÜ'].map((s) => s + s.toLowerCase()).concat('ß'), step = w / signs.length;
    signs.forEach((s, i) => { bar(c, i * step + 2, 8, step - 4, h - 16, 4, TILES[(i * 3) % 10]!); bar(c, i * step + 4, 24, step - 8, h - 42, 3, '#fffdf6'); text(c, s, (i + 0.5) * step, h / 2 + 5, 25, INK, step - 9); });
  });
  field(c, 0, 90, 512, 320, '#bfe0ef', (w) => {
    const at = (lon: number, lat: number): [number, number] => [28 + ((lon + 125) / 58) * 440, 58 + ((49.5 - lat) / 25) * 232];
    const usa = '-124.6,48.4 -123,49 -95,49 -89,48 -84,46.5 -82.5,45 -83,42 -79,43 -75,45 -71,45 -69,47.4 -67,45 -70,43.4 -70.5,41.8 -74,40.5 -76,37 -75.6,35.4 -78,34 -81,31.5 -80.2,27 -80.6,25.3 -81.8,26.4 -83,29.4 -85.4,29.8 -89.4,30.2 -90,29.2 -94,29.6 -97.3,27.6 -97.2,26 -99.4,27.4 -101.5,29.8 -103.2,29 -106.5,31.8 -111,31.4 -114.8,32.6 -117.2,32.6 -120.6,34.6 -122.4,37.4 -124.2,40.4';
    c.fillStyle = '#7fb55a'; c.beginPath(); for (const p of usa.split(' ')) c.lineTo(...at(...(p.split(',').map(Number) as [number, number]))); c.closePath(); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 5; c.lineJoin = 'round'; c.stroke(); c.strokeStyle = '#3f6a2c'; c.lineWidth = 1.8; c.stroke();
    text(c, 'The United States of America', w / 2, 27, 30, '#1d3f74', w - 30);
    ([['🗽', -73, 41.4], ['🌵', -111, 34], ['🏔️', -107, 40], ['🌉', -120.5, 38], ['🦬', -101, 45], ['🎷', -90.5, 32.2], ['🌽', -93, 41.5], ['🚀', -82, 29], ['🤠', -99, 31.4], ['🌲', -121, 46.5]] as const).forEach(([icon, lon, lat]) => { const [x, y] = at(lon, lat); text(c, icon, x, y, 28, INK); });
    const [x, y] = at(-77, 38.9); disc(c, x, y, 7, '#fff'); disc(c, x, y, 5, '#d8261f'); c.strokeStyle = '#d8261f'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 14, y + 44); c.stroke(); bar(c, 372, y + 40, 134, 50, 8, '#d8261f'); text(c, 'Washington, D.C.', 439, y + 55, 17, '#fff', 122); text(c, 'We are here!', 439, y + 75, 16, '#ffe9a0', 122);
  });
  field(c, 512, 90, 256, 320, '#fffdf6', (w) => {
    ([['der', '#2f6fc0', ['🐶 Hund', '🌳 Baum', '🍎 Apfel']], ['die', '#d8362c', ['🐱 Katze', '🌞 Sonne', '🦆 Ente']], ['das', '#3c9a50', ['📖 Buch', '🏠 Haus', '🐴 Pferd']]] as const).forEach(([word, color, list], i) => { bar(c, 8, 8 + i * 103, w - 16, 98, 10, color); text(c, word, 52, 58 + i * 103, 42, '#fff'); bar(c, 98, 15 + i * 103, w - 114, 84, 6, '#fffdf6'); list.forEach((s, k) => text(c, s, 106, 30 + i * 103 + k * 27, 20, INK, w - 128, 'left')); });
  });
  field(c, 768, 90, 256, 320, '#fff3c9', (w) => {
    text(c, say('Unsere Regeln', 'Our class rules'), w / 2, 28, 29, '#c8322c', w - 24);
    ([['👂', say('Wir hören zu.', 'We listen.')], ['✋', say('Wir melden uns.', 'We raise our hands.')], ['🤝', say('Wir helfen uns.', 'We help each other.')], ['😊', say('Wir sind freundlich.', 'We are kind.')], ['🧹', say('Wir räumen auf.', 'We tidy up.')]] as const).forEach(([icon, rule], i) => { bar(c, 10, 52 + i * 53, w - 20, 47, 8, '#fffdf6'); text(c, icon, 34, 77 + i * 53, 28, INK); text(c, rule, 58, 77 + i * 53, 20, INK, w - 74, 'left'); });
  });
  field(c, 0, 412, 320, 320, '#fffdf6', () => { for (let i = 0; i < 100; i++) { const x = 5 + (i % 10) * 31, y = 5 + Math.floor(i / 10) * 31; bar(c, x + 1, y + 1, 29, 29, 3, (i + 1) % 10 === 0 ? '#e0402f' : (i + 1) % 5 === 0 ? '#f6cf4a' : i % 2 === Math.floor(i / 10) % 2 ? '#d9e9f8' : '#eef5fc'); text(c, String(i + 1), x + 15.5, y + 17, i === 99 ? 14 : 17, (i + 1) % 10 === 0 ? '#fff' : INK); } });
  field(c, 322, 412, 300, 320, '#e9f4e4', (w) => { text(c, say('Das kleine 1 × 1', 'Times tables'), w / 2, 20, 25, '#24603a', w - 20); for (let i = 0; i < 100; i++) { const a = (i % 10) + 1, b = Math.floor(i / 10) + 1, x = 5 + (a - 1) * 29, y = 38 + (b - 1) * 28; bar(c, x + 1, y + 1, 27, 26, 3, a === b ? '#2f8a50' : a === 1 || b === 1 ? '#bfe0b0' : '#fffdf6'); text(c, String(a * b), x + 14.5, y + 15, a * b > 99 ? 12 : 15, a === b ? '#fff' : INK); } });
  // Today, with the weather outside of the window
  field(c, 624, 412, 400, 320, '#fdf9ec', (w) => {
    const now = new Date(), locale = lang === 'de' ? 'de-DE' : 'en-US', name = (o: Intl.DateTimeFormatOptions) => now.toLocaleDateString(locale, o), s = (season(now.getMonth()) + 4) % 4;
    bar(c, 0, 0, w, 52, 0, '#2f78c8'); text(c, say('Heute ist …', 'Today is …'), w / 2, 28, 32, '#fff', w - 20);
    ([[name({ weekday: 'long' }), '#e0402f', 12, 210], [`${now.getDate()}.`, '#f0a01c', 230, 64], [name({ month: 'long' }), '#3c9a50', 302, 88]] as const).forEach(([word, color, x, wide]) => { bar(c, x, 64, wide, 62, 8, color); bar(c, x + 5, 69, wide - 10, 52, 5, '#fffdf6'); text(c, lang === 'en' ? word.replace('.', '') : word, x + wide / 2, 97, 34, INK, wide - 18); });
    [say('Frühling', 'Spring'), say('Sommer', 'Summer'), say('Herbst', 'Fall'), say('Winter', 'Winter')].forEach((word, i) => { const x = 12 + i * 96; bar(c, x, 140, 88, 76, 8, i === s ? '#ffd84a' : '#ece6d6'); text(c, ['🌷', '🌻', '🍁', '⛄'][i]!, x + 44, 168, 36, INK); text(c, word, x + 44, 203, 17, INK, 80); });
    text(c, say('Das Wetter', 'The weather'), 12, 244, 22, INK, 150, 'left'); ['☀️', '⛅', '🌧️', '❄️', '🌬️'].forEach((icon, i) => { const x = 14 + i * 76; bar(c, x, 260, 68, 52, 8, i ? '#e4eef6' : '#ffd84a'); text(c, icon, x + 34, 288, 32, INK); });
  });
  field(c, 0, 734, 340, 290, '#1f4f8a', (w) => { text(c, 'WORD WALL', w / 2, 24, 28, '#ffe08a', w - 20); ['because', 'friend', 'school', 'always', 'people', 'laugh', 'write', 'their', 'could', 'house', 'night', 'answer'].forEach((word, i) => { const x = 10 + (i % 3) * 109, y = 46 + Math.floor(i / 3) * 60; c.save(); c.translate(x + 51, y + 26); c.rotate(((i * 7) % 5) * 0.012 - 0.024); bar(c, -50, -24, 100, 48, 4, ['#fffdf6', '#fff0b0', '#dff2d6', '#fbdce4'][i % 4]!); text(c, word, 0, 2, 25, INK, 90); c.restore(); }); });
  field(c, 342, 734, 360, 110, '#c8322c', (w, h) => { c.strokeStyle = '#fff'; c.lineWidth = 4; c.strokeRect(8, 8, w - 16, h - 16); text(c, say('Bücherei', 'Library'), w / 2, 44, 46, '#fff', w - 40); text(c, say('Library', 'Bücherei'), w / 2, 84, 25, '#ffe3a0', w - 40); });
  field(c, 704, 734, 320, 290, '#ffe9b0', (w) => {
    text(c, say('Ich bin ein Bücherwurm!', 'I am a bookworm!'), w / 2, 30, 29, '#8a3a14', w - 24);
    c.fillStyle = '#c8322c'; c.beginPath(); c.moveTo(30, 200); c.quadraticCurveTo(95, 176, 160, 204); c.quadraticCurveTo(225, 176, 290, 200); c.lineTo(290, 268); c.quadraticCurveTo(225, 246, 160, 274); c.quadraticCurveTo(95, 246, 30, 268); c.fill();
    c.fillStyle = '#fffdf6'; c.beginPath(); c.moveTo(40, 190); c.quadraticCurveTo(100, 168, 160, 198); c.quadraticCurveTo(220, 168, 280, 190); c.lineTo(280, 252); c.quadraticCurveTo(220, 234, 160, 262); c.quadraticCurveTo(100, 234, 40, 252); c.fill();
    c.strokeStyle = '#b9b2a2'; c.lineWidth = 2; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(54, 204 + i * 12); c.quadraticCurveTo(100, 190 + i * 12, 146, 210 + i * 12); c.moveTo(174, 210 + i * 12); c.quadraticCurveTo(220, 190 + i * 12, 266, 204 + i * 12); c.stroke(); }
    for (const [x, y, r2] of [[112, 206, 15], [120, 184, 17], [138, 166, 18], [160, 152, 19], [176, 130, 21], [178, 98, 29]] as const) { disc(c, x, y, r2, '#4f8f34'); disc(c, x - 2, y - 2, r2 - 3, '#8cc84c'); }
    for (const x of [168, 192]) { disc(c, x, 94, 11, '#222'); disc(c, x, 94, 8.4, '#fff'); disc(c, x + 1, 97, 4, '#222'); } c.strokeStyle = '#222'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(179, 94); c.lineTo(181, 94); c.moveTo(170, 113); c.quadraticCurveTo(180, 122, 191, 112); c.stroke();
  });
  field(c, 342, 846, 360, 178, '#2f8a50', (w, h) => { bar(c, 8, 8, w - 16, h - 16, 10, '#fffdf6'); ['Hallo', 'Hello', 'Bonjour', 'Hola', 'Ciao', 'Merhaba', 'Olá', 'Привіт', '你好'].forEach((word, i) => text(c, word, 66 + (i % 3) * 114, 42 + Math.floor(i / 3) * 47, 28, TILES[(i * 3 + 6) % 10]!, 104)); });
});

export const DRAWINGS = DRAWN;
export const drawn = (i: number): Cell => px((i % 5) * 204, Math.floor(i / 5) * 255, 204, 255);
export const art = () => picture(SIZE, SIZE, (c) => { for (let i = 0; i < DRAWN; i++) drawing(c, i, (i % 5) * 204, Math.floor(i / 5) * 255, 204, 255); });

// ---------------------------------------------------------------- Front of the class

export const board = () => picture(1024, 416, (c) => {
  const g = c.createLinearGradient(0, 0, 1024, 416); g.addColorStop(0, '#3a6a55'); g.addColorStop(1, '#315d4a'); c.fillStyle = g; c.fillRect(0, 0, 1024, 416);
  const r = shuffler(4);
  for (let i = 0; i < 70; i++) { c.save(); c.translate(r() * 1024, r() * 416); c.rotate((r() - 0.5) * 0.7); c.globalAlpha = 0.012 + r() * 0.025; c.fillStyle = '#fff'; c.fillRect(-150, -20, 300, 24 + r() * 26); c.restore(); }
  const chalk = (words: string, x: number, y: number, size: number, color: string, wide: number, align: CanvasTextAlign = 'center') => { for (const [dx, dy, a] of [[0, 0, 0.95], [0.8, 0.5, 0.5]] as const) { c.globalAlpha = a; text(c, words, x + dx, y + dy, size, color, wide, align, false); } c.globalAlpha = 1; };
  const now = new Date(), date = now.toLocaleDateString(lang === 'de' ? 'de-DE' : 'en-US', { weekday: 'long', day: 'numeric', month: 'long' });
  chalk(date, 990, 40, 34, '#f3f1e6', 420, 'right');
  chalk(say('Wort des Tages', 'Word of the day'), 40, 44, 32, '#f6dc8a', 330, 'left');
  c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 1.6; for (const y of [92, 122, 152, 182]) { c.beginPath(); c.moveTo(36, y); c.lineTo(470, y); c.stroke(); }
  chalk(say('der Schmetterling', 'the butterfly'), 48, 138, 62, '#f5f4ee', 410, 'left');
  chalk('🦋', 420, 240, 84, '#fff', 120); chalk('7 · 8 = 56', 60, 250, 46, '#a8dcae', 330, 'left'); chalk('56 : 8 = 7', 60, 312, 46, '#a8dcae', 330, 'left'); chalk('63 : 9 = ?', 60, 374, 46, '#f3b7b0', 330, 'left');
  // A house that can be drawn without lifting the hand
  c.strokeStyle = '#f5f4ee'; c.lineWidth = 4; c.lineJoin = 'round'; c.globalAlpha = 0.85; c.beginPath(); for (const [x, y] of [[560, 370], [700, 370], [560, 240], [700, 240], [630, 165], [560, 240], [560, 370], [700, 240], [700, 370]] as const) c.lineTo(x, y); c.stroke(); c.globalAlpha = 1;
  chalk(say('Ohne Absetzen!', 'In one line!'), 630, 130, 27, '#f6dc8a', 230);
  ([['Aa', '#f5f4ee'], ['Mm', '#f3b7b0'], ['Ss', '#a9d4f3']] as const).forEach(([s, color], i) => chalk(s, 870, 140 + i * 92, 76, color, 200));
});

export const screen = () => picture(1024, 576, (c) => {
  const g = c.createLinearGradient(0, 0, 0, 576); g.addColorStop(0, '#e9f5ff'); g.addColorStop(1, '#fdfaf0'); c.fillStyle = g; c.fillRect(0, 0, 1024, 576);
  bar(c, 0, 0, 1024, 92, 0, '#1d5fa8'); const hour = new Date().getHours(); text(c, hour < 11 ? say('Guten Morgen, 4a!', 'Good morning, 4a!') : say('Hallo, 4a!', 'Hello, 4a!'), 34, 49, 52, '#fff', 620, 'left'); text(c, '☀️ 21 °C', 990, 49, 42, '#fff', 260, 'right');
  text(c, say('Unser Tag', 'Our day'), 36, 130, 36, '#c8322c', 400, 'left');
  ([['🪑', say('Morgenkreis', 'Morning circle')], ['🔢', say('Mathe', 'Maths')], ['🍎', say('Frühstück', 'Snack time')], ['📖', say('Deutsch: Lesezeit', 'German: reading time')], ['🇺🇸', say('Englisch', 'English')], ['🏐', say('Sport', 'Sports')]] as const).forEach(([icon, name], i) => { bar(c, 30, 158 + i * 67, 480, 58, 12, i === 3 ? '#ffe08a' : '#ffffff'); disc(c, 66, 187 + i * 67, 22, TILES[(i * 3) % 10]!); text(c, String(i + 1), 66, 190 + i * 67, 28, '#fff'); text(c, icon, 122, 189 + i * 67, 34, INK); text(c, name, 156, 190 + i * 67, 32, INK, 340, 'left'); });
  bar(c, 548, 116, 446, 440, 20, '#ffffff'); text(c, say('Wie viele Beine haben', 'How many legs do'), 771, 152, 30, INK, 410); text(c, say('3 Spinnen und 2 Katzen?', '3 spiders and 2 cats have?'), 771, 192, 30, INK, 410);
  text(c, '🕷️🕷️🕷️', 771, 268, 74, INK, 400); text(c, '🐱🐱', 771, 362, 74, INK, 400); ['24', '32', '28'].forEach((n, i) => { bar(c, 572 + i * 136, 424, 126, 104, 16, ['#e0402f', '#3c9a50', '#2f78c8'][i]!); text(c, n, 635 + i * 136, 480, 60, '#fff'); });
});

// ---------------------------------------------------------------- Surfaces

/** Grey-beige loop carpet, one square metre */
export const carpet = () => surface(512, (x, y, r) => { const wobble = Math.sin(y * 0.0491) * 1.6 + Math.sin(x * 0.0368 + y * 0.0123) * 1.3, a = Math.sin(((x + wobble) / 8) * Math.PI) * Math.sin(((y + (Math.floor((x + wobble) / 8) % 2) * 4 + wobble) / 8) * Math.PI), h = 0.5 + a * 0.3 + (r() - 0.5) * 0.5; return [h, 0.8 + a * 0.06 + (r() - 0.5) * 0.26]; }, [204, 197, 185]);
/** Painted concrete blocks, 80 x 40 centimetres of wall */
export const blocks = () => surface(512, (x, y, r) => { const row = Math.floor(y / 128), bx = (x + (row % 2) * 128) % 256, by = y % 128, joint = Math.min(1, Math.min(bx, 256 - bx, by, 128 - by) / 5), pore = r() < 0.01 ? 0.5 : 1; return [joint * (0.84 + r() * 0.16) * pore, 0.94 + joint * 0.045 + r() * 0.015 - (pore < 1 ? 0.035 : 0)]; }, [255, 255, 255]);
/** Ribbed red felt of the benches */
export const ribs = () => surface(128, (x, _y, r) => { const h = Math.abs(Math.sin((x / 16) * Math.PI)); return [h, 0.72 + h * 0.3 + (r() - 0.5) * 0.12]; }, [255, 255, 255]);
/** Colour and height picture in one go */
function surface(size: number, at: (x: number, y: number, r: () => number) => [height: number, shade: number], [R, G, B]: [number, number, number]): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const r = shuffler(9), color = new ImageData(size, size), high = new ImageData(size, size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const [h, shade] = at(x, y, r), i = (y * size + x) * 4; color.data.set([R * shade, G * shade, B * shade, 255], i); high.data.set([h * 255, h * 255, h * 255, 255], i); }
  const bump = picture(size, size, (c) => c.putImageData(high, 0, 0)); bump.colorSpace = '';
  return { map: picture(size, size, (c) => c.putImageData(color, 0, 0)), bump };
}
/** Navy rug with light flecks, as in the library */
export const melange = () => picture(1024, 1024, (c) => {
  const r = shuffler(15); c.fillStyle = '#22315a'; c.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 15000; i++) { const x = r() * 1024, y = r() * 1024, near = 0.5 + 0.5 * Math.sin(x * 0.013 + Math.sin(y * 0.021) * 2.2) * Math.cos(y * 0.011); c.globalAlpha = 0.1 + near * 0.42; c.fillStyle = i % 4 ? '#aab6d0' : '#121b38'; c.fillRect(x, y, 2 + r() * 13, 1.6 + r() * 1.6); }
  c.globalAlpha = 1;
});
/** Rug of the morning circle: the seasons with their colours */
export const circle = () => picture(512, 512, (c) => {
  const r = shuffler(25), wedge = (from: number, to: number, r0: number, r1: number, color: string) => { c.fillStyle = color; c.beginPath(); c.arc(256, 256, r1, from, to); c.arc(256, 256, r0, to, from, true); c.fill(); };
  c.fillStyle = '#2e8f8a'; c.fillRect(0, 0, 512, 512);
  ['#8fc93a', '#f6cf3c', '#ea7a2c', '#7ab8e0'].forEach((color, i) => { const a = (i * Math.PI) / 2; wedge(a, a + Math.PI / 2, 92, 205, color); wedge(a, a + Math.PI / 2, 205, 214, '#fdf6e4'); });
  wedge(0, 7, 0, 92, '#fdf6e4'); wedge(0, 7, 0, 82, '#d8503c');
  ['🌷', '🌻', '🍁', '❄️'].forEach((icon, i) => { const a = (i + 0.5) * (Math.PI / 2); c.save(); c.translate(256 + Math.cos(a) * 150, 256 + Math.sin(a) * 150); c.rotate(a + Math.PI / 2); text(c, icon, 0, 0, 66, INK); c.restore(); });
  text(c, '☀️', 256, 258, 96, INK);
  for (let i = 0; i < 9000; i++) { c.globalAlpha = 0.1; c.fillStyle = i % 2 ? '#000' : '#fff'; c.fillRect(r() * 512, r() * 512, 2, 2); }
  c.globalAlpha = 1;
});
/** The ground behind the windows from above, 56 x 64 metres: path, lawn with leaves, the green court with its lines, shade below the trees */
export const garden = (shade: [x: number, z: number, r: number][]) => picture(896, 1024, (c) => {
  const r = shuffler(41);
  c.scale(16, 16); c.fillStyle = '#86a94e'; c.fillRect(0, 0, 56, 64);
  for (let i = 0; i < 9000; i++) { c.globalAlpha = 0.25; c.fillStyle = ['#6f9440', '#9dbb5c', '#7da048', '#b4b85c'][i % 4]!; c.fillRect(r() * 56, r() * 64, 0.1 + r() * 0.5, 0.08 + r() * 0.3); }
  c.globalAlpha = 1; c.fillStyle = '#c4bbab'; c.fillRect(0, 0, 2.2, 64); c.fillStyle = '#b06a50'; c.fillRect(1.9, 0, 0.3, 64);
  c.fillStyle = '#3d9468'; c.fillRect(7.6, 16, 13, 27); c.strokeStyle = '#eef2ea'; c.lineWidth = 0.09; c.strokeRect(8, 16.4, 12.2, 26.2); c.beginPath(); c.moveTo(8, 29.5); c.lineTo(20.2, 29.5); c.moveTo(16.1, 29.5); c.arc(14.1, 29.5, 2, 0, 7); c.stroke(); for (const z of [16.4, 38.2]) c.strokeRect(12, z, 4.2, 4.4);
  for (let i = 0; i < 1500; i++) { c.globalAlpha = 0.85; c.fillStyle = ['#e0a020', '#c8502c', '#f0c040', '#a8702c'][i % 4]!; const [x, z, wide] = shade[i % shade.length]!, a = r() * 7, d = Math.sqrt(r()) * wide * 1.25; c.fillRect(x + Math.cos(a) * d, z + Math.sin(a) * d, 0.09, 0.07); }
  c.globalAlpha = 1;
  for (const [x, z, wide] of shade) for (let i = 0; i < 26; i++) { const a = r() * 7, d = Math.sqrt(r()) * wide * 0.8, g = c.createRadialGradient(x - 2 + Math.cos(a) * d, z - 0.8 + Math.sin(a) * d, 0, x - 2 + Math.cos(a) * d, z - 0.8 + Math.sin(a) * d, wide * 0.36); g.addColorStop(0, 'rgba(18,40,24,.2)'); g.addColorStop(0.7, 'rgba(18,40,24,.14)'); g.addColorStop(1, 'rgba(18,40,24,0)'); c.fillStyle = g; c.fillRect(x - 3 * wide, z - 3 * wide, 6 * wide, 6 * wide); }
});
