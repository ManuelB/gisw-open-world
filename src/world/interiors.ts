import * as THREE from 'three';
import { lang, t } from '../i18n';
import { STATIONS, type Level } from '../games/stations';
import { seeded } from '../games/questions';
import { Builder, floating, paint, picture, textured, tiled, type Zone } from './kit';

const S = 0, E = Math.PI / 2, W = -Math.PI / 2;
const WOOD = '#d9ad72', WOOD_DARK = '#b98749', FRAME = '#1e2327';

interface Shell { w: number; d: number; h: number; floor: THREE.Material; wall: THREE.Material | string; trim: string }
/** Room with four walls and a ceiling. Its door is in the middle of the south wall. */
function shell(b: Builder, { w, d, h, floor, wall, trim }: Shell): void {
  const material = typeof wall === 'string' ? paint(wall) : wall;
  b.rug(w, d, 0, 0, floor).position.y = 0;
  b.panel(w, h, 0, h / 2, -d / 2, S, material); b.panel(w, h, 0, h / 2, d / 2, Math.PI, material);
  b.panel(d, h, -w / 2, h / 2, 0, E, material); b.panel(d, h, w / 2, h / 2, 0, W, material);
  const ceiling = b.panel(w, d, 0, h, 0, 0, new THREE.MeshBasicMaterial({ color: '#dedbd2' }));
  ceiling.rotation.set(Math.PI / 2, 0, 0);
  for (const [bw, bd, x, z] of [[w, 0.04, 0, -d / 2], [w, 0.04, 0, d / 2], [0.04, d, -w / 2, 0], [0.04, d, w / 2, 0]] as const) b.box(bw, 0.12, bd, x, 0, z, trim, false);
  // Lamps
  for (let x = -w / 2 + 2; x < w / 2 - 1; x += 3.4) for (let z = -d / 2 + 2; z < d / 2 - 1; z += 3.4) b.box(1.5, 0.05, 0.32, x, h - 0.06, z, paint('#ffffff', { emissive: '#ffffff' }), false);
  // Way out
  b.box(1.9, 2.45, 0.08, 0, 0, d / 2 - 0.04, '#8d6a42'); b.box(0.78, 2.2, 0.1, -0.42, 0.06, d / 2 - 0.06, '#a9d3dc'); b.box(0.78, 2.2, 0.1, 0.42, 0.06, d / 2 - 0.06, '#a9d3dc');
  const label = floating(t('leave'), 0.34, { background: '#2f7a4d' });
  label.position.set(0, 2.8, d / 2 - 0.95);
  b.group.add(label);
}
/** Window with black frames and the autumn trees behind it */
let view: THREE.Material | null = null;
function windows(b: Builder, w: number, h: number, x: number, y: number, z: number, yaw: number, panes: number): void {
  view ??= new THREE.MeshBasicMaterial({ map: picture(512, 256, (c) => {
    const sky = c.createLinearGradient(0, 0, 0, 256); sky.addColorStop(0, '#a9d3ee'); sky.addColorStop(0.7, '#e6f1f2'); c.fillStyle = sky; c.fillRect(0, 0, 512, 256);
    const r = seeded(7);
    for (let i = 0; i < 210; i++) { c.fillStyle = ['#e2b32a', '#c65a2c', '#6d8f3b', '#4f7a35', '#8fa540'][i % 5]!; c.globalAlpha = 0.75; c.beginPath(); c.arc(r() * 512, 110 + r() * 110, 12 + r() * 26, 0, 7); c.fill(); }
    c.globalAlpha = 1; c.fillStyle = '#86a552'; c.fillRect(0, 214, 512, 42);
  }) });
  const nx = Math.sin(yaw), nz = Math.cos(yaw), tx = Math.cos(yaw), tz = -Math.sin(yaw);
  b.panel(w, h, x + nx * 0.02, y, z + nz * 0.02, yaw, view);
  const bar = (bw: number, bh: number, along: number, up: number) => { b.box(bw, bh, 0.08, x + nx * 0.05 + tx * along, y + up - bh / 2, z + nz * 0.05 + tz * along, FRAME, false).rotation.y = yaw; };
  for (let i = 0; i <= panes; i++) bar(0.07, h, -w / 2 + (w * i) / panes, 0);
  bar(w, 0.07, 0, h / 2); bar(w, 0.07, 0, -h / 2); bar(w, 0.05, 0, h * 0.18);
}
const speckled = (base: string, dots: string[], repeat: number) => textured(tiled(picture(256, 256, (c) => {
  c.fillStyle = base; c.fillRect(0, 0, 256, 256);
  const r = seeded(3);
  for (let i = 0; i < 900; i++) { c.fillStyle = dots[i % dots.length]!; c.globalAlpha = 0.35; c.fillRect(r() * 256, r() * 256, 2, 2); }
}), repeat, repeat));

