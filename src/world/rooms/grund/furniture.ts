import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { model, type Model } from '../../assets';
import * as print from './prints';
import { cutout, lit, pipe, plate, rounded, shape, sheet, shuffler, skin, slab, turned, type Frame, type Skin } from './room';

export const images = new THREE.TextureLoader(), url = (name: string) => `${import.meta.env.BASE_URL}assets/grund/${name}`;
async function wood(name: string, metres: number, upright: boolean, roughness: number): Promise<THREE.MeshStandardMaterial> {
  const map = await images.loadAsync(url(`${name}-color.webp`));
  map.wrapS = map.wrapT = THREE.RepeatWrapping; map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const material = lit(new THREE.MeshStandardMaterial({ map, roughness }));
  Object.assign(material.userData, { metres, upright });
  return material;
}
const paper = (map: THREE.Texture, extra: THREE.MeshStandardMaterialParameters = {}) => { map.anisotropy = 8; return lit(new THREE.MeshStandardMaterial({ map, roughness: 0.8, ...extra })); };

/** All surfaces of the room */
export async function surfaces() {
  const [beechWood, oakWood] = await Promise.all([wood('beech', 1, false, 0.5), wood('oak', 1.4, true, 0.55)]);
  const plain = lit(new THREE.MeshStandardMaterial({ roughness: 0.6 })), steel = lit(new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.75 }));
  const leafy = lit(new THREE.MeshStandardMaterial({ roughness: 0.45, side: THREE.DoubleSide })), felt = print.ribs();
  for (const t of [felt.map, felt.bump]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; }
  const ribbed = lit(new THREE.MeshStandardMaterial({ map: felt.map, bumpMap: felt.bump, bumpScale: 1.5, roughness: 0.95 }));
  Object.assign(ribbed.userData, { metres: 0.09, upright: true });
  return {
    beech: (tint = '#f6f0d4') => skin(beechWood, tint), oak: (tint = '#ffe2bd') => skin(oakWood, tint),
    matt: (tint: string) => skin(plain, tint, 0.85), satin: (tint: string) => skin(plain, tint, 0.42), gloss: (tint: string) => skin(plain, tint, 0.16), steel: (tint = '#c9ced2') => skin(steel, tint),
    leaf: (tint: string) => skin(leafy, tint, 0.45), red: skin(ribbed, '#b23a34'), ribbed: (tint: string) => skin(ribbed, tint),
    books: skin(paper(print.books())), papers: skin(paper(print.papers())), posters: skin(paper(print.posters())), art: skin(paper(print.art())),
  };
}
export type Surfaces = Awaited<ReturnType<typeof surfaces>>;
export const load = (name: string): Promise<Model> => model(`grund/${name}`);
const FRAME = '#33404d', TAU = Math.PI * 2;

// ---------------------------------------------------------------- Chairs and tables

/** School chair on runners as in the library: dark steel, bent beech plywood. Looks towards +z. `s`: height of the seat */
export function chair(f: Frame, m: Surfaces, s = 0.38): void {
  const w = 0.36, k = s / 0.38, dark = m.satin(FRAME), ply = m.beech('#ffe6bd');
  f.put(pipe([[-w / 2, 0.02, 0.2], [-w / 2, 0.02, -0.21], [w / 2, 0.02, -0.21], [w / 2, 0.02, 0.2]], 0.017, 0.07, 6), dark);
  for (const x of [-w / 2, w / 2]) {
    const post = f.at(x, 0.02, -0.1, 0, -0.1);
    post.box(0.022, 0.72 * k, 0.036, dark, 0, 0, 0, 0.006);
    f.at(x * 0.94, s - 0.035, 0.03).box(0.02, 0.024, 0.3, dark);
  }
  f.put(plate(0.38, 0.37, 0.013, 0.07, (x, z) => 0.1 * x * x * 4 * 0.12 - (z > 0.1 ? (z - 0.1) ** 2 * 1.6 : 0) + (z < -0.08 ? (z + 0.08) ** 2 * 0.8 : 0), 6, 5), ply, 0, s, 0.035);
  f.at(0, 0.62 * k, -0.158, 0, -0.1).put(plate(0.4, 0.19, 0.012, 0.055, (x) => x * x * 1.1, 8, 2).rotateX(Math.PI / 2), ply);
}
/** Table for two with a beech top and steel legs */
export function table(f: Frame, m: Surfaces, w = 1.3, d = 0.65, h = 0.64): void {
  f.box(w, 0.026, d, m.beech(), 0, h - 0.026, 0, 0.006);
  const dark = m.satin(FRAME);
  for (const x of [-w / 2 + 0.07, w / 2 - 0.07]) f.put(pipe([[x, 0.012, d / 2 - 0.04], [x, h - 0.045, d / 2 - 0.04], [x, h - 0.045, -d / 2 + 0.04], [x, 0.012, -d / 2 + 0.04]], 0.016, 0.05, 6), dark);
  for (const z of [-d / 2 + 0.06, d / 2 - 0.06]) f.box(w - 0.14, 0.03, 0.02, dark, 0, h - 0.06, z);
}

// ---------------------------------------------------------------- On the tables

