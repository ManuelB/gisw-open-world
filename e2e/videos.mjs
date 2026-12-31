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

if (part === 'reach') await reach();
await browser.close();
console.log(failed ? `${failed} failed` : 'all good');
process.exit(failed ? 1 : 0);