let books: THREE.Material | null = null;
function bookcase(b: Builder, w: number, h: number, x: number, z: number, yaw: number): void {
  books ??= textured(picture(512, 512, (c) => {
    c.fillStyle = '#7d5a34'; c.fillRect(0, 0, 512, 512);
    const r = seeded(11), colors = ['#b03a2e', '#2e6da4', '#e2b93b', '#3b7d4f', '#f0ece0', '#7a4b8c', '#d87a2c', '#31434f', '#5fa8b0'];
    for (let row = 0; row < 5; row++) {
      for (let px = 6; px < 500;) { const bw = 7 + r() * 13, bh = 62 + r() * 26; c.fillStyle = colors[Math.floor(r() * colors.length)]!; c.fillRect(px, row * 102 + 94 - bh, bw - 1, bh); px += r() < 0.04 ? 34 : bw; }
      c.fillStyle = WOOD; c.fillRect(0, row * 102 + 94, 512, 9);
    }
  }));
  const across = Math.abs(Math.sin(yaw)) > 0.5, d = 0.36;
  b.solid(across ? d : w, h, across ? w : d, x, 0, z, WOOD);
  b.panel(w - 0.1, h - 0.12, x + Math.sin(yaw) * (d / 2 + 0.005), h / 2, z + Math.cos(yaw) * (d / 2 + 0.005), yaw, books);
}
/** `s`: height of the seat */
function chair(b: Builder, x: number, z: number, yaw: number, s: number, color: string): void {
  const g = new THREE.Group(), k = s / 0.45;
  const part = (w: number, h: number, d: number, px: number, y: number, pz: number, c: string) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w * k, h * k, d * k), paint(c)); m.position.set(px * k, y * k, pz * k); m.castShadow = true; g.add(m); };
  part(0.4, 0.04, 0.4, 0, 0.45, 0, color); part(0.4, 0.22, 0.04, 0, 0.78, -0.19, color);
  for (const [lx, lz, h] of [[-0.17, -0.19, 0.88], [0.17, -0.19, 0.88], [-0.17, 0.17, 0.45], [0.17, 0.17, 0.45]]) part(0.04, h!, 0.04, lx!, h! / 2, lz!, color);
  g.position.set(x, 0, z); g.rotation.y = yaw; b.group.add(g);
}
function table(b: Builder, w: number, d: number, h: number, x: number, z: number, top: string): void {
  b.solid(w, 0.06, d, x, h - 0.06, z, top);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(0.06, h - 0.06, 0.06, x + sx * (w / 2 - 0.06), 0, z + sz * (d / 2 - 0.06), top);
}
const chalk = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, base = '#2f5a63') => textured(picture(w, h, (c) => {
  c.fillStyle = base; c.fillRect(0, 0, w, h); c.globalAlpha = 0.05; c.fillStyle = '#fff';
  for (let i = 0; i < 30; i++) c.fillRect((i * 97) % w, (i * 53) % h, 160, 16);
  c.globalAlpha = 1; c.textAlign = 'center'; draw(c);
}));

/** Desk with a floating symbol where a mini game starts */
function stations(b: Builder, zone: Zone, level: Level, places: [x: number, z: number][], y: number): void {
  STATIONS.filter((s) => s.level === level).forEach((station, i) => {
    const [x, z] = places[i]!;
    const label = floating(`${station.icon} ${t(station.title)}`, 0.42, { background: ['#c8402f', '#1d5fa8', '#2f7a4d', '#8a4fa0'][i]! });
    label.position.set(x, y, z);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.12, 40), new THREE.MeshBasicMaterial({ color: '#ffc933', transparent: true, opacity: 0.9 }));
    ring.rotation.x = -Math.PI / 2; ring.position.set(x, 0.03, z);
    b.group.add(label, ring);
    zone.spots.push({ x: b.ox + x, z: b.oz + z, r: 1.35, station: station.id });
  });
}
function finish(b: Builder, id: Zone['id'], w: number, d: number, h: number): Zone {
  return {
    id, group: b.group, bounds: { x0: b.ox - w / 2, x1: b.ox + w / 2, z0: b.oz - d / 2, z1: b.oz + d / 2 }, height: h, boxes: b.boxes, walls: [], posts: [],
    spots: [{ x: b.ox, z: b.oz + d / 2 - 0.7, r: 1.1, to: 'campus' }], spawn: { x: b.ox, z: b.oz + d / 2 - 1.8, yaw: Math.PI },
  };
}