/** Open book or exercise book. `kind`: 0 workbook, 1 sums, 2 picture book, 3 handwriting */
export function open(f: Frame, m: Surfaces, kind: number, w = 0.4, h = 0.29, cover = '#2f78c8'): void {
  const y = (x: number) => { const t = Math.abs(x) / (w / 2); return 0.004 + 0.013 * Math.sin(Math.min(1, t * 1.25) * Math.PI) * (1 - t * 0.45); };
  const page = sheet(w, h, print.spread(kind), 10, 1).rotateX(-Math.PI / 2), p = page.attributes.position!;
  for (let i = 0; i < p.count; i++) p.setY(i, y(p.getX(i)) + 0.003);
  page.computeVertexNormals();
  f.put(page, m.papers, 0, 0, 0, false).box(w + 0.012, 0.004, h + 0.01, m.matt(cover));
}
export function booklet(f: Frame, m: Surfaces, i: number, thick = 0.006, w = 0.17, h = 0.235): void {
  f.box(w - 0.002, thick, h - 0.002, m.matt('#f5f2ea')).put(sheet(w, h, print.booklet(i)).rotateX(-Math.PI / 2), m.papers, 0, thick + 0.001, 0, false);
}
const PENS = ['#e0402f', '#2f78c8', '#3c9a50', '#f0b01c', '#7a4fa8', '#e8792a', '#38a3a0', '#23232b'];
export function pencil(f: Frame, m: Surfaces, color: string, long = 0.17): void {
  f.at(0, 0.0045, 0, 0, 0, Math.PI / 2).put(new THREE.CylinderGeometry(0.0042, 0.0042, long, 6), m.satin(color)).put(new THREE.CylinderGeometry(0.0008, 0.0042, 0.02, 6), m.matt('#e9c795'), 0, long / 2 + 0.01, 0).put(new THREE.CylinderGeometry(0.0044, 0.0044, 0.012, 6), m.satin('#f2efe6'), 0, -long / 2 - 0.005, 0);
}
/** Pencil case like a roll, with an open zip */
export function roll(f: Frame, m: Surfaces, color: string): void {
  const r = 0.042, cloth = m.matt(color), body = new THREE.CylinderGeometry(r, r, 0.2, 14, 1, true, 0.5, TAU - 1.0).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2 - 0);
  f.put(body, cloth, 0, r, 0);
  for (const s of [-1, 1]) f.at(s * 0.1, r, 0).put(new THREE.CylinderGeometry(r, r, 0.012, 14).rotateZ(Math.PI / 2), cloth);
  f.at(0.108, r, 0).put(new THREE.CylinderGeometry(0.014, 0.014, 0.004, 10).rotateZ(Math.PI / 2), m.matt('#9a5a2c'));
  PENS.slice(0, 5).forEach((c, i) => f.at(-0.012 + i * 0.006, r + 0.014 + (i % 2) * 0.007, -0.018 + i * 0.009, 0.06 - i * 0.035).put(new THREE.CylinderGeometry(0.0045, 0.0045, 0.15, 6).rotateZ(Math.PI / 2), m.satin(c)));
}
/** Flat case that opens like a book, full of pencils in a row */
export function etui(f: Frame, m: Surfaces, color: string): void {
  f.put(cutout(rounded(0.21, 0.14, 0.03), 0.018, 0.004, 3).rotateX(-Math.PI / 2), m.matt(color), 0, 0.01, 0);
  f.at(0, 0.02, -0.075, 0, 1.15).put(cutout(rounded(0.21, 0.14, 0.03), 0.014, 0.004, 3).rotateX(-Math.PI / 2), m.matt(color), 0, 0, -0.07);
  for (let i = 0; i < 9; i++) f.at(-0.08 + i * 0.02, 0.022, 0.004).put(new THREE.CylinderGeometry(0.0045, 0.0045, 0.105, 6).rotateX(Math.PI / 2), m.satin(PENS[i % 8]!));
}
export function bottle(f: Frame, m: Surfaces, color: string, cap = '#f2f2ee'): void {
  f.put(turned([[0, 0], [0.03, 0], [0.034, 0.006], [0.034, 0.135], [0.03, 0.155], [0.019, 0.168], [0.019, 0.176]], 14), m.satin(color)).put(turned([[0.024, 0.17], [0.025, 0.196], [0.02, 0.205], [0.009, 0.208], [0.009, 0.225], [0, 0.227]], 12), m.satin(cap));
}
export function cup(f: Frame, m: Surfaces, color: string, pens = 5): void {
  f.put(turned([[0.026, 0.002], [0.032, 0], [0.038, 0.095], [0.035, 0.095], [0.03, 0.01], [0, 0.01]], 14), m.satin(color));
  for (let i = 0; i < pens; i++) { const a = (i / pens) * TAU; f.at(Math.cos(a) * 0.017, 0.08, Math.sin(a) * 0.017, -a, 0, -0.16).put(new THREE.CylinderGeometry(0.004, 0.004, 0.15, 6), m.satin(PENS[(i * 3) % 8]!)); }
}
export function gluestick(f: Frame, m: Surfaces): void { f.put(new THREE.CylinderGeometry(0.014, 0.014, 0.07, 10), m.satin('#f4d23a'), 0, 0.035, 0).put(new THREE.CylinderGeometry(0.0148, 0.0148, 0.028, 10), m.satin('#d8362c'), 0, 0.084, 0); }
export function ruler(f: Frame, m: Surfaces, color = '#f0a01c'): void { f.box(0.3, 0.003, 0.034, m.satin(color)); }

// ---------------------------------------------------------------- Library

