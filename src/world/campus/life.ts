import * as THREE from 'three';
import { seeded } from '../../games/questions';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { picture, type Point } from '../kit';
import type { Looks } from './looks';
import { Mold, type V3 } from './mold';
import type { Relief } from './relief';

interface Moves { group: THREE.Group; update(dt: number, seconds: number, me: { x: number; z: number }): void }
const still = (mesh: THREE.Object3D) => { mesh.frustumCulled = false; return mesh; };

/** Flags of the United States and of Germany on tall poles */
export function flags(L: Looks, R: Relief, clock: { value: number }): THREE.Group {
  const group = new THREE.Group(), m = new Mold(), at: V3[] = [[-43.3, 0, -34], [-37.7, 0, -34.8]], h = 9.5;
  for (const p of at) { p[1] = R.floor(p[0], p[2]); m.post(L.metal, '#dfe3e5', 0.075, h, p[0], p[1], p[2], 12, 0.045); m.ball(L.metal, '#d9b04a', 0.12, p[0], p[1] + h + 0.08, p[2], 12); m.lathe(L.concrete, '#e9e3d5', [[0.42, -0.05], [0.42, 0.12], [0.1, 0.16]], p[0], p[1], p[2], 16); }
  m.pour(group);
  const map = picture(1024, 320, (c) => {
    const box = (color: string, x: number, y: number, w: number, hh: number) => { c.fillStyle = color; c.fillRect(x, y, w, hh); };
    for (let i = 0; i < 13; i++) box(i % 2 ? '#f5f5f2' : '#b22234', 0, (i * 320) / 13, 512, 320 / 13 + 1);
    box('#3c3b6e', 0, 0, 512 * 0.44, (320 * 7) / 13); c.fillStyle = '#ffffff';
    for (let row = 0; row < 9; row++) for (let k = 0; k < (row % 2 ? 5 : 6); k++) { const x = (512 * 0.44 * (k * 2 + 1 + (row % 2))) / 12, y = (((320 * 7) / 13) * (row + 1)) / 10; c.beginPath(); for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283 - Math.PI / 2, d = i % 2 ? 3.2 : 8; c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); } c.fill(); }
    box('#1b1b1b', 512, 0, 512, 107); box('#d4121f', 512, 107, 512, 107); box('#ffce00', 512, 213, 512, 107);
  });
  const parts = at.map(([x, y, z], i) => { const g = new THREE.PlaneGeometry(2.7, 1.62, 26, 8).translate(1.4, y + h - 0.95, 0), uv = g.attributes.uv!, p = g.attributes.position!, free = new Float32Array(p.count); for (let k = 0; k < p.count; k++) { free[k] = p.getX(k) - 0.05; uv.setX(k, (i + uv.getX(k)) / 2); } g.setAttribute('free', new THREE.BufferAttribute(free, 1)); return g.rotateY(-0.5).translate(x, 0, z); });
  const cloth = new THREE.MeshStandardMaterial({ map, side: THREE.DoubleSide, roughness: 0.75 });
  cloth.onBeforeCompile = (shader) => {
    shader.uniforms.clock = clock;
    const wave = 'float a = free * 2.7 - clock * 5.2 + position.y * .7 + position.x * .05, grow = free * .13; float push = (sin(a) + .4 * sin(a * 1.9 + 1.)) * grow;';
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute float free; uniform float clock;').replace('#include <beginnormal_vertex>', `${wave} float lean = (cos(a) * 2.7 + cos(a * 1.9 + 1.) * 2.05) * grow; vec3 objectNormal = normalize(normal - vec3(cos(.5), 0., sin(.5)) * lean);`)
      .replace('#include <begin_vertex>', 'vec3 transformed = position + normal * push; transformed.y -= free * free * .035;');
  };
  const mesh = new THREE.Mesh(mergeGeometries(parts), cloth); mesh.castShadow = true;
  group.add(mesh);
  return group;
}

