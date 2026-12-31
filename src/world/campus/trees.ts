import * as THREE from 'three';
import { seeded, type Random } from '../../games/questions';
import { Mold, type V3 } from './mold';

export type Kind = 'ginkgo' | 'maple' | 'oak' | 'locust' | 'linden' | 'conifer' | 'magnolia' | 'birch';
export interface Tree { x: number; y: number; z: number; kind: Kind; size: number; yaw: number; tint: string }
/** Which leaves of the atlas, height of the tree, where the crown starts, its radius, number of branches and leaf cards */
interface Species { tile: number; h: number; clear: number; r: number; stem: number; branches: number; cards: number; card: number; rise: number; shape: (t: number) => number; tints: string[]; bark: string; droop?: number }
const dome = (t: number) => Math.sqrt(Math.max(0, 1 - (t * 1.16 - 0.3) ** 2 * 1.32)), cone = (t: number) => 1 - t * 0.93, egg = (t: number) => Math.sin(Math.PI * Math.min(1, t * 0.78 + 0.2)) ** 0.8;
export const SPECIES: Record<Kind, Species> = {
  ginkgo: { tile: 0, h: 8.6, clear: 0.25, r: 2.3, stem: 0.14, branches: 17, cards: 330, card: 1, rise: 0.95, shape: (t) => egg(t) * (1 - t * 0.25), tints: ['#ffd21a', '#ffd92e', '#ffc814', '#ffe04a'], bark: '#b9ab98' },
  maple: { tile: 1, h: 9.5, clear: 0.27, r: 3.4, stem: 0.17, branches: 15, cards: 360, card: 1.25, rise: 0.7, shape: egg, tints: ['#d4472f', '#de5a35', '#bd3d30', '#e6743a', '#c94d30'], bark: '#8f857a' },
  oak: { tile: 3, h: 16, clear: 0.3, r: 7.2, stem: 0.42, branches: 19, cards: 620, card: 2.1, rise: 0.5, shape: dome, tints: ['#b5652a', '#9d4a24', '#c98a35', '#a87a30', '#8f7a35'], bark: '#7d7064' },
  locust: { tile: 2, h: 9.2, clear: 0.3, r: 4.2, stem: 0.15, branches: 13, cards: 340, card: 1.35, rise: 0.75, shape: (t) => 0.45 + 0.6 * Math.sin(Math.PI * Math.min(1, t * 0.85 + 0.1)), tints: ['#d9c03a', '#c9bf45', '#e3bd2f', '#b9b547'], bark: '#6f655b' },
  linden: { tile: 3, h: 13, clear: 0.27, r: 4.3, stem: 0.24, branches: 18, cards: 470, card: 1.65, rise: 0.7, shape: egg, tints: ['#8f9a3f', '#a8a042', '#c7a53a', '#7f8f3c', '#d0923a'], bark: '#80756a' },
  conifer: { tile: 4, h: 12.5, clear: 0.05, r: 2.9, stem: 0.2, branches: 30, cards: 520, card: 1.55, rise: -0.05, shape: cone, tints: ['#4c6b45', '#56754a', '#45633f', '#5f7a4b'], bark: '#6d5a4c', droop: 0.35 },
  magnolia: { tile: 5, h: 7.4, clear: 0.05, r: 2.7, stem: 0.16, branches: 15, cards: 380, card: 1.05, rise: 0.55, shape: (t) => egg(t) * 0.95 + 0.05, tints: ['#4d6b3a', '#587542', '#446136'], bark: '#877c70' },
  birch: { tile: 2, h: 11, clear: 0.34, r: 2.5, stem: 0.11, branches: 13, cards: 170, card: 1, rise: 1, shape: egg, tints: ['#d8a93a', '#c98f35', '#e0bb4c'], bark: '#cbbfae' },
};
export const KINDS = Object.keys(SPECIES) as Kind[];
const COLS = 4, ROWS = 2, BARK = 7;
/** Corners of a picture in the atlas */
const tile = (i: number, u: number, v: number): [number, number] => [((i % COLS) + 0.02 + u * 0.96) / COLS, 1 - (Math.floor(i / COLS) + 0.02 + (1 - v) * 0.96) / ROWS];

