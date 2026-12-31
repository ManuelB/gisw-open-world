import * as THREE from 'three';
import * as print from './prints';
import type { Room } from './room';
import { shuffler, shape } from './room';
import { X } from './shell';

/** What is behind the windows: lawn, the green court with a basket and blue tables, hedges and the trees of the campus in several rows. */
export function outside(b: Room, trees: THREE.Texture): THREE.Mesh {
  trees.colorSpace = THREE.SRGBColorSpace; trees.anisotropy = 4;
  const r = shuffler(21), leaves = new THREE.MeshBasicMaterial({ map: trees, alphaTest: 0.42, side: THREE.DoubleSide, vertexColors: true });
  // Everything outside is painted with light already in it
  const position: number[] = [], uv: number[] = [], color: number[] = [], index: number[] = [];
  const card = (x: number, z: number, w: number, h: number, cell: [number, number, number, number], bright: number, turn = -Math.PI / 2, y = -0.45) => {
    const n = position.length / 3, c = Math.cos(turn) * w * 0.5, s = -Math.sin(turn) * w * 0.5, [u, v, cw, ch] = cell, haze = Math.min(0.55, Math.max(0, (Math.hypot(x, z) - 24) / 60));
    position.push(x - c, y, z - s, x + c, y, z + s, x + c, y + h, z + s, x - c, y + h, z - s);
    uv.push(u, 1 - v - ch, u + cw, 1 - v - ch, u + cw, 1 - v, u, 1 - v);
    for (let i = 0; i < 4; i++) color.push(bright * (1 - haze * 0.3), bright * (1 - haze * 0.16), bright * (1 + haze * 0.5));
    index.push(n, n + 1, n + 2, n, n + 2, n + 3);
  };
  type Cell = [number, number, number, number];
  const GREEN: Cell = [0, 0, 0.5, 0.5], GOLD: Cell = [0.5, 0, 0.5, 0.5], RED: Cell = [0, 0.5, 0.5, 0.5], HEDGE: Cell = [0.5, 0.502, 0.5, 0.23], BUSH: Cell = [0.5, 0.752, 0.5, 0.246];
  const flip = ([u, v, w, h]: Cell): Cell => (r() < 0.5 ? [u, v, w, h] : [u + w, v, -w, h]);
  // From far to near, so that nearer ones win where edges are soft
  for (let i = 0; i < 26; i++) card(66 + r() * 14, -95 + i * 7.4 + r() * 4, 17 + r() * 6, 16 + r() * 7, flip([GREEN, GREEN, GOLD, RED, GREEN][i % 5]!), 1.0);
  for (let i = 0; i < 20; i++) card(56 + r() * 3, -66 + i * 6.6, 14, 7.5 + r() * 2.5, flip(HEDGE), 0.62);
  for (let i = 0; i < 17; i++) card(46 + r() * 8, -62 + i * 7.4 + r() * 3, 13 + r() * 4, 12.5 + r() * 4, flip([GREEN, RED, GREEN, GOLD][i % 4]!), 1.15);
  for (const s of [-1, 1]) { // both ends, for those who look along the windows
    for (let i = 0; i < 9; i++) card(11 + i * 7 + r() * 3, s * (52 + r() * 9), 14 + r() * 4, 13 + r() * 5, flip([GREEN, GOLD, GREEN, RED][i % 4]!), 1.05, 0);
    for (let i = 0; i < 9; i++) card(12 + i * 5.2, s * (40 + r()), 6, 3.8, flip(i % 4 === 1 ? BUSH : HEDGE), 0.9, 0);
    for (const [x, z, cell] of [[17, 33, GREEN], [26, 36, s < 0 ? RED : GOLD]] as const) card(x, s * z, 11, 11.5, flip(cell), 1.25, s * 0.5);
  }
  for (let i = 0; i < 26; i++) card(40 + r(), -52 + i * 4.1, 5.4, 3.4, flip(i % 5 === 2 ? BUSH : HEDGE), 0.95);
  const near: [number, number, number, number, Cell, number][] = [[34, -27, 11, 11.5, GOLD, 1.3], [33, -9, 12, 12.5, RED, 1.3], [36, 6, 12, 12, GREEN, 1.3], [32, 20, 11, 11, GOLD, 1.3], [31.5, -18, 9, 9.5, GREEN, 1.3], [32, 13.5, 9, 9.5, RED, 1.35], [17, -14, 8.6, 9, RED, 1.4], [13.4, 5.6, 7.8, 8.2, GREEN, 1.4], [12.4, -5.0, 7.0, 7.4, GOLD, 1.5]];
  for (const [x, z, w, h, cell, bright] of near.slice(0, 7)) card(x, z, w, h, flip(cell), bright);
  for (let i = 0; i < 18; i++) if (i !== 8 && i !== 9) card(14.9 + r() * 0.5, -24 + i * 2.6, 3.4, 1.25 + r() * 0.3, flip(i % 4 === 1 ? BUSH : HEDGE), 1.2);
  for (const [x, z, w, h, cell, bright] of near.slice(7)) card(x, z, w, h, flip(cell), bright);
  const wood = new THREE.BufferGeometry();
  wood.setAttribute('position', new THREE.Float32BufferAttribute(position, 3)); wood.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); wood.setAttribute('color', new THREE.Float32BufferAttribute(color, 3)); wood.setIndex(index); wood.computeVertexNormals();
  b.mesh(wood, leaves, 0, 0, 0, false).userData.live = true;

  // Sky, lawn, court, basket, tables: one mesh with colours in its corners
  const p: number[] = [], c: number[] = [], ix: number[] = [], tint = new THREE.Color();
  const quad = (a: number[][], colors: string[], bright: number) => { const n = p.length / 3; a.forEach((v, i) => { p.push(...v); tint.set(colors[i % colors.length]!).multiplyScalar(bright); c.push(tint.r, tint.g, tint.b); }); ix.push(n, n + 1, n + 2, n, n + 2, n + 3); };
  for (let i = 0; i < 16; i++) { // sky as part of a drum around the room
    const a = (-0.62 + (i / 16) * 1.24) * Math.PI, e = (-0.62 + ((i + 1) / 16) * 1.24) * Math.PI, at = (q: number, y: number) => [Math.cos(q) * 110, y, Math.sin(q) * 110];
    quad([at(a, -4), at(e, -4), at(e, 26), at(a, 26)], ['#e6f1f6', '#e6f1f6', '#a9d4f2', '#a9d4f2'], 1.7); quad([at(a, 26), at(e, 26), at(e, 95), at(a, 95)], ['#a9d4f2', '#a9d4f2', '#5b9fdc', '#5b9fdc'], 1.7);
  }
  quad([[-40, 60, 60], [90, 60, 60], [90, 60, -60], [-40, 60, -60]], ['#7db6e6'], 1.7);
  const flat = (x0: number, x1: number, z0: number, z1: number, y: number, colors: string[], bright = 1.35) => quad([[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]], colors, bright);
  flat(X + 0.2, 100, -100, 100, -0.5, ['#86a94e'], 1.3);
  const ground = new THREE.MeshBasicMaterial({ map: print.garden(near.map(([x, z, w]) => [x - X, z + 32, w * 0.42])), color: new THREE.Color(1.3, 1.3, 1.3) });
  b.mesh(new THREE.PlaneGeometry(56, 64).rotateX(-Math.PI / 2), ground, X + 28.1, -0.45, 0, false).userData.live = true;
  const box = (x: number, y: number, z: number, w: number, h: number, d: number, color: string) => {
    const [a, e, q, s, t, u] = [x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2], side = 1.15;
    quad([[a, s, u], [e, s, u], [e, s, t], [a, s, t]], [color], 1.5); quad([[a, q, t], [a, q, u], [a, s, u], [a, s, t]], [color], side); quad([[a, q, u], [e, q, u], [e, s, u], [a, s, u]], [color], side * 0.85); quad([[e, q, t], [a, q, t], [a, s, t], [e, s, t]], [color], side * 0.6);
  };
  for (const z of [-8, 5]) { box(24.6, -0.45, z, 0.14, 3.3, 0.14, '#5a6066'); box(24.2, 2.2, z, 0.06, 1.05, 1.7, '#f4f4f0'); box(24.15, 2.4, z, 0.03, 0.42, 0.55, '#d8483a'); box(23.9, 2.32, z, 0.5, 0.03, 0.46, '#e0662c'); }
  for (const [x, z] of [[15.6, -1.4], [15.8, 1.2]] as const) { box(x, 0.24, z, 0.75, 0.05, 1.8, '#2f62b8'); for (const s of [-1, 1]) box(x + s * 0.66, -0.02, z, 0.28, 0.04, 1.8, '#2f62b8'); for (const s of [-1, 1]) box(x, -0.45, z + s * 0.6, 0.9, 0.7, 0.05, '#28549c'); }
  const things = shape(p, new Array(p.length).fill(0), ix);
  things.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  b.mesh(things, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), 0, 0, 0, false).userData.live = true;

  // Leaves that nobody sees, only their shadow on the floor
  const shade = new THREE.MeshBasicMaterial({ map: trees, alphaTest: 0.45, side: THREE.DoubleSide, colorWrite: false, depthWrite: false });
  const veil = new THREE.PlaneGeometry(9, 5.2), vuv = veil.attributes.uv!;
  for (let i = 0; i < vuv.count; i++) vuv.setXY(i, 0.02 + vuv.getX(i) * 0.46, 0.7 + vuv.getY(i) * 0.24);
  const leaf = b.mesh(veil, shade, X + 6.2, 6.6, -1.4);
  leaf.rotation.y = Math.PI / 2; leaf.receiveShadow = false; leaf.userData.live = true;
  return leaf;
}
