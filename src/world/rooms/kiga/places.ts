import * as THREE from 'three';
import { seeded } from '../../../games/questions';
import type { Builder } from '../../kit';
import { hole, Maker, roundRect, turned, wallpaper, type Tile } from './craft';
import type { carpets, chalks, gallery, papers } from './drawings';
import * as F from './furniture';

/** The corners of the group room, each one a small scene. x to the east (windows), z to the south (door). */
export const X = 8, Z = 6.3, HIGH = 4.2, RAIL = 3.1;
export interface Art { papers: ReturnType<typeof papers>['tiles']; gallery: ReturnType<typeof gallery>; chalk: ReturnType<typeof chalks>['tiles']; rugs: ReturnType<typeof carpets> }
export interface Place { mk: Maker; b: Builder; art: Art; /** Bulbs of the fairy lights */ bulbs: [number, number, number][]; posts: [number, number, number][] }
const { BEECH, MAPLE, WHITE, BLACK, STEEL, RED, BLUE, YELLOW, GREEN, ORANGE, VIOLET, TEAL, PINK, RAINBOW } = F;
const E = Math.PI / 2, W = -Math.PI / 2, N = Math.PI, BOARD = '#5c8d9b', NIGHT = '#2f68b8', PLASTER = '#f0eee8';

/** Fairy lights on a wire that hangs through between its points */
export function garland({ mk, bulbs }: Place, points: [number, number, number][], sag: number, gap = 0.14): void {
  for (let i = 1; i < points.length; i++) {
    const a = new THREE.Vector3(...points[i - 1]!), c = new THREE.Vector3(...points[i]!), steps = Math.max(2, Math.round(a.distanceTo(c) / gap)), line: [number, number, number][] = [];
    for (let k = 0; k <= steps; k++) { const t = k / steps, p = a.clone().lerp(c, t); p.y -= Math.sin(t * Math.PI) * sag; line.push(p.toArray()); if (k) bulbs.push([p.x, p.y - 0.018, p.z]); }
    mk.wire('paint', line.filter((_, k) => k % 3 === 0 || k === steps), 0.004, '#3f5a48', steps, 3);
  }
}
const carpet = (mk: Maker, tile: Tile, w: number, x: number, z: number): void => {
  const h = w / tile.ratio, shape = roundRect(w, h, 0.16), rug = new THREE.ExtrudeGeometry(shape, { depth: 0.012, bevelEnabled: false, curveSegments: 6 }), p = rug.attributes.position!, uv = rug.attributes.uv!;
  for (let i = 0; i < p.count; i++) uv.setXY(i, tile.u0 + (tile.u1 - tile.u0) * (p.getX(i) / w + 0.5), tile.v0 + (tile.v1 - tile.v0) * (p.getY(i) / h + 0.5));
  mk.add('rugs', rug, '#ffffff', x, 0.001, z, { rx: -Math.PI / 2 }, true);
};

export function walls(p: Place): void {
  const { mk, b } = p, wall = (w: number, h: number, x: number, y: number, z: number, yaw: number, tint = PLASTER, turn = {}) => mk.add('wall', wallpaper(w, h), tint, x, y, z, { ry: yaw, ...turn });
  // North: blue corner, chalkboard over the whole wall, white behind the tower. A white band runs above all of it.
  wall(4.3, RAIL, -5.85, RAIL / 2, -Z, 0, NIGHT); wall(2.9, RAIL, 6.55, RAIL / 2, -Z, 0); wall(2 * X, HIGH - RAIL, 0, (HIGH + RAIL) / 2, -Z, 0);
  mk.add('board', wallpaper(8.8, RAIL), BOARD, 0.7, RAIL / 2, -Z + 0.03);
  for (const x of [-3.7, -1.8, 0.7, 2.9, 5.1]) mk.box('paint', 0.075, RAIL, 0.06, x, 0, -Z + 0.03, '#2b2f36');
  mk.box('paint', 8.8, 0.07, 0.06, 0.7, RAIL - 0.04, -Z + 0.03, '#2b2f36');
  // West
  wall(5.6, RAIL, -X, RAIL / 2, -3.5, E, NIGHT); wall(7, RAIL, -X, RAIL / 2, 2.8, E); wall(2 * Z, HIGH - RAIL, -X, (HIGH + RAIL) / 2, 0, E);
  mk.box('wood', 4.3, 0.05, 0.03, -5.85, RAIL - 0.02, -Z + 0.015, BEECH); mk.box('wood', 0.03, 0.05, 5.6, -X + 0.015, RAIL - 0.02, -3.5, BEECH);
  // South with the door
  wall(2 * X, HIGH, 0, HIGH / 2, Z, N);
  // East: band of windows between z = -2.9 and 5.1
  wall(3.4, HIGH, X, HIGH / 2, -4.6, W); wall(1.2, HIGH, X, HIGH / 2, 5.7, W); wall(8, 0.72, X, 0.36, 1.1, W); wall(8, HIGH - 3.3, X, (HIGH + 3.3) / 2, 1.1, W);
  mk.box('wall', 0.26, 0.05, 8, X + 0.13, 3.3, 1.1, WHITE); mk.box('wall', 0.26, 0.05, 8, X + 0.13, 0.67, 1.1, WHITE); for (const z of [-2.92, 5.12]) mk.box('wall', 0.26, 2.6, 0.05, X + 0.13, 0.7, z, WHITE);
  for (let i = 0; i <= 5; i++) mk.box('paint', 0.07, 2.58, i % 5 ? 0.06 : 0.09, X + 0.14, 0.72, -2.9 + i * 1.6, '#24272c');
  for (const y of [0.72, 2.5, 3.23]) mk.box('paint', 0.06, 0.06, 8, X + 0.14, y, 1.1, '#24272c');
  mk.add('glass', new THREE.PlaneGeometry(8, 2.55), '#ffffff', X + 0.15, 2, 1.1, { ry: W });
  // Ceiling with a skylight above the way to the reading corner, as in the library
  const [sx0, sx1, sz0, sz1] = [2.4, 5.2, -1.1, 1.5], ceil = (x0: number, x1: number, z0: number, z1: number) => mk.add('ceiling', wallpaper(x1 - x0, z1 - z0), '#fbf8f1', (x0 + x1) / 2, HIGH, (z0 + z1) / 2, { rx: Math.PI / 2 });
  ceil(-X, sx0, -Z, Z); ceil(sx1, X, -Z, Z); ceil(sx0, sx1, -Z, sz0); ceil(sx0, sx1, sz1, Z);
  for (const [w, x, z, yaw] of [[2.6, sx0, 0.2, E], [2.6, sx1, 0.2, W], [2.8, 3.8, sz0, 0], [2.8, 3.8, sz1, N]] as const) wall(w, 0.6, x, HIGH + 0.3, z, yaw, '#ffffff');
  for (const x of [3.33, 4.27]) mk.box('paint', 0.05, 0.06, 2.6, x, HIGH + 0.52, 0.2, '#e8e6df'); mk.box('paint', 2.8, 0.06, 0.05, 3.8, HIGH + 0.52, 0.2, '#e8e6df');
  for (const x of [-5.4, -1.6, 1.9, 5.8]) mk.box('ceiling', 0.24, 0.2, 2 * Z, x, HIGH - 0.2, 0, '#fbf8f1', 0.02);
  mk.wire('metal', [[-X, 3.92, 3.4], [-4, 3.92, 3.4], [0, 3.92, 3.4], [X, 3.92, 3.4]], 0.035, '#d9dcdc', 6, 8);
  // The outer shell keeps the sun out at the edges. Nobody sees it from inside.
  for (const [w, d, x, z] of [[X + sx0 + 0.4, 2 * Z + 0.9, (sx0 - X - 0.4) / 2, 0], [X - sx1 + 0.25, 2 * Z + 0.9, (X + sx1 + 0.25) / 2, 0], [sx1 - sx0, Z + sz0 + 0.4, (sx0 + sx1) / 2, (sz0 - Z - 0.4) / 2], [sx1 - sx0, Z - sz1 + 0.4, (sx0 + sx1) / 2, (sz1 + Z + 0.4) / 2]] as const) mk.box('shell', w, 0.5, d, x, HIGH + 0.03, z, WHITE);
  mk.box('shell', 2 * X + 0.8, HIGH + 1, 0.3, 0, -0.6, Z + 0.18, WHITE);
  for (const [h, d, y, z] of [[HIGH + 1, 3.6, -0.6, -4.75], [HIGH + 1, 1.4, -0.6, 5.85], [1.24, 8.2, -0.6, 1.1], [1.1, 8.2, 3.36, 1.1]] as const) mk.box('shell', 0.2, h, d, X + 0.15, y, z, WHITE);
  // Narrow cove below the ceiling, so steep that the sun never hits it: right under an edge the shadow map lets light through.
  const cove = (length: number, x: number, z: number, yaw: number) => { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(0.16, 0); s.lineTo(0, -0.065); s.closePath(); mk.board('ceiling', s, length, x, HIGH - 0.001, z, '#fbf8f1', { ry: yaw }, 1); };
  cove(2 * X, 0, -Z, W); cove(2 * Z, -X, 0, 0); for (const x of [-5.4, -1.6, 1.9, 5.8]) cove(2 * Z, x + 0.12, 0, 0);
  const strip = new THREE.Shape(); strip.moveTo(0, 0); strip.lineTo(-0.05, 0); strip.lineTo(0, -0.12); strip.closePath(); mk.board('wall', strip, 2.8, X, HIGH - 1.4, -Z, PLASTER, { rx: -E }, 1);
  const edge = new THREE.Shape(); edge.moveTo(0, 0); edge.lineTo(0.1, 0); edge.lineTo(0, 0.026); edge.closePath(); mk.board('wall', edge, HIGH, -X, HIGH / 2, Z, PLASTER, { rx: -E }, 1);
  // Skirting
  for (const [w, d, x, z] of [[2 * X, 0.02, 0, -Z + 0.01], [0.02, 2 * Z, -X + 0.01, 0], [0.02, 2 * Z, X - 0.01, 0]] as const) mk.box('paint', w, 0.1, d, x, 0, z, '#41545c', 0.004);
  const foot = new THREE.Shape(); foot.moveTo(0, 0); foot.lineTo(0.05, 0); foot.lineTo(0.014, 0.1); foot.lineTo(0, 0.1); foot.closePath(); for (const x of [-4.52, 4.52]) mk.board('paint', foot, 6.95, x, 0, Z, '#41545c', { ry: E }, 1);
  // White cupboards under the windows, with air grilles
  mk.box('wood', 0.46, 0.035, 8, X - 0.23, 0.66, 1.1, MAPLE); mk.box('paint', 0.4, 0.61, 7.96, X - 0.2, 0.05, 1.1, WHITE);
  for (let i = 0; i < 10; i++) { const z = -2.48 + i * 0.795; mk.box('paint', 0.014, 0.52, 0.76, X - 0.405, 0.1, z, '#fbf9f4', 0.004); if (i % 3 === 1) for (let k = 0; k < 7; k++) mk.box('paint', 0.012, 0.012, 0.56, X - 0.412, 0.24 + k * 0.045, z, '#aeb4b4', 0.002); else mk.box('metal', 0.02, 0.016, 0.12, X - 0.42, 0.5, z, STEEL, 0.004); }
  b.block(X - 0.2, 1.1, 0.46, 8);
  mk.box('metal', 0.03, 0.03, 8.9, X - 0.16, 3.42, 1.0, STEEL, 0.008);
  door(p);
}
function door({ mk, art }: Place): void {
  mk.at(0, 0, Z, N, () => {
    for (const s of [-1, 1]) {
      mk.box('wood', 0.11, 2.52, 0.12, s * 1.07, 0, 0.05, BEECH);
      const leaf = hole(roundRect(1.0, 2.4, 0.01, -0.5, 0), roundRect(0.56, 1.35, 0.06, -0.28, 0.8));
      mk.board('wood', leaf, 0.05, s * 0.505, 0.012, 0.04, '#efc48e', {}, 4);
      mk.add('glow', new THREE.PlaneGeometry(0.56, 1.35), '#a9c3c4', s * 0.505, 1.49, 0.03);
      mk.wire('metal', [[s * 0.09, 0.95, 0.07], [s * 0.09, 0.97, 0.12], [s * 0.09, 1.3, 0.12], [s * 0.09, 1.32, 0.07]], 0.012, STEEL, 12, 7);
      mk.box('metal', 0.96, 0.18, 0.006, s * 0.505, 0.05, 0.068, STEEL, 0.002);
    }
    mk.box('wood', 2.25, 0.11, 0.12, 0, 2.41, 0.05, BEECH);
    const sill = new THREE.Shape(); sill.moveTo(0, 0); sill.lineTo(0.13, 0); sill.lineTo(0.066, 0.045); sill.lineTo(0, 0.045); sill.closePath(); mk.board('paint', sill, 2.03, 0, 0, 0, '#5a5148', { ry: W }, 1);
    mk.picture(art.papers.owl, 0.3, -0.52, 1.62, 0.075, { rz: 0.06 }); mk.picture(art.papers.acorn, 0.24, 0.5, 1.7, 0.075, { rz: -0.08 });
    mk.box('gloss', 0.09, 0.09, 0.012, -1.32, 1.05, 0.006, '#fdfdf9'); mk.box('gloss', 0.06, 0.06, 0.012, -1.32, 1.05, 0.012, '#f0f0ea');
  });
}