/** Leaves that sail down around the camera, but only below trees. The graphics card does everything. */
export function fallingLeaves(uniforms: Record<string, THREE.IUniform>, touch: boolean): THREE.Object3D {
  const count = touch ? 90 : 260, r = seeded(41), g = new THREE.InstancedBufferGeometry(), seeds = new Float32Array(count * 4);
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, -0.07, 0, 0.055, 0.01, 0.012, 0, 0.075, 0, -0.055, 0.01, 0.012], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  for (let i = 0; i < seeds.length; i++) seeds[i] = r();
  g.setAttribute('seed', new THREE.InstancedBufferAttribute(seeds, 4)); g.instanceCount = count;
  const material = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms, vertexShader: `
      attribute vec4 seed; uniform float clock; uniform sampler2D mood; uniform highp sampler2D heights; uniform vec4 area; varying vec3 vTone;
      void main() {
        vec2 middle = cameraPosition.xz - normalize(vec2(viewMatrix[0][2], viewMatrix[2][2])) * 9.; float speed = .55 + seed.w * .5, t = clock * speed;
        vec2 spot = seed.xy * 44. + vec2(sin(clock * .8 + seed.z * 40.), cos(clock * .6 + seed.w * 50.)) * .7 + clock * vec2(.35, .2); spot = middle + mod(spot - middle + 22., 44.) - 22.;
        vec2 cell = (spot - area.xy) / 2.; float ground = texelFetch(heights, ivec2(cell), 0).r, up = 7.5 - mod(t + seed.z * 7.5, 7.5);
        vec2 at = (spot - area.xy) * area.zw; vec3 feel = texture2D(mood, at).rgb; float size = step(.16, feel.g) * step(ground, cameraPosition.y);
        float a = clock * (1.5 + seed.x * 2.) + seed.y * 20., b = sin(clock * 2.1 + seed.z * 30.) * 1.1; vec3 p = position * size;
        p.yz = mat2(cos(b), sin(b), -sin(b), cos(b)) * p.yz; p.xz = mat2(cos(a), sin(a), -sin(a), cos(a)) * p.xz;
        vTone = mix(vec3(.93, .62, .08), vec3(.72, .2, .06), clamp(feel.b * 1.4 + (seed.w - .5) * .7, 0., 1.)) * (.75 + .35 * abs(cos(b)));
        gl_Position = projectionMatrix * viewMatrix * vec4(spot.x + p.x, ground + up + p.y, spot.y + p.z, 1.);
      }`, fragmentShader: 'varying vec3 vTone; void main() { gl_FragColor = vec4(vTone, 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
  const mesh = new THREE.Mesh(g, material); mesh.matrixAutoUpdate = false;
  return still(mesh);
}

/** Geese in the sky that fly in a V, as they do here every autumn. Circles far above the school. */
export function geese(clock: { value: number }): THREE.Object3D {
  const g = new THREE.InstancedBufferGeometry(), n = 11, seat = new Float32Array(n * 3);
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.55, -0.09, 0, -0.35, 0.09, 0, -0.35, -0.07, 0, 0.12, -0.95, 0, -0.12, -0.07, 0, -0.18, 0.07, 0, 0.12, 0.07, 0, -0.18, 0.95, 0, -0.12], 3)); g.setIndex([0, 1, 2, 3, 4, 5, 6, 7, 8]);
  for (let i = 0; i < n; i++) seat.set([(i % 2 ? 1 : -1) * Math.ceil(i / 2) * 1.5, Math.ceil(i / 2) * 1.35, i * 0.7], i * 3);
  g.setAttribute('seat', new THREE.InstancedBufferAttribute(seat, 3)); g.instanceCount = n;
  const material = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { clock }, vertexShader: `attribute vec3 seat; uniform float clock;
      void main() { float a = clock * .055, r = 95. + seat.x; vec3 p = position * 1.25; p.y += abs(position.x) * sin(clock * 6. + seat.z) * .75; float c = cos(a), s = sin(a), z = p.z - seat.y;
        vec3 w = vec3(-60. + c * (r + p.x) - s * z, 47. + p.y + sin(clock * .3 + seat.z) * .4, -55. + s * (r + p.x) + c * z); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`,
    fragmentShader: 'void main() { gl_FragColor = vec4(.09, .085, .08, 1.);\n#include <colorspace_fragment>\n}' });
  return still(new THREE.Mesh(g, material));
}