let atlas: THREE.DataTexture | null = null;
/** Twigs with leaves, drawn in shades of grey. The tree gives them their colour. */
export function leafAtlas(): THREE.DataTexture {
  if (atlas) return atlas;
  const S = 512, c = Object.assign(document.createElement('canvas'), { width: S * COLS, height: S * ROWS }).getContext('2d', { willReadFrequently: true })!, r = seeded(3);
  const grey = (v: number) => { const k = Math.round(255 * v); return `rgb(${k},${k},${k})`; };
  const shapes: ((c: CanvasRenderingContext2D, s: number) => void)[] = [
    (c, s) => { c.moveTo(0, s * 0.5); c.quadraticCurveTo(-s * 0.2, 0, -s * 0.62, -s * 0.25); c.quadraticCurveTo(-s * 0.4, -s * 0.62, -s * 0.05, -s * 0.52); c.lineTo(0, -s * 0.36); c.lineTo(s * 0.05, -s * 0.52); c.quadraticCurveTo(s * 0.4, -s * 0.62, s * 0.62, -s * 0.25); c.quadraticCurveTo(s * 0.2, 0, 0, s * 0.5); },
    (c, s) => { const p = [[0, 0.5], [0.1, 0.2], [0.42, 0.3], [0.36, 0.08], [0.62, -0.08], [0.4, -0.16], [0.46, -0.44], [0.2, -0.28], [0, -0.68], [-0.2, -0.28], [-0.46, -0.44], [-0.4, -0.16], [-0.62, -0.08], [-0.36, 0.08], [-0.42, 0.3], [-0.1, 0.2]]; p.forEach(([x, y], i) => (i ? c.lineTo(x! * s, y! * s) : c.moveTo(x! * s, y! * s))); },
    (c, s) => { c.ellipse(0, 0, s * 0.22, s * 0.5, 0, 0, 7); },
    (c, s) => { c.moveTo(0, s * 0.6); for (const [x, y] of [[0.24, 0.3], [0.18, 0.18], [0.36, 0.02], [0.24, -0.1], [0.32, -0.3], [0.14, -0.38], [0, -0.6], [-0.14, -0.38], [-0.32, -0.3], [-0.24, -0.1], [-0.36, 0.02], [-0.18, 0.18], [-0.24, 0.3]] as const) c.lineTo(x * s, y * s); },
    () => {}, (c, s) => { c.ellipse(0, 0, s * 0.27, s * 0.58, 0, 0, 7); },
  ];
  const at = (i: number, draw: () => void) => { c.save(); c.beginPath(); c.rect((i % COLS) * S, Math.floor(i / COLS) * S, S, S); c.clip(); c.translate(((i % COLS) + 0.5) * S, (Math.floor(i / COLS) + 0.5) * S); draw(); c.restore(); };
  const count = [250, 250, 440, 330, 0, 210], size = [34, 37, 28, 33, 0, 50];
  for (const i of [0, 1, 2, 3, 5]) at(i, () => {
    c.strokeStyle = grey(0.42); c.lineCap = 'round';
    for (let k = 0; k < 9; k++) { const a = r() * 6.283, l = 130 + r() * 90; c.lineWidth = 2.5 + r() * 3; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(Math.cos(a) * l * 0.5 + r() * 40 - 20, Math.sin(a) * l * 0.5 + r() * 40 - 20, Math.cos(a) * l, Math.sin(a) * l); c.stroke(); }
    for (let k = 0; k < count[i]!; k++) {
      const a = r() * 6.283, d = Math.sqrt(r()) * 205, s = size[i]! * (0.7 + r() * 0.55), v = 0.62 + (k / count[i]!) * 0.28 + r() * 0.1; // the last ones lie on top and are lighter
      c.save(); c.translate(Math.cos(a) * d, Math.sin(a) * d); c.rotate(r() * 6.283); c.scale(1, 0.62 + r() * 0.38);
      c.beginPath(); shapes[i]!(c, s); c.fillStyle = grey(v); c.fill();
      c.beginPath(); c.moveTo(0, s * 0.42); c.lineTo(0, -s * 0.4); c.strokeStyle = grey(v * 0.86); c.lineWidth = 1.2; c.stroke();
      c.restore();
    }
  });
  at(4, () => { // Fir branch: needles along a few twigs
    c.lineCap = 'round';
    const twig = (x: number, y: number, a: number, l: number) => {
      c.strokeStyle = grey(0.4); c.lineWidth = 5; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke();
      for (let s = 0.04; s < 1; s += 0.022) for (const side of [-1, 1]) { const px = x + Math.cos(a) * l * s, py = y + Math.sin(a) * l * s, b = a + side * (0.75 + r() * 0.45), n = 24 + r() * 20; c.strokeStyle = grey(0.58 + r() * 0.42); c.lineWidth = 4; c.beginPath(); c.moveTo(px, py); c.lineTo(px + Math.cos(b) * n, py + Math.sin(b) * n); c.stroke(); }
    };
    twig(-235, 0, 0, 455);
    for (let k = 0; k < 7; k++) for (const side of [-1, 1]) { const x = -190 + k * 54; twig(x, 0, side * (0.75 + r() * 0.2), 190 - k * 19); }
  });
  at(6, () => { // Tuft of tall grass, rooted at the lower edge
    c.lineCap = 'round';
    for (let k = 0; k < 150; k++) { const x = (r() - 0.5) * 120, to = x * 2.4 + (r() - 0.5) * 190, h = 250 + r() * 220; c.strokeStyle = grey(0.55 + r() * 0.45); c.lineWidth = 3 + r() * 3.4; c.beginPath(); c.moveTo(x, 256); c.quadraticCurveTo(x * 1.2, 256 - h * 0.6, to, 256 - h); c.stroke(); }
  });
  at(BARK, () => {
    c.fillStyle = grey(0.7); c.fillRect(-256, -256, 512, 512);
    for (let k = 0; k < 900; k++) { const x = -256 + r() * 512, y = -270 + r() * 540, h = 20 + r() * 90; c.strokeStyle = r() < 0.6 ? `rgba(40,34,30,${0.15 + r() * 0.35})` : `rgba(255,250,240,${0.1 + r() * 0.25})`; c.lineWidth = 2 + r() * 5; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + r() * 16 - 8, y + h / 2, x + r() * 10 - 5, y + h); c.stroke(); }
  });
  const { data } = c.getImageData(0, 0, S * COLS, S * ROWS), flipped = new Uint8Array(data.length), row = S * COLS * 4;
  for (let i = 0; i < data.length; i += 4) if (data[i + 3]! < 8) data[i] = data[i + 1] = data[i + 2] = 190; // no dark edges around the leaves
  for (let y = 0; y < S * ROWS; y++) flipped.set(data.subarray(y * row, (y + 1) * row), (S * ROWS - 1 - y) * row);
  atlas = new THREE.DataTexture(flipped, S * COLS, S * ROWS);
  Object.assign(atlas, { colorSpace: THREE.SRGBColorSpace, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 4, needsUpdate: true });
  return atlas;
}

