// Pictures and numbers of one place. Needs Google Chrome and a dev server that was started with VITE_RELAYS=ws://localhost:1
// node e2e/shots.mjs <url> <folder> <campus|kiga|grund|ober|gym|aula> "x,z,yaw[,pitch[,distance]]; …" [de|en] [phone]
// x and z count from the middle of the room, as in the code. yaw 3.14 looks north (-z), 0 south, 1.57 east.
// HUD=off hides everything but the world. Free camera: "eye:x,y,z>x,y,z" (from > to), without the player in the way.
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
const [url, out, zone, list, language = 'de', phone] = process.argv.slice(2), OX = { campus: 0, kiga: 1000, grund: 1100, ober: 1200, gym: 1300, aula: 1400 }[zone];
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=vulkan', '--enable-features=Vulkan', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ locale: language === 'de' ? 'de-DE' : 'en-US', ...(phone ? { viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 } : { viewport: { width: 1280, height: 800 } }) });
const quiet = /WebSocket|ERR_CONNECTION_REFUSED|GPU stall|GL Driver Message/;
page.on('pageerror', (e) => console.log(e.stack)); page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !quiet.test(m.text())) console.log(`${m.type()}: ${m.text()}`); });
const loaded = []; let phase = 'start';
page.on('response', async (r) => { if (r.url().includes('/assets/')) { const where = phase; const b = await r.body().catch(() => null); if (b) loaded.push([where, r.url().split('/assets/')[1], b.length]); } });
await page.addInitScript(() => { localStorage.setItem('gisw-open-world:film', 'offered'); localStorage.setItem('gisw-open-world:videos', 'off'); });
await page.goto(url); await page.waitForSelector('#start-board input', { timeout: 60000 }); await page.click('#start-board button.primary'); await page.waitForSelector('#hud:not([hidden])');
if (process.env.HUD === 'off') await page.addStyleTag({ content: '#hud { opacity: 0 }' });
phase = zone;
if (zone !== 'campus') { const t0 = Date.now(); await page.evaluate((z) => game.travel(z), zone); console.log(`room ready after ${Date.now() - t0} ms`); }
await page.waitForTimeout(1500);
let i = 0;
for (const shot of list.split(';').map((s) => s.trim()).filter(Boolean)) {
  await page.evaluate(([shot, ox]) => {
    game.eye = null;
    if (shot.startsWith('eye:')) { const [from, to] = shot.slice(4).split('>').map((p) => p.split(',').map(Number)); game.eye = { from: [from[0] + ox, from[1], from[2]], to: [to[0] + ox, to[1], to[2]] }; return; }
    const [x, z, yaw, pitch = 0.22, distance = ox ? 4 : 5.2] = shot.split(',').map(Number);
    Object.assign(game.me, { x: x + ox, z, yaw }); Object.assign(game.view, { yaw, pitch, distance });
  }, [shot, OX]);
  await page.waitForTimeout(500);
  const n = await page.evaluate(() => new Promise((ok) => { let f = 0; const t0 = performance.now(), tick = () => { f++; performance.now() - t0 < 700 ? requestAnimationFrame(tick) : ok({ fps: Math.round((f * 1000) / (performance.now() - t0)), ...game.renderer().info.render }); }; tick(); }));
  const file = `${out}/${zone}-${i++}.jpg`;
  await page.screenshot({ path: file, type: 'jpeg', quality: 85 });
  console.log(`${file}  [${shot}]  ${n.fps} fps  ${n.calls} draw calls  ${n.triangles} triangles (with shadows)`);
}
for (const p of ['start', zone]) { const files = loaded.filter((l) => l[0] === p); if (files.length) console.log(`${p}: ${files.length} files, ${(files.reduce((s, l) => s + l[2], 0) / 1e6).toFixed(2)} MB; largest: ${files.sort((a, b) => b[2] - a[2]).slice(0, 6).map((l) => `${l[1]} ${Math.round(l[2] / 1024)} kB`).join(', ')}`); }
await browser.close();