/** What is written, pinned and glued on the board */
export function board(p: Place): void {
  const { mk, art } = p, z = -Z + 0.045, { papers: a, chalk: c } = art;
  mk.picture(a.numbers, 0.24, -3.45, 1.62, z + 0.01); mk.picture(a.seasons, 0.66, -2.94, 1.72, z + 0.008); mk.picture(a.abc, 0.72, -2.2, 1.55, z + 0.008); mk.picture(c.day, 0.94, -2.66, 2.55, z);
  for (const [x, y] of [[-3.25, 2.15], [-2.63, 2.15], [-3.25, 1.29], [-2.63, 1.29], [-2.54, 1.82], [-1.86, 1.82]] as const) mk.rod('gloss', 0.026, 0.01, x, y, z + 0.012, x < -3 || y < 1.4 ? '#f6f6f2' : BLACK, 0.026, 10, { rx: Math.PI / 2 });
  mk.picture(c.welcome, 1.75, -0.55, 2.62, z); mk.picture(c.zebras, 2.32, -0.55, 1.72, z);
  a.ghosts.forEach((ghost, i) => {
    const x = 1.12 + (i % 3) * 0.68, y = 2.34 - Math.floor(i / 3) * 0.98;
    mk.picture(c.names[i]!, 0.52, x, y + 0.4, z); mk.picture(ghost, 0.44, x, y, z + 0.016, { rz: [0.04, -0.05, 0.02, -0.03, 0.05, -0.02][i]! }); mk.box('gloss', 0.018, 0.075, 0.02, x, y + 0.23, z + 0.02, RAINBOW[i]!, 0.004);
  });
  mk.picture(c.sums, 0.9, 3.55, 2.52, z); mk.picture(c.animals, 1.0, 4.5, 2.5, z); mk.picture(c.garden, 1.7, 3.98, 1.62, z);
  garland(p, [[-3.7, 3.0, z + 0.06], [-1.8, 3.02, z + 0.06], [0.7, 3.0, z + 0.06], [2.9, 3.02, z + 0.06], [5.1, 3.0, z + 0.06]], 0.13);
  for (const x of [0.7, 2.9]) garland(p, [[x - 0.05, 2.98, z + 0.05], [x + 0.06, 2.4, z + 0.05], [x - 0.06, 1.8, z + 0.05], [x + 0.05, 1.2, z + 0.05], [x, 0.85, z + 0.05]], 0, 0.11);
  mk.picture(c.tree, 2.7, 6.6, 2.42, -Z + 0.02, {}, new THREE.Color(1.35, 1.35, 1.35));
}

/** Low cupboards below the board and the long table where everybody paints */
export function crafts({ mk, b, art }: Place): void {
  const units: [number, number][] = [[-2.15, 1.6], [-0.42, 1.7], [1.35, 1.7]];
  units.forEach(([x, w], i) => mk.at(x, 0, -Z + 0.07, 0, () => {
    const cells = F.shelf(mk, w, 0.76, 0.4, i === 1 ? 3 : 4, i === 1 ? 5 : 2, i === 1 ? MAPLE : BEECH);
    cells.forEach((cell, k) => {
      if (i === 1) { if ((k * 7) % 5) mk.box('paint', cell.w - 0.03, 0.05, 0.33, cell.x, cell.y, 0.2, ['#fbf8ef', '#e7eef4', '#f7e6b0', '#f3cdbb', '#d6e7c5'][k % 5]!, 0.003); mk.box('gloss', cell.w - 0.02, 0.012, 0.35, cell.x, cell.y, 0.2, '#dfe6ea', 0.003); }
      else F.bin(mk, cell.x, cell.y, 0.21, cell.w - 0.05, cell.h - 0.07, 0.34, RAINBOW[(k * 3 + i) % 8]!);
    });
  }));
  b.block(-0.4, -Z + 0.27, 5.3, 0.42);
  const top = 0.795, z = -Z + 0.28;
  F.fox(mk, 0.3, top, z, 0.3, 1.05); F.frog(mk, -2.62, top, z, -0.2, 0.9); F.owlToy(mk, 1.95, top, z, 0.25, 0.95);
  mk.add('glow', turned([[0.001, 0], [0.075, 0], [0.08, 0.02], [0.08, 0.27], [0.001, 0.27]], 8), '#ffe9b8', 0.62, top, z); mk.add('glow', turned([[0.08, 0.27], [0.024, 0.37], [0.001, 0.37]], 8), '#fff3d8', 0.62, top, z); mk.add('glow', turned([[0.024, 0.37], [0.001, 0.41]], 8), '#ffc35a', 0.62, top, z); // lamp in the shape of a pencil
  mk.add('gloss', F.hollow(0.36, 0.06, 0.26), TEAL, -1.7, top, z); for (let i = 0; i < 9; i++) mk.rod('gloss', 0.012, 0.09, -1.82 + (i % 5) * 0.06, top + 0.02 + Math.floor(i / 5) * 0.02, z + 0.04 - (i % 2) * 0.05, RAINBOW[i % 8]!, 0.012, 7, { rx: E });
  for (let i = 0; i < 4; i++) mk.add('paint', turned([[0.001, 0], [0.04, 0], [0.043, 0.1], [0.036, 0.1], [0.035, 0.07], [0.001, 0.07]], 12), [RED, YELLOW, BLUE, GREEN][i]!, -1.15 + i * 0.13, top, z + (i % 2) * 0.05);
  for (let i = 0; i < 3; i++) mk.at(1.1 + i * 0.27, top, z - 0.02, 0, () => { mk.picture(art.gallery.covers[(i * 3 + 1) % 8]!, 0.21, 0, 0.135, 0.02, { rx: -0.2 }); mk.box('paint', 0.205, 0.255, 0.018, 0, 0.004, 0.006, '#fdfaf0', 0.002, { rx: -0.2 }); });

  const [tx, tz] = [-0.6, -4.0]; F.table(mk, tx, tz, 2.4, 0.95);
  for (let i = 0; i < 3; i++) { F.chair(mk, tx - 0.78 + i * 0.78, tz - 0.62 - (i === 1 ? 0.12 : 0), [0.08, -0.12, 0.05][i]!); F.chair(mk, tx - 0.78 + i * 0.78, tz + 0.64 + (i === 2 ? 0.14 : 0), N + [0.06, -0.05, 0.3][i]!); }
  F.chair(mk, tx - 1.42, tz, E + 0.1); F.chair(mk, tx + 1.44, tz, W - 0.14);
  F.backpack(mk, tx - 0.78, 0.2, tz + 0.95, '#23538f', RED, { ry: 0.05 }); F.backpack(mk, tx, 0.2, tz + 0.95, '#2d6f63', YELLOW, { ry: -0.04 });
  b.block(tx, tz, 3.2, 1.95);
  const y = 0.561;
  F.pencils(mk, tx - 0.55, y, tz - 0.05, TEAL, 3); F.pencils(mk, tx + 0.42, y, tz + 0.06, RED, 5); F.pencils(mk, tx + 0.52, y, tz - 0.06, YELLOW, 8);
  F.bottle(mk, tx - 0.98, y, tz - 0.3, TEAL, '#1e4c55'); F.bottle(mk, tx + 0.2, y, tz + 0.36, '#8fb8d8', WHITE); F.bottle(mk, tx + 1.05, y, tz - 0.32, PINK, VIOLET);
  F.lunch(mk, tx - 0.92, y, tz + 0.26, N + 0.2, BLUE); F.lunch(mk, tx + 0.98, y, tz + 0.2, N - 0.25, TEAL);
  ([[2, -0.25, 0.24, 0.12], [8, 0.62, 0.27, -0.2], [13, 0.05, -0.24, N + 0.1], [5, -0.62, -0.26, N - 0.15], [14, 0.78, -0.24, N + 0.2]] as const).forEach(([i, px, pz, yaw]) => mk.at(tx + px, y + 0.003, tz + pz, yaw, () => mk.picture(art.gallery.pictures[i]!, 0.3, 0, 0, 0, { rx: -E })));
  for (let i = 0; i < 7; i++) mk.rod('gloss', 0.008, 0.08, tx - 0.3 + i * 0.095, y + 0.008, tz + 0.02 + ((i * 5) % 7) * 0.03, RAINBOW[i]!, 0.006, 6, { rx: E, ry: i * 1.3 });
  mk.rod('gloss', 0.018, 0.09, tx - 0.16, y, tz - 0.04, YELLOW); mk.rod('gloss', 0.012, 0.03, tx - 0.16, y + 0.09, tz - 0.04, RED);
}