const none = new THREE.MeshBasicMaterial();
/** Pipe with bark from the atlas */
function limb(m: Mold, color: string, points: V3[], radii: number[], sides: number): void {
  const n = points.length;
  for (let i = 0; i < n - 1; i++) {
    const part = new Mold();
    part.pipe(none, color, [points[i]!, points[i + 1]!], [radii[i]!, radii[i + 1]!], sides);
    const [mesh] = part.pour(new THREE.Group()), uv = mesh!.geometry.attributes.uv!, w = sides + 1;
    for (let k = 0; k < uv.count; k++) uv.setXY(k, ...tile(BARK, (k % w) / sides, k < w ? i % 2 : 1 - (i % 2)));
    m.add(none, color, mesh!.geometry);
  }
}
interface Card { at: V3; out: THREE.Vector3; size: number; light: number; up?: boolean }
/** Leaves on small squares. All light comes from the direction in which the crown points there, which makes it look round. */
function cards(m: Mold, index: number, list: Card[], r: Random): void {
  const p: number[] = [], n: number[] = [], uv: number[] = [], c: number[] = [], index2: number[] = [], q = new THREE.Quaternion(), turn = new THREE.Quaternion(), v = new THREE.Vector3(), front = new THREE.Vector3(0, 0, 1);
  for (const { at, out, size, light, up } of list) {
    const k = p.length / 3;
    if (up) q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * 6.283);
    else { v.set(out.x + (r() - 0.5) * 1.5, out.y * 0.6 + (r() - 0.5) * 1.3, out.z + (r() - 0.5) * 1.5).normalize(); q.setFromUnitVectors(front, v).multiply(turn.setFromAxisAngle(front, r() * 6.283)); }
    for (const [x, y] of [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]] as const) {
      v.set(x * size, up ? (y + 0.5) * size : y * size, 0).applyQuaternion(q);
      p.push(at[0] + v.x, at[1] + v.y, at[2] + v.z); n.push(out.x, out.y, out.z); uv.push(...tile(index, x + 0.5, y + 0.5)); c.push(light, light, light);
    }
    index2.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index2);
  // `add` gives one colour to everything, so every brightness goes in on its own
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  m.add(none, '#fff', g);
}
/** One mesh out of bark and leaves, with the brightness of every card */
function join(m: Mold, lights: number[]): THREE.BufferGeometry {
  const [mesh] = m.pour(new THREE.Group()), g = mesh!.geometry, c = g.attributes.color!, first = c.count - lights.length * 4;
  lights.forEach((l, i) => { for (let k = 0; k < 4; k++) c.setXYZ(first + i * 4 + k, l, l, l); });
  return g;
}

