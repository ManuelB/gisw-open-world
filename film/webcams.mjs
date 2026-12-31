// Stand-ins for the webcams in the film: the players' own characters, so that no real person can be seen.
// Dev server with VITE_RELAYS=ws://localhost:1 on <url>:  node film/webcams.mjs <url> <folder> [abcs]   →  <folder>/cam-<a|b|c|s>.mjpeg
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { CAST } from './cast.mjs';

const [url, DIR] = process.argv.slice(2), SECONDS = 9;
const CAMS = {
  a: { look: CAST.a, zone: 'kiga', at: [1000 - 1.5, 1.2], wave: 1.5, joy: 5 },
  b: { look: CAST.b, zone: 'grund', at: [1100 - 2, 1], wave: 3.2, joy: 6.2 },
  c: { look: CAST.c, zone: 'aula', at: [1400 + 1, 1.5], wave: 4.6, joy: 0.8 },
  s: { look: CAST.a, zone: 'gym', at: [1303, 2], squat: true },
};
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=vulkan', '--enable-features=Vulkan', '--ignore-gpu-blocklist', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });
await Promise.all(Object.entries(CAMS).filter(([cam]) => !process.argv[4] || process.argv[4].includes(cam)).map(async ([cam, { look, zone, at: [x, z], wave, joy, squat }]) => {
  const context = await browser.newContext({ viewport: { width: 640, height: 480 } }), page = await context.newPage();
  page.on('pageerror', (e) => console.log(cam, e.message));
  await context.addInitScript(() => { localStorage.setItem('gisw-open-world:film', 'offered'); localStorage.setItem('gisw-open-world:videos', 'off'); });
  await page.goto(url); await page.waitForSelector('#start-board input', { timeout: 60000 });
  await page.evaluate(async (look) => { const { pack } = await import('/src/avatar/looks.ts'); localStorage.setItem('gisw-open-world:look', JSON.stringify(pack(look))); }, look);
  await page.reload(); await page.waitForSelector('#start-board input'); await page.click('#start-board button.primary'); await page.waitForSelector('#hud:not([hidden])');
  await page.evaluate((zone) => game.travel(zone), zone);
  await page.addStyleTag({ content: '#hud, #toasts { opacity: 0 }' });
  await page.evaluate(({ x, z, squat, wave, joy }) => {
    const start = performance.now(), { me } = game;
    const tick = () => {
      const t = (performance.now() - start) / 1000, sway = Math.sin(t * 0.7) * 0.06;
      Object.assign(me, { x, z, yaw: squat ? 0 : sway * 3 });
      const y = me.y ?? 0;
      game.eye = squat ? { from: [x, y + 1.05, z + 2.05], to: [x, y + 0.72, z], me: true } : { from: [x + sway, y + 1.3, z + 1.15], to: [x, y + 1.22, z], me: true };
      if (squat) { me.anim = 1; me.phase = (1 - Math.cos((t * 2 * Math.PI) / 2.25)) / 2; }
      if (wave && Math.abs((t % 9) - wave) < 0.05) me.waveUntil = performance.now() + 1500;
      if (joy && Math.abs((t % 9) - joy) < 0.05) me.cheerUntil = performance.now() + 1300;
      requestAnimationFrame(tick);
    };
    tick();
  }, { x, z, squat, wave, joy });
  await page.waitForTimeout(1500);
  const folder = `${DIR}/cam-${cam}`; rmSync(folder, { recursive: true, force: true }); mkdirSync(folder, { recursive: true });
  const cdp = await context.newCDPSession(page), frames = [];
  cdp.on('Page.screencastFrame', ({ data, metadata, sessionId }) => { frames.push([metadata.timestamp, data]); void cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {}); });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 90 });
  await page.waitForTimeout(SECONDS * 1000);
  await cdp.send('Page.stopScreencast');
  frames.forEach(([, d], i) => writeFileSync(`${folder}/${String(i).padStart(4, '0')}.jpg`, Buffer.from(d, 'base64')));
  writeFileSync(`${folder}/list.txt`, `ffconcat version 1.0\n${frames.slice(0, -1).map(([t], i) => `file '${String(i).padStart(4, '0')}.jpg'\nduration ${(frames[i + 1][0] - t).toFixed(4)}`).join('\n')}\n`);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', `${folder}/list.txt`, '-vf', 'fps=30,scale=640:480', '-c:v', 'mjpeg', '-q:v', '5', `${DIR}/cam-${cam}.mjpeg`]);
  rmSync(folder, { recursive: true });
  console.log(`cam-${cam}: ${frames.length} pictures`);
}));
await browser.close();
