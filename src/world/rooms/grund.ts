import * as THREE from 'three';
import { t } from '../../i18n';
import { STATIONS } from '../../games/stations';
import { floating, type Zone } from '../kit';
import * as make from './grund/furniture';
import { plant } from './grund/plants';
import { outside } from './grund/outside';
import * as print from './grund/prints';
import { clock, dust, planets } from './grund/alive';
import { Room, lit, pipe, sheet, shuffler, skin, slab, turned } from './grund/room';
import { ceiling, door, H, SUN, walls, windows, X, Z } from './grund/shell';

const E = Math.PI / 2, W = -Math.PI / 2, N = Math.PI;
/** Reading steps in the corner: from z, to z, height */
const STEPS = [{ z0: 3.1, z1: 3.85, h: 0.4 }, { z0: 3.85, z1: 4.6, h: 0.8 }, { z0: 4.6, z1: 5.3, h: 1.2 }, { z0: 5.3, z1: 6.48, h: 1.6 }], STEPS_X: [number, number] = [4.4, 8.72];
const BUS_AT = { x: -0.85, z: -5.2 };

/** Baked light, see grund/bake.mjs. Without it the room is only evenly bright. */
async function baked(): Promise<Uint8Array | null> {
  const answer = await fetch(make.url('light.bin')).catch(() => null);
  return answer?.ok && !answer.headers.get('content-type')?.includes('html') ? new Uint8Array(await answer.arrayBuffer()) : null;
}

/**
 * Elementary classroom and library in one large room, like the double rooms of the school: coffered concrete ceiling,
 * folding wall, beech tables on one side, oak bookcases, red benches, navy rug and the glass front to the green court on the other.
 */
