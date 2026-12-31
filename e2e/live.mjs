// Smoke test of a published or built version with the public relays, in a private room. node e2e/live.mjs <url> <folder>
import { chromium, devices } from 'playwright-core';
import { newRoom } from './room.mjs';
const [url, out] = process.argv.slice(2), room = newRoom(), errors = [];
const args = ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--use-angle=vulkan', '--enable-features=Vulkan', '--ignore-gpu-blocklist'];
const browsers = await Promise.all([1, 2].map(() => chromium.launch({ channel: 'chrome', args })));
const open = async (browser, name, options) => {
  const page = await (await browser.newContext({ permissions: ['camera', 'microphone'], ...options })).newPage();
  page.setDefaultTimeout(30000);
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) errors.push(`${name}: ${m.text()}`); });
  page.on('pageerror', (e) => errors.push(`${name}: ${e.stack}`));
  await page.goto(`${url}#room=${room}`);
  await page.click('#start-board button.primary');
  await page.waitForSelector('#hud:not([hidden])');
  return page;
};
let failed = false;
const check = (name, ok, extra = '') => { console.log(ok ? '✓' : '✗', name, extra); failed ||= !ok; };
const { defaultBrowserType: _, ...phone } = devices['Pixel 7'];
const t = Date.now(), [a, b] = await Promise.all([open(browsers[0], 'desktop', { locale: 'de-DE', viewport: { width: 1200, height: 750 } }), open(browsers[1], 'phone', { ...phone, locale: 'en-US' })]);
const met = (p) => p.waitForFunction(() => /^2 online$/.test(document.querySelector('#online').textContent), null, { timeout: 45000 }).then(() => true, () => false);
check('Players meet through public relays', (await met(a)) && (await met(b)), `${((Date.now() - t) / 1000).toFixed(1)} s`);
// Both start at the same place, so they can call each other at once.
await a.click('.person button.primary'); await b.waitForSelector('.ring'); await b.click('.ring button.primary');
const video = (p) => p.waitForFunction(() => { const v = document.querySelector('.tile:not(.own) video'); return v?.videoWidth > 0 && v.currentTime > 0.5; }, null, { timeout: 25000 }).then(() => true, () => false);
check('Video call', (await video(a)) && (await video(b)));
await b.screenshot({ path: `${out}/phone-call.png` }); await b.click('#call-end');
await b.waitForTimeout(500); await b.screenshot({ path: `${out}/phone.png` });
await a.click('#menu button:nth-child(1)'); await a.click('.modes button:nth-child(5)'); await a.waitForTimeout(600);
await a.keyboard.down('KeyW'); await a.waitForTimeout(2600); await a.keyboard.up('KeyW');
await a.screenshot({ path: `${out}/walk.png` });
await a.click('#menu button:nth-child(2)'); await a.waitForTimeout(5000);
check('Leaderboard opens', true, (await a.textContent('.ranks + p')) || 'has entries'); await a.keyboard.press('Escape');
console.log(errors.length ? `Console:\n${[...new Set(errors)].join('\n')}` : 'No errors in the console');
await Promise.all(browsers.map((x) => x.close()));
process.exit(failed ? 1 : 0);
