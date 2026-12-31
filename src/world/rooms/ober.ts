import * as THREE from 'three';
import { seeded } from '../../games/questions';
import { STATIONS } from '../../games/stations';
import { say, t } from '../../i18n';
import { model, place, scatter, surface, type Model } from '../assets';
import { Builder, floating, picture, type Zone } from '../kit';
import { bubbles, fish, flames, helix, plasma, solids, type Tick } from './ober/life';
import { ball, blob, materials, pipe, plate, sheet, Workshop, type P3 } from './ober/make';
import { display, europe, periodicTable, posters, posterShape, whiteboard, type Outlines, type Poster } from './ober/pictures';
import { ceiling, column, CUBES, DECK, door, gallery, ground, ROOM, ROW, stage, STAGE, walls, WINDOW, windows } from './ober/room';
import * as T from './ober/things';

const { w: W, d: D, h: H } = ROOM, NORTH = -D / 2, SOUTH = D / 2, WEST = -W / 2, EAST = W / 2, FLAT = Math.PI / 2;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/**
 * Science classroom of the upper school. Its bones are the laboratory of 1975, which still looks like this: coffered ceiling, islands with sink and taps,
 * cupboards with glass doors, round stools. On top of that the display, the posters and the colours of today.
 * Maths has the corner at the window, German the concrete gallery, English a small stage.
 */
