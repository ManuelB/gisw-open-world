import * as THREE from 'three';
import { DOORS } from './plan';
import type { Looks } from './looks';
import { TONE } from './looks';
import type { Face, Mold, V3 } from './mold';

/** Words and pictures of the whole campus share one canvas, so all signs together are one draw call. */
export class Signs {
  private c: CanvasRenderingContext2D; private x = 4; private y = 4; private row = 0;
  readonly material: THREE.MeshStandardMaterial;
  private texture: THREE.CanvasTexture;
  constructor(private size = 2048) {
    this.c = Object.assign(document.createElement('canvas'), { width: size, height: size }).getContext('2d')!;
    this.texture = new THREE.CanvasTexture(this.c.canvas); this.texture.colorSpace = THREE.SRGBColorSpace; this.texture.anisotropy = 8;
    this.material = new THREE.MeshStandardMaterial({ map: this.texture, vertexColors: true, alphaTest: 0.5, roughness: 0.6 });
    this.material.userData.noShadow = true;
  }
  /** Reserves w x h pixels, lets `draw` paint there and returns the texture coordinates */
  add(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void): [number, number, number, number] {
    if (this.x + w + 4 > this.size) { this.x = 4; this.y += this.row + 6; this.row = 0; }
    const { x, y, c, size } = this;
    if (y + h > size) throw new Error('No space for another sign');
    c.save(); c.translate(x, y); c.beginPath(); c.rect(0, 0, w, h); c.clip(); draw(c); c.restore();
    this.x += w + 6; this.row = Math.max(this.row, h); this.texture.needsUpdate = true;
    return [(x + 2) / size, 1 - (y + h - 2) / size, (x + w - 2) / size, 1 - (y + 2) / size]; // two pixels less: no thin line from the empty space around it
  }
}
/** Text in the middle of a line that never gets wider than `width` */
export function line(c: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, width: number, color: string, weight = 700, align: CanvasTextAlign = 'center'): void {
  c.font = `${weight} ${size}px Andika, sans-serif`;
  const w = c.measureText(text).width;
  if (w > width) c.font = `${weight} ${(size * width) / w}px Andika, sans-serif`;
  c.fillStyle = color; c.textAlign = align; c.textBaseline = 'middle'; c.fillText(text, x, y);
}