/** German: Kamishibai on its cart, curtain with a stage behind it, blue carpet, beanbags, moon, books */
export function story(p: Place): void {
  const { mk, b, art } = p;
  carpet(mk, art.rugs.pond, 3.5, -5.75, -2.65);
  // Cart
  mk.at(-5.95, 0, -4.72, 0.06, () => {
    mk.box('wood', 1.16, 0.03, 0.52, 0, 0.6, 0, MAPLE); mk.box('wood', 1.1, 0.03, 0.48, 0, 0.1, 0, BEECH); for (const s of [-1, 1]) mk.box('wood', 0.028, 0.5, 0.48, s * 0.54, 0.11, 0, BEECH); mk.box('wood', 1.06, 0.48, 0.014, 0, 0.12, -0.225, MAPLE); mk.box('wood', 0.024, 0.48, 0.44, 0.08, 0.12, 0, BEECH);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) mk.rod('gloss', 0.045, 0.03, sx * 0.48, 0.05, sz * 0.19 - 0.015, BLACK, 0.045, 12, { rx: E });
    F.books(mk, { x: -0.24, y: 0.13, w: 0.58, h: 0.42 }, 0.4, 31, 0.8); F.bin(mk, 0.32, 0.13, 0.02, 0.38, 0.26, 0.36, RED);
    mk.at(-0.08, 0.63, 0.02, 0, () => F.kamishibai(mk, art.papers.stage));
    F.owlToy(mk, 0.5, 0.63, 0.1, -0.35, 0.8);
  });
  b.block(-5.95, -4.72, 1.2, 0.6);
  // Rail for the brown curtain (hung up in kiga.ts) and the way behind the stage
  mk.rod('wood', 0.035, 2.42, -4.3, 0, -5.25, BEECH); mk.rod('wood', 0.09, 0.03, -4.3, 0, -5.25, BEECH); mk.ball('wood', 0.05, -4.3, 2.44, -5.25, BEECH);
  mk.add('wood', new THREE.CylinderGeometry(0.018, 0.018, 3.7, 8), BEECH, -6.15, 2.36, -5.25, { rz: E });
  b.block(-6.15, -5.25, 3.75, 0.1);
  mk.picture(art.papers.articles, 1.1, -5.95, 2.66, -Z + 0.02);
  mk.box('wood', 2.6, 0.09, 0.025, -6.2, 1.42, -Z + 0.014, BEECH); // costumes for the stage
  for (let i = 0; i < 5; i++) { const x = -7.2 + i * 0.5; mk.rod('wood', 0.012, 0.07, x, 1.46, -Z + 0.02, MAPLE, 0.016, 8, { rx: E }); if (i % 2) F.coat(mk, x, 1.44, -Z + 0.09, [VIOLET, '#e8c65a'][(i >> 1) % 2]!, WHITE, false); else mk.at(x, 1.1, -Z + 0.1, 0, () => { const q = ['#d9732f', '#e9e4d8', '#6bb044'][(i >> 1) % 3]!; mk.ball('cloth', 0.075, 0, 0.24, 0, q); mk.add('cloth', turned([[0.1, 0], [0.085, 0.1], [0.04, 0.2]], 10), RAINBOW[i + 1]!, 0, 0, 0); for (const s of [-1, 1]) { mk.ball('cloth', 0.03, s * 0.05, 0.31, 0, q, {}, 8); mk.ball('cloth', 0.03, s * 0.11, 0.13, 0.01, q, { sx: 1.6 }, 8); mk.ball('gloss', 0.011, s * 0.028, 0.25, 0.069, BLACK, {}, 6); } }); }
  // Beanbags below the moon
  F.beanbag(mk, -7.3, -4.25, E - 0.25, '#2a63ad', TEAL); F.beanbag(mk, -7.32, -3.05, E + 0.12, '#74b0d8', '#2a63ad', 0.95); p.posts.push([-7.3, -4.25, 0.45], [-7.32, -3.05, 0.42]);
  F.pillow(mk, -7.68, 0.5, -3.66, 0.4, YELLOW, { rx: 1.25, ry: E });
  mk.at(-X, 2.12, -3.65, E, () => { mk.picture(art.papers.moon, 0.86, 0, 0, 0.03); for (const s of [-1, 1]) { mk.box('wood', 0.045, 1.17, 0.035, s * 0.45, -0.585, 0.02, WHITE); mk.box('wood', 0.945, 0.045, 0.035, 0, s * 0.56 - 0.022, 0.02, WHITE); } });
  // White book shelf, the most beautiful covers on top
  mk.at(-X + 0.02, 0, -1.5, E, () => {
    F.shelf(mk, 1.6, 1.12, 0.32, 2, 3, WHITE, '#e8e6e0', 'paint').forEach((cell, i) => { if (i % 4 !== 3) F.books(mk, cell, 0.32, 40 + i, i % 3 ? 0.96 : 0.78); else for (let k = 0; k < 2; k++) F.bin(mk, cell.x - 0.18 + k * 0.36, cell.y, 0.17, 0.32, 0.2, 0.27, [YELLOW, GREEN][k]!); });
    for (let i = 0; i < 4; i++) mk.at(-0.55 + i * 0.37, 1.145, 0.12, 0, () => { mk.picture(art.gallery.covers[[4, 2, 7, 5][i]!]!, 0.24, 0, 0.155, 0.021, { rx: -0.22 }); mk.box('paint', 0.235, 0.295, 0.02, 0, 0.004, 0.006, '#fdfaf0', 0.002, { rx: -0.22 }); });
  });
  b.block(-X + 0.18, -1.5, 0.36, 1.64);
  F.chair(mk, -4.55, -4.35, -0.5); p.posts.push([-4.55, -4.35, 0.27]);
  // Somebody was listening to a book with the orange pen
  mk.at(-6.45, 0.016, -2.35, 1.1, () => { for (const s of [-1, 1]) { mk.box('paint', 0.225, 0.014, 0.3, s * 0.114, 0, 0, '#fdfaf0', 0.004, { rz: s * 0.05 }); mk.picture(art.gallery.pictures[s < 0 ? 15 : 4]!, 0.21, s * 0.114, 0.0175 , 0, { rx: -E }); } });
  mk.at(-6.1, 0.03, -2.05, 0.7, () => { mk.rod('gloss', 0.021, 0.17, 0, 0, 0, ORANGE, 0.017, 10, { rx: E }); mk.rod('gloss', 0.0215, 0.03, 0, 0, 0.06, WHITE, 0.0215, 10, { rx: E }); });
  mk.at(-6.75, 0.03, -1.95, 0.5, () => { mk.wire('gloss', [[-0.08, 0, 0], [-0.075, 0, -0.1], [0, 0, -0.15], [0.075, 0, -0.1], [0.08, 0, 0]], 0.011, '#2d6f7a', 12, 7); for (const s of [-1, 1]) { mk.rod('gloss', 0.04, 0.035, s * 0.062 , 0.012, 0.012, '#7ad0cc', 0.04, 14, { rz: s * E }); } });
  F.pillow(mk, -5.0, 0.085, -1.75, 0.46, '#8fbf3f', { ry: 0.4 }); p.posts.push([-5.0, -1.75, 0.22]);
  garland(p, [[-X + 0.05, 2.98, -0.8], [-X + 0.05, 3.0, -2.6], [-X + 0.05, 3.0, -4.6], [-X + 0.08, 3.0, -Z + 0.1]], 0.16);
  garland(p, [[-X + 0.08, 3.0, -Z + 0.1], [-6.6, 3.03, -Z + 0.05], [-5.2, 3.03, -Z + 0.05], [-3.8, 3.0, -Z + 0.05]], 0.06);
}

