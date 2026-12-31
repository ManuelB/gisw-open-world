// Players meet, talk and play in real browsers, with a local relay. Needs Google Chrome.
// node e2e/run.mjs [folder for screenshots] [call|open|quiz|team|sport|quests|invite]
// The parts run at the same time, each in a private room of its own. CAMERA=file.mjpeg replaces the webcam.
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { startRelay } from './relay.mjs';

const OUT = process.argv[2] ?? 'e2e/output', ONLY = process.argv[3], PORT = 5190, RELAY = 7460;
mkdirSync(OUT, { recursive: true });
const relay = startRelay(RELAY);
const server = spawn('node_modules/.bin/vite', ['--port', String(PORT), '--strictPort'], { env: { ...process.env, VITE_RELAYS: `ws://localhost:${RELAY}` }, stdio: 'pipe' });
for (const signal of ['SIGTERM', 'SIGINT']) process.on(signal, () => { server.kill(); process.exit(1); });
await new Promise((ok, no) => { server.stdout.on('data', (d) => String(d).includes('Local') && ok()); server.stderr.on('data', (d) => console.log(String(d))); server.on('exit', () => no(new Error('vite'))); });
const ARGS = ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', ...(process.env.CAMERA ? [`--use-file-for-fake-video-capture=${process.env.CAMERA}`] : []),
  '--use-angle=vulkan', '--enable-features=Vulkan', '--ignore-gpu-blocklist', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'];
let failed = 0;
const begin = async (page, name) => { if (name) await page.fill('#start-board input', name); await page.click('#start-board button.primary'); await page.waitForSelector('#hud:not([hidden])'); await page.click('#panel .row button.primary'); };
const put = (page, x, z, yaw = 0) => page.evaluate(([x, z, yaw]) => { Object.assign(game.me, { x, z, yaw }); game.view.yaw = yaw; }, [x, z, yaw]);
const go = async (page, zone) => { await page.evaluate((z) => game.travel(z), zone); await page.waitForFunction((z) => game.zone.id === z, zone); await page.waitForTimeout(300); };
const eventually = (page, fn, arg, timeout = 20000) => page.waitForFunction(fn, arg, { timeout }).then(() => true, () => false);

const solve = async (page, until) => {
  while (Date.now() < until) {
    const done = await page.evaluate(() => {
      const q = document.querySelector('.question span')?.textContent, m = /^(\d+) (.) (\d+)$/.exec(q ?? '');
      if (!m || document.querySelector('.answers .right')) return false;
      const [x, y] = [Number(m[1]), Number(m[3])], v = { '+': x + y, '−': x - y, '·': x * y, ':': x / y }[m[2]];
      [...document.querySelectorAll('.answers button')].find((b) => b.textContent === String(v))?.click();
      return true;
    });
    await page.waitForTimeout(done ? 500 : 120);
  }
};

