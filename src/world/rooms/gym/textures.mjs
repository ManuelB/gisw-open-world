// Makes the pictures in public/assets/gym out of CC0 material from Poly Haven. Only needed again if one of them should change:
//   node src/world/rooms/gym/textures.mjs
// parquet-color.webp   4.1 x 2.05 m of narrow maple strips along x, repeats in both directions
// parquet-shape.webp   red, green: how the varnish on each strip leans (along, across), blue: gaps
// blocks-*.webp        1.6 x 1.6 m of painted concrete blocks
// trees.webp           edge of the wood behind the sports field, transparent above the trees
import { mkdirSync, statSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

const out = 'public/assets/gym';
mkdirSync(out, { recursive: true });
const fetchImage = async (url) => { const r = await fetch(url, { headers: { 'User-Agent': 'asset-fetch/1.0' } }); if (!r.ok) throw new Error(`${r.status} ${url}`); return Buffer.from(await r.arrayBuffer()); };
const texture = async (id) => sharp(await fetchImage(`https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/${id}/${id}_diff_1k.jpg`)).removeAlpha().resize(1024, 1024).raw().toBuffer();
const save = async (name, data, width, height, channels, quality, resize) => {
  let image = sharp(Buffer.from(data.buffer ?? data), { raw: { width, height, channels } });
  if (resize) image = image.resize(...resize);
  await image.webp({ quality, alphaQuality: 90 }).toFile(`${out}/${name}.webp`);
  console.log(name, Math.round(statSync(`${out}/${name}.webp`).size / 1024), 'kB');
};
let seed = 20261231;
const random = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const byte = (v) => Math.max(0, Math.min(255, Math.round(v)));

// ---- Parquet
{
  const size = 1024, rows = 36, sources = await Promise.all(['okoume_veneer', 'red_oak_veneer', 'oak_veneer_02', 'okoume_veneer'].map(texture));
  const mean = sources.map((s) => { const m = [0, 0, 0]; for (let i = 0; i < s.length; i++) m[i % 3] += s[i]; return m.map((v) => v / (s.length / 3)); });
  const color = new Uint8Array(size * size * 3), shape = new Uint8Array(size * size * 3);
  for (let row = 0; row < rows; row++) {
    const y0 = Math.round((row * size) / rows), y1 = Math.round(((row + 1) * size) / rows), first = Math.floor(random() * size), strips = [];
    for (let at = 0; at < size;) { let length = Math.round((0.28 + random() * 0.95) * 250); if (size - at - length < 70) length = size - at; strips.push([at, length]); at += length; }
    for (const [at, length] of strips) {
      const k = Math.floor(random() * sources.length), from = sources[k], m = mean[k], u0 = Math.floor(random() * 1024), v0 = Math.floor(random() * 1024), contrast = 1.1 + random() * 1.3;
      const dark = random() < 0.08 ? 0.86 : 0.93 + random() * 0.1, warm = (random() - 0.5) * 12, leanX = (random() - 0.5) * 0.5, leanZ = (random() - 0.5) * 1.1;
      for (let i = 0; i < length; i++) for (let y = y0; y < y1; y++) {
        const x = (first + at + i) % size, p = (y * size + x) * 3, v = (y - y0 + 0.5) / (y1 - y0);
        // average over the pixels of the source that fall into this one
        let r = 0, g = 0, b = 0;
        for (let a = 0; a < 4; a++) for (let c = 0; c < 2; c++) { const q = (((v0 + (y - y0) * 2 + c) & 1023) * 1024 + ((u0 + i * 4 + a) & 1023)) * 3; r += from[q]; g += from[q + 1]; b += from[q + 2]; }
        const grain = ((r / 8 - m[0]) + (g / 8 - m[1]) + (b / 8 - m[2])) / 3 * contrast;
        const edge = Math.min(v, 1 - v) * (y1 - y0), end = Math.min(i, length - 1 - i), gap = edge < 1 ? 0.88 : end < 1 ? 0.78 : 1, tone = dark * gap;
        color[p] = byte((218 + grain * 1.0 + warm) * tone); color[p + 1] = byte((164 + grain * 1.1) * tone); color[p + 2] = byte((96 + grain * 1.15 - warm) * tone);
        const cup = (v - 0.5) * 1.5;
        shape[p] = byte(128 + 127 * (leanX + (end < 3 ? 0.3 : 0))); shape[p + 1] = byte(128 + 127 * Math.max(-1, Math.min(1, leanZ * 0.55 + cup * 0.5))); shape[p + 2] = gap < 1 ? 0 : 255;
      }
    }
  }
  await save('parquet-color', color, size, size, 3, 84);
  await save('parquet-shape', shape, size, size, 3, 80, [512, 512]);
}

// ---- Painted concrete blocks, 40 x 20 cm
{
  const size = 1024, height = new Float32Array(size * size), noise = (n) => { const a = new Float32Array(n * n).map(() => random()); return (x, y) => { const fx = (x / size) * n, fy = (y / size) * n, x0 = Math.floor(fx), y0 = Math.floor(fy), u = fx - x0, v = fy - y0, at = (i, j) => a[((y0 + j) % n) * n + ((x0 + i) % n)]; return (at(0, 0) * (1 - u) + at(1, 0) * u) * (1 - v) + (at(0, 1) * (1 - u) + at(1, 1) * u) * v; }; };
  const fine = noise(256), middle = noise(64), wide = noise(8), bw = size / 4, bh = size / 8, tone = new Float32Array(33).map(() => random());
  const joint = (x, y) => { const row = Math.floor(y / bh), sx = (x + (row % 2) * bw / 2) % bw, sy = y % bh; return Math.min(sx, bw - sx, sy, bh - sy); };
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) height[y * size + x] = Math.min(1, joint(x, y) / 6) ** 0.6 * 3 + fine(x, y) * 0.5 + middle(x, y) * 0.5;
  const color = new Uint8Array(size * size * 3), normal = new Uint8Array(size * size * 3), arm = new Uint8Array(size * size * 3);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const p = (y * size + x) * 3, h = (i, j) => height[((y + j + size) % size) * size + ((x + i + size) % size)];
    const nx = (h(-1, 0) - h(1, 0)) * 0.9, ny = (h(0, -1) - h(0, 1)) * 0.9, l = Math.hypot(nx, ny, 1);
    normal[p] = byte(128 + (127 * nx) / l); normal[p + 1] = byte(128 - (127 * ny) / l); normal[p + 2] = byte(128 + 127 / l);
    const row = Math.floor(y / bh), column = Math.floor(((x + (row % 2) * bw / 2) % size) / bw), j = Math.min(1, joint(x, y) / 5), v = (0.92 + tone[row * 4 + column] * 0.05 + wide(x, y) * 0.03) * (0.86 + 0.14 * j);
    color[p] = byte(250 * v); color[p + 1] = byte(248 * v); color[p + 2] = byte(241 * v);
    arm[p] = byte(150 + 105 * j); arm[p + 1] = 165; arm[p + 2] = 0;
  }
  await save('blocks-color', color, size, size, 3, 76, [512, 512]);
  await save('blocks-normal', normal, size, size, 3, 82, [512, 512]);
  await save('blocks-arm', arm, size, size, 3, 70, [256, 256]);
}