/** Maths: abacus as tall as the children, hopscotch, dice, towers from one to five, scales */
export function counting(p: Place): void {
  const { mk, b, art } = p, z0 = 1.9;
  carpet(mk, art.rugs.dots, 3.1, -5.85, 2.2);
  mk.picture(art.chalk.hop, 2.65, -3.02, 0.006, 2.2, { rx: -E });
  mk.at(-7.56, 0, z0, E, () => {
    for (const s of [-1, 1]) { mk.box('wood', 0.07, 1.62, 0.07, s * 0.92, 0.04, 0, BEECH, 0.016); mk.box('wood', 0.08, 0.05, 0.5, s * 0.92, 0, 0, BEECH, 0.018); mk.ball('gloss', 0.055, s * 0.92, 1.7, 0, RED); }
    for (const y of [0.24, 1.56]) mk.box('wood', 1.8, 0.07, 0.055, 0, y, 0, BEECH, 0.014);
    const bead = turned([[0.012, -0.045], [0.036, -0.04], [0.056, -0.012], [0.056, 0.012], [0.036, 0.04], [0.012, 0.045]], 10), pushed = [10, 1, 2, 3, 4, 5, 6, 8, 5, 10];
    for (let row = 0; row < 10; row++) {
      const y = 1.47 - row * 0.124; mk.add('metal', new THREE.CylinderGeometry(0.007, 0.007, 1.78, 6), STEEL, 0, y, 0, { rz: E });
      for (let i = 0; i < 10; i++) { const left = i < pushed[row]!; mk.add('gloss', bead, i < 5 ? [RED, YELLOW][row % 2]! : [BLUE, GREEN][row % 2]!, left ? -0.83 + i * 0.092 : 0.83 - (9 - i) * 0.092, y, 0, { rz: E }); }
    }
  });
  b.block(-7.56, z0, 0.55, 2.0);
  mk.at(-X, 2.02, z0, E, () => { mk.picture(art.papers.count, 1.24, 0, 0.06, 0.012); for (const s of [-1, 1]) mk.box('wood', 1.3, 0.03, 0.02, 0, 0.06 + s * 0.325 - 0.015, 0.012, BEECH); });
  // Towers from one to five
  for (let i = 0; i < 5; i++) for (let k = 0; k <= i; k++) mk.box('gloss', 0.19, 0.19, 0.19, -7.72, k * 0.192, -0.32 + i * 0.215, [RED, ORANGE, YELLOW, GREEN, BLUE][i]!, 0.022, { ry: ((i * 3 + k * 5) % 7) * 0.02 - 0.06 });
  b.block(-7.72, 0.11, 0.24, 1.12);
  // Two big dice of foam
  const die = (x: number, z: number, yaw: number, q: string, faces: number[]) => mk.at(x, 0, z, yaw, () => {
    const s = 0.42, h = s / 2; mk.box('cloth', s, s, s, 0, 0, 0, q, 0.05);
    const spots = (count: number): [number, number][] => ({ 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, 1], [-1, 1], [1, -1]], 5: [[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 0]], 6: [[-1, -1], [1, 1], [-1, 1], [1, -1], [-1, 0], [1, 0]] } as Record<number, [number, number][]>)[count]!;
    ([[0, 0], [E, 0], [N, 0], [W, 0], [0, -E]] as const).forEach(([ry, rx], i) => mk.at(0, h, 0, ry, () => spots(faces[i]!).forEach(([u, v]) => mk.rod('paint', 0.042, 0.012, u * 0.1, v * 0.1, h - 0.006, '#fffdf5', 0.042, 12, { rx: E })), { rx }));
  });
  die(-7.0, 3.85, 0.4, RED, [3, 5, 4, 2, 6]); die(-6.35, 3.95, -0.3, BLUE, [2, 4, 5, 3, 1]); b.block(-6.68, 3.9, 1.15, 0.5);
  // Shelf with scales and rods of different length
  mk.at(-X + 0.02, 0, 3.55, E, () => {
    F.shelf(mk, 1.0, 0.72, 0.34, 2, 2, BEECH).forEach((cell, i) => { if (i < 2) F.bin(mk, cell.x, cell.y, 0.18, 0.4, 0.22, 0.28, [ORANGE, VIOLET][i]!); else for (let k = 0; k < 6; k++) mk.box('paint', 0.05 + k * 0.05, 0.035, 0.035, cell.x - 0.2 + (0.05 + k * 0.05) / 2, cell.y + k * 0.037, 0.24, RAINBOW[k]!, 0.004); });
    mk.at(0, 0.745, 0.17, 0, () => { mk.box('wood', 0.2, 0.025, 0.14, 0, 0, 0, BEECH); mk.box('wood', 0.03, 0.26, 0.03, 0, 0.02, 0, BEECH); mk.box('wood', 0.62, 0.026, 0.026, 0, 0.27, 0, MAPLE, 0.006, { rz: 0.1 }); for (const s of [-1, 1]) { mk.add('gloss', turned([[0.001, 0], [0.05, 0.008], [0.085, 0.05], [0.08, 0.05], [0.046, 0.016], [0.001, 0.012]], 14), s < 0 ? RED : BLUE, s * 0.29, 0.13 + s * 0.03, 0); mk.wire('metal', [[s * 0.29 - 0.075, 0.18 + s * 0.03, 0], [s * 0.29, 0.283 + s * 0.03, 0], [s * 0.29 + 0.075, 0.18 + s * 0.03, 0]], 0.003, STEEL, 6, 4); for (let k = 0; k < (s < 0 ? 5 : 2); k++) mk.box('gloss', 0.03, 0.03, 0.03, s * 0.29 + (k % 3) * 0.032 - 0.03, 0.146 + s * 0.03 + Math.floor(k / 3) * 0.03, (k % 2) * 0.034 - 0.017, RAINBOW[k]!, 0.003); } });
  });
  b.block(-X + 0.18, 3.55, 0.38, 1.04);
  // Pictures by the children on a cord
  mk.wire('paint', [[-X + 0.05, 2.98, -0.55], [-X + 0.05, 2.9, 1.6], [-X + 0.05, 2.9, 3.8], [-X + 0.05, 2.98, 6.1]], 0.005, '#c9b48a', 16, 4);
  for (let i = 0; i < 9; i++) mk.at(-X + 0.05, 2.93, -0.1 + i * 0.7, E, () => F.pinned(mk, art.gallery.pictures[[0, 9, 4, 1, 13, 8, 3, 6, 15][i]!]!, 0, 0, 0, 0.56, [0.03, -0.05, 0.02, 0.06, -0.03][i % 5]!, RAINBOW[i % 8]!));
}

/** The morning circle */
export function middle(p: Place): void {
  const { mk, art } = p;
  carpet(mk, art.rugs.leaves, 5.1, 0, -0.45);
  ([[-1.95, -1.2, RED], [-1.95, 0.35, YELLOW], [1.95, 0.35, TEAL], [1.95, -1.2, VIOLET]] as const).forEach(([x, z, q], i) => { mk.add('cloth', turned([[0.001, 0], [0.2, 0.004], [0.235, 0.05], [0.2, 0.095], [0.02, 0.085], [0.001, 0.083]], 20), q, x, 0.013, z, { ry: i }); mk.ball('cloth', 0.02, x, 0.1, z, WHITE, { sy: 0.4 }, 8); p.posts.push([x, z, 0.14]); });
  mk.at(-3.35, 0, 0.35, 0.75, () => F.rockingZebra(mk)); p.posts.push([-3.35, 0.35, 0.42], [-3.05, 0.65, 0.25], [-3.65, 0.05, 0.25]);
}

