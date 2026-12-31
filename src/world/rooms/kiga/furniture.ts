import * as THREE from 'three';
import { seeded } from '../../../games/questions';
import { bent, bevelled, cushion, hole, Maker, roundRect, turned, type Tile, type Tint, type Turn } from './craft';

/** Furniture and toys of the group room, modelled after the photos. Everything stands on the floor and looks to +z. */
export const BEECH = '#eab981', MAPLE = '#f6dfb8', DARKWOOD = '#a9743f', WHITE = '#f4f1ea', BLACK = '#26262b', STEEL = '#c9ced2';
export const RED = '#cc3a2b', BLUE = '#2566ae', YELLOW = '#f4b81f', GREEN = '#57a04a', ORANGE = '#e4762a', VIOLET = '#7a63b0', TEAL = '#36a3a0', PINK = '#e08aa8';
export const RAINBOW = [RED, BLUE, YELLOW, GREEN, ORANGE, VIOLET, TEAL, PINK];
const FLAT: Turn = { rx: -Math.PI / 2 };

/** Board lying on `y`, cut along a drawing (x to the right, y of the drawing to the back) */
export const slab = (mk: Maker, stuff: string, shape: THREE.Shape, d: number, x: number, y: number, z: number, tint: Tint, curves = 8) => mk.board(stuff, shape, d, x, y + d / 2, z, tint, FLAT, curves);

const side = (() => {
  const back = new THREE.Shape(), front = new THREE.Shape();
  back.moveTo(-0.215, 0); back.lineTo(-0.18, 0); back.quadraticCurveTo(-0.135, 0.3, -0.184, 0.635); back.quadraticCurveTo(-0.2, 0.655, -0.216, 0.635); back.quadraticCurveTo(-0.17, 0.3, -0.215, 0);
  front.moveTo(0.152, 0); front.lineTo(0.187, 0); front.lineTo(0.18, 0.28); front.quadraticCurveTo(0.176, 0.326, 0.13, 0.326); front.lineTo(-0.163, 0.326); front.lineTo(-0.163, 0.29); front.lineTo(0.105, 0.29); front.quadraticCurveTo(0.143, 0.287, 0.146, 0.24); front.closePath();
  return [back, front];
})();
/** The chair of the group: beech, legs and seat frame bent in one line, curved back */
export function chair(mk: Maker, x: number, z: number, yaw: number, tint: Tint = BEECH): void {
  mk.at(x, 0, z, yaw, () => {
    for (const s of [-0.17, 0.17]) for (const part of side) mk.board('wood', part, 0.03, s, 0, 0, tint, { ry: -Math.PI / 2 }, 5);
    mk.add('wood', bent(0.312, 0.345, 0.02, 0.012), tint, 0, 0.342, 0.008, FLAT);
    mk.add('wood', bent(0.35, 0.135, 0.018, 0.03), tint, 0, 0.555, -0.17, { rx: 0.1 });
    mk.box('wood', 0.31, 0.03, 0.02, 0, 0.22, -0.166, tint, 0.006);
  });
}
/** Table with round legs and the ochre ring at the adjustable feet */
export function table(mk: Maker, x: number, z: number, w: number, d: number, h = 0.56, round = false): void {
  mk.at(x, 0, z, 0, () => {
    slab(mk, 'wood', round ? circle(w / 2) : roundRect(w, d, 0.07), 0.034, 0, h - 0.034, 0, MAPLE, round ? 28 : 4);
    const [lx, lz] = round ? [w * 0.27, w * 0.27] : [w / 2 - 0.09, d / 2 - 0.09];
    if (!round) { for (const s of [-1, 1]) { mk.box('wood', w - 0.2, 0.065, 0.024, 0, h - 0.1, s * lz, BEECH, 0.005); mk.box('wood', 0.024, 0.065, d - 0.2, s * lx, h - 0.1, 0, BEECH, 0.005); } }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      mk.add('wood', turned([[0.02, 0.05], [0.022, 0.12], [0.034, 0.15], [0.036, h - 0.034]], 12), BEECH, sx * lx, 0, sz * lz);
      mk.rod('gloss', 0.026, 0.016, sx * lx, 0.115, sz * lz, '#d59a1d'); mk.rod('gloss', 0.021, 0.055, sx * lx, 0, sz * lz, '#3a3434');
    }
  });
}
export const circle = (r: number): THREE.Shape => { const s = new THREE.Shape(); s.absarc(0, 0, r, 0, Math.PI * 2, false); return s; };

