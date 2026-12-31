// Learning videos: can every thing be reached on foot without standing at a door or a game, and does the video come and go? Works without YouTube, its answers are made up here.
// node e2e/videos.mjs <url of a dev server started with VITE_RELAYS> reach [zone,zone]
// node e2e/videos.mjs <url> show
import { chromium } from 'playwright-core';
const [url, part = 'show', only] = process.argv.slice(2);
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=vulkan', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, locale: 'de-DE' }); let failed = 0;
const check = (name, ok, more = '') => { if (!ok) failed++; console.log(`${ok ? '✓' : '✗'} ${name}${more ? ` (${more})` : ''}`); };
page.on('pageerror', (e) => console.log(e.stack));

async function reach() {
  await page.addInitScript(() => localStorage.setItem('gisw-open-world:film', 'offered'));
  await page.goto(url); await page.click('#start-board button.primary'); await page.waitForSelector('#hud:not([hidden])');
  for (const zone of only?.split(',') ?? ['campus', 'kiga', 'grund', 'ober', 'gym', 'aula']) {
    await page.evaluate((z) => game.travel(z), zone); await page.waitForFunction((z) => game.zone.id === z, zone);
    const list = await page.evaluate(async () => {
      const { collide, STEP } = await import('/src/world/kit.ts'), { THINGS } = await import('/src/learn/things.ts'), zone = game.zone, height = (x, z) => zone.ground?.(x, z) ?? 0;
      const walk = (from, s) => {
        const key = (i, j) => i * 100003 + j, seen = new Map(), open = [], visit = (x, z, y) => { const k = key(Math.round(x / s), Math.round(z / s)); if (!seen.has(k)) { seen.set(k, { x, z, y }); open.push(k); } };
        visit(from.x, from.z, height(from.x, from.z));
        while (open.length) {
          const at = seen.get(open.pop());
          for (const [dx, dz] of [[s, 0], [-s, 0], [0, s], [0, -s]]) {
            if (seen.has(key(Math.round((at.x + dx) / s), Math.round((at.z + dz) / s)))) continue;
            const [x, z] = collide(zone, at.x + dx, at.z + dz, 0.35), y = height(x, z);
            if (Math.hypot(x - at.x, z - at.z) > s * 0.5 && y - at.y <= STEP) visit(x, z, y);
          }
        }
        return [...seen.values()];
      };
      const spots = walk(zone.spawn, zone.id === 'campus' ? 0.6 : 0.2), ox = zone.group.position.x, all = THINGS[zone.id].flatMap((t) => t.at.map(([x, z]) => ({ t, x: x + ox, z })));
      // Where somebody stands who gets this video: close enough, no other thing is closer, no door and no game either
      const share = (p, a) => Math.hypot(p.x - a.x, p.z - a.z) / a.t.r;
      return all.map((a) => { const near = spots.filter((p) => share(p, a) < 1), own = near.filter((p) => !all.some((b) => b.t !== a.t && share(p, b) < share(p, a))), free = own.filter((p) => !zone.spots.some((s) => Math.hypot(p.x - s.x, p.z - s.z) < s.r)); return [a.t.id, a.x - ox, a.z, near.length, own.length, free.length, near.reduce((m, p) => Math.min(m, Math.hypot(p.x - a.x, p.z - a.z)), 99), free.length ? Math.max(...free.map((p) => p.y)) : 0]; });
    });
    for (const [id, x, z, near, own, free, closest, y] of list) check(`${zone} ${id} ${x},${z}`, free >= 8, `${near} places, ${own} nobody else claims, ${free} without a door or game, closest ${closest.toFixed(1)} m, floor ${y.toFixed(1)}`);
  }
}