/** English: the yellow school bus that everybody can get into from behind. It drives north, its left side looks into the room. */
export function bus(p: Place): void {
  const { mk, b, art } = p, y = '#f6b21c', dark = '#23232a', [x0, x1, z0, z1] = [4.7, 6.3, 0.2, 2.75], xm = (x0 + x1) / 2;
  for (const x of [x0, x1]) {
    const s = x === x0 ? -1 : 1, wheel = new THREE.Shape(); // side with two wheel arches
    wheel.moveTo(z0, 0.16); wheel.lineTo(z1, 0.16); wheel.lineTo(z1, 0.86); wheel.lineTo(z0, 0.86); wheel.closePath();
    const arch = new THREE.Path(); arch.moveTo(2.4, 0.17); arch.absarc(2.12, 0.24, 0.3, -0.2, Math.PI + 0.2, false); arch.closePath(); wheel.holes.push(arch);
    mk.board('gloss', wheel, 0.045, x, 0, 0, y, { ry: W }, 10);
    for (const h of [0.36, 0.74]) mk.box('gloss', 0.056, 0.035, z1 - z0, x, h, (z0 + z1) / 2, dark, 0.004);
    for (let i = 0; i < 4; i++) mk.box('gloss', 0.05, 0.95, 0.055, x, 0.84, z0 + 0.03 + i * ((z1 - z0 - 0.06) / 3), y);
    mk.box('gloss', 0.06, 0.13, z1 - z0 + 0.02, x, 1.77, (z0 + z1) / 2, y, 0.02);
    for (const z of [-0.36, 2.12]) { mk.rod('paint', 0.25, 0.14, x - s * 0.085, 0.25, z, '#2b2b30', 0.25, 22, { rz: -s * E }); mk.rod('metal', 0.12, 0.02, x + s * 0.05, 0.25, z, '#e9e9e6', 0.1, 16, { rz: -s * E }); mk.rod('gloss', 0.04, 0.02, x + s * 0.065, 0.25, z, RED, 0.03, 12, { rz: -s * E }); }
    const fender = new THREE.Shape(); fender.absarc(0, 0, 0.36, -0.1, Math.PI + 0.1, false); fender.absarc(0, 0, 0.285, Math.PI + 0.1, -0.1, true); fender.closePath(); mk.board('gloss', fender, 0.26, x - s * 0.06, 0.25, -0.36, y, { ry: W }, 12);
    b.block(x, (z0 + z1) / 2, 0.08, z1 - z0);
    mk.at(x + s * 0.026, 0, 0, s * E, () => mk.picture(art.papers.bus, 1.16, -s * 1.02, 0.565, 0.004));
  }
  mk.at(xm - 0.712, 0, 0, W, () => { mk.picture(art.papers.keys, 0.28, -0.06, 0.69, 0.004); });
  mk.at(x0 - 0.06, 1.12, 0.42, W, () => { mk.picture(art.papers.stop, 0.32, 0, 0, 0.012); mk.box('metal', 0.04, 0.05, 0.05, 0, -0.03, -0.02, STEEL); }); // stop sign swung out
  // Roof frame, open above so that the sun and the camera look in
  for (const z of [z0, z1]) mk.box('gloss', x1 - x0 + 0.06, 0.13, 0.06, xm, 1.77, z, y, 0.02);
  mk.box('paint', 1.1, 0.13, 0.05, xm, 1.9, z0, '#1d1c20'); for (const s of [-1, 1]) mk.at(xm, 1.965, z0, s < 0 ? N : 0, () => mk.picture(art.papers.bus, 0.82, 0, 0, 0.028));
  for (const s of [-1, 1]) for (const z of [z0 - 0.02, z1 + 0.02]) { mk.ball('gloss', 0.05, xm + s * 0.66, 1.93, z, z < 1 ? '#ffb52e' : RED, { sz: 0.6 }); }
  // Bonnet with grille and lamps
  mk.box('gloss', 1.42, 0.5, 0.94, xm, 0.3, -0.28, y, 0.09); mk.box('gloss', 1.6, 0.1, 0.14, xm, 0.16, -0.82, dark, 0.03); mk.box('paint', 0.82, 0.3, 0.03, xm, 0.36, -0.75, dark, 0.01); for (let i = 0; i < 5; i++) mk.box('metal', 0.78, 0.018, 0.02, xm, 0.4 + i * 0.052, -0.768, STEEL, 0.004);
  for (const s of [-1, 1]) { mk.rod('metal', 0.1, 0.05, xm + s * 0.56, 0.54, -0.72, STEEL, 0.095, 16, { rx: W }); mk.rod('glow', 0.078, 0.02, xm + s * 0.56, 0.54, -0.765, '#fff1c4', 0.07, 16, { rx: W }); mk.ball('gloss', 0.035, xm + s * 0.66, 0.4, -0.735, ORANGE, { sz: 0.5 }, 8); }
  b.block(xm, -0.33, 1.6, 1.12);
  mk.add('glass', new THREE.PlaneGeometry(1.5, 0.92), '#dff1f6', xm, 1.31, z0 + 0.005);
  // Inside
  mk.box('paint', x1 - x0 - 0.16, 0.02, z1 - z0 - 0.04, xm, 0.001, (z0 + z1) / 2, '#5f6a70', 0.004); for (const s of [-1, 1]) mk.box('paint', 0.05, 0.2, z1 - z0 - 0.04, xm + s * 0.7, 0.01, (z0 + z1) / 2, '#2f3034', 0.004); mk.box('gloss', 1.5, 0.1, 0.2, xm, 0.78, 0.32, '#3a3a42', 0.03);
  mk.at(5.12, 0.94, 0.5, 0, () => { mk.add('gloss', new THREE.TorusGeometry(0.17, 0.016, 8, 24), '#1f1f24', 0, 0, 0); for (let i = 0; i < 3; i++) mk.box('gloss', 0.02, 0.17, 0.014, 0, 0, 0, '#1f1f24', 0.004, { rz: (i * Math.PI * 2) / 3 }); mk.rod('gloss', 0.04, 0.03, 0, 0, -0.015, RED, 0.035, 14, { rx: E }); }, { rx: -0.6 });
  mk.rod('metal', 0.014, 0.2, 5.12, 0.79, 0.4, STEEL, 0.014, 8, { rx: 0.6 });
  for (const [i, z] of [1.05, 1.75, 2.42].entries()) { mk.box('cloth', 0.4, 0.1, 0.42, 6.05, 0.26, z, [RED, GREEN, BLUE][i]!, 0.035); mk.box('cloth', 0.4, 0.32, 0.09, 6.05, 0.34, z + 0.2, [RED, GREEN, BLUE][i]!, 0.035); mk.box('metal', 0.34, 0.26, 0.34, 6.05, 0, z, '#71797e'); b.block(6.07, z, 0.4, 0.5); }
  F.frog(mk, 6.02, 0.36, 1.72, W + 0.3, 0.9);
  // Words and colours at the side of the window
  mk.at(X - 0.02, 0, 0, W, () => { mk.picture(art.papers.hello, 0.98, 5.7, 2.05, 0.02); });
}

