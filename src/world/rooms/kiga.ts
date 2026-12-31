import * as THREE from 'three';
import { model, place, type Model } from '../assets';
import { t } from '../../i18n';
import { Builder, floating, type Zone } from '../kit';
import { Maker, turned, type Tile } from './kiga/craft';
import { blot, carpets, chalks, foliage, gallery, meadow, papers, vinyl } from './kiga/drawings';
import * as P from './kiga/places';
import { stations } from './shared';

const { X, Z, HIGH } = P;
const file = (name: string) => `${import.meta.env.BASE_URL}assets/kiga/${name}.webp`;
async function image(name: string, color: boolean, repeat = 1): Promise<THREE.Texture> {
  const texture = await new THREE.TextureLoader().loadAsync(file(name));
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping; texture.repeat.setScalar(repeat); texture.anisotropy = 8;
  if (color) texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
/** One thing out of a model as copies that share a draw call */
function copies(b: Builder, { scene }: Model, list: { x: number; y?: number; z: number; yaw?: number; size?: number; tint?: string }[], change?: (m: THREE.MeshStandardMaterial) => THREE.MeshStandardMaterial, shadow = true): void {
  scene.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const mesh = new THREE.InstancedMesh(o.geometry, change ? change(o.material as THREE.MeshStandardMaterial) : o.material, list.length), m = new THREE.Matrix4(), color = new THREE.Color();
    list.forEach((at, i) => { m.makeRotationY(at.yaw ?? 0).scale(new THREE.Vector3().setScalar(at.size ?? 1)).setPosition(at.x, at.y ?? 0, at.z).multiply(o.matrixWorld); mesh.setMatrixAt(i, m); if (at.tint) mesh.setColorAt(i, color.set(at.tint)); });
    mesh.castShadow = shadow; mesh.receiveShadow = true; b.group.add(mesh);
  });
}