/** Grows a tree: trunk, branches that end at the outline of the crown, leaves on the outer half of the branches */
export function grow(kind: Kind, seed = 1): THREE.BufferGeometry {
  const s = SPECIES[kind], r = seeded(seed * 97 + s.tile * 7 + s.h), m = new Mold(), y0 = s.h * s.clear, crown = s.h - y0, list: Card[] = [];
  const lean = r() * 6.283, way = (t: number): V3 => { const b = Math.sin(t * 2.6) * s.h * 0.022; return [Math.cos(lean) * b, t * s.h * 0.93, Math.sin(lean) * b]; };
  const stem = [0, 0.03, 0.25, 0.5, 0.75, 1].map(way), radii = [1.55, 1.08, 0.86, 0.6, 0.34, 0.06].map((k) => k * s.stem);
  limb(m, s.bark, stem, radii, 7);
  const middle = new THREE.Vector3(0, y0 + crown * 0.42, 0), out = new THREE.Vector3();
  const card = (x: number, y: number, z: number) => {
    out.set(x, (y - middle.y) * (s.r / crown) * 1.5 + s.r * 0.12, z);
    const deep = Math.min(1, out.length() / s.r), low = (y - y0) / crown;
    list.push({ at: [x, y, z], out: out.clone().normalize(), size: s.card * (0.75 + r() * 0.5) * (kind === 'conifer' ? 1.15 - low * 0.75 : 1), light: (0.26 + 0.72 * deep ** 1.4) * (0.7 + 0.46 * Math.min(1, Math.max(0, low))) * (0.88 + r() * 0.3) });
  };
  const per = Math.floor((s.cards * 0.62) / s.branches);
  for (let i = 0; i < s.branches; i++) {
    const t = (i + 0.3 + r() * 0.4) / s.branches, a = i * 2.4 + r() * 0.6, l = s.shape(t) * s.r * (0.82 + r() * 0.24), start = way(Math.min(0.97, (y0 + crown * t * 0.86 - s.r * 0.12 * s.rise) / (s.h * 0.93)));
    const tip: V3 = [start[0] + Math.cos(a) * l, start[1] + l * s.rise * (0.55 + r() * 0.3) - (s.droop ?? 0) * l, start[2] + Math.sin(a) * l], bow: V3 = [(start[0] + tip[0]) / 2, (start[1] + tip[1]) / 2 - l * 0.08 * Math.sign(s.rise || 1), (start[2] + tip[2]) / 2];
    if (tip[1] > s.h) tip[1] = s.h - r() * 0.4;
    const thick = s.stem * (0.44 - 0.28 * t);
    limb(m, s.bark, [start, bow, tip], [thick, thick * 0.62, thick * 0.18], 4);
    for (let k = 0; k < per; k++) {
      const u = 0.28 + 0.78 * Math.sqrt((k + r()) / per), wide = s.card * (kind === 'conifer' ? 0.42 : 0.62) * (0.5 + u);
      const x = start[0] + (tip[0] - start[0]) * u + (r() - 0.5) * 2 * wide, z = start[2] + (tip[2] - start[2]) * u + (r() - 0.5) * 2 * wide, y = (u < 0.5 ? start[1] + (bow[1] - start[1]) * u * 2 : bow[1] + (tip[1] - bow[1]) * (u * 2 - 1)) + (r() - 0.5) * wide * 1.5;
      card(x, y, z);
    }
  }
  // The rest closes the outline
  for (let i = list.length; i < s.cards; i++) { const t = Math.pow(r(), 0.85) * 0.97, a = r() * 6.283, d = s.shape(t) * s.r * (0.6 + 0.36 * Math.sqrt(r())); card(Math.cos(a) * d, y0 + crown * t * 0.95, Math.sin(a) * d); }
  cards(m, s.tile, list, r);
  return join(m, list.map((c) => c.light));
}