export const TOWER = { x: 5.2, z: -3.3, y: 1.35, top: 1.75, slide: [2.55, -4.65, -3.75] as const, stairs: [5.36, 6.36] as const };
const ramp = (x: number): number => { const s = Math.min(1, Math.max(0, ((TOWER.x - x) / (TOWER.x - TOWER.slide[0]) - 0.05) / 0.8)); return 0.09 + (TOWER.y - 0.09) * (0.5 + 0.5 * Math.cos(Math.PI * s)); };
/** Height of the floor: tower with a look-out, stairs in the south, slide to the west */
export function ground(x: number, z: number): number {
  const { slide, stairs } = TOWER;
  if (x >= TOWER.x && z <= TOWER.z) return x >= 6.6 && z <= -4.8 ? TOWER.top : TOWER.y;
  if (x >= slide[0] && x < TOWER.x && z >= slide[1] && z <= slide[2]) return ramp(x);
  if (x >= stairs[0] && x <= stairs[1] && z > TOWER.z && z <= TOWER.z + 4 * 0.33) return TOWER.y - 0.27 * Math.ceil((z - TOWER.z) / 0.33);
  return 0;
}
/** Zebra tower: stairs, slide, look-out in the corner and a dark den below */
export function tower(p: Place): void {
  const { mk, b, art } = p, { x, z, y, top, slide, stairs } = TOWER, h = 0.78, blue = '#2b63ad';
  mk.box('wood', X - x, 0.06, Z + z, (X + x) / 2, y - 0.06, (z - Z) / 2, MAPLE); // floor boards
  for (const px of [x + 0.05, stairs[1] + 0.05, X - 0.06]) mk.box('wood', 0.1, px > 7 ? 2.2 : 2.62, 0.1, px, 0, z - 0.05, BEECH, 0.018);
  for (const pz of [-Z + 0.06, slide[1] - 0.05, slide[2] + 0.05]) mk.box('wood', 0.09, y + h + 0.06, 0.09, x + 0.05, 0, pz, BEECH, 0.016);
  mk.box('wood', X - x, 0.14, 0.05, (X + x) / 2, y - 0.2, z - 0.03, BEECH); mk.box('wood', 0.05, 0.14, Z + z, x + 0.03, y - 0.2, (z - Z) / 2, BEECH);
  // Railings with round holes, like portholes
  const board = (w: number, px: number, py: number, pz: number, yaw: number, tint = MAPLE) => {
    const shape = roundRect(w, h, 0.05, -w / 2, 0), n = Math.max(1, Math.floor(w / 0.36));
    for (let i = 0; i < n; i++) { const c = new THREE.Path(); c.absellipse(-w / 2 + ((i + 0.5) * w) / n, 0.4, 0.1, 0.17, 0, Math.PI * 2, false); shape.holes.push(c); }
    mk.board('wood', shape, 0.03, px, py, pz, tint, { ry: yaw }, 8); mk.box('wood', yaw ? 0.06 : w + 0.04, 0.045, yaw ? w + 0.04 : 0.06, px, py + h - 0.01, pz, BEECH, 0.016);
  };
  board(1.5, 7.18, y + 0.03, z - 0.05, 0); b.block(7.2, z - 0.05, 1.7, 0.08);
  board(1.44, x + 0.05, y + 0.03, -5.48, E); b.block(x + 0.05, (slide[1] - Z) / 2, 0.08, Z + slide[1]);
  b.block(x + 0.05, (slide[2] + z) / 2, 0.08, z - slide[2]); mk.box('wood', 0.06, 0.06, z - slide[2] - 0.1, x + 0.05, y + h, (slide[2] + z) / 2, BEECH);
  // Look-out
  mk.box('wood', X - 6.6, top - y - 0.05, Z - 4.8, (X + 6.6) / 2, y, -(Z + 4.8) / 2, MAPLE); mk.box('wood', X - 6.58, 0.05, Z - 4.78, (X + 6.58) / 2, top - 0.05, -(Z + 4.78) / 2, BEECH);
  board(1.3, 7.33, top + 0.01, -4.83, 0, '#f3d9a8'); b.block(7.3, -4.83, 1.4, 0.08); for (const px of [6.65, 7.95]) mk.box('wood', 0.09, 1.0, 0.09, px, y, -4.83, BEECH, 0.016);
  mk.at(7.72, top, -5.95, W + 0.6, () => { mk.wire('metal', [[-0.13, 0, 0], [0, 0.72, 0], [0.13, 0, 0]], 0.012, STEEL, 8, 6); mk.rod('metal', 0.012, 0.75, 0, 0, 0, STEEL); mk.rod('gloss', 0.055, 0.36, 0, 0.8, -0.2, '#c79a3a', 0.042, 16, { rx: E - 0.15 }); mk.rod('gloss', 0.06, 0.05, 0, 0.8 + 0.022, 0.12, BLACK, 0.06, 16, { rx: E - 0.15 }); }); // telescope
  p.posts.push([7.72, -5.95, 0.16]);
  // Gable without a roof, with flags and lights
  const gable = (px: number, pz: number, w: number, yaw: number) => mk.at(px, 2.6, pz, yaw, () => { for (const s of [-1, 1]) mk.box('wood', 0.07, Math.hypot(w / 2, 0.55), 0.07, s * w / 4, 0.275 - Math.hypot(w / 2, 0.55) / 2, 0, BEECH, 0.014, { rz: s * Math.atan2(w / 2, 0.55) }); });
  gable((x + stairs[1]) / 2 + 0.05, z - 0.05, stairs[1] - x, 0);
  for (let i = 0; i < 9; i++) { const t = (i + 0.5) / 9, fx = stairs[1] + 0.05 + t * 1.55, flag = new THREE.Shape(); flag.moveTo(-0.075, 0); flag.lineTo(0.075, 0); flag.lineTo(0, -0.17); flag.closePath(); mk.add('cloth', new THREE.ExtrudeGeometry(flag, { depth: 0.004, bevelEnabled: false }), RAINBOW[i % 8]!, fx, 2.5 - Math.sin(t * Math.PI) * 0.12 - t * 0.35, z - 0.05, { rz: -0.2 + t * 0.2 }); }
  mk.at(5.86, 2.42, z + 0.01, 0, () => { mk.picture(art.gallery.plate, 0.8, 0, 0, 0.018); mk.box('wood', 0.84, 0.24, 0.02, 0, -0.12, 0, BEECH); });
  // Stairs
  for (let i = 1; i <= 4; i++) { const hy = y - 0.27 * i, pz = z + (i - 0.5) * 0.33; mk.box('wood', 1, 0.04, 0.35, (stairs[0] + stairs[1]) / 2, hy - 0.04, pz, MAPLE, 0.012); mk.box('wood', 0.96, hy - 0.03, 0.02, (stairs[0] + stairs[1]) / 2, 0, pz + 0.13, BEECH, 0.004); mk.box('cloth', 0.8, 0.008, 0.24, (stairs[0] + stairs[1]) / 2, hy, pz, RAINBOW[i]!, 0.003); }
  for (const s of [0, 1]) { // cheeks of the stairs
    const cheek = new THREE.Shape(); cheek.moveTo(0, 0); cheek.lineTo(1.36, 0); cheek.lineTo(1.36, 0.42); cheek.lineTo(0, 1.5); cheek.closePath();
    mk.board('wood', cheek, 0.035, stairs[s]! + (s ? 0.02 : -0.02), 0, z, BEECH, { ry: W }); b.block(stairs[s]! + (s ? 0.03 : -0.03), z + 0.67, 0.05, 1.34);
    mk.wire('wood', [[stairs[s]!, 2.02, z], [stairs[s]!, 1.45, z + 0.7], [stairs[s]!, 0.95, z + 1.3]], 0.022, RED, 8, 8); mk.box('wood', 0.045, 0.62, 0.045, stairs[s]!, 0.36, z + 1.3, BEECH);
  }
  // Slide
  const steps = 26, lane = new THREE.Shape(), cheek = new THREE.Shape(), length = x - slide[0];
  lane.moveTo(0, ramp(x)); for (let i = 1; i <= steps; i++) lane.lineTo((i / steps) * length, ramp(x - (i / steps) * length)); for (let i = steps; i >= 0; i--) lane.lineTo((i / steps) * length, ramp(x - (i / steps) * length) - 0.035); lane.closePath();
  cheek.moveTo(0, ramp(x) + 0.17); for (let i = 1; i <= steps; i++) cheek.lineTo((i / steps) * length, ramp(x - (i / steps) * length) + 0.17 - (i > steps - 3 ? 0.05 * (i - steps + 3) : 0)); for (let i = steps; i >= 0; i--) cheek.lineTo((i / steps) * length, Math.max(0, ramp(x - (i / steps) * length) - 0.09)); cheek.closePath();
  mk.board('gloss', lane, slide[2] - slide[1] - 0.02, x, -0.004, (slide[1] + slide[2]) / 2, RED, { ry: N }, 1);
  const smooth = new THREE.PlaneGeometry(length, slide[2] - slide[1] - 0.01, 40, 6).rotateX(-E), at = smooth.attributes.position!; for (let i = 0; i < at.count; i++) at.setY(i, ramp(at.getX(i) + (x + slide[0]) / 2) + 0.004); smooth.computeVertexNormals();
  mk.add('gloss', smooth, RED, (x + slide[0]) / 2, 0, (slide[1] + slide[2]) / 2);
  for (const pz of [slide[1] - 0.02, slide[2] + 0.02]) { mk.board('wood', cheek, 0.04, x, 0, pz, BEECH, { ry: N }, 1); b.block((x + slide[0]) / 2 + 0.12, pz + (pz < -4 ? -0.03 : 0.03), length - 0.24, 0.05); mk.box('wood', 0.06, 0.7, 0.06, x - 1.05, 0, pz, BEECH); }
  mk.box('cloth', 1.0, 0.03, 1.2, slide[0] - 0.42, 0, (slide[1] + slide[2]) / 2, blue, 0.012); // mat at the end
  // Den: night sky, mattress, cushions, a friend who is asleep
  mk.box('paint', X - x - 0.1, y - 0.08, 0.02, (X + x) / 2, 0, -Z + 0.03, '#1d2f5e'); mk.box('paint', 0.02, y - 0.08, Z + z - 0.1, X - 0.02, 0, (z - Z) / 2, '#1d2f5e');
  const r = seeded(12); for (let i = 0; i < 40; i++) mk.ball('glow', 0.012 + r() * 0.012, x + 0.2 + r() * 2.5, 0.35 + r() * 0.85, -Z + 0.045, '#ffe9a0', { sz: 0.3 }, 6);
  mk.box('cloth', X - 6.5, 0.16, Z + z - 0.25, (X + 6.4) / 2, 0.005, (z - Z) / 2, blue, 0.06); mk.box('cloth', 1.05, 0.16, Z + z - 1.5, x + 0.72, 0.005, -Z + 0.85, '#4a8fd0', 0.06);
  F.pillow(mk, 7.6, 0.3, -5.5, 0.5, YELLOW, { rx: 0.9, ry: -0.8 }); F.pillow(mk, 6.8, 0.26, -5.8, 0.5, PINK, { rx: 0.7, ry: 0.2 }); F.pillow(mk, 7.62, 0.26, -4.4, 0.46, TEAL, { rz: 0.7, ry: 0.2 }); F.pillow(mk, 5.75, 0.24, -5.95, 0.46, ORANGE, { rx: 0.7 });
  mk.at(7.05, 0.18, -4.6, 0.7, () => F.fox(mk, 0, 0, 0, 0, 1.5));
  garland(p, [[x + 0.12, y - 0.24, z - 0.12], [6.4, y - 0.24, z - 0.12], [7.9, y - 0.24, z - 0.12]], 0.1, 0.12); garland(p, [[x + 0.12, y - 0.22, -6.1], [x + 0.12, y - 0.22, -4.7]], 0.08, 0.12);
  garland(p, [[stairs[0] - 0.12, 2.6, z - 0.05], [5.83, 3.13, z - 0.05], [stairs[1] + 0.06, 2.6, z - 0.05]], 0, 0.1);
}

