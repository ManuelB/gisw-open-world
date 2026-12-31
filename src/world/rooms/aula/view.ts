import * as THREE from 'three';
import type { Zone } from '../../kit';
import { ground, HALF, HEIGHT, PIT, solid } from './plan';

const FULL = 14; // longest view of the player, metres
/**
 * Two things main.ts does not know about a hall with galleries. Both only use what the scene shows, nothing outside of this room changes:
 * - The camera stays inside `zone.bounds`. While a wall, the drum or a gallery is in its way, the bounds end in front of it.
 * - The shadow map of the sun covers 18 m around the player. Here it covers the hall exactly. It is also fixed to the hall, so edges do not flicker.
 * Entering another room sets both anew. `always`: a mesh that is in every picture, it hands over the camera.
 */
export function watch(zone: Zone, ox: number, sunFrom: [number, number, number], always: THREE.Mesh): () => void {
  let camera: THREE.PerspectiveCamera | null = null, free = FULL, above = 2.7, before = 0;
  const home = { ...zone.bounds }, ahead = new THREE.Vector3();
  always.onBeforeRender = (_renderer, _scene, seen) => { camera = seen as THREE.PerspectiveCamera; };
  const x = new THREE.Vector3(), y = new THREE.Vector3(), towards = new THREE.Vector3(), corner = new THREE.Vector3();

  return () => {
    const sun = zone.group.parent?.children.find((o): o is THREE.DirectionalLight => o instanceof THREE.DirectionalLight && o.castShadow);
    if (!sun) return;
    const me = sun.target.position;
    zone.light.sunFrom = [sunFrom[0], sunFrom[1] + me.y, sunFrom[2]]; // same direction from every floor
    // Shadows
    towards.set(...sunFrom).normalize(); x.set(0, 1, 0).cross(towards).normalize(); y.crossVectors(towards, x);
    const lens = sun.shadow.camera, at = [me.x + sunFrom[0], me.y + sunFrom[1], me.z + sunFrom[2]] as const, side = [1e9, -1e9, 1e9, -1e9, 1e9, -1e9];
    for (let i = 0; i < 8; i++) {
      corner.set(ox + (i & 1 ? 1 : -1) * (HALF.x + 0.3) - at[0], (i & 2 ? 7.8 : PIT) - at[1], (i & 4 ? 1 : -1) * (HALF.z + 0.5) - at[2]);
      [corner.dot(x), corner.dot(y), -corner.dot(towards)].forEach((v, k) => { side[k * 2] = Math.min(side[k * 2], v); side[k * 2 + 1] = Math.max(side[k * 2 + 1], v); });
    }
    Object.assign(lens, { left: side[0], right: side[1], bottom: side[2], top: side[3], near: Math.max(0.5, side[4] - 1), far: side[5] + 1 });
    lens.updateProjectionMatrix();
    // Camera
    Object.assign(zone.bounds, home);
    if (!camera) return;
    // It looks at a point 0.8 m in front of the player. Its line of sight and that circle give the direction, also while it is held back.
    camera.getWorldDirection(ahead); ahead.y = 0; ahead.normalize();
    const cx = camera.position.x - me.x, cz = camera.position.z - me.z, b = cx * ahead.x + cz * ahead.z, root = b * b - (cx * cx + cz * cz - 0.64);
    if (root < 0) return;
    const t = Math.sqrt(root) - b, dx = -(cx + ahead.x * t) / 0.8, dz = -(cz + ahead.z * t) / 0.8;
    // Its height above the player, without what main.ts adds when it is over a high floor or under the ceiling
    const seen = camera.position.y - before; before = me.y;
    if (camera.position.y < ground(camera.position.x - ox, camera.position.z) + 0.36) above = Math.min(above, seen); else above = camera.position.y > HEIGHT - 0.31 ? Math.max(above, seen) : seen;
    const head = me.y + 1.5, eye = Math.min(HEIGHT - 0.3, me.y + above);
    let reach = FULL;
    for (let d = 0.3; d < reach; d += 0.1) {
      const top = solid(me.x + dx * d - ox, me.z + dz * d);
      if (top > eye - 0.12) reach = Math.max(0.5, d - 0.4); // too high to look over it
      else if (top > head - 0.1) reach = Math.min(reach, (d * (eye - head)) / (top + 0.15 - head)); // look down over it from close by
    }
    free = reach < free ? reach : Math.min(reach, free + 0.12 + free * 0.04); // back in at once, out again slowly
    if (free >= FULL) return;
    // Never narrower than the next step of the player
    const ex = me.x + dx * free, ez = me.z + dz * free, room = 0.75, q = zone.bounds;
    if (dx < 0) q.x0 = Math.max(home.x0, Math.min(ex - 0.25, me.x - room)); else q.x1 = Math.min(home.x1, Math.max(ex + 0.25, me.x + room));
    if (dz < 0) q.z0 = Math.max(home.z0, Math.min(ez - 0.25, me.z - room)); else q.z1 = Math.min(home.z1, Math.max(ez + 0.25, me.z + room));
  };
}
