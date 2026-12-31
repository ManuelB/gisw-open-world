import * as THREE from 'three';
import { t } from '../../i18n';
import { model, place } from '../assets';
import { Builder, floating, picture, type Zone } from '../kit';
import { ballCart, beam, bench, castle, contact, hoop, Loose, mat, near, places, ropes, smallHoop, springboard, stand, store, vaultingBox, volleyball, wallBars, type Stand } from './gym/gear';
import { BLUE, hall, OAK, shell } from './gym/hall';
import { clock, Mirror, PEOPLE, people } from './gym/light';
import { Atlas, Maker, materials, soft, type V3 } from './gym/make';
import { balls, BOARD, image, mesh, scoreboard, turf } from './gym/pictures';
import { HALL, SUN } from './gym/plan';

const OX = 1300, SPOTS: [number, number][] = [[-9.6, -8.5], [-3.2, -8.5], [3.2, -8.5], [9.6, -8.5]];
/**
 * The large sports hall of the school: varnished parquet, coffered ceiling, windows from floor to ceiling with a view of the green field.
 * Pads, panelling, scoreboard and banners come from the smaller hall. Measures: gym/plan.ts, light: gym/light.ts.
 */
export async function build(): Promise<Zone> {
  const mirror = new Mirror(OX), walls = new Atlas(1024, 1024), floor = new Atlas(1056, 392);
  const [kinds, color, shape, trees, megaphone, boombox, extinguisher, medical, alarm] = await Promise.all([
    materials(OX, mirror), image('parquet-color', true), image('parquet-shape', false), image('trees', true),
    model('gym/megaphone'), model('gym/boombox'), model('gym/extinguisher'), model('gym/medical_box'), model('gym/fire_alarm')]);
  trees.wrapS = THREE.MirroredRepeatWrapping; trees.wrapT = THREE.ClampToEdgeWrapping;

  // The building is a group of its own, because the floor mirrors it.
  const frame = new Builder();
  hall(new Maker(frame, kinds, shell), mirror, walls, { parquet: { color, shape }, trees, turf: turf() });
  frame.bake();
  frame.group.userData.live = true;

  const b = new Builder(OX), m = new Maker(b, kinds, near), { x: X, z: Z, store: STORE } = HALL;
  b.group.add(frame.group);
  const zone: Zone = {
    id: 'gym', group: b.group, bounds: { x0: OX + STORE, x1: OX + X, z0: -Z, z1: Z }, height: HALL.beam, boxes: b.boxes, walls: [], posts: [],
    spots: [{ x: OX, z: Z - 0.9, r: 1.2, to: 'campus' }], spawn: { x: OX + 1.4, z: 8.6, yaw: Math.PI + 0.32 },
    light: { env: 'school_hall', envIntensity: 0.6, sky: 1.4, sun: 3, sunFrom: SUN, background: '#dfe6e6', exposure: 1 }, finds: b.finds,
  };
  b.block(0, -10.7, 2 * X, 0.7); b.block(-X, -3.3, 0.14, 15.4); b.block((STORE - X) / 2, 8.7, X + STORE < 0 ? -X - STORE : 0, 4.6);

  // ---- Equipment
  const leather = new THREE.MeshStandardMaterial({ map: balls(), roughness: 0.55, envMap: mirror.soft.texture, envMapIntensity: 1.7 });
  const sphere = (kind: number, r: number, fine = 1) => { const g = new THREE.SphereGeometry(r, 14 * fine, 10 * fine), uv = g.attributes.uv!; for (let i = 0; i < uv.count; i++) uv.setXY(i, ((kind & 1) + uv.getX(i)) / 2, (1 - (kind >> 1) + uv.getY(i)) / 2); return g; };
  let turned = 0;
  const ball = (kind: number, r: number, at: V3) => { const o = b.mesh(sphere(kind, r), leather, ...at); o.rotation.set(turned * 1.3, turned * 2.1, turned++ * 0.7); };
  for (const s of [-1, 1]) hoop(m, s);
  for (const [x] of SPOTS) smallHoop(m, x, 3.05, -10.35);
  const netting = mesh(); netting.anisotropy = 16;
  volleyball(m, netting);
  const stands: Stand[] = [...stand(m), ...castle(m), beam(m, 14.3, -1.6, 5, 0.4), bench(m, 15.45, 3.4, 3.6), ...SPOTS.map(([x, z]) => ({ x0: x - 1.15, x1: x + 1.15, z0: z - 1.72, z1: z + 1.72, y: 0.05 }))];
  // Run up, jump, land
  springboard(m, -14.1, -1.1); vaultingBox(m, -14.1, -2.6, 5, 1.1); b.block(-14.1, -2.6, 0.9, 1.6);
  mat(m, 2, 0.3, 3, -14.1, 0, -5.1, BLUE); stands.push({ x0: -15.1, x1: -13.1, z0: -6.6, z1: -3.6, y: 0.3 });
  for (let i = 0; i < 7; i++) mat(m, 1.05, 0.056, 2.05, 15.25 + (i % 3) * 0.02, i * 0.06, -6.2 - (i % 2) * 0.03, i % 3 === 1 ? '#c8232c' : BLUE);
  stands.push({ x0: 14.7, x1: X, z0: -7.25, z1: -5.15, y: 0.42 });
  ballCart(m, 13.9, -9.5, ball);
  wallBars(m, 3.3, Z, 6); b.block(6.06, Z - 0.1, 5.7, 0.4);
  for (const x of [4.25, 6.3, 8.35]) mat(m, 2, 0.06, 1.2, x, 0, 9.1, BLUE);
  stands.push({ x0: 3.25, x1: 9.35, z0: 8.5, z1: 9.7, y: 0.06 });
  const swing = ropes(m, 4.6, 9.1);
  store(m, ball);
  places(m, zone, walls, floor, SPOTS, 3.43);

  // ---- Small things
  place(b, megaphone, -15.25, 3.67, 9.45, 2.2); place(b, boombox, -6, 0.84, 8.5, Math.PI + 0.3);
  place(b, extinguisher, 1.95, 0, Z - 0.25, Math.PI); place(b, medical, -1.95, 1.23, Z - 0.17, Math.PI);
  m.box('wood', 0.56, 0.03, 0.3, -1.95, 1.2, Z - 0.16, OAK, 0.008); for (const o of [-0.2, 0.2]) m.box('metal', 0.02, 0.16, 0.2, -1.95 + o, 1.04, Z - 0.11, '#8d9498', 0.004);
  place(b, alarm, 1.75, 1.5, Z - 0.03, Math.PI);
  const leave = floating(t('leave'), 0.34, { background: '#2f7a4d' }); leave.position.set(0, 3.3, Z - 0.8); b.group.add(leave);

  // ---- Scoreboard, shows the time of the device
  const time = picture(...BOARD, (c) => scoreboard(c, new Date()));
  m.put('satin', soft(0.3, 1.95, 3.6, 0.04, 1), '#10151c', [X - 0.6, 6.25, -7.3]);
  const face = b.mesh(new THREE.PlaneGeometry(3.5, 1.86), new THREE.MeshBasicMaterial({ map: time, color: new THREE.Color(1.25, 1.25, 1.25) }), X - 0.755, 6.25, -7.3, false);
  face.rotation.y = -Math.PI / 2;
  let minute = new Date().getMinutes();

  // ---- Feathers
  b.feather('gym-1', -15.45, 3.35, 10.55); // extreme point: the reporter's place is as high as anybody can climb
  b.feather('gym-2', -18.45, 0.75, -9.9); // blocked view: at the end of the store room, behind the thick mats
  b.feather('gym-3', 13.2, 0.45, 8.25); // connection to understand: the castle of mats has no gate, the way in leads over the boxes

  contact(m, [[0, 5, 0.25, 0.25, 0.5], [0, -5, 0.25, 0.25, 0.5], [-14.1, -2.6, 0.8, 1.5, 0.75], [-14.1, -5.1, 2, 3, 0.7], [-14.1, -1.1, 0.5, 1.1, 0.5], [15.27, -6.2, 1.05, 2.05, 0.7], [13.9, -9.5, 1.25, 0.72, 0.5],
    [14.3, -3.55, 0.8, 0.1, 0.5], [14.3, 0.35, 0.8, 0.1, 0.5], [15.45, 3.4, 0.28, 3.6, 0.45], [14.13, 9.15, 3.55, 3.6, 0.8], [11.43, 9.1, 1.75, 1.5, 0.75], [-9.95, 9.2, 11.9, 3.6, 0.8], [6.06, 10.8, 5.6, 0.3, 0.6], [6.3, 9.1, 6.1, 1.2, 0.35],
    ...SPOTS.map(([x, z]): [number, number, number, number, number] => [x, z, 2.3, 3.45, 0.4]), [-18.68, -0.4, 0.54, 8, 0.7], [-16.4, -6.9, 0.4, 5, 0.7], [-18.33, -6.75, 1.3, 0.6, 0.7]]);
  zone.ground = (wx, z) => { let y = 0; const x = wx - OX; for (const s of stands) if (s.y > y && x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1) y = s.y; return y; };
  b.bake();

  // ---- Life
  const loose = new Loose(m, (kind, r) => sphere(kind, r, 2), leather, [[0, 9.4, -2.6], [0, -8.2, 1.8], [1, 2.3, 3.4], [1, -2.6, -2.2], [3, 6.2, 1.2], [2, -11.6, -3.4], [0, 11.8, 4.6]]);
  const leaves = falling(b), who = new THREE.Vector3(), whole = { ...zone, bounds: { ...zone.bounds } }; // the balls may roll everywhere
  let left = -X;
  let sun: THREE.DirectionalLight | undefined;
  zone.update = (dt, seconds) => {
    clock.value = seconds % 3600;
    // The game does not tell a place where the player is, but the sun always points at them.
    sun ??= b.group.parent?.children.find((o): o is THREE.DirectionalLight => o instanceof THREE.DirectionalLight);
    const me = sun ? who.copy(sun.target.position).setX(sun.target.position.x - OX) : null;
    // The camera only gets behind the glass wall together with the player, otherwise it would look through bars and shelves.
    if (me) { const goal = me.x < -X + 0.4 ? STORE : -X; left += Math.max(-9 * dt, Math.min(3.5 * dt, goal - left)); zone.bounds.x0 = OX + Math.min(left, me.x - 0.9); }
    let n = 0;
    for (const o of b.group.parent?.children ?? []) if (n < PEOPLE && o !== b.group && o.visible && o instanceof THREE.Group && Math.abs(o.position.x - OX) < 20 && Math.abs(o.position.z) < Z) people.value[n++]!.set(o.position.x - OX, o.position.z, o.position.y);
    while (n < PEOPLE) people.value[n++]!.set(0, 1e3, 0);
    swing(dt, me); loose.update(dt, me, whole, OX); leaves(seconds);
    const now = new Date();
    if (now.getMinutes() !== minute) { minute = now.getMinutes(); scoreboard((time.image as HTMLCanvasElement).getContext('2d')!, now); time.needsUpdate = true; }
  };
  return zone;
}