/** Low plants: bush, piece of a hedge (1 m long, along x), ornamental grass */
export function plant(kind: 'bush' | 'hedge' | 'reed' | 'flowers', seed = 1): THREE.BufferGeometry {
  const r = seeded(seed * 31 + kind.length), m = new Mold(), list: Card[] = [];
  if (kind === 'hedge') {
    const g = new THREE.BoxGeometry(1.02, 0.86, 0.72).translate(0, 0.43, 0), uv = g.attributes.uv!; for (let i = 0; i < uv.count; i++) uv.setXY(i, ...tile(BARK, uv.getX(i), uv.getY(i)));
    m.add(none, '#4b6136', g);
    for (let i = 0; i < 60; i++) { const side = i % 6, x = r() - 0.5, y = 0.1 + r() * 0.8, z = (r() - 0.5) * 0.8; const at: V3 = side < 2 ? [x, y, 0.38] : side < 4 ? [x, y, -0.38] : [x, 0.92, z]; list.push({ at, out: new THREE.Vector3(0, side === 4 ? 1 : 0.45, side < 2 ? 1 : side < 4 ? -1 : 0).normalize(), size: 0.4 + r() * 0.16, light: (0.62 + y * 0.5) * (0.85 + r() * 0.3) }); }
    cards(m, 5, list, r);
  } else if (kind === 'reed') {
    for (let i = 0; i < 6; i++) list.push({ at: [(r() - 0.5) * 0.16, -0.04, (r() - 0.5) * 0.16], out: new THREE.Vector3(r() - 0.5, 1.6, r() - 0.5).normalize(), size: 0.95 + r() * 0.35, light: 0.8 + r() * 0.3, up: true });
    cards(m, 6, list, r);
  } else {
    for (let i = 0; i < 34; i++) { const a = r() * 6.283, h = Math.pow(r(), 0.7), d = Math.sqrt(1 - h * h * 0.9) * 0.55; const at: V3 = [Math.cos(a) * d, 0.12 + h * 0.72, Math.sin(a) * d]; list.push({ at, out: new THREE.Vector3(at[0], at[1] * 0.9, at[2]).normalize(), size: 0.5 + r() * 0.25, light: (0.5 + h * 0.5) * (0.85 + r() * 0.3) }); }
    cards(m, kind === 'flowers' ? 1 : 3, list, r);
  }
  return join(m, list.map((c) => c.light));
}

