// Makes the videos that show how the exercises of the gym are done: a child of the game, picture by picture, so that every run gives the same film
// and the end fits the beginning. Needs Google Chrome and ffmpeg.
// node film/exercises.mjs <folder for the single pictures> [squat,jack,knee,arms] [url of a running dev server]   →  public/video/exercise-*.mp4 and .jpg
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';

const [DIR, ONLY = 'squat,jack,knee,arms', RUNNING] = process.argv.slice(2), PORT = 5193, URL = RUNNING ?? `http://localhost:${PORT}`, OUT = 'public/video', SIZE = 640;
if (!DIR) throw new Error('node film/exercises.mjs <folder> [squat,jack,knee,arms] [url]');
const server = RUNNING ? null : spawn('node_modules/.bin/vite', ['--port', String(PORT), '--strictPort'], { env: { ...process.env, VITE_RELAYS: 'ws://localhost:1' }, stdio: 'pipe' });
let failed = false, browser;
try {
  if (server) await new Promise((ok, no) => { server.stdout.on('data', (d) => String(d).includes('Local') && ok()); server.stderr.on('data', (d) => console.log(String(d))); server.on('exit', () => no(new Error('vite'))); });
  browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=vulkan', '--enable-features=Vulkan', '--ignore-gpu-blocklist'] });
  for (const exercise of ONLY.split(',')) {
    const folder = `${DIR}/${exercise}`; rmSync(folder, { recursive: true, force: true }); mkdirSync(folder, { recursive: true });
    const page = await browser.newPage({ viewport: { width: SIZE, height: SIZE } });
    page.on('pageerror', (e) => { failed = true; console.log(e.stack); });
    await page.goto(`${URL}/film/studio.html`); await page.waitForFunction(() => globalThis.ready, null, { timeout: 60000 });
    const { frames, best } = await page.evaluate((e) => prepare(e), exercise), file = (i) => `${folder}/${String(i).padStart(4, '0')}.png`;
    // One more than needed: it has to look like the first one.
    for (let i = 0; i <= frames; i++) writeFileSync(file(i), Buffer.from(await page.evaluate((i) => shoot(i), i), 'base64'));
    await page.close();
    const fps = 30, target = `${OUT}/exercise-${exercise}`, scale = `scale=${SIZE}:${SIZE}:flags=lanczos:out_color_matrix=bt709:out_range=tv,format=yuv420p`;
    const seam = readFileSync(file(0)).equals(readFileSync(file(frames))) ? 'identical' : `${/average:(\S+)/.exec(spawnSync('ffmpeg', ['-i', file(0), '-i', file(frames), '-lavfi', 'psnr', '-f', 'null', '-'], { encoding: 'utf8' }).stderr)?.[1]} dB`;
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(fps), '-i', `${folder}/%04d.png`, '-frames:v', String(frames), '-vf', scale, '-an', '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'veryslow', '-crf', '23',
      '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', `${target}.mp4`]);
    // The picture before the start shows the turning point.
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', file(best), '-vf', `scale=${SIZE}:${SIZE}:flags=lanczos`, '-q:v', '5', `${target}.jpg`]);
    console.log(`${target}.mp4  ${(frames / fps).toFixed(1)} s  ${Math.round(statSync(`${target}.mp4`).size / 1024)} KB, picture ${Math.round(statSync(`${target}.jpg`).size / 1024)} KB, seam ${seam}`);
  }
} catch (error) { failed = true; console.log(error); }
await browser?.close();
server?.kill();
process.exit(failed ? 1 : 0);