/** Yellow leaves of the ginkgos sail past the windows */
function falling(b: Builder): (seconds: number) => void {
  const count = 60, shape = new THREE.Shape(); shape.moveTo(0, 0); shape.quadraticCurveTo(0.09, 0.03, 0.08, 0.1); shape.quadraticCurveTo(0, 0.13, -0.08, 0.1); shape.quadraticCurveTo(-0.09, 0.03, 0, 0);
  const mesh = new THREE.InstancedMesh(new THREE.ShapeGeometry(shape, 4), new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide, fog: false }), count), matrix = new THREE.Matrix4(), turn = new THREE.Euler(), color = new THREE.Color();
  for (let i = 0; i < count; i++) mesh.setColorAt(i, color.setRGB(1.7, 1.05 - (i % 4) * 0.22, 0.12));
  mesh.frustumCulled = false; b.group.add(mesh);
  return (s) => {
    for (let i = 0; i < count; i++) {
      const a = i * 2.399, fall = (s * (0.55 + (i % 5) * 0.09) + i * 1.37) % 9, x = ((i * 7.31) % 44) - 22 + Math.sin(s * 0.8 + a) * 0.7 + fall * 0.35;
      matrix.makeRotationFromEuler(turn.set(s * 1.1 + a, s * 0.7 + a * 2, Math.sin(s + a))).setPosition(x, 8.6 - fall, -14 - ((i * 3.77) % 13));
      mesh.setMatrixAt(i, matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  };
}