export const wind = { value: 0 };
/** One material for every leaf and trunk of the campus. `far`: metres at which the picture of the tree takes over. */
export function leafMaterial(far = 0): THREE.MeshLambertMaterial { // many leaves lie on top of each other, so their light must be cheap
  const material = new THREE.MeshLambertMaterial({ map: leafAtlas(), vertexColors: true, alphaTest: 0.42, side: THREE.DoubleSide });
  material.defines = { ...material.defines, ...(far && { FAR: far.toFixed(1) }) };
  material.onBeforeCompile = (shader) => {
    shader.uniforms.wind = wind;
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nuniform float wind; varying float vFade; varying float vLeaf;')
      .replace('#include <color_vertex>', `vLeaf = 1. - step(.75, uv.x) * step(uv.y, .5); vColor = vec4(color, 1.); vFade = 0.;
        #ifdef USE_INSTANCING_COLOR
          float luck = fract(sin(dot(floor(position.xz * 1.7 + position.y), vec2(12.9, 78.2))) * 437.5); vColor.rgb *= mix(vec3(1.), instanceColor * mix(vec3(1.), vec3(1.12, .82, .7), luck * luck * .7), vLeaf);
        #endif`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vec3 root = instanceMatrix[3].xyz; float sway = sin(wind * 1.1 + root.x * .13 + root.z * .09) * .5 + sin(wind * 2.3 + root.x * .4) * .2;
          transformed.xz += vec2(.8, .5) * sway * position.y * position.y * .0011; transformed += vLeaf * .035 * vec3(sin(wind * 4.1 + position.y * 5. + position.x * 3.), sin(wind * 3.3 + position.z * 4.), cos(wind * 3.7 + position.x * 5.));
          #ifdef FAR
            vFade = smoothstep(FAR - 7., FAR, distance(root.xz, cameraPosition.xz));
          #endif
          // Leaves and trunks right in front of the camera become transparent, so that nobody loses sight of the player
          vec3 there = (instanceMatrix * vec4(transformed, 1.)).xyz; float cover = distance(there, cameraPosition), off = length(cross(normalize(vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2])), there - cameraPosition));
          vFade = max(vFade, max(1. - smoothstep(1.6, 4.2, cover), (1. - smoothstep(5.5, 7., cover)) * (1. - smoothstep(.9, 2.2, off))) * mix(.94, 1.02, vLeaf));
        #endif`);
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vFade; varying float vLeaf;')
      .replace('#include <map_fragment>', `float thin = abs(dot(normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition))), normalize(vViewPosition))); // cards seen from the side look like stripes
        float gone = max(vFade, vLeaf * (1. - smoothstep(.06, .34, thin)) * .97); if (gone > .01 && gone > fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584))))) discard;
        vec4 leaf = texture2D(map, vMapUv); vec2 px = fwidth(vMapUv) * vec2(2048., 1024.); leaf.a *= 1. + max(0., .5 * log2(max(dot(px, px), 1.))) * .3; diffuseColor *= leaf; diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(.3, .6, .1))), diffuseColor.rgb, .86);`)
      .replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0'))
      // The sun shines through the leaves
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        reflectedLight.indirectDiffuse *= 1. + .4 * vLeaf;
        #if NUM_DIR_LIGHTS > 0
          reflectedLight.directDiffuse += vLeaf * diffuseColor.rgb * directionalLights[0].color * (.05 + .16 * pow(max(0., -dot(normalize(vViewPosition), directionalLights[0].direction)), 4.));
        #endif`);
  };
  material.customProgramCacheKey = () => `leaf${far}`;
  return material;
}

