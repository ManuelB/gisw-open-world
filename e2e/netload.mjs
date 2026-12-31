// Measures the network traffic in real browsers, with a local relay. The numbers are in docs/adr/0001-netzprotokoll.md.
// node e2e/netload.mjs game [folder of the version] [percent of lost packets]   two players walk about in the real game, then stand in a video chat
// CAMERA=film.y4m takes a film instead of the simple test picture of Chrome, which needs less than a real camera.
// node e2e/netload.mjs mesh [folder of the version] [players]                    many players without pictures in one window, only src/net.ts
import { spawn } from 'node:child_process';
import { chromium } from 'playwright-core';
import { startRelay } from './relay.mjs';

const [MODE = 'game', ROOT = '.', NUMBER = MODE === 'game' ? '0' : '12'] = process.argv.slice(2), PORT = Number(process.env.PORT ?? 5211), RELAY = PORT + 2270, SECONDS = 20;
const relay = startRelay(RELAY);
const server = spawn('node_modules/.bin/vite', ['--port', String(PORT), '--strictPort'], { cwd: ROOT, env: { ...process.env, VITE_RELAYS: `ws://localhost:${RELAY}` }, stdio: 'pipe' });
const stop = async (code) => { server.kill(); await relay.close(); process.exit(code); };
for (const signal of ['SIGTERM', 'SIGINT']) process.on(signal, () => void stop(1));
await new Promise((ok, no) => { server.stdout.on('data', (d) => String(d).includes('Local') && ok()); server.stderr.on('data', (d) => console.log(String(d))); server.on('exit', () => no(new Error('vite'))); });
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', ...(process.env.CAMERA ? [`--use-file-for-fake-video-capture=${process.env.CAMERA}`] : []), '--use-angle=vulkan', '--enable-features=Vulkan', '--ignore-gpu-blocklist', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });

/** Runs in every page before anything else: keeps all connections and adds up what they have sent and received */
const watch = () => {
  const Real = RTCPeerConnection; globalThis.links = [];
  globalThis.RTCPeerConnection = class extends Real { constructor(...a) { super(...a); links.push(this); } };
  globalThis.traffic = async () => {
    const sum = { up: 0, down: 0, packets: 0, messages: 0, payload: 0, video: 0, audio: 0, got: 0, lost: 0, links: 0 };
    for (const link of links) if (link.connectionState === 'connected') {
      sum.links++;
      (await link.getStats()).forEach((s) => {
        if (s.type === 'transport') { sum.up += s.bytesSent; sum.down += s.bytesReceived; sum.packets += s.packetsSent; }
        if (s.type === 'data-channel') { sum.messages += s.messagesSent; sum.payload += s.bytesSent; }
        if (s.type === 'inbound-rtp' && s.kind === 'audio') { // lost pictures are sent again
          sum.got += s.packetsReceived; sum.lost += s.packetsLost; }
        if (s.type === 'outbound-rtp') sum[s.kind] += s.bytesSent + s.headerBytesSent;
      });
    }
    return sum;
  };
};
const quantile = (list, q) => list.sort((a, b) => a - b)[Math.floor((list.length - 1) * q)] ?? NaN;
const show = (name, a, b, seconds) => {
  const per = (k) => (b[k] - a[k]) / seconds, kbit = (k) => ((per(k) * 8) / 1000).toFixed(1);
  console.log(`${name}: ${per('messages').toFixed(1)} messages/s, ${(per('payload') / (per('messages') || 1)).toFixed(0)} bytes each, ${per('packets').toFixed(1)} packets/s, ${kbit('up')} kbit/s up, ${kbit('down')} kbit/s down, video ${kbit('video')}, audio ${kbit('audio')}, ${((100 * per('lost')) / (per('got') + per('lost') || 1)).toFixed(1)} percent lost (${b.links.toFixed(0)} connections)`);
};

