// Pictures of all places. node e2e/shots.mjs <url> <folder>
import { chromium } from 'playwright-core';
const [url, out, only] = process.argv.slice(2);
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=vulkan', '--enable-features=Vulkan', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ locale: 'de-DE', viewport: { width: 1200, height: 750 } });
page.on('pageerror', (e) => console.log(e.stack)); page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) console.log(m.text()); });
await page.goto(url); await page.waitForSelector('#start-board input'); await page.click('#start-board button.primary'); await page.waitForSelector('#hud:not([hidden])');
const views = [['campus', -43, -17, -2.05], ['campus', -30, -5, -2.2], ['campus', -125, -36, -1.2], ['campus', -30, -115, -1.8], ['campus', -28, -50, 0.9], ['campus', 30, -60, 3.3], ['campus', -72, -86, 3.0], ['kiga', 0, 3.2, 3.14], ['kiga', -3, 0, 1.2], ['grund', 0, 3.2, 3.14], ['grund', 0, 0, 1.9], ['ober', 0, 4, 3.14], ['ober', -2, 2.5, 2.2], ['gym', 0, 7, 3.14], ['gym', -8, 2, 1.7]];
let i = 0;
for (const [zone, x, z, yaw] of views.filter((v) => !only || only.split(',').includes(v[0]))) {
  await page.evaluate(([zone, x, z, yaw]) => { if (game.zone.id !== zone) game.travel(zone); return new Promise((ok) => setTimeout(() => { const o = { campus: 0, kiga: 1000, grund: 1100, ober: 1200, gym: 1300 }[zone]; Object.assign(game.me, { x: o + x, z, yaw }); game.view.yaw = yaw; ok(); }, 450)); }, [zone, x, z, yaw]);
  await page.waitForTimeout(350);
  await page.screenshot({ path: `${out}/${zone}-${i++}.jpg`, type: 'jpeg', quality: 80 });
}
console.log(await page.evaluate(() => { const r = game.renderer().info.render; return `calls ${r.calls}, triangles ${r.triangles}`; }), await page.evaluate(() => new Promise((ok) => { let n = 0; const s = performance.now(); const f = () => (performance.now() - s > 2000 ? ok(`${n / 2} fps`) : (n++, requestAnimationFrame(f))); f(); })));
await browser.close();