// ---------------------------------------------------------------- Pictures for the distance
const SHOT = 256;
const frames = new Map<Kind, { r: number; h: number }>();
const frame = (kind: Kind, g: THREE.BufferGeometry) => { let f = frames.get(kind); if (!f) { const p = g.attributes.position!; let w = 0, h = 0; for (let i = 0; i < p.count; i++) { w = Math.max(w, Math.hypot(p.getX(i), p.getZ(i))); h = Math.max(h, p.getY(i)); } frames.set(kind, (f = { r: w * 1.02, h: h * 1.02 })); } return f; };
/** Called by make.mjs: every tree from two sides, without light */
export function photograph(): string {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true, premultipliedAlpha: false }), scene = new THREE.Scene(), camera = new THREE.OrthographicCamera();
  renderer.setPixelRatio(1); renderer.setSize(SHOT * KINDS.length, SHOT * 2); renderer.setClearColor('#777777', 0); renderer.setScissorTest(true);
  const material = new THREE.MeshBasicMaterial({ map: leafAtlas(), vertexColors: true, alphaTest: 0.42, side: THREE.DoubleSide });
  KINDS.forEach((kind, i) => { for (const side of [0, 1]) {
    const g = grow(kind), f = frame(kind, g), mesh = new THREE.Mesh(g, material);
    mesh.rotation.y = side * 1.9; scene.clear(); scene.add(mesh);
    Object.assign(camera, { left: -f.r, right: f.r, bottom: 0, top: f.h, near: 0.1, far: 80 }); camera.position.set(0, 0, 40); camera.updateProjectionMatrix();
    renderer.setViewport(i * SHOT, side * SHOT, SHOT, SHOT); renderer.setScissor(i * SHOT, side * SHOT, SHOT, SHOT); renderer.render(scene, camera);
  } });
  return renderer.domElement.toDataURL('image/png');
}

