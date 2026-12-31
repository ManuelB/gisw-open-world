// Counts repetitions in a video of a real person, through the real camera and model.
// CAMERA=clip.mjpeg VITE server with VITE_RELAYS on <url>:  node e2e/pose.mjs <url> <squat|jack|knee|arms> <screenshot>
import { chromium } from 'playwright-core';
const [url, exercise, shot] = process.argv.slice(2);
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-video-capture=${process.env.CAMERA}`, '--use-angle=vulkan', '--enable-features=Vulkan', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ locale: 'de-DE', viewport: { width: 1100, height: 800 } });
page.setDefaultTimeout(20000);
page.on('pageerror', (e) => console.log(e.stack));
await page.goto(url); await page.click('#start-board button.primary'); await page.waitForSelector('#hud:not([hidden])');
await page.evaluate((e) => { globalThis.spoken = []; const speak = speechSynthesis.speak.bind(speechSynthesis); speechSynthesis.speak = (u) => { spoken.push(u.text); speak(u); }; game.travel('gym'); game.panel.open(`gym-${e}`); }, exercise);
await page.click('#panel .group .primary'); await page.waitForSelector('.modes button:not([disabled])'); await page.click('.modes .primary');
await page.waitForSelector('.camera b');
const start = Date.now(), log = [];
let last = '0';
while (Date.now() - start < 30000) {
  const count = await page.textContent('.camera b').catch(() => last);
  if (count !== last) { log.push(((Date.now() - start) / 1000).toFixed(1)); last = count; if (count === '4' && shot) await page.screenshot({ path: shot }); }
  await page.waitForTimeout(60);
}
const fps = await page.evaluate(() => new Promise((ok) => { let n = 0; const s = performance.now(); const f = () => (performance.now() - s > 2000 ? ok(n / 2) : (n++, requestAnimationFrame(f))); f(); }));
console.log(`${exercise}: ${last} in 30 s, at ${log.join(' ')} | spoken: ${(await page.evaluate(() => spoken)).join(' ')} | ${fps} fps`);
await browser.close();
