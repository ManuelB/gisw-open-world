// Computes the soft light of the elementary classroom: what the sky, the lamps and the sunny floor throw into every corner.
// Run it again whenever furniture was moved or added, otherwise the room warns that its light is out of date:
//   VITE_RELAYS=ws://localhost:1 npx vite --port 5202        (in another window)
//   node src/world/rooms/grund/bake.mjs http://localhost:5202 [rays for each point, default 128]
// Writes public/assets/grund/light.bin (three bytes for each point of the furniture) and shell.webp (floor and walls).
import { writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';

const BRIGHTEST = 12, ATLAS = 256, SUN_POWER = 9, SUN_COLOR = [1, 0.87, 0.63]; // same numbers as in room.ts, grund.ts and main.ts
const HALF = [9, 6.5], SILL = 3.42, TOP = 4.58, SKYLIGHTS = [[7, 3], [7, 4], [4, 3], [5, 5]]; // and as in shell.ts
const OUT = fileURLToPath(new URL('../../../../public/assets/grund/', import.meta.url));

if (isMainThread) await main(); else work(workerData);

async function main() {
  const { chromium } = await import('playwright-core'), { default: sharp } = await import('sharp');
  const [url = 'http://localhost:5202', rays = '128'] = process.argv.slice(2);
  const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=vulkan', '--enable-features=Vulkan', '--ignore-gpu-blocklist'] }), page = await browser.newPage();
  await page.goto(url); await page.click('#start-board button.primary', { timeout: 60000 }); await page.waitForSelector('#hud:not([hidden])');
  await page.evaluate(() => game.travel('grund'));
  const room = await page.evaluate(collect);
  await browser.close();
  const floats = (text) => new Float32Array(Uint8Array.from(Buffer.from(text, 'base64')).buffer), whole = (text) => new Uint32Array(Uint8Array.from(Buffer.from(text, 'base64')).buffer);
  const position = floats(room.position), normal = floats(room.normal), albedo = floats(room.albedo), glow = floats(room.glow), index = whole(room.index), furniture = position.length / 3 - room.shell.length * 4;
  console.log(`${furniture} points, ${index.length / 3} triangles`);
  const tree = grow(position, index);
  // Every place that needs light: equal points once, then the dots of the pictures for floor and walls
  const places = [], seen = new Map(), which = new Uint32Array(furniture);
  for (let i = 0; i < furniture; i++) {
    const at = [0, 1, 2].map((k) => position[i * 3 + k]), n = [0, 1, 2].map((k) => normal[i * 3 + k]), key = [...at.map((v) => Math.round(v * 500)), ...n.map((v) => Math.round(v * 20))].join();
    // Points on the edge of floor and walls would look out below them, so they move a little into the room
    if (!seen.has(key)) { seen.set(key, places.length / 6); const p = at.map((v, k) => v + n[k] * 0.006); places.push(Math.max(0.008 - HALF[0], p[0]), Math.max(0.008, p[1]), Math.max(0.008 - HALF[1], Math.min(HALF[1] - 0.008, p[2])), ...n); }
    which[i] = seen.get(key);
  }
  const first = places.length / 6;
  for (const { rect: [, , w, h], o, u, v, n } of room.shell) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const a = Math.min(0.9985, Math.max(0.0015, x / (w - 1))), b = Math.min(0.997, Math.max(0.003, y / (h - 1))); places.push(...[0, 1, 2].map((k) => o[k] + u[k] * a + v[k] * b + n[k] * 0.006), ...n); }
  const share = (a) => { const s = new a.constructor(new SharedArrayBuffer(a.byteLength)); s.set(a); return s; };
  const count = places.length / 6, result = new Float32Array(new SharedArrayBuffer(count * 12)), buried = new Uint8Array(new SharedArrayBuffer(count)), known = new Float32Array(new SharedArrayBuffer(count * 12)), next = new Int32Array(new SharedArrayBuffer(4)), t0 = Date.now();
  let offset = first; const shell = room.shell.map(({ rect, o, u, v }) => { const at = offset; offset += rect[2] * rect[3]; return { at, w: rect[2], h: rect[3], o, u, v }; });
  const job = { places: share(new Float32Array(places)), result, buried, known, next, first, count, shell, furniture, which: share(which), ...Object.fromEntries(Object.entries({ ...tree, normal, albedo, glow }).map(([k, a]) => [k, share(a)])) };
  const close = Array.from({ length: first }, () => new Set());
  for (let i = 0; i < index.length; i += 3) for (let k = 0; k < 3; k++) { const a = which[index[i + k]], b = which[index[i + ((k + 1) % 3)]]; if (index[i] < furniture && a !== b) { close[a].add(b); close[b].add(a); } }
  // First roughly with all reflections. The second time each ray only looks up what is already known where it hits, which is calmer and faster.
  for (const [step, n] of [[0, 16], [1, Number(rays)]]) {
    next[0] = 0; result.fill(0);
    // Half of the processor stays free for others
    await Promise.all(Array.from({ length: Math.max(1, availableParallelism() >> 1) }, () => new Promise((ok, no) => new Worker(fileURLToPath(import.meta.url), { workerData: { ...job, rays: n, look: step } }).on('exit', ok).on('error', no))));
    fill(); smoothPoints(); smoothPictures(step ? [[1, 0.35], [1, 0.12]] : [[1, 0.6], [2, 0.25], [1, 0.2]]);
    known.set(result);
    console.log(`${count} places, round ${step + 1} after ${Math.round((Date.now() - t0) / 1000)} s`);
  }
  const code = (e) => Math.round(Math.sqrt(Math.min(1, e / BRIGHTEST)) * 255), bytes = new Uint8Array(furniture * 3);
  for (let i = 0; i < furniture; i++) for (let k = 0; k < 3; k++) bytes[i * 3 + k] = code(result[which[i] * 3 + k]);
  writeFileSync(`${OUT}light.bin`, bytes);
  const picture = Buffer.alloc(ATLAS * ATLAS * 3);
  room.shell.forEach(({ rect: [px, py, w, h] }, n) => {
    for (let y = -1; y <= h; y++) for (let x = -1; x <= w; x++) { const X = px + x, Y = py + y, from = (shell[n].at + Math.min(h - 1, Math.max(0, y)) * w + Math.min(w - 1, Math.max(0, x))) * 3; if (X >= 0 && Y >= 0 && X < ATLAS && Y < ATLAS && (x >= 0 && y >= 0 && x < w && y < h || !picture[(Y * ATLAS + X) * 3])) for (let k = 0; k < 3; k++) picture[(Y * ATLAS + X) * 3 + k] = code(result[from + k]); }
  });
  console.log((await sharp(picture, { raw: { width: ATLAS, height: ATLAS, channels: 3 } }).webp({ quality: 97, smartSubsample: true }).toFile(`${OUT}shell.webp`)).size, 'bytes');
  let sum = 0; for (let i = 0; i < shell[0].w * shell[0].h; i++) sum += result[(first + i) * 3 + 1]; console.log('floor on average', (sum / (shell[0].w * shell[0].h)).toFixed(2));

  /** Points inside of other things are black. They take the light of their neighbours, or dark rays would creep out from there. */
  function fill() {
    for (let round = 0; round < 12; round++) {
      const done = [];
      for (let i = 0; i < first; i++) if (buried[i]) { const good = [...close[i]].filter((j) => !buried[j]); if (good.length) { for (let k = 0; k < 3; k++) result[i * 3 + k] = good.reduce((n, j) => n + result[j * 3 + k], 0) / good.length; done.push(i); } }
      for (const i of done) buried[i] = 0; if (!done.length) break;
    }
  }
  /** Neighbours on the same plane share their light: takes away the noise and the seams between large and small triangles */
  function smoothPoints() {
    const planes = new Map(), smooth = new Float32Array(first * 3), WIDE = 0.24, keys = [];
    const key = (i, dx, dy, dz) => { const [a, b, c, x, y, z] = keys[i]; return `${a},${b},${c},${x + dx},${y + dy},${z + dz}`; };
    for (let i = 0; i < first; i++) {
      const [x, y, z, a, b, c] = places.slice(i * 6, i * 6 + 6); // direction and distance of the plane, then the cell in it
      keys.push([Math.round(a * 8) * 100 + Math.round(b * 8), Math.round(c * 8), Math.round((x * a + y * b + z * c) * 60), Math.floor(x / WIDE), Math.floor(y / WIDE), Math.floor(z / WIDE)]);
      const k = key(i, 0, 0, 0); if (planes.has(k)) planes.get(k).push(i); else planes.set(k, [i]);
    }
    for (let i = 0; i < first; i++) {
      const sum = [0, 0, 0], x = places[i * 6], y = places[i * 6 + 1], z = places[i * 6 + 2]; let weight = 0;
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) for (const j of planes.get(key(i, dx, dy, dz)) ?? []) {
        const d = (places[j * 6] - x) ** 2 + (places[j * 6 + 1] - y) ** 2 + (places[j * 6 + 2] - z) ** 2; if (d > 0.06) continue;
        const w = Math.exp(-d / 0.014); for (let k = 0; k < 3; k++) sum[k] += result[j * 3 + k] * w; weight += w;
      }
      for (let k = 0; k < 3; k++) smooth[i * 3 + k] = sum[k] / weight;
    }
    result.set(smooth);
  }
  /** Floor and walls: smooths the noise, keeps the shadows of the furniture. Steps in dots and how different neighbours may be. */
  function smoothPictures(rounds) {
    for (const { at: from, w, h } of shell) {
      let dots = result.slice(from * 3, (from + w * h) * 3);
      const at = (x, y, k) => dots[(Math.min(h - 1, Math.max(0, y)) * w + Math.min(w - 1, Math.max(0, x))) * 3 + k], grey = (x, y) => at(x, y, 0) + at(x, y, 1) + at(x, y, 2);
      for (const [step, keep] of rounds) {
        const after = new Float32Array(dots.length);
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
          const sum = [0, 0, 0]; let weight = 0, mid = 0;
          for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) mid += grey(x + u, y + v) / 9;
          for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) { const e = grey(x + u * step, y + v * step), g = Math.exp(-(u * u + v * v) / 3 - ((e - mid) / (keep * mid + 0.02)) ** 2 / 2); for (let k = 0; k < 3; k++) sum[k] += at(x + u * step, y + v * step, k) * g; weight += g; }
          for (let k = 0; k < 3; k++) after[(y * w + x) * 3 + k] = sum[k] / weight;
        }
        dots = after;
      }
      result.set(dots, from * 3);
    }
  }
}