const PARTS = {
  async call({ a, b, check, player }) {
  // Both already stand next to each other. Nobody has pressed anything.
  const moving = () => { const v = document.querySelectorAll('.tile:not(.own) video'); return v.length > 0 && [...v].every((x) => x.videoWidth > 0 && x.currentTime > 0.5); };
  const alone = () => document.querySelector('#call').hidden && document.querySelectorAll('video').length === 0;
  check('Video and sound start by themselves at A', await eventually(a, moving)); check('… and at B', await eventually(b, moving));
  check('The browser was asked for the camera once', (await a.evaluate(() => asked)) === 1);

  // Walking away and coming back
  await put(b, -20, -20.5);
  check('Whoever walks away is out', (await eventually(a, alone)) && (await eventually(b, alone)));
  check('Alone, the camera goes off', await eventually(a, () => tracks.every((x) => x.readyState === 'ended')));
  await put(b, -41.5, -20.5, -1.6);
  check('Coming back starts it again', (await eventually(a, moving)) && (await eventually(b, moving)));

  // A third person joins the group. They only reach B, but talk to both.
  const c = await player('de-DE', 'C');
  await begin(c, 'Lama');
  await eventually(c, () => game.others.size === 2); await eventually(b, () => game.others.size === 2);
  await put(c, -38.5, -20.5, 3);
  const three = () => document.querySelectorAll('.tile').length === 3;
  check('Group chat with three', (await eventually(a, three)) && (await eventually(b, three)) && (await eventually(c, three)));
  check('Pictures of the others arrive in the group', (await eventually(c, moving)) && (await eventually(a, moving)));
  await c.fill('#call-text', 'Hallo <b>Gruppe</b>'); await c.press('#call-text', 'Enter');
  check('Group chat arrives as plain text', await eventually(a, () => document.querySelector('#call-log').textContent.includes('Hallo <b>Gruppe</b>')) && await eventually(b, () => document.querySelector('#call-log').textContent.includes('Lama')));
  await a.screenshot({ path: `${OUT}/call.png` });
  await c.click('#call-end');
  check('The others stay when one leaves', await eventually(a, () => document.querySelectorAll('.tile').length === 2));
  await c.waitForTimeout(1500);
  check('Whoever leaves is not pulled back in', await c.evaluate(alone) && await c.evaluate(() => [...document.querySelectorAll('.person button')].some((x) => /Videochat/.test(x.textContent))));
  await c.locator('.person button', { hasText: 'Videochat' }).first().click();
  check('… but can come back', await eventually(c, three));
  await c.close();

  // Somebody who refuses the camera is asked once, can read and write, and everyone sees that they are there.
  const d = await player('de-DE', 'D');
  await d.evaluate(() => { navigator.mediaDevices.getUserMedia = async () => { asked++; throw new DOMException('no', 'NotAllowedError'); }; });
  await begin(d, 'Igel');
  await eventually(d, () => game.others.size === 2);
  await put(d, -43, -19, 3);
  check('Without a camera: is asked once, sees the others', (await eventually(d, moving)) && await d.evaluate(() => asked) === 1);
  check('… and the others see that somebody is there', await eventually(a, () => [...document.querySelectorAll('.tile.blind')].some((x) => x.textContent.includes('Igel'))));

  // During a game the faces stay small.
  await a.evaluate(() => game.panel.open('kiga-math')); await a.setViewportSize({ width: 390, height: 780 }); await a.waitForTimeout(500);
  await a.screenshot({ path: `${OUT}/call-game-phone.png` });
  await a.keyboard.press('Escape'); await a.waitForTimeout(300); await a.screenshot({ path: `${OUT}/call-phone.png` });
  check('On a phone the lower half stays free for walking', await a.evaluate(() => { const r = document.querySelector('#call').getBoundingClientRect(); return r.bottom < innerHeight / 2 && r.right <= innerWidth && r.left > 0; }));
  // Blocked: no picture, no text, in either direction
  await a.locator('.person', { hasText: 'Igel' }).locator('button', { hasText: 'Blockieren' }).click();
  check('Whoever is blocked is out at once', await eventually(d, () => ![...document.querySelectorAll('.tile')].some((x) => /Nutzer/.test(x.textContent))) && await a.evaluate(() => document.querySelectorAll('.tile').length === 2));
  await d.close();

  },
  async open({ a, b, check }) {
  // On the public campus strangers can come along. There, nobody is seen or heard until both have pressed the button.
  const moving = () => { const v = document.querySelectorAll('.tile:not(.own) video'); return v.length > 0 && [...v].every((x) => x.videoWidth > 0 && x.currentTime > 0.5); };
  const press = (p) => p.locator('.person button', { hasText: /Videochat|Video chat/ }).first().click(), quiet = (p) => p.evaluate(() => asked === 0 && document.querySelectorAll('.tile, video').length === 0);
  await a.waitForTimeout(3500);
  check('Public campus: standing together starts nothing', await quiet(a) && await quiet(b));
  await press(a); await a.waitForTimeout(2500);
  check('One player alone cannot start it', await quiet(b) && !(await a.evaluate(moving)));
  await press(b);
  check('When both have pressed, they see each other', (await eventually(a, moving)) && (await eventually(b, moving)));
  },
  async quiz({ a, b, check, seen }) {
  // A round against each other
  await Promise.all([a, b].map((p) => go(p, 'grund')));
  await Promise.all([a, b].map((p) => p.evaluate(() => game.panel.open('grund-math'))));
  await a.waitForSelector('.modes'); await a.click('.modes button:nth-child(2)');
  await b.waitForSelector('.rounds:not([hidden]) button'); await b.click('.rounds button');
  await a.waitForSelector('#panel .primary:not([disabled])');
  await a.waitForFunction(() => document.querySelectorAll('.names li').length === 2);
  await a.click('#panel .primary');
  const read = (p) => p.waitForSelector('.question span', { timeout: 15000 }).then((q) => q.textContent());
  const [qa, qb] = await Promise.all([read(a), read(b)]);
  check('Same questions for both', qa === qb, qa);
  await a.screenshot({ path: `${OUT}/quiz.png` });
  await solve(a, Date.now() + 6000);
  const points = await a.evaluate(() => Number(document.querySelector('.status strong').textContent));
  check('Points of A arrive at B', points > 30 && await eventually(b, (n) => [...document.querySelectorAll('.names li')].some((li) => Number(li.textContent.split(': ')[1]) >= n), points), String(points));

  check('The round ends for both', (await eventually(a, () => document.querySelector('.board h3')?.textContent === 'Gewonnen!', null, 75000)) && (await eventually(b, () => /wins/.test(document.querySelector('.board h3')?.textContent ?? ''))));
  check('The result is on the public leaderboard', await eventually(a, () => !!document.querySelector('.ranks li.own strong') && [...document.querySelectorAll('.group .ranks li.own')].length === 1));
  check('Others see it as well', await eventually(b, (id) => [...document.querySelectorAll('.group .ranks li')].some((li) => li.textContent.includes(`User ${id}`)), seen.id));
  await a.screenshot({ path: `${OUT}/result.png` });
  const kinds = {}; for (const e of relay.events.values()) kinds[e.kind] = (kinds[e.kind] ?? 0) + 1;
  check('Statistics are encrypted', [...relay.events.values()].every((e) => !e.content.includes('game_start') && !e.content.includes('Turbo Zebra') || e.kind >= 30000), JSON.stringify(kinds));
  },
  async team({ a, b, check }) {
  // The team reaches its goal together. That only counts with the confirmation of the other player.
  await Promise.all([a, b].map((p) => go(p, 'grund')));
  await Promise.all([a, b].map((p) => p.evaluate(() => game.panel.open('grund-math'))));
  await a.waitForSelector('.modes'); await a.click('.modes button:nth-child(3)');
  await b.waitForSelector('.rounds:not([hidden]) button'); await b.click('.rounds button');
  await a.waitForFunction(() => document.querySelectorAll('.names li').length === 2);
  await a.click('#panel .primary');
  await Promise.all([a, b].map(async (p) => { await p.waitForSelector('.question span', { timeout: 15000 }); await solve(p, Date.now() + 15000); }));
  check('The team reaches its goal', await eventually(a, () => /Teamziel geschafft/.test(document.querySelector('.board h3')?.textContent ?? ''), null, 70000));
  const proof = () => { const f = game.quests.entries.find((e) => e.fact.t === 'team')?.fact; return !!f && f.witnesses.length === 1 && f.witnesses[0].by !== game.quests.key; };
  check('Both have the confirmation of the other one', (await eventually(a, proof)) && (await eventually(b, proof)));
  check('The points of the round are written down', await a.evaluate(() => game.quests.entries.some((e) => e.fact.t === 'game' && e.fact.points > 100)));
  },
  async quests({ a, b, check, player }) {
  const facts = (p, t) => p.evaluate((t) => game.quests.entries.filter((e) => e.fact.t === t).length, t);
  const counted = (p, t, n = 1) => eventually(p, ([t, n]) => game.quests.entries.filter((e) => e.fact.t === t).length >= n, [t, n]);
  // Waving counts because the other browser confirms it.
  await a.click('.person button');
  check('A wave counts for the one who waves', await counted(a, 'wave')); check('… and only for them', await facts(b, 'wave') === 0);
  // Three players in the circle
  const c = await player('de-DE', 'C');
  await begin(c, 'Lama');
  await Promise.all([a, b, c].map((p) => eventually(p, () => game.others.size === 2 && [...game.others.values()].every((o) => o.profile.key))));
  await Promise.all([a, b, c].map((p, i) => p.evaluate((i) => { const { x, z } = game.CIRCLE; Object.assign(game.me, { x: x + [0, 1.2, -1.2][i], z: z + i * 0.7 }); }, i)));
  check('The circle counts for all three', (await Promise.all([a, b, c].map((p) => counted(p, 'circle')))).every(Boolean));
  check('… with two confirmations each', await a.evaluate(() => game.quests.entries.find((e) => e.fact.t === 'circle').fact.witnesses.length === 2));
  await a.screenshot({ path: `${OUT}/circle.png` });
  // A feather
  await go(a, 'kiga');
  await a.evaluate(() => { const f = game.zone.finds[0]; if (f) Object.assign(game.me, { x: f.x, z: f.z, y: f.y - 0.8 }); });
  check('Rooms and feathers are written down', await a.evaluate(() => game.zone.finds.length) === 0 || await counted(a, 'find'), `${await a.evaluate(() => game.zone.finds.length)} feathers`);
  // The book
  await a.click('#menu button:first-child'); await a.waitForSelector('.quests');
  await a.screenshot({ path: `${OUT}/book.png` });
  await a.click('.tabs button:nth-child(3)'); await a.locator('.quest', { hasText: 'Strahlende Woche' }).locator('button.primary').click();
  check('Brushing teeth counts once a day', await counted(a, 'tick'));
  await a.waitForTimeout(300); await a.locator('.quest', { hasText: 'Strahlende Woche' }).locator('button.primary').click(); await a.waitForTimeout(500);
  check('… and not twice', await facts(a, 'tick') === 1);
  // Somebody else's quests
  const loot = await a.evaluate(() => localStorage.getItem('gisw-open-world:quests')), stars = await a.evaluate(() => game.quests.entries.length);
  const thief = await player('de-DE', 'D');
  await thief.evaluate((text) => localStorage.setItem('gisw-open-world:quests', text), loot);
  await begin(thief, 'Dieb');
  check('Quests copied from another player are worth nothing', await thief.evaluate(() => game.quests.entries.every((e) => ['me', 'visit'].includes(e.fact.t)) && game.quests.state.stars === 0), `${stars} entries copied`);
  check('The private key cannot be read', await a.evaluate(() => new Promise((ok) => { const r = indexedDB.open('gisw-open-world'); r.onsuccess = () => { const g = r.result.transaction('identity').objectStore('identity').get('me'); g.onsuccess = () => crypto.subtle.exportKey('jwk', g.result.privateKey).then(() => ok(false), () => ok(true)); }; })));
  // After a restart everything is still there.
  await a.reload(); await a.waitForSelector('#start-board input'); await a.click('#start-board button.primary'); await a.waitForSelector('#hud:not([hidden])');
  check('Quests survive a restart', await a.evaluate((n) => game.quests.entries.length >= n, stars));
  check('Nothing about everyday life is sent', [...relay.events.values()].every((e) => !/teeth|litter/.test(e.content)));
  await c.close(); await thief.close();
  await eventually(a, () => game.others.size === 1, null, 40000);
  },
<<<<<<< HEAD
  async invite({ a, b, check, player }) {
  const guests = () => a.evaluate(() => game.quests.entries.filter((e) => e.fact.t === 'invite').length), arrived = (n) => eventually(a, (n) => game.quests.entries.filter((e) => e.fact.t === 'invite').length === n, n);
  await a.click('#menu button:first-child'); await a.locator('.quest', { hasText: 'Bring Freunde mit' }).locator('button.primary').click();
  const link = await a.inputValue('#panel input'), key = await a.evaluate(() => game.quests.key);
  check('The link contains the public key', link.endsWith(`#von=${key}`), link.slice(0, 40)); await a.screenshot({ path: `${OUT}/invite.png` });
  // The first guest comes while the other one is playing.
  const c = await player('en-US', 'C', link);
  check('Guests are told about it', /invited/.test(await c.textContent('#start-board'))); await c.screenshot({ path: `${OUT}/invited.png` });
  check('Opening the page alone does not count', await guests() === 0);
  await begin(c, 'Lama');
  check('The first guest counts', await arrived(1)); check('… and the link is used up', await c.evaluate(() => !location.hash && !localStorage.getItem('gisw-open-world:invited-by')));
  // The same guest again, and our own link in our own browser
  await c.goto('about:blank'); await c.goto(link); await c.waitForSelector('#start-board input'); await c.click('#start-board button.primary'); await c.waitForSelector('#hud:not([hidden])'); await c.waitForTimeout(1500);
  check('Nobody counts twice', await guests() === 1);
  // The second one comes while nobody is there.
  const page = a.url(); await a.goto('about:blank');
  const d = await player('de-DE', 'D', link); await begin(d, 'Igel'); await eventually(d, () => !localStorage.getItem('gisw-open-world:invited-by'));
  await a.goto(page); await a.waitForSelector('#start-board input'); await a.click('#start-board button.primary'); await a.waitForSelector('#hud:not([hidden])');
  check('A guest who came in the meantime counts at the next start', await arrived(2)); check('Two guests finish the quest', await a.evaluate(() => game.quests.state.done.has('invite')));
  check('Relays see neither key', [...relay.events.values()].filter((e) => e.kind === 4712).length >= 2 && [...relay.events.values()].every((e) => e.kind !== 4712 || !JSON.stringify(e).includes(key.slice(0, 20))));
  await c.close(); await d.close();
=======
  /** Networks that allow no direct connection: the browsers get no addresses from each other. */
  async detour({ a, b, check, player }) {
  const url = `http://localhost:${PORT}/#raum=TESTUMWEG2`, walled = () => {
    const strip = (d) => (d?.sdp ? { type: d.type, sdp: d.sdp.replace(/a=candidate:.*\r\n/g, '') } : d), P = RTCPeerConnection.prototype, set = P.setRemoteDescription;
    P.setRemoteDescription = function (d) { return set.call(this, strip(d)); }; P.addIceCandidate = async () => {};
  };
  const c = await player('de-DE', 'C', url, walled), d = await player('de-DE', 'D', url, walled);
  await Promise.all([begin(c, 'Cleo'), begin(d, 'Deniz')]);
  check('Players without a direct connection find each other', (await eventually(c, () => game.others.size === 1, null, 40000)) && (await eventually(d, () => game.others.size === 1, null, 40000)));
  check('It really is the detour', await c.evaluate(() => [...game.others.keys()].every((u) => !game.net.direct(u))));
  await put(c, -44, -20.5, 1.6); await put(d, -40, -20.5, -1.6);
  check('They see each other move', await eventually(c, () => Math.abs([...game.others.values()][0].x + 40) < 0.4));
  await put(d, -42, -20.5, -1.6);
  await c.evaluate(() => game.calls.start()); await d.evaluate(() => game.calls.start());
  check('The text chat starts', (await eventually(c, () => game.calls.active)) && (await eventually(d, () => game.calls.active)));
  await c.evaluate(() => { document.getElementById('call-text').value = 'Hallo über den Umweg'; document.getElementById('call-chat').requestSubmit(); });
  check('What one writes the other can read', await eventually(d, () => document.getElementById('call-log').textContent.includes('Umweg')));
  check('Nobody is asked for the camera', (await c.evaluate(() => asked)) + (await d.evaluate(() => asked)) === 0);
  await c.screenshot({ path: `${OUT}/detour.png` });
  await d.evaluate(() => { const [user] = game.others.keys(); game.quests.wave(user); game.net.wave(user); });
  check('Waving arrives', await eventually(c, () => [...game.others.values()][0].waveUntil > 0));
  const packets = [...relay.events.values()].length; check('Relays store none of it', [...relay.events.values()].every((e) => e.kind !== 24712), `${packets} other events`);
  await c.close(); check('Who leaves disappears', await eventually(d, () => game.others.size === 0, null, 50000));
  await d.close();
>>>>>>> origin/main
  },
  async sport({ a, check }) {
  await go(a, 'gym');
  await a.waitForTimeout(200); await a.evaluate(() => game.panel.open('gym-squat'));
  await a.waitForSelector('#panel .primary'); await a.click('.columns .group .primary');
  check('Motion tracking starts', await eventually(a, () => !!document.querySelector('.camera canvas') && !document.querySelector('.modes button').disabled, null, 60000));
  await a.screenshot({ path: `${OUT}/sport.png` });
  },
};

async function run(part, code) {
  const errors = [], lines = [], browser = await chromium.launch({ channel: 'chrome', args: ARGS });
  const check = (name, ok, extra = '') => { lines.push(`${ok ? '✓' : '✗'} ${name} ${extra}`); if (!ok) failed++; };
  let sockets = 0;
<<<<<<< HEAD
  const player = async (locale, name, url = `http://localhost:${PORT}/${code ? `#room=${code}` : ''}`) => {
    const context = await browser.newContext({ locale, viewport: { width: 1100, height: 700 }, permissions: ['camera', 'microphone'] }), page = await context.newPage();
    await page.addInitScript(() => { globalThis.asked = 0; globalThis.tracks = []; if (!navigator.mediaDevices) return; const get = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices); navigator.mediaDevices.getUserMedia = async (wish) => { asked++; const media = await get(wish); tracks.push(...media.getTracks()); return media; }; });
=======
  const player = async (locale, name, url = `http://localhost:${PORT}/${code ? `#room=${code}` : ''}`, before) => {
    const context = await browser.newContext({ locale, viewport: { width: 1100, height: 700 }, permissions: ['camera', 'microphone'] }), page = await context.newPage();
    await page.addInitScript(() => { globalThis.asked = 0; globalThis.tracks = []; const get = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices); navigator.mediaDevices.getUserMedia = async (wish) => { asked++; const media = await get(wish); tracks.push(...media.getTracks()); return media; }; });
>>>>>>> origin/main
    page.setDefaultTimeout(40000); // several windows with 3D take a while to load on a busy computer
    page.on('websocket', (socket) => { if (socket.url().includes(String(RELAY))) sockets++; });
    page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) errors.push(`${name}: ${m.text()}`); });
    page.on('pageerror', (e) => errors.push(`${name}: ${e.stack}`));
