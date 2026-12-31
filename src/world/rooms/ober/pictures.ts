import * as THREE from 'three';
import { lang, say } from '../../../i18n';
import { seeded } from '../../../games/questions';
import { picture } from '../../kit';

type C = CanvasRenderingContext2D;
const font = (size: number, weight = 700) => `${weight} ${size}px Andika, "Noto Color Emoji", sans-serif`;
const write = (c: C, text: string, x: number, y: number, size: number, color = '#1f2a35', align: CanvasTextAlign = 'center', weight = 700) => { c.font = font(size, weight); c.fillStyle = color; c.textAlign = align; c.textBaseline = 'middle'; c.fillText(text, x, y); };
/** Makes the letters smaller until the words fit. */
const fit = (c: C, text: string, x: number, y: number, size: number, width: number, color?: string, align?: CanvasTextAlign) => { c.font = font(size); const wide = c.measureText(text).width; write(c, text, x, y, wide > width ? Math.floor((size * width) / wide) : size, color, align); };
const line = (c: C, color: string, width: number, ...points: [number, number][]) => { c.strokeStyle = color; c.lineWidth = width; c.lineCap = c.lineJoin = 'round'; c.beginPath(); points.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y)); c.stroke(); };
const circle = (c: C, x: number, y: number, r: number, fill?: string, stroke?: string, width = 2) => { c.beginPath(); c.arc(x, y, r, 0, 7); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(); } };

// ---------------------------------------------------------------- Periodic table

const SYMBOLS = ('H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba '
  + 'La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Th Pa U Np Pu Am Cm Bk Cf Es Fm Md No Lr Rf Db Sg Bh Hs Mt Ds Rg Cn Nh Fl Mc Lv Ts Og').split(' ');
const NOBLE = [2, 10, 18, 36, 54, 86, 118];
const KINDS: [color: string, de: string, en: string, numbers: number[]][] = [
  ['#e8645a', 'Alkalimetalle', 'Alkali metals', [3, 11, 19, 37, 55, 87]],
  ['#f29a4a', 'Erdalkalimetalle', 'Alkaline earth metals', [4, 12, 20, 38, 56, 88]],
  ['#f6d365', 'Übergangsmetalle', 'Transition metals', [...span(21, 30), ...span(39, 48), ...span(72, 80), ...span(104, 108), 112]],
  ['#9fc6a4', 'Metalle', 'Post-transition metals', [13, 31, 49, 50, 81, 82, 83, 84]],
  ['#5fb7a5', 'Halbmetalle', 'Metalloids', [5, 14, 32, 33, 51, 52]],
  ['#7cc4ee', 'Nichtmetalle', 'Nonmetals', [1, 6, 7, 8, 15, 16, 34]],
  ['#8f9fe8', 'Halogene', 'Halogens', [9, 17, 35, 53, 85]],
  ['#c493df', 'Edelgase', 'Noble gases', [2, 10, 18, 36, 54, 86]],
  ['#f2a6c0', 'Lanthanoide', 'Lanthanides', span(57, 71)],
  ['#d9a58b', 'Actinoide', 'Actinides', span(89, 103)],
  ['#c9ced2', 'Noch wenig erforscht', 'Hardly known yet', [109, 110, 111, 113, 114, 115, 116, 117, 118]],
];
function span(from: number, to: number): number[] { return Array.from({ length: to - from + 1 }, (_, i) => from + i); }
/** Column (group) 1 to 18 and row; the lanthanides and actinides stand below. */
export function placeOf(z: number): [group: number, row: number] {
  if (z >= 57 && z <= 71) return [z - 57 + 3, 8.35];
  if (z >= 89 && z <= 103) return [z - 89 + 3, 9.35];
  const period = NOBLE.findIndex((last) => z <= last) + 1, first = period === 1 ? 1 : NOBLE[period - 2]! + 1, last = NOBLE[period - 1]!, fromLeft = z - first + 1;
  return [fromLeft <= (period === 1 ? 1 : 2) ? fromLeft : 18 - (last - z), period];
}
export const periodicTable = () => picture(1024, 640, (c) => {
  c.fillStyle = '#fbfaf4'; c.fillRect(0, 0, 1024, 640);
  fit(c, say('Periodensystem der Elemente', 'Periodic table of the elements'), 470, 33, 34, 620, '#23303c');
  const W = 54, H = 53, X = 26, Y = 70, at = (group: number, row: number): [number, number] => [X + (group - 1) * W, Y + (row - 1) * H];
  SYMBOLS.forEach((symbol, i) => {
    const z = i + 1, [x, y] = at(...placeOf(z)), kind = KINDS.find((k) => k[3].includes(z))!;
    c.fillStyle = kind[0]; c.fillRect(x + 1, y + 1, W - 2, H - 2);
    write(c, String(z), x + 5, y + 11, 13, '#23303c', 'left', 400); write(c, symbol, x + W / 2, y + 33, 26, '#14202a');
  });
  for (const [row, label] of [[6, '57–71'], [7, '89–103']] as const) { const [x, y] = at(3, row); c.fillStyle = KINDS[row + 2]![0]; c.fillRect(x + 1, y + 1, W - 2, H - 2); write(c, label, x + W / 2, y + H / 2, 13); }
  for (let g = 1; g <= 18; g++) { const row = g === 1 || g === 18 ? 1 : g === 2 || g > 12 ? 2 : 4, [x, y] = at(g, row); write(c, String(g), x + W / 2, y - 9, 13, '#6b7780'); }
  for (let p = 1; p <= 7; p++) write(c, String(p), 14, at(1, p)[1] + H / 2, 15, '#6b7780');
  KINDS.forEach(([color, de, en], i) => { const x = 206 + Math.floor(i / 3) * 0 + (i % 2) * 238, y = 62 + Math.floor(i / 2) * 24; c.fillStyle = color; c.fillRect(x, y, 19, 19); write(c, lang === 'de' ? de : en, x + 27, y + 10, 17, '#23303c', 'left', 400); });
});