export interface Cell { x: number; y: number; w: number; h: number }
/** Open shelf. Gives back its compartments, `y` is their floor, `z` 0 its back. */
export function shelf(mk: Maker, w: number, h: number, d: number, columns: number, rows: number, tint: Tint, back: Tint = tint, stuff = 'wood'): Cell[] {
  const t = 0.022, foot = 0.05, cw = (w - t) / columns, ch = (h - foot - t) / rows, cells: Cell[] = [];
  mk.box('paint', w - 0.06, foot, d - 0.06, 0, 0, d / 2 - 0.01, '#6d5b48', 0.003);
  mk.box(stuff, w, h - foot, 0.012, 0, foot, 0.006, back, 0.002);
  for (let i = 0; i <= columns; i++) mk.box(stuff, t, h - foot - (i % columns ? 0.03 : 0), d, -w / 2 + t / 2 + i * cw, foot, d / 2, tint, 0.004);
  for (let i = 0; i <= rows; i++) mk.box(stuff, i === rows ? w + 0.02 : w - 0.004, t, i === rows ? d + 0.015 : d - 0.006, 0, foot + i * ch, d / 2, tint, 0.005);
  for (let row = 0; row < rows; row++) for (let i = 0; i < columns; i++) cells.push({ x: -w / 2 + t / 2 + (i + 0.5) * cw, y: foot + row * ch + t, w: cw - t, h: ch - t });
  return cells;
}
const SPINES = ['#b8392c', '#2a6aa8', '#e6b437', '#3d8450', '#f2eddf', '#7c4f90', '#dc7b2d', '#33475a', '#57a5b0', '#d96b8d', '#8bb04a', '#ece2c4'];
export function books(mk: Maker, { x, y, w, h }: Cell, d: number, seed: number, full = 1): void {
  const r = seeded(seed);
  for (let at = x - w / 2 + 0.01; at < x - w / 2 + w * full - 0.03;) {
    const thick = 0.012 + r() * 0.022, tall = Math.min(h - 0.03, (0.62 + r() * 0.32) * h), deep = d * (0.68 + r() * 0.16), lean = r() < 0.07 ? 0.14 : 0;
    mk.box('paint', thick, tall, deep, at + thick / 2 + lean * tall * 0.5, y, d - 0.03 - deep / 2, SPINES[Math.floor(r() * SPINES.length)]!, 0.002, { rz: -lean });
    at += thick + 0.0015 + lean * tall;
  }
}
/** Plastic or cardboard box with a handle */
export function bin(mk: Maker, x: number, y: number, z: number, w: number, h: number, d: number, tint: Tint, stuff = 'gloss'): void {
  mk.box(stuff, w, h, d, x, y, z, tint, 0.012);
  mk.box(stuff, w + 0.012, 0.022, d + 0.012, x, y + h - 0.016, z, tint, 0.006);
  mk.box('paint', 0.07, 0.022, 0.006, x, y + h * 0.62, z + d / 2, '#fbf7ec', 0.002);
}
const smooth = (points: [number, number][], n: number): [number, number][] => { // more rings along the same outline
  const curve = new THREE.CatmullRomCurve3(points.map(([r, y]) => new THREE.Vector3(r, y, 0)));
  return Array.from({ length: n + 1 }, (_, i) => { const p = curve.getPoint(i / n); return [Math.max(0.001, p.x), Math.max(points[0]![1], p.y)] as [number, number]; });
};
const BAG = smooth([[0.001, 0], [0.34, 0.005], [0.47, 0.07], [0.52, 0.2], [0.47, 0.36], [0.34, 0.5], [0.18, 0.6], [0.06, 0.66], [0.001, 0.67]], 16);
/** Beanbag of six pieces of cloth, with a hollow where somebody has just been sitting */
export function beanbag(mk: Maker, x: number, z: number, yaw: number, a: Tint, b: Tint, size = 1): void {
  mk.at(x, 0, z, yaw, () => {
    for (let i = 0; i < 6; i++) {
      const wedge = turned(BAG, 7, (i * Math.PI) / 3, ((i + 1) * Math.PI) / 3), p = wedge.attributes.position!;
      for (let k = 0; k < p.count; k++) { const px = p.getX(k), py = p.getY(k), pz = p.getZ(k), sit = Math.exp(-((px * px) / 0.08 + (pz - 0.16) ** 2 / 0.07)); p.setY(k, py * (1 - 0.5 * sit)); p.setZ(k, pz * 1.06 - py * 0.1); }
      wedge.computeVertexNormals();
      mk.add('cloth', wedge, i % 2 ? a : b, 0, 0, 0, { sx: size, sy: size, sz: size });
    }
  });
}
export const pillow = (mk: Maker, x: number, y: number, z: number, w: number, tint: Tint, turn: Turn = {}) => mk.add('cloth', cushion(w, w, w * 0.34), tint, x, y, z, turn);