/** Books in a row, each one a body of its own. Returns where the row ends. */
export function shelfful(f: Frame, m: Surfaces, wide: number, high: number, seed: number, deep = 0.22): void {
  const r = shuffler(seed), low = high * 0.68;
  let x = 0.012, series = 0, same = 0, sameH = 0, sameT = 0;
  while (x < wide - 0.03) {
    if (r() < 0.035 && x > 0.1) { x += 0.05 + r() * 0.1; if (x > wide - 0.08) break; }
    if (series <= 0 && r() < 0.1) { series = 3 + Math.floor(r() * 5); same = Math.floor(r() * print.SPINES); sameH = low + r() * (high - low) * 0.8; sameT = 0.012 + r() * 0.012; }
    const kind = series > 0 ? same : Math.floor(r() * print.SPINES), h = series > 0 ? sameH : low + r() * (high - low), t = series > 0 ? sameT : 0.008 + r() * r() * 0.034;
    series--;
    if (x + t > wide - 0.012) break;
    const lean = r() < 0.12 ? -0.06 - r() * 0.13 : r() < 0.3 ? -0.03 * r() : 0;
    book(f.at(x + t / 2, 0, -r() * 0.02, 0, 0, lean), m, kind, t, h, deep * (0.8 + r() * 0.2));
    x += t + 0.0008 + Math.sin(-lean) * h * 0.55;
  }
}
const bodies = new Map<string, THREE.BufferGeometry>();
/** Standing book, its back towards +z */
export function book(f: Frame, m: Surfaces, kind: number, t: number, h: number, d: number): void {
  const key = [kind, Math.round(t * 500), Math.round(h * 100), Math.round(d * 50)].join();
  let body = bodies.get(key);
  if (!body) {
    const x = t / 2, [u, v, cw, ch] = print.spine(kind), side = [u + cw * 0.5, 1 - v - ch * 0.03];
    const position = [-x, 0, 0, x, 0, 0, x, h, 0, -x, h, 0, /* sides */ x, 0, 0, x, 0, -d, x, h, -d, x, h, 0, -x, 0, -d, -x, 0, 0, -x, h, 0, -x, h, -d, /* top */ -x, h, 0, x, h, 0, x, h, -d, -x, h, -d];
    const normal = [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0];
    const uv = [u, 1 - v - ch, u + cw, 1 - v - ch, u + cw, 1 - v, u, 1 - v, ...Array.from({ length: 12 }, () => side).flat()];
    bodies.set(key, (body = shape(position, normal, Array.from({ length: 4 }, (_, q) => [0, 1, 2, 0, 2, 3].map((k) => k + q * 4)).flat(), uv)));
  }
  f.put(body, m.books, 0, 0, d, false);
}
/** Book lying flat */
export function lying(f: Frame, m: Surfaces, kind: number, w = 0.19, d = 0.26, t = 0.02): void {
  f.box(w - 0.006, t - 0.004, d - 0.008, m.matt('#efe9da'), 0.001, 0.002, 0).box(w, 0.003, d, m.satin(print.spineColor(kind))).box(w, 0.003, d, m.satin(print.spineColor(kind)), 0, t - 0.003, 0).box(0.005, t, d, m.satin(print.spineColor(kind)), -w / 2 + 0.002, 0, 0);
}
/** Book that shows its front, leaning back */
export function facing(f: Frame, m: Surfaces, i: number, h = 0.27, lean = -0.16): void {
  const g = f.at(0, 0, 0, 0, lean), w = h * 0.7;
  g.box(w - 0.004, h - 0.004, 0.014, m.matt('#efe9da'), 0, 0.002, 0).put(sheet(w, h, print.front(i)), m.books, 0, h / 2, 0.0085, false);
}
/** Oak bookcase from the photo. `gaps`: boards left out, counted from the bottom, as [bay, board]. */
export function bookcase(f: Frame, m: Surfaces, bays: number, seed: number, { bay = 1, h = 2.15, boards = 5, deep = 0.3, gaps = [] as [number, number][] } = {}): void {
  const oak = m.oak(), w = bays * bay, plinth = 0.1, rise = (h - plinth - 0.03) / boards, r = shuffler(seed);
  for (let i = 0; i <= bays; i++) f.box(0.03, h, deep, oak, -w / 2 + i * bay, 0, 0, 0.004);
  f.box(w, plinth, deep - 0.03, m.oak('#e8bf8c'), 0, 0, -0.012);
  f.put(sheet(w, h), m.oak('#d8b083'), 0, h / 2, -deep / 2 + 0.006, false);
  for (let i = 0; i < bays; i++) {
    const x = -w / 2 + (i + 0.5) * bay;
    f.box(bay - 0.03, 0.028, deep, oak, x, h - 0.03, 0, 0.003);
    for (let k = 0; k < boards; k++) {
      const y = plinth + k * rise, gap = gaps.some(([a, b]) => a === i && b === k), above = gaps.some(([a, b]) => a === i && b === k + 1);
      if (!gap) f.box(bay - 0.03, 0.024, deep, oak, x, y, 0, 0.003);
      if (gap || above) continue;
      shelfful(f.at(x - bay / 2 + 0.017, y + 0.025, -deep / 2 + 0.02), m, bay - 0.034, rise - 0.055, seed * 100 + i * 10 + k, deep - 0.06);
      if (r() < 0.62) f.at(x - bay * 0.3 + r() * bay * 0.5, y + 0.0125, deep / 2 + 0.002).put(sheet(0.13, 0.03, print.shelfLabel(Math.floor(r() * 8))), m.papers, 0, 0, 0, false);
    }
  }
}
/** The red bench: beech sides with a hole to carry it, ribbed red felt that runs over the edge */
export function bench(f: Frame, m: Surfaces, w = 1.02, d = 0.92, h = 0.36): void {
  const side = rounded(d, h, 0.022), hole = new THREE.Path();
  hole.absarc(0.055, h / 2 - 0.095, 0.017, -Math.PI / 2, Math.PI / 2); hole.absarc(-0.055, h / 2 - 0.095, 0.017, Math.PI / 2, 1.5 * Math.PI); side.holes.push(hole);
  const geometry = cutout(side, 0.032, 0.004, 5).rotateY(Math.PI / 2);
  for (const s of [-1, 1]) f.put(geometry, m.beech('#ffe3b6'), s * (w / 2 - 0.016), h / 2, 0);
  f.put(slab(w - 0.066, 0.035, d - 0.03, 0.012, 0.25), m.red, 0, h - 0.03, 0);
  for (const s of [-1, 1]) f.put(slab(w - 0.066, 0.1, 0.016, 0.005, 0.3), m.red, 0, h - 0.075, s * (d / 2 - 0.022));
}
/** Wide steps for sitting and climbing, built like the bench. The steps rise towards +z. */
export function tribune(f: Frame, m: Surfaces, w: number, steps: { z0: number; z1: number; h: number }[]): void {
  const beech = m.beech('#ffe3b6');
  steps.forEach(({ z0, z1, h }, i) => {
    const below = steps[i - 1]?.h ?? 0;
    f.put(slab(w - 0.08, 0.03, z1 - z0 + 0.02, 0.01, 0.25), m.red, 0, h - 0.015, (z0 + z1) / 2);
    f.put(slab(w - 0.08, 0.07, 0.02, 0.008, 0.25), m.red, 0, h - 0.05, z0);
    f.put(slab(w - 0.08, h - below - 0.08, 0.02, 0.002, 0.3), beech, 0, below + (h - below - 0.08) / 2, z0 + 0.008);
  });
  // Side walls in the shape of the steps
  const outline = new THREE.Shape(), last = steps[steps.length - 1]!, r = 0.03, lift = 0.02;
  outline.moveTo(steps[0]!.z0 - 0.02, 0); let y = 0;
  for (const { z0, h } of steps) { outline.lineTo(z0 - 0.02, h + lift - r); outline.quadraticCurveTo(z0 - 0.02, h + lift, z0 - 0.02 + r, h + lift); y = h + lift; const next = steps[steps.findIndex((s) => s.z0 === z0) + 1]; if (next) outline.lineTo(next.z0 - 0.02, y); }
  outline.lineTo(last.z1, y); outline.lineTo(last.z1, 0); outline.closePath();
  for (const { z0, z1, h } of steps) { const hole = new THREE.Path(), cz = (z0 + z1) / 2; hole.absarc(cz + 0.07, h - 0.13, 0.024, -Math.PI / 2, Math.PI / 2); hole.absarc(cz - 0.07, h - 0.13, 0.024, Math.PI / 2, 1.5 * Math.PI); outline.holes.push(hole); }
  const wall = split(cutout(outline, 0.036, 0.004, 4), 0.28).rotateY(-Math.PI / 2);
  for (const s of [-1, 1]) f.put(wall, beech, s * (w / 2 - 0.018), 0, 0);
}
/** Cuts flat parts along a grid, so that the baked light has enough points and lies evenly on them */
export function split(source: THREE.BufferGeometry, step: number): THREE.BufferGeometry {
  type V = number[]; // position, normal, uv
  const g = source.index ? source.toNonIndexed() : source, p = g.attributes.position!, n = g.attributes.normal!, t = g.attributes.uv!, position: number[] = [], normal: number[] = [], uv: number[] = [], cells = new Map<string, V[][]>();
  /** The part of a polygon on one side of a plane */
  const clip = (list: V[], axis: number, at: number, side: number): V[] => list.flatMap((a, i) => {
    const b = list[(i + 1) % list.length]!, da = (a[axis]! - at) * side, db = (b[axis]! - at) * side, out: V[] = da >= 0 ? [a] : [];
    if (da * db < 0) out.push(a.map((v, k) => v + ((b[k]! - v) * da) / (da - db)));
    return out;
  });
  for (let i = 0; i < p.count; i += 3) {
    let pieces: V[][] = [[0, 1, 2].map((k) => [p.getX(i + k), p.getY(i + k), p.getZ(i + k), n.getX(i + k), n.getY(i + k), n.getZ(i + k), t.getX(i + k), t.getY(i + k)])];
    for (let axis = 0; axis < 3; axis++) pieces = pieces.flatMap((piece) => {
      const values = piece.map((v) => v[axis]!), from = Math.floor(Math.min(...values) / step + 1e-4), to = Math.ceil(Math.max(...values) / step - 1e-4), parts: V[][] = [];
      let rest = piece;
      for (let k = from + 1; k < to; k++) { const part = clip(rest, axis, k * step, -1); if (part.length > 2) parts.push(part); rest = clip(rest, axis, k * step, 1); }
      return rest.length > 2 ? [...parts, rest] : parts;
    });
    for (const piece of pieces) {
      const middle = [0, 1, 2].map((k) => piece.reduce((sum, v) => sum + v[k]!, 0) / piece.length), key = [...middle.map((v) => Math.floor(v / step)), ...piece[0]!.slice(3, 6).map((v) => Math.round(v * 9)), Math.round(piece[0]![2]! * 1000)].join();
      if (cells.has(key)) cells.get(key)!.push(piece); else cells.set(key, [piece]);
    }
  }
  const put = (piece: V[]) => { for (let k = 1; k < piece.length - 1; k++) for (const v of [piece[0]!, piece[k]!, piece[k + 1]!]) { position.push(...v.slice(0, 3)); normal.push(...v.slice(3, 6)); uv.push(...v.slice(6)); } };
  const area = (piece: V[]) => Math.abs(piece.reduce((sum, a, i) => { const c = piece[(i + 1) % piece.length]!; return sum + a[0]! * c[1]! - c[0]! * a[1]!; }, 0)) / 2;
  for (const pieces of cells.values()) {
    const [, , z, nx, ny, nz] = pieces[0]![0]! as [number, number, number, number, number, number];
    if (Math.abs(nz) < 0.99 || pieces.reduce((sum, piece) => sum + area(piece), 0) < step * step * 0.999) { pieces.forEach(put); continue; }
    // Whole cell of a flat front: one clean square instead of splinters
    const all = pieces.flat(), x0 = Math.min(...all.map((v) => v[0]!)), y0 = Math.min(...all.map((v) => v[1]!)), square = [[x0, y0], [x0 + step, y0], [x0 + step, y0 + step], [x0, y0 + step]].map(([x, y]) => [x!, y!, z, nx, ny, nz, 0, 0]);
    put(nz > 0 ? square : square.reverse());
  }
  return mergeVertices(shape(position, normal, Array.from({ length: position.length / 3 }, (_, i) => i), uv), 0.0005);
}
/** Flat round rug with enough points for the baked light */
export function disc(radius: number, sides: number): THREE.BufferGeometry {
  const g = new THREE.RingGeometry(0.001, radius, sides, 6), p = g.attributes.position!, uv = g.attributes.uv!;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / radius / 2 + 0.5, p.getY(i) / radius / 2 + 0.5);
  return g.rotateX(-Math.PI / 2);
}
export function cushion(f: Frame, m: Surfaces, tint: string, w = 0.42, thick = 0.15): void {
  const g = new THREE.BoxGeometry(2, 2, 2, 7, 3, 7), p = g.attributes.position!;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), full = Math.sqrt(Math.max(0, (1 - x ** 4) * (1 - z ** 4))), pinch = 1 - 0.1 * (1 - Math.abs(x * z)) * Math.max(Math.abs(x), Math.abs(z)) ** 6;
    p.setXYZ(i, (x * pinch * w) / 2, (y * (0.12 + 0.88 * full) * thick) / 2, (z * pinch * w) / 2);
  }
  g.computeVertexNormals();
  f.put(g, m.matt(tint));
}
/** Round seat pad for the morning circle */
export function pad(f: Frame, m: Surfaces, tint: string): void { f.put(turned([[0, 0.055], [0.12, 0.052], [0.18, 0.045], [0.2, 0.03], [0.19, 0.008], [0.16, 0]].reverse() as [number, number][], 18), m.matt(tint)).put(new THREE.SphereGeometry(0.014, 6, 4), m.matt('#fff'), 0, 0.055, 0); }