<<<<<<< HEAD
=======
    if (before) await page.addInitScript(before);
>>>>>>> origin/main
    await page.goto(url);
    await page.waitForSelector('#start-board input');
    return page;
  };
  try {
    const [a, b] = await Promise.all([player('de-DE', 'A'), player('en-US', 'B')]);
    await a.waitForTimeout(800);
    await a.screenshot({ path: `${OUT}/start-de.png` });
    check('German start screen', (await a.textContent('#start-board')).includes('Statistik erlauben'));
    check('English start screen', (await b.textContent('#start-board')).includes('Allow statistics'));
    check('Nothing is sent before consent', sockets === 0);
    await Promise.all([begin(a, ''), begin(b, 'Turbo Zebra')]);
    check('Players find each other', (await eventually(a, () => game.others.size === 1)) && (await eventually(b, () => game.others.size === 1)));
    const seen = await b.evaluate(() => [...game.others.values()][0].profile);
    check('Without a nickname the name comes from the key', seen.name === '' && /^[0-9a-f]{5}$/.test(seen.id), seen.id);
    await put(a, -44, -20.5, 1.6); await put(b, -41.5, -20.5, -1.6);
    await a.waitForSelector('.person');
    check('Both see the nickname', (await a.textContent('.person')).includes('Turbo Zebra') && (await b.waitForSelector('.person').then((p) => p.textContent())).includes(`User ${seen.id}`));
    await a.waitForTimeout(600);
    await a.screenshot({ path: `${OUT}/meet.png` });
    await PARTS[part]({ a, b, check, player, seen });
    const before = await a.evaluate(() => game.others.size);
    await b.close();
    check('Whoever leaves disappears', await eventually(a, (n) => game.others.size === n - 1, before, 40000));
  } catch (error) {
    check('Test run', false, error.stack);
  }
  await browser.close();
  console.log(`\n${part}\n${lines.join('\n')}\n${errors.length ? `Console:\n${[...new Set(errors)].slice(0, 20).join('\n')}` : 'No errors in the console'}`);
}
await Promise.all(Object.keys(PARTS).filter((p) => !ONLY || p === ONLY).map((p, i) => run(p, p === 'open' ? '' : 'TESTRAUM2' + 'ABCDEFGH'[i])));
server.kill();
await relay.close();
process.exit(failed ? 1 : 0);