/** Preschool group room: teal chalkboard wall, carpet with the months, low wooden furniture, paper owls and fairy lights */
function kindergarten(): Zone {
  const b = new Builder(1000), w = 13, d = 11, h = 3.5;
  shell(b, { w, d, h, floor: speckled('#b9b8c8', ['#a4a3b6', '#d2d1de'], 5), wall: '#f3efe6', trim: '#2b3a40' });
  b.panel(w - 0.2, 2.9, 0, 1.6, -d / 2 + 0.03, S, chalk(2048, 480, (c) => {
    c.fillStyle = '#16252a'; for (const x of [0, 500, 1020, 1540, 2034]) c.fillRect(x, 0, 14, 480);
    c.fillStyle = '#f0dfa0'; c.font = 'italic 700 92px Andika, cursive'; c.fillText('Willkommen', 765, 130);
    c.fillStyle = '#b9cdf0'; c.font = 'italic 400 60px Andika, cursive'; c.fillText('bei den', 765, 215);
    c.fillStyle = '#f7f7f2'; c.font = '700 130px Andika, cursive'; c.fillText('ZEBRAS', 765, 360);
    // Hand-print ghosts on violet paper
    for (let i = 0; i < 8; i++) { const x = 1100 + (i % 4) * 105, y = 60 + Math.floor(i / 4) * 200; c.fillStyle = '#7a6bb8'; c.fillRect(x, y, 80, 130); c.font = '64px "Noto Color Emoji", sans-serif'; c.fillText('👻', x + 40, y + 88); }
    c.font = '700 60px Andika, sans-serif'; ['#f3a6a0', '#f0dfa0', '#a9d9a4', '#b9cdf0'].forEach((color, i) => { c.fillStyle = color; c.fillText('ABCD'[i]!, 90 + i * 105, 140); c.fillText('1234'[i]!, 90 + i * 105, 250); });
    c.font = '70px "Noto Color Emoji", sans-serif'; ['🌻', '🦓', '🍎'].forEach((e, i) => c.fillText(e, 110 + i * 140, 390)); ['🎨', '🌈'].forEach((e, i) => c.fillText(e, 1660 + i * 220, 240));
  }));
  // Carpet: the wheel of the year
  const months = Array.from({ length: 12 }, (_, i) => new Date(2027, i, 15).toLocaleDateString(lang, { month: 'long' }));
  b.rug(5, 5, 0.4, -1.2, textured(picture(1024, 1024, (c) => {
    c.fillStyle = '#a9cf83'; c.fillRect(0, 0, 1024, 1024); c.translate(512, 512);
    months.forEach((month, i) => {
      c.save(); c.rotate((i / 12) * Math.PI * 2);
      c.fillStyle = i % 2 ? '#93c273' : '#b7d891'; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 512, -Math.PI / 12, Math.PI / 12); c.fill();
      c.fillStyle = ['#3f78b5', '#7a6bb8', '#3f9150', '#d9812b'][Math.floor(i / 3)]!; c.font = '700 50px Andika, sans-serif'; c.textAlign = 'center'; c.fillText(month, 330, 16); c.restore();
    });
    c.fillStyle = '#f5d76b'; c.beginPath(); c.arc(0, 0, 130, 0, 7); c.fill(); c.font = '130px "Noto Color Emoji", sans-serif'; c.textAlign = 'center'; c.fillText('🌞', 0, 46);
  })), true);
  for (const [x, z] of [[-4.2, -2.6], [4.7, -3.1], [-4.2, 1.6]] as const) {
    table(b, 1.7, 1, 0.56, x, z, WOOD);
    for (const s of [-0.45, 0.45]) { chair(b, x + s, z - 0.8, 0, 0.32, WOOD_DARK); chair(b, x + s, z + 0.8, Math.PI, 0.32, WOOD_DARK); }
    b.tube(0.05, 0.05, 0.2, x - 0.3, 0.56, z, '#3fa3a0'); b.tube(0.05, 0.05, 0.2, x + 0.4, 0.56, z + 0.1, '#7a6bb8'); b.box(0.3, 0.02, 0.22, x + 0.05, 0.56, z - 0.2, '#ffffff');
  }
  // Cupboards with red boxes
  b.solid(1.4, 2.1, 0.5, 4.2, 0, -5.1, WOOD); b.box(0.02, 2, 0.02, 4.2, 0.05, -4.84, WOOD_DARK);
  b.solid(0.45, 0.9, 3.2, -6.2, 0, -1, WOOD);
  for (let i = 0; i < 4; i++) for (const y of [0.12, 0.5]) b.box(0.1, 0.28, 0.62, -5.96, y, -2.2 + i * 0.78, ['#c8402f', '#f0b323', '#1d5fa8', '#c8402f'][i]!);
  for (let i = 0; i < 5; i++) b.box(0.28, 0.4, 0.3, -6.2, 0.9, -2.2 + i * 0.6, ['#2f6f78', '#c8402f', '#7a6bb8', '#f0b323', '#3f9150'][i]!);
  // Play kitchen with a washing machine
  b.solid(2.6, 0.8, 0.55, 5, 0, 3.2, WOOD); b.box(2.6, 0.04, 0.6, 5, 0.8, 3.2, '#efe9dc');
  for (const x of [4.2, 4.65]) b.tube(0.15, 0.15, 0.02, x, 0.84, 3.2, '#22282c');
  const drum = b.tube(0.24, 0.24, 0.05, 5.6, 0.2, 2.92, '#8fb7c4'); drum.rotation.x = Math.PI / 2; drum.position.y = 0.4;
  b.box(2.6, 0.06, 0.3, 5, 1.6, 3.35, WOOD);
  // Beanbags in the reading corner
  for (const [x, z, color] of [[-5.3, 4.2, '#2e6da4'], [-4.2, 4.7, '#3fa3a0']] as const) { const bag = b.mesh(new THREE.SphereGeometry(0.55, 16, 12), paint(color), x, 0.3, z); bag.scale.y = 0.65; b.block(x, z, 0.8, 0.8); }
  bookcase(b, 1.6, 1.1, -5.4, 5.25, Math.PI);
  windows(b, 5.4, 1.9, w / 2, 1.9, -0.6, W, 4); windows(b, 2.6, 1.9, -w / 2, 2.2, 2.9, E, 2);
  // Paper owls and acorns on strings, fairy lights
  const owl = textured(picture(128, 160, (c) => {
    c.fillStyle = '#d2692a'; c.beginPath(); c.ellipse(64, 92, 46, 60, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(24, 50); c.lineTo(20, 6); c.lineTo(60, 34); c.lineTo(108, 6); c.lineTo(104, 50); c.fill();
    c.fillStyle = '#fff3df'; for (const x of [44, 84]) { c.beginPath(); c.arc(x, 62, 16, 0, 7); c.fill(); } c.fillStyle = '#3a2413'; for (const x of [44, 84]) { c.beginPath(); c.arc(x, 62, 7, 0, 7); c.fill(); }
    c.fillStyle = '#f0b323'; c.beginPath(); c.moveTo(56, 74); c.lineTo(72, 74); c.lineTo(64, 90); c.fill();
  }), { transparent: true, alphaTest: 0.4, side: THREE.DoubleSide });
  for (let i = 0; i < 5; i++) { b.panel(0.55, 0.68, -4.6 + i * 2.3, 2.75, -3.7 + (i % 2) * 0.7, 0.2 - i * 0.1, owl); b.box(0.01, 0.42, 0.01, -4.6 + i * 2.3, 3.08, -3.7 + (i % 2) * 0.7, '#777777', false); }
  const glow = new THREE.InstancedMesh(new THREE.SphereGeometry(0.035, 6, 5), new THREE.MeshBasicMaterial({ color: '#ffe08a' }), 90), m = new THREE.Matrix4();
  for (let i = 0; i < 90; i++) glow.setMatrixAt(i, m.makeTranslation(-6 + i * 0.135, 3.05 - Math.abs(Math.sin(i * 0.21)) * 0.22, -d / 2 + 0.12));
  b.group.add(glow);
  const zone = finish(b, 'kiga', w, d, h);
  stations(b, zone, 'kiga', [[-1.9, 2.6], [0.4, -1.2], [2.6, 2.6]], 1.95);
  return zone;
}

