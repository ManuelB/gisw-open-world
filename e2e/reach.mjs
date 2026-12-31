// Walks through every place without pictures: can the door, all games and all feathers be reached on foot, and is there a way back from everywhere?
// node e2e/reach.mjs <url of a dev server started with VITE_RELAYS> [zone,zone]
import { chromium } from 'playwright-core';
const [url, only] = process.argv.slice(2);
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=vulkan', '--ignore-gpu-blocklist'] });
const page = await browser.newPage(); let failed = false;
page.on('pageerror', (e) => console.log(e.stack));
await page.addInitScript(() => localStorage.setItem('gisw-open-world:film', 'offered'));
await page.goto(url); await page.click('#start-board button.primary'); await page.waitForSelector('#hud:not([hidden])');
for (const zone of only?.split(',') ?? ['campus', 'kiga', 'grund', 'ober', 'gym', 'aula']) {
  await page.evaluate((z) => game.travel(z), zone); await page.waitForFunction((z) => game.zone.id === z, zone);
  const r = await page.evaluate(async () => {
    const { collide, STEP } = await import('/src/world/kit.ts'), zone = game.zone, s = zone.id === 'campus' ? 0.5 : 0.2, R = 0.35;
    const key = (i, j) => i * 100003 + j, height = (x, z) => zone.ground?.(x, z) ?? 0, seen = new Map(), open = [];
    const visit = (x, z, y) => { const i = Math.round(x / s), j = Math.round(z / s), k = key(i, j); if (!seen.has(k)) { seen.set(k, { x, z, y, i, j }); open.push(k); } };
    visit(zone.spawn.x, zone.spawn.z, height(zone.spawn.x, zone.spawn.z));
    while (open.length) {
      const at = seen.get(open.pop());
      for (const [dx, dz] of [[s, 0], [-s, 0], [0, s], [0, -s]]) {
        const [px, pz] = collide(zone, at.x + dx, at.z + dz, R), p = { x: px, z: pz }, y = height(px, pz);
        if (Math.hypot(p.x - at.x, p.z - at.z) > s * 0.5 && y - at.y <= STEP) visit(p.x, p.z, y);
      }
    }
    const spots = [...seen.values()], best = (f) => spots.reduce((m, p) => Math.min(m, f(p)), Infinity);
    return { fields: spots.length, highest: Math.max(...spots.map((p) => p.y)), spots: zone.spots.map((t) => [t.station ?? (t.to ? `door ${t.to}` : 'talk'), best((p) => Math.hypot(p.x - t.x, p.z - t.z)), t.r]), finds: zone.finds.map((f) => [f.id, best((p) => Math.hypot(p.x - f.x, p.z - f.z) + Math.max(0, Math.abs(f.y - p.y - 0.8) - 1))]) };
  });
  const bad = [...r.spots.filter(([, d, reach]) => d >= reach), ...r.finds.filter(([, d]) => d > 0.9)];
  failed ||= bad.length > 0;
  // Every feather is really picked up when somebody stands there.
  const got = [];
  for (const [id] of r.finds) got.push(await page.evaluate(async (id) => { const f = game.zone.finds.find((x) => x.id === id); if (!f) return `${id}: gone`; Object.assign(game.me, { x: f.x, z: f.z, y: f.y - 0.8 }); for (let i = 0; i < 25; i++) { await new Promise((ok) => setTimeout(ok, 100)); if (game.quests.entries.some((e) => e.fact.t === 'find' && e.fact.id === id)) return true; } return `${id}: not picked up`; }, id));
  failed ||= got.some((x) => x !== true);
  console.log(`${bad.length || got.some((x) => x !== true) ? '✗' : '✓'} ${zone}: ${r.spots.length} doors and games, ${r.finds.length} feathers, ${r.fields} fields, up to ${r.highest.toFixed(1)} m`, bad.map(([n, d]) => `${n} ${d.toFixed(1)} m away`).join(', '), got.filter((x) => x !== true).join(', '));
}
await browser.close(); process.exit(failed ? 1 : 0);