// ---- Trees behind the field: half the horizon of a panorama, the blue sky cut away
{
  const width = 4096, height = 640, left = 5440, whole = await fetchImage('https://dl.polyhaven.org/file/ph-assets/HDRIs/extra/Tonemapped%20JPG/autumn_park.jpg');
  const cut = async (x, w) => sharp(whole).extract({ left: x, top: 1440, width: w, height }).removeAlpha().raw().toBuffer(), one = 8192 - left, parts = [await cut(left, one), await cut(0, width - one)];
  const color = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const [data, w, u] = x < one ? [parts[0], one, x] : [parts[1], width - one, x - one], p = (y * w + u) * 3, q = (y * width + x) * 4, [r, g, b] = [data[p], data[p + 1], data[p + 2]];
    // sky: clearly more blue than red, and bright
    const blue = (b - r) / 40 - 0.55, bright = (b - 120) / 50, sky = y > 560 ? 0 : Math.max(0, Math.min(1, blue)) * Math.max(0, Math.min(1, bright));
    // take the blue of the sky out of the leaves in front of it
    const k = Math.min(1, sky * 1.4), least = Math.min(b, (r + g) / 2 + 6);
    color[q] = byte(r * (1 - k) + 190 * k); color[q + 1] = byte(g * (1 - k) + 200 * k); color[q + 2] = byte((sky > 0.02 ? least : b) * (1 - k) + 190 * k);
    color[q + 3] = byte(255 * (1 - sky));
    if (x > 1318 && x < 1386 && y > 335 && y < 470) color[q + 3] = 0; // a mast that does not belong here
  }
  await save('trees', color, width, height, 4, 80, [2048, 320, { fit: 'fill' }]);
}

const by = 'Jenelle van Heerden, CC0, https://polyhaven.com/a/', credits = {
  parquet: `Put together from Okoume Veneer, Red Oak Veneer and Oak Veneer 02 by ${by}okoume_veneer, https://polyhaven.com/a/red_oak_veneer, https://polyhaven.com/a/oak_veneer_02`,
  blocks: 'Calculated by src/world/rooms/gym/textures.mjs, own work',
  trees: 'Part of the panorama Autumn Park by Sergej Majboroda, CC0, https://polyhaven.com/a/autumn_park',
};
const file = `${out}/credits.json`, { readFileSync, existsSync } = await import('node:fs');
writeFileSync(file, `${JSON.stringify({ ...(existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {}), ...credits }, null, 1)}\n`);