async function game() {
  const players = [];
  for (const name of ['A', 'B']) {
    const context = await browser.newContext({ viewport: { width: 700, height: 450 }, permissions: ['camera', 'microphone'] }), page = await context.newPage();
    page.setDefaultTimeout(40000);
    await page.addInitScript(watch);
    await page.goto(`http://localhost:${PORT}/#room=MESSRAUM22`);
    await page.fill('#start-board input', name); await page.click('#start-board button.primary'); await page.waitForSelector('#hud:not([hidden])'); await page.click('#panel .row button.primary');
    if (Number(NUMBER)) { // The older Network.emulateNetworkConditions does nothing for WebRTC. Half of it is lost on sending, half on receiving.
      const cdp = await context.newCDPSession(page);
      await cdp.send('Network.enable');
      await cdp.send('Network.emulateNetworkConditionsByRule', { offline: false, matchedNetworkConditions: [{ urlPattern: '', latency: 0, downloadThroughput: -1, uploadThroughput: -1, packetLoss: Number(NUMBER) / 2 }] });
    }
    players.push(page);
  }
  for (const page of players) await page.waitForFunction(() => game.others.size === 1 && [...game.others.values()][0].at);
  const measure = async (name) => {
    const before = await Promise.all(players.map((p) => p.evaluate(() => traffic()))), start = Date.now();
    await players[0].waitForTimeout(SECONDS * 1000);
    const after = await Promise.all(players.map((p) => p.evaluate(() => traffic())));
    show(name, before[0], after[0], (Date.now() - start) / 1000);
  };
  // Far enough apart that no video chat starts
  await Promise.all(players.map((p, i) => p.evaluate((i) => { Object.assign(game.me, { x: -44 + i * 9, z: -22 }); document.activeElement?.blur(); }, i)));
  await players[0].waitForTimeout(3000);
  await measure('standing');
  await Promise.all(players.map((p, i) => p.evaluate((seed) => {
    const dice = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; }, key = (type, code) => dispatchEvent(new KeyboardEvent(type, { code })), home = { x: game.me.x, z: game.me.z };
    globalThis.track = [];
    const now = () => performance.timeOrigin + performance.now(), other = [...game.others.values()][0];
    globalThis.recorder = setInterval(() => track.push([now(), game.me.x, game.me.z, other.x, other.z]), 25);
    const next = () => {
      const { me, view } = game, away = Math.hypot(me.x - home.x, me.z - home.z) > 14;
      view.yaw = away ? Math.atan2(home.x - me.x, home.z - me.z) : dice() * 7;
      const pause = !away && dice() < 0.25, run = dice() < 0.3, side = dice() < 0.4;
      key(pause ? 'keyup' : 'keydown', 'KeyW'); key(run ? 'keydown' : 'keyup', 'ShiftLeft'); key(side ? 'keydown' : 'keyup', 'KeyD');
      globalThis.walker = setTimeout(next, 500 + dice() * 2500);
    };
    next();
  }, 11 + i)));
  await measure('walking');
  const [a, b] = await Promise.all(players.map((p) => p.evaluate(() => { clearInterval(recorder); clearTimeout(walker); for (const code of ['KeyW', 'KeyD', 'ShiftLeft']) dispatchEvent(new KeyboardEvent('keyup', { code })); return track; })));
  // Where B really was when A saw them there
  let k = 0;
  const wrong = a.map(([t, , , x, z]) => { while (k < b.length - 2 && b[k + 1][0] < t) k++; const [t0, x0, z0] = b[k], [t1, x1, z1] = b[k + 1], s = Math.min(1, Math.max(0, (t - t0) / (t1 - t0))); return Math.hypot(x0 + (x1 - x0) * s - x, z0 + (z1 - z0) * s - z); });
  console.log(`error of the picture: ${quantile(wrong, 0.5).toFixed(2)} m in the middle, ${quantile(wrong, 0.95).toFixed(2)} m for 95 percent, ${Math.max(...wrong).toFixed(2)} m at most (${a.length} samples)`);
  await Promise.all(players.map((p, i) => p.evaluate((i) => { Object.assign(game.me, { x: -44 + i * 2.5, z: -20.5 }); }, i)));
  for (const page of players) await page.waitForFunction(() => { const v = document.querySelector('.tile:not(.own) video'); return v && v.currentTime > 0.5; });
  await players[0].waitForTimeout(12_000); // until the browser has found its rate
  await measure('video chat');
  if (process.env.DEBUG) for (const p of players) console.log(JSON.stringify(await p.evaluate(async () => { const out = []; for (const l of links) { for (const s of l.getSenders()) if (s.track) out.push([l.connectionState, s.track.kind, s.getParameters().encodings]); (await l.getStats()).forEach((s) => { if (s.type === 'outbound-rtp' && s.kind === 'video') out.push([s.targetBitrate, s.bytesSent, s.retransmittedBytesSent, s.framesPerSecond, s.frameWidth, s.packetsSent, s.retransmittedPacketsSent]); if (s.type === 'data-channel') out.push([s.label, s.messagesSent, s.messagesReceived]); }); } return out; })));
}