export interface Pane { u0: number; u1: number; y0: number; y1: number }
export class Front {
  constructor(readonly m: Mold, readonly L: Looks, readonly f: Face) {}
  get l(): number { return this.f.length; }
  /** Parts of this wall that belong to a door: [from, to] in metres */
  doors(half = 1.75): [number, number][] {
    const { a, b, length } = this.f, tx = (b[0] - a[0]) / length, tz = (b[1] - a[1]) / length;
    return DOORS.flatMap(({ x, z }): [number, number][] => { const u = (x - a[0]) * tx + (z - a[1]) * tz, d = Math.abs((x - a[0]) * -tz + (z - a[1]) * tx); return d < 1 && u > 0 && u < length ? [[u - half, u + half]] : []; });
  }
  /** Wall with holes. The holes must not overlap and lie side by side. */
  wall(m: THREE.Material, color: string, u0: number, u1: number, y0: number, y1: number, holes: Pane[] = [], depth = 0.16, d = 0): void {
    const { f, m: M } = this; let u = u0;
    for (const h of [...holes].sort((p, q) => p.u0 - q.u0)) {
      if (h.u0 > u) f.rect(m, color, u, h.u0, y0, y1, d);
      if (h.y0 > y0) f.rect(m, color, h.u0, h.u1, y0, h.y0, d);
      if (h.y1 < y1) f.rect(m, color, h.u0, h.u1, h.y1, y1, d);
      const i = d - depth;
      M.quad(m, color, f.at(h.u0, h.y0, d), f.at(h.u0, h.y0, i), f.at(h.u0, h.y1, i), f.at(h.u0, h.y1, d), [0, h.y0, depth, h.y1], [0.9, 0.6, 0.6, 0.9]);
      M.quad(m, color, f.at(h.u1, h.y0, i), f.at(h.u1, h.y0, d), f.at(h.u1, h.y1, d), f.at(h.u1, h.y1, i), [0, h.y0, depth, h.y1], [0.6, 0.9, 0.9, 0.6]);
      M.quad(m, color, f.at(h.u0, h.y0, d), f.at(h.u1, h.y0, d), f.at(h.u1, h.y0, i), f.at(h.u0, h.y0, i), [h.u0, 0, h.u1, depth]);
      M.quad(m, color, f.at(h.u0, h.y1, i), f.at(h.u1, h.y1, i), f.at(h.u1, h.y1, d), f.at(h.u0, h.y1, d), [h.u0, 0, h.u1, depth], [0.5, 0.5, 0.8, 0.8]);
      u = h.u1;
    }
    if (u1 > u) f.rect(m, color, u, u1, y0, y1, d);
  }
  /** Glass with bars in front. `rows`: heights of the cross bars above y0; `floor`: height of the room behind it */
  glass(p: Pane, o: { d?: number; bars?: number; rows?: number[]; frame?: string; w?: number; floor?: number; tint?: string } = {}): void {
    const { f, L } = this, { d = 0, bars = 1, rows = [], frame = TONE.frame, w = 0.07, floor = p.y0, tint = '#ffffff' } = o, { u0, u1, y0, y1 } = p;
    f.rect(L.glass, tint, u0, u1, y0, y1, d, floor);
    for (let i = 0; i <= bars; i++) { const u = u0 + ((u1 - u0) * i) / bars, a = i === 0 ? u : i === bars ? u - w : u - w / 2; f.slab(L.plain, frame, a, a + w, y0, y1, d, d + 0.07, 'tb'); }
    for (const y of [0, ...rows, y1 - y0 - w]) f.slab(L.plain, frame, u0 + w, u1 - w, y0 + y, y0 + y + w, d, d + 0.055, 'lr');
  }
  /** Door with glass, handle and a frame. `u`: middle */
  door(u: number, y: number, o: { w?: number; h?: number; frame?: string; leaves?: number; d?: number; floor?: number } = {}): void {
    const { f, L } = this, { w = 1, h = 2.25, frame = TONE.steel, leaves = 1, d = 0, floor = y } = o, one = w / leaves;
    f.rect(L.glass, '#ffffff', u - w / 2, u + w / 2, y, y + h, d + 0.02, floor);
    for (let i = 0; i < leaves; i++) {
      const a = u - w / 2 + i * one, b = a + one;
      for (const [p, q, r, s] of [[a, a + 0.1, y, y + h], [b - 0.1, b, y, y + h], [a, b, y + h - 0.1, y + h], [a, b, y, y + 0.24], [a, b, y + 0.98, y + 1.06]] as const) f.slab(L.plain, frame, p, q, r, s, d + 0.02, d + 0.1);
      const hand = leaves === 1 || i % 2 === 0 ? b - 0.17 : a + 0.14;
      f.slab(L.metal, '#d8dcdf', hand, hand + 0.035, y + 0.85, y + 1.35, d + 0.14, d + 0.17);
    }
  }
}

/** Recessed squares in a ceiling of concrete, as below all balconies of the main building. Ring and holes seen from below. */
export function coffers(m: Mold, L: Looks, face: Face, u0: number, u1: number, y: number, d0: number, d1: number, step = 1.55, size = 1.05, deep = 0.28, color: string = TONE.soffit): void {
  const n = Math.max(1, Math.floor((u1 - u0) / step)), s = (u1 - u0) / n, margin = (d1 - d0 - Math.min(size, d1 - d0 - 0.36)) / 2, a = d0 + margin, b = d1 - margin;
  const flat = (p: number, q: number, r: number, t: number) => face.length && m.quad(L.concrete, color, face.at(p, y, r), face.at(q, y, r), face.at(q, y, t), face.at(p, y, t), [p, r, q, t]);
  flat(u0, u1, d0, a); flat(u0, u1, b, d1);
  for (let i = 0; i < n; i++) {
    const p = u0 + i * s, q = p + s, h = (s - size) / 2, v = p + h, w = q - h, t = y + deep, c = 0.42;
    flat(p, v, a, b); flat(w, q, a, b);
    const at = (u: number, yy: number, d: number): V3 => face.at(u, yy, d);
    m.quad(L.concrete, color, at(v, y, a), at(w, y, a), at(w, t, a + 0.1), at(v, t, a + 0.1), undefined, [0.8, 0.8, c, c]); m.quad(L.concrete, color, at(w, y, b), at(v, y, b), at(v, t, b - 0.1), at(w, t, b - 0.1), undefined, [0.8, 0.8, c, c]);
    m.quad(L.concrete, color, at(v, y, b), at(v, y, a), at(v + 0.1, t, a + 0.1), at(v + 0.1, t, b - 0.1), undefined, [0.8, 0.8, c, c]); m.quad(L.concrete, color, at(w, y, a), at(w, y, b), at(w - 0.1, t, b - 0.1), at(w - 0.1, t, a + 0.1), undefined, [0.8, 0.8, c, c]);
    m.quad(L.concrete, color, at(v + 0.1, t, a + 0.1), at(w - 0.1, t, a + 0.1), at(w - 0.1, t, b - 0.1), at(v + 0.1, t, b - 0.1), undefined, [c, c, c, c]);
  }
}