/** Elementary classroom with the library corner: bookcases, red bench, round navy rug, tall windows with black frames */
function elementary(): Zone {
  const b = new Builder(1100), w = 15, d = 11, h = 3.6;
  shell(b, { w, d, h, floor: speckled('#a9a59b', ['#97938a', '#bdb9ae'], 6), wall: '#efeadd', trim: '#5a4a3a' });
  windows(b, 9, 2.6, w / 2, 1.9, -0.5, W, 6);
  b.box(0.5, 0.05, 9, w / 2 - 0.3, 0.75, -0.5, WOOD); b.block(w / 2 - 0.25, -0.5, 0.5, 9);
  for (let i = 0; i < 4; i++) chair(b, w / 2 - 0.95, -3.6 + i * 2.1, E, 0.42, WOOD_DARK);
  // Library corner
  bookcase(b, 3.2, 2.2, 5.5, -5.3, S); bookcase(b, 3.2, 2.2, 2.2, -5.3, S);
  b.rug(4, 4, 4.3, -2.3, speckled('#26375c', ['#4d6494', '#1a2745'], 1), true);
  b.solid(2, 0.18, 1, 4.6, 0.28, -3.2, '#c0473d'); b.box(0.12, 0.62, 1.05, 3.55, 0, -3.2, WOOD_DARK); b.box(0.12, 0.62, 1.05, 5.65, 0, -3.2, WOOD_DARK);
  b.box(0.42, 0.04, 0.3, 4.3, 0.46, -3.1, '#2e6da4'); b.box(0.42, 0.04, 0.3, 4, 0.03, -1.7, '#f0b323').rotation.y = 0.5; b.box(0.42, 0.04, 0.3, 4.8, 0.03, -1.4, '#3b7d4f').rotation.y = -0.4;
  // Classroom
  b.panel(5, 1.7, -3.6, 1.85, -d / 2 + 0.05, S, chalk(1280, 440, (c) => {
    c.fillStyle = '#f7f7f2'; c.font = '700 76px Andika, sans-serif'; c.fillText('Aa Bb Cc Dd Ee Ff Gg', 640, 110);
    c.fillStyle = '#f0dfa0'; c.font = '700 96px Andika, sans-serif'; c.fillText('der · die · das', 640, 240); c.fillStyle = '#a9d9a4'; c.fillText('7 · 8 = ?', 640, 370);
  }, '#2c4f3f'));
  b.box(5.2, 0.06, 0.12, -3.6, 0.95, -d / 2 + 0.08, WOOD);
  for (const x of [-5.6, -2.6]) for (const z of [-2.9, -0.4]) {
    table(b, 2, 0.8, 0.68, x, z, '#e0b980');
    for (const s of [-0.5, 0.5]) chair(b, x + s, z + 0.75, Math.PI, 0.4, WOOD_DARK);
    b.box(0.3, 0.02, 0.42, x - 0.5, 0.68, z, '#ffffff'); b.box(0.3, 0.02, 0.42, x + 0.45, 0.68, z, '#fdf3c4');
    const pencils = b.tube(0.05, 0.05, 0.3, x, 0.6, z - 0.2, ['#c9a0a0', '#7f9bc9'][Math.abs(x) > 4 ? 0 : 1]!); pencils.rotation.z = Math.PI / 2; pencils.position.y = 0.73;
  }
  // Open shelf with boxes
  b.solid(0.42, 1.5, 3.4, -w / 2 + 0.25, 0, 1.9, WOOD);
  for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) b.box(0.06, 0.34, 0.66, -w / 2 + 0.48, 0.1 + k * 0.47, 0.65 + i * 0.84, ['#c8402f', '#f0b323', '#3f9150', '#2e6da4', '#efe9dc'][(i * 2 + k) % 5]!);
  const art = textured(picture(1024, 256, (c) => ['🍁', '🦊', '🏰', '🚀', '🐢'].forEach((e, i) => {
    c.fillStyle = ['#fbe3b0', '#dff0d2', '#d8e6f5', '#f6d5d0', '#e6def5'][i]!; c.fillRect(i * 205 + 8, 20, 188, 216); c.font = '110px "Noto Color Emoji", sans-serif'; c.textAlign = 'center'; c.fillText(e, i * 205 + 102, 168);
  })), { transparent: true });
  b.panel(4.4, 1.1, -w / 2 + 0.03, 2.4, 1.9, E, art); b.panel(4.4, 1.1, 4.6, 1.9, d / 2 - 0.03, Math.PI, art);
  const zone = finish(b, 'grund', w, d, h);
  stations(b, zone, 'grund', [[-4.1, 2.6], [3.6, -1.6], [3.4, 2.9]], 1.95);
  return zone;
}