/** Soft toys out of balls */
export function fox(mk: Maker, x: number, y: number, z: number, yaw: number, size = 1): void {
  mk.at(x, y, z, yaw, () => {
    const o = '#d9732f', w = '#fbf3e4';
    mk.ball('cloth', 0.1, 0, 0.1, 0, o, { sy: 1.15 }); mk.ball('cloth', 0.075, 0, 0.1, 0.045, w, { sy: 1.1 }); mk.ball('cloth', 0.095, 0, 0.27, 0.01, o, { sx: 1.12 });
    for (const s of [-1, 1]) { mk.ball('cloth', 0.05, s * 0.045, 0.245, 0.062, w); mk.ball('gloss', 0.012, s * 0.04, 0.285, 0.098, BLACK, {}, 8); mk.add('cloth', turned([[0.042, 0], [0.001, 0.085]], 8), o, s * 0.068, 0.335, 0, { rz: -s * 0.35 }); mk.ball('cloth', 0.04, s * 0.06, 0.035, 0.08, '#6b3a22', { sz: 1.5 }); mk.ball('cloth', 0.03, s * 0.1, 0.13, 0.05, o, { sy: 1.9, rz: s * 0.5 }); }
    mk.ball('gloss', 0.014, 0, 0.255, 0.112, BLACK, {}, 8); mk.ball('cloth', 0.05, 0.11, 0.07, -0.08, o, { sx: 1.8, ry: 0.7 }); mk.ball('cloth', 0.034, 0.19, 0.08, -0.14, w, { sx: 1.5, ry: 0.7 });
  }, { sx: size, sy: size, sz: size });
}
export function frog(mk: Maker, x: number, y: number, z: number, yaw: number, size = 1): void {
  mk.at(x, y, z, yaw, () => {
    const g = '#6bb044';
    mk.ball('cloth', 0.1, 0, 0.09, 0, g, { sx: 1.1, sy: 0.95 }); mk.ball('cloth', 0.09, 0, 0.2, 0.02, g, { sx: 1.2, sy: 0.8 }); mk.ball('cloth', 0.075, 0, 0.09, 0.045, '#d9ecb0');
    for (const s of [-1, 1]) { mk.ball('cloth', 0.036, s * 0.055, 0.27, 0.03, g); mk.ball('gloss', 0.026, s * 0.055, 0.275, 0.048, '#fff', {}, 8); mk.ball('gloss', 0.014, s * 0.054, 0.276, 0.066, BLACK, {}, 8); mk.ball('cloth', 0.05, s * 0.12, 0.035, 0.05, g, { sz: 1.7, sy: 0.7, ry: s * 0.4 }); mk.ball('cloth', 0.028, s * 0.12, 0.1, 0.05, g, { sy: 2, rz: s * 0.5 }); }
    mk.wire('gloss', [[-0.055, 0.19, 0.115], [0, 0.172, 0.124], [0.055, 0.19, 0.115]], 0.005, '#2d5a22', 6, 4);
  }, { sx: size, sy: size, sz: size });
}
export function owlToy(mk: Maker, x: number, y: number, z: number, yaw: number, size = 1): void {
  mk.at(x, y, z, yaw, () => {
    mk.ball('cloth', 0.11, 0, 0.13, 0, '#8d6646', { sy: 1.25 }); mk.ball('cloth', 0.085, 0, 0.11, 0.045, '#e8d3b0', { sy: 1.15 });
    for (const s of [-1, 1]) { mk.ball('cloth', 0.045, s * 0.043, 0.2, 0.075, '#fff6e2', { sz: 0.5 }); mk.ball('gloss', 0.02, s * 0.043, 0.2, 0.097, BLACK, {}, 8); mk.add('cloth', turned([[0.03, 0], [0.001, 0.06]], 6), '#8d6646', s * 0.07, 0.24, 0, { rz: -s * 0.5 }); mk.ball('cloth', 0.05, s * 0.1, 0.12, 0, '#6d4c32', { sx: 0.5, sy: 1.6 }); }
    mk.add('gloss', turned([[0.018, 0], [0.001, 0.04]], 6), YELLOW, 0, 0.185, 0.1, { rx: 2.2 });
  }, { sx: size, sy: size, sz: size });
}

