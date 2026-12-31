import * as THREE from 'three';
import { Builder, paint, picture, textured, tiled, type Zone } from '../kit';
import { S, E, W, WOOD, WOOD_DARK, shell, windows, stations, finish } from './shared';

/** Gym: white painted bricks with blue and yellow stripes, blue wall pads, wooden floor with the lines of three sports */
export async function build(): Promise<Zone> {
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
    b.mesh(new THREE.CylinderGeometry(0.24, 0.14, 0.42, 12, 3, true), new THREE.MeshStandardMaterial({ color: '#ffffff', wireframe: true }), x - s * 0.32, 2.82, 0, false);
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
  b.bake();
  return zone;
}