// ---------------------------------------------------------------- Storage

/** Magazine file: slanted, with a hole for the finger */
export function file(f: Frame, m: Surfaces, tint: string): void {
  const s = new THREE.Shape(); s.moveTo(-0.12, 0); s.lineTo(0.12, 0); s.lineTo(0.12, 0.12); s.lineTo(-0.02, 0.29); s.lineTo(-0.12, 0.29); s.closePath();
  const satin = m.satin(tint);
  for (const x of [-0.036, 0.036]) f.put(new THREE.ShapeGeometry(s).rotateY(x < 0 ? -Math.PI / 2 : Math.PI / 2).scale(1, 1, x < 0 ? 1 : -1), satin, x, 0, 0);
  f.box(0.074, 0.12, 0.003, satin, 0, 0, 0.12).box(0.074, 0.29, 0.003, satin, 0, 0, -0.12);
  f.put(sheet(0.05, 0.05, print.PAPER), m.papers, 0, 0.065, 0.1222, false);
  for (let i = 0; i < 4; i++) f.box(0.012, 0.21, 0.2, m.matt(['#fdfcf6', '#8fc3e8', '#f4d98a', '#f0f0ea'][i]!), -0.024 + i * 0.016, 0.004, -0.01);
}
/** Plastic box with a rim, handle and label */
export function crate(f: Frame, m: Surfaces, tint: string, w = 0.36, h = 0.2, d = 0.34, label = -1): void {
  const satin = m.satin(tint);
  f.put(slab(w - 0.03, h, d - 0.03, 0.02), satin, 0, h / 2, 0).put(slab(w, 0.022, d, 0.008), satin, 0, h - 0.011, 0);
  f.box(0.1, 0.022, 0.008, m.matt('#3a3a3a'), 0, h - 0.062, d / 2 - 0.018);
  if (label >= 0) f.put(sheet(0.16, 0.055, print.boxLabel(label)), m.papers, 0, h * 0.36, d / 2 - 0.0135, false);
}
/** Low open shelf: beech boxes, `rows` high */
export function openShelf(f: Frame, m: Surfaces, columns: number, rows: number, cw: number, ch: number, deep: number): void {
  const beech = m.beech(), w = columns * cw, h = rows * ch + 0.06;
  for (let i = 0; i <= columns; i++) f.box(0.024, h, deep, beech, -w / 2 + i * cw, 0, 0, 0.004);
  for (let k = 0; k <= rows; k++) f.box(w - 0.024, 0.024, deep - 0.004, beech, 0, 0.05 + k * ch - (k ? 0.012 : 0), 0, 0.003);
  f.box(w - 0.03, 0.05, deep - 0.05, m.matt('#5a4a38'), 0, 0, -0.01).put(sheet(w, h, undefined, columns * 2, rows * 2), m.beech('#efe0c4'), 0, h / 2, -deep / 2 + 0.004, false);
  f.put(slab(w + 0.04, 0.03, deep + 0.03, 0.006), beech, 0, h + 0.01, 0);
}
/** White cupboard doors with bow handles in a yellow wooden frame, as behind the tables in the photo */
export function cupboard(f: Frame, m: Surfaces, doors: number, dw: number, h: number, deep: number): void {
  const w = doors * dw + 0.1, yellow = m.beech('#ffd68c'), white = m.satin('#f3f2ee');
  f.box(w, h, deep, yellow, 0, 0, 0, 0.006);
  for (let i = 0; i < doors; i++) for (const [y, dh] of [[0.12, h * 0.6], [0.14 + h * 0.6, h * 0.4 - 0.2]] as const) {
    const x = -w / 2 + 0.05 + (i + 0.5) * dw, side = i % 2 ? -1 : 1;
    f.box(dw - 0.012, dh, 0.02, white, x, y, deep / 2 + 0.008, 0.005);
    const hx = x + side * (dw / 2 - 0.05), hy = y > 1 ? y + 0.12 : y + dh - 0.2;
    f.put(pipe([[hx, hy - 0.05, deep / 2 + 0.016], [hx, hy - 0.05, deep / 2 + 0.05], [hx, hy + 0.05, deep / 2 + 0.05], [hx, hy + 0.05, deep / 2 + 0.016]], 0.005, 0.02, 6), m.steel()).put(new THREE.CylinderGeometry(0.011, 0.011, 0.006, 10).rotateX(Math.PI / 2), m.steel('#9a9a9a'), hx, hy + 0.1, deep / 2 + 0.02);
  }
}
/** German school satchel, seen from its front. It hangs from y = 0. */
export function satchel(f: Frame, m: Surfaces, i: number): void {
  const color = print.BAGS[i % 6]!, cloth = m.matt(color), edge = m.matt('#22252b'), w = 0.32, h = 0.37, d = 0.17;
  const g = f.at(0, -h - 0.05, d / 2 + 0.02);
  g.put(cutout(rounded(w, h, 0.05, 0, h / 2), d, 0.02, 3), cloth);
  g.put(cutout(rounded(w + 0.012, h * 0.6, 0.05, 0, h * 0.71), 0.02, 0.005, 3), cloth, 0, 0, d / 2 + 0.004).put(sheet(0.2, 0.19, print.motif(i % 6)), m.papers, 0, h * 0.72, d / 2 + 0.0155, false);
  for (const s of [-1, 1]) { g.put(slab(0.05, 0.17, 0.12, 0.015), edge, s * (w / 2 + 0.018), 0.1, 0); g.box(0.03, 0.05, 0.012, m.steel('#d8dde0'), s * 0.085, h * 0.36, d / 2 + 0.014); }
  g.box(w * 0.8, 0.026, 0.006, m.gloss('#e6f04a'), 0, 0.055, d / 2 + 0.002).box(w + 0.02, 0.03, d * 0.9, edge, 0, -0.004, 0, 0.008);
  g.put(pipe([[-0.05, h - 0.01, 0], [-0.05, h + 0.05, 0], [0.05, h + 0.05, 0], [0.05, h - 0.01, 0]], 0.009, 0.04, 6), edge);
}
/** Gym bag on a cord */
export function pouch(f: Frame, m: Surfaces, tint: string): void {
  f.at(0, -0.62, 0.09).put(turned([[0, 0], [0.08, 0.004], [0.125, 0.05], [0.135, 0.14], [0.12, 0.24], [0.07, 0.31], [0.028, 0.335], [0.05, 0.37]], 14).scale(1, 1, 0.62), m.matt(tint)).put(turned([[0.031, 0.328], [0.036, 0.336], [0.031, 0.344]], 10).scale(1, 1, 0.7), m.matt('#fff'));
  for (const s of [-1, 1]) f.put(pipe([[s * 0.024, -0.29, 0.09], [s * 0.03, -0.12, 0.06], [0, 0.005, 0.03]], 0.004, 0.05, 5), m.matt('#fff'));
}
/** Pair of slippers for the classroom */
export function slippers(f: Frame, m: Surfaces, tint: string): void {
  for (const s of [-1, 1]) { const g = f.at(s * 0.05, 0, 0, s * 0.06); g.put(cutout(rounded(0.075, 0.19, 0.036), 0.016, 0, 3).rotateX(-Math.PI / 2), m.matt('#e9e3d4'), 0, 0.009, 0).put(new THREE.SphereGeometry(0.04, 8, 4, 0, TAU, 0, Math.PI / 2).scale(0.92, 1.05, 1.5), m.matt(tint), 0, 0.016, 0.034); }
}
export function globe(f: Frame, m: Surfaces): THREE.BufferGeometry {
  f.put(turned([[0, 0], [0.095, 0], [0.1, 0.012], [0.05, 0.026], [0.014, 0.04], [0.012, 0.075]].concat([[0, 0.075]]) as [number, number][], 20), m.beech('#eccb9c'));
  const arc: [number, number, number][] = Array.from({ length: 13 }, (_, i) => { const a = -Math.PI / 2 + 0.41 - (i / 12) * Math.PI; return [Math.cos(a) * 0.168, 0.245 + Math.sin(a) * 0.168, 0]; });
  f.put(pipe([[0, 0.07, 0], ...arc], 0.006, 0.02, 6), m.steel('#d8b868'));
  const [x, y, w, h] = print.GLOBE, ball = new THREE.SphereGeometry(0.152, 28, 18), uv = ball.attributes.uv!;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, x + uv.getX(i) * w, 1 - y - (1 - uv.getY(i)) * h);
  return ball;
}