/** One leg, neck or body with stripes that go around it */
function striped(mk: Maker, profile: [number, number][], sides: number, x: number, y: number, z: number, turn: Turn, first = 0): void {
  for (let i = 0; i < profile.length - 1; i++) mk.add('paint', turned(profile, sides, 0, Math.PI * 2, i), (i + first) % 2 ? '#2b2a30' : '#f6f2e8', x, y, z, turn);
}
/** Rocking zebra, the mascot of the group. Looks to +z, about 1.1 m tall. */
export function rockingZebra(mk: Maker): void {
  striped(mk, smooth([[0.001, -0.36], [0.12, -0.33], [0.165, -0.18], [0.155, 0], [0.16, 0.16], [0.12, 0.3], [0.001, 0.36]], 19), 14, 0, 0.62, 0, { rx: Math.PI / 2 });
  striped(mk, smooth([[0.125, 0], [0.1, 0.14], [0.078, 0.3], [0.075, 0.42]], 9), 12, 0, 0.66, 0.2, { rx: 0.55 }, 1);
  striped(mk, smooth([[0.001, -0.12], [0.08, -0.08], [0.094, 0.02], [0.07, 0.14], [0.058, 0.2]], 6), 12, 0, 1.06, 0.43, { rx: 1.95 }, 0);
  mk.ball('paint', 0.064, 0, 0.99, 0.63, '#3a3740', { sx: 0.95 });
  for (const s of [-1, 1]) {
    for (const [z, tilt] of [[0.22, -0.2], [-0.22, 0.2]] as const) striped(mk, smooth([[0.03, 0], [0.034, 0.2], [0.05, 0.38], [0.06, 0.48]], 9), 8, s * 0.13, 0.13, z * 1.35, { rx: tilt, rz: s * 0.09 }, 1);
    mk.ball('gloss', 0.016, s * 0.078, 1.09, 0.47, BLACK, {}, 8);
    mk.add('paint', turned([[0.03, 0], [0.034, 0.04], [0.001, 0.12]], 8), '#f6f2e8', s * 0.055, 1.12, 0.36, { rz: -s * 0.3, sz: 0.5 });
    const rocker = new THREE.Shape(); rocker.moveTo(-0.62, 0.13); rocker.quadraticCurveTo(0, -0.1, 0.62, 0.13); rocker.lineTo(0.62, 0.18); rocker.quadraticCurveTo(0, -0.03, -0.62, 0.18); rocker.closePath();
    mk.board('wood', rocker, 0.035, s * 0.17, 0.012, 0, BEECH, { ry: -Math.PI / 2 }, 12);
  }
  for (const z of [-0.36, 0.36]) mk.box('wood', 0.37, 0.024, 0.06, 0, 0.095, z, BEECH);
  const mane = new THREE.Shape(); mane.moveTo(0, 0); mane.lineTo(0.05, 0.01); mane.quadraticCurveTo(0.075, 0.24, 0.05, 0.52); mane.lineTo(0, 0.52); mane.closePath();
  mk.at(0, 0.7, 0.165, -Math.PI / 2, () => mk.board('cloth', mane, 0.03, 0, 0, 0, '#2b2a30', { rz: -0.55 + Math.PI, rx: Math.PI }));
  mk.add('cloth', cushion(0.3, 0.34, 0.09), RED, 0, 0.785, -0.03); mk.rod('wood', 0.014, 0.3, 0.15, 0.95, 0.35, RED, 0.014, 8, { rz: Math.PI / 2 });
  mk.wire('cloth', [[0, 0.7, -0.34], [0, 0.68, -0.44], [0, 0.5, -0.47]], 0.016, '#2b2a30', 6, 6); mk.ball('cloth', 0.036, 0, 0.45, -0.47, '#2b2a30', { sy: 1.9 }, 8);
}

