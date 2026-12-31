import * as THREE from 'three';
import { t } from '../i18n';
import { around, elementary, gym, hall, kindergarten, lawns, science } from './campus/buildings';
import { Signs } from './campus/facade';
import { feathers, oddities } from './campus/finds';
import { plantBeds, plantTrees, type Low } from './campus/garden';
import { ground, type Shade } from './campus/ground';
import { animals, fallingLeaves, flags, geese, swings } from './campus/life';
import { looks } from './campus/looks';
import { mainBuilding, railings } from './campus/main-building';
import { Mold } from './campus/mold';
import { DOORS, ELEMENTARY, GYM_WALL, HALL, KIGA_WALL, NEIGHBOUR, PLANT, SCIENCE_WALL, TOWER_CORE, TOWER_FROM, TOWER_R, TOWERS, towerPoint, UPPER_WALL } from './campus/plan';
import { playgrounds } from './campus/play';
import { Relief } from './campus/relief';
import { floors, lanes, site, type Site, type Solid, sports } from './campus/site';
import { sky } from './campus/sky';
import { forest, leafMaterial, plant, plants, SPECIES, wind } from './campus/trees';
import { Builder, floating, type Point, type Zone } from './kit';

export { CIRCLE, outward, PLAN, type Way } from './campus/plan';

const asset = (name: string) => `${import.meta.env.BASE_URL}assets/campus/${name}`;
const SUN: [number, number, number] = [-62, 70, 66];
/** Lets the browser draw a picture before the next piece of work */
const pause = () => new Promise<void>((ok) => { setTimeout(ok, 0); });