/** Group room of the Zebras: chalkboard wall, reading corner with Kamishibai, counting corner, school bus, tower with slide and den, play kitchen, cloakroom */
export async function build(): Promise<Zone> {
  const b = new Builder(1000);
  const things = ['boots', 'duck', 'basket', 'plant', 'pachira', 'apple', 'bananas', 'ukulele', 'can'] as const;
  const [grain, cloth, plaster, view, models] = await Promise.all([
    image('grain', true), image('cloth-normal', false, 2.4), image('wall-normal', false, 0.7), image('view', true),
    Promise.all(things.map((name) => model(`kiga/${name}`))), document.fonts.load('700 50px Andika'), document.fonts.load('italic 700 50px Andika'),
  ]);
  const [boots, duck, basket, plant, pachira, apple, bananas, ukulele, can] = models as [Model, Model, Model, Model, Model, Model, Model, Model, Model];

  // ---------------------------------------------------------------- Materials. Colours come from the corners of the triangles.
  const paper = papers(), pictures = gallery(), chalk = chalks(), rugs = carpets(), vertexColors = true;
  const pile = cloth.clone(); pile.repeat.setScalar(9);
  const materials: Record<string, THREE.Material> = {
    wall: new THREE.MeshStandardMaterial({ vertexColors, normalMap: plaster, normalScale: new THREE.Vector2(0.6, 0.6), roughness: 0.95 }),
    ceiling: new THREE.MeshStandardMaterial({ vertexColors, roughness: 1, emissive: '#fff6e6', emissiveIntensity: 0.16 }),
    board: new THREE.MeshStandardMaterial({ vertexColors, normalMap: plaster, normalScale: new THREE.Vector2(0.25, 0.25), roughness: 0.62 }),
    wood: new THREE.MeshStandardMaterial({ vertexColors, map: grain, color: new THREE.Color(1.32, 1.32, 1.32), roughness: 0.46 }),
    paint: new THREE.MeshStandardMaterial({ vertexColors, roughness: 0.72 }),
    gloss: new THREE.MeshStandardMaterial({ vertexColors, roughness: 0.27 }),
    cloth: new THREE.MeshStandardMaterial({ vertexColors, normalMap: cloth, normalScale: new THREE.Vector2(1.2, 1.2), roughness: 1 }),
    metal: new THREE.MeshStandardMaterial({ vertexColors, metalness: 0.85, roughness: 0.32 }),
    glow: new THREE.MeshBasicMaterial({ vertexColors }),
    shell: new THREE.MeshBasicMaterial({ vertexColors }),
    lamp: new THREE.MeshStandardMaterial({ vertexColors, roughness: 0.9, emissive: '#ffd694', emissiveIntensity: 0.75 }),
    glass: new THREE.MeshStandardMaterial({ color: '#eef6f8', transparent: true, opacity: 0.13, roughness: 0.04, metalness: 0.2, depthWrite: false, side: THREE.DoubleSide }),
    papers: new THREE.MeshStandardMaterial({ vertexColors, map: paper.sheet.texture(), alphaTest: 0.5, roughness: 0.9 }),
    gallery: new THREE.MeshStandardMaterial({ vertexColors, map: pictures.sheet.texture(), roughness: 0.9 }),
    chalk: new THREE.MeshStandardMaterial({ vertexColors, color: new THREE.Color(1.5, 1.5, 1.5), map: chalk.sheet.texture(), transparent: true, depthWrite: false, roughness: 0.95 }),
    rugs: new THREE.MeshStandardMaterial({ vertexColors, map: rugs.sheet.texture(), normalMap: pile, normalScale: new THREE.Vector2(1.6, 1.6), roughness: 1 }),
  };

  // ---------------------------------------------------------------- Everything that stands still
  const mk = new Maker(), p: P.Place = { mk, b, art: { papers: paper.tiles, gallery: pictures, chalk: chalk.tiles, rugs }, bulbs: [], posts: [] };
  P.walls(p); P.board(p); P.crafts(p); P.story(p); P.counting(p); P.middle(p); P.bus(p); P.tower(p); P.building(p); P.railway(p); P.kitchen(p); P.cloakroom(p); P.sill(p);
  const globes: [number, number, number, number][] = [[-3.4, 3.42, -1.9, 0.3], [0.1, 3.5, 1.7, 0.34], [-3.5, 3.45, 3.0, 0.27], [3.5, 3.45, 3.6, 0.3]];
  for (const [x, y, z, r] of globes) { mk.add('lamp', turned(Array.from({ length: 27 }, (_, i) => { const a = (i / 26) * Math.PI; return [Math.max(0.03, Math.sin(a) * r * (i % 2 ? 1 : 0.982)), -Math.cos(a) * r * 0.92] as [number, number]; }), 36), '#fff3dc', x, y, z); mk.rod('paint', 0.004, HIGH - y - r * 0.9, x, y + r * 0.9, z, '#8b8b88', 0.004, 5); }
  const open = (x: number, y: number, z: number) => (x > X && y > 0.7 && y < 3.3 && z > -2.9 && z < 5.1) || (y > HIGH && x > 2.4 && x < 5.2 && z > -1.1 && z < 1.5);
  const flat = ['glow', 'glass', 'chalk', 'rugs', 'lamp', 'gallery', 'board'], hidden = mk.shade(2 * X, HIGH, 2 * Z, open, ['glow', 'glass', 'lamp', 'shell']);
  b.group.add(...mk.finish(materials, flat, (x, y, z) => y < 3 && ((x < 1 && z > 2) || (z < -5 && x < 3.4) || (x < -6.4))));

  // Floor: the same measure darkens it below tables and in corners
  const tile = vinyl(); tile.repeat.set(2 * X / 1.3, 2 * Z / 1.3); tile.anisotropy = 8;
  const soft = document.createElement('canvas'), [fw, fh] = [160, 126]; Object.assign(soft, { width: fw, height: fh });
  const c = soft.getContext('2d')!, pixels = c.createImageData(fw, fh);
  for (let j = 0; j < fh; j++) for (let i = 0; i < fw; i++) { const k = Math.max(0, 1 - 0.8 * hidden(-X + (i + 0.5) / 10, 0, -Z + (j + 0.5) / 10, 0, 1, 0, 1)) * 255, o = (j * fw + i) * 4; pixels.data[o] = pixels.data[o + 1] = pixels.data[o + 2] = k; pixels.data[o + 3] = 255; }
  c.putImageData(pixels, 0, 0);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(2 * X, 2 * Z), new THREE.MeshStandardMaterial({ map: tile, roughness: 0.34, aoMap: new THREE.CanvasTexture(soft) }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; floor.userData.live = true; b.group.add(floor);

  // ---------------------------------------------------------------- Models
  const sizes = [0.62, 0.66, 0.6, 0.64], tints = ['#e0b21f', '#c93a33', '#2f6fb4', '#3f8f5b'];
  copies(b, boots, sizes.map((size, i) => ({ x: -6.75 + i * 1.32, z: Z - 0.3, yaw: Math.PI + (i % 2 ? 0.1 : -0.12), size, tint: tints[i]! })), (m) => Object.assign(m.clone(), { map: null, color: new THREE.Color('#fff'), roughness: 0.3, metalness: 0, roughnessMap: null, metalnessMap: null }), false);
  // Ducks have climbed out of the sink and march to the den below the tower.
  const march: [number, number][] = [[6.75, 4.95], [6.86, 4.35], [6.98, 3.7], [6.92, 3.05], [7.0, 2.4], [6.94, 1.75], [7.0, 1.1], [6.95, 0.45], [7.02, -0.2], [6.96, -0.85], [7.03, -1.5], [7.0, -2.1], [7.06, -2.65]];
  copies(b, duck, [{ x: 6.28, y: 0.71, z: 5.98, yaw: 2.6, size: 0.42 }, ...march.map(([x, z], i) => { const [nx, nz] = march[i + 1] ?? [7.1, -3.3]; return { x, z, yaw: Math.atan2(nx - x, nz - z), size: i ? 0.4 : 0.62 }; })]);
  place(b, plant, 7.74, 0.697, 2.1, 0.5, 0.62); place(b, pachira, 7.3, 0.33, 5.72, 0.4, 1);
  copies(b, basket, [{ x: 3.42, y: 0.697, z: 6.02, yaw: 0.2, size: 0.95 }, { x: 7.72, y: 0.697, z: -1.75, yaw: 1.5, size: 0.9 }], undefined, false);
  copies(b, apple, [[3.36, 0.74, 6.0], [3.45, 0.74, 6.07], [3.44, 0.745, 5.95], [3.53, 0.74, 6.02], [-0.42, 0.561, -4.12], [7.7, 0.74, -1.7], [7.76, 0.74, -1.82]].map(([x, y, z], i) => ({ x: x!, y: y!, z: z!, yaw: i * 2, size: 0.95 })), undefined, false);
  place(b, bananas, -0.95, 0.565, -4.05, 0.8, 0.8); place(b, ukulele, -7.86, 1.42, -0.42, Math.PI / 2, 1.15); place(b, can, 7.74, 0.697, -0.25, 2.2, 0.85);
  mk.lots.clear();

  // ---------------------------------------------------------------- Window: lawn, trees and the edge of the wood
  const outside = new THREE.Group(); outside.userData.live = true; b.group.add(outside);
  const arc = new THREE.CylinderGeometry(30, 30, 29, 40, 1, true, 0, Math.PI), sky = new THREE.MeshBasicMaterial({ map: view, side: THREE.BackSide, toneMapped: false }); view.wrapS = THREE.MirroredRepeatWrapping; view.repeat.x = -Math.PI / 1.9; view.offset.x = 0.5 + Math.PI / 3.8;
  const far = new THREE.Mesh(arc, sky); far.position.set(2, 11.4, 1.1); outside.add(far);
  const grass = meadow(); grass.wrapS = grass.wrapT = THREE.RepeatWrapping; grass.repeat.set(3, 4); grass.anisotropy = 8;
  const lawn = new THREE.Mesh(new THREE.PlaneGeometry(28, 72), new THREE.MeshBasicMaterial({ map: grass, toneMapped: false })); lawn.rotation.x = -Math.PI / 2; lawn.position.set(22.3, -0.35, 1); outside.add(lawn);
  const leaf = new THREE.MeshBasicMaterial({ map: foliage(), alphaTest: 0.4, side: THREE.DoubleSide });
  const trees = [[17.5, 7.4, 5.4, 2.3, '#f0b32c'], [15.5, -6.2, 5.0, 2.2, '#d9632a'], [23, 1.4, 6.2, 2.8, '#b9b53a'], [25, 13, 6, 3, '#e8892e'], [24, -14, 6, 3, '#d8c13a']] as const, each = 54, trunk = turned([[0.42, 0], [0.25, 0.16], [0.19, 0.6], [0.16, 2], [0.11, 5]], 9);
  const trunks = new THREE.InstancedMesh(trunk, new THREE.MeshStandardMaterial({ color: '#4a3726', roughness: 1 }), trees.length), shades = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: blot(), transparent: true, depthWrite: false }), trees.length);
  const crowns = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.9, 1.9), leaf, trees.length * each), m = new THREE.Matrix4(), q = new THREE.Quaternion(), color = new THREE.Color();
  trees.forEach(([x, z, y, r, tint], n) => {
    trunks.setMatrixAt(n, m.makeScale(r / 2.3, y / 5, r / 2.3).setPosition(x, -0.36, z)); shades.setMatrixAt(n, m.makeScale(r * 3, 1, r * 2.6).setPosition(x - 1.1, -0.33, z - 0.3));
    for (let i = 0; i < each; i++) {
      const up = 1 - (2 * (i + 0.5)) / each, a = i * 2.4, s = Math.sqrt(1 - up * up), k = r * (0.55 + ((i * 7) % 5) * 0.06), [bx, by, bz] = ([[0, 0.35, 0], [0.35, -0.2, 0.5], [-0.3, -0.1, -0.5]] as const)[i % 3]!; // three balls make one crown
      crowns.setMatrixAt(n * each + i, m.compose(new THREE.Vector3(x + bx * r + Math.cos(a) * s * k, y + by * r + up * k * 0.85, z + bz * r + Math.sin(a) * s * k), q.setFromEuler(new THREE.Euler(i * 1.7, i * 2.3, i)), new THREE.Vector3().setScalar(r / 2.3)));
      crowns.setColorAt(n * each + i, color.set(tint).multiplyScalar(0.72 + up * 0.3 + ((i * 3) % 4) * 0.07));
    }
  });
  crowns.castShadow = trunks.castShadow = true; outside.add(crowns, trunks, shades);

  // ---------------------------------------------------------------- Light of its own: three warm or soft places
  for (const [tint, power, reach, x, y, z] of [['#ffc07a', 7, 6.5, -6.0, 2.3, -3.7], ['#ffb765', 2.6, 3.2, 6.9, 0.95, -3.9], ['#ffdcae', 9, 10, 0.6, 3.1, 2.4]] as const) { const lamp = new THREE.PointLight(tint, power, reach, 1.6); lamp.position.set(x, y, z); b.group.add(lamp); }

  // ---------------------------------------------------------------- Life
  const live = <T extends THREE.Object3D>(o: T): T => { o.userData.live = true; b.group.add(o); return o; };
  const bulbs = live(new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.02, 1), new THREE.MeshBasicMaterial({ color: '#fff' }), p.bulbs.length)), glows: THREE.Color[] = [];
  p.bulbs.forEach(([x, y, z], i) => { bulbs.setMatrixAt(i, m.makeTranslation(x, y, z)); glows.push(new THREE.Color('#ffc350').multiplyScalar(0.95 + ((i * 7) % 5) * 0.09)); bulbs.setColorAt(i, glows[i]!); });
  const spot = document.createElement('canvas'); spot.width = spot.height = 32; const sc = spot.getContext('2d')!, g = sc.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, 'rgba(255,214,130,.9)'); g.addColorStop(0.25, 'rgba(255,190,90,.32)'); g.addColorStop(1, 'rgba(255,170,60,0)'); sc.fillStyle = g; sc.fillRect(0, 0, 32, 32);
  const halo = (points: number[], size: number, opacity: number) => { const geometry = new THREE.BufferGeometry(); geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3)); return live(new THREE.Points(geometry, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(spot), size, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending }))); };
  halo(p.bulbs.flat(), 0.2, 0.75); halo([0.62, 0.99, -6.02, ...globes.flatMap(([x, y, z]) => [x, y, z])], 1.5, 0.3);
  // Dust in the sun
  const dust = halo(Array.from({ length: 70 }, (_, i) => { const t = ((i * 37) % 70) / 70, up = ((i * 13) % 70) / 70; return [7.4 - t * 6, 0.3 + up * (2.7 - t * 1.7), -2.4 + ((i * 29) % 70) / 10]; }).flat(), 0.022, 0.4), motes = dust.geometry.attributes.position!, home = Float32Array.from(motes.array);

  const curtains = drapes([
    { along: 'z', from: -3.05, to: -2.0, at: X - 0.16, low: 0.76, high: 3.4, tint: '#2a50b8' }, { along: 'z', from: 4.15, to: 5.35, at: X - 0.16, low: 0.76, high: 3.4, tint: '#77675a' },
    { along: 'x', from: -7.95, to: -4.36, at: -5.25, low: 0.24, high: 2.33, tint: '#6f5e52' },
  ], new THREE.MeshStandardMaterial({ vertexColors, normalMap: cloth, roughness: 1, side: THREE.DoubleSide }));
  curtains.mesh.castShadow = curtains.mesh.receiveShadow = true; live(curtains.mesh);

  // Owls and acorns of paper hang from the ceiling and turn a little.
  const hanging = ([[paper.tiles.owl, 0.56, [[-2.6, -4.9], [1.75, -4.75], [4.2, -3.1]]], [paper.tiles.acorn, 0.48, [[-0.55, -5.1], [3.2, -5.0], [-4.3, -3.6]]]] as [Tile, number, [number, number][]][]).map(([art, w, list]) => ({ list, mesh: live(new THREE.InstancedMesh(cutout(art, paper.tiles.white, w), (materials.papers as THREE.MeshStandardMaterial).clone(), list.length)) }));
  for (const { mesh } of hanging) { const material = mesh.material as THREE.MeshStandardMaterial; material.vertexColors = false; material.side = THREE.DoubleSide; mesh.frustumCulled = false; }

  const train = ([['#cc3a2b', '#26262b'], ['#2566ae', '#f4b81f'], ['#57a04a', '#e4762a']] as const).map(([body, extra], i) => live(wagon(body, extra, i === 0, materials.gloss!)));
  const hands = [0.13, 0.2].map((l, i) => { const g = new THREE.BoxGeometry(0.02 - i * 0.007, l, 0.008).translate(0, l / 2 - 0.02, 0), hand = live(new THREE.Mesh(g, materials.hand ??= new THREE.MeshStandardMaterial({ color: '#2c2a33' }))); hand.position.set(3.95, 2.35, Z - 0.066 - i * 0.008); return hand; });

  const zone: Zone = {
    id: 'kiga', group: b.group, bounds: { x0: b.ox - X, x1: b.ox + X - 0.3, z0: -Z, z1: Z }, height: HIGH, boxes: b.boxes, walls: [], posts: p.posts.map(([x, z, r]) => ({ x: b.ox + x, z, r })),
    spots: [{ x: b.ox, z: Z - 0.7, r: 1.1, to: 'campus' }], spawn: { x: b.ox, z: Z - 1.9, yaw: Math.PI }, finds: b.finds,
    light: { env: '../kiga/daylight', envIntensity: 0.42, sky: 0.85, sun: 7.5, sunFrom: [40, 22, 12], exposure: 1.12, background: '#bcd9ea' },
    ground: (x, z) => P.ground(x - b.ox, z),
    update(dt, s) {
      void dt; curtains.move(s);
      for (const [k, { mesh, list }] of hanging.entries()) { list.forEach(([x, z], i) => { m.makeRotationY(Math.sin(s * 0.5 + i * 2 + k) * 0.45).setPosition(x, HIGH, z); mesh.setMatrixAt(i, m); }); mesh.instanceMatrix.needsUpdate = true; }
      const { x, z, rx, rz, y } = P.RAILWAY;
      train.forEach((car, i) => { const a = s * 0.55 - i * 0.27; car.position.set(x + Math.cos(a) * rx, y, z + Math.sin(a) * rz); car.rotation.y = Math.atan2(-Math.sin(a) * rx, Math.cos(a) * rz); });
      for (let i = s % 1 < 0.5 ? 0 : 1; i < glows.length; i += 2) bulbs.setColorAt(i, color.copy(glows[i]!).multiplyScalar(0.8 + 0.3 * Math.sin(s * 2 + i * 1.7)));
      bulbs.instanceColor!.needsUpdate = true;
      for (let i = 0; i < motes.count; i++) motes.setXYZ(i, home[i * 3]! + Math.sin(s * 0.13 + i) * 0.35, home[i * 3 + 1]! + Math.sin(s * 0.19 + i * 1.3) * 0.22, home[i * 3 + 2]! + Math.cos(s * 0.11 + i * 0.7) * 0.35);
      motes.needsUpdate = true;
      const now = new Date(), minutes = now.getMinutes() + now.getSeconds() / 60; hands[0]!.rotation.z = ((now.getHours() % 12) + minutes / 60) * (Math.PI / 6); hands[1]!.rotation.z = minutes * (Math.PI / 30);
    },
  };
  stations(b, zone, 'kiga', [[-5.6, 2.3], [-5.75, -2.65], [3.5, 1.2]], 2.08);
  const way = floating(t('leave'), 0.34, { background: '#2f7a4d' }); way.position.set(0, 2.8, Z - 0.95); b.group.add(way);
  b.feather('kiga-1', 7.35, 2.45, -5.9); // extreme point: the look-out of the tower, visible from below
  b.feather('kiga-2', -7.45, 1.0, -5.8); // blocked view: behind the brown curtain of the Kamishibai
  b.feather('kiga-3', 7.1, 0.62, -3.34); // things out of place: rubber ducks march from the kitchen to the den, where it lies
  b.bake();
  return zone;
}