// ---------------------------------------------------------------- Scenes

/** Giant counting frame, ten rods with ten beads. Stands on the floor, 1.5 m wide. */
export function abacus(f: Frame, m: Surfaces): void {
  const w = 1.5, h = 1.62, beech = m.beech('#ffe3b6'), r = shuffler(3), bead = new THREE.SphereGeometry(0.052, 9, 5).scale(0.72, 1, 1);
  for (const s of [-1, 1]) f.box(0.07, h, 0.07, beech, s * (w / 2), 0, 0, 0.012).box(0.09, 0.06, 0.5, beech, s * (w / 2), 0, 0, 0.015);
  f.box(w, 0.07, 0.06, beech, 0, h - 0.09, 0, 0.012).box(w, 0.07, 0.06, beech, 0, 0.2, 0, 0.012);
  for (let k = 0; k < 10; k++) {
    const y = 0.35 + k * 0.121, moved = k === 9 ? 10 : [7, 0, 3, 10, 5, 8, 2, 6, 4][k]!;
    f.put(new THREE.CylinderGeometry(0.007, 0.007, w - 0.05, 6).rotateZ(Math.PI / 2), m.steel(), 0, y, 0);
    for (let i = 0; i < 10; i++) f.at(i < moved ? -w / 2 + 0.082 + i * 0.077 : w / 2 - 0.082 - (9 - i) * 0.077, y, 0, 0, r() * 3).put(bead, m.satin(i < 5 ? '#d8362c' : '#2f6fc0'));
  }
}
export function die(f: Frame, m: Surfaces, s: number, order: number[]): void {
  f.put(slab(s, s, s, s * 0.06), m.matt('#f7f5ee'), 0, s / 2, 0);
  const face = (i: number) => sheet(s * 0.86, s * 0.86, print.dice(order[i]!)), g = f.at(0, s / 2, 0), out = s / 2 + 0.001;
  for (let k = 0; k < 4; k++) g.at(0, 0, 0, (k * Math.PI) / 2).put(face(k), m.papers, 0, 0, out, false);
  g.at(0, 0, 0, 0, -Math.PI / 2).put(face(4), m.papers, 0, 0, out, false);
}
/** Table with solids to touch */
export function solids(f: Frame, m: Surfaces): void {
  f.at(-0.42, 0, 0.02).put(new THREE.ConeGeometry(0.085, 0.2, 20), m.satin('#3c9a50'), 0, 0.1, 0);
  f.at(-0.2, 0, -0.1).put(new THREE.CylinderGeometry(0.07, 0.07, 0.2, 20), m.satin('#e8792a'), 0, 0.1, 0);
  f.at(0, 0, 0.06).put(new THREE.SphereGeometry(0.085, 20, 14), m.satin('#d8362c'), 0, 0.085, 0);
  f.at(0.2, 0, -0.08, 0.4).box(0.15, 0.15, 0.15, m.satin('#2f78c8'), 0, 0, 0, 0.006);
  f.at(0.43, 0, 0.02, 0.6).put(new THREE.ConeGeometry(0.12, 0.17, 4).toNonIndexed(), m.satin('#f0b01c'), 0, 0.085, 0);
}
/** Column chart made of cubes that click together */
export function towers(f: Frame, m: Surfaces, list: number[]): void {
  list.forEach((n, i) => { for (let k = 0; k < n; k++) { f.at(i * 0.075, k * 0.0505, 0).box(0.05, 0.05, 0.05, m.satin(print.TILES[(i * 2) % 10]!), 0, 0, 0, 0.004); } f.put(new THREE.CylinderGeometry(0.014, 0.014, 0.012, 8), m.satin(print.TILES[(i * 2) % 10]!), i * 0.075, n * 0.0505 + 0.005, 0); });
}
export const BUS = { long: 2.7, wide: 1.5, high: 1.92 };
/** School bus that the class built out of cardboard. Drives towards -x, open at the back, so that children can get in. */
export function bus(f: Frame, m: Surfaces): void {
  const { long, wide, high } = BUS, yellow = m.matt('#f5b312'), black = m.matt('#26262a'), card = m.matt('#c49a66'), hood = 0.5, x0 = -long / 2 + hood, t = 0.03;
  for (const s of [-1, 1]) {
    const wall = new THREE.Shape(); // side with holes for windows, wheel arches cut out
    wall.moveTo(x0, 0.14); for (const wx of [x0 + 0.24, long / 2 - 0.52]) { wall.lineTo(wx - 0.25, 0.14); wall.absarc(wx, 0.2, 0.25, Math.PI, 0, true); wall.lineTo(wx + 0.25, 0.14); }
    wall.lineTo(long / 2, 0.14); wall.lineTo(long / 2, high - 0.1); wall.quadraticCurveTo(long / 2, high, long / 2 - 0.12, high); wall.lineTo(x0 + 0.1, high); wall.quadraticCurveTo(x0, high, x0, high - 0.1); wall.closePath();
    for (let i = 0; i < 4; i++) { const a = x0 + 0.12 + i * 0.52, hole = new THREE.Path(); hole.moveTo(a, 1.02); hole.lineTo(a + 0.42, 1.02); hole.lineTo(a + 0.42, 1.5); hole.lineTo(a, 1.5); hole.closePath(); wall.holes.push(hole); }
    f.put(split(cutout(wall, t, 0, 5), 0.32), yellow, 0, 0, s * (wide / 2 - t / 2));
    for (const y of [0.6, 0.86]) f.box(long - hood, 0.035, 0.006, black, hood / 2, y, s * (wide / 2 + 0.002));
    f.at(hood / 2 + 0.06, 1.71, s * (wide / 2 + 0.004), s > 0 ? 0 : Math.PI).put(sheet(1.7, 0.2, print.BUS_SIGN), m.papers, 0, 0, 0, false);
    f.at(hood / 2 + 0.05, 0.735, s * (wide / 2 + 0.004), s > 0 ? 0 : Math.PI).put(sheet(0.52, 0.156, print.PLATE), m.papers, 0, 0, 0, false);
    for (const wx of [x0 + 0.24, long / 2 - 0.52]) f.at(wx, 0.215, s * (wide / 2 - 0.02)).put(new THREE.CylinderGeometry(0.215, 0.215, 0.09, 24).rotateX(Math.PI / 2), black).put(new THREE.CylinderGeometry(0.1, 0.1, 0.1, 16).rotateX(Math.PI / 2), m.satin('#cfcfcf')).put(new THREE.CylinderGeometry(0.03, 0.03, 0.115, 8).rotateX(Math.PI / 2), m.satin('#d8362c'));
  }
  // Open at the top, so that the driver can be seen: a piece of roof in front, strips behind
  f.put(slab(0.42, t, wide - 0.05, 0.004, 0.4), yellow, x0 + 0.23, high - 0.02, 0);
  for (const i of [1, 2, 3]) f.put(slab(0.1, t, wide - 0.05, 0.004, 0.4), yellow, x0 + 0.07 + i * 0.52, high - 0.02, 0);
  f.put(slab(0.22, t, wide - 0.05, 0.004, 0.4), yellow, long / 2 - 0.16, high - 0.02, 0);
  // Front with windscreen, bonnet, grille and lamps
  f.box(t, 0.9, wide - 0.05, yellow, x0 + 0.015, 0.14).box(t, 0.42, wide - 0.05, yellow, x0 + 0.015, 1.5);
  for (const z of [-wide / 2 + 0.06, 0, wide / 2 - 0.06]) f.box(t, 0.5, z ? 0.08 : 0.04, yellow, x0 + 0.015, 1.02, z);
  f.put(slab(hood + 0.02, 0.66, wide - 0.18, 0.05, 0.3), yellow, x0 - hood / 2, 0.5, 0);
  const nose = x0 - hood + 0.01;
  f.box(0.02, 0.3, 0.7, black, nose - 0.005, 0.42); for (let i = 0; i < 4; i++) f.box(0.012, 0.022, 0.64, m.satin('#cfcfcf'), nose - 0.018, 0.47 + i * 0.06);
  for (const s of [-1, 1]) f.at(nose, 0.57, s * 0.5).put(new THREE.CylinderGeometry(0.085, 0.085, 0.03, 18).rotateZ(Math.PI / 2), m.gloss('#fff6cf')).put(new THREE.TorusGeometry(0.088, 0.012, 6, 18).rotateY(Math.PI / 2), black, -0.012);
  f.box(0.07, 0.11, wide - 0.06, black, nose - 0.02, 0.19, 0, 0.02);
  for (const [z, c] of [[-0.5, '#e0402f'], [-0.32, '#f0a01c'], [0.32, '#f0a01c'], [0.5, '#e0402f']] as const) f.at(x0 - 0.012, 1.71, z).put(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 14).rotateZ(Math.PI / 2), m.gloss(c));
  const octagon = new THREE.CircleGeometry(0.162, 8, Math.PI / 8), [su, sv, sw, sh] = print.STOP, at = octagon.attributes.uv!;
  for (let i = 0; i < at.count; i++) at.setXY(i, su + at.getX(i) * sw, 1 - sv - sh + at.getY(i) * sh);
  // Stop sign on its arm, steering wheel, seats made of boxes
  f.at(x0 + 0.02, 0.98, wide / 2 + 0.16).put(new THREE.CylinderGeometry(0.17, 0.17, 0.012, 8, 1).rotateY(Math.PI / 8).rotateX(Math.PI / 2).rotateY(-Math.PI / 2), m.satin('#c8261f')).at(-0.008, 0, 0, -Math.PI / 2).put(octagon, m.papers, 0, 0, 0, false);
  f.at(x0 + 0.2, 0.92, 0.3, 0, 0, 0.5).put(new THREE.TorusGeometry(0.16, 0.017, 6, 20).rotateX(Math.PI / 2), black).put(new THREE.CylinderGeometry(0.016, 0.016, 0.32, 6), black, 0, -0.16, 0).box(0.3, 0.014, 0.03, black);
  f.box(0.3, 0.34, 0.4, card, x0 + 0.62, 0, 0.42, 0.01).box(0.06, 0.4, 0.4, card, x0 + 0.77, 0.32, 0.42, 0.01);
  f.box(0.3, 0.34, 0.36, card, x0 + 1.25, 0, 0.5, 0.01).box(0.06, 0.4, 0.36, card, x0 + 1.4, 0.32, 0.5, 0.01);
}
/** Little reading house with a gable roof, open towards -z */
export function house(f: Frame, m: Surfaces, w: number, d: number, eaves: number, ridge: number): void {
  const beech = m.beech('#fff0d2'), roof = m.matt('#2f6f8f');
  const end = (door: boolean) => {
    const s = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(w / 2, eaves), new THREE.Vector2(0, ridge), new THREE.Vector2(-w / 2, eaves)]);
    if (door) { const a = w * 0.36, p = new THREE.Path(); p.moveTo(-a, 0.002); p.lineTo(a, 0.002); p.lineTo(a, eaves - a + 0.32); p.absarc(0, eaves - a + 0.32, a, 0, Math.PI); p.lineTo(-a, 0.002); s.holes.push(p); }
    return split(cutout(s, 0.03, 0, 8), 0.28);
  };
  f.put(end(true), beech, 0, 0, -d / 2 + 0.015).put(end(false), beech, 0, 0, d / 2 - 0.015);
  for (const s of [-1, 1]) {
    // Wall with a round window
    const side = new THREE.Shape([new THREE.Vector2(-d / 2 + 0.03, 0), new THREE.Vector2(d / 2 - 0.03, 0), new THREE.Vector2(d / 2 - 0.03, eaves), new THREE.Vector2(-d / 2 + 0.03, eaves)]), hole = new THREE.Path(); hole.absarc(0, 1.05, 0.2, 0, TAU); side.holes.push(hole);
    f.at(s * (w / 2 - 0.015), 0, 0, Math.PI / 2).put(split(cutout(side, 0.03, 0, 10), 0.28), beech).put(new THREE.TorusGeometry(0.205, 0.018, 6, 24), m.matt('#d8362c'), 0, 1.05, s * 0.016);
    const slope = Math.hypot(w / 2, ridge - eaves), angle = Math.atan2(ridge - eaves, w / 2);
    f.at((s * w) / 4, (eaves + ridge) / 2 + 0.03, 0, 0, 0, -s * angle).put(slab(slope + 0.2, 0.04, d + 0.16, 0.008, 0.3), roof, s * 0.08, 0, 0);
  }
}
/** Sorting station: der, die, das in the colours that German learners know */
export function sorting(f: Frame, m: Surfaces, duck: Model): void {
  const skins: Skin[] = [m.satin('#2f6fc0'), m.satin('#d8362c'), m.satin('#3c9a50')];
  skins.forEach((color, i) => {
    const g = f.at((i - 1) * 0.5, 0, 0), word = sheet(0.3, 0.15, [print.ARTICLES[0] + 0.012, print.ARTICLES[1] + (28 + i * 103) / 1024, 74 / 1024, 58 / 1024]);
    for (const [w, d, x, z] of [[0.44, 0.02, 0, 0.17], [0.44, 0.02, 0, -0.17], [0.02, 0.32, 0.21, 0], [0.02, 0.32, -0.21, 0]] as const) g.box(w, 0.26, d, color, x, 0.34, z, 0.004);
    g.box(0.42, 0.02, 0.34, color, 0, 0.34, 0);
    g.put(word, m.posters, 0, 0.47, 0.1815, false).at(0, 0, 0, Math.PI).put(word, m.posters, 0, 0.47, 0.1815, false);
  });
  for (const x of [-0.7, 0.7]) f.box(0.05, 0.34, 0.34, m.beech(), x, 0, 0, 0.006); f.box(1.5, 0.03, 0.38, m.beech(), 0, 0.31, 0, 0.006);
  // der Ball, die Ente, das Buch
  f.at(-0.55, 0.45, 0).put(new THREE.SphereGeometry(0.1, 18, 12), m.satin('#e8792a')); f.at(-0.42, 0.42, 0.05).put(new THREE.SphereGeometry(0.06, 14, 10), m.satin('#8fc93a'));
  f.at(0.02, 0.4, 0, 0.5, 0, 0, 0.72).model(duck);
  lying(f.at(0.52, 0.5, 0, 0.3, 0.5), m, 9, 0.17, 0.22, 0.025); lying(f.at(0.45, 0.42, 0.02, -0.4, 0.2), m, 12, 0.17, 0.22, 0.025);
}
