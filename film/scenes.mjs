// What can be seen in every scene of the film. See record.mjs.
import { CAST } from './cast.mjs';

const ALL = ['kiga', 'grund', 'ober', 'gym', 'aula'], OX = { kiga: 1000, grund: 1100, ober: 1200, gym: 1300, aula: 1400 };
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
const STYLE = `
  body.wide #hud, body.wide #toasts, body.wide #call, body.wide #fade { opacity: 0 !important; }
  #start-board { zoom: .88; } body.near #panel > * { zoom: 1.24; }
  #film { position: fixed; inset: 0; z-index: 90; pointer-events: none; font-family: Andika, sans-serif; color: #fff; }
  #film > * { position: absolute; transition: opacity .6s, transform .6s; }
  #film .title { left: 0; right: 0; top: 11%; text-align: center; text-shadow: 0 3px 22px rgba(10,30,36,.75), 0 1px 3px rgba(10,30,36,.7); }
  #film .title b { display: block; font-size: 84px; line-height: 1.1; } #film .title span { font-size: 30px; }
  #film .name { left: 44px; bottom: 40px; background: #1f4851; border: 5px solid #d9a866; border-radius: 16px; padding: 8px 26px; font-size: 38px; font-weight: 700; }
  #film .keys { right: 60px; bottom: 56px; display: grid; grid-template: "x u y" "l d r"; gap: 8px; } #film .keys i { font-style: normal; width: 62px; height: 62px; display: grid; place-items: center; font-size: 30px; border-radius: 12px; background: rgba(22,40,46,.82); border: 3px solid rgba(255,255,255,.55); }
  #film .keys i.on { background: #ffc933; color: #16282e; border-color: #fff; transform: translateY(4px); }
  #film .phone { right: 48px; bottom: 44px; width: 330px; height: 165px; border-radius: 26px; border: 10px solid #16282e; background: linear-gradient(#9fd0ea 0 45%, #a9c96f 45%); box-shadow: 0 10px 34px rgba(0,0,0,.4); }
  #film .phone u { position: absolute; left: 22px; bottom: 16px; width: 78px; height: 78px; border-radius: 50%; background: rgba(22,40,46,.4); border: 3px solid rgba(255,255,255,.7); }
  #film .phone u i { position: absolute; left: 18px; top: 18px; width: 36px; height: 36px; border-radius: 50%; background: #ffc933; } #film .phone s { position: absolute; left: 47%; top: 52px; width: 26px; height: 60px; border-radius: 13px; background: #1f9aa0; }
  #film .off { opacity: 0; } #film .title.off { transform: translateY(-14px); }`;
/** Shows something on top of the game that belongs only to the film */
const over = (page, html) => page.evaluate((html) => { let f = document.querySelector('#film'); if (!f) { f = document.createElement('div'); f.id = 'film'; document.body.append(f); } f.innerHTML = html; }, html);
const wide = (page, on) => page.evaluate((on) => document.body.classList.toggle('wide', on), on);
const put = (page, x, z, yaw = 0, pitch = 0.16) => page.evaluate(([x, z, yaw, pitch]) => { Object.assign(game.me, { x, z, yaw }); Object.assign(game.view, { yaw, pitch }); }, [x, z, yaw, pitch]);
const near = (page, on) => page.evaluate((on) => document.body.classList.toggle('near', on), on);
const until = (page, fn, arg, timeout = 25000) => page.waitForFunction(fn, arg, { timeout });
/** Moves the camera through places [x,y,z, to x,y,z], softly */
const fly = (page, seconds, ways, me = true) => page.evaluate(([seconds, ways, me]) => new Promise((ok) => {
  const start = performance.now(), n = ways.length - 1, soft = (t) => t * t * (3 - 2 * t);
  const tick = () => {
    const t = Math.min(1, (performance.now() - start) / 1000 / seconds), at = Math.min(n - 1e-6, soft(t) * n), i = Math.floor(at), f = at - i;
    const p = [0, 1, 2, 3, 4, 5].map((k) => { const [a, b, c, d] = [ways[Math.max(0, i - 1)][k], ways[i][k], ways[i + 1][k], ways[Math.min(n, i + 2)][k]]; return 0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f * f * f); });
    game.eye = { from: p.slice(0, 3), to: p.slice(3), me };
    t < 1 ? requestAnimationFrame(tick) : ok();
  };
  tick();
}), [seconds, ways, me]);
const free = (page) => page.evaluate(() => { game.eye = null; });
const wave = (page, ms = 2500) => page.evaluate((ms) => { game.me.waveUntil = performance.now() + ms; }, ms);
const cheer = (page, ms = 2500) => page.evaluate((ms) => { game.me.cheerUntil = performance.now() + ms; }, ms);
/** Answers questions like somebody who is good at maths */
const solve = async (page, end, pause) => {
  while (Date.now() < end) {
    const done = await page.evaluate(() => {
      const m = /^(\d+) (.) (\d+)$/.exec(document.querySelector('.question span')?.textContent ?? '');
      if (!m || document.querySelector('.answers .right')) return false;
      const [x, y] = [Number(m[1]), Number(m[3])], v = { '+': x + y, '−': x - y, '·': x * y, ':': x / y }[m[2]];
      [...document.querySelectorAll('.answers button')].find((b) => b.textContent === String(v))?.click();
      return true;
    }).catch(() => false);
    await wait(done ? pause : 120);
  }
};
const alone = async (page, station) => { await page.evaluate((s) => game.panel.open(s), station); await page.waitForSelector('.modes button:not([disabled])'); await page.click('.modes button:nth-child(1)'); };