/** Kamishibai: Japanese paper theatre. Wooden case with a handle, two wings stand open, the picture sits inside. */
export function kamishibai(mk: Maker, picture: Tile): void {
  const w = 0.82, h = 0.64;
  const frame = hole(roundRect(w, h, 0.05, -w / 2, 0), roundRect(w - 0.15, h - 0.15, 0.015, -(w - 0.15) / 2, 0.075));
  mk.board('wood', frame, 0.03, 0, 0, 0.05, BEECH, {}, 5); mk.box('wood', w - 0.02, h - 0.02, 0.014, 0, 0.01, -0.04, BEECH);
  for (const s of [-1, 1]) mk.box('wood', 0.018, h - 0.04, 0.08, s * (w / 2 - 0.02), 0.02, 0, BEECH);
  mk.box('wood', w - 0.04, 0.018, 0.09, 0, 0, 0, BEECH); mk.box('wood', w - 0.04, 0.018, 0.09, 0, h - 0.02, 0, BEECH);
  mk.picture(picture, w - 0.14, 0, h / 2, 0.012);
  for (const s of [-1, 1]) { // wings with a scalloped edge
    const wing = new THREE.Shape(); wing.moveTo(0, 0.01); wing.lineTo(0.3, 0.01); wing.quadraticCurveTo(0.37, 0.12, 0.31, 0.22); wing.quadraticCurveTo(0.39, 0.33, 0.31, 0.44); wing.quadraticCurveTo(0.33, 0.6, 0.18, 0.62); wing.lineTo(0, h - 0.01); wing.closePath();
    mk.at(s * w / 2, 0, 0.065, s > 0 ? -0.62 : 0.62, () => mk.board('wood', wing, 0.016, 0, 0, 0, MAPLE, { sx: s }, 6));
  }
  mk.wire('wood', [[-0.1, h - 0.01, 0], [-0.085, h + 0.055, 0], [0.085, h + 0.055, 0], [0.1, h - 0.01, 0]], 0.012, DARKWOOD, 12, 6);
}

