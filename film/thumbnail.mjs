// The picture that stands for the film on YouTube: node film/thumbnail.mjs <url of a dev server started with VITE_RELAYS> <folder> [de|en]
// Real figures of the game, cut out and very large, in front of the real campus. Why it looks like this: docs/FORSCHUNG.md
import { chromium } from 'playwright-core';
import { CAST } from './cast.mjs';

const [URL, OUT, LANG = 'de'] = process.argv.slice(2), DE = LANG === 'de', W = 1280, H = 720;
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=vulkan', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: W, height: H }, locale: DE ? 'de-DE' : 'en-US' });
page.on('pageerror', (e) => console.log(e.message));
await page.addInitScript(() => localStorage.setItem('gisw-open-world:film', 'offered'));
await page.goto(`${URL}#raum=THUMBNAIL2`); await page.click('#start-board button.primary'); await page.waitForSelector('#hud:not([hidden])');
const cut = await page.evaluate(async ([CAST, W, H]) => {
  const deps = performance.getEntriesByType('resource').map((r) => r.name), THREE = await import(deps.find((u) => /deps\/three\.js/.test(u)));
  const [{ Avatar }, { Mascot }, { pack }] = await Promise.all([import('/src/avatar.ts'), import('/src/mascot.ts'), import('/src/avatar/looks.ts')]);
  const { scene, me } = game, renderer = game.renderer(), wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
  // Where they stand, which way they look and what they do. They look straight at whoever sees the picture.
  // A child that has just begun to wave laughs with open eyes, and the arm is not yet in the way of the words.
  let seed = 7; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; // the same picture every time
  const at = { x: -40, z: -8 }, cast = [
    { figure: new Avatar(pack(CAST.a), ''), x: -0.5, z: 0.7, yaw: 0.12, anim: 'wave', stop: 0.05 },
    { figure: new Mascot(), x: 0.03, z: -0.2, yaw: -0.34, anim: 'cheer', stop: 1.93 },
  ];
  Object.assign(me, { x: at.x, z: at.z + 6 }); // brings the shadows here
  const y = game.zone.ground?.(at.x, at.z) ?? 0;
  for (const c of cast) { c.figure.group.position.set(at.x + c.x, y, at.z + c.z); c.figure.group.rotation.y = c.yaw; scene.add(c.figure.group); }
  await wait(4500); // models and surroundings load
  for (const c of cast) {
    const live = (seconds) => { for (let t = 0; t < seconds; t += 1 / 60) { c.figure.unseen = c.figure.away = 0; c.figure.update(1 / 60, 0); } }; // whoever is not seen does not move
    live(3); c.figure.anim = c.anim; live(c.stop);
    c.figure.group.traverse((o) => { if (o.isSprite) o.visible = false; }); }
  await wait(300);
  const frame = renderer.render.bind(renderer); renderer.render = () => {}; // the game itself pauses
  renderer.setPixelRatio(2); renderer.setSize(W, H, false);
  const picture = (camera) => { frame(scene, camera); return renderer.domElement.toDataURL('image/png'); };
  const near = new THREE.PerspectiveCamera(24, W / H, 0.1, 400), far = new THREE.PerspectiveCamera(38, W / H, 0.5, 900);
  near.position.set(at.x - 0.77, y + 1.3, at.z + 3.5); near.lookAt(at.x - 0.77, y + 1.25, at.z);
  far.position.set(40, 40, 46); far.lookAt(-44, -6, -34);
  const figures = picture(near), mine = new Set(cast.map((c) => c.figure.group)), seen = scene.children.map((o) => [o, o.visible]);
  for (const g of mine) g.visible = false;
  const campus = picture(far);
  // The same view once more, figures white and everything else black: that is the stencil.
  for (const [o] of seen) o.visible = mine.has(o);
  const { background, fog } = scene; scene.background = new THREE.Color(0); scene.fog = null; const tone = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping;
  for (const g of mine) g.traverse((o) => { if (o.isMesh) o.material = new THREE.MeshBasicMaterial({ color: '#fff', fog: false }); });
  const stencil = picture(near);
  Object.assign(scene, { background, fog }); renderer.toneMapping = tone;
  // Cut the figures out
  const load = async (src) => { const i = new Image(); i.src = src; await i.decode(); return i; }, canvas = document.createElement('canvas'), c = canvas.getContext('2d', { willReadFrequently: true });
  const read = async (src) => { const i = await load(src); canvas.width = i.width; canvas.height = i.height; c.drawImage(i, 0, 0); return c.getImageData(0, 0, i.width, i.height); };
  const mask = await read(stencil), image = await read(figures);
  for (let i = 0; i < mask.data.length; i += 4) image.data[i + 3] = mask.data[i];
  c.putImageData(image, 0, 0);
  return { figures: canvas.toDataURL('image/png'), campus };
}, [CAST, W, H]);
const words = DE ? ['Deine', 'Schule', 'in 3D!'] : ['Your', 'school', 'in 3D!'];
page.removeAllListeners('pageerror'); // the game misses its page from here on
await page.setContent(`<style>
  @font-face { font-family: Big; src: url(${URL}node_modules/@fontsource/andika/files/andika-latin-700-normal.woff2); }
  body { margin: 0; width: ${W}px; height: ${H}px; overflow: hidden; position: relative; background: #1f4851; }
  img { position: absolute; inset: 0; width: 100%; height: 100%; }
  .campus { filter: blur(1.6px) saturate(1.25) brightness(.95); transform: scale(1.03); }
  .shade { position: absolute; inset: 0; background: linear-gradient(90deg, #0c2a3199, #0c2a3140 45%, #0c2a3100 65%); }
  .figures { filter: saturate(1.12) contrast(1.04) drop-shadow(4px 0 0 #fff) drop-shadow(-4px 0 0 #fff) drop-shadow(0 4px 0 #fff) drop-shadow(0 -4px 0 #fff) drop-shadow(0 10px 22px #0008); }
  .text { position: absolute; left: 40px; top: 88px; font: 700 158px/1 Big, sans-serif; letter-spacing: -.03em; color: #fff; -webkit-text-stroke: 22px #0c2a31; paint-order: stroke fill; text-shadow: 0 10px 24px #0009; text-transform: uppercase; }
  .text div:last-child { color: #ffd02e; font-size: 1.24em; }
</style><img class="campus" src="${cut.campus}"><div class="shade"></div><img class="figures" src="${cut.figures}"><div class="text">${words.map((l) => `<div>${l}</div>`).join('')}</div>`);
await page.evaluate(async () => { await document.fonts.ready; await document.fonts.load('700 100px Big'); await Promise.all([...document.images].map((i) => i.decode())); });
await page.screenshot({ path: `${OUT}/thumbnail-${LANG}.jpg`, type: 'jpeg', quality: 93 });
await browser.close();