export async function build(): Promise<Zone> {
  const b = new Room(1100);
  const [m, light, shell, trees, duck, aloe] = await Promise.all([
    make.surfaces(), baked(), make.images.loadAsync(make.url('shell.webp')), make.images.loadAsync(make.url('trees.webp')),
    make.load('duck'), make.load('potted_plant_04'),
  ]);
  const r = shuffler(8), f = b.at();
  duck.scene.traverse((o) => { if (o instanceof THREE.Mesh) (o.material as THREE.MeshStandardMaterial).color.setRGB(1.5, 1.95, 1.2); }); // its picture is rather orange
  walls(b, shell); ceiling(b, m); windows(b, m); door(b, m);
  const shade = outside(b, trees);
  for (const [w, d, x, z] of [[2 * X, 0.03, 0, -Z + 0.012], [X - 1.05, 0.03, -(X + 1.05) / 2, Z - 0.012], [X - 1.05, 0.03, (X + 1.05) / 2, Z - 0.012], [0.03, 2 * Z, -X + 0.012, 0]] as const) f.box(w, 0.1, d, m.satin('#4b4e52'), x, 0, z, 0, false);

  // ---- Library ----
  make.bookcase(b.at(5.35, 0, -Z + 0.17), m, 6, 3, { gaps: [[0, 2]] }); b.block(5.35, -Z + 0.17, 6, 0.34);
  f.at(5.35, 2.62, -Z + 0.02).box(2.2, 0.7, 0.03, m.beech(), 0, -0.35, 0, 0.006).put(sheet(2.1, 0.62, print.SIGN), m.posters, 0, 0, 0.017, false);
  print.LETTERS.slice(0, 5).forEach((_, i) => { const g = b.at(3.0 + i * 0.27, 2.15, -Z + 0.19, (r() - 0.5) * 0.3); g.box(0.24, 0.24, 0.13, m.beech(), 0, 0, 0, 0.008).put(sheet(0.22, 0.22, print.letter(i)), m.papers, 0, 0.12, 0.066, false); });
  for (const [i, x] of [[0, 6.95], [5, 7.2], [8, 7.45]] as const) make.facing(b.at(x, 2.15, -Z + 0.2, (i % 3) * 0.08 - 0.08), m, i, 0.29);
  plant(b.at(8.05, 2.15, -Z + 0.2), m, 'spider', 1);
  // A rubber duck has its own reading room in the bookcase
  b.at(3.02, 0.533, -Z + 0.2, -0.35).model(duck); f.box(0.86, 0.006, 0.26, m.ribbed('#e0a53a'), 2.85, 0.529, -Z + 0.18); make.open(b.at(2.98, 0.537, -Z + 0.3, 0.15, 0, 0, 0.42), m, 2); plant(b.at(3.23, 0.533, -Z + 0.18), m, 'snake', 9, '#c9704a', 0.5);
  // The navy rug and the red bench: two parts next to each other
  const navy = print.melange(), rug = skin(lit(new THREE.MeshStandardMaterial({ map: navy, roughness: 1 })));
  f.at(5.2, 0.014, -1.5).put(make.disc(1.75, 48), rug, 0, 0, 0, false).put(new THREE.TorusGeometry(1.745, 0.008, 5, 64).rotateX(-Math.PI / 2), m.matt('#1b2743'), 0, -0.004, 0, false);
  make.bench(b.at(4.66, 0, -4.05), m); make.bench(b.at(5.72, 0, -3.99, -0.02), m); b.block(5.19, -4.02, 2.12, 0.96);
  make.open(b.at(4.75, 0.36, -3.9, 0.5), m, 2, 0.42, 0.29, '#c8372d'); make.lying(b.at(5.95, 0.36, -4.1, -0.4), m, 12); make.lying(b.at(5.93, 0.38, -4.1, 0.1), m, 21, 0.17, 0.24); make.cushion(b.at(5.5, 0.45, -4.3, 0.4, -0.5), m, '#24406e', 0.36);
  make.open(b.at(4.55, 0.018, -0.9, 0.7), m, 2, 0.42, 0.29, '#3c8a50'); make.lying(b.at(5.6, 0.018, -0.65, -0.5), m, 40, 0.2, 0.27, 0.014); make.facing(b.at(5.98, 0.02, -1.35, -1.1, -1.35), m, 1, 0.28);
  // Reading desk along the windows, chairs on runners, blue bags and a blue step as in the photo
  const deskFrom = -6.3, deskTo = 2.3, long = deskTo - deskFrom, mid = (deskFrom + deskTo) / 2;
  f.at(X - 0.3, 0, mid).put(slab(0.56, 0.03, long - 0.04, 0.004, 0.35), m.satin('#e9e3d6'), 0, 0.735, 0).put(new THREE.CylinderGeometry(0.035, 0.035, long, 12, 12).rotateX(Math.PI / 2), m.beech('#ffe0b0'), -0.28, 0.735, 0).box(0.03, 0.12, long - 0.1, m.satin('#d9d6cf'), -0.2, 0.6, 0);
  for (const z of [-6.1, -3.9, -1.7, 0.4, 2.1]) f.put(new THREE.CylinderGeometry(0.045, 0.045, 0.72, 14), m.satin('#f1f0ec'), X - 0.42, 0.36, z).put(new THREE.CylinderGeometry(0.075, 0.075, 0.012, 14), m.satin('#e2e0da'), X - 0.42, 0.006, z);
  b.block(X - 0.3, mid, 0.62, long);
  for (const [z, turn] of [[-4.9, 0.1], [-2.9, -0.16], [-0.6, 0.06]] as const) { make.chair(b.at(7.95, 0, z, E + turn), m, 0.42); b.block(7.95, z, 0.4, 0.42); }
  make.open(b.at(8.66, 0.75, -2.85, W + 0.1), m, 2); make.open(b.at(8.68, 0.75, -0.55, W - 0.12), m, 0, 0.4, 0.28, '#d8362c'); make.lying(b.at(8.7, 0.75, -4.75, 0.3), m, 5); make.lying(b.at(8.7, 0.77, -4.76, 0.1), m, 17, 0.18, 0.25);
  for (let i = 0; i < 9; i++) f.at(8.68 + r() * 0.02, 0.75 + i * 0.032, -5.85 + r() * 0.02, r() * 0.06).box(0.36, 0.03, 0.34, m.matt(i % 2 ? '#1c49a8' : '#2356bd'), 0, 0, 0, 0.012);
  plant(b.at(8.7, 0.75, 0.75), m, 'heart', 2, '#c9704a', 1.15); plant(b.at(8.74, 0.75, 1.25), m, 'spider', 3, '#3d7fa8'); plant(b.at(8.74, 0.75, 1.8), m, 'snake', 4, '#f2efe8'); b.at(8.7, 0.75, -1.75, 0.4).model(aloe);
  for (const [w, h, x, z] of [[0.42, 0.2, 8.62, -5.3], [0.42, 0.4, 8.78, -5.3]] as const) f.box(0.2, h, w, m.satin('#1f56c4'), x, 0, z, 0.02);
  make.crate(b.at(8.66, 0, -4.35, W), m, '#2a62cf', 0.4, 0.26, 0.32);
  // Picture books that show their fronts, on a low stand between classroom and library
  const stand = b.at(2.35, 0, -4.72, E);
  stand.box(1.5, 0.12, 0.34, m.oak()).box(1.5, 1.5, 0.03, m.oak(), 0, 0, -0.15);
  for (let k = 0; k < 4; k++) { const g = stand.at(0, 0.14 + k * 0.36, 0.1 - k * 0.055); g.box(1.5, 0.02, 0.1, m.oak()).box(1.5, 0.05, 0.012, m.oak('#ffe0b0'), 0, 0, 0.05); for (let i = 0; i < 6; i++) make.facing(g.at(-0.61 + i * 0.244, 0.02, 0.01), m, (i * 5 + k * 4) % 12, 0.29 - (i % 3) * 0.02, -0.2); }
  for (const x of [-0.75, 0.75]) stand.box(0.03, 1.55, 0.36, m.oak(), x);
  stand.at(0, 0, -0.166, N).box(1.4, 1.2, 0.006, m.matt('#d9b98a'), 0, 0.25);
  for (let i = 0; i < 4; i++) stand.at(-0.51 + i * 0.34, 0.86 + (i % 2) * 0.06, -0.1705, N, 0, (r() - 0.5) * 0.1).put(sheet(0.29, 0.365, print.drawn(16 + i)), m.art, 0, 0, 0, false);
  b.block(2.35, -4.72, 0.4, 1.56);
  make.sorting(b.at(2.95, 0, 0.75, E + 0.0), m, duck); b.block(2.95, 0.75, 0.42, 1.55);

  // Reading steps with cushions, the highest place of the room
  const sx = (STEPS_X[0] + STEPS_X[1]) / 2, sw = STEPS_X[1] - STEPS_X[0];
  make.tribune(b.at(sx, 0, 0), m, sw, STEPS);
  b.block(STEPS_X[0] - 0.02, 4.8, 0.08, 3.4); b.block(X, 4.8, 0.5, 3.4);
  const rail = m.satin('#33404d'), top = STEPS[3]!.h; // rail at the open side of the platform
  f.put(pipe([[STEPS_X[0], 1.2, 4.68], [STEPS_X[0], 2.0, 4.68], [STEPS_X[0], top + 0.85, 5.34], [STEPS_X[0], top + 0.85, 6.44]], 0.02, 0.08, 8), rail);
  for (const z of [5.34, 5.9, 6.42]) f.put(pipe([[STEPS_X[0], top, z], [STEPS_X[0], top + 0.85, z]], 0.014, 0.05, 6), rail);
  f.put(pipe([[STEPS_X[0], top + 0.45, 5.34], [STEPS_X[0], top + 0.45, 6.44]], 0.012, 0.05, 6), rail);
  const colors = ['#24406e', '#f0b323', '#2f8f86', '#e7e0d0', '#c8623a', '#5d86b8'];
  for (const [x, z, h, turn, c] of [[5.0, 3.62, 0.4, 0.2, 1], [6.1, 3.6, 0.4, -0.3, 0], [7.6, 3.6, 0.4, 0.15, 2], [5.6, 4.36, 0.8, 0.4, 3], [7.0, 4.36, 0.8, -0.1, 4], [8.2, 4.34, 0.8, 0.2, 5], [6.4, 5.06, 1.2, 0.3, 2], [7.7, 5.05, 1.2, -0.25, 1]] as const) make.cushion(b.at(x, h + 0.07, z, turn), m, colors[c]!, 0.44);
  for (const [x, z, turn, c] of [[5.2, 6.22, 0.15, 0], [5.72, 6.24, -0.12, 4], [6.2, 6.2, 0.3, 3]] as const) make.cushion(b.at(x, top + 0.2, z, turn, 1.25), m, colors[c]!, 0.44);
  make.open(b.at(6.7, 0.8, 4.1, 0.4), m, 2, 0.42, 0.29, '#6f4a92'); make.lying(b.at(5.3, 1.2, 5.0, 0.5), m, 30); make.lying(b.at(5.31, 1.22, 5.0, 0.2), m, 9, 0.18, 0.25);
  // Small shelf on the platform; behind it the first feather
  make.openShelf(b.at(7.95, top, 5.47, N), m, 2, 2, 0.42, 0.36, 0.3); b.block(7.95, 5.47, 0.92, 0.34);
  for (const k of [0, 1]) for (const i of [0, 1]) make.shelfful(b.at(7.95, top + 0.085 + k * 0.36, 5.47, N).at(-0.4 + i * 0.42, 0, -0.12), m, 0.38, 0.29, 900 + k * 2 + i, 0.2);
  b.at(8.2, top + 0.81, 5.47, 0, 0, 0, 0.9).model(aloe); make.facing(b.at(7.75, top + 0.81, 5.5, N + 0.2), m, 9, 0.27);
  f.at(6.0, 3.1, Z - 0.014, N).put(sheet(0.86, 0.78, print.WORM), m.posters, 0, 0, 0, false);

  // Little reading house next to the steps
  const hut = { x: 3.45, z: 5.7, w: 1.5, d: 1.5 };
  make.house(b.at(hut.x, 0, hut.z), m, hut.w, hut.d, 1.62, 2.25);
  for (const s of [-1, 1]) b.block(hut.x + s * (hut.w / 2 - 0.02), hut.z, 0.06, hut.d);
  make.cushion(b.at(hut.x - 0.3, 0.09, hut.z + 0.42, 0.3), m, '#f0b323', 0.55, 0.2); make.cushion(b.at(hut.x + 0.32, 0.26, hut.z + 0.55, -0.1, 1.2), m, '#24406e', 0.5, 0.18); make.cushion(b.at(hut.x + 0.25, 0.08, hut.z + 0.2, 0.7), m, '#2f8f86', 0.45, 0.17);
  f.at(hut.x, 0.012, hut.z).put(make.disc(0.62, 28), m.matt('#d9675a'), 0, 0, 0, false);

  // ---- Folding wall between classroom and library as in the photo of 1975, pushed together: today it is one large room ----
  const PANEL = 0.8, LEAN = 1.25, pack = PANEL * Math.cos(LEAN), sage = m.matt('#7f9a8b');
  for (let i = 0; i < 4; i++) {
    const g = b.at(1.95, 0.03, -Z + 0.05 + (i + 0.5) * pack, (i % 2 ? -1 : 1) * (E - LEAN));
    g.put(slab(PANEL + 0.02, H - 0.09, 0.05, 0.006, 0.4), sage, 0, (H - 0.09) / 2, 0); for (const y of [0, H - 0.14]) g.box(PANEL + 0.02, 0.05, 0.062, m.steel('#8d9296'), 0, y);
    if (i === 3) for (const k of [0, 1]) g.at(k ? 0.05 : -0.04, 1.35 + k * 0.52, 0.028, 0, 0, k ? 0.05 : -0.04).put(sheet(0.34, 0.43, print.drawn(17 + k * 2)), m.art, 0, 0, 0, false);
  }
  f.box(0.1, 0.034, 2 * Z, m.steel('#8d9296'), 1.95, H - 0.034); b.block(1.95, -Z + 0.5, PANEL, 1.0);

  // ---- English corner: the school bus made of cardboard ----
  make.bus(b.at(BUS_AT.x, 0, BUS_AT.z), m);
  const { long: bl, wide: bw } = make.BUS;
  for (const s of [-1, 1]) b.block(BUS_AT.x + 0.25, BUS_AT.z + s * (bw / 2 - 0.02), bl - 0.5, 0.05);
  b.block(BUS_AT.x - bl / 2 + 0.25, BUS_AT.z, 0.62, bw);
  f.at(-0.75, 2.75, -Z + 0.014).put(sheet(1.75, 1.09, print.MAP), m.posters, 0, 0, 0, false);
  f.at(1.02, 2.62, -Z + 0.014).put(sheet(0.98, 0.83, print.WORDS), m.posters, 0, 0, 0, false);

  // ---- Front of the class ----
  const frame = m.beech('#f0c081');
  const slate = skin(lit(new THREE.MeshStandardMaterial({ map: print.board(), roughness: 0.92 }))), glass = skin(lit(new THREE.MeshStandardMaterial({ color: '#111', emissive: '#fff', emissiveMap: print.screen(), emissiveIntensity: 0.62, roughness: 0.18 })));
  const front = b.at(-7.05, 0, -Z);
  front.put(sheet(2.95, 1.2, undefined, 4, 2), slate, 0, 1.62, 0.041, false).box(2.95, 1.2, 0.03, m.matt('#22332b'), 0, 1.02, 0.02);
  for (const y of [1.0, 2.2]) front.box(3.05, 0.05, 0.06, frame, 0, y, 0.03, 0.006); for (const s of [-1, 1]) front.box(0.05, 1.25, 0.06, frame, s * 1.5, 1.0, 0.03, 0.006);
  front.box(2.7, 0.018, 0.1, frame, 0, 0.985, 0.09, 0.004); for (let i = 0; i < 6; i++) front.at(-1.0 + i * 0.09 + r() * 0.03, 1.012, 0.1, r()).put(new THREE.CylinderGeometry(0.0055, 0.0055, 0.06, 6).rotateZ(Math.PI / 2), m.matt(['#fff', '#f6dc8a', '#a8dcae', '#f3b7b0', '#a9d4f3', '#fff'][i]!)); front.box(0.16, 0.05, 0.06, m.matt('#d9a441'), 0.9, 1.003, 0.1, 0.012);
  const board = b.at(-4.1, 0, -Z); // interactive screen
  board.box(2.16, 1.26, 0.075, m.satin('#1c1f23'), 0, 1.05, 0.06, 0.014).put(sheet(2.06, 1.159), glass, 0, 1.685, 0.0995, false).box(0.3, 0.012, 0.01, m.satin('#3b74c0'), 0, 1.07, 0.098).box(2.0, 0.03, 0.07, m.satin('#2c3035'), 0, 1.0, 0.1, 0.006);
  for (const [i, c] of ['#d8362c', '#2f78c8', '#23232b'].entries()) board.at(-0.5 + i * 0.16, 1.037, 0.115).put(new THREE.CylinderGeometry(0.007, 0.007, 0.13, 8).rotateZ(Math.PI / 2), m.satin(c));
  f.at(-5.4, 2.72, -Z + 0.014).put(sheet(6.4, 0.55, print.ALPHABET), m.posters, 0, 0, 0, false);
  // Teacher's desk with the globe
  const teacher = b.at(-8.05, 0, -4.4, E);
  teacher.put(slab(1.4, 0.03, 0.7, 0.006), m.beech(), 0, 0.705, 0).box(0.42, 0.62, 0.6, m.beech('#f3d3a2'), -0.42, 0.07, 0, 0.006).box(0.04, 0.69, 0.6, m.beech(), 0.66, 0, 0, 0.004).box(1.0, 0.36, 0.02, m.beech('#f3d3a2'), 0.15, 0.3, 0.26);
  for (let i = 0; i < 3; i++) teacher.box(0.37, 0.18, 0.02, m.satin('#f3f2ee'), -0.42, 0.1 + i * 0.195, -0.305, 0.004).box(0.12, 0.012, 0.02, m.steel(), -0.42, 0.2 + i * 0.195, -0.322);
  b.block(-8.05, -4.4, 0.74, 1.44);
  const ball = make.globe(teacher.at(0.45, 0.72, 0.1, 0.6), m); for (let i = 0; i < 5; i++) make.booklet(teacher.at(-0.4 + r() * 0.02, 0.72 + i * 0.008, 0.05, r() * 0.3), m, i);
  make.cup(teacher.at(-0.05, 0.72, 0.2), m, '#d8362c', 6); teacher.at(0.08, 0.72, 0.06).put(turned([[0, 0.012], [0.02, 0.002], [0.036, 0.02], [0.041, 0.045], [0.03, 0.07], [0.008, 0.066], [0, 0.058]], 14), m.gloss('#c8261f')).put(new THREE.CylinderGeometry(0.002, 0.003, 0.03, 5), m.matt('#5a3a1c'), 0, 0.075, 0);

  // ---- Group tables ----
  const pupils = shuffler(31), CASES = ['#d9a59a', '#26427a', '#3a8a7a', '#c8623a', '#7a4fa8', '#e0b030'], CUPS = ['#2f78c8', '#d8518a', '#3c9a50', '#f08a1c', '#38a3a0', '#7a4fa8'];
  const place = (g: ReturnType<Room['at']>, i: number) => { // one pupil, sits at -z and looks to +z
    const kind = [3, 1, 0, 3, 1, 2][i % 6]!, right = pupils() < 0.8 ? 1 : -1, slant = (pupils() - 0.5) * 0.3;
    make.open(g.at(0.02, 0, -0.16, slant), m, kind, kind === 2 ? 0.42 : 0.36, 0.25, ['#3c9a50', '#2f78c8', '#f0b01c', '#d8362c'][i % 4]);
    if (i % 2) make.roll(g.at(-0.03, 0, 0.09, (pupils() - 0.5) * 0.4), m, CASES[i % 6]!); else make.etui(g.at(-0.04, 0, 0.08, (pupils() - 0.5) * 0.3), m, CASES[(i + 1) % 6]!);
    make.pencil(g.at(right * 0.12, 0.018, -0.14, 0.9 + pupils()), m, ['#e0402f', '#2f78c8', '#3c9a50', '#f0b01c'][i % 4]!); if (i % 3 !== 1) make.bottle(g.at(-0.26 + pupils() * 0.02, 0, 0.13), m, CUPS[i % 6]!, i % 2 ? '#f2f2ee' : '#2b3036'); else make.gluestick(g.at(0.24, 0, 0.1), m);
    if (i % 4 === 2) make.booklet(g.at(0.25, 0, -0.03, 0.2), m, (i * 3) % 8); if (i % 5 === 1) make.ruler(g.at(0.2, 0.002, 0.03, -0.6), m, CUPS[(i + 3) % 6]);
  };
  [[-6.3, -2.3, 0.03], [-3.25, -2.2, -0.05], [-4.75, 1.45, 0.04]].forEach(([x, z, turn], g) => {
    const group = b.at(x!, 0, z!, turn!);
    for (const s of [-1, 1]) make.table(group.at(0, 0, s * 0.327, s > 0 ? 0 : N), m, 1.36, 0.65);
    b.block(x!, z!, 1.46, 1.4);
    for (const s of [-1, 1]) for (const k of [-1, 1]) {
      const i = g * 4 + (s + 1) + (k + 1) / 2, out = 0.86 + (i % 3) * 0.07, off = i === 6;
      make.chair(group.at(k * 0.34 + (r() - 0.5) * 0.05, 0, s * out, (s > 0 ? N : 0) + (off ? 0.7 : (r() - 0.5) * 0.24)), m);
      place(group.at(k * 0.34, 0.64, s * 0.36, s > 0 ? N : 0), i);
    }
    b.block(x!, z!, 1.16, 2.34);
    make.cup(group.at(0.02, 0.64, 0.02), m, CUPS[g * 2]!, 7);
  });

  // ---- Morning circle ----
  f.at(-0.95, 0.012, 1.35).put(make.disc(1.75, 48), skin(lit(new THREE.MeshStandardMaterial({ map: print.circle(), roughness: 1 }))), 0, 0, 0, false);
  for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2 + 0.2; if (i !== 7) make.pad(b.at(-0.95 + Math.sin(a) * 1.4, 0.012, 1.35 + Math.cos(a) * 1.4, a), m, print.TILES[(i * 3) % 10]!); }
  b.at(-0.95, 0.012, 1.35).put(turned([[0, 0.0], [0.09, 0.0], [0.13, 0.05], [0.135, 0.07], [0.125, 0.07], [0.085, 0.015], [0, 0.012]], 20), m.gloss('#e9d9b0')); // singing bowl
  b.at(-0.8, 0.012, 1.55, 0.7).put(turned([[0, 0], [0.012, 0], [0.014, 0.14], [0.022, 0.15], [0.022, 0.19], [0, 0.2]], 10).rotateZ(Math.PI / 2), m.beech('#d99a5a'), 0.1, 0.022, 0);

  // ---- West wall: cupboard, shelves with boxes and red files, pictures on lines ----
  const west = -X;
  make.cupboard(b.at(west + 0.24, 0, -2.45, E), m, 3, 0.52, 2.12, 0.44); b.block(west + 0.24, -2.45, 0.5, 1.7);
  make.openShelf(b.at(west + 0.23, 0, 0.55, E), m, 7, 3, 0.58, 0.34, 0.4); b.block(west + 0.23, 0.55, 0.46, 4.12);
  const tints = ['#f2c11d', '#f2c11d', '#c8322c', '#2f78c8', '#f2c11d', '#3c9a50', '#e8792a'];
  for (let k = 0; k < 3; k++) for (let i = 0; i < 7; i++) {
    const g = b.at(west + 0.23, 0.063 + k * 0.34, 0.55, E).at(-1.74 + i * 0.58, 0, 0);
    if ((i + k * 2) % 7 === 3 || (i + k * 2) % 7 === 4) { for (let q = 0; q < 6; q++) make.file(g.at(-0.215 + q * 0.086, 0, 0.03, W).at(0, 0, 0, E), m, q === 4 && k ? '#e8e2d2' : '#c4261f'); }
    else if ((i + k) % 5 === 4) { for (let q = 0; q < 8; q++) make.booklet(g.at(-0.12 + (q % 2) * 0.24, Math.floor(q / 2) * 0.02, 0.02, (r() - 0.5) * 0.1), m, (q + i) % 8, 0.019, 0.2, 0.28); }
    else for (const q of [-1, 1]) make.crate(g.at(q * 0.138, 0, 0.015), m, tints[(i * 2 + k * 3 + (q > 0 ? 1 : 0)) % 7]!, 0.262, 0.2 + (i % 2) * 0.03, 0.34, (i + k * 3 + (q > 0 ? 4 : 0)) % 8);
  }
  const onShelf = b.at(west + 0.23, 1.115, 0.55, E);
  plant(onShelf.at(1.78, 0, -0.02), m, 'spider', 5, '#e0b030'); plant(onShelf.at(1.4, 0, 0), m, 'heart', 6, '#f2efe8', 0.9); make.towers(onShelf.at(-0.5, 0, 0), m, [3, 6, 2, 8, 5, 4]); make.crate(onShelf.at(0.55, 0, 0), m, '#c8322c', 0.34, 0.2, 0.28, 3); for (let i = 0; i < 4; i++) make.booklet(onShelf.at(-1.0, i * 0.012, 0, i * 0.12), m, i + 3, 0.012, 0.2, 0.28);
  for (const [row, y] of [[0, 2.62], [1, 1.95]] as const) {
    f.put(pipe([[west + 0.03, y + 0.2, -1.4], [west + 0.05, y + 0.165, 0.55], [west + 0.03, y + 0.2, 2.5]], 0.003, 0.9, 4), m.matt('#6a5a44'), 0, 0, 0, false);
    for (let i = 0; i < 8; i++) { const g = b.at(west + 0.03, y, -1.1 + i * 0.47 + (r() - 0.5) * 0.05, E, 0, (r() - 0.5) * 0.06); g.put(sheet(0.37, 0.46, print.drawn((i + row * 8) % 16)), m.art, 0, -0.06, 0, false).box(0.012, 0.055, 0.016, m.beech('#e8b878'), 0.08, 0.14, 0.004).box(0.012, 0.055, 0.016, m.beech('#e8b878'), -0.08, 0.14, 0.004); }
  }

  // ---- Maths corner ----
  make.abacus(b.at(west + 0.32, 0, 4.35, E), m); b.block(west + 0.3, 4.35, 0.52, 1.62);
  f.at(-7.3, 1.72, Z - 0.014, N).put(sheet(1.12, 1.12, print.HUNDRED), m.posters, 0, 0, 0, false); f.at(-6.05, 1.72, Z - 0.014, N).put(sheet(1.05, 1.12, print.TIMES), m.posters, 0, 0, 0, false);
  make.table(b.at(-7.1, 0, 6.02), m, 1.36, 0.6, 0.62); b.block(-7.1, 6.05, 1.4, 0.7); make.solids(b.at(-7.1, 0.62, 6.05, N), m);
  make.die(b.at(-5.75, 0, 5.95, 0.35), m, 0.42, [4, 2, 0, 5, 3]); make.die(b.at(-5.3, 0, 6.15, -0.3), m, 0.32, [1, 5, 3, 0, 2]); b.block(-5.6, 6.05, 0.95, 0.6);
  // Hop from 1 to 10, from the circle to the maths corner
  for (let i = 0; i < 10; i++) { const q = i / 9, x = -2.35 - q * 3.9, z = 3.45 + Math.sin(q * 5.2) * 0.42, g = b.at(x, 0, z, Math.cos(q * 5.2) * 0.35 + W); g.box(0.38, 0.012, 0.38, m.matt(print.TILES[i]!), 0, 0, 0, 0, false).put(sheet(0.38, 0.38, print.numberTile(i)).rotateX(-Math.PI / 2), m.papers, 0, 0.0135, 0, false); }

  // ---- South wall: satchels on hooks, bench with slippers, calendar, plants ----
  const hooks = b.at(-3.05, 0, Z, N);
  hooks.box(2.9, 0.12, 0.025, m.beech(), 0, 1.32, 0.0125, 0.005).box(2.9, 0.035, 0.34, m.beech(), 0, 0.33, 0.19, 0.006).box(2.9, 0.02, 0.3, m.beech('#f0cb94'), 0, 0.1, 0.17); for (const x of [-1.42, -0.48, 0.48, 1.42]) hooks.box(0.03, 0.33, 0.32, m.beech(), x, 0, 0.18, 0.004);
  for (let i = 0; i < 8; i++) { const x = -1.26 + i * 0.36; hooks.put(pipe([[x, 1.36, 0.02], [x, 1.35, 0.075], [x, 1.4, 0.085]], 0.007, 0.02, 6), m.steel()); const g = hooks.at(x, 1.36, 0.02, 0, 0, (r() - 0.5) * 0.06); if (i % 3 === 2) make.pouch(g, m, ['#2f78c8', '#e8792a', '#3c9a50'][i % 7 % 3]!); else make.satchel(g, m, i); if (i !== 4) make.slippers(hooks.at(x, i % 2 ? 0.12 : 0.365, 0.2, (r() - 0.5) * 0.3), m, print.TILES[(i * 7) % 10]!); }
  b.block(-3.05, Z - 0.22, 2.95, 0.48);
  for (let i = 0; i < 5; i++) f.at(-1.95 - i * 0.54, 2.0 + (i % 2) * 0.04, Z - 0.014, N, 0, (r() - 0.5) * 0.05).put(sheet(0.4, 0.5, print.drawn([2, 13, 0, 9, 12][i]!)), m.art, 0, 0, 0, false);
  const today = b.at(1.92, 1.62, Z, N); today.box(1.2, 0.98, 0.03, m.beech(), 0, -0.49, 0.015, 0.006).put(sheet(1.12, 0.896, print.CALENDAR), m.posters, 0, 0, 0.0315, false);
  plant(b.at(1.45, 0, 6.12), m, 'rubber', 7, '#e9e4d8'); b.block(1.45, 6.15, 0.5, 0.6);
  f.at(3.45, 2.72, Z - 0.014, N).put(sheet(1.1, 0.545, print.WELCOME), m.posters, 0, 0, 0, false);
  f.at(west + 0.014, 1.75, -5.55, E).put(sheet(0.9, 1.125, print.RULES), m.posters, 0, 0, 0, false);
  f.at(7.75, 2.98, -Z + 0.014).put(sheet(0.66, 0.825, print.ARTICLES), m.posters, 0, 0, 0, false);

  b.weld(light);

  // ---- What moves ----
  const time = clock(b, -2.55, 2.55, -Z + 0.02);
  const world = new THREE.Mesh(ball, new THREE.MeshStandardMaterial({ map: m.papers.on.map, roughness: 0.35 }));
  const tilted = new THREE.Group(); tilted.position.set(-7.95, 0.72 + 0.245, -4.85); tilted.rotation.set(0, E + 0.6, 0.41); tilted.userData.live = true; tilted.add(world); b.group.add(tilted);
  const orbit = planets(b, -4.7, 3.35, -0.7);
  const specks = dust(b);

  b.feather('grund-1', 8.05, top + 0.4, 6.05); // extreme point: highest and furthest corner of the reading steps, behind the small shelf
  b.feather('grund-2', BUS_AT.x - 0.5, 0.42, BUS_AT.z + 0.28); // blocked view: on the floor of the bus behind its side wall, the way in is at the back
  b.feather('grund-3', 2.7, 0.86, -Z + 0.2); // out of place: a rubber duck has moved in between the books

  const zone: Zone = {
    id: 'grund', group: b.group, bounds: { x0: b.ox - X, x1: b.ox + X, z0: -Z, z1: Z }, height: H, boxes: b.boxes, walls: [], posts: [], finds: b.finds,
    spots: [{ x: b.ox, z: Z - 0.7, r: 1.1, to: 'campus' }], spawn: { x: b.ox, z: Z - 2.0, yaw: Math.PI },
    // From outside, the camera does not look through the roof of the bus.
    top: (x, z) => (Math.abs(x - b.ox - BUS_AT.x) < make.BUS.long / 2 + 0.1 && Math.abs(z - BUS_AT.z) < make.BUS.wide / 2 + 0.1 ? make.BUS.high + 0.3 : 0),
    light: { env: 'school_hall', envIntensity: 0.75, sky: 1.5, sun: 9, sunFrom: SUN, exposure: 0.95, background: '#9ccdf0' },
    ground(x, z) { x -= b.ox; return x > STEPS_X[0] - 0.02 ? (STEPS.findLast((s) => z >= s.z0)?.h ?? 0) : 0; },
    update(dt, seconds) {
      time(seconds);
      world.rotation.y += dt * 0.15;
      orbit(seconds);
      specks(seconds);
      shade.position.y = 6.6 + Math.sin(seconds * 0.7) * 0.05; shade.rotation.z = Math.sin(seconds * 0.9) * 0.012 + Math.sin(seconds * 2.3) * 0.004;
    },
  };
  const leave = floating(t('leave'), 0.32, { background: '#2f7a4d' }); leave.position.set(0, 2.95, Z - 0.5); b.group.add(leave);
  const places: Record<string, { at: [number, number]; sign: [number, number, number]; color: string }> = {
    'grund-math': { at: [-6.9, 4.2], sign: [-8.2, 2.45, 4.35], color: '#c8402f' },
    'grund-deutsch': { at: [5.2, -1.5], sign: [5.2, 2.0, -3.4], color: '#1d5fa8' },
    'grund-english': { at: [-0.85, -3.2], sign: [-0.6, 2.25, -4.4], color: '#2f7a4d' },
  };
  for (const station of STATIONS.filter((s) => s.level === 'grund')) {
    const { at: [x, z], sign, color } = places[station.id]!, label = floating(`${station.icon} ${t(station.title)}`, 0.4, { background: color });
    label.position.set(...sign);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.08, 48), new THREE.MeshBasicMaterial({ color: '#ffc933', transparent: true, opacity: 0.85, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.set(x, 0.035, z);
    b.group.add(label, ring);
    zone.spots.push({ x: b.ox + x, z, r: 1.35, station: station.id });
  }
  b.bake();
  return zone;
}