/** Winter coat on a hook, hanging from `y` */
export function coat(mk: Maker, x: number, y: number, z: number, tint: Tint, trim: Tint, hood = true): void {
  const body = new THREE.Shape(); body.moveTo(-0.16, -0.5); body.quadraticCurveTo(0, -0.53, 0.16, -0.5); body.lineTo(0.12, -0.13); body.quadraticCurveTo(0.09, -0.03, 0.03, -0.03); body.lineTo(-0.03, -0.03); body.quadraticCurveTo(-0.09, -0.03, -0.12, -0.13); body.closePath();
  mk.add('cloth', new THREE.ExtrudeGeometry(body, { depth: 0.05, bevelSize: 0.018, bevelThickness: 0.03, bevelOffset: -0.012, bevelSegments: 2, curveSegments: 5 }).translate(0, 0, -0.025), tint, x, y, z);
  for (const s of [-1, 1]) { mk.ball('cloth', 0.042, x + s * 0.145, y - 0.26, z + 0.01, tint, { sy: 4.4, rz: s * 0.16 }, 10); mk.ball('cloth', 0.034, x + s * 0.18, y - 0.44, z + 0.012, trim, { sy: 0.8 }, 8); }
  if (hood) mk.ball('cloth', 0.085, x, y - 0.05, z + 0.005, trim, { sy: 1.05, sz: 0.65 }, 10);
  mk.box('cloth', 0.012, 0.42, 0.012, x, y - 0.5, z + 0.054, trim, 0.003);
  for (let i = 0; i < 3; i++) mk.ball('gloss', 0.011, x + 0.026, y - 0.17 - i * 0.12, z + 0.06, '#fff6d8', {}, 6);
}
export function backpack(mk: Maker, x: number, y: number, z: number, a: Tint, b: Tint, turn: Turn = {}): void {
  mk.at(x, y, z, 0, () => {
    mk.add('cloth', bevelled(0.27, 0.34, 0.13, 0.055), a, 0, 0.18, 0); mk.add('cloth', bevelled(0.21, 0.15, 0.07, 0.03), b, 0, 0.1, 0.08); mk.box('metal', 0.03, 0.02, 0.01, 0, 0.23, 0.066, STEEL, 0.003);
    mk.wire('cloth', [[-0.05, 0.34, -0.03], [0, 0.4, -0.03], [0.05, 0.34, -0.03]], 0.01, b, 8, 5); for (const s of [-1, 1]) mk.wire('cloth', [[s * 0.07, 0.32, -0.07], [s * 0.1, 0.17, -0.13], [s * 0.08, 0.03, -0.07]], 0.014, b, 6, 5);
  }, turn);
}
export function pencils(mk: Maker, x: number, y: number, z: number, cup: Tint, seed: number): void {
  const r = seeded(seed); mk.add('gloss', turned([[0.001, 0], [0.034, 0], [0.036, 0.09], [0.031, 0.09], [0.03, 0.012], [0.001, 0.012]], 12), cup, x, y, z);
  for (let i = 0; i < 8; i++) { const a = r() * 6.3, k = 0.016; mk.at(x + Math.cos(a) * k, y + 0.015, z + Math.sin(a) * k, 0, () => { mk.rod('gloss', 0.0055, 0.13, 0, 0, 0, RAINBOW[i]!, 0.0055, 6); mk.add('paint', turned([[0.0055, 0.13], [0.001, 0.148]], 6), MAPLE); }, { rx: Math.sin(a) * 0.2, rz: -Math.cos(a) * 0.2 }); }
}
/** Drinking bottle of a child */
export function bottle(mk: Maker, x: number, y: number, z: number, tint: Tint, lid: Tint): void {
  mk.add('gloss', turned([[0.001, 0], [0.034, 0], [0.037, 0.006], [0.037, 0.15], [0.026, 0.175], [0.026, 0.18]], 12), tint, x, y, z); mk.rod('gloss', 0.029, 0.04, x, y + 0.175, z, lid); mk.wire('gloss', [[x - 0.02, y + 0.21, z], [x, y + 0.245, z], [x + 0.02, y + 0.21, z]], 0.006, lid, 6, 5);
}
/** Lunch box with an open lid */
export function lunch(mk: Maker, x: number, y: number, z: number, yaw: number, tint: Tint): void {
  mk.at(x, y, z, yaw, () => {
    mk.add('gloss', hollow(0.2, 0.05, 0.15), tint); mk.box('gloss', 0.2, 0.012, 0.15, 0, 0.045, -0.155, tint, 0.005, { rx: 0.25 });
    for (let i = 0; i < 4; i++) mk.ball('gloss', 0.017, -0.06 + (i % 2) * 0.03, 0.028, -0.03 + Math.floor(i / 2) * 0.035, i % 2 ? '#7d2f5a' : '#8fbf3f', {}, 8);
    mk.box('paint', 0.075, 0.03, 0.1, 0.045, 0.01, 0, '#d9a866', 0.01); mk.box('paint', 0.08, 0.008, 0.104, 0.045, 0.02, 0, '#f3dd8a', 0.002);
  });
}
/** Tray or box without lid */
export function hollow(w: number, h: number, d: number, t = 0.008): THREE.BufferGeometry {
  const parts = [bevelled(w, t, d, t / 3).translate(0, t / 2, 0), bevelled(w, h, t, t / 3).translate(0, h / 2, d / 2 - t / 2), bevelled(w, h, t, t / 3).translate(0, h / 2, -d / 2 + t / 2), bevelled(t, h, d, t / 3).translate(-w / 2 + t / 2, h / 2, 0), bevelled(t, h, d, t / 3).translate(w / 2 - t / 2, h / 2, 0)];
  return joined(parts);
}
export function joined(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const position: number[] = [], normal: number[] = [], index: number[] = [];
  for (const part of parts) { const start = position.length / 3; position.push(...part.attributes.position!.array); normal.push(...part.attributes.normal!.array); for (const i of part.index!.array) index.push(start + i); }
  const all = new THREE.BufferGeometry(); all.setAttribute('position', new THREE.Float32BufferAttribute(position, 3)); all.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3)); all.setIndex(index);
  return all;
}
/** Hangs a picture with two pegs from a cord */
export function pinned(mk: Maker, picture: Tile, x: number, y: number, z: number, w: number, tilt: number, peg: Tint): void {
  mk.at(x, y, z, 0, () => { const h = w / picture.ratio; mk.picture(picture, w, 0, -h / 2 - 0.012, 0.009); mk.box('paint', w + 0.05, h + 0.05, 0.004, 0, -h - 0.037, 0.003, peg, 0.001); for (const s of [-1, 1]) mk.box('wood', 0.012, 0.05, 0.016, s * w * 0.36, -0.022, 0.012, MAPLE, 0.003); }, { rz: tilt });
}