/** Science classroom of the upper school: dark lab benches, white coats' equipment, interactive board with structural formulas */
function upperSchool(): Zone {
  const b = new Builder(1200), w = 15, d = 12, h = 3.6;
  shell(b, { w, d, h, floor: speckled('#8f949a', ['#7f858b', '#a4a9ae'], 6), wall: '#e9edd2', trim: '#4b5257' });
  b.box(4.4, 2.5, 0.08, -1.6, 0.75, -d / 2 + 0.05, '#22262a');
  b.panel(4.2, 2.3, -1.6, 2, -d / 2 + 0.1, S, new THREE.MeshBasicMaterial({ map: picture(1050, 575, (c) => {
    c.fillStyle = '#fbfcfa'; c.fillRect(0, 0, 1050, 575); c.textAlign = 'center'; c.fillStyle = '#d0508a'; c.font = '700 40px Andika, sans-serif';
    c.fillText(lang === 'de' ? 'Skelettformel' : 'Skeletal formula', 620, 60);
    // Citric acid
    c.strokeStyle = c.fillStyle = '#1f2a35'; c.lineWidth = 6; c.font = '700 44px Andika, sans-serif';
    c.beginPath(); c.moveTo(270, 270); c.lineTo(360, 220); c.lineTo(450, 270); c.lineTo(540, 220); c.lineTo(630, 270); c.lineTo(720, 220); c.lineTo(810, 270);
    c.moveTo(360, 220); c.lineTo(360, 140); c.moveTo(372, 220); c.lineTo(372, 140); c.moveTo(720, 220); c.lineTo(720, 140); c.moveTo(732, 220); c.lineTo(732, 140);
    c.moveTo(540, 220); c.lineTo(540, 140); c.moveTo(540, 220); c.lineTo(540, 300); c.stroke();
    c.fillText('HO', 230, 290); c.fillText('OH', 850, 290); c.fillText('O', 366, 128); c.fillText('O', 726, 128); c.fillText('OH', 548, 128); c.fillText('COOH', 540, 346);
    c.font = '700 48px Andika, sans-serif'; c.fillStyle = '#23457f'; c.fillText('f(x) = x² − 4x + 3      E = mc²', 525, 500);
  }) }));
  b.panel(3.4, 2, 4.6, 2.05, -d / 2 + 0.04, S, textured(picture(720, 420, (c) => { // periodic table, only its shape
    c.fillStyle = '#fff'; c.fillRect(0, 0, 720, 420);
    const colors = ['#f2a6a0', '#f5cf8e', '#f3e58f', '#b9dfa5', '#a5d3e0', '#b9bfe8', '#dcb7e2'];
    const elements = 'H,He,Li,Be,B,C,N,O,F,Ne,Na,Mg,Al,Si,P,S,Cl,Ar,K,Ca,Sc,Ti,V,Cr,Mn,Fe,Co,Ni,Cu,Zn,Ga,Ge,As,Se,Br,Kr,Rb,Sr,Y,Zr,Nb,Mo,Tc,Ru,Rh,Pd,Ag,Cd,In,Sn,Sb,Te,I,Xe'.split(',');
    const place = (i: number): [number, number] => (i === 0 ? [0, 0] : i === 1 ? [17, 0] : i < 18 ? [(i - 2) % 8 < 2 ? (i - 2) % 8 : ((i - 2) % 8) + 10, 1 + Math.floor((i - 2) / 8)] : [(i - 18) % 18, 3 + Math.floor((i - 18) / 18)]);
    c.textAlign = 'center'; c.font = '700 18px Andika, sans-serif';
    elements.forEach((e, i) => { const [x, y] = place(i); c.fillStyle = colors[x % 7]!; c.fillRect(14 + x * 38.5, 60 + y * 62, 36, 58); c.fillStyle = '#222'; c.fillText(e, 32 + x * 38.5, 96 + y * 62); });
    c.font = '700 30px Andika, sans-serif'; c.fillText(lang === 'de' ? 'Periodensystem' : 'Periodic table', 360, 40);
  })));
  const glassware = new THREE.MeshLambertMaterial({ color: '#dff3f6', transparent: true, opacity: 0.45 });
  const bench = (x: number, z: number, bw: number) => {
    b.solid(bw, 0.84, 0.85, x, 0, z, '#d8dbd6'); b.box(bw + 0.1, 0.06, 0.95, x, 0.84, z, '#33383d');
    [['#e24f43', 0.16], ['#3f9bd1', 0.1], ['#6bbf59', 0.13]].forEach(([color, r], i) => {
      const px = x - bw / 2 + 0.5 + i * 0.42;
      b.tube(Number(r) * 0.75, Number(r), 0.28, px, 0.9, z - 0.15, glassware); b.tube(Number(r) * 0.8, Number(r) * 0.95, 0.12, px, 0.905, z - 0.15, String(color));
    });
    b.tube(0.02, 0.02, 0.4, x + bw / 2 - 0.35, 0.9, z, '#b9bec2'); b.box(0.5, 0.02, 0.34, x + bw / 2 - 0.5, 0.9, z + 0.2, '#c9d6db');
  };
  bench(-1.6, -3.9, 3.6);
  for (const x of [-4.6, 1.2]) for (const z of [-1.3, 1.2]) { bench(x, z, 3.2); for (const s of [-0.9, 0, 0.9]) { b.tube(0.18, 0.18, 0.05, x + s, 0.6, z + 0.85, '#d9812b'); b.tube(0.03, 0.12, 0.6, x + s, 0, z + 0.85, '#4b5257'); } }
  // Cupboards with glass doors, skeleton model
  for (let i = 0; i < 3; i++) { b.solid(0.5, 2.1, 1.3, -w / 2 + 0.27, 0, -4 + i * 1.4, '#c9cdc8'); b.box(0.02, 1.1, 1.1, -w / 2 + 0.53, 0.85, -4 + i * 1.4, '#9cc4cf'); }
  windows(b, 7.5, 2.1, w / 2, 1.95, 0, W, 5);
  b.solid(0.5, 0.7, 7.5, w / 2 - 0.27, 0, 0, '#c9cdc8');
  for (let i = 0; i < 4; i++) { b.tube(0.16, 0.12, 0.24, w / 2 - 0.3, 0.7, -2.8 + i * 1.9, '#c46a3f'); b.mesh(new THREE.IcosahedronGeometry(0.28, 0), paint('#5f8f3f'), w / 2 - 0.3, 1.1, -2.8 + i * 1.9); }
  const globe = b.mesh(new THREE.SphereGeometry(0.2, 18, 14), paint('#3f86b8'), -2.9, 1.2, -3.9); globe.rotation.z = 0.4;
  const zone = finish(b, 'ober', w, d, h);
  stations(b, zone, 'ober', [[4.6, -2.8], [4.6, 1.4], [-3.4, 4]], 1.95);
  return zone;
}