export async function build(): Promise<Zone> {
  const base = `${import.meta.env.BASE_URL}assets/ober/`, b = new Builder(1200), w = new Workshop(), picturesque = async (name: string) => Object.assign(await new THREE.TextureLoader().loadAsync(`${base}${name}.webp`), { colorSpace: THREE.SRGBColorSpace });
  const [floor, concrete, oak, chemistry, microscope, clock, duck, plantA, plantB, plantC, extinguisher, left, right, outlines] = await Promise.all([
    surface('ober/floor', [W / 1.7, D / 1.7], { color: new THREE.Color(0.52, 0.6, 0.74), roughness: 0.8 }), surface('ober/concrete', [1, 1], { color: new THREE.Color(2, 2.05, 2.15) }), surface('ober/oak', [1, 1]),
    model('ober/chemistry_set'), model('ober/microscope'), model('ober/clock'), model('ober/duck'), model('ober/plant_a'), model('ober/plant_b'), model('ober/plant_c'), model('ober/extinguisher'),
    picturesque('outside-1'), picturesque('outside-2'), fetch(`${base}europe.json`).then((r) => r.json() as Promise<Outlines>),
  ]);
  for (const thing of [chemistry, microscope, clock, duck, extinguisher, plantB, plantC]) quiet(thing);
  const m = materials(oak, concrete), live: Tick[] = [], posts: Zone['posts'] = [], post = (x: number, z: number, r: number) => { posts.push({ x: b.ox + x, z, r }); };

  walls(w); ceiling(w); windows(w, b, [left, right]); gallery(w, b); door(w); stage(w, b); column(w, b, 5.5, 5.95);
  b.rug(W, D, 0, 0, floor).position.y = 0;

  // ---------------------------------------------------------------- Pictures and posters
  const paper = new THREE.MeshStandardMaterial({ map: posters(), roughness: 0.7 }), print = (draw: THREE.Texture, roughness = 0.7) => new THREE.MeshStandardMaterial({ map: draw, roughness });
  const poster = (name: Poster, wide: number, high: number, x: number, y: number, z: number, yaw: number) => { b.mesh(posterShape(name, wide, high), paper, x + Math.sin(yaw) * 0.012, y, z + Math.cos(yaw) * 0.012, false).rotation.y = yaw; };
  // Interactive display between two grey rails, above it the double lamp for the board
  const DX = -1.2, DY = 2.1;
  w.put('satin', plate(3.36, 0.07, 1.98, 0.03, 0.008), '#15181b', DX, DY, NORTH + 0.1, [FLAT, 0, 0]); w.box('satin', 3.36, 0.17, 0.09, DX, DY - 1.17, NORTH + 0.1, '#c9cdcc', 0.01); w.put('glow', ball(8), '#58e07a', DX + 1.0, DY - 1.085, NORTH + 0.146, [0, 0, 0], 0.012);
  for (let i = 0; i < 6; i++) w.round('satin', [[0.014, 0], [0.012, 0.005], [0, 0.005]], '#8f9698', DX + 1.12 + i * 0.05, DY - 1.085, NORTH + 0.144, 8, [FLAT, 0, 0]);
  b.panel(3.2, 1.8, DX, DY + 0.02, NORTH + 0.138, 0, new THREE.MeshBasicMaterial({ map: display(), toneMapped: false }));
  for (const s of [-1, 1]) { w.box('satin', 0.13, H, 0.05, DX + s * 1.83, 0, NORTH + 0.03, '#8f9596', 0.01); w.pipe('satin', [[DX + s * 0.9, 3.5, NORTH], [DX + s * 0.9, 3.5, NORTH + 0.55]], 0.018, T.BLACK, 0, 8); w.box('satin', 1.7, 0.1, 0.17, DX + s * 0.88, 3.36, NORTH + 0.6, '#26292c', 0.03); w.box('glow', 1.6, 0.012, 0.1, DX + s * 0.88, 3.352, NORTH + 0.6, '#fffbe9', 0.004); }
  poster('safety', 1.0, 0.53, -3.75, 2.45, NORTH, 0);
  poster('h1', 0.46, 0.575, 1.15, 2.6, NORTH, 0); poster('h2', 0.46, 0.575, 1.68, 2.6, NORTH, 0); poster('h3', 0.46, 0.575, 2.21, 2.6, NORTH, 0); poster('water', 0.488, 0.575, 1.9, 1.93, NORTH, 0); poster('club', 0.42, 0.6, 1.32, 1.93, NORTH, 0);
  // Periodic table on a roll, as in 1975
  b.panel(3.2, 2, 4.35, 2.26, NORTH + 0.05, 0, print(periodicTable())); for (const y of [1.25, 3.27]) w.pipe('satin', [[2.7, y, NORTH + 0.05], [6, y, NORTH + 0.05]], 0.024, T.BLACK, 0, 10);
  // Whiteboard of the maths corner
  w.box('satin', 3.32, 1.72, 0.03, 8.15, 1.0, NORTH + 0.02, '#c9cfd2', 0.006); b.panel(3.2, 1.6, 8.15, 1.86, NORTH + 0.04, 0, print(whiteboard(), 0.25)); w.box('satin', 3.0, 0.025, 0.09, 8.15, 0.985, NORTH + 0.07, '#c9cfd2', 0.006);
  ['#1f55a5', '#c8372d', '#2b7a47', '#222b33'].forEach((color, i) => w.pipe('satin', [[7.0 + i * 0.17, 1.02, NORTH + 0.08], [7.12 + i * 0.17, 1.02, NORTH + 0.085]], 0.009, color, 0, 8)); w.box('satin', 0.15, 0.04, 0.05, 9.2, 1.01, NORTH + 0.075, T.BLUE, 0.008);
  poster('pi', 4.2, 0.14, 8.25, 2.98, NORTH, 0); poster('shape', 0.62, 0.75, EAST, 2.1, -6.88, -FLAT);
  b.panel(2.85, 2.34, WEST + 0.03, 2.55, -3.85, FLAT, print(europe(outlines))); poster('faust', 0.98, 1.28, -9.53, 2.98, NORTH, 0); poster('hamlet', 0.9, 1.29, EAST, 2.2, 4.95, -FLAT);
  poster('exit', 0.62, 0.262, 0, 2.62, SOUTH - 0.01, Math.PI); poster('aid', 0.3, 0.246, 2.55, 2.0, SOUTH - 0.01, Math.PI);

  // ---------------------------------------------------------------- Laboratory
  const top = 0.86, bench = -4.75, desk = T.BENCH;
  T.demoBench(w, DX, bench, 4.4); b.block(DX, bench, 4.5, 0.95);
  // The things from a lesson about citric acid
  w.small(() => {
  T.beaker(w, -2.05, top, bench + 0.12, 0.085, 0.24, '#eef4f6', 0.2); T.bottle(w, -1.62, top, bench + 0.16, 0.075, 0.27, '#f6f5ee', '#f4f1e0', '#ffffff', 16); T.bottle(w, -1.83, top, bench + 0.02, 0.045, 0.17, '#a8570f', '#22262a', '#f6efd9', 14);
  w.box('matte', 0.15, 0.21, 0.07, -1.36, top, bench + 0.08, T.YELLOW, 0.003); w.round('matte', [[0.05, 0], [0, 0.0005]], T.RED, -1.36, top + 0.115, bench + 0.1155, 18, [FLAT, 0, 0]);
  T.beaker(w, -0.62, top, bench + 0.16, 0.06, 0.15); T.beaker(w, -0.36, top, bench + 0.2, 0.07, 0.17, '#36b26b', 0.5);
  w.pipe('satin', [[-0.16, top + 0.06, bench - 0.3], [-0.2, top + 0.014, bench - 0.1], [-0.55, top + 0.014, bench - 0.02], [-0.98, top + 0.014, bench + 0.06], [-1.12, top + 0.014, bench - 0.16], [-0.85, top + 0.014, bench - 0.26]], 0.013, '#ef7a1a', 0.2, 8);
  });
  live.push(plasma(b, w, -3.05, top, bench + 0.05));

  const islands: P3[] = [[-2.2, 0, -1.75], [2, 0, -1.75], [-2.2, 0, 1.85], [2, 0, 1.85]], [one, two, three, four] = islands as [P3, P3, P3, P3];
  const on = ([x, , z]: P3, build: () => void) => { T.island(w, x, z); b.block(x, z, 2.4, 1.5); for (const [dx, dz] of [[-0.78, 0.98], [0.22, 1.02], [0.8, -0.98], [-0.32, -1.0]] as const) { T.stool(w, x + dx, z + dz, x * 3 + dx); post(x + dx, z + dz, 0.17); } w.small(() => w.at(x, desk, z, 0, build)); };
  on(one, () => { // heating
    T.tripod(w, -0.82, 0, 0.35, '#7a3fd0'); T.testTubes(w, 0.78, 0, 0.42, 0.25, ['#e0393e', '#f08a24', '#f5d327', '#46b04a', '#2b8fd6', '#6a3fb5']); T.erlenmeyer(w, 0.72, 0, -0.35, 0.1, 0.24, '#19b7a4', 0.42); T.cylinder(w, -0.62, 0, -0.45, 0.028, 0.3, '#e0393e', 0.55); T.beaker(w, -0.95, 0, -0.3, 0.06, 0.14, '#f5d327', 0.6); T.goggles(w, 0.3, 0.026, 0.52, 0.4, T.BLUE);
  });
  on(two, () => { // looking through the microscope
    T.dish(w, 0.62, 0, 0.52, '#e26fa0'); T.dish(w, 0.8, 0, 0.42, '#7cc46a'); T.dish(w, 0.7, 0.019, 0.48, '#f0b93a'); T.openBook(w, -0.82, 0, 0.42, 0.2, T.BLUE); T.goggles(w, -0.75, 0.026, -0.4, 2.6, T.RED); T.erlenmeyer(w, 0.98, 0, 0.1, 0.075, 0.18, '#e0569a', 0.4);
  });
  on(three, () => { // distillation: flask, cooler, receiver
    const flask: P3 = [-0.88, 0.2, -0.34], end: P3 = [-0.16, 0.2, 0.4], along = (k: number, up = 0): P3 => [flask[0] + (end[0] - flask[0]) * k, 0.58 + (end[1] - 0.58) * k + up, flask[2] + (end[2] - flask[2]) * k];
    T.stand(w, -0.6, 0, -0.52, 0.62); T.clamp(w, [-0.6, 0.42, -0.52], [-0.86, 0.42, -0.36]); T.roundFlask(w, ...flask, 0.085, 0.09, '#d2452f', 0.5);
    w.round('satin', [[0, 0], [0.11, 0], [0.11, 0.05], [0.085, 0.09], [0.05, 0.1]], '#e8e6de', flask[0], 0, flask[2], 18); w.round('metal', [[0.09, 0.085], [0.075, 0.13], [0.07, 0.2]], '#8d9498', flask[0], 0, flask[2], 18);
    w.put('glass', pipe([[flask[0], 0.46, flask[2]], [flask[0], 0.6, flask[2]], along(0.1), along(0.95), [end[0], end[1] - 0.02, end[2]]], 0.016, 0.05, 8), '#eefaf6'); w.put('glass', pipe([along(0.2), along(0.75)], 0.036, 0, 12), '#cfe9f7');
    for (const k of [0.28, 0.67]) w.pipe('satin', [along(k, 0.03), along(k, 0.1), [along(k)[0] + 0.12, 0.34, along(k)[2] - 0.12], [along(k)[0] + 0.22, 0.008, along(k)[2] - 0.2]], 0.008, k < 0.5 ? '#c8402f' : '#2f74c0', 0.05, 7);
    T.stand(w, -0.52, 0, 0.42, 0.5); T.clamp(w, [-0.52, along(0.5)[1], 0.42], along(0.5)); T.erlenmeyer(w, end[0], 0, end[2], 0.075, 0.18, '#f2cf4a', 0.3);
    T.testTubes(w, 0.82, 0, 0.45, -0.3, ['#f5d327', '#e0393e', '#2b8fd6', '#46b04a']); T.beaker(w, 0.72, 0, -0.42, 0.075, 0.18, '#2b8fd6', 0.65); T.goggles(w, 1.0, 0.026, -0.3, 0.6, T.RED);
  });
  on(four, () => {}); // the big chemistry set
  place(b, chemistry, four[0] - 0.02, desk, four[2] + 0.5, 0, 1.15);

  // Fume cupboard: something green is going on in there
  const FX = -5.35, FZ = NORTH + 0.42;
  w.at(FX, 0, FZ, 0, () => {
    w.box('satin', 1.6, 0.84, 0.78, 0, 0.06, 0, T.WHITE, 0.006); for (const s of [-1, 1]) { w.box('satin', 0.76, 0.72, 0.02, s * 0.39, 0.1, 0.395, '#f7f5ee', 0.005); w.box('satin', 0.014, 0.14, 0.02, s * 0.06, 0.6, 0.41, '#6d757b', 0.004); }
    w.box('satin', 1.62, 0.04, 0.82, 0, 0.9, 0, T.TOP, 0.008); w.box('glow', 1.44, 1.24, 0.01, 0, 0.94, -0.36, '#c4d8c4', 0.001); for (const s of [-1, 1]) w.box('satin', 0.09, 1.3, 0.78, s * 0.755, 0.94, 0, T.WHITE, 0.008);
    w.box('satin', 1.6, 0.42, 0.78, 0, 2.2, 0, T.WHITE, 0.01); w.box('glow', 1.2, 0.012, 0.14, 0, 2.19, 0.1, '#ffffff', 0.002); w.put('glass', new THREE.PlaneGeometry(1.42, 0.72), '#e2f3ee', 0, 1.86, 0.33); w.box('satin', 1.42, 0.035, 0.03, 0, 1.49, 0.33, '#6d757b', 0.006);
    w.pipe('metal', [[0.3, 2.6, -0.1], [0.3, H, -0.1]], 0.13, '#cdd2d4', 0, 18); T.roundFlask(w, -0.26, 0.99, -0.02, 0.15, 0.13, '#5be03a', 0.55); w.put('satin', new THREE.TorusGeometry(0.085, 0.016, 8, 20), '#c89a5c', -0.26, 0.955, -0.02, [FLAT, 0, 0]); T.erlenmeyer(w, 0.12, 0.94, 0.02, 0.085, 0.2, '#ff5fae', 0.4); T.bottle(w, 0.42, 0.94, -0.12, 0.055, 0.2, '#5a2c0e');
  });
  b.block(FX, FZ, 1.62, 0.84); poster('fume', 1.46, 0.2, FX, 2.41, FZ + 0.385, 0); poster('ghs1', 0.2, 0.2, FX - 0.39, 0.66, FZ + 0.4, 0); poster('ghs3', 0.2, 0.2, FX + 0.39, 0.66, FZ + 0.4, 0);

  // Wall of cupboards with glass doors
  const colors = ['#e0393e', '#2b8fd6', '#f5d327', '#46b04a', '#8a4fc0', '#f08a24'], glassware = (y: number, shelf: number, wide: number) => { for (let k = 0; k < 6; k++) { const x = -wide / 2 + 0.08 + (k * (wide - 0.16)) / 5, color = colors[(k + shelf * 2) % 6]!, kind = (k + shelf) % 3; if (kind === 0) T.erlenmeyer(w, x, y, 0, 0.065, 0.19, color, 0.45); else if (kind === 1) T.beaker(w, x, y, 0, 0.055, 0.14, k % 2 ? color : undefined); else T.roundFlask(w, x, y, 0, 0.058, 0.08, color, 0.5); } };
  [T.minerals(w, 5), T.brownBottles(w, 8), glassware, T.brownBottles(w, 14, ['#f2f0e8', '#5a2c0e', '#2f6f4a', '#27548f', '#f2f0e8', '#4b250d'])].forEach((fill, i) => w.at(WEST + 0.24, 0, 2.6 + i * 1.32, FLAT, () => T.cupboard(w, 1.3, (y, shelf, wide) => w.small(() => fill(y, shelf, wide)))));
  b.block(WEST + 0.24, 4.58, 0.48, 5.28); for (const z of [3.92, 6.56]) { poster('label', 0.4, 0.045, WEST + 0.46, 2.127, z, FLAT); poster('ghs2', 0.17, 0.17, WEST + 0.445, 0.6, z - 0.3, FLAT); poster('ghs4', 0.17, 0.17, WEST + 0.445, 0.6, z + 0.3, FLAT); }
  T.crystal(w, WEST + 0.26, 2.15, 2.45, 0.2, '#8a5fd0', 4); T.skull(w, WEST + 0.27, 2.15, 5.1, 1.5, 1.05);
  w.at(WEST + 0.27, 2.15, 3.75, 0, () => { // globe
    w.round('satin', [[0, 0], [0.09, 0], [0.08, 0.02], [0.015, 0.03], [0.015, 0.08]], T.BLACK, 0, 0, 0, 14); w.put('satin', ball(20), '#2f74c0', 0, 0.21, 0, [0, 0, 0], 0.15);
    const r = seeded(9); for (let i = 0; i < 26; i++) { const u = Math.floor(i / 5) * 1.25 + r() * 0.8, v = (r() - 0.45) * 1.8, k = 0.03 + r() * 0.03; w.put('satin', ball(10), '#6fa04a', Math.cos(u) * Math.cos(v) * 0.143, 0.21 + Math.sin(v) * 0.143, Math.sin(u) * Math.cos(v) * 0.143, [0, -u, 0], [k * 0.35, k, k]); }
  });

  // ---------------------------------------------------------------- Aquarium in the wall of the gallery, with a duck that does not belong there
  const tank = { x: -7.94, y: 0.3, z: DECK.z - 0.36, w: 1.7, h: 0.74, d: 0.56 }, water = tank.y + 0.6, back = tank.z - tank.d / 2, mixed = new THREE.Color(), low = new THREE.Color('#0b4a78'), high = new THREE.Color('#58d3ea');
  const deep = (k: number) => (_x: number, y: number) => mixed.copy(low).lerp(high, THREE.MathUtils.clamp((y - tank.y) / tank.h, 0, 1)).multiplyScalar(k);
  w.put('glow', new THREE.PlaneGeometry(tank.w, tank.h, 1, 4), deep(1), tank.x, tank.y + tank.h / 2, back); for (const s of [-1, 1]) w.put('glow', new THREE.PlaneGeometry(tank.d, tank.h, 1, 4), deep(0.75), tank.x + (s * tank.w) / 2, tank.y + tank.h / 2, tank.z, [0, -s * FLAT, 0]);
  w.box('liquid', tank.w, 0.17, tank.d + 0.06, tank.x, tank.y - 0.1, tank.z + 0.03, '#d9b77c', 0.001); w.put('air', new THREE.PlaneGeometry(tank.w, tank.d), '#8fe6ff', tank.x, water, tank.z, [-FLAT, 0, 0]); w.put('air', new THREE.PlaneGeometry(tank.w, water - tank.y), '#0f5f80', tank.x, (tank.y + water) / 2, tank.z + tank.d / 2 - 0.05);
  w.put('glass', new THREE.PlaneGeometry(tank.w, tank.h), '#dff6ff', tank.x, tank.y + tank.h / 2, DECK.z + 0.05); w.box('glow', tank.w, 0.02, 0.1, tank.x, tank.y + tank.h - 0.02, tank.z, '#ffffff', 0.004);
  const r = seeded(31);
  for (let i = 0; i < 30; i++) { // water plants
    const x = tank.x + (r() - 0.5) * 1.55, z = tank.z - 0.2 + r() * 0.32, tall = 0.16 + r() * 0.34, a = r() * 6;
    w.put('liquid', sheet([0, 0.35, 0.7, 1].map((k) => [-1, 1].map((s) => V(x + Math.cos(a) * s * 0.016 * (1.05 - k) + Math.sin(k * 3 + a) * 0.035, tank.y + 0.05 + k * tall, z + Math.sin(a) * s * 0.016 * (1.05 - k)))), 0.002), ['#c2453f', '#2f9a4a', '#5cc24a', '#1f7a55'][i % 9 === 0 ? 0 : 1 + (i % 3)]!);
  }
  for (const [x, q] of [[-0.55, 0.11], [0.5, 0.09], [0.62, 0.06], [-0.4, 0.06]] as const) w.put('liquid', blob(10, (v) => { v.y *= 0.7 + 0.2 * Math.sin(v.x * 5); v.x *= 1.2; }), '#6c6f78', tank.x + x, tank.y + 0.08, tank.z - 0.05, [0, x * 5, 0], q);
  live.push(fish(b, m, tank, 10));
  const swimmer = place(b, duck, tank.x + 0.28, water - 0.03, tank.z + 0.02, 0.5, 0.4); swimmer.userData.live = true;
  live.push((_dt, s) => { swimmer.position.y = water - 0.03 + Math.sin(s * 1.4) * 0.006; swimmer.rotation.set(Math.sin(s * 1.1) * 0.05, 0.5 + Math.sin(s * 0.23) * 1.2, Math.cos(s * 1.3) * 0.05); });

  // ---------------------------------------------------------------- Maths at the window
  for (const [x, z] of [[6.75, -3.0], [8.2, -3.0], [6.75, -0.75], [8.2, -0.75]] as const) { T.whiteTable(w, x, z); b.block(x, z, 1.3, 0.65); for (const s of [-0.32, 0.32]) { const wobble = Math.sin(x * 7 + z + s * 9); T.chair(w, x + s, z + 0.52 + Math.abs(wobble) * 0.1, Math.PI + wobble * 0.2); post(x + s, z + 0.56, 0.2); } }
  live.push(solids(b, m, 7.5, 3.42, -1.9));
  w.small(() => { T.magicCube(w, 6.5, 0.7, -3.05, 0.5, 0.036); T.openBook(w, 8.45, 0.7, -2.95, 0.1, T.RED); T.openBook(w, 6.45, 0.7, -0.72, -0.12, T.BLUE); T.tablet(w, 7.95, 0.7, -0.75, 0.15); T.tablet(w, 7.05, 0.7, -2.95, -0.2); T.calculator(w, 8.65, 0.7, -0.7, 0.2); T.calculator(w, 8.0, 0.7, -3.05, -0.3); T.calculator(w, 6.95, 0.7, -0.7, 0.1); });
  // Low cupboards below the windows, a concrete column in front of the glass
  const CX = EAST - 0.31, counter = 0.86, long = WINDOW.z1 - WINDOW.z0, mid = (WINDOW.z0 + WINDOW.z1) / 2;
  w.box('satin', 0.58, counter - 0.1, long, CX, 0.06, mid, T.WHITE, 0.005); w.box('matte', 0.5, 0.06, long - 0.04, CX + 0.03, 0, mid, T.BLACK, 0.002); w.put('satin', plate(0.66, 0.04, long + 0.06, 0.02, 0.008), T.TOP, CX - 0.01, counter - 0.02, mid); b.block(CX, mid, 0.66, long + 0.06);
  for (let i = 0; i < 12; i++) { const z = WINDOW.z0 + ((i + 0.5) * long) / 12; w.box('satin', 0.016, counter - 0.18, long / 12 - 0.02, CX - 0.294, 0.09, z, i % 4 === 1 ? T.ORANGE : '#f7f5ee', 0.004); w.box('satin', 0.02, 0.014, 0.14, CX - 0.31, counter - 0.16, z, '#6d757b', 0.004); }
  w.box('concrete', 0.36, H + 0.05 - counter, 0.4, EAST - 0.2, counter, 0.68, '#f1efe8', 0.02);
  for (const mesh of scatter(b, microscope, [{ x: CX - 0.05, y: counter, z: -2.1, yaw: -1.5 }, { x: CX - 0.05, y: counter, z: -1.1, yaw: -1.8 }, { x: CX - 0.05, y: counter, z: -0.1, yaw: -1.4 }, { x: two[0] - 0.05, y: desk, z: two[2] + 0.52, yaw: 0.1 }, { x: two[0] + 0.72, y: desk, z: two[2] - 0.42, yaw: 2.9 }])) mesh.castShadow = false;
  scatter(b, plantA, [{ x: CX, y: counter, z: 2.2, yaw: 0.6, size: 0.8 }]); scatter(b, plantB, [{ x: CX - 0.05, y: counter, z: 1.35, yaw: 1.2, size: 1.3 }, { x: CX, y: counter, z: -3.0, yaw: 2.4, size: 1.1 }, { x: -9.98, y: DECK.h + 0.453, z: -2.18, yaw: 2, size: 0.9 }]); scatter(b, plantC, [{ x: CX, y: counter, z: -4.0, yaw: 0.3, size: 0.75 }]);
  T.setSquare(w, CX + 0.06, counter, -5.4, -FLAT - 0.12);

  // ---------------------------------------------------------------- German on the gallery
  const G = DECK.h, BX = -7.85;
  w.at(BX, G, NORTH + 0.17, 0, () => {
    const wide = 2.3, tall = 1.5; for (const x of [-1, 0, 1]) w.box('oak', 0.035, tall, 0.3, (x * (wide - 0.035)) / 2, 0, 0, '#ffffff', 0.004); w.box('matte', wide - 0.04, tall - 0.02, 0.01, 0, 0.01, -0.145, '#cbb48e', 0.001);
    for (let i = 0; i <= 4; i++) w.box('oak', wide + (i === 4 ? 0.04 : -0.04), 0.03, 0.31, 0, (i * (tall - 0.03)) / 4, 0, '#ffffff', 0.004);
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) w.small(() => T.books(w, 1.04, s * 0.57, 0.03 + (i * (tall - 0.03)) / 4, 0.02, 40 + i * 2 + s, i === 2 ? ['#f7cf2a', '#f3c51f', '#f9d84a', '#e9b51a'] : undefined, i === 2 ? 0.17 : 0.27)); // the thin yellow ones everybody has to read
  });
  b.block(BX, NORTH + 0.17, 2.34, 0.34);
  w.round('satin', [[0, 0], [0.21, 0], [0.21, 0.015], [0.03, 0.03], [0.02, 0.05], [0.02, 0.4], [0.06, 0.42]], T.BLACK, -9.85, G, -2.05, 20); w.put('oak', plate(0.72, 0.035, 0.72, 0.34, 0.008, 8), '#ffffff', -9.85, G + 0.435, -2.05); T.openBook(w, -9.78, G + 0.453, -1.93, 0.9, '#f3c51f', 0.9); post(-9.85, -2.05, 0.36);
  ([[0.98, '#dd6a24'], [0.82, '#f2bd2c'], [0.64, '#dd6a24'], [0.46, '#f4e6c4'], [0.28, '#c8402f']] as const).forEach(([radius, color], i) => w.round('matte', [[radius, 0], [radius, 0.004 + i * 0.002], [0, 0.004 + i * 0.002]], color, -7.75, G + 0.002, -1.95, 36)); // round rug
  T.lounger(w, -7.2, G, -1.35, -2.5, T.ORANGE); post(-7.2, -1.35, 0.42); T.lounger(w, -8.3, G, -1.25, 3.0, '#c9783f'); post(-8.3, -1.25, 0.42);
  T.cushion(w, -5.85, 0.8, -4.45, T.RED, 0.1); T.cushion(w, -6.15, 0.8, -3.7, T.BLUE, 0.4); T.cushion(w, -5.45, 0.4, -3.05, T.YELLOW, -0.2); T.cushion(w, -5.4, 0.4, -4.5, '#4fae5a', 0.3); T.openBook(w, -5.95, 0.8, -2.7, 1.2, T.YELLOW, 0.85);
  // The big N of the science rooms: orange field with round corners, its stripes run on above the cupboards
  const field = new THREE.Shape(), [x0, x1, y0, round] = [-0.55, 1.75, 2.0, 0.5]; // x counts from south to north here
  field.moveTo(x0, H); field.lineTo(x0, y0 + round); field.absarc(x0 + round, y0 + round, round, Math.PI, Math.PI * 1.5, false); field.lineTo(x1 - round, y0); field.absarc(x1 - round, y0 + round, round, -FLAT, 0, false); field.lineTo(x1, H);
  w.put('wall', new THREE.ShapeGeometry(field, 8), '#dd6a24', WEST + 0.006, 0, 0, [0, FLAT, 0]);
  w.put('wall', new THREE.ShapeGeometry(new THREE.Shape([[0.07, 2.42], [0.37, 2.42], [0.37, 3.1], [0.83, 2.42], [1.13, 2.42], [1.13, 3.6], [0.83, 3.6], [0.83, 2.93], [0.37, 3.6], [0.07, 3.6]].map(([a, c]) => new THREE.Vector2(a, c)))), '#fdfbf2', WEST + 0.012, 0, 0, [0, FLAT, 0]);
  for (const [color, y] of [['#dd6a24', 2.98], ['#c8402f', 2.82], ['#f2bd2c', 2.66]] as const) { w.box('wall', 0.004, 0.12, SOUTH - 0.55, WEST + 0.004, y, (SOUTH + 0.55) / 2, color, 0.0005); w.box('wall', 9.2, 0.12, 0.004, WEST + 4.6, y, SOUTH - 0.004, color, 0.0005); }

  // ---------------------------------------------------------------- English on the stage
  const Y = STAGE.h;
  w.box('satin', 2.9, 1.78, 0.03, 8.95, Y + 0.12, 6.08, '#3a2c20', 0.006); poster('stars', 2.8, 1.695, 8.95, Y + 1.01, 6.06, Math.PI); for (const x of [7.8, 10.1]) w.box('oak', 0.05, 0.12, 0.5, x, Y, 6.02, '#b98a58', 0.004); b.block(8.95, 6.08, 2.9, 0.1);
  w.round('oak', [[0.24, 0], [0.24, 0.05], [0.17, 0.1], [0.14, 0.16], [0.14, 0.82], [0.18, 0.88], [0.23, 0.93], [0.23, 0.98], [0, 0.98]], '#e3c096', 7.0, Y, 5.35, 20); T.cushion(w, 7.0, Y + 0.97, 5.35, '#8c101a', 0.2, 0.17); T.skull(w, 7.0, Y + 1.045, 5.35, 0.2 + Math.PI, 1.15); post(7.0, 5.35, 0.24);
  w.put('oak', plate(0.5, 0.42, 0.42, 0.02, 0.01), '#d6a873', 10.0, Y + 0.21, 4.6); T.crown(w, 9.98, Y + 0.42, 4.6); b.block(10.0, 4.6, 0.5, 0.42);

  // ---------------------------------------------------------------- At the door
  w.box('oak', 3.7, 0.12, 0.03, -5.55, 1.78, SOUTH - 0.02, '#ffffff', 0.006); w.box('oak', 3.7, 0.025, 0.2, -5.55, 2.05, SOUTH - 0.1, '#ffffff', 0.004);
  for (let i = 0; i < 7; i++) { const x = -7.2 + i * 0.55; w.pipe('metal', [[x, 1.86, SOUTH - 0.03], [x, 1.83, SOUTH - 0.09], [x, 1.87, SOUTH - 0.11]], 0.007, '#6d757b', 0.03, 6); if (i !== 4) w.small(() => w.at(x, 1.84, SOUTH - 0.05, Math.PI, () => T.coat(w, i))); else T.goggles(w, x, 1.76, SOUTH - 0.13, Math.PI, T.RED, 1.2, 0.5); if (i % 2) T.goggles(w, x + 0.1, 2.102, SOUTH - 0.12, Math.PI + 0.2, i % 4 === 1 ? T.BLUE : T.RED, 1.1); }
  w.box('oak', 3.7, 0.04, 0.36, -5.55, 0.4, SOUTH - 0.2, '#ffffff', 0.008); for (const x of [-7.3, -5.55, -3.8]) w.box('satin', 0.04, 0.4, 0.32, x, 0, SOUTH - 0.2, T.BLACK, 0.004); b.block(-5.55, SOUTH - 0.2, 3.7, 0.4);
  T.backpack(w, -7.0, 0.44, SOUTH - 0.2, 2.9, '#24477a'); T.backpack(w, -5.0, 0, SOUTH - 0.52, 3.4, '#a52f2f'); T.backpack(w, -4.35, 0.44, SOUTH - 0.2, 3.1, '#e2a52b');
  place(b, extinguisher, 1.75, 0.55, SOUTH - 0.095, Math.PI, 1); w.box('satin', 0.07, 0.34, 0.03, 1.75, 0.68, SOUTH - 0.015, '#6d757b', 0.004); w.box('satin', 0.16, 0.012, 0.17, 1.75, 0.597, SOUTH - 0.1, '#6d757b', 0.003); w.box('satin', 0.4, 0.5, 0.14, 2.55, 1.32, SOUTH - 0.08, '#f4f4f0', 0.012); w.box('matte', 0.2, 0.06, 0.004, 2.55, 1.54, SOUTH - 0.152, '#178a4c', 0.001); w.box('matte', 0.06, 0.2, 0.004, 2.55, 1.47, SOUTH - 0.153, '#178a4c', 0.001);
  T.emergencyShower(w, 3.7, SOUTH); post(3.7, SOUTH - 0.42, 0.2);
  place(b, clock, -3.75, 3.1, NORTH + 0.03, 0, 1.25);
  // Skeleton with goggles, a scarf in the colours of the school and something in its hand
  const bones = { x: -9.05, z: 6.75, yaw: 2.45 }; let hand: P3 = [0, 0, 0];
  w.at(bones.x, 0, bones.z, bones.yaw, () => { hand = T.skeleton(w); T.goggles(w, 0, 1.545, 0.045, 0, T.BLUE, 1.02); [T.RED, T.YELLOW, T.BLUE].forEach((color, i) => w.put('matte', new THREE.TorusGeometry(0.062, 0.017, 8, 20), color, 0, 1.375 + i * 0.018, -0.005, [FLAT, 0, 0], [1, 1.15, 0.8])); }); post(bones.x, bones.z, 0.28);
  // Model of DNA on a round foot
  const spiral = { x: -5.2, z: 1.7 }; w.round('satin', [[0, 0], [0.34, 0], [0.34, 0.3], [0.31, 0.33], [0, 0.33]], '#f4f3ec', spiral.x, 0, spiral.z, 28); w.round('satin', [[0.343, 0.05], [0.343, 0.09]], T.ORANGE, spiral.x, 0, spiral.z, 28); live.push(helix(b, m, spiral.x, spiral.z)); post(spiral.x, spiral.z, 0.36);

  live.push(flames(b, m, [[one[0] - 0.82, desk + 0.132, one[2] + 0.35]]), bubbles(b, [{ at: [tank.x - 0.62, tank.y + 0.1, tank.z - 0.12], high: 0.48, wide: 0.02, size: 0.009, count: 14 }, { at: [FX - 0.26, 1.02, FZ - 0.02], high: 0.13, wide: 0.08, size: 0.012, count: 14 }, { at: [one[0] - 0.82, desk + 0.26, one[2] + 0.35], high: 0.06, wide: 0.04, size: 0.007, count: 8 }]));

  // ---------------------------------------------------------------- Feathers
  b.feather('ober-1', -10.2, G + 0.8 + 0.75, -7.05); // extreme point: one has to climb the upper cube on the gallery
  b.feather('ober-2', 9.9, Y + 0.85, 7.0); // blocked view: at the far end behind the curtain
  const held = V(...hand).applyAxisAngle(V(0, 1, 0), bones.yaw); b.feather('ober-3', bones.x + held.x, held.y + 0.13, bones.z + held.z); // out of place: a skeleton that wants to write

  // ---------------------------------------------------------------- Light
  shade(b, posts);
  const spot = new THREE.SpotLight('#ffe2b0', 60, 9, 0.62, 0.6); spot.position.set(7.6, 3.5, 2.6); spot.target.position.set(8.0, 0.8, 5.6);
  const glow = new THREE.PointLight('#5fd8ff', 3, 5); glow.position.set(tank.x, 0.8, DECK.z + 0.5);
  const day = new THREE.DirectionalLight('#dcecff', 0.7); day.position.set(18, 9, -13); // the bright sky in the windows, it also reaches what the sun does not
  b.group.add(spot, spot.target, glow, day, day.target);

  b.bake();
  b.group.add(...w.meshes(m));
  const label = floating(say('Zur Aula', 'To the hall'), 0.34, { background: '#2f7a4d' }); label.position.set(0, 3.0, SOUTH - 0.95); b.group.add(label);
  const zone: Zone = {
    id: 'ober', group: b.group, bounds: { x0: b.ox + WEST, x1: b.ox + EAST, z0: NORTH, z1: SOUTH }, height: H, boxes: b.boxes, walls: [], posts,
    spots: [{ x: b.ox, z: SOUTH - 0.7, r: 1.1, to: 'aula' }], spawn: { x: b.ox, z: SOUTH - 1.8, yaw: Math.PI }, finds: b.finds,
    light: { env: 'school_hall', envIntensity: 0.42, sky: 0.8, sun: 5, sunFrom: [80, 46, 22], exposure: 0.95, background: '#14333a' },
    ground: (x, z) => ground(x - b.ox, z),
    update: (dt, seconds) => { for (const tick of live) tick(dt, seconds); },
  };
  stations(b, zone, [[6.35, 0, -5.3], [-8.1, G, -5.1], [8.3, Y, 4.9]]);
  return zone;
}

