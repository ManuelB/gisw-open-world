import * as THREE from 'three';
import { lang } from '../../i18n';
import { Builder, paint, picture, textured, type Zone } from '../kit';
import { S, E, W, WOOD, WOOD_DARK, shell, windows, speckled, bookcase, chair, table, chalk, stations, finish } from './shared';

/** Preschool group room: teal chalkboard wall, carpet with the months, low wooden furniture, paper owls and fairy lights */
export async function build(): Promise<Zone> {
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
  b.bake();
  return zone;
}