/** Gym: white painted bricks with blue and yellow stripes, blue wall pads, wooden floor with the lines of three sports */
function gym(): Zone {
  const b = new Builder(1300), w = 28, d = 18, h = 8;
  const bricks = tiled(picture(256, 256, (c) => { c.fillStyle = '#dcdcd6'; c.fillRect(0, 0, 256, 256); for (let y = 0; y < 8; y++) for (let x = -1; x < 5; x++) { c.fillStyle = (x + y) % 3 ? '#f7f7f3' : '#f1f1ec'; c.fillRect(x * 64 + (y % 2) * 32 + 1, y * 32 + 1, 62, 30); } }), 11, 4);
  const floor = textured(picture(1792, 1152, (c) => {
    for (let x = 0; x < 1792; x += 16) { c.fillStyle = ['#dfb673', '#d9ad67', '#e4be80', '#d4a75f'][(x / 16 * 7) % 4]!; c.fillRect(x, 0, 16, 1152); }
    const line = (color: string, width: number, draw: () => void) => { c.strokeStyle = color; c.lineWidth = width; c.beginPath(); draw(); c.stroke(); };
    line('#1d5fa8', 7, () => { c.rect(80, 80, 1632, 992); c.moveTo(896, 80); c.lineTo(896, 1072); c.moveTo(1012, 576); c.arc(896, 576, 116, 0, 7); });
    for (const s of [-1, 1]) line('#1d5fa8', 7, () => { const x = s < 0 ? 80 : 1712; c.rect(s < 0 ? x : x - 370, 420, 370, 312); c.moveTo(x, 150); c.arc(x - s * 60, 576, 430, s < 0 ? -1.45 : Math.PI + 1.45, s < 0 ? 1.45 : Math.PI - 1.45, s > 0); });
    line('#c8402f', 5, () => { c.rect(320, 288, 1152, 576); c.moveTo(704, 288); c.lineTo(704, 864); c.moveTo(1088, 288); c.lineTo(1088, 864); });
  }));
  shell(b, { w, d, h, floor, wall: textured(bricks), trim: '#1d5fa8' });
  for (const [length, x, z, yaw] of [[w, 0, -d / 2, S], [w, 0, d / 2, Math.PI], [d, -w / 2, 0, E], [d, w / 2, 0, W]] as const) {
    const nx = Math.sin(yaw) * 0.03, nz = Math.cos(yaw) * 0.03;
    for (const [y, sh, color] of [[4.1, 0.4, '#1d4f9c'], [3.72, 0.34, '#f0b323'], [3.34, 0.4, '#1d4f9c']] as const) b.panel(length, sh, x + nx, y, z + nz, yaw, paint(color));
  }
  // Pads behind the baskets
  for (const s of [-1, 1]) {
    for (let i = 0; i < 8; i++) b.box(0.1, 2, 1.46, s * (w / 2 - 0.06), 0.1, -5.25 + i * 1.5, i % 2 ? '#1f56a0' : '#2561b0');
    const x = s * (w / 2 - 1.3);
    b.box(1.2, 0.12, 0.12, s * (w / 2 - 0.6), 3.5, 0, '#33383d'); b.box(0.06, 1.1, 1.8, x, 2.9, 0, '#f9f9f6'); b.box(0.07, 0.45, 0.6, x - s * 0.01, 3.05, 0, '#c8402f'); b.box(0.09, 0.37, 0.52, x - s * 0.01, 3.09, 0, '#f9f9f6');
    b.mesh(new THREE.TorusGeometry(0.24, 0.025, 6, 22), paint('#d9501e'), x - s * 0.32, 3.05, 0).rotation.x = Math.PI / 2;
    b.mesh(new THREE.CylinderGeometry(0.24, 0.14, 0.42, 12, 3, true), new THREE.MeshLambertMaterial({ color: '#ffffff', wireframe: true }), x - s * 0.32, 2.82, 0, false);
  }
  windows(b, 18, 2.4, 0, 6, -d / 2, S, 9);
  // Bench, box, ball rack, climbing bars
  b.solid(6, 0.08, 0.35, -8, 0.4, 8.3, WOOD); for (const x of [-10.6, -8, -5.4]) b.box(0.08, 0.4, 0.3, x, 0, 8.3, WOOD_DARK);
  for (let i = 0; i < 4; i++) b.box(1.6 - i * 0.06, 0.25, 0.8 - i * 0.05, 11.6, i * 0.26, 7.6, i === 3 ? '#8a5a35' : WOOD); b.block(11.6, 7.6, 1.6, 0.8);
  b.solid(2.2, 0.06, 0.5, 7, 0.4, 8.3, '#33383d'); for (let i = 0; i < 6; i++) b.mesh(new THREE.SphereGeometry(0.16, 14, 10), paint(['#d9702a', '#f4f4ee', '#f0d23f'][i % 3]!), 6.1 + i * 0.36, 0.62, 8.3);
  for (let k = 0; k < 3; k++) { for (let i = 0; i < 12; i++) b.box(1.7, 0.05, 0.06, -9.4 + k * 1.9, 0.35 + i * 0.22, -8.75, WOOD, false); for (const s of [-0.9, 0.9]) b.box(0.08, 3, 0.16, -9.4 + k * 1.9 + s, 0, -8.85, WOOD_DARK); }
  b.panel(4.6, 1.1, 6.5, 2.2, -d / 2 + 0.05, S, textured(picture(920, 220, (c) => { c.fillStyle = '#1d4f9c'; c.fillRect(0, 0, 920, 220); c.fillStyle = '#f0b323'; c.font = '700 110px Andika, sans-serif'; c.textAlign = 'center'; c.fillText('GO GRIFFINS!', 460, 148); })));
  const places: [number, number][] = [[-7.5, -4], [-2.5, -4], [2.5, -4], [7.5, -4]];
  places.forEach(([x, z], i) => b.box(2, 0.05, 3, x, 0, z, ['#c8402f', '#1d5fa8', '#2f7a4d', '#8a4fa0'][i]!, false));
  const zone = finish(b, 'gym', w, d, h);
  stations(b, zone, 'gym', places, 2.3);
  return zone;
}

export const buildInteriors = (): Zone[] => [kindergarten(), elementary(), upperSchool(), gym()];