/** Runs in the browser: everything that stands still, with its colours */
function collect() {
  const group = game.zone.group, position = [], normal = [], albedo = [], glow = [], index = [], shell = [];
  const linear = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const small = (texture, size) => { if (!texture) return null; const canvas = Object.assign(document.createElement('canvas'), { width: size, height: size }), c = canvas.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(texture.image, 0, 0, size, size); return c.getImageData(0, 0, size, size).data; };
  const text = (list) => { const b = new Uint8Array(list.buffer); let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768)); return btoa(s); };
  group.updateMatrixWorld(true);
  const add = (mesh, color) => {
    const g = mesh.geometry, m = mesh.material, base = position.length / 3, p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv, tiled = !!m.userData.metres || mesh.userData.shell, map = small(m.map, tiled ? 1 : 128), shine = small(m.emissiveMap, 16);
    for (let i = 0; i < p.count; i++) {
      const at = p.getX ? new (group.position.constructor)().fromBufferAttribute(p, i) : null, dir = new (group.position.constructor)().fromBufferAttribute(n, i);
      if (mesh.userData.shell) { at.applyMatrix4(mesh.matrix); dir.applyQuaternion(mesh.quaternion); }
      position.push(at.x, at.y, at.z); normal.push(dir.x, dir.y, dir.z);
      const pick = (data, size) => { if (!data) return [1, 1, 1]; const x = size === 1 ? 0 : Math.min(size - 1, Math.max(0, Math.floor(uv.getX(i) * size))), y = size === 1 ? 0 : Math.min(size - 1, Math.max(0, Math.floor((1 - uv.getY(i)) * size))), k = (y * size + x) * 4; return [linear(data[k]), linear(data[k + 1]), linear(data[k + 2])]; };
      const t = pick(map, tiled ? 1 : 128), e = pick(shine, 16), c = color ? [color.getX(i), color.getY(i), color.getZ(i)] : [1, 1, 1], tint = m.color.toArray();
      const metal = m.metalness ?? 0;
      for (let k = 0; k < 3; k++) { albedo.push(Math.min(0.86, t[k] * c[k] * tint[k] * (1 - metal * 0.4))); glow.push(e[k] * m.emissive.toArray()[k] * m.emissiveIntensity); }
    }
    for (let i = 0; i < g.index.count; i++) index.push(base + g.index.getX(i));
  };
  for (const mesh of group.children) if (mesh.userData.welded) add(mesh, mesh.geometry.attributes.color);
  for (const mesh of group.children) if (mesh.userData.shell) {
    add(mesh, null);
    const { width, height } = mesh.geometry.parameters, V = group.position.constructor, at = (x, y) => new V(x * width, y * height, 0).applyMatrix4(mesh.matrix), o = at(-0.5, 0.5);
    shell.push({ rect: mesh.userData.shell, o: o.toArray(), u: at(0.5, 0.5).sub(o).toArray(), v: at(-0.5, -0.5).sub(o).toArray(), n: new V(0, 0, 1).applyQuaternion(mesh.quaternion).toArray() });
  }
  return { position: text(new Float32Array(position)), normal: text(new Float32Array(normal)), albedo: text(new Float32Array(albedo)), glow: text(new Float32Array(glow)), index: text(new Uint32Array(index)), shell };
}