export async function SCENES({ player, record, DE, only, length }) {
  const say = (de, en) => (DE ? de : en), wants = (id) => !only || only.includes(id), any = (...ids) => ids.some(wants);
  const shoot = async (page, id, least, action) => { if (wants(id)) await record(page, id, length(id, least), action); };
  const H = { x: -46.6, z: -18.6 }; // where the griffin stands
  const dress = async (page, cast) => { await page.evaluate(async (look) => { const { pack } = await import('/src/avatar/looks.ts'); localStorage.setItem('gisw-open-world:look', JSON.stringify(pack(look))); }, cast); await page.reload(); await page.waitForSelector('#start-board input', { timeout: 60000 }); await page.addStyleTag({ content: STYLE }); return page; };
  const enter = async (page) => { await page.fill('#start-board input', page.nick); await page.click('#start-board button.primary'); await page.waitForSelector('#hud:not([hidden])'); };

  if (any('sport')) {
    const s = await dress(await player('s', say('Luchs', 'Lynx')), CAST.a);
    await enter(s); await s.evaluate(() => game.travel('gym')); await until(s, () => game.zone.id === 'gym'); await s.evaluate(() => game.panel.open('gym-squat')); await s.click('#panel .group .primary'); await s.waitForSelector('.modes button:not([disabled])'); await s.click('.modes .primary');
    await until(s, () => Number(document.querySelector('.camera b')?.textContent) >= 2, null, 45000);
    await shoot(s, 'sport', 8.5, () => wait(0));
    await s.context().browser().close();
  }
  const [a, b, c, d] = await Promise.all([player('a', say('Luchs', 'Lynx')).then((p) => dress(p, { ...CAST.a, hair: 0, top: 1, topColor: 2, extra: 0 })), player('b', say('Tukan', 'Toucan')).then((p) => dress(p, CAST.b)), player('c', say('Lama', 'Llama')).then((p) => dress(p, CAST.c)), player('d', say('Igel', 'Hedgehog')).then((p) => dress(p, CAST.d))]);
  await Promise.all([b, c, d].map(enter));
  await put(b, H.x + 1.5, H.z - 0.3, 0.7); await put(c, H.x + 2.8, H.z - 0.8, 0.6); await put(d, H.x + 4, H.z - 1.5, 0.5);

  const pick = async (tab, times) => { await a.click(`.looks-tabs [role=tab]:nth-child(${tab})`); for (let i = 0; i < times; i++) { await wait(330); await a.click('.looks-shape button:last-child'); } await wait(260); };
  if (wants('start')) await shoot(a, 'start', 9, async (seconds) => {
    await wait(500); await pick(2, 3); await pick(3, 7); await a.click('.looks-dots button:nth-child(6)'); await wait(500);
    await a.locator('#start-board input').pressSequentially(a.nick, { delay: 130 }); await wait(400);
    await a.hover('#start-board button.primary'); await wait(Math.max(0, seconds * 1000 - 7600)); await a.click('#start-board button.primary');
  });
  else await enter(a);
  await a.waitForSelector('#hud:not([hidden])');
  if (any('welcome', 'bye', 'call', 'games')) await until(a, () => game.others.size === 3);

  const group = async () => { await put(a, H.x + 0.4, H.z + 2.3, 0.75); await wide(a, true); };
  if (any('welcome', 'bye')) await group();
  await over(a, `<div class="title off"><b>GISW Open World</b><span>${say('Dein Campus. Deine Freunde.', 'Your campus. Your friends.')}</span></div>`);
  await shoot(a, 'welcome', 8, async (seconds) => {
    setTimeout(() => void a.evaluate(() => document.querySelector('#film .title')?.classList.remove('off')), 700);
    setTimeout(() => { for (const p of [a, b, c, d]) void wave(p, 3500); }, seconds * 1000 - 3600);
    await fly(a, seconds - 0.4, [[78, 58, 84, -40, 4, -30], [24, 28, 40, -46, 3, -26], [-27, 16, 5, -50, 3, -24], [-37, 4.6, -7.4, H.x, 2, H.z], [H.x + 5.2, 1.75, H.z + 5.6, H.x + 0.5, 1.3, H.z + 0.4]]);
  });
  await shoot(a, 'bye', 8, async (seconds) => {
    await over(a, `<div class="title off"><b>${say('Bis gleich!', 'See you soon!')}</b><span>manuelb.github.io/gisw-open-world</span></div>`);
    setTimeout(() => void a.evaluate(() => document.querySelector('#film .title')?.classList.remove('off')), 900);
    for (const p of [a, b, c, d]) setTimeout(() => void cheer(p, 6000), 300 + Math.random() * 900);
    await a.evaluate(() => { globalThis.joy?.(9); });
    await fly(a, seconds, [[H.x + 5.2, 1.75, H.z + 5.6, H.x + 0.5, 1.3, H.z + 0.4], [-38, 4.2, -8.6, H.x, 2, H.z], [-26, 22, 8, -54, 4, -28]]);
  });
  await over(a, ''); await free(a); await wide(a, false);
  // The others collect points for the leaderboard while the others are filmed.
  const points = any('games') ? Promise.all([[b, 1700], [c, 1300], [d, 2300]].map(async ([p, pause]) => { await alone(p, 'grund-math'); await solve(p, Date.now() + 66000, pause); await p.keyboard.press('Escape'); })) : null;

  if (wants('walk')) {
    await put(a, -34, -41, -2.75, 0.14); await wait(600);
    const keys = '<div class="keys"><i style="grid-area:u">↑</i><i style="grid-area:l">←</i><i style="grid-area:d">↓</i><i style="grid-area:r">→</i></div>';
    await over(a, keys);
    const press = async (key, n, ms, extra) => { await a.evaluate((n) => document.querySelectorAll('#film .keys i')[n]?.classList.add('on'), n); await a.keyboard.down(key); if (extra) await extra(); await wait(ms); await a.keyboard.up(key); await a.evaluate((n) => document.querySelectorAll('#film .keys i')[n]?.classList.remove('on'), n); };
    await shoot(a, 'walk', 6.5, async () => {
      await wait(250); await press('ArrowUp', 0, 1100, () => press('ArrowLeft', 1, 450)); await press('ArrowUp', 0, 700, () => press('ArrowRight', 3, 350));
      await over(a, '<div class="phone"><u><i></i></u><s></s></div>');
      const thumb = (x, y) => a.evaluate(([x, y]) => { const i = document.querySelector('#film .phone i'); if (i) { i.style.transition = 'transform .25s'; i.style.transform = `translate(${x}px,${y}px)`; } const s = document.querySelector('#film .phone s'); if (s) { s.style.transition = 'transform 1s'; s.style.transform = `translate(${x * 2}px,${y}px)`; } }, [x, y]);
      await a.keyboard.down('ArrowUp'); await thumb(0, -20); await wait(900); await a.keyboard.down('ArrowLeft'); await thumb(-17, -12); await wait(500); await a.keyboard.up('ArrowLeft'); await thumb(0, -20); await wait(900); await a.keyboard.up('ArrowUp'); await thumb(0, 0);
    });
    await over(a, '');
  }

  if (points) await points;
  if (wants('call')) {
    await Promise.all([b, c, d].map((p) => p.keyboard.press('Escape')));
    await put(b, -37.9, -52.4, 0.5); await put(c, -35.9, -53, -0.2); await put(d, -30, -3); await put(a, -36.6, -42.6, Math.PI, 0.13);
    await until(b, () => document.querySelectorAll('.tile:not(.own) video').length > 0); await wait(2500);
    await shoot(a, 'call', 11.5, async (seconds) => {
      const start = Date.now();
      await wait(300); await a.keyboard.down('ArrowUp'); await until(a, () => game.me.z < -49.6, null, 4500).catch(() => {}); await a.keyboard.up('ArrowUp');
      await until(a, () => document.querySelectorAll('.tile:not(.own) video').length === 2, null, 6000).catch(() => {});
      void wave(b); setTimeout(() => void wave(c), 900);
      await wait(Math.max(0, seconds * 1000 - 2600 - (Date.now() - start)));
      await a.evaluate(() => { game.me.yaw += Math.PI; game.view.yaw += Math.PI; }); await a.keyboard.down('Shift'); await a.keyboard.down('ArrowUp'); await wait(1300); await a.keyboard.up('ArrowUp'); await a.keyboard.up('Shift');
    });
  }

  if (any('quests', 'outside', 'daily')) {
    await put(b, -40, -40); await put(c, -30, -3); await put(d, -24, -44); await a.evaluate(() => { game.book.think = () => {}; }); await a.addStyleTag({ content: '#call { opacity: 0 }' });
    await put(a, H.x + 4.6, H.z + 3.9, -2.25, 0.1); await a.evaluate(() => { for (let i = 0; i < 2; i++) void game.quests.record({ t: 'visit', zone: ['grund', 'gym'][i] }); }); await wait(600);
    const tab = (n) => a.click(`#panel .tabs button:nth-child(${n})`), scroll = (y) => a.evaluate((y) => { const list = [document.querySelector('#panel'), ...document.querySelectorAll('#panel *')].find((e) => e.scrollHeight > e.clientHeight + 40 && /auto|scroll/.test(getComputedStyle(e).overflowY)); list?.scrollTo({ top: y, behavior: 'smooth' }); }, y);
    await near(a, true);
    await shoot(a, 'quests', 14, async (seconds) => {
      await wait(300); await a.keyboard.down('ArrowUp'); await until(a, ([x, z]) => Math.hypot(game.me.x - x, game.me.z - z) < 2.1, [H.x, H.z], 3000).catch(() => {}); await a.keyboard.up('ArrowUp');
      await a.evaluate(() => { const from = game.view.yaw, t0 = performance.now(), tick = () => { const t = Math.min(1, (performance.now() - t0) / 900); game.view.yaw = from - 0.75 * t * t * (3 - 2 * t); if (t < 1) requestAnimationFrame(tick); }; tick(); }); // so that the griffin is not hidden behind the player
      await wait(1700);
      await a.keyboard.press('e'); await wait(500);
      // While the book is open, all of them go to the friendship circle. It counts after five seconds.
      await Promise.all([put(a, -36.5, -59.4, Math.PI, 0.2), put(b, -38, -62.2, 0.7), put(c, -35, -62.3, -0.6), put(d, -36.5, -63.3, 0)]);
      await wait(1300); await scroll(300); await wait(1500); await scroll(800); await wait(1700);
      await a.keyboard.press('Escape'); for (const p of [b, c, d]) void cheer(p, 3000); await wait(2700);
      const feather = await a.evaluate(() => { const f = game.zone.finds.find((f) => f.id === 'campus-5') ?? game.zone.finds[0]; return f && { x: f.x, z: f.z }; });
      if (feather) { await put(a, feather.x + 2.5, feather.z + 1.6, -2.36, 0.22); await wait(500); await a.keyboard.down('ArrowUp'); await wait(620); await a.keyboard.up('ArrowUp'); }
    });
    await put(a, H.x + 4.6, H.z + 3.9, -2.25, 0.1);
    await a.evaluate(() => game.book.open('out')); await wait(400);
    await shoot(a, 'outside', 9.5, async () => { await wait(1300); await scroll(140); await wait(2100); await tab(2); await wait(1500); await scroll(170); await wait(1600); await scroll(0); await wait(400); await a.locator('.quest', { hasText: say('Müll-Mission', 'Litter mission') }).locator('.primary').click(); });
    await a.evaluate(() => game.book.open('life')); await wait(400);
    await shoot(a, 'daily', 9, async () => { await wait(1300); await a.locator('.quest .primary').first().click(); await wait(2200); await scroll(200); await wait(1600); await a.locator('.quest', { hasText: 'Seesaw' }).locator('.primary').click(); });
    await a.keyboard.press('Escape'); await a.keyboard.press('Escape'); await near(a, false);
  }

  if (wants('rooms')) {
    for (const room of ALL) { await a.evaluate((r) => game.travel(r), room); await until(a, (r) => game.zone.id === r, room); await wait(500); }
    await wide(a, true); await wait(3500); // until the confetti for the grand tour is gone
    const views = {
      kiga: [[-6, 2.2, 5.2, 0, 1, -1], [-1.5, 1.9, 4.6, 1.5, 1, -2]], grund: [[-6.5, 1.9, 5, 1, 1.1, -2], [-2.5, 1.8, 4, 3, 1.1, -3]], ober: [[-6, 2.1, 4.5, 0, 1.2, -2], [-2, 1.9, 4, 3, 1.2, -2]],
      gym: [[-9, 3, 11, 0, 1.6, -4], [-3, 2.4, 9, 2, 1.8, -6]], aula: [[12, 5.4, 11, -2, 0, -3], [4, 3.6, 10, -2, 0.6, -6]],
    }, name = { kiga: say('Kindergarten', 'Kindergarten'), grund: say('Grundschule', 'Elementary school'), ober: say('Oberschule', 'Upper school'), gym: say('Turnhalle', 'Gym'), aula: say('Aula', 'Assembly hall') };
    await a.addStyleTag({ content: '#fade { transition: none !important }' });
    await a.evaluate(() => { game.videos.allowed = null; }); // shows the ▶ signs, but nothing is loaded from YouTube
    await a.evaluate((r) => game.travel(r), ALL[0]); await wait(700);
    await shoot(a, 'rooms', 13, async (seconds) => {
      const each = seconds / ALL.length;
      for (const room of ALL) {
        const start = Date.now();
        if (room !== ALL[0]) await a.evaluate((r) => game.travel(r), room);
        await over(a, `<div class="name">${name[room]}</div>`);
        await fly(a, each - (Date.now() - start) / 1000 - 0.04, views[room].map(([x, y, z, tx, ty, tz]) => [x + OX[room], y, z, tx + OX[room], ty, tz]), false);
      }
    });
    await a.evaluate(() => { game.videos.allowed = false; }); await over(a, ''); await free(a); await wide(a, false);
  }

  if (wants('games')) {
    await Promise.all([a, b].map(async (p) => { await p.evaluate(() => game.travel('grund')); await until(p, () => game.zone.id === 'grund'); }));
    await put(a, OX.grund - 5, 3); await put(b, OX.grund + 5, 3);
    await a.evaluate(() => game.panel.open('grund-math')); await b.evaluate(() => game.panel.open('grund-math'));
    await a.waitForSelector('.modes'); await a.click('.modes button:nth-child(3)');
    await b.waitForSelector('.rounds:not([hidden]) button'); await b.click('.rounds button');
    await until(a, () => document.querySelectorAll('.names li').length === 2); await a.click('#panel .primary');
    await a.waitForSelector('.question span', { timeout: 15000 });
    await near(a, true);
    const other = solve(b, Date.now() + 14000, 1300);
    await shoot(a, 'games', 13, async (seconds) => {
      await solve(a, Date.now() + (seconds - 4.6) * 1000, 620);
      await a.evaluate(() => game.panel.leaderboards('grund-math'));
      await wait(1500); await a.evaluate(() => document.querySelector('.ranks li')?.scrollIntoView({ block: 'center', behavior: 'smooth' }));
    });
    await other;
  }
}