/** Seats that move a little in the wind */
export function swings(L: Looks, R: Relief): Moves {
  const group = new THREE.Group(), list: { seat: THREE.Object3D; k: number }[] = [];
  const add = (x: number, y: number, z: number, yaw: number, build: (m: Mold) => void, k: number) => { const m = new Mold(), seat = new THREE.Group(), turn = new THREE.Group(); build(m); m.pour(seat); turn.position.set(x, y, z); turn.rotation.y = yaw; turn.add(seat); group.add(turn); list.push({ seat, k }); };
  const disc = (m: Mold) => { m.lathe(L.plain, '#d8433a', [[0.02, -2.2], [0.5, -2.2], [0.56, -2.16], [0.5, -2.12], [0.02, -2.13]], 0, 0, 0, 18); for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.785; m.beam(L.plain, '#3c4144', [Math.sin(a) * 0.5, -2.14, Math.cos(a) * 0.5], [0, -0.05, 0], 0.025); } };
  const seat = (m: Mold) => { m.box(L.plain, '#23282b', 0.52, 0.045, 0.2, 0, -2.08, 0); for (const k of [-0.25, 0.25]) m.beam(L.metal, '#c9ced2', [k, -2.05, 0], [k, 0, 0], 0.02); };
  add(-153.95, R.land(-153.95, -117.8) + 2.7, -117.8, -0.53, disc, 0.16); add(-155.85, R.land(-155.85, -114.6) + 2.7, -114.6, -0.53, disc, 0.11);
  const y = R.land(-4, -100) + 2.6; add(-0.7, y, -100.6, 0.21, seat, 0.2); add(0.9, y, -100.93, 0.21, seat, 0.13);
  return { group, update: (_dt, t) => { list.forEach(({ seat, k }, i) => { seat.rotation.x = Math.sin(t * 1.9 + i * 1.7) * k * (0.7 + 0.3 * Math.sin(t * 0.31 + i)); }); } };
}

