import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { t } from '../i18n';
import { seeded } from '../games/questions';
import { Builder, floating, inside, paint, picture, textured, tiled, type Point, type Zone, type ZoneId } from './kit';
import osm from './osm.json';

export interface Way { id: number; kind: string; name?: string; sport?: string; surface?: string; highway?: string; levels?: number; points: Point[] }
export const PLAN = osm.plan as unknown as Way[];
const closed = (way: Way) => way.points[0]!.join() === way.points.at(-1)!.join();
const ring = (way: Way): Point[] => (closed(way) ? way.points.slice(0, -1) : way.points);

// IDs of the ways in OpenStreetMap
const UPPER = 1549002133, ELEMENTARY = 689792012, KINDERGARTEN = 689793497, SCIENCE = 689792014, GYM = 1548718124, SMALL_GYM = 1548740494, POOL = 1548740495;
/** Which edge of which building has the door. The number is the index of its first corner. */
const DOORS: [ZoneId, number, number][] = [['kiga', KINDERGARTEN, 42], ['grund', ELEMENTARY, 7], ['ober', UPPER, 12], ['gym', GYM, 4], ['aula', UPPER, 2]];

/** Several players can stand in it together. A quest needs it. */
export const CIRCLE = { x: -70, z: -40, r: 3 };

const LEVEL_M = 3.6;
interface Look { height: number; wall: THREE.Material; tile: number; roof: string }

/** One tile of a facade: `w` metres wide, one storey high */
const facade = (draw: (c: CanvasRenderingContext2D) => void) => textured(tiled(picture(256, 256, draw)));
function looks(): Record<number | 'house', Look> {
  const rect = (c: CanvasRenderingContext2D, color: string, ...r: [number, number, number, number]) => { c.fillStyle = color; c.fillRect(...r); };
  const glass = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) => {
    const g = c.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, '#5d7d8c'); g.addColorStop(0.5, '#33505f'); g.addColorStop(1, '#263d49');
    c.fillStyle = g; c.fillRect(x, y, w, h);
  };
  const bricks = (c: CanvasRenderingContext2D, base: string, joint: string) => {
    rect(c, joint, 0, 0, 256, 256);
    for (let y = 0; y < 16; y++) for (let x = -1; x < 9; x++) { c.fillStyle = base; c.globalAlpha = 0.82 + ((x * 7 + y * 13) % 5) * 0.045; c.fillRect(x * 32 + (y % 2) * 16 + 1, y * 16 + 1, 30, 14); }
    c.globalAlpha = 1;
  };
  return {
    // Orange and ochre panels between dark window frames, as on the three-storey main building
    [UPPER]: { height: 3 * LEVEL_M, tile: 5, roof: '#c9c7c0', wall: facade((c) => {
      rect(c, '#2b2f33', 0, 0, 256, 256); rect(c, '#d2622a', 0, 6, 52, 250); rect(c, '#dd9a2b', 58, 6, 34, 250);
      glass(c, 98, 40, 74, 216); glass(c, 178, 40, 74, 216); rect(c, '#c4521f', 98, 6, 154, 30);
    }) },
    // Mosaic of grey panels above a glass front
    [SCIENCE]: { height: 2 * 3.8, tile: 7, roof: '#b7babd', wall: facade((c) => {
      const greys = ['#e9ebec', '#c9cdd0', '#8f979d', '#dfe2e3', '#adb4b8', '#f3f4f4'];
      for (let y = 0; y < 8; y++) for (let x = 0; x < 6; x++) rect(c, greys[(x * 5 + y * 7 + ((x * y) % 3)) % greys.length]!, x * 43 + (y % 2) * 14 - 14, y * 32, 42, 31);
      glass(c, 150, 96, 78, 74);
    }) },
    [ELEMENTARY]: { height: 4.2, tile: 6, roof: '#6d9a4e', wall: facade((c) => {
      rect(c, '#ddd3bd', 0, 0, 256, 256); c.strokeStyle = '#c8bda4'; for (let y = 0; y < 256; y += 32) c.strokeRect(-2, y, 262, 32);
      rect(c, '#22282c', 60, 50, 150, 150); glass(c, 66, 56, 66, 138); glass(c, 138, 56, 66, 138);
    }) },
    [KINDERGARTEN]: { height: 4.2, tile: 6, roof: '#b9b2a6', wall: facade((c) => {
      bricks(c, '#9a4a38', '#c5a794'); rect(c, '#f2efe7', 70, 54, 128, 140); glass(c, 76, 60, 55, 128); glass(c, 137, 60, 55, 128);
    }) },
    [GYM]: { height: 6.5, tile: 9, roof: '#aeb1b3', wall: facade((c) => {
      rect(c, '#d9d6cf', 0, 0, 256, 256); rect(c, '#bfbbb2', 0, 0, 3, 256); rect(c, '#1d5fa8', 0, 200, 256, 10); rect(c, '#f0b323', 0, 212, 256, 6); glass(c, 20, 22, 216, 50);
    }) },
    [SMALL_GYM]: { height: 5.5, tile: 7, roof: '#aeb1b3', wall: facade((c) => { rect(c, '#cfcac0', 0, 0, 256, 256); rect(c, '#22282c', 20, 60, 216, 196); for (let i = 0; i < 4; i++) glass(c, 26 + i * 52, 66, 47, 184); }) },
    [POOL]: { height: 5, tile: 7, roof: '#aeb1b3', wall: facade((c) => { rect(c, '#cfcac0', 0, 0, 256, 256); glass(c, 20, 100, 216, 100); rect(c, '#3fa3c7', 0, 210, 256, 14); }) },
    house: { height: 6, tile: 6, roof: '#7a6a60', wall: facade((c) => { rect(c, '#e6ded0', 0, 0, 256, 256); rect(c, '#fff', 60, 66, 60, 90); glass(c, 66, 72, 48, 78); rect(c, '#fff', 160, 66, 60, 90); glass(c, 166, 72, 48, 78); }) },
  };
}