async function show() {
  const asked = [], video = page.locator('#video'), frame = page.locator('#video iframe'), wait = (ms) => page.waitForTimeout(ms);
  await page.route(/youtube|ytimg|google/, (route) => { asked.push(route.request().url()); return route.fulfill({ contentType: 'text/html', body: '<body style="background:#246">' }); });
  const start = async (stored) => { // a new browser or one that has played before
    await page.goto(url); await page.evaluate((s) => { localStorage.clear(); for (const [k, v] of Object.entries(s)) localStorage.setItem(`gisw-open-world:${k}`, v); }, { film: 'offered', ...stored });
    await page.reload(); await page.click('#start-board button.primary'); await page.waitForSelector('#hud:not([hidden])');
    await page.evaluate(() => game.travel('kiga')); await page.waitForFunction(() => game.zone.id === 'kiga'); await wait(400);
  };
  // Looks at the hopscotch in the kindergarten from `d` metres. Nothing stands in between and no game is near.
  const stand = (d, x = -2.4, z = 3.2) => page.evaluate(([d, x, z]) => { const ox = game.zone.group.position.x; Object.assign(game.me, { x: ox + x + d, z, y: 0 }); game.view.yaw = -Math.PI / 2; }, [d, x, z]);
  const walk = async (ms, ...keys) => { for (const k of keys) await page.keyboard.down(k); await wait(ms); for (const k of keys) await page.keyboard.up(k); };
  const there = () => frame.waitFor({ timeout: 4000 }).then(() => true, () => false), gone = () => video.waitFor({ state: 'hidden', timeout: 3000 }).then(() => true, () => false);

  await page.goto(url); await page.waitForSelector('#start-board button.primary');
  check('the start board names YouTube', (await page.textContent('#start-board')).includes('YouTube'));
  await start({});
  await stand(2.9); await wait(1500);
  check('nothing is loaded before somebody comes close', !asked.length && await video.isHidden(), asked[0]);
  await walk(500, 'KeyW');
  await page.waitForSelector('#video .row button.primary');
  check('the first thing asks before anything is loaded', !asked.length && await frame.count() === 0, asked[0]);
  await page.click('#video .row button.primary');
  check('after a yes the player appears', await there());
  const src = new URL(await frame.getAttribute('src'));
  check('the player of YouTube without cookies, in German, with sound', src.host === 'www.youtube-nocookie.com' && src.pathname === '/embed/lAkEznfEGA0' && src.searchParams.get('rel') === '0' && !src.searchParams.has('mute'), src.href);
  const box = await frame.boundingBox(), top = await page.evaluate(([x, y, w, h]) => [[0.1, 0.1], [0.5, 0.5], [0.9, 0.9], [0.1, 0.9], [0.9, 0.1]].every(([a, b]) => document.elementFromPoint(x + a * w, y + b * h)?.tagName === 'IFRAME'), [box.x, box.y, box.width, box.height]);
  check('it is large enough and nothing covers it', box.width >= 200 && box.height >= 200 && top, `${Math.round(box.width)} × ${Math.round(box.height)}`);
  const covers = () => page.evaluate(() => { // a long message and confetti, as after a finished quest
    const note = document.querySelector('#toasts').appendChild(Object.assign(document.createElement('div'), { className: 'toast', textContent: 'Quest geschafft: '.repeat(6) })), a = note.getBoundingClientRect(), b = document.querySelector('#video').getBoundingClientRect(); note.remove();
    const rain = document.body.appendChild(Object.assign(document.createElement('div'), { className: 'confetti' })), z = +getComputedStyle(rain).zIndex; rain.remove();
    return (a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top) || z >= +getComputedStyle(document.querySelector('#video')).zIndex;
  }), over = [];
  for (const [width, height] of [[1280, 800], [1000, 700], [390, 844], [844, 390], [667, 375]]) { await page.setViewportSize({ width, height }); await wait(200); if (await covers()) over.push(`${width} × ${height}`); }
  await page.setViewportSize({ width: 1280, height: 800 }); await wait(200);
  check('messages and confetti stay beside it on every screen', !over.length, over.join(', '));
  await page.click('#video header button[aria-label=English]');
  check('switch to English', (await frame.getAttribute('src')).includes('/embed/kRiUEr89ep0'));
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2); await wait(500);
  const from = await page.evaluate(() => game.me.x);
  await walk(1100, 'KeyS');
  check('the keys still work after a click into the player', await page.evaluate((x) => game.me.x - x, from) > 1.5);
  check('walk away: the player is gone', await gone() && await frame.count() === 0);
  await stand(2.9); const before = asked.length;
  await walk(900, 'KeyW', 'ShiftLeft'); await stand(-4); await wait(600);
  check('running past does not start anything', asked.length === before && await video.isHidden());
  await stand(0.8); await there(); await page.click('#video header button:last-child'); await wait(2200);
  check('closed stays closed', await video.isHidden());
  await stand(5); await wait(500); await stand(0.8);
  check('… until somebody comes back', await there());
  await page.evaluate(() => document.querySelector('#menu button').click());
  check('the quest book makes the film go away', await gone());
  await page.click('#panel header button:last-child'); check('… and it returns afterwards', await there());
  await stand(0, -5.6, 2.3); check('a game is more important', await gone() && await page.isVisible('#prompt'));
  await page.evaluate(() => { Object.defineProperty(game.calls, 'active', { get: () => true }); }); await stand(0.8);
  check('without sound during a video call', await there() && (await frame.getAttribute('src')).includes('mute=1'));

  await start({}); asked.length = 0;
  await stand(0.8); await page.waitForSelector('#video .row button');
  check('somebody new is asked again', !asked.length && await frame.count() === 0);
  await page.click('#video .row button:last-child'); await stand(5); await wait(500); await stand(0.8); await wait(2000);
  check('no means no', !asked.length && await video.isHidden());
  await page.click('#menu button:last-child'); await page.getByLabel('Lernvideos (YouTube)').check(); await page.click('#panel header button:last-child');
  check('the settings turn it on again', await there());
}

if (part === 'reach') await reach(); else await show();
await browser.close();
console.log(failed ? `${failed} failed` : 'all good');
process.exit(failed ? 1 : 0);