/** Squirrels that run away up a tree, and small birds that fly off when somebody comes near */
export function animals(L: Looks, R: Relief, trees: { x: number; z: number; r: number }[]): Moves {
  const group = new THREE.Group(), r = seeded(77), m = new Mold(), grey = '#8b8176', red = '#a8643a';
  const matrix = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), p = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  // Squirrel looks to +z
  m.put(0, 0.1, 0, 0, () => m.lathe(L.plain, grey, [[0.01, -0.14], [0.06, -0.1], [0.075, 0], [0.05, 0.1], [0.01, 0.13]], 0, 0, 0, 10), 1, 1.35);
  m.ball(L.plain, grey, 0.052, 0, 0.17, 0.15, 10); m.ball(L.plain, '#d9d0c4', 0.022, 0, 0.155, 0.196, 6); for (const k of [-1, 1]) { m.ball(L.plain, '#141414', 0.009, k * 0.035, 0.185, 0.187, 6); m.pipe(L.plain, grey, [[k * 0.026, 0.21, 0.14], [k * 0.032, 0.245, 0.135]], [0.016, 0.003], 5); m.pipe(L.plain, grey, [[k * 0.04, 0.08, -0.07], [k * 0.05, 0.005, -0.03]], [0.03, 0.014], 5); m.pipe(L.plain, grey, [[k * 0.035, 0.1, 0.08], [k * 0.035, 0.005, 0.1]], [0.018, 0.011], 5); }
  m.pipe(L.plain, red, [[0, 0.1, -0.12], [0, 0.12, -0.2], [0, 0.22, -0.23], [0, 0.32, -0.19], [0, 0.35, -0.25]], [0.02, 0.05, 0.062, 0.05, 0.008], 8);
  const one1 = new THREE.Group(); m.pour(one1); const body = one1.children[0] as THREE.Mesh, squirrels = new THREE.InstancedMesh(body.geometry, body.material as THREE.Material, 5); squirrels.castShadow = true; group.add(still(squirrels));
  const homes = trees.filter((_, i) => i % 3 === 0).slice(0, 40), state = Array.from({ length: 5 }, (_, i) => { const home = homes[Math.floor((i / 5) * homes.length)] ?? { x: -30, z: -60, r: 0.3 }; return { home, x: home.x + 2, z: home.z + 1, tx: home.x + 2, tz: home.z + 1, wait: r() * 4, up: 0, yaw: 0, fear: 0 }; });
  // Bird: body and two wings, the wings are moved by the shader
  const bird = new Mold(); bird.put(0, 0.075, 0, 0, () => bird.lathe(L.plain, '#7a5b44', [[0.005, -0.1], [0.03, -0.06], [0.048, 0], [0.036, 0.06], [0.01, 0.09]], 0, 0, 0, 9), 1, 1.35); bird.ball(L.plain, '#5b4435', 0.032, 0, 0.12, 0.075, 8); bird.pipe(L.plain, '#e0a030', [[0, 0.118, 0.1], [0, 0.114, 0.13]], [0.009, 0.002], 5); bird.ball(L.plain, '#c9673c', 0.036, 0, 0.076, 0.03, 8); bird.quad(L.plain, '#5b4435', [-0.018, 0.07, -0.09], [0.018, 0.07, -0.09], [0.03, 0.06, -0.17], [-0.03, 0.06, -0.17]);
  for (const k of [-1, 1]) { bird.quad(L.plain, '#4e3b2e', [k * 0.04, 0.1, 0.05], [k * 0.04, 0.1, -0.05], [k * 0.2, 0.1, -0.06], [k * 0.17, 0.1, 0.02]); bird.quad(L.plain, '#4e3b2e', [k * 0.04, 0.1, -0.05], [k * 0.04, 0.1, 0.05], [k * 0.17, 0.1, 0.02], [k * 0.2, 0.1, -0.06]); }
  const holder = new THREE.Group(); bird.pour(holder); const N = 14, shape = holder.children[0] as THREE.Mesh, flap = new Float32Array(N), skin = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 });
  skin.onBeforeCompile = (shader) => { shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute float flap;').replace('#include <begin_vertex>', 'vec3 transformed = position; if (abs(position.x) > .045) { float o = abs(position.x) - .04; if (flap < -5.) { transformed.x = sign(position.x) * (.045 + o * .06); transformed.y -= o * .25; transformed.z -= o * .5; } else transformed.y += sin(flap) * o * 1.1; }'); };
  const birds = new THREE.InstancedMesh(shape.geometry, skin, N), flaps = new THREE.InstancedBufferAttribute(flap, 1); flaps.setUsage(THREE.DynamicDrawUsage); shape.geometry.setAttribute('flap', flaps); birds.castShadow = true; group.add(still(birds));
  const places: Point[] = [[-41, -48], [-62, -16], [-128, -40], [-55, -110], [-140, -104], [-34, -72], [-118, 4], [-120, -96]];
  const flock = Array.from({ length: N }, (_, i) => { const c = places[i % 3]!, x = c[0] + (r() - 0.5) * 4, z = c[1] + (r() - 0.5) * 4; return { x, z, place: i % 3, yaw: r() * 6, wait: r() * 3, hop: 0, fly: -1, from: [x, 0, z] as V3, to: [x, 0, z] as V3 }; });
  const group3 = [0, 1, 2];
  const update = (dt: number, t: number, me: { x: number; z: number }) => {
    state.forEach((s, i) => {
      const near = Math.hypot(me.x - s.home.x, me.z - s.home.z), close = Math.hypot(me.x - s.x, me.z - s.z);
      if (close < 4.5) s.fear = 5;
      if (s.fear > 0) { s.fear -= dt; const a = Math.atan2(s.home.x - me.x, s.home.z - me.z); s.tx = s.home.x + Math.sin(a) * s.home.r; s.tz = s.home.z + Math.cos(a) * s.home.r; }
      else if (s.up <= 0 && (s.wait -= dt) < 0) { s.wait = 1.5 + r() * 5; const a = r() * 6.283, d = 1.2 + r() * 4; s.tx = s.home.x + Math.sin(a) * d; s.tz = s.home.z + Math.cos(a) * d; }
      const dx = s.tx - s.x, dz = s.tz - s.z, d = Math.hypot(dx, dz), v = s.fear > 0 ? 5.5 : 2.4, move = Math.min(d, v * dt);
      if (d > 0.03) { s.x += (dx / d) * move; s.z += (dz / d) * move; s.yaw = Math.atan2(dx, dz); }
      const climbing = s.fear > 0 && d < 0.1; s.up = Math.max(0, Math.min(3.4, s.up + (climbing ? 3 : s.fear > 0 ? 0 : -2.2) * dt));
      const hop = d > 0.05 ? Math.abs(Math.sin(t * 13 + i)) * 0.07 : 0;
      if (s.up > 0.02) s.yaw = Math.atan2(s.home.x - s.x, s.home.z - s.z);
      matrix.compose(p.set(s.x, R.floor(s.x, s.z) + hop + s.up, s.z), q.setFromEuler(e.set(s.up > 0.02 ? -1.5 : d > 0.05 ? Math.cos(t * 13 + i) * 0.16 : 0, s.yaw, 0)), one.setScalar(near > 90 ? 0 : 1.35)); squirrels.setMatrixAt(i, matrix);
    });
    squirrels.instanceMatrix.needsUpdate = true;
    for (const g of group3) { // When somebody comes near, the whole flock flies to another place
      const mine = flock.filter((_, i) => i % 3 === g); if (!mine.some((b) => b.fly < 0 && Math.hypot(b.x - me.x, b.z - me.z) < 5)) continue;
      const used = flock.map((b) => b.place), free = places.map((_, i) => i).filter((i) => !used.includes(i) && Math.hypot(places[i]![0] - me.x, places[i]![1] - me.z) > 12), next = free[Math.floor(r() * free.length)] ?? 0;
      for (const b of mine) { b.place = next; b.fly = -r() * 0.35 + 0.001; b.from = [b.x, R.floor(b.x, b.z), b.z]; const x = places[next]![0] + (r() - 0.5) * 5, z = places[next]![1] + (r() - 0.5) * 5; b.to = [x, R.floor(x, z), z]; b.yaw = Math.atan2(x - b.x, z - b.z); if (b.fly < 0) b.fly = 0; }
    }
    flock.forEach((b, i) => {
      let y: number, tilt = 0;
      if (b.fly >= 0) {
        const l = Math.hypot(b.to[0] - b.from[0], b.to[2] - b.from[2]); b.fly += (dt * 9) / Math.max(12, l); const k = Math.min(1, b.fly), high = Math.min(14, l * 0.35); b.x = b.from[0] + (b.to[0] - b.from[0]) * k; b.z = b.from[2] + (b.to[2] - b.from[2]) * k; y = b.from[1] + (b.to[1] - b.from[1]) * k + Math.sin(Math.PI * Math.sqrt(k)) * high; tilt = k < 0.3 ? -0.4 : 0.15; flap[i] = t * 34 + i;
        if (k >= 1) b.fly = -1;
      } else {
        if ((b.wait -= dt) < 0) { b.wait = 0.4 + r() * 2.6; b.yaw += (r() - 0.5) * 2.4; b.hop = 0.24; }
        if (b.hop > 0) { b.hop -= dt; b.x += Math.sin(b.yaw) * dt * 0.9; b.z += Math.cos(b.yaw) * dt * 0.9; }
        y = R.floor(b.x, b.z) + Math.max(0, Math.sin((b.hop / 0.24) * Math.PI)) * 0.06; tilt = Math.sin(t * 2.3 + i * 2) > 0.72 ? 0.55 : 0; flap[i] = -10;
      }
      matrix.compose(p.set(b.x, y, b.z), q.setFromEuler(e.set(tilt, b.yaw, 0)), one.setScalar(1.35)); birds.setMatrixAt(i, matrix);
    });
    birds.instanceMatrix.needsUpdate = true; flaps.needsUpdate = true;
  };
  return { group, update };
}
