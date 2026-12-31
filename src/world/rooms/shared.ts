import * as THREE from 'three';
import { t } from '../../i18n';
import { STATIONS, type Level } from '../../games/stations';
import { seeded } from '../../games/questions';
import { Builder, floating, paint, picture, textured, tiled, type Zone } from '../kit';

export const S = 0, E = Math.PI / 2, W = -Math.PI / 2;
export const WOOD = '#d9ad72', WOOD_DARK = '#b98749', FRAME = '#1e2327';

export interface Shell { w: number; d: number; h: number; floor: THREE.Material; wall: THREE.Material | string; trim: string }
/** Room with four walls and a ceiling. Its door is in the middle of the south wall. */
export function shell(b: Builder, { w, d, h, floor, wall, trim }: Shell): void {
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
export function windows(b: Builder, w: number, h: number, x: number, y: number, z: number, yaw: number, panes: number): void {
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
export const speckled = (base: string, dots: string[], repeat: number) => textured(tiled(picture(256, 256, (c) => {
  c.fillStyle = base; c.fillRect(0, 0, 256, 256);
  const r = seeded(3);
  for (let i = 0; i < 900; i++) { c.fillStyle = dots[i % dots.length]!; c.globalAlpha = 0.35; c.fillRect(r() * 256, r() * 256, 2, 2); }
}), repeat, repeat));

let books: THREE.Material | null = null;
export function bookcase(b: Builder, w: number, h: number, x: number, z: number, yaw: number): void {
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
export function chair(b: Builder, x: number, z: number, yaw: number, s: number, color: string): void {
  const g = new THREE.Group(), k = s / 0.45;
  const part = (w: number, h: number, d: number, px: number, y: number, pz: number, c: string) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w * k, h * k, d * k), paint(c)); m.position.set(px * k, y * k, pz * k); m.castShadow = true; g.add(m); };
  part(0.4, 0.04, 0.4, 0, 0.45, 0, color); part(0.4, 0.22, 0.04, 0, 0.78, -0.19, color);
  for (const [lx, lz, h] of [[-0.17, -0.19, 0.88], [0.17, -0.19, 0.88], [-0.17, 0.17, 0.45], [0.17, 0.17, 0.45]]) part(0.04, h!, 0.04, lx!, h! / 2, lz!, color);
  g.position.set(x, 0, z); g.rotation.y = yaw; b.group.add(g);
}
export function table(b: Builder, w: number, d: number, h: number, x: number, z: number, top: string): void {
  b.solid(w, 0.06, d, x, h - 0.06, z, top);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(0.06, h - 0.06, 0.06, x + sx * (w / 2 - 0.06), 0, z + sz * (d / 2 - 0.06), top);
}
export const chalk = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, base = '#2f5a63') => textured(picture(w, h, (c) => {
  c.fillStyle = base; c.fillRect(0, 0, w, h); c.globalAlpha = 0.05; c.fillStyle = '#fff';
  for (let i = 0; i < 30; i++) c.fillRect((i * 97) % w, (i * 53) % h, 160, 16);
  c.globalAlpha = 1; c.textAlign = 'center'; draw(c);
}));

/** Desk with a floating symbol where a mini game starts */
export function stations(b: Builder, zone: Zone, level: Level, places: [x: number, z: number][], y: number): void {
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
export function finish(b: Builder, id: Zone['id'], w: number, d: number, h: number): Zone {
  return {
    id, group: b.group, bounds: { x0: b.ox - w / 2, x1: b.ox + w / 2, z0: b.oz - d / 2, z1: b.oz + d / 2 }, height: h, boxes: b.boxes, walls: [], posts: [],
    spots: [{ x: b.ox, z: b.oz + d / 2 - 0.7, r: 1.1, to: 'campus' }], spawn: { x: b.ox, z: b.oz + d / 2 - 1.8, yaw: Math.PI },
    light: { env: 'school_hall', envIntensity: 0.5, sky: 1.2, sun: 1.5, background: '#14333a' }, finds: b.finds,
  };
}

