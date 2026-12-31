import * as THREE from 'three';
import { t } from '../../i18n';
import { model, place, scatter, surface } from '../assets';
import { Builder, floating, type Zone } from '../kit';
import { building, type Materials } from './aula/building';
import { Works } from './aula/form';
import { painted, pictures, slides } from './aula/pictures';
import { DECK, drumWall, EAST, ground, HALF, HEIGHT, PARAPETS, PIT, solid, STAGE } from './aula/plan';
import { birds, furnish } from './aula/things';

const SUN: [number, number, number] = [-24, 62, 27];

/**
 * Assembly hall in the middle of the school, after the photos of its opening in 1975 and of today: pit with sitting steps, stage with red and black
 * curtains, galleries with concrete parapets, the drum over the hall, skylights, red band with the numbers of the classrooms, paper birds.
 */
export async function build(): Promise<Zone> {
  const b = new Builder(1400), w = new Works();
  const [concrete, carpet, planks, beech, plant, duck, clock] = await Promise.all([
    surface('aula/concrete', [1, 1], { vertexColors: true, color: new THREE.Color(1.3, 1.42, 1.72), metalness: 0 }), surface('aula/carpet', [1, 1], { vertexColors: true, metalness: 0, map: null }),
    surface('aula/planks', [1, 1], { vertexColors: true, color: new THREE.Color(0.86, 0.98, 1.1), metalness: 0, roughness: 0.62 }), surface('aula/beech', [1, 1], { vertexColors: true, color: new THREE.Color(1.95, 1.75, 1.45), metalness: 0 }),
    model('aula/plant'), model('aula/duck'), model('aula/clock'),
  ]);
  carpet.color.set('#c6c2ba'); carpet.normalScale.setScalar(0.6);
  const standard = (extra: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ vertexColors: true, ...extra });
  const m: Materials = {
    concrete, carpet, planks, beech, ceiling: standard({ color: '#d9dde2', roughness: 0.9, emissive: '#c9d0d8', emissiveIntensity: 0.32 }),
    paint: standard({ roughness: 0.5 }), dull: standard({ roughness: 0.88 }), gloss: standard({ roughness: 0.22 }), metal: standard({ color: '#d5d8dc', metalness: 1, roughness: 0.25 }),
    velvet: standard({ roughness: 0.95, side: THREE.DoubleSide }), glow: new THREE.MeshBasicMaterial({ vertexColors: true }),
  };
  const P = painted(), Q = pictures(), R = slides();
  building(w, m);
  furnish(b, w, m, {
    painted: standard({ map: P.sheet.texture(), transparent: true, depthWrite: false, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -1 }), painted_: P.prints,
    pictures: standard({ map: Q.sheet.texture(), roughness: 0.8, side: THREE.DoubleSide }), pictures_: Q.prints, slides: new THREE.MeshBasicMaterial({ vertexColors: true, map: R.sheet.texture() }), slides_: R.prints,
    glass: standard({ color: '#dfeef2', transparent: true, opacity: 0.14, roughness: 0.05, depthWrite: false }), leaf: standard({ roughness: 0.6, side: THREE.DoubleSide }),
  });
  const flutter = birds(b);
  w.finish(b.group);

  // Its pane lets light through, for which three.js would draw the whole hall twice
  clock.scene.traverse((o) => { if (o instanceof THREE.Mesh && (o.material as THREE.MeshPhysicalMaterial).transmission > 0) o.visible = false; });
  place(b, clock, 6.05, DECK + 2.32, -HALF.z + 0.03, 0, 1.6); // over the lockers, between the numbers
  scatter(b, plant, [{ x: 0.1, y: STAGE, z: -6.15, size: 0.85 }, { x: 2.75, y: STAGE, z: -6.05, yaw: 2, size: 0.8 }, { x: 3.4, y: STAGE, z: -6.2, yaw: 4, size: 0.65 }, { x: -9.6, y: DECK, z: -14.6, yaw: 1 }, { x: 17.5, y: DECK, z: 12.9, yaw: 3 }]);
  // Somebody has put a rubber duck among the books
  place(b, duck, -17.85, DECK + 1.175, 9.24, Math.PI / 2, 0.8);

  // Feathers. 1: extreme point, the far end of the upper gallery, seen from the pit over the parapet. 2: blocked view, behind the red curtain.
  // 3: thing out of place, a duck in the bookshelf over the stairs shows the way round the shelf into the reading nook.
  b.feather('aula-1', 14.15, DECK + 1.5, 13.9); b.feather('aula-2', -5.9, STAGE + 1, -10.35); b.feather('aula-3', -17.2, DECK + 1, 10.9);

  const exit = floating(t('leave'), 0.34, { background: '#2f7a4d' });
  exit.position.set(0, 2.85, HALF.z - 0.75);
  const upper = floating(t('zone_ober'), 0.34, { background: '#c9652a' });
  upper.position.set(EAST - 0.55, 2.85, 12.17);
  b.group.add(exit, upper);

  b.boxes.push(...PARAPETS.map(({ x0, x1, z0, z1 }) => ({ x0: x0 + b.ox, x1: x1 + b.ox, z0, z1 })));
  b.bake();
  const zone: Zone = {
    id: 'aula', group: b.group, bounds: { x0: b.ox - HALF.x, x1: b.ox + HALF.x, z0: -HALF.z, z1: HALF.z }, height: HEIGHT, boxes: b.boxes, walls: [drumWall(b.ox)], posts: [],
    spots: [{ x: b.ox, z: HALF.z - 0.7, r: 1.1, to: 'campus' }, { x: b.ox + EAST - 0.75, z: 12.17, r: 1.2, to: 'ober', yaw: -Math.PI / 2 }], spawn: { x: b.ox, z: 11.4, yaw: Math.PI },
    ground: (x, z) => ground(x - b.ox, z), top: (x, z) => solid(x - b.ox, z), light: { env: 'school_hall', envIntensity: 0.3, sky: 1.75, sun: 4.2, sunFrom: SUN, hall: { from: [b.ox - HALF.x - 0.3, PIT, -HALF.z - 0.5], to: [b.ox + HALF.x + 0.3, 7.8, HALF.z + 0.5] }, exposure: 0.95, background: '#20262b' }, finds: b.finds,
  };
  zone.update = (_dt, seconds) => flutter(seconds);
  return zone;
}