/** Tree of boxes around the triangles, so that a ray only has to look at a few of them */
function grow(position, index) {
  const count = index.length / 3, order = new Uint32Array(count).map((_, i) => i), low = new Float32Array(count * 3), high = new Float32Array(count * 3), box = [], link = [];
  for (let t = 0; t < count; t++) for (let k = 0; k < 3; k++) { const [a, b, c] = [0, 1, 2].map((v) => position[index[t * 3 + v] * 3 + k]); low[t * 3 + k] = Math.min(a, b, c); high[t * 3 + k] = Math.max(a, b, c); }
  const BINS = 16, build = (from, to) => {
    const node = link.length / 2, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], cl = [1e9, 1e9, 1e9], ch = [-1e9, -1e9, -1e9]; link.push(0, 0);
    for (let i = from; i < to; i++) for (let k = 0; k < 3; k++) { const l = low[order[i] * 3 + k], h = high[order[i] * 3 + k], c = l + h; if (l < lo[k]) lo[k] = l; if (h > hi[k]) hi[k] = h; if (c < cl[k]) cl[k] = c; if (c > ch[k]) ch[k] = c; }
    box.push(...lo, ...hi);
    let best = Infinity, axis = -1, cut = 0;
    if (to - from > 3) for (let k = 0; k < 3; k++) {
      const wide = ch[k] - cl[k]; if (wide < 1e-6) continue;
      const n = new Array(BINS).fill(0), bl = Array.from({ length: BINS }, () => [1e9, 1e9, 1e9]), bh = Array.from({ length: BINS }, () => [-1e9, -1e9, -1e9]);
      for (let i = from; i < to; i++) { const t = order[i] * 3, q = Math.min(BINS - 1, Math.floor(((low[t + k] + high[t + k] - cl[k]) / wide) * BINS)); n[q]++; for (let j = 0; j < 3; j++) { if (low[t + j] < bl[q][j]) bl[q][j] = low[t + j]; if (high[t + j] > bh[q][j]) bh[q][j] = high[t + j]; } }
      const side = (list) => { const l = [1e9, 1e9, 1e9], h = [-1e9, -1e9, -1e9]; let c = 0; return list.map((q) => { c += n[q]; for (let j = 0; j < 3; j++) { l[j] = Math.min(l[j], bl[q][j]); h[j] = Math.max(h[j], bh[q][j]); } const [x, y, z] = [0, 1, 2].map((j) => Math.max(0, h[j] - l[j])); return c * (x * y + y * z + z * x); }); };
      const steps = [...Array(BINS).keys()], left = side(steps), right = side(steps.toReversed()).reverse();
      for (let q = 0; q < BINS - 1; q++) if (left[q] + right[q + 1] < best) { best = left[q] + right[q + 1]; axis = k; cut = q; }
    }
    if (axis < 0) { link[node * 2] = from; link[node * 2 + 1] = -(to - from); return; }
    let i = from, j = to - 1; const wide = ch[axis] - cl[axis];
    while (i <= j) { const t = order[i] * 3; if (Math.min(BINS - 1, Math.floor(((low[t + axis] + high[t + axis] - cl[axis]) / wide) * BINS)) <= cut) i++; else { [order[i], order[j]] = [order[j], order[i]]; j--; } }
    build(from, i); link[node * 2] = link.length / 2; link[node * 2 + 1] = 1; build(i, to);
  };
  build(0, count);
  const tri = new Float32Array(count * 9), corner = new Uint32Array(count * 3);
  order.forEach((t, i) => { for (let v = 0; v < 3; v++) { corner[i * 3 + v] = index[t * 3 + v]; for (let k = 0; k < 3; k++) tri[i * 9 + v * 3 + k] = position[index[t * 3 + v] * 3 + k] - (v ? position[index[t * 3] * 3 + k] : 0); } });
  return { box: new Float32Array(box), link: new Int32Array(link), tri, corner };
}