function flat(points: Point[]): THREE.BufferGeometry {
  return new THREE.ShapeGeometry(new THREE.Shape(points.map(([x, z]) => new THREE.Vector2(x, -z)))).rotateX(-Math.PI / 2);
}
/** Corners in the order that makes the outside of the walls visible */
export function outward(points: Point[]): Point[] {
  const area = points.reduce((sum, [x, z], i) => { const [u, v] = points[(i + 1) % points.length]!; return sum + x * v - u * z; }, 0);
  return area > 0 ? [...points].reverse() : points;
}
function walls(points: Point[], y0: number, y1: number, tile: number, level: number): THREE.BufferGeometry {
  const position: number[] = [], uv: number[] = [];
  let length = 0;
  points.forEach(([ax, az], i) => {
    const [bx, bz] = points[(i + 1) % points.length]!;
    const u0 = length / tile, u1 = (length += Math.hypot(bx - ax, bz - az)) / tile, v = (y1 - y0) / level;
    position.push(ax, y0, az, bx, y0, bz, bx, y1, bz, ax, y0, az, bx, y1, bz, ax, y1, az);
    uv.push(u0, 0, u1, 0, u1, v, u0, 0, u1, v, u0, v);
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.computeVertexNormals();
  return geometry;
}
/** Moves every edge of a ring outwards by `d` metres. */
function grow(points: Point[], d: number): Point[] {
  const n = points.length;
  const normal = (i: number): Point => {
    const [ax, az] = points[(i + n) % n]!, [bx, bz] = points[(i + 1) % n]!, l = Math.hypot(bx - ax, bz - az) || 1;
    return [-(bz - az) / l, (bx - ax) / l];
  };
  return points.map(([x, z], i) => {
    const a = normal(i - 1), b = normal(i), k = d / Math.max(0.4, 1 + a[0] * b[0] + a[1] * b[1]);
    return [x + (a[0] + b[0]) * k, z + (a[1] + b[1]) * k];
  });
}
function ribbon(points: Point[], width: number): THREE.BufferGeometry {
  const position: number[] = [], h = width / 2;
  for (let i = 0; i < points.length - 1; i++) {
    const [ax, az] = points[i]!, [bx, bz] = points[i + 1]!, l = Math.hypot(bx - ax, bz - az) || 1, ex = ((bx - ax) / l) * h, ez = ((bz - az) / l) * h;
    const x0 = ax - ex, z0 = az - ez, x1 = bx + ex, z1 = bz + ez; // overlaps a little at the bends
    position.push(x0 + ez, 0, z0 - ex, x0 - ez, 0, z0 + ex, x1 - ez, 0, z1 + ex, x0 + ez, 0, z0 - ex, x1 - ez, 0, z1 + ex, x1 + ez, 0, z1 - ex);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.computeVertexNormals();
  return geometry;
}

export async function build(): Promise<Zone> {
  const b = new Builder();
  const zone: Zone = {
    id: 'campus', group: b.group, bounds: { x0: -185, x1: 112, z0: -178, z1: 92 }, boxes: b.boxes, walls: [], posts: [], spots: [],
    spawn: { x: -43, z: -17, yaw: -2.05 }, finds: b.finds,
    light: { env: 'autumn_park', envIntensity: 0.55, sky: 0.7, sun: 3, background: '#a9cfe6', fog: { color: '#bfdaea', near: 130, far: 460 } },
  };
  const r = seeded(20854);

  // Ground. Nothing lies below it, so it is painted in order without a depth test and cannot flicker.
  let order = -100;
  const ground = (geometry: THREE.BufferGeometry, color: string, map?: THREE.Texture) => {
    const material = new THREE.MeshStandardMaterial({ color, map: map ?? null, depthTest: false, depthWrite: false, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.renderOrder = order++;
    mesh.receiveShadow = true;
    b.group.add(mesh);
  };
  const grass = tiled(picture(256, 256, (c) => {
    c.fillStyle = '#fff'; c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2600; i++) { c.fillStyle = `rgba(${r() < 0.5 ? '40,70,20' : '255,250,190'},${r() * 0.16})`; c.fillRect(r() * 256, r() * 256, 2, 2 + r() * 4); }
  }), 160, 160);
  ground(new THREE.PlaneGeometry(1400, 1400).rotateX(-Math.PI / 2), '#8fae5a', grass);
  const areas: [string, string][] = [['wood', '#78934c'], ['parking', '#74777a'], ['paving', '#cfcabf'], ['greentop', '#2f8f5b'], ['pitch', '#6da544'], ['track', '#b5472f'], ['playground', '#c99a5e'], ['mulch', '#7b5636'], ['scrub', '#6f8f45']];
  for (const [kind, color] of areas) {
    for (const way of PLAN) {
      if (way.kind !== kind || !closed(way)) continue;
      const surface = way.surface === 'sand' ? '#e4cf98' : way.surface === 'artificial_turf' ? '#3f9150' : way.sport?.includes('tennis') ? '#3b7a68' : way.name?.includes('Lower-School') ? '#4e9c86' : color;
      ground(flat(ring(way)), surface);
    }
  }
  const lines = (kind: string, width: (way: Way) => number, color: string) => {
    const parts = PLAN.filter((way) => way.kind === kind && !closed(way)).map((way) => ribbon(way.points, width(way)));
    ground(mergeGeometries(parts), color);
  };
  lines('stream', () => 3, '#6fa3b8');
  lines('road', (way) => (way.highway === 'residential' ? 7 : 4.5), '#686b6e');
  lines('path', () => 1.8, '#d8d2c4');

  // Field markings
  const outline = (id: number, width: number, inset: number) => {
    const points = grow(outward(ring(PLAN.find((way) => way.id === id)!)), -inset);
    ground(ribbon([...points, points[0]!], width), '#f4f4ee');
  };
  outline(689793502, 0.15, 3);
  outline(689793633, 0.15, 1.5);
  const circle = (x: number, z: number, radius: number) => ground(new THREE.RingGeometry(radius - 0.12, radius + 0.03, 48).rotateX(-Math.PI / 2).translate(x, 0, z), '#f4f4ee');
  circle(40, -111, 9); circle(-120, -103.5, 4);
  const track: Point[] = [[61, -170], [84, -62]];
  for (let lane = -3; lane <= 3; lane++) ground(ribbon(track.map(([x, z]): Point => [x + lane * 1.22, z + lane * 0.26]), 0.1), '#f4f4ee');

  // Buildings
  const look = looks();
  for (const way of PLAN) {
    if (way.kind !== 'building' || !closed(way)) continue;
    const points = outward(ring(way)), style = look[way.id] ?? look.house, own = way.id in look, level = way.id === SCIENCE ? 3.8 : own && way.id !== UPPER ? style.height : LEVEL_M;
    b.mesh(walls(points, 0, style.height, style.tile, level), style.wall, 0, 0, 0);
    b.mesh(flat(points), paint(style.roof), 0, style.height, 0);
    if (own) zone.walls.push(points);
    if (way.id === UPPER) {
      for (let floor = 1; floor <= 3; floor++) {
        const slab = grow(points, floor === 3 ? 2.4 : 1.9), y = floor * LEVEL_M;
        const white = paint('#efede8');
        b.mesh(walls(slab, y - 0.18, y + (floor === 3 ? 0.7 : 0.1), 1, 1), white, 0, 0, 0);
        b.mesh(flat(slab), white, 0, y + (floor === 3 ? 0.7 : 0.1), 0);
        b.mesh(flat(slab), paint('#d8d5cd', { side: THREE.BackSide }), 0, y - 0.18, 0);
        if (floor < 3) {
          const rail = grow(points, 1.85);
          b.mesh(walls(rail, y + 0.1, y + 1, 1, 1), new THREE.MeshStandardMaterial({ color: '#e4e8ea', transparent: true, opacity: 0.55, side: THREE.DoubleSide }), 0, 0, 0, false);
          b.mesh(walls(rail, y + 1, y + 1.08, 1, 1), paint('#ffffff', { side: THREE.DoubleSide }), 0, 0, 0, false);
        }
      }
    }
    if (way.id === ELEMENTARY || way.id === SCIENCE) b.mesh(walls(grow(points, 0.25), style.height - 0.1, style.height + 0.35, 1, 1), paint('#f1efe9', { side: THREE.DoubleSide }), 0, 0, 0);
  }
  // Slanted yellow columns in front of the science building
  const [sx, sz, ex, ez] = [-34.2, -93.3, -36.8, -105.7];
  for (let i = 0; i < 6; i++) b.tube(0.13, 0.13, 3.9, sx + ((ex - sx) * i) / 5 + 1.4, -0.05, sz + ((ez - sz) * i) / 5, '#e09a2e').rotation.z = i % 2 ? 0.2 : -0.14;
  const skylight = new THREE.MeshStandardMaterial({ color: '#9fd0dd', transparent: true, opacity: 0.8 });
  b.mesh(new THREE.ConeGeometry(3.6, 2.2, 4), skylight, -142.5, 5.3, -41.5).rotation.y = 0.5;

  // Doors
  for (const [to, id, edge] of DOORS) {
    const points = ring(PLAN.find((way) => way.id === id)!), p = points[edge % points.length]!, q = points[(edge + 1) % points.length]!;
    const x = (p[0] + q[0]) / 2, z = (p[1] + q[1]) / 2, l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    let nx = -(q[1] - p[1]) / l, nz = (q[0] - p[0]) / l;
    if (inside(x + nx * 0.3, z + nz * 0.3, points)) { nx = -nx; nz = -nz; }
    const yaw = Math.atan2(nx, nz), door = new THREE.Group();
    door.position.set(x, 0, z);
    door.rotation.y = yaw;
    const part = (w: number, h: number, d: number, px: number, y: number, pz: number, material: THREE.Material) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
      mesh.position.set(px, y + h / 2, pz);
      mesh.castShadow = mesh.receiveShadow = true;
      door.add(mesh);
    };
    const accent = { kiga: '#2f6f78', grund: '#c8402f', ober: '#e0762a', gym: '#1d5fa8', aula: '#8a4fa0', campus: '#fff' }[to];
    part(2.9, 2.75, 0.3, 0, 0, 0.1, paint(accent));
    part(1.18, 2.4, 0.1, -0.63, 0, 0.27, paint('#a9d3dc', { emissive: '#35565e' }));
    part(1.18, 2.4, 0.1, 0.63, 0, 0.27, paint('#a9d3dc', { emissive: '#35565e' }));
    part(3.6, 0.16, 1.7, 0, 2.85, 0.8, paint('#f4f1ea'));
    b.group.add(door);
    const label = floating(t(`zone_${to}`), 0.85, { background: accent });
    label.position.set(x + nx * 3, 3.45, z + nz * 3); // in front of the balconies
    b.group.add(label);
    zone.spots.push({ x: x + nx * 1.6, z: z + nz * 1.6, r: 2.4, to });
  }

  // Trees: the ones on the map, the woods around, and a few along the paths. Colours as in the school's autumn photos.
  const spots: [number, number, number][] = (osm.trees as Point[]).map(([x, z]) => [x, z, 0.8]);
  for (const [x, z] of osm.trees as Point[]) zone.posts.push({ x, z, r: 0.35 });
  const woods = PLAN.filter((way) => way.kind === 'wood').map(ring);
  const open = PLAN.filter((way) => closed(way) && !['wood', 'school', 'scrub'].includes(way.kind)).map(ring);
  const roads = PLAN.filter((way) => way.kind === 'road' || way.kind === 'path').flatMap((way) => way.points.slice(1).map((q, i) => [way.points[i]!, q] as const));
  const free = (x: number, z: number) => !open.some((area) => inside(x, z, area)) && !roads.some(([p, q]) => {
    const ux = q[0] - p[0], uz = q[1] - p[1], s = Math.min(1, Math.max(0, ((x - p[0]) * ux + (z - p[1]) * uz) / (ux * ux + uz * uz || 1)));
    return Math.hypot(x - p[0] - s * ux, z - p[1] - s * uz) < 5;
  });
  for (let i = 0; i < 9000 && spots.length < 900; i++) {
    const x = -300 + r() * 560, z = -310 + r() * 560;
    if (free(x, z) && (woods.some((area) => inside(x, z, area)) || r() < 0.05)) {
      spots.push([x, z, 0.9 + r() * 0.7]);
      const { x0, x1, z0, z1 } = zone.bounds;
      if (x > x0 && x < x1 && z > z0 && z < z1) zone.posts.push({ x, z, r: 0.3 });
    }
  }
  const trunk = new THREE.CylinderGeometry(0.16, 0.3, 4, 6).translate(0, 2, 0);
  const crown = mergeGeometries([[0, 5.2, 0, 2.2], [1.1, 4.4, 0.5, 1.5], [-1, 4.5, -0.6, 1.6], [0.1, 6.6, -0.3, 1.4]].map(([x, y, z, s]) => new THREE.IcosahedronGeometry(s, 1).translate(x!, y!, z!)));
  const trunks = new THREE.InstancedMesh(trunk, paint('#5b4636'), spots.length), crowns = new THREE.InstancedMesh(crown, new THREE.MeshStandardMaterial({ flatShading: true }), spots.length);
  const matrix = new THREE.Matrix4(), turn = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), color = new THREE.Color();
  const autumn = ['#e8b51f', '#f2c832', '#c94a2b', '#a83226', '#d9812b', '#7f9a3c', '#5f8238', '#93a63f'];
  spots.forEach(([x, z, s], i) => {
    matrix.compose(new THREE.Vector3(x, 0, z), turn.setFromAxisAngle(up, r() * 6.3), new THREE.Vector3(s, s * (0.85 + r() * 0.4), s));
    trunks.setMatrixAt(i, matrix);
    crowns.setMatrixAt(i, matrix);
    crowns.setColorAt(i, color.set(autumn[Math.floor(r() * autumn.length)]!));
  });
  trunks.castShadow = crowns.castShadow = true;
  trunks.frustumCulled = crowns.frustumCulled = false;
  b.group.add(trunks, crowns);
  for (const way of PLAN.filter((w) => w.kind === 'scrub' && closed(w))) {
    for (let i = 0; i < 160; i++) {
      const xs = way.points.map((p) => p[0]), zs = way.points.map((p) => p[1]);
      const x = Math.min(...xs) + r() * (Math.max(...xs) - Math.min(...xs)), z = Math.min(...zs) + r() * (Math.max(...zs) - Math.min(...zs));
      if (i % 4 === 0 && inside(x, z, way.points)) b.mesh(new THREE.IcosahedronGeometry(0.5 + r() * 0.35, 0), paint(['#6c8a3a', '#8a9a45', '#a8803a'][i % 3]!), x, 0.35, z);
    }
  }

  props(b);
  b.bake();
  return zone;
}

/** Things from the photos: basketball hoops, blue picnic tables, goals, the school bus, the welcome sign */
function props(b: Builder): void {
  const hoop = (x: number, z: number, yaw: number) => {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    b.tube(0.09, 0.11, 3.4, x, 0, z, '#8a8f93');
    b.box(1.8, 1.1, 0.06, x + s * 0.5, 2.9, z + c * 0.5, '#f7f7f4').rotation.y = yaw;
    const rim = b.mesh(new THREE.TorusGeometry(0.24, 0.025, 6, 20), paint('#d9501e'), x + s * 0.82, 3.05, z + c * 0.82);
    rim.rotation.x = Math.PI / 2;
    b.block(x, z, 0.4, 0.4);
  };
  hoop(-24, -44, -1.4); hoop(-27, -58, -1.4); hoop(-84, -141, 1.35); hoop(-50, -143, -1.8);
  const goal = (x: number, z: number, yaw: number, w: number) => {
    const g = new THREE.Group();
    const bar = (bw: number, bh: number, bx: number, y: number) => { const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 0.12), paint('#ffffff')); m.position.set(bx, y, 0); m.castShadow = true; g.add(m); };
    bar(0.12, 2.3, -w / 2, 1.15); bar(0.12, 2.3, w / 2, 1.15); bar(w + 0.12, 0.12, 0, 2.3);
    const net = new THREE.Mesh(new THREE.PlaneGeometry(w, 2.6), new THREE.MeshStandardMaterial({ color: '#fff', transparent: true, opacity: 0.25, side: THREE.DoubleSide }));
    net.position.set(0, 1.1, -0.8); net.rotation.x = 0.6; g.add(net);
    g.position.set(x, 0, z); g.rotation.y = yaw; b.group.add(g);
  };
  goal(30.6, -158, -0.17, 7); goal(49.5, -65, Math.PI - 0.17, 7); goal(-134.5, -103, 1.38, 3); goal(-106.5, -103, -1.76, 3);
  const table = (x: number, z: number, color: string) => {
    b.solid(1.9, 0.08, 0.8, x, 0.74, z, color);
    b.box(1.9, 0.06, 0.32, x, 0.44, z - 0.72, color); b.box(1.9, 0.06, 0.32, x, 0.44, z + 0.72, color);
    b.box(0.1, 0.74, 1.5, x - 0.7, 0, z, '#38424a'); b.box(0.1, 0.74, 1.5, x + 0.7, 0, z, '#38424a');
  };
  [[-57, -35], [-54, -47], [-55.5, -56], [-57, -66], [-66, -18]].forEach(([x, z]) => table(x! + 5, z!, '#2b57a5'));
  table(-30, -100, '#33383c'); table(-29, -110, '#33383c');

  // Beach volleyball
  b.tube(0.07, 0.07, 2.5, -4.5, 0, -63.5, '#d8b13a'); b.tube(0.07, 0.07, 2.5, 8, 0, -70.5, '#d8b13a');
  const net = b.mesh(new THREE.PlaneGeometry(14.3, 0.9), new THREE.MeshStandardMaterial({ color: '#fff', transparent: true, opacity: 0.45, side: THREE.DoubleSide }), 1.75, 2, -67, false);
  net.rotation.y = 0.51;

  // Playgrounds
  const tower = (x: number, z: number) => {
    b.solid(2, 0.15, 2, x, 1.5, z, '#b98247');
    for (const [dx, dz] of [[-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9], [0.9, 0.9]]) b.tube(0.08, 0.08, 3.1, x + dx!, 0, z + dz!, '#8c5d30');
    b.mesh(new THREE.ConeGeometry(1.75, 1.1, 4), paint('#c8402f'), x, 3.6, z).rotation.y = Math.PI / 4;
    const slide = b.box(0.8, 0.08, 3.4, x, 0.75, z + 2.4, '#f0b323'); slide.rotation.x = 0.47;
  };
  tower(-148, -108); tower(-4, -100);
  const swing = (x: number, z: number) => {
    for (const s of [-1.8, 1.8]) { b.tube(0.06, 0.06, 2.7, x + s, 0, z - 0.6, '#8c5d30').rotation.x = 0.24; b.tube(0.06, 0.06, 2.7, x + s, 0, z + 0.6, '#8c5d30').rotation.x = -0.24; }
    b.box(3.8, 0.1, 0.1, x, 2.55, z, '#8c5d30');
    for (const s of [-0.8, 0.8]) { b.box(0.5, 0.05, 0.2, x + s, 0.55, z, '#22282c'); b.box(0.02, 2, 0.02, x + s - 0.22, 0.58, z, '#999999'); b.box(0.02, 2, 0.02, x + s + 0.22, 0.58, z, '#999999'); }
  };
  swing(-155, -120); swing(-1, -108);

  // School buses, parked along the kerb
  const bus = (x: number, z: number, yaw: number) => {
    const g = new Builder();
    g.box(2.4, 2.2, 7.6, 0, 0.6, 0, '#f2b01e'); g.box(2.2, 1.1, 1.5, 0, 0.6, 4.4, '#f2b01e');
    g.box(2.44, 0.75, 6.8, 0, 1.75, -0.1, '#27333a'); g.box(2.45, 0.1, 7.62, 0, 1.4, 0, '#1b1b1b'); g.box(2, 0.8, 0.05, 0, 1.75, 3.81, '#4a6a78');
    for (const [wx, wz] of [[-1.1, 3.9], [1.1, 3.9], [-1.1, -2.4], [1.1, -2.4]]) { const wheel = g.tube(0.5, 0.5, 0.3, wx!, 0.35, wz!, '#1b1b1b'); wheel.rotation.z = Math.PI / 2; }
    g.group.position.set(x, 0, z); g.group.rotation.y = yaw; b.group.add(g.group);
    b.block(x, z, 8.5, 4);
  };
  bus(-22, -21.5, 1.35); bus(-11, -24, 1.35);

  // Welcome sign at the entrance
  const sign = textured(picture(512, 384, (c) => {
    c.fillStyle = '#fff'; c.fillRect(0, 0, 512, 384); c.textAlign = 'center'; c.fillStyle = '#23457f';
    c.font = '700 64px Andika, sans-serif'; c.fillText('WILLKOMMEN', 256, 86); c.fillText('WELCOME', 256, 344);
    c.fillStyle = '#b02a2a'; c.font = '700 96px Andika, sans-serif'; c.fillText('GISW', 256, 200); c.fillStyle = '#444'; c.font = '700 34px Andika, sans-serif'; c.fillText('Open World', 256, 256);
  }));
  for (const [x, z, yaw] of [[-33, -31, 2.4], [55, -33, 1.1]] as const) {
    b.panel(2.6, 1.95, x, 1.75, z, yaw, sign); b.panel(2.6, 1.95, x, 1.75, z, yaw + Math.PI, sign);
    for (const s of [-1.25, 1.25]) b.box(0.14, 2.9, 0.14, x + Math.cos(yaw) * s, 0, z - Math.sin(yaw) * s, '#ffffff').rotation.y = yaw;
    b.block(x, z, 1.4, 1.4);
  }
}