// ---------------------------------------------------------------- Boards

/** Interactive display: citric acid, as in the chemistry lessons here. With baking soda it fizzes. */
export const display = () => picture(1024, 576, (c) => {
  c.fillStyle = '#fdfefc'; c.fillRect(0, 0, 1024, 576);
  const ink = '#1c2530', pink = '#cf4d8b';
  write(c, say('Zitronensäure', 'Citric acid'), 40, 48, 34, '#2563a8', 'left');
  write(c, say('Skelettformel:', 'Skeletal formula:'), 984, 48, 30, pink, 'right');
  const y = (k: number) => 235 - (k % 2) * 48, x = (k: number) => 300 + k * 92; // HO-C(=O)-CH2-C(OH)(COOH)-CH2-C(=O)-OH
  line(c, ink, 5, [x(0) - 48, y(0) - 2], [x(1) - 20, y(1)], [x(1) + 72, y(0)], [x(2) + 72, y(1)], [x(3) + 72, y(0)], [x(4) + 72, y(1)], [x(4) + 140, y(0) - 2]);
  const left = x(1) - 20, mid = x(2) + 72, right = x(4) + 72;
  for (const p of [left, right]) { line(c, ink, 5, [p - 6, y(1)], [p - 6, y(1) - 58]); line(c, ink, 5, [p + 6, y(1)], [p + 6, y(1) - 58]); write(c, 'O', p, y(1) - 84, 38, ink); }
  write(c, 'HO', x(0) - 82, y(0) + 14, 38, ink); write(c, 'OH', x(4) + 172, y(0) + 14, 38, ink);
  line(c, ink, 5, [mid, y(1)], [mid - 34, y(1) - 58]); write(c, 'HO', mid - 58, y(1) - 80, 38, ink);
  line(c, ink, 5, [mid, y(1)], [mid, y(1) + 74]); // the acid group in the middle
  line(c, ink, 5, [mid, y(1) + 74], [mid - 52, y(1) + 104]); write(c, 'HO', mid - 84, y(1) + 116, 38, ink);
  line(c, ink, 5, [mid - 3, y(1) + 79], [mid + 47, y(1) + 109]); line(c, ink, 5, [mid + 4, y(1) + 69], [mid + 53, y(1) + 98]); write(c, 'O', mid + 74, y(1) + 118, 38, ink);
  write(c, say('Halbstrukturformel:', 'Condensed formula:'), 40, 385, 28, pink, 'left');
  write(c, 'HOOC–CH₂–C(OH)(COOH)–CH₂–COOH', 512, 436, 37, ink);
  c.fillStyle = '#eaf4ea'; c.beginPath(); c.roundRect(28, 482, 968, 72, 14); c.fill();
  write(c, 'C₆H₈O₇ + 3 NaHCO₃ → Na₃C₆H₅O₇ + 3 CO₂↑ + 3 H₂O', 512, 518, 34, '#256b3c');
});