function work({ places, result, buried, next, rays: most, look, known, shell, furniture, which, first, count, box, link, tri, corner, normal, albedo, glow }) {
  const stack = new Int32Array(96), hit = { t: 0, i: -1, u: 0, v: 0, back: false };
  const enter = (n, ox, oy, oz, ix, iy, iz) => {
    const b = n * 6; let x0 = (box[b] - ox) * ix, x1 = (box[b + 3] - ox) * ix, y0 = (box[b + 1] - oy) * iy, y1 = (box[b + 4] - oy) * iy, z0 = (box[b + 2] - oz) * iz, z1 = (box[b + 5] - oz) * iz, t;
    if (x0 > x1) { t = x0; x0 = x1; x1 = t; } if (y0 > y1) { t = y0; y0 = y1; y1 = t; } if (z0 > z1) { t = z0; z0 = z1; z1 = t; }
    if (y0 > x0) x0 = y0; if (z0 > x0) x0 = z0; if (y1 < x1) x1 = y1; if (z1 < x1) x1 = z1;
    return x1 < 0 || x0 > x1 ? Infinity : x0;
  };
  const trace = (ox, oy, oz, dx, dy, dz, any) => {
    const ix = 1 / dx, iy = 1 / dy, iz = 1 / dz; let top = 0, best = 1e9; hit.i = -1; stack[top++] = 0;
    while (top) {
      const n = stack[--top], a = link[n * 2], k = link[n * 2 + 1];
      if (k > 0) { // the nearer box first
        const one = enter(n + 1, ox, oy, oz, ix, iy, iz), two = enter(a, ox, oy, oz, ix, iy, iz);
        if (one < two) { if (two < best) stack[top++] = a; if (one < best) stack[top++] = n + 1; } else { if (one < best) stack[top++] = n + 1; if (two < best) stack[top++] = a; }
        continue;
      }
      for (let i = a; i < a - k; i++) {
        const q = i * 9, ax = tri[q + 3], ay = tri[q + 4], az = tri[q + 5], bx = tri[q + 6], by = tri[q + 7], bz = tri[q + 8];
        const px = dy * bz - dz * by, py = dz * bx - dx * bz, pz = dx * by - dy * bx, det = ax * px + ay * py + az * pz;
        if (det > -1e-10 && det < 1e-10) continue;
        const inv = 1 / det, sx = ox - tri[q], sy = oy - tri[q + 1], sz = oz - tri[q + 2], u = (sx * px + sy * py + sz * pz) * inv; if (u < 0 || u > 1) continue;
        const rx = sy * az - sz * ay, ry = sz * ax - sx * az, rz = sx * ay - sy * ax, v = (dx * rx + dy * ry + dz * rz) * inv; if (v < 0 || u + v > 1) continue;
        const t = (bx * rx + by * ry + bz * rz) * inv;
        if (t > 1e-4 && t < best) { best = t; hit.i = i; hit.u = u; hit.v = v; hit.back = det < 0; if (any) return true; }
      }
    }
    hit.t = best;
    return hit.i >= 0;
  };
  const l = Math.hypot(62, 50, 21), sun = [62 / l, 50 / l, 21 / l], light = [0, 0, 0];
  /** Light from outside: sky above, trees around, grass below */
  const outside = (ox, oy, oz, x, y, z) => {
    light[0] = light[1] = light[2] = 0;
    const w = (HALF[0] + 0.1 - ox) / x, up1 = (TOP + 0.1 - oy) / y, h = oy + y * w, side = oz + z * w, sx = ox + x * up1, sz = oz + z * up1;
    const window = x > 0 && (w < 0 || (h < SILL + 0.1 && h > -0.1 && Math.abs(side) < HALF[1])), roof = y > 0 && SKYLIGHTS.some(([a, c]) => Math.abs(sx - (-HALF[0] + (a + 0.5) * 1.8)) < 0.7 && Math.abs(sz - (-HALF[1] + ((c + 0.5) * 13) / 7)) < 0.7);
    if (!window && !roof) return;
    if (y < 0) { light[0] = 1.25; light[1] = 1.45; light[2] = 0.75; return; }
    const trees = Math.min(1, Math.max(0, (0.42 + 0.1 * Math.sin(Math.atan2(z, x) * 11) - y) / 0.12)) * (x > 0.1 ? 1 : 0), up = Math.min(1, y * 1.4);
    light[0] = trees * 1.5 + (1 - trees) * (4.6 - 1.6 * up); light[1] = trees * 1.5 + (1 - trees) * (4.9 - 1.1 * up); light[2] = trees * 0.7 + (1 - trees) * (5.2 - 0.5 * up);
  };
  let seed = 1; const random = () => { seed = (seed + 0x6d2b79f5) | 0; let x = Math.imul(seed ^ (seed >>> 15), 1 | seed); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
  // Triangles of the lamps are aimed at directly, that needs far fewer rays
  const lamps = []; for (let i = 0; i < corner.length / 3; i++) if (glow[corner[i * 3] * 3] > 3) lamps.push(i);
  const lamp = (ox, oy, oz, nx, ny, nz) => {
    const i = lamps[Math.floor(random() * lamps.length)], q = i * 9; let u = random(), v = random(); if (u + v > 1) { u = 1 - u; v = 1 - v; }
    const x = tri[q] + tri[q + 3] * u + tri[q + 6] * v - ox, y = tri[q + 1] + tri[q + 4] * u + tri[q + 7] * v - oy, z = tri[q + 2] + tri[q + 5] * u + tri[q + 8] * v - oz, d2 = x * x + y * y + z * z, d = Math.sqrt(d2), facing = (nx * x + ny * y + nz * z) / d;
    if (facing <= 0 || y <= 0) return 0;
    if (trace(ox, oy, oz, x / d, y / d, z / d, false) && hit.i !== i && hit.t < d * 0.999) return 0;
    const ax = tri[q + 4] * tri[q + 8] - tri[q + 5] * tri[q + 7], ay = tri[q + 5] * tri[q + 6] - tri[q + 3] * tri[q + 8], az = tri[q + 3] * tri[q + 7] - tri[q + 4] * tri[q + 6];
    return (facing * (y / d) * (Math.hypot(ax, ay, az) / 2) * lamps.length) / (d2 * Math.PI);
  };
  const lampColor = lamps.length ? [0, 1, 2].map((k) => glow[corner[lamps[0] * 3] * 3 + k]) : [0, 0, 0];
  const CHUNK = 256, heard = [0, 0, 0];
  for (;;) {
    const from = Atomics.add(next, 0, CHUNK); if (from >= count) break;
    for (let place = from; place < Math.min(count, from + CHUNK); place++) {
      const rays = place < first ? most : most >> 1; // the pictures are smoothed more
      seed = place * 7919 + 17; const shiftA = random(), shiftB = random(); let r = 0, g = 0, b = 0, inside = 0;
      for (let s = 0; s < rays; s++) {
        let ox = places[place * 6], oy = places[place * 6 + 1], oz = places[place * 6 + 2], nx = places[place * 6 + 3], ny = places[place * 6 + 4], nz = places[place * 6 + 5], fr = 1, fg = 1, fb = 1;
        for (let bounce = 0; bounce < 5; bounce++) {
          const e = lamp(ox, oy, oz, nx, ny, nz); if (e) { r += fr * e * lampColor[0]; g += fg * e * lampColor[1]; b += fb * e * lampColor[2]; }
          // The first direction is spread evenly, later ones are random
          const a = bounce ? random() : (s * 0.7548776662466927 + shiftA) % 1, c = bounce ? random() : (s * 0.5698402909980532 + shiftB) % 1, ring = Math.sqrt(a), turn = c * Math.PI * 2, lx = ring * Math.cos(turn), ly = ring * Math.sin(turn), lz = Math.sqrt(1 - a);
          const sign = nz >= 0 ? 1 : -1, q = -1 / (sign + nz), w = nx * ny * q;
          const dx = lx * (1 + sign * nx * nx * q) + ly * w + lz * nx, dy = lx * sign * w + ly * (sign + ny * ny * q) + lz * ny, dz = -lx * sign * nx - ly * ny + lz * nz;
          if (!trace(ox, oy, oz, dx, dy, dz, false)) { outside(ox, oy, oz, dx, dy, dz); r += fr * light[0]; g += fg * light[1]; b += fb * light[2]; break; }
          if (!bounce && (hit.t < 0.012 || (hit.back && hit.t < 0.4))) inside++;
          const t = hit.i * 3, i0 = corner[t] * 3, i1 = corner[t + 1] * 3, i2 = corner[t + 2] * 3, u = hit.u, v = hit.v, o = 1 - u - v, far = hit.t;
          const mix = (list, k) => list[i0 + k] * o + list[i1 + k] * u + list[i2 + k] * v;
          if (look) { // what is known here: all the light but the sun
            if (corner[t] < furniture) { const a = which[corner[t]] * 3, b = which[corner[t + 1]] * 3, c = which[corner[t + 2]] * 3; for (let k = 0; k < 3; k++) heard[k] = known[a + k] * o + known[b + k] * u + known[c + k] * v; }
            else { const s = shell[(corner[t] - furniture) >> 2], qx = ox + dx * far - s.o[0], qy = oy + dy * far - s.o[1], qz = oz + dz * far - s.o[2], part = (d) => (qx * d[0] + qy * d[1] + qz * d[2]) / (d[0] * d[0] + d[1] * d[1] + d[2] * d[2]), x = Math.min(s.w - 1, Math.max(0, Math.round(part(s.u) * (s.w - 1)))), y = Math.min(s.h - 1, Math.max(0, Math.round(part(s.v) * (s.h - 1)))), a = (s.at + y * s.w + x) * 3; for (let k = 0; k < 3; k++) heard[k] = known[a + k]; }
            r += (mix(albedo, 0) * heard[0]) / Math.PI; g += (mix(albedo, 1) * heard[1]) / Math.PI; b += (mix(albedo, 2) * heard[2]) / Math.PI;
          }
          if (glow[i0] <= 3) { r += fr * mix(glow, 0); g += fg * mix(glow, 1); b += fb * mix(glow, 2); }
          fr *= mix(albedo, 0); fg *= mix(albedo, 1); fb *= mix(albedo, 2);
          nx = mix(normal, 0); ny = mix(normal, 1); nz = mix(normal, 2); const m = Math.hypot(nx, ny, nz) || 1, flip = nx * dx + ny * dy + nz * dz > 0 ? -1 / m : 1 / m; nx *= flip; ny *= flip; nz *= flip;
          ox += dx * far + nx * 0.002; oy += dy * far + ny * 0.002; oz += dz * far + nz * 0.002;
          const facing = nx * sun[0] + ny * sun[1] + nz * sun[2];
          if (facing > 0 && !trace(ox, oy, oz, sun[0], sun[1], sun[2], true)) { const e = (facing * SUN_POWER) / Math.PI; r += fr * e * SUN_COLOR[0]; g += fg * e * SUN_COLOR[1]; b += fb * e * SUN_COLOR[2]; }
          if (look) break;
          const go = Math.max(fr, fg, fb); if (bounce > 1) { if (random() > go) break; fr /= go; fg /= go; fb /= go; }
        }
      }
      buried[place] = inside > rays * 0.45 ? 1 : 0;
      result[place * 3] = (r / rays) * Math.PI; result[place * 3 + 1] = (g / rays) * Math.PI; result[place * 3 + 2] = (b / rays) * Math.PI;
    }
  }
  parentPort.close();
}