/** Small models throw no shadow, and nothing here may be real see-through glass: that would draw the whole room a second time. */
function quiet({ scene }: Model): void {
  scene.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    o.castShadow = false;
    if (o.material instanceof THREE.MeshStandardMaterial && o.material.name === 'chemistry_set_glass') Object.assign(o.material, { metalness: 0, metalnessMap: null, roughness: 0.6, opacity: 0.5, depthWrite: false, envMapIntensity: 1.6, color: new THREE.Color(1.8, 1.8, 1.8) }); // the file has no transparency of its own
    if (o.material instanceof THREE.MeshPhysicalMaterial && o.material.transmission > 0) Object.assign(o.material, { transmission: 0, transparent: true, opacity: 0.16, depthWrite: false });
  });
}
/** Soft shadows where furniture meets the floor, the gallery and the stage. One picture seen from above serves all three heights. */
function shade(b: Builder, posts: Zone['posts']): void {
  const k = 40, cubes = [[WEST, CUBES.x, NORTH, CUBES.z1], [DECK.x, DECK.x + 2 * ROW.deep, ROW.z0, ROW.z1]] as const;
  const map = picture(W * k, D * k, (c) => {
    c.translate((W / 2) * k, (D / 2) * k); c.scale(k, k);
    const all = (grow: number, alpha: number) => {
      c.fillStyle = `rgba(0,0,0,${alpha})`;
      for (const o of b.boxes) c.fillRect(o.x0 - b.ox - grow, o.z0 - grow, o.x1 - o.x0 + 2 * grow, o.z1 - o.z0 + 2 * grow);
      for (const [x0, x1, z0, z1] of cubes) c.fillRect(x0 - grow, z0 - grow, x1 - x0 + 2 * grow, z1 - z0 + 2 * grow);
      for (const p of posts) { c.beginPath(); c.arc(p.x - b.ox, p.z, p.r * 0.9 + grow, 0, 7); c.fill(); }
    };
    c.filter = 'blur(9px)'; all(0.03, 0.55); c.filter = 'blur(22px)'; all(0.12, 0.3);
    c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 0.65; c.strokeRect(-W / 2, -D / 2, W, D);
  });
  const at: number[] = [], uv: number[] = [], index: number[] = [], r = 0.6;
  for (const [x0, x1, z0, z1, y] of [[WEST, EAST, NORTH, SOUTH, 0], [WEST, DECK.x - r, NORTH, DECK.z, DECK.h], [DECK.x - r, DECK.x, NORTH, DECK.z - r, DECK.h], [STAGE.x, EAST, STAGE.z, SOUTH, STAGE.h]] as const) {
    const n = at.length / 3;
    for (const [x, z] of [[x0, z0], [x0, z1], [x1, z1], [x1, z0]] as const) { at.push(x, y + 0.004, z); uv.push(x / W + 0.5, 0.5 - z / D); }
    index.push(n, n + 1, n + 2, n, n + 2, n + 3);
  }
  const geometry = new THREE.BufferGeometry(); geometry.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geometry.setIndex(index); geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  mesh.renderOrder = 1; mesh.userData.live = true; b.group.add(mesh);
}

/** Places where the mini games start */
function stations(b: Builder, zone: Zone, places: P3[]): void {
  STATIONS.filter((s) => s.level === 'ober').forEach((station, i) => {
    const [x, y, z] = places[i]!, label = floating(`${station.icon} ${t(station.title)}`, 0.42, { background: ['#c8402f', '#1d5fa8', '#2f7a4d'][i]! });
    label.position.set(x, y + 1.95, z);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.72, 0.84, 48), new THREE.MeshBasicMaterial({ color: '#ffc933', transparent: true, opacity: 0.9 }));
    ring.rotation.x = -FLAT; ring.position.set(x, y + 0.02, z); ring.renderOrder = 2;
    b.group.add(label, ring);
    zone.spots.push({ x: b.ox + x, z: b.oz + z, r: 1.25, station: station.id });
  });
}