async function mesh() {
  const page = await browser.newPage();
  await page.goto(`http://localhost:${PORT}/relays.mjs`); // any small file: Chrome lets only pages from this server talk to the local relay
  page.on('console', (m) => { if (m.type() === 'error') console.log(m.text()); });
  const n = Number(NUMBER), code = `
    const { Net } = await import('/src/net.ts'), { Motion } = await import('/src/motion.ts').catch(() => ({})), net = new Net(), i = INDEX;
    let sentAt = 0, sentKey = '', until = 0, way = i, speed = 0, last = performance.now(), n = 0;
    const me = { x: -43 + (i % 5) * 3, z: -17 + Math.floor(i / 5) * 3, yaw: 0 }, home = { ...me };
    globalThis.net = net;
    const nothing = () => {};
    await net.start('MESSRAUM22', async () => ({ name: 'P' + i, id: '0000' + (i % 10), look: 0 }), { profile: nothing, position: () => { n++; }, left: nothing, joined: nothing, wave: nothing, game: nothing, call: nothing, witness: nothing, stream: nothing, direct: nothing });
    setInterval(() => {
      const now = performance.now(), dt = (now - last) / 1000; last = now;
      if (now > until) { until = now + 500 + Math.random() * 3000; speed = Math.random() < 0.75 ? (Math.random() < 0.3 ? 8 : 3.6) : 0; way = Math.hypot(me.x - home.x, me.z - home.z) > 12 ? Math.atan2(home.x - me.x, home.z - me.z) : Math.random() * 7; }
      const vx = Math.sin(way) * speed, vz = Math.cos(way) * speed;
      me.x += vx * dt; me.z += vz * dt; if (speed) me.yaw = way;
      const p = { zone: 0, ...me, anim: 0, phase: 0, vx, vz };
      if (Motion) return net.position(p);
      const key = [me.x.toFixed(2), me.z.toFixed(2), me.yaw.toFixed(1)].join(); // like src/main.ts before
      if (now - sentAt > (key === sentKey ? 2500 : Math.max(110, net.users.size * 9))) { net.position(p); sentAt = now; sentKey = key; }
    }, 16);
    globalThis.heard = () => n;`;
  await page.evaluate(async ({ n, code, watch }) => {
    for (let i = 0; i < n; i++) {
      const frame = document.createElement('iframe'); frame.src = '/relays.mjs'; document.body.append(frame);
      await new Promise((ok) => { frame.onload = ok; });
      const { contentWindow: w, contentDocument: d } = frame, add = (text, type) => { const s = d.createElement('script'); s.type = type; s.textContent = text; d.head.append(s); };
      add(`(${watch})()`, 'text/javascript'); add(code.replace('INDEX', i), 'module');
    }
  }, { n, code, watch: String(watch) });
  const ready = () => page.evaluate(() => [...document.querySelectorAll('iframe')].map((f) => f.contentWindow.net?.users.size ?? 0));
  for (let t = 0; t < 60 && (await ready()).some((x) => x < n - 1); t++) await page.waitForTimeout(1000);
  console.log(`everybody knows ${[...new Set(await ready())].join(', ')} others`);
  await page.waitForTimeout(5000);
  const state = () => page.evaluate(() => Promise.all([...document.querySelectorAll('iframe')].map(async (f) => ({ ...(await f.contentWindow.traffic()), heard: f.contentWindow.heard() })))), before = await state(), start = Date.now();
  await page.waitForTimeout(SECONDS * 1000);
  const after = await state(), seconds = (Date.now() - start) / 1000, sum = (list) => Object.fromEntries(Object.keys(list[0]).map((k) => [k, list.reduce((s, x) => s + x[k], 0) / n]));
  show(`walking, ${n} players, on average`, sum(before), sum(after), seconds);
  console.log(`positions heard per second: ${((sum(after).heard - sum(before).heard) / seconds).toFixed(1)}`);
}
try { await { game, mesh }[MODE](); } catch (error) { console.error(error); await browser.close(); await stop(1); }
await browser.close();
await stop(0);