export async function build(): Promise<Zone> {
  const touch = matchMedia('(pointer: coarse)').matches;
  const [heights, L, distant] = await Promise.all([fetch(asset('relief.bin')).then((r) => r.arrayBuffer()), looks(), new THREE.TextureLoader().loadAsync(asset('far-trees.webp'))]);
  distant.colorSpace = THREE.SRGBColorSpace;
  const R = new Relief(heights), b = new Builder(), signs = new Signs(), clock = { value: 0 };
  const me = { x: -43, z: -17 }, eye = new THREE.Vector3(-43, 0, -17), look = new THREE.Vector3(-0.9, 0, -0.45), last = { x: 0, z: 0 };
  /** Below a balcony the camera needs the ground, not the balcony. It asks for a place close to where it was in the picture before. */
  const height = (x: number, z: number) => { last.x = x; last.z = z; const y = R.floor(x, z); return y > eye.y && Math.hypot(x - eye.x, z - eye.z) < 1.5 ? R.land(x, z) : y; };
  const zone: Zone = {
    id: 'campus', group: b.group, bounds: { x0: -185, x1: 112, z0: -178, z1: 92 }, boxes: b.boxes, finds: b.finds, walls: [], posts: [], spots: [],
    spawn: { x: -43, z: -17, yaw: -2.3 }, ground: (x, z) => height(x, z),
    light: { env: 'autumn_park', envIntensity: 0.5, sky: 0.75, sun: 3.4, sunFrom: SUN, background: '#bcd3e4', fog: { color: '#c3d5e2', near: 120, far: 620 } },
  };
  const solid: Solid = {
    fence: (path, closed) => { for (let i = 0; i < path.length - (closed ? 0 : 1); i++) zone.walls.push([path[i]!, path[(i + 1) % path.length]!]); }, // single lines do not disturb the camera
    block: (x, z, w, d, yaw = 0) => { const c = Math.cos(yaw), s = Math.sin(yaw), p = (u: number, v: number): Point => [x + c * u + s * v, z - s * u + c * v], ring = [p(-w / 2, -d / 2), p(w / 2, -d / 2), p(w / 2, d / 2), p(-w / 2, d / 2)]; if (w * d > 14) zone.walls.push(ring); else solid.fence(ring, true); },
    post: (x, z, r) => { zone.posts.push({ x, z, r }); },
  };

  zone.walls.push(UPPER_WALL, SCIENCE_WALL, GYM_WALL, HALL, ELEMENTARY, KIGA_WALL, PLANT, NEIGHBOUR);
  for (const line of railings()) solid.fence(line);
  TOWERS.forEach((tower, i) => { solid.post(tower.x, tower.z, TOWER_CORE); solid.fence(Array.from({ length: 13 }, (_, k) => towerPoint(i, i ? TOWER_FROM + ((Math.PI - TOWER_FROM) * k) / 12 : (Math.PI * k) / 12, TOWER_R + 0.08))); });

  const trees = plantTrees(R), beds = plantBeds(R), { x0, x1, z0, z1 } = zone.bounds;
  for (const tree of trees) if (tree.x > x0 && tree.x < x1 && tree.z > z0 && tree.z < z1) solid.post(tree.x, tree.z, SPECIES[tree.kind].stem * tree.size + 0.12);
  for (const path of beds.fences) solid.fence(path);
  const shades: Shade[] = trees.filter((s) => s.x > -215 && s.x < 135 && s.z > -200 && s.z < 120).map((s) => { const k = SPECIES[s.kind]; return { x: s.x, z: s.z, r: k.r * s.size, leaves: s.kind === 'conifer' || s.kind === 'magnolia' ? 0.1 : s.kind === 'ginkgo' ? 0.75 : 0.42, warm: s.kind === 'maple' ? 0.9 : s.kind === 'oak' ? 0.45 : 0.05 }; });
  await pause();
  const G = await ground(R, shades, touch);
  b.group.add(R.mesh(G.near, G.far), G.grass, sky(new THREE.Vector3(...SUN), clock));

  const m = new Mold(), s: Site = { m, L, R, signs, solid };
  mainBuilding(m, L, R, signs); m.pour(b.group);
  await pause();
  science(m, L, R); gym(m, L, R, signs); hall(m, L, R); m.pour(b.group);
  elementary(m, L, R, signs); kindergarten(m, L, R, signs); around(m, L, R); lawns(m, G.near); m.pour(b.group);
  await pause();
  floors(s, G.near); site(s); sports(s); lanes(s); m.pour(b.group);
  playgrounds(s); oddities(s); m.pour(b.group);
  feathers(b, (x, z) => R.floor(x, z));

  const wood = forest(trees, distant, touch), leaf = leafMaterial();
  b.group.add(wood.group);
  const low = (kind: Parameters<typeof plant>[0], list: Low[]) => b.group.add(plants(plant(kind), leaf, list));
  low('hedge', beds.hedge); low('bush', beds.bush); low('reed', beds.reed); low('flowers', beds.flowers);

  for (const { to, x, z, y, yaw, color } of DOORS) {
    const nx = Math.sin(yaw), nz = Math.cos(yaw), label = floating(t(`zone_${to}`), 0.85, { background: color });
    label.position.set(x + nx * 1.6, y + 5.4, z + nz * 1.6);
    b.group.add(label);
    zone.spots.push({ x: x + nx * 1.6, z: z + nz * 1.6, r: 2.4, to });
  }

  const calm = swings(L, R), alive = animals(L, R, trees.filter((s) => s.x > -165 && s.x < 20 && s.z > -125 && s.z < 40 && s.kind !== 'conifer').map((s) => ({ x: s.x, z: s.z, r: SPECIES[s.kind].stem * s.size })));
  b.group.add(flags(L, R, clock), fallingLeaves(G.uniforms, touch), geese(clock), calm.group, alive.group);

  // Before every picture, on the start screen as well, where main.ts does not call zone.update
  G.grass.onBeforeRender = (_r, _s, camera) => { eye.setFromMatrixPosition(camera.matrixWorld); const e = camera.matrixWorld.elements, l = Math.hypot(e[8]!, e[10]!) || 1; look.set(-e[8]! / l, 0, -e[10]! / l); wood.update(eye.x, eye.z, look.x, look.z); clock.value = wind.value = G.clock.value = performance.now() / 1000; };
  zone.update = (dt: number, seconds: number, people?: readonly THREE.Vector3[]) => {
    const self = people?.[0] ?? last; // without the list: main.ts asks for the ground below the player just before this
    me.x = self.x; me.z = self.z;
    calm.update(dt, seconds, me); alive.update(dt, seconds, me);
  };
  return zone;
}
