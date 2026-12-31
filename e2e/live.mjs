// Smoke test of a published or built version with the public relays, in a private room. node e2e/live.mjs <url> <folder>
import { chromium, devices } from 'playwright-core';
import { newRoom } from './room.mjs';
import { STATISTICS } from '../relays.mjs';
const [url, out] = process.argv.slice(2), room = newRoom(), errors = [], began = Math.floor(Date.now() / 1000);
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
  await page.click('#panel .row button.primary'); // the film
  return page;
};
let failed = false;
const check = (name, ok, extra = '') => { console.log(ok ? '✓' : '✗', name, extra); failed ||= !ok; };
const { defaultBrowserType: _, ...phone } = devices['Pixel 7'];
const t = Date.now(), [a, b] = await Promise.all([open(browsers[0], 'desktop', { locale: 'de-DE', viewport: { width: 1200, height: 750 } }), open(browsers[1], 'phone', { ...phone, locale: 'en-US' })]);
const met = (p) => p.waitForFunction(() => /^2 online$/.test(document.querySelector('#online').textContent), null, { timeout: 45000 }).then(() => true, () => false);
check('Players meet through public relays', (await met(a)) && (await met(b)), `${((Date.now() - t) / 1000).toFixed(1)} s`);
// Both start at the same place, so the video chat starts by itself.
const video = (p) => p.waitForFunction(() => { const v = document.querySelector('.tile:not(.own) video'); return v?.videoWidth > 0 && v.currentTime > 0.5; }, null, { timeout: 25000 }).then(() => true, () => false);
check('Video chat', (await video(a)) && (await video(b)));
await b.screenshot({ path: `${out}/phone-call.png` }); await b.click('#call-end');
await b.waitForTimeout(500); await b.screenshot({ path: `${out}/phone.png` });
await a.waitForTimeout(500); await a.screenshot({ path: `${out}/desktop.png` });
await a.click('#menu button:nth-child(2)'); await a.click('.modes button:nth-child(5)'); await a.waitForTimeout(3500);
await a.keyboard.down('KeyW'); await a.waitForTimeout(2600); await a.keyboard.up('KeyW');
await a.screenshot({ path: `${out}/walk.png` });
if (process.argv[4] === 'score') await score(); // sends a real result to the public leaderboard and deletes it again
/** Relays that still have an entry with a score sent during this test */
async function entries() {
  const month = new Date().toISOString().slice(0, 7), found = await Promise.all(STATISTICS.map((url) => new Promise((done) => {
    const socket = new WebSocket(url), hits = [], end = (note) => { clearTimeout(limit); socket.close(); done(hits.length ? url : note ?? ''); }, limit = setTimeout(() => end(`(${url} silent)`), 8000);
    socket.onerror = () => end(`(${url} unreachable)`);
    socket.onopen = () => socket.send(JSON.stringify(['REQ', 'x', { kinds: [30711], '#d': [`gisw-open-world:grund-math:${month}`], since: began }]));
    socket.onmessage = ({ data }) => { const m = JSON.parse(data); if (m[0] === 'EVENT' && m[2].content.includes('"points"')) hits.push(m[2]); if (m[0] === 'EOSE') end(); };
  })));
  return found.filter(Boolean);
}
async function score() {
  await a.click('#menu button:nth-child(2)'); await a.click('.modes button:nth-child(3)'); await a.waitForTimeout(3500);
  const at = () => a.evaluate(() => { const p = document.querySelector('#prompt'); return !p.hidden && /Mathe/.test(p.textContent); });
  const step = async (key, ms) => { await a.keyboard.down(key); await a.waitForTimeout(ms); await a.keyboard.up(key); await a.waitForTimeout(80); };
  await a.mouse.move(700, 400); await a.mouse.down(); await a.mouse.move(438, 400, { steps: 8 }); await a.mouse.up(); // look west
  for (let i = 0; i < 24 && !(await at()); i++) await step('KeyW', 130);
  const there = await at();
  check('Walking to the maths game', there);
  if (!there) return;
  await a.keyboard.press('KeyE'); await a.click('.modes .primary'); await a.waitForSelector('.question span');
  for (const until = Date.now() + 6000; Date.now() < until; await a.waitForTimeout(400)) await a.evaluate(() => {
    const m = /^(\d+) (.) (\d+)$/.exec(document.querySelector('.question span')?.textContent ?? '');
    if (!m || document.querySelector('.answers .right')) return;
    const [x, y] = [Number(m[1]), Number(m[3])], v = { '+': x + y, '−': x - y, '·': x * y, ':': x / y }[m[2]];
    [...document.querySelectorAll('.answers button')].find((q) => q.textContent === String(v))?.click();
  });
  const me = await a.textContent('#me'), row = (p, sel) => p.waitForFunction((id) => [...document.querySelectorAll('.ranks li')].some((li) => li.textContent.includes(id)), me.slice(-5), { timeout: sel }).then(() => true, () => false);
  await a.waitForSelector('#panel h3', { timeout: 75000 });
  check('The result is on the public leaderboard', await row(a, 20000), await a.evaluate(() => [...document.querySelectorAll('.ranks')].map((r) => r.innerText.replace(/\n/g, ' ')).join(' | ')));
  await a.screenshot({ path: `${out}/leaderboard.png` });
  await a.keyboard.press('Escape'); await a.click('#menu button:nth-child(4)'); await a.click('#panel .danger');
  await a.waitForSelector('#start-board button.primary');
  const left = await entries();
  check('Consent is withdrawn and no relay shows the entry', left.length === 0, left.join(' '));
}
console.log(errors.length ? `Console:\n${[...new Set(errors)].join('\n')}` : 'No errors in the console');
await Promise.all(browsers.map((x) => x.close()));
process.exit(failed ? 1 : 0);
