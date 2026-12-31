// Records the film that explains the game, in one language (one after the other): several players in real browsers, with a local relay.
// First film/voice.sh <folder>, then: node film/record.mjs <folder> <de|en> [scene,scene]   and   python3 film/cut.py <folder> <de|en>
// <folder>/cam-a.mjpeg … cam-c.mjpeg stand in for the webcams, so that no real person can be seen.
import { spawn, execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { startRelay } from '../e2e/relay.mjs';
import { SCENES } from './scenes.mjs';

const [DIR, LANG, ONLY] = process.argv.slice(2), DE = LANG === 'de', PORT = DE ? 5191 : 5192, RELAY = DE ? 7461 : 7462, W = 1280, H = 720;
const relay = startRelay(RELAY), script = JSON.parse(readFileSync(new URL('script.json', import.meta.url), 'utf8'));
const server = spawn('node_modules/.bin/vite', ['--port', String(PORT), '--strictPort'], { env: { ...process.env, VITE_RELAYS: `ws://localhost:${RELAY}` }, stdio: 'pipe' });
await new Promise((ok, no) => { server.stdout.on('data', (d) => String(d).includes('Local') && ok()); server.stderr.on('data', (d) => console.log(String(d))); server.on('exit', () => no(new Error('vite'))); });

const browsers = [];
/** A player in a browser of its own, because every browser has just one webcam */
async function player(cam, name, look, viewport = { width: W, height: H }) {
  const file = `${DIR}/cam-${cam}.mjpeg`;
  const browser = await chromium.launch({ channel: 'chrome', args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', ...(existsSync(file) ? [`--use-file-for-fake-video-capture=${file}`] : []),
    '--use-angle=vulkan', '--enable-features=Vulkan', '--ignore-gpu-blocklist', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--mute-audio'] });
  browsers.push(browser);
  const context = await browser.newContext({ locale: DE ? 'de-DE' : 'en-US', viewport, permissions: ['camera', 'microphone', 'geolocation'], geolocation: { latitude: 39.0103, longitude: -77.1772, accuracy: 8 }, reducedMotion: 'no-preference' });
  await context.addInitScript(([look]) => { if (look) localStorage.setItem('gisw-open-world:look', look); localStorage.setItem('gisw-open-world:film', 'offered'); localStorage.setItem('gisw-open-world:videos', 'off'); }, [look && JSON.stringify(look)]);
  const page = await context.newPage();
  page.on('pageerror', (e) => console.log(cam, e.message));
  await page.goto(`http://localhost:${PORT}/#${DE ? 'raum' : 'room'}=${DE ? 'FXMDE23456' : 'FXMEN23456'}`);
  await page.waitForSelector('#start-board input', { timeout: 60000 });
  page.cam = cam; page.nick = name;
  return page;
}

/** Everything the page shows between start and stop, with the time of every picture */
async function record(page, id, seconds, action) {
  const folder = `${DIR}/${LANG}-${id}`; rmSync(folder, { recursive: true, force: true }); mkdirSync(folder, { recursive: true });
  const cdp = await page.context().newCDPSession(page), frames = [];
  cdp.on('Page.screencastFrame', ({ data, metadata, sessionId }) => { frames.push([metadata.timestamp, data]); void cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {}); });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: W, maxHeight: H });
  const start = Date.now() / 1000;
  await Promise.all([action(seconds), new Promise((ok) => setTimeout(ok, seconds * 1000 + 250))]);
  await cdp.send('Page.stopScreencast'); await cdp.detach();
  const before = frames.filter(([t]) => t <= start), used = [...before.slice(-1).map(([, d]) => [start, d]), ...frames.filter(([t]) => t > start && t < start + seconds)];
  if (!used.length) throw new Error(`${id}: no pictures`);
  used.forEach(([, d], i) => writeFileSync(`${folder}/${String(i).padStart(5, '0')}.jpg`, Buffer.from(d, 'base64')));
  const lines = used.map(([t], i) => `file '${String(i).padStart(5, '0')}.jpg'\nduration ${Math.max(0.001, (used[i + 1]?.[0] ?? start + seconds) - t).toFixed(4)}`);
  writeFileSync(`${folder}/list.txt`, `ffconcat version 1.0\n${lines.join('\n')}\nfile '${String(used.length - 1).padStart(5, '0')}.jpg'\n`);
  console.log(`${id}: ${seconds.toFixed(1)} s, ${(used.length / seconds).toFixed(0)} pictures/s`);
}

const voice = (id) => Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', `${DIR}/${LANG}-${id}.wav`]));
let failed = false;
try {
  await SCENES({ player, record, DE, only: ONLY?.split(','), length: (id, least = 0) => Math.max(voice(id) + 0.75, least), ids: script.map((s) => s.id) });
} catch (error) { failed = true; console.log(error); }
await Promise.all(browsers.map((b) => b.close()));
server.kill(); await relay.close();
process.exit(failed ? 1 : 0);