/** Wooden blocks: a castle that is not finished yet */
export function building({ mk, b, art }: Place): void {
  mk.at(4.12, 0, -Z + 0.06, 0, () => { F.shelf(mk, 1.7, 0.86, 0.38, 3, 2, BEECH, MAPLE).forEach((cell, i) => { if (i === 1) for (let k = 0; k < 9; k++) mk.rod('wood', 0.045, 0.24, cell.x - 0.19 + (k % 5) * 0.095, cell.y + 0.045 + Math.floor(k / 5) * 0.09, 0.08, MAPLE, 0.045, 10, { rx: E }); else F.bin(mk, cell.x, cell.y, 0.19, cell.w - 0.06, 0.24, 0.32, [RED, 0, YELLOW, BLUE, GREEN, ORANGE][i] || MAPLE); }); mk.picture(art.gallery.pictures[7]!, 0.34, 0.5, 1.03, 0.1, { rx: -0.12 }); });
  b.block(4.12, -Z + 0.26, 1.74, 0.42);
  mk.at(-0.02, 0.885, -Z + 0.24, 0, () => mk.at(3.75, 0, 0, 0.5, () => { mk.box('gloss', 0.16, 0.06, 0.32, 0, 0.03, 0, RED, 0.02); mk.box('gloss', 0.14, 0.07, 0.12, 0, 0.09, -0.06, '#8cc8e8', 0.02); for (const s of [-1, 1]) for (const z of [-0.1, 0.1]) mk.rod('paint', 0.034, 0.02, s * 0.08, 0.034, z, BLACK, 0.034, 12, { rz: E }); }));
  const c = [BEECH, MAPLE, '#e9c48c', RED, BLUE, YELLOW, GREEN], cube = (x: number, y: number, z: number, w: number, h: number, d: number, i: number, turn = {}) => mk.box('wood', w, h, d, x, y, z, c[i]!, 0.008, turn);
  mk.at(3.75, 0, -5.28, 0.12, () => {
    for (const [i, [x, z]] of ([[-0.5, -0.22], [0.5, -0.22], [-0.5, 0.24], [0.5, 0.24]] as const).entries()) { for (let k = 0; k < 3; k++) cube(x, k * 0.15, z, 0.15, 0.148, 0.15, (i + k) % 3, { ry: ((i + k) % 3) * 0.06 - 0.05 }); if (i !== 3) { mk.rod('wood', 0.07, 0.16, x, 0.45, z, c[3 + i]!, 0.07, 16); mk.add('wood', turned([[0.095, 0], [0.001, 0.17]], 16), c[(4 + i) % 4 + 3]!, x, 0.61, z); } }
    for (const s of [-1, 1]) { cube(0, 0, s * 0.23, 0.84, 0.15, 0.09, 0); cube(-0.21, 0.15, s * 0.23, 0.4, 0.09, 0.09, 1); cube(0.23, 0.15, s * 0.23, 0.38, 0.09, 0.09, 2); for (let i = 0; i < 4; i++) cube(-0.33 + i * 0.22, 0.24, s * 0.23, 0.09, 0.07, 0.09, i % 2 ? 5 : 0); }
    cube(-0.5, 0, 0, 0.09, 0.2, 0.32, 1); cube(0.02, 0, 0, 0.17, 0.3, 0.17, 2); cube(0.02, 0.3, 0, 0.13, 0.16, 0.13, 4); mk.add('wood', turned([[0.1, 0], [0.001, 0.16]], 4), RED, 0.02, 0.46, 0, { ry: 0.78 });
    cube(0.86, 0, 0.1, 0.15, 0.075, 0.3, 6, { ry: 0.7 }); cube(-0.86, 0, 0.3, 0.075, 0.15, 0.15, 3, { ry: 0.3 }); mk.rod('wood', 0.045, 0.22, 0.9, 0.046, -0.3, YELLOW, 0.045, 12, { rx: E, ry: 0.5 });
  });
  b.block(3.75, -5.28, 1.35, 0.72);
}

/** Railway on its own low table. The train itself drives in kiga.ts. */
export const RAILWAY = { x: 2.75, z: 3.35, rx: 0.56, rz: 0.33, y: 0.455 };
export function railway({ mk, b }: Place): void {
  const { x, z, rx, rz } = RAILWAY; F.table(mk, x, z, 1.6, 1.1, 0.42);
  mk.at(x, 0.42, z, 0, () => {
    F.slab(mk, 'paint', roundRect(1.5, 1.0, 0.1), 0.012, 0, 0, 0, '#8fbe62'); for (const s of [-1, 1]) { mk.box('wood', 1.6, 0.05, 0.03, 0, 0, s * 0.535, BEECH); mk.box('wood', 0.03, 0.05, 1.04, s * 0.785, 0, 0, BEECH); }
    const lake = new THREE.Shape(); lake.absellipse(0, 0, 0.17, 0.09, 0, Math.PI * 2, false); F.slab(mk, 'gloss', lake, 0.006, -0.12, 0.012, 0.06, '#4c9bd0');
    const track = new THREE.Shape(); track.absellipse(0, 0, rx + 0.045, rz + 0.045, 0, Math.PI * 2, false); const inner = new THREE.Path(); inner.absellipse(0, 0, rx - 0.045, rz - 0.045, 0, Math.PI * 2, false); track.holes.push(inner); F.slab(mk, 'wood', track, 0.022, 0, 0.012, 0, '#e8bd84', 30);
    for (const k of [-0.022, 0.022]) mk.add('paint', new THREE.TorusGeometry(1, 0.006, 4, 48), '#a9763f', 0, 0.035, 0, { rx: E, sx: rx + k, sy: rz + k, sz: 0.3 });
    for (const [tx, tz, s] of [[-0.66, 0.4, 1], [-0.58, 0.44, 0.7], [0.66, 0.4, 0.9], [0.13, 0.12, 0.8], [0.68, -0.4, 1.1], [0.6, -0.45, 0.8]] as const) { mk.rod('wood', 0.01, 0.05 * s, tx, 0.012, tz, '#8a5a30', 0.01, 6); mk.add('paint', turned([[0.05 * s, 0], [0.03 * s, 0.05 * s], [0.036 * s, 0.05 * s], [0.001, 0.13 * s]], 10), '#4c8a3f', tx, 0.05 * s, tz); }
    for (const [hx, hz, q, roof] of [[0.26, 0.05, '#f7e3b0', RED], [0.38, -0.05, '#dbe9f3', BLUE], [0.2, -0.1, '#f3c9a8', '#7a4a2a']] as const) { mk.box('paint', 0.09, 0.08, 0.075, hx, 0.012, hz, q, 0.004); mk.add('paint', turned([[0.074, 0], [0.001, 0.06]], 4), roof, hx, 0.092, hz, { ry: 0.785 }); mk.box('paint', 0.02, 0.035, 0.004, hx, 0.014, hz + 0.038, '#6b4428', 0.001); }
    // Tunnel in a hill
    const hill = new THREE.Shape(); hill.moveTo(-0.17, 0); hill.quadraticCurveTo(-0.15, 0.2, 0, 0.21); hill.quadraticCurveTo(0.15, 0.2, 0.17, 0); hill.lineTo(0.065, 0); hill.lineTo(0.065, 0.085); hill.absarc(0, 0.085, 0.065, 0, Math.PI, false); hill.lineTo(-0.065, 0); hill.closePath(); mk.board('paint', hill, 0.26, 0, 0.012, -rz, '#7cab52', { ry: E }, 8);
  });
  b.block(x, z, 1.6, 1.1);
}