/** Paper figure on a string, seen from both sides. Hangs from y = 0. */
function cutout(art: Tile, white: Tile, w: number): THREE.BufferGeometry {
  const h = w / art.ratio, drop = 0.62, position: number[] = [], uv: number[] = [];
  const quad = (x0: number, x1: number, y0: number, y1: number, t: Tile) => { for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]] as const) { position.push(i ? x1 : x0, j ? y1 : y0, 0); uv.push(i ? t.u1 : t.u0, j ? t.v1 : t.v0); } };
  quad(-w / 2, w / 2, -drop - h, -drop, art); quad(-0.003, 0.003, -drop - 0.03, 0, white);
  const geometry = new THREE.BufferGeometry(); geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3)); geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geometry.computeVertexNormals();
  return geometry;
}
/** Car of the wooden railway, about 18 cm long, drives to +z */
function wagon(body: string, extra: string, engine: boolean, material: THREE.Material): THREE.Mesh {
  const mk = new Maker();
  mk.box('gloss', 0.06, 0.02, 0.125, 0, 0.014, 0, '#e2b57c', 0.005); for (const x of [-1, 1]) for (const z of [-0.04, 0.04]) mk.rod('gloss', 0.017, 0.012, x * 0.03, 0.017, z, '#2b2b30', 0.017, 12, { rz: Math.PI / 2 });
  if (engine) { mk.rod('gloss', 0.026, 0.075, 0, 0.062, -0.015, body, 0.026, 14, { rx: Math.PI / 2 }); mk.box('gloss', 0.056, 0.065, 0.045, 0, 0.034, -0.036, body, 0.006); mk.box('gloss', 0.066, 0.01, 0.056, 0, 0.098, -0.036, extra, 0.004); mk.rod('gloss', 0.009, 0.032, 0, 0.08, 0.04, extra, 0.013, 10); }
  else { mk.box('gloss', 0.056, 0.035, 0.105, 0, 0.034, 0, body, 0.006); for (let i = 0; i < 3; i++) mk.ball('gloss', 0.018, 0, 0.074, -0.03 + i * 0.03, extra, {}, 8); }
  const [car] = mk.finish({ gloss: material }); return car!;
}
interface Drape { along: 'x' | 'z'; from: number; to: number; at: number; low: number; high: number; tint: string }
/** Pleated curtains that breathe a little */
function drapes(list: Drape[], material: THREE.Material): { mesh: THREE.Mesh; move(s: number): void } {
  const position: number[] = [], shade: number[] = [], index: number[] = [], sway: [number, number, number][] = [], rows = 7;
  for (const [n, { along, from, to, at, low, high, tint }] of list.entries()) {
    const start = position.length / 3, folds = Math.round((to - from) / 0.15), columns = folds * 6, base = new THREE.Color(tint);
    for (let i = 0; i <= columns; i++) for (let j = 0; j <= rows; j++) {
      const u = i / columns, down = j / rows, wave = Math.sin(u * folds * Math.PI * 2 + Math.sin(down * 3 + i * 0.05) * 0.5), depth = wave * (0.032 + down * 0.022), a = from + (to - from) * u + Math.sin(u * 40 + down * 2) * 0.012 * down, y = high - (high - low) * down, light = 0.72 + 0.28 * wave * (along === 'x' ? 1 : -1);
      position.push(along === 'x' ? a : at + depth, y, along === 'x' ? at + depth : a); shade.push(base.r * light, base.g * light, base.b * light); sway.push([along === 'x' ? 2 : 0, down ** 1.6, n * 2 + u * 5]);
      if (i < columns && j < rows) { const k = start + i * (rows + 1) + j; index.push(k, k + 1, k + rows + 1, k + 1, k + rows + 2, k + rows + 1); }
    }
  }
  const geometry = new THREE.BufferGeometry(); geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3)); geometry.setAttribute('color', new THREE.Float32BufferAttribute(shade, 3)); geometry.setAttribute('uv', new THREE.Float32BufferAttribute(sway.flatMap((_, i) => [(position[i * 3]! + position[i * 3 + 2]!) * 0.9, position[i * 3 + 1]! * 0.9]), 2)); geometry.setIndex(index); geometry.computeVertexNormals();
  const p = geometry.attributes.position!, mesh = new THREE.Mesh(geometry, material); mesh.frustumCulled = false;
  return { mesh, move(s) { for (const [i, [axis, down, phase]] of sway.entries()) p.setComponent(i, axis, position[i * 3 + axis]! + Math.sin(s * 0.9 + phase) * down * 0.028 + Math.sin(s * 1.7 + phase * 1.6) * down * 0.01); p.needsUpdate = true; } };
}