/** Whiteboard of the maths corner. Everything on it is right. */
export const whiteboard = () => picture(1024, 512, (c) => {
  c.fillStyle = '#fcfdfd'; c.fillRect(0, 0, 1024, 512);
  const blue = '#1f55a5', red = '#c8372d', green = '#2b7a47', black = '#222b33', u = 62, ox = 110, oy = 336, X = (v: number) => ox + v * u, Y = (v: number) => oy - v * u, f = (v: number) => v * v - 4 * v + 3;
  c.fillStyle = 'rgba(43,122,71,.2)'; c.beginPath(); c.moveTo(X(1), Y(0)); for (let v = 1; v <= 3.001; v += 0.05) c.lineTo(X(v), Y(f(v))); c.fill();
  for (let i = 0; i <= 5; i++) line(c, '#d5dde2', 1.5, [X(i), Y(4.4)], [X(i), Y(-1.8)]);
  for (let i = -1; i <= 4; i++) line(c, '#d5dde2', 1.5, [X(-0.6), Y(i)], [X(5.5), Y(i)]);
  line(c, black, 4, [X(-0.7), Y(0)], [X(5.7), Y(0)], [X(5.5), Y(0.14)]); line(c, black, 4, [X(5.7), Y(0)], [X(5.5), Y(-0.14)]);
  line(c, black, 4, [X(0), Y(-1.9)], [X(0), Y(4.7)], [X(-0.14), Y(4.5)]); line(c, black, 4, [X(0), Y(4.7)], [X(0.14), Y(4.5)]);
  for (let i = 1; i <= 5; i++) { write(c, String(i), X(i) + (i === 1 ? -14 : 14), Y(-0.3), 21, black); if (i < 4) write(c, String(i), X(-0.28), Y(i), 21, black); }
  line(c, blue, 6, ...Array.from({ length: 45 }, (_, i): [number, number] => { const v = -0.3 + i * 0.1045; return [X(v), Y(f(v))]; }).filter(([, y]) => y > 36));
  for (const [v, w] of [[1, 0], [3, 0], [2, -1]] as const) circle(c, X(v), Y(w), 8, red);
  write(c, 'S', X(2), Y(-1.42), 26, red); write(c, 'x', X(5.75), Y(-0.36), 26, black); write(c, 'y', X(0.3), Y(4.65), 26, black);
  const T = 520, tail = lang === 'de' ? 'S(2 | −1)' : 'S(2, −1)';
  write(c, 'f(x) = x² − 4x + 3', T, 60, 42, blue, 'left'); write(c, '= (x − 1)(x − 3)', T + 78, 116, 42, blue, 'left'); fit(c, `= (x − 2)² − 1  →  ${tail}`, T + 78, 172, 35, 390, blue, 'left');
  write(c, 'f ′(x) = 2x − 4', T, 240, 38, black, 'left');
  write(c, '∫', T + 12, 325, 76, green, 'left', 400); write(c, '3', T + 58, 290, 23, green, 'left'); write(c, '1', T + 46, 366, 23, green, 'left'); write(c, 'f(x) dx = −', T + 84, 328, 38, green, 'left');
  const e = T + 84 + 208; write(c, '4', e + 22, 305, 32, green); line(c, green, 3.5, [e + 6, 328], [e + 38, 328]); write(c, '3', e + 22, 353, 32, green);
  fit(c, say('Hausaufgabe: S. 42, Nr. 3 a–d 😉', 'Homework: p. 42, no. 3 a–d 😉'), T, 456, 32, 470, red, 'left');
});

// ---------------------------------------------------------------- Europe