/** Play kitchen with sink, stove and washing machine */
export function kitchen({ mk, b, art }: Place): void {
  mk.at(4.95, 0, Z - 0.03, N, () => { // seen from the room: x to the left of the visitor
    const front = (x: number, w: number, y: number, h: number, tint = WHITE) => { mk.box('paint', w - 0.03, h, 0.016, x, y, 0.462, tint, 0.006); mk.box('metal', Math.min(0.16, w * 0.4), 0.014, 0.022, x, y + h - 0.06, 0.482, '#55595c', 0.005); };
    for (const [x, w] of [[-1.12, 1.0], [-0.2, 0.78], [0.62, 0.78], [1.4, 0.7]] as const) { mk.box('wood', w - 0.01, 0.62, 0.45, x, 0.04, 0.23, BEECH); mk.box('wood', w, 0.035, 0.49, x, 0.66, 0.245, MAPLE); }
    front(-1.36, 0.48, 0.1, 0.5); front(-0.88, 0.48, 0.1, 0.5); // sink
    mk.add('metal', F.hollow(0.42, 0.09, 0.3), '#dfe3e4', -1.3, 0.612, 0.25); mk.box('metal', 0.46, 0.008, 0.34, -1.3, 0.694, 0.25, '#cfd4d6', 0.003); mk.box('paint', 0.38, 0.01, 0.26, -1.3, 0.696, 0.25, '#8d9699', 0.003);
    mk.wire('metal', [[-1.3, 0.69, 0.08], [-1.3, 0.92, 0.08], [-1.3, 0.96, 0.16], [-1.3, 0.88, 0.22]], 0.013, STEEL, 12, 8); for (const s of [-1, 1]) mk.rod('metal', 0.018, 0.045, -1.3 + s * 0.09, 0.695, 0.09, STEEL);
    mk.box('paint', 0.74, 0.44, 0.016, -0.2, 0.1, 0.462, WHITE, 0.006); mk.box('gloss', 0.5, 0.24, 0.012, -0.2, 0.2, 0.472, '#2a2d31', 0.02); mk.box('metal', 0.5, 0.016, 0.026, -0.2, 0.5, 0.485, '#55595c', 0.006); // stove
    for (let i = 0; i < 4; i++) mk.rod('gloss', 0.022, 0.024, -0.44 + i * 0.16, 0.595, 0.462, i ? '#e8e6df' : RED, 0.02, 12, { rx: E });
    mk.box('gloss', 0.66, 0.01, 0.4, -0.2, 0.694, 0.24, '#2a2d31', 0.004); for (const [px, pz, q] of [[-0.36, 0.14, '#4a4e52'], [-0.04, 0.14, '#4a4e52'], [-0.36, 0.33, '#d8512d'], [-0.04, 0.33, '#4a4e52']] as const) mk.rod('paint', 0.075, 0.004, px, 0.703, pz, q, 0.075, 18);
    mk.add('gloss', turned([[0.001, 0], [0.075, 0], [0.08, 0.09], [0.073, 0.09], [0.07, 0.01], [0.001, 0.01]], 18), RED, -0.36, 0.708, 0.33); mk.wire('gloss', [[-0.29, 0.78, 0.36], [-0.2, 0.79, 0.4], [-0.13, 0.79, 0.43]], 0.011, BLACK, 6, 6); for (let i = 0; i < 4; i++) mk.ball('gloss', 0.022, -0.39 + (i % 2) * 0.05, 0.775, 0.31 + Math.floor(i / 2) * 0.04, i % 2 ? ORANGE : '#8fbf3f', {}, 8);
    // Washing machine with a round window, as in the photo
    mk.box('wood', 0.74, 0.56, 0.02, 0.62, 0.08, 0.462, '#efc48e', 0.008); mk.add('gloss', new THREE.TorusGeometry(0.17, 0.024, 10, 30), '#e6e4dc', 0.62, 0.32, 0.478); mk.rod('gloss', 0.165, 0.012, 0.62, 0.32, 0.468, '#5b6f78', 0.165, 26, { rx: E }); mk.add('glass', new THREE.SphereGeometry(0.16, 18, 8, 0, 7, 0, 1.2), '#dff1f6', 0.62, 0.32, 0.45, { rx: E, sy: 0.45 }); for (const [i, q] of [RED, YELLOW, BLUE].entries()) mk.ball('cloth', 0.055, 0.56 + i * 0.06, 0.25 + (i % 2) * 0.05, 0.47, q, { sz: 0.35, rz: i }, 10);
    mk.rod('gloss', 0.026, 0.026, 0.86, 0.575, 0.462, RED, 0.024, 12, { rx: E }); mk.rod('gloss', 0.018, 0.02, 0.77, 0.575, 0.462, BLACK, 0.018, 12, { rx: E });
    front(1.4, 0.7, 0.1, 0.5, '#eef4ee');
    // Upper part with microwave, shelf with crockery
    for (const x of [-1.6, -0.62]) mk.box('wood', 0.03, 0.72, 0.2, x, 0.69, 0.11, BEECH); mk.box('wood', 1.02, 0.03, 0.24, -1.11, 1.4, 0.12, MAPLE); mk.box('wood', 0.98, 0.026, 0.2, -1.11, 1.1, 0.11, MAPLE); mk.box('paint', 0.96, 0.7, 0.012, -1.11, 0.7, 0.012, '#fbf8f0', 0.002);
    mk.box('paint', 0.46, 0.25, 0.2, -1.34, 1.13, 0.12, '#fdfdf9', 0.014); mk.box('gloss', 0.28, 0.16, 0.01, -1.39, 1.175, 0.222, '#3a4247', 0.01); mk.rod('gloss', 0.018, 0.014, -1.17, 1.27, 0.22, RED, 0.018, 12, { rx: E });
    for (let i = 0; i < 3; i++) mk.add('gloss', turned([[0.001, 0], [0.026, 0], [0.034, 0.06], [0.03, 0.06], [0.024, 0.008], [0.001, 0.008]], 12), [TEAL, YELLOW, PINK][i]!, -0.98 + i * 0.11, 1.128, 0.11);
    for (let i = 0; i < 5; i++) mk.rod('gloss', 0.07 - i * 0.002, 0.01, -0.86, 1.43 + i * 0.011, 0.12, [WHITE, TEAL][i % 2]!, 0.074, 18);
    mk.box('wood', 1.9, 0.03, 0.2, 0.82, 1.42, 0.11, MAPLE); for (const x of [0, 1.6]) mk.box('wood', 0.03, 0.14, 0.16, x + 0.02, 1.28, 0.09, BEECH);
    for (let i = 0; i < 3; i++) mk.add('gloss', turned([[0.001, 0], [0.055, 0], [0.06, 0.13], [0.05, 0.14], [0.05, 0.16], [0.001, 0.16]], 16), [RED, GREEN, '#f3e6c8'][i]!, 1.4 - i * 0.16, 1.45, 0.11);
    for (let i = 0; i < 3; i++) { const x = 0.2 + i * 0.13; mk.rod('wood', 0.007, 0.05, x, 1.36, 0.14, MAPLE, 0.007, 6, { rx: E }); mk.box('metal', 0.012, 0.16, 0.006, x, 1.18, 0.17, STEEL, 0.002); mk.ball('metal', 0.026, x, 1.17, 0.17, STEEL, { sz: 0.35 }, 8); }
    mk.picture(art.papers.clock, 0.62, 1.0, 2.35, 0.03); // the hands turn in kiga.ts
  });
  b.block(4.86, Z - 0.26, 3.5, 0.52);
}

/** Coat hooks, benches and boots, one sign for each child */
export const COATS: readonly [number, number][] = Array.from({ length: 8 }, (_, i) => [-7.0 + i * 0.66, Z - 0.3] as [number, number]);
export function cloakroom({ mk, b, art }: Place): void {
  mk.at(-4.69, 0, Z - 0.02, N, () => {
    const w = 5.28; mk.box('wood', w, 1.62, 0.02, 0, 0.02, 0.012, MAPLE); mk.box('wood', w + 0.06, 0.035, 0.34, 0, 1.62, 0.17, BEECH); mk.box('wood', w + 0.02, 0.04, 0.42, 0, 0.34, 0.21, MAPLE, 0.012); mk.box('wood', w, 0.03, 0.3, 0, 1.36, 0.155, BEECH);
    for (let i = 0; i <= 8; i++) mk.box('wood', 0.028, 1.62, i % 8 ? 0.3 : 0.36, -w / 2 + i * 0.66, 0.01, 0.16, BEECH);
    const tints: [string, string][] = [[RED, '#8f2a22'], ['#f2c230', '#c98a12'], [BLUE, '#a9cbe8'], ['#3f8f5b', '#e9d9a8'], [PINK, '#fdf0f3'], ['#3b4f78', ORANGE], [TEAL, '#fbe8b8'], [VIOLET, '#d9cdf0']];
    for (let i = 0; i < 8; i++) {
      const x = -w / 2 + 0.33 + i * 0.66;
      mk.at(x, 1.505, 0.312, 0, () => { const t = art.gallery.label, k = 7 - i; mk.picture({ ...t, u0: t.u0 + ((t.u1 - t.u0) * k) / 8, u1: t.u0 + ((t.u1 - t.u0) * (k + 1)) / 8, ratio: 48 / 56 }, 0.15, 0, 0, 0.004); }); mk.box('wood', 0.17, 0.2, 0.012, x, 1.405, 0.304, WHITE, 0.003);
      for (const s of [-1, 1]) { mk.wire('metal', [[x + s * 0.13, 1.28, 0.03], [x + s * 0.13, 1.26, 0.075], [x + s * 0.13, 1.3, 0.09]], 0.008, STEEL, 6, 5); }
      if (i !== 5) F.coat(mk, x + 0.11 - (i % 2) * 0.22, 1.24, 0.12, tints[i]![0], tints[i]![1], i % 3 !== 2);
      if (i % 2 === 0 || i === 5) mk.at(x - (i === 5 ? 0 : 0.13), 0.39, 0.17, 0.2 - (i % 3) * 0.2, () => F.backpack(mk, 0, 0, 0, tints[(i + 3) % 8]![0], tints[(i + 5) % 8]![0]));
      if (i % 3 === 1) F.bin(mk, x, 1.655, 0.17, 0.36, 0.2, 0.26, RAINBOW[(i * 3) % 8]!); else mk.add('cloth', turned([[0.13, 0], [0.105, 0.025], [0.1, 0.05], [0.085, 0.12], [0.001, 0.15]], 16), RAINBOW[(i * 5 + 2) % 8]!, x, 1.655, 0.17), mk.ball('cloth', 0.035, x, 1.81, 0.17, WHITE, {}, 8);
    }
  });
  b.block(-4.69, Z - 0.22, 5.34, 0.48);
  mk.wire('paint', [[-7.4, 2.78, Z - 0.05], [-5.6, 2.66, Z - 0.05], [-3.8, 2.66, Z - 0.05], [-1.7, 2.78, Z - 0.05]], 0.005, '#c9b48a', 14, 4);
  for (let i = 0; i < 7; i++) mk.at(-6.9 + i * 0.77, 2.69 + Math.abs(i - 3) * 0.012, Z - 0.05, N, () => F.pinned(mk, art.gallery.pictures[[2, 10, 12, 5, 7, 11, 14][i]!]!, 0, 0, 0, 0.56, [0.04, -0.03, 0.05, -0.05][i % 4]!, RAINBOW[(i + 2) % 8]!));
}
/** Flowers, ducks and other things on the cupboards below the windows */
export function sill({ mk, posts }: Place): void {
  // Pot for the tree in the corner
  mk.add('paint', turned([[0.001, 0], [0.19, 0], [0.25, 0.3], [0.262, 0.31], [0.262, 0.36], [0.235, 0.36], [0.225, 0.31]], 24), TEAL, 7.3, 0, 5.72); mk.add('cloth', turned([[0.23, 0.315], [0.12, 0.335], [0.001, 0.34]], 16), '#54402f', 7.3, 0, 5.72); posts.push([7.3, 5.72, 0.26]);
  const y = 0.697, x = X - 0.22;
  for (const [i, z] of [-1.0, 0.4, 3.55].entries()) { mk.add('paint', turned([[0.001, 0], [0.055, 0], [0.075, 0.12], [0.068, 0.12], [0.062, 0.1], [0.001, 0.1]], 14), [ORANGE, TEAL, YELLOW][i]!, x, y, z); mk.wire('paint', [[x, y + 0.1, z], [x + 0.01, y + 0.24, z + 0.015], [x, y + 0.36, z]], 0.006, '#5d9a40', 6, 5); for (const s of [-1, 1]) mk.ball('paint', 0.05, x, y + 0.2, z + s * 0.045, '#5d9a40', { sx: 0.3, sy: 0.35, rx: s * 0.5 }, 8); for (let k = 0; k < 8; k++) mk.ball('paint', 0.034, x - 0.01, y + 0.37 + Math.sin(k * 0.785) * 0.052, z + Math.cos(k * 0.785) * 0.052, [PINK, YELLOW, '#fff'][i]!, { sx: 0.35 }, 8); mk.ball('paint', 0.03, x - 0.018, y + 0.37, z, i === 1 ? '#8a5a30' : '#f2a62b', { sx: 0.5 }, 8); }
}