export interface Forest { group: THREE.Group; update(x: number, z: number, dx: number, dz: number): void }
/** Real trees near the camera, pictures of them further away. Both are dissolved into each other. */
export function forest(trees: Tree[], picture: THREE.Texture, touch: boolean): Forest {
  const group = new THREE.Group(), FAR = touch ? 34 : 56, material = leafMaterial(FAR), color = new THREE.Color(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), at = new THREE.Vector3(), scale = new THREE.Vector3();
  const lots = KINDS.map((kind) => {
    const mine = trees.filter((t) => t.kind === kind), geometry = grow(kind), max = Math.min(mine.length, 70), mesh = new THREE.InstancedMesh(geometry, material, Math.max(1, max));
    mesh.setColorAt(0, color.set('#fff')); mesh.count = 0; mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.matrixAutoUpdate = false;
    group.add(mesh);
    return { mine, mesh, max, frame: frame(kind, geometry) };
  });
  const quad = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), geometry = new THREE.InstancedBufferGeometry();
  geometry.index = quad.index; geometry.setAttribute('position', quad.attributes.position!); geometry.setAttribute('normal', quad.attributes.normal!); geometry.setAttribute('uv', quad.attributes.uv!);
  const root = new Float32Array(trees.length * 4), look = new Float32Array(trees.length * 4), tint = new Float32Array(trees.length * 3);
  trees.forEach((t, i) => { const f = lots[KINDS.indexOf(t.kind)]!.frame; root.set([t.x, t.y, t.z, t.yaw], i * 4); look.set([f.r * 2 * t.size, f.h * t.size, KINDS.indexOf(t.kind), i % 2], i * 4); color.set(t.tint).toArray(tint, i * 3); });
  geometry.setAttribute('root', new THREE.InstancedBufferAttribute(root, 4)); geometry.setAttribute('look', new THREE.InstancedBufferAttribute(look, 4)); geometry.setAttribute('tint', new THREE.InstancedBufferAttribute(tint, 3));
  geometry.instanceCount = trees.length;
  const flat = new THREE.MeshLambertMaterial({ map: picture, alphaTest: 0.4, side: THREE.DoubleSide });
  flat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 root; attribute vec4 look; attribute vec3 tint; varying vec3 vTint; varying float vFade; varying vec3 vRound;')
      .replace('#include <beginnormal_vertex>', `vec3 toCamera = cameraPosition - root.xyz; vec2 dir = normalize(toCamera.xz); vec3 right = vec3(dir.y, 0., -dir.x), rise = normalize(vec3(0., 1., 0.) + .35 * vec3(-dir.x, 0., -dir.y) * clamp(toCamera.y / length(toCamera), 0., 1.));
        vec3 objectNormal = vec3(0., 1., 0.); vRound = vec3(dir.x, .35, dir.y); vec3 vSideways = right;`)
      .replace('#include <begin_vertex>', 'vec3 transformed = root.xyz + right * position.x * look.x + rise * position.y * look.y; vRound = normalize(right * position.x * 1.7 + vec3(0., (position.y - .35) * 1.4, 0.) + vec3(dir.x, 0., dir.y) * .75); vTint = tint; vFade = 1. - smoothstep(FAR - 7., FAR, distance(root.xz, cameraPosition.xz));')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv = vec2((look.z + (fract(root.w * 3.) > .5 ? uv.x : 1. - uv.x)) / 8., (look.w + uv.y) / 2.);');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vTint; varying float vFade; varying vec3 vRound;')
      .replace('#include <map_fragment>', `if (vFade > .01 && vFade > 1. - fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584))))) discard;
        vec4 leaf = texture2D(map, vMapUv); vec2 px = fwidth(vMapUv) * vec2(2048., 512.); leaf.a *= 1. + max(0., .5 * log2(max(dot(px, px), 1.))) * .22;
        float high = max(leaf.r, max(leaf.g, leaf.b)), grey = 1. - smoothstep(.05, .16, (high - min(leaf.r, min(leaf.g, leaf.b))) / max(high, .01)); leaf.rgb *= mix(vec3(1.), vTint, grey); diffuseColor *= leaf; diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(.3, .6, .1))), diffuseColor.rgb, .86);`)
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.indirectDiffuse *= 1.4;')
      .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize((viewMatrix * vec4(vRound, 0.)).xyz); vec3 nonPerturbedNormal = normal;');
  };
  flat.defines = { ...flat.defines, FAR: FAR.toFixed(1) };
  const pictures = new THREE.Mesh(geometry, flat);
  pictures.frustumCulled = false; pictures.matrixAutoUpdate = false; pictures.receiveShadow = false;
  group.add(pictures);
  let lx = Infinity, lz = Infinity, la = 0, lb = 0;
  /** x, z: camera, dx, dz: where it looks. Trees behind it are left out, except close ones whose shadow may be visible. */
  const update = (x: number, z: number, dx: number, dz: number) => {
    if (Math.hypot(x - lx, z - lz) < 2 && dx * la + dz * lb > 0.99) return;
    lx = x; lz = z; la = dx; lb = dz;
    for (const { mine, mesh, max } of lots) {
      let n = 0;
      mine.sort((a, b) => (a.x - x) ** 2 + (a.z - z) ** 2 - (b.x - x) ** 2 - (b.z - z) ** 2); // near trees first: they hide the leaves behind them
      for (const t of mine) {
        const u = t.x - x, v = t.z - z, d = u * u + v * v;
        if (n >= max || d > (FAR + 2.5) ** 2 || (d > 600 && u * dx + v * dz < Math.sqrt(d) * 0.4)) continue;
        mesh.setMatrixAt(n, m.compose(at.set(t.x, t.y, t.z), q.setFromAxisAngle(up, t.yaw), scale.setScalar(t.size))); mesh.setColorAt(n++, color.set(t.tint));
      }
      mesh.count = n; mesh.visible = n > 0; mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor!.needsUpdate = true;
    }
  };
  return { group, update };
}

/** Many low plants in one go */
export function plants(geometry: THREE.BufferGeometry, material: THREE.Material, list: { x: number; y: number; z: number; yaw: number; size: number | V3; tint: string }[]): THREE.InstancedMesh {
  const mesh = new THREE.InstancedMesh(geometry, material, list.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), color = new THREE.Color();
  list.forEach((p, i) => { mesh.setMatrixAt(i, m.compose(new THREE.Vector3(p.x, p.y, p.z), q.setFromAxisAngle(up, p.yaw), typeof p.size === 'number' ? new THREE.Vector3().setScalar(p.size) : new THREE.Vector3(...p.size))); mesh.setColorAt(i, color.set(p.tint)); });
  mesh.castShadow = mesh.receiveShadow = true; mesh.matrixAutoUpdate = false;
  mesh.computeBoundingSphere();
  return mesh;
}