/** Outlines from Natural Earth (public domain), see credits.json. Every pair of letters is one step along the border. */
export type Outlines = Record<string, string[]>;
const STEPS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', SPEAK_GERMAN = ['DEU', 'AUT', 'CHE', 'LIE', 'LUX', 'BEL'];
const NAMES: [name: string, x: number, y: number, size: number][] = [
  ['Deutschland|Germany', 420, 418, 24], ['Österreich|Austria', 494, 517, 17], ['Schweiz|Switz.', 377, 540, 14], ['Frankreich|France', 262, 520, 26], ['Spanien|Spain', 122, 676, 26], ['Italien|Italy', 444, 612, 19], ['Polen|Poland', 584, 386, 25],
  ['Schweden|Sweden', 484, 166, 20], ['Norwegen|Norway', 408, 196, 17], ['Finnland|Finland', 640, 84, 21], ['Ukraine|Ukraine', 800, 434, 27], ['Rumänien|Romania', 704, 545, 21], ['Türkei|Turkey', 890, 700, 27], ['Griechenl.|Greece', 668, 716, 15],
  ['Irland|Ireland', 119, 300, 17], ['Belarus|Belarus', 722, 328, 20], ['Ungarn|Hungary', 592, 522, 17], ['Tschechien|Czechia', 516, 453, 15], ['Bulgarien|Bulgaria', 720, 632, 17], ['Russland|Russia', 860, 215, 28], ['Portugal|Portugal', 28, 662, 13],
];
export const europe = (outlines: Outlines) => picture(1024, 840, (c) => {
  c.fillStyle = '#a9d3e6'; c.fillRect(0, 0, 1024, 840);
  c.save(); c.translate(12, 60);
  const colors = ['#f1e3b3', '#e7d3a6', '#d9dfb0', '#f0d6c0', '#dcd6c8'], shapes = Object.entries(outlines).map(([code, rings]) => {
    const path = new Path2D();
    for (const ring of rings) {
      const [x0, y0, steps] = ring.split(','); let x = Number(x0), y = Number(y0);
      path.moveTo(x, y);
      for (let i = 0; i < steps!.length; i += 2) path.lineTo((x += STEPS.indexOf(steps![i]!) - 32), (y += STEPS.indexOf(steps![i + 1]!) - 32));
      path.closePath();
    }
    return { code, path };
  });
  c.strokeStyle = '#8fc3dc'; c.lineWidth = 9; c.lineJoin = 'round'; for (const { path } of shapes) c.stroke(path); // shallow water
  shapes.forEach(({ code, path }, i) => { c.fillStyle = { DEU: '#f4b52e', AUT: '#ee7b3a', CHE: '#e2503f', LIE: '#b33a5b', LUX: '#b8487f', BEL: '#e9b08a' }[code] ?? colors[(i * 7) % 5]!; c.fill(path); c.strokeStyle = SPEAK_GERMAN.includes(code) ? '#7c4a1c' : '#a08f70'; c.lineWidth = 1.4; c.stroke(path); });
  c.shadowColor = 'rgba(255,255,255,.9)'; c.shadowBlur = 5;
  for (const [name, x, y, size] of NAMES) write(c, name.split('|')[lang === 'de' ? 0 : 1]!, x, y, size, '#3a2f22');
  write(c, 'GB', 236, 352, 20, '#3a2f22');
  c.shadowBlur = 0;
  for (const [name, x, y] of [['Berlin', 480, 375], ['Wien|Vienna', 534, 496], ['Bern', 364, 527]] as const) { circle(c, x, y, 5, '#c0251d', '#fff'); if (name !== 'Bern') write(c, name.split('|').at(lang === 'de' ? 0 : -1)!, x + 9, y - 9, 15, '#8c1c16', 'left'); }
  c.restore();
  c.fillStyle = '#17405f'; c.fillRect(0, 0, 1024, 62); fit(c, say('Europa – wo man Deutsch spricht', 'Europe – where people speak German'), 512, 32, 38, 960, '#fff');
  c.strokeStyle = '#fbf6e6'; c.lineWidth = 10; c.strokeRect(5, 5, 1014, 830);
});

