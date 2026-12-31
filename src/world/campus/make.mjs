// Prepares the ground of the campus: the shape of the land and the surfaces that ground.ts mixes. Run in the project folder:
//   node src/world/campus/make.mjs relief    USGS 3D Elevation Program (public domain) -> public/assets/campus/relief.bin
//   node src/world/campus/make.mjs surfaces  Poly Haven (CC0) -> public/assets/campus/ground-<name>.webp, left half colour, right half normals
//   node src/world/campus/make.mjs trees <dev server>   takes pictures of the 3D trees for the distance -> far-trees.webp
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

const dir = 'public/assets/campus', LAT = 39.0105, LON = -77.1769, R = 6378137, RAD = Math.PI / 180;
const credit = (name, text) => { const file = `${dir}/credits.json`, all = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {}; all[name] = text; writeFileSync(file, `${JSON.stringify(all, null, 1)}\n`); };

async function heights(x0, z0, cols, rows, step) {
  // One sample more than needed on each side, so that sample centres lie on whole steps
  const k = 1 / Math.cos(LAT * RAD), cx = LON * RAD * R, cy = R * Math.log(Math.tan(Math.PI / 4 + (LAT * RAD) / 2)), h = step / 2;
  const box = [cx + (x0 - h) * k, cy - (z0 - h + rows * step) * k, cx + (x0 - h + cols * step) * k, cy - (z0 - h) * k];
  const url = `https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer/exportImage?bboxSR=102100&imageSR=102100&format=tiff&pixelType=F32&interpolation=RSP_BilinearInterpolation&f=image&bbox=${box}&size=${cols},${rows}`;
  let reply;
  for (let i = 0; i < 6; i++) { reply = await fetch(url); if (reply.ok) break; await new Promise((ok) => setTimeout(ok, 3000)); } // the server is often busy
  if (!reply.ok) throw new Error(`${reply.status} ${url}`);
  const { data, info } = await sharp(Buffer.from(await reply.arrayBuffer())).raw({ depth: 'float' }).toBuffer({ resolveWithObject: true });
  const all = new Float32Array(data.buffer, data.byteOffset, data.length / 4), out = new Int16Array(cols * rows);
  for (let i = 0; i < out.length; i++) out[i] = Math.round((all[i * info.channels] - 81.5) * 100); // centimetres above the entrance
  return out;
}

const [what, site] = process.argv.slice(2);
if (what === 'relief') {
  const near = await heights(-208, -192, 169, 153, 2), far = await heights(-640, -640, 81, 81, 16);
  writeFileSync(`${dir}/relief.bin`, Buffer.concat([near, far].map((a) => Buffer.from(a.buffer))));
  credit('relief', 'Heights of the land: U.S. Geological Survey, 3D Elevation Program, public domain (work of the U.S. government), https://www.usgs.gov/3d-elevation-program');
} else if (what === 'surfaces') {
  const linear = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }, srgb = (v) => 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.min(1, v) ** (1 / 2.4) - 0.055);
  for (const [name, id] of Object.entries({ grass: 'leafy_grass', grain: 'asphalt_04', pavers: 'herringbone_pavement', chips: 'wood_chip_path', leaves: 'leaves_forest_ground' })) {
    const files = await (await fetch(`https://api.polyhaven.com/files/${id}`)).json(), info = await (await fetch(`https://api.polyhaven.com/info/${id}`)).json();
    const pixels = async (key) => sharp(Buffer.from(await (await fetch(files[key]['1k'].jpg.url)).arrayBuffer())).resize(512, 512).removeAlpha().raw().toBuffer();
    const color = await pixels('Diffuse'), normal = await pixels('nor_gl'), mean = [0, 0, 0];
    for (let i = 0; i < color.length; i++) mean[i % 3] += linear(color[i]) / (512 * 512);
    // The average becomes 0.2 in every channel: ground.ts multiplies it with the colour of the place.
    const out = Buffer.alloc(1024 * 512 * 3);
    for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) for (let c = 0; c < 3; c++) {
      out[(y * 1024 + x) * 3 + c] = srgb((linear(color[(y * 512 + x) * 3 + c]) / mean[c]) * 0.2);
      out[(y * 1024 + x + 512) * 3 + c] = normal[(y * 512 + x) * 3 + c];
    }
    await sharp(out, { raw: { width: 1024, height: 512, channels: 3 } }).webp({ quality: 80 }).toFile(`${dir}/ground-${name}.webp`);
    credit(`ground-${name}`, `${info.name} by ${Object.keys(info.authors).join(', ')}, CC0, https://polyhaven.com/a/${id}`);
    console.log(name, mean.map((v) => v.toFixed(3)).join(' '), 'size in mm', info.dimensions?.join(' x '));
  }
} else if (what === 'trees') {
  const { chromium } = await import('playwright-core');
  const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=vulkan', '--enable-features=Vulkan', '--ignore-gpu-blocklist'] }), page = await browser.newPage();
  await page.goto(site);
  const data = await page.evaluate(async () => (await import('/src/world/campus/trees.ts')).photograph());
  await browser.close();
  await sharp(Buffer.from(data.split(',')[1], 'base64')).webp({ quality: 82, alphaQuality: 90 }).toFile(`${dir}/far-trees.webp`);
  credit('far-trees', 'Pictures of the trees that src/world/campus/trees.ts builds');
} else console.log('relief | surfaces | trees <address of the dev server>');
