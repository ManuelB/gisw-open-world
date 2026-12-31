// Fetches CC0 assets from Poly Haven and makes them small enough for the browser.
//   node scripts/assets.mjs model   <id> [--as name] [--tris 6000] [--tex 512] [--zone kiga]
//   node scripts/assets.mjs texture <id> [--size 1024] [--zone shared]
//   node scripts/assets.mjs hdri    <id> [--width 512]        (light and reflections only, too coarse for a visible sky)
//   node scripts/assets.mjs file    <file.glb> --as name --credit "Author, CC0, https://…" [--tris …] [--tex …] [--zone …]
//   node scripts/assets.mjs list    <models|textures|hdris> [search words]
// Result: public/assets/<zone>/<name>.glb, public/assets/<zone>/<name>-{color,normal,arm}.webp, public/assets/env/<id>.hdr
// Every asset gets a line in public/assets/<zone>/credits.json.
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, flatten, join, meshopt, prune, simplify, textureCompress, weld } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';
import { FloatType } from 'three';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';

const [kind, id, ...rest] = process.argv.slice(2);
const option = (name, fallback) => { const i = rest.indexOf(`--${name}`); return i < 0 ? fallback : rest[i + 1]; };
const get = async (url) => { const r = await fetch(url, { headers: { 'User-Agent': 'asset-fetch/1.0' } }); if (!r.ok) throw new Error(`${r.status} ${url}`); return r; };
const zone = option('zone', kind === 'hdri' ? 'env' : 'shared'), name = option('as', id?.toLowerCase()), dir = `public/assets/${zone}`;
const credit = (what) => {
  mkdirSync(dir, { recursive: true });
  const file = `${dir}/credits.json`, all = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
  all[name] = what;
  writeFileSync(file, `${JSON.stringify(all, null, 1)}\n`);
};
const kb = (file) => `${Math.round(statSync(file).size / 1024)} kB`;

async function shrink(document) {
  await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
  const count = () => document.getRoot().listMeshes().flatMap((m) => m.listPrimitives()).reduce((n, p) => n + (p.getIndices()?.getCount() ?? p.getAttribute('POSITION').getCount()) / 3, 0);
  const before = count(), tris = Number(option('tris', 8000)), size = Number(option('tex', 512));
  const skinned = document.getRoot().listSkins().length > 0;
  await document.transform(dedup(), ...(skinned ? [] : [flatten(), join()]), weld());
  if (before > tris) await document.transform(simplify({ simplifier: MeshoptSimplifier, ratio: tris / before, error: Number(option('error', 0.02)) }));
  await document.transform(prune(), textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [size, size], quality: 82 }), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
  return `${Math.round(before)} -> ${Math.round(count())} triangles`;
}
const io = async () => { await MeshoptDecoder.ready; await MeshoptEncoder.ready; return new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder }); };

/** Averages blocks of pixels and writes them as a plain Radiance picture */
function smaller(buffer, width) {
  const { data, width: w, height: h } = new HDRLoader().setDataType(FloatType).parse(buffer), k = w / width, height = h / k, out = Buffer.alloc(width * height * 4);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const sum = [0, 0, 0];
    for (let v = 0; v < k; v++) for (let u = 0; u < k; u++) for (let c = 0; c < 3; c++) sum[c] += data[((y * k + v) * w + x * k + u) * 4 + c] / (k * k);
    const most = Math.max(...sum), e = most < 1e-32 ? 0 : Math.ceil(Math.log2(most) + 1e-9);
    if (e) sum.forEach((v, c) => { out[(y * width + x) * 4 + c] = Math.min(255, (v / 2 ** e) * 256); });
    out[(y * width + x) * 4 + 3] = e ? e + 128 : 0;
  }
  return Buffer.concat([Buffer.from(`#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y ${height} +X ${width}\n`), out]);
}

if (kind === 'list') {
  const words = [...rest].map((w) => w.toLowerCase()), all = await (await get(`https://api.polyhaven.com/assets?t=${id}`)).json();
  for (const [key, a] of Object.entries(all)) if (words.every((w) => `${key} ${a.name} ${a.tags} ${a.categories}`.toLowerCase().includes(w))) console.log(key, '|', a.name, '|', a.tags.slice(0, 8).join(','));
} else if (kind === 'model') {
  const files = await (await get(`https://api.polyhaven.com/files/${id}`)).json(), info = await (await get(`https://api.polyhaven.com/info/${id}`)).json();
  const source = files.gltf['1k'].gltf, resources = {}, json = await (await get(source.url)).json();
  await Promise.all(Object.entries(source.include).map(async ([path, f]) => { resources[path] = new Uint8Array(await (await get(f.url)).arrayBuffer()); }));
  const reader = await io(), document = await reader.readJSON({ json, resources }), change = await shrink(document), out = `${dir}/${name}.glb`;
  credit(`${info.name} by ${Object.keys(info.authors).join(', ')}, CC0, https://polyhaven.com/a/${id}`);
  await reader.write(out, document);
  console.log(out, kb(out), change, 'dimensions in mm:', info.dimensions?.map(Math.round).join(' x '));
} else if (kind === 'file') {
  if (!option('credit')) throw new Error('--credit is missing: author, licence, link');
  const reader = await io(), document = await reader.read(id), change = await shrink(document), out = `${dir}/${name}.glb`;
  credit(option('credit'));
  await reader.write(out, document);
  console.log(out, kb(out), change, 'animations:', document.getRoot().listAnimations().map((a) => a.getName()).join(', '));
} else if (kind === 'texture') {
  const files = await (await get(`https://api.polyhaven.com/files/${id}`)).json(), info = await (await get(`https://api.polyhaven.com/info/${id}`)).json(), size = Number(option('size', 1024));
  mkdirSync(dir, { recursive: true });
  const map = async (key, suffix, quality) => {
    const f = files[key]?.[size > 1024 ? '2k' : '1k']?.jpg;
    if (!f) return console.log('no', key);
    const out = `${dir}/${name}-${suffix}.webp`;
    await sharp(Buffer.from(await (await get(f.url)).arrayBuffer())).resize(size, size, { fit: 'inside' }).webp({ quality }).toFile(out);
    console.log(out, kb(out));
  };
  await Promise.all([map('Diffuse', 'color', 80), map('nor_gl', 'normal', 82), map('arm', 'arm', 78)]);
  credit(`${info.name} by ${Object.keys(info.authors).join(', ')}, CC0, https://polyhaven.com/a/${id}`);
  console.log('real size in mm:', info.dimensions?.join(' x '));
} else if (kind === 'hdri') {
  const files = await (await get(`https://api.polyhaven.com/files/${id}`)).json(), info = await (await get(`https://api.polyhaven.com/info/${id}`)).json(), out = `${dir}/${name}.hdr`;
  mkdirSync(dir, { recursive: true });
  writeFileSync(out, smaller(await (await get(files.hdri['1k'].hdr.url)).arrayBuffer(), Number(option('width', 512))));
  credit(`${info.name} by ${Object.keys(info.authors).join(', ')}, CC0, https://polyhaven.com/a/${id}`);
  console.log(out, kb(out));
} else console.log(readFileSync(new URL(import.meta.url), 'utf8').split('\nimport')[0]);