// ---------------------------------------------------------------- Posters, all on one picture

export const POSTERS = {
  h1: [0, 0, 200, 250], h2: [200, 0, 200, 250], h3: [400, 0, 200, 250], water: [600, 0, 212, 250], faust: [0, 250, 330, 430], hamlet: [330, 250, 300, 430], safety: [630, 250, 394, 210], exit: [630, 460, 260, 110], aid: [890, 460, 134, 110],
  ghs1: [812, 0, 106, 106], ghs2: [918, 0, 106, 106], ghs3: [812, 106, 106, 106], ghs4: [918, 106, 106, 106], fume: [630, 570, 394, 54], pi: [0, 990, 1024, 34], stars: [0, 680, 512, 310], shape: [512, 680, 256, 310], club: [768, 624, 256, 366], label: [812, 212, 212, 38],
} satisfies Record<string, [number, number, number, number]>;
export type Poster = keyof typeof POSTERS;
/** Flat rectangle that shows one poster */
export function posterShape(name: Poster, w: number, h: number): THREE.PlaneGeometry {
  const [x, y, pw, ph] = POSTERS[name], geometry = new THREE.PlaneGeometry(w, h), uv = geometry.attributes.uv!;
  for (let i = 0; i < 4; i++) uv.setXY(i, (x + 1 + uv.getX(i) * (pw - 2)) / 1024, 1 - (y + 1 + (1 - uv.getY(i)) * (ph - 2)) / 1024);
  return geometry;
}
const PI = '3,14159265358979323846264338327950288419716939937510582097494459230781640628620899862803482534211706';
export const posters = () => picture(1024, 1024, (c) => {
  const on = (name: Poster, base: string, draw: (w: number, h: number) => void) => { const [x, y, w, h] = POSTERS[name]; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.translate(x, y); c.fillStyle = base; c.fillRect(0, 0, w, h); draw(w, h); c.restore(); };
  // Hydrogen, as it hangs next to the board here
  const caption = (de: string, en: string, w: number, y: number) => { if (lang === 'de') { c.font = font(15); const a = c.measureText('das ').width, b = c.measureText(de).width, x = (w - a - b) / 2; write(c, 'das', x, y, 15, '#2f9a56', 'left'); write(c, de, x + a, y, 15, '#23303c', 'left'); } else fit(c, en, w / 2, y, 15, w - 14, '#23303c'); };
  const cloud = (x: number, y: number, r: number) => { for (const [k, a] of [[1, 0.13], [0.62, 0.22], [0.34, 0.4]] as const) { c.globalAlpha = a; circle(c, x, y, r * k, '#4a6b80'); } c.globalAlpha = 1; };
  on('h1', '#fffefa', (w) => { write(c, 'H•', w / 2, 52, 60); caption('Wasserstoffatom', 'hydrogen atom', w, 100); cloud(w / 2, 180, 52); circle(c, w / 2, 180, 52, undefined, '#9aa7b0', 1.5); circle(c, w / 2, 180, 7, '#d23b2f'); circle(c, w / 2 + 38, 146, 5, '#2563a8'); });
  on('h2', '#fffefa', (w) => { write(c, 'H–H', w / 2, 52, 60); caption('Wasserstoffmolekül', 'hydrogen molecule', w, 100); for (const s of [-1, 1]) { cloud(w / 2 + s * 30, 180, 50); circle(c, w / 2 + s * 30, 180, 50, undefined, '#9aa7b0', 1.5); circle(c, w / 2 + s * 30, 180, 7, '#d23b2f'); circle(c, w / 2, 180 + s * 12, 5, '#2563a8'); } });
  on('h3', '#fffefa', (w) => { write(c, 'H⁺', w / 2, 52, 60); caption('Wasserstoff-Ion', 'hydrogen ion', w, 100); c.setLineDash([5, 6]); circle(c, w / 2, 180, 52, undefined, '#b6c0c7', 2); c.setLineDash([]); circle(c, w / 2, 180, 12, '#d23b2f'); write(c, '+', w / 2, 179, 20, '#fff'); });
  on('water', '#fffefa', (w) => { write(c, 'H₂O', w / 2, 52, 60); caption('Wassermolekül', 'water molecule', w, 100); circle(c, w / 2 - 41, 210, 24, '#f3f3f0', '#aab3b8'); circle(c, w / 2 + 41, 210, 24, '#f3f3f0', '#aab3b8'); circle(c, w / 2, 176, 38, '#d8433a'); write(c, '104,5°'.replace(',', lang === 'de' ? ',' : '.'), w / 2, 234, 15, '#55616a'); });
  on('faust', '#1d2338', (w) => {
    const glow = c.createRadialGradient(w / 2, 150, 8, w / 2, 150, 170); glow.addColorStop(0, '#ffd98a'); glow.addColorStop(0.35, '#b8682f'); glow.addColorStop(1, 'rgba(29,35,56,0)'); c.fillStyle = glow; c.fillRect(0, 0, w, 330);
    c.fillStyle = '#11141f'; c.beginPath(); c.moveTo(w / 2 - 16, 62); c.lineTo(w / 2 + 16, 62); c.lineTo(w / 2 + 16, 128); c.lineTo(w / 2 + 74, 232); c.quadraticCurveTo(w / 2 + 80, 250, w / 2 + 60, 252); c.lineTo(w / 2 - 60, 252); c.quadraticCurveTo(w / 2 - 80, 250, w / 2 - 74, 232); c.lineTo(w / 2 - 16, 128); c.fill();
    c.fillStyle = '#f0b323'; c.beginPath(); c.moveTo(w / 2 - 44, 192); c.quadraticCurveTo(w / 2, 178, w / 2 + 44, 192); c.lineTo(w / 2 + 66, 234); c.quadraticCurveTo(w / 2 + 68, 243, w / 2 + 56, 244); c.lineTo(w / 2 - 56, 244); c.quadraticCurveTo(w / 2 - 68, 243, w / 2 - 66, 234); c.fill();
    circle(c, w / 2 - 12, 214, 7, '#ffe6a3'); circle(c, w / 2 + 18, 226, 5, '#ffe6a3'); circle(c, w / 2 + 8, 160, 5, '#ffe6a3'); circle(c, w / 2 - 4, 96, 4, '#ffe6a3');
    write(c, 'FAUST', w / 2, 300, 62, '#ffe6a3'); write(c, '„Da steh ich nun, ich armer Tor!', w / 2, 350, 18, '#e9e4d6', 'center', 400); write(c, 'Und bin so klug als wie zuvor.“', w / 2, 374, 18, '#e9e4d6', 'center', 400); write(c, 'Johann Wolfgang von Goethe', w / 2, 406, 16, '#f0b323');
  });
  on('hamlet', '#7c1420', (w) => { c.fillStyle = '#f5ecd8'; c.fillRect(14, 14, w - 28, 402); write(c, 'DRAMA CLUB', w / 2, 46, 26, '#7c1420'); write(c, 'HAMLET', w / 2, 96, 58, '#1d1a1a'); circle(c, w / 2, 220, 88, '#1d2338'); circle(c, w / 2 + 36, 184, 24, '#f7e8b0'); c.fillStyle = '#e9e0cc'; c.beginPath(); c.ellipse(w / 2 - 8, 224, 40, 44, 0, 0, 7); c.fill(); c.fillRect(w / 2 - 32, 246, 48, 34); circle(c, w / 2 - 24, 226, 12, '#1d1a1a'); circle(c, w / 2 + 8, 226, 12, '#1d1a1a'); c.fillStyle = '#1d1a1a'; c.beginPath(); c.moveTo(w / 2 - 8, 240); c.lineTo(w / 2 - 14, 254); c.lineTo(w / 2 - 2, 254); c.fill(); for (let i = 0; i < 5; i++) c.fillRect(w / 2 - 28 + i * 10, 264, 2, 14); write(c, '“To be, or not to be,', w / 2, 336, 22, '#1d1a1a'); write(c, 'that is the question.”', w / 2, 362, 22, '#1d1a1a'); write(c, 'William Shakespeare', w / 2, 396, 16, '#7c1420'); });
  on('safety', '#1f5fae', (w) => { fit(c, say('Im Labor immer:', 'Always in the lab:'), w / 2, 30, 28, w - 30, '#fff'); [['🥽', 'Schutzbrille', 'Goggles'], ['🥼', 'Kittel', 'Lab coat'], ['🧤', 'Handschuhe', 'Gloves']].forEach(([icon, de, en], i) => { const x = 68 + i * 129; circle(c, x, 112, 52, '#fff'); write(c, icon!, x, 116, 58); write(c, lang === 'de' ? de! : en!, x, 186, 20, '#fff'); }); });
  on('exit', '#178a4c', (_w, h) => { circle(c, 66, 26, 10, '#fff'); line(c, '#fff', 13, [62, 44], [52, 66], [70, 78], [62, 98]); line(c, '#fff', 11, [52, 66], [38, 84], [22, 82]); line(c, '#fff', 9, [60, 46], [82, 56], [94, 48]); line(c, '#fff', 9, [60, 46], [42, 50], [34, 62]); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(236, h / 2); c.lineTo(196, 24); c.lineTo(196, 44); c.lineTo(126, 44); c.lineTo(126, 66); c.lineTo(196, 66); c.lineTo(196, 86); c.fill(); });
  on('aid', '#178a4c', (w, h) => { c.fillStyle = '#fff'; c.fillRect(w / 2 - 11, 18, 22, h - 36); c.fillRect(w / 2 - 37, h / 2 - 11, 74, 22); });
  const ghs = (name: Poster, draw: () => void) => on(name, '#e8ebe6', (w) => { c.save(); c.translate(w / 2, w / 2); c.rotate(Math.PI / 4); c.fillStyle = '#fff'; c.strokeStyle = '#d2222a'; c.lineWidth = 7; c.fillRect(-31, -31, 62, 62); c.strokeRect(-31, -31, 62, 62); c.restore(); c.fillStyle = '#16191c'; draw(); });
  ghs('ghs1', () => { c.beginPath(); c.moveTo(54, 24); c.bezierCurveTo(52, 40, 74, 46, 68, 66); c.bezierCurveTo(66, 74, 40, 74, 38, 64); c.bezierCurveTo(36, 54, 46, 54, 45, 42); c.bezierCurveTo(50, 44, 52, 34, 54, 24); c.fill(); c.fillRect(36, 77, 34, 4); });
  ghs('ghs2', () => { c.fillRect(47, 26, 12, 34); circle(c, 53, 74, 7, '#16191c'); });
  ghs('ghs3', () => { circle(c, 53, 45, 15, '#16191c'); c.fillRect(44, 54, 18, 12); circle(c, 47, 46, 4, '#fff'); circle(c, 59, 46, 4, '#fff'); line(c, '#16191c', 5, [36, 66], [70, 80]); line(c, '#16191c', 5, [70, 66], [36, 80]); });
  ghs('ghs4', () => { line(c, '#16191c', 7, [28, 40], [50, 50]); line(c, '#16191c', 7, [78, 40], [58, 50]); c.fillRect(24, 66, 26, 6); line(c, '#16191c', 7, [56, 70], [82, 72]); circle(c, 46, 58, 3, '#16191c'); circle(c, 60, 60, 3, '#16191c'); });
  on('fume', '#f4c51d', (w, h) => fit(c, say('Abzug: Scheibe beim Arbeiten unten lassen', 'Fume hood: keep the sash low'), w / 2, h / 2, 26, w - 20, '#1b1b1b'));
  on('label', '#ffffff', (w, h) => fit(c, say('Chemikalien', 'Chemicals'), w / 2, h / 2, 26, w - 16, '#1b1b1b'));
  on('pi', '#c8402f', (_w, h) => { const digits = lang === 'de' ? PI : PI.replace(',', '.'); c.font = font(23); let x = 40; write(c, 'π =', 22, h / 2, 24, '#ffd451'); x = 48; for (const [i, d] of [...digits].entries()) { const wide = i === 1 ? 8 : 13.2; if (x + wide > 1016) break; write(c, d, x + wide / 2, h / 2 + 1, 23, i % 2 ? '#fff' : '#ffe9c9'); x += wide; } });
  on('stars', '#0d1b3a', (w, h) => { // stage scenery: castle by moonlight
    const sky = c.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#0d1b3a'); sky.addColorStop(0.75, '#3d5488'); sky.addColorStop(1, '#8a7fa6'); c.fillStyle = sky; c.fillRect(0, 0, w, h);
    const r = seeded(5); for (let i = 0; i < 90; i++) { c.globalAlpha = 0.4 + r() * 0.6; circle(c, r() * w, r() * 190, 0.7 + r() * 1.3, '#fff'); } c.globalAlpha = 1;
    circle(c, 398, 72, 46, 'rgba(255,240,190,.25)'); circle(c, 398, 72, 34, '#fdf0c0'); circle(c, 388, 64, 6, '#ecdca4'); circle(c, 408, 84, 8, '#ecdca4');
    c.fillStyle = '#1a2036'; c.beginPath(); c.moveTo(0, h); c.lineTo(0, 236); for (const [x, y] of [[40, 226], [90, 206], [150, 196], [230, 214], [300, 236], [400, 226], [512, 252]] as const) c.lineTo(x, y); c.lineTo(w, h); c.fill();
    const tower = (x: number, y: number, tw: number, roof: boolean) => { c.fillStyle = '#232b47'; c.fillRect(x, y, tw, 230 - y); for (let i = 0; i < 4; i++) if (i % 2 === 0 || roof) c.fillRect(x + (i * tw) / 3.5, y - 9, tw / 5, 10); if (roof) { c.beginPath(); c.moveTo(x - 6, y); c.lineTo(x + tw / 2, y - 56); c.lineTo(x + tw + 6, y); c.fill(); } c.fillStyle = '#ffd36b'; c.fillRect(x + tw / 2 - 4, y + 22, 8, 14); };
    tower(70, 126, 40, true); tower(108, 158, 84, false); tower(190, 96, 46, true); tower(236, 150, 60, false); c.fillStyle = '#ffd36b'; c.fillRect(140, 186, 8, 14); c.fillRect(262, 178, 8, 14);
    c.fillStyle = '#10142400'; for (let i = 0; i < 5; i++) { c.globalAlpha = 0.16; c.fillStyle = '#dfe6ff'; c.beginPath(); c.ellipse(60 + i * 110, 270 + (i % 2) * 14, 120, 12, 0, 0, 7); c.fill(); } c.globalAlpha = 1; });
  on('shape', '#fffefa', (w) => { // Pythagoras
    const k = 21, x = 92, y = 188; const sq = (p: [number, number][], color: string, text: string) => { c.beginPath(); p.forEach(([a, b], i) => c[i ? 'lineTo' : 'moveTo'](a, b)); c.closePath(); c.fillStyle = color; c.fill(); c.strokeStyle = '#23303c'; c.lineWidth = 2.5; c.stroke(); write(c, text, p.reduce((s, q) => s + q[0] / 4, 0), p.reduce((s, q) => s + q[1] / 4, 0), 27); };
    sq([[x, y], [x + 4 * k, y], [x + 4 * k, y + 4 * k], [x, y + 4 * k]], '#7cc4ee', 'a²'); sq([[x, y], [x, y - 3 * k], [x - 3 * k, y - 3 * k], [x - 3 * k, y]], '#f6d365', 'b²'); sq([[x + 4 * k, y], [x, y - 3 * k], [x + 3 * k, y - 7 * k], [x + 7 * k, y - 4 * k]], '#e8867c', 'c²'); write(c, 'a² + b² = c²', w / 2, 290, 30, '#c8402f'); });
  on('club', '#f0b323', (w) => { c.fillStyle = '#1d5fa8'; c.fillRect(0, 0, w, 74); write(c, say('AG FORSCHEN', 'SCIENCE CLUB'), w / 2, 38, 30, '#fff'); write(c, '🚀', w / 2, 158, 110); fit(c, say('Rakete aus Backpulver', 'Baking soda rocket'), w / 2, 250, 25, w - 24, '#23303c'); fit(c, say('Mittwoch, 14:30 Uhr', 'Wednesday, 2:30 pm'), w / 2, 288, 23, w - 24, '#23303c'); fit(c, say('Alle können mitmachen!', 'Everybody can join in!'), w / 2, 334, 21, w - 24, '#a3271b'); });
});

