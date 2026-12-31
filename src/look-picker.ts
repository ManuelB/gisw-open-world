import './avatar.css';
import * as THREE from 'three';
import { Avatar, LOOKS } from './avatar';
import { BAGS, EYES, HAIR_COLORS, HAIRS, LOW_COLORS, type Look, NAMES, pack, randomLook, SCARF_COLORS, SHOE_COLORS, SIZES, SKINS, TOP_COLORS, unpack } from './avatar/looks';
import { el, load } from './dom';
import { say, t } from './i18n';

/** The look from the last visit, or a random one */
export const firstLook = (): number => { const saved = load('look'); return saved === null ? randomLook() : Math.floor(Math.abs(Number(saved))) % LOOKS || 0; };

type Key = keyof Look;
/** Shapes are changed with arrows, colours with dots. `view`: what the picture shows while somebody chooses. */
interface Tab { icon: string; title: string; view: 'face' | 'body' | 'back'; shape: Key; colors: [Key, string, (look: Look) => string[]][] }
const word = (pair: string): string => { const [de, en] = pair.split('|') as [string, string]; return say(de, en); };
const TABS: Tab[] = [
  { icon: '🙂', title: say('Gesicht', 'Face'), view: 'face', shape: 'extra', colors: [['skin', say('Haut', 'Skin'), () => SKINS], ['eyes', say('Augen', 'Eyes'), () => EYES]] },
  { icon: '💇', title: say('Haare', 'Hair'), view: 'face', shape: 'hair', colors: [['hairColor', say('Farbe', 'Colour'), (look) => (HAIRS[look.hair] === 'scarf' ? SCARF_COLORS : HAIR_COLORS)]] },
  { icon: '👕', title: say('Oberteil', 'Top'), view: 'body', shape: 'top', colors: [['topColor', say('Farbe', 'Colour'), () => TOP_COLORS]] },
  { icon: '👖', title: say('Hose oder Rock und Schuhe', 'Trousers or skirt and shoes'), view: 'body', shape: 'low', colors: [['lowColor', say('Farbe', 'Colour'), () => LOW_COLORS], ['shoes', say('Schuhe', 'Shoes'), () => SHOE_COLORS]] },
  { icon: '🎒', title: say('Rucksack', 'Backpack'), view: 'back', shape: 'bag', colors: [['bag', say('Farbe', 'Colour'), () => BAGS.map(([a]) => a)]] },
];
const nameOf = (key: Key, look: Look, i: number): string => (key === 'skin' ? say(`Hautton ${i + 1}`, `Skin tone ${i + 1}`) : word(NAMES[key === 'hairColor' && HAIRS[look.hair] === 'scarf' ? 'scarfColor' : key][i]!));

/** Part of the start screen where players choose what they look like. `restore` puts the size of the big picture back. */
export function lookPicker(first: number, change: (look: number) => void, renderer: () => THREE.WebGLRenderer, restore: () => void): HTMLElement {
  let look = unpack(first), tab = TABS[0]!;
  const picture = el('canvas', { width: 240, height: 360, 'aria-hidden': 'true' }), stage = preview(picture, first, renderer, restore), options = el('div', { class: 'looks-options', role: 'tabpanel' });
  const set = (next: Look, joy = false) => { look = next; const number = pack(look); change(number); stage.show(number, joy); draw(); };
  const tabs = TABS.map((one) => el('button', { type: 'button', role: 'tab', title: one.title, 'aria-label': one.title, onclick: () => { tab = one; stage.look(one.view); draw(); } }, one.icon));
  const dice = el('button', { type: 'button', class: 'looks-dice', title: t('newLook'), 'aria-label': t('newLook'), onclick: () => set(unpack(randomLook()), true) }, '🎲');

  function draw(): void {
    const focus = document.activeElement?.getAttribute('data-look');
    tabs.forEach((button, i) => { button.setAttribute('aria-selected', String(TABS[i] === tab)); button.tabIndex = TABS[i] === tab ? 0 : -1; });
    const { shape } = tab, step = (by: number) => set({ ...look, [shape]: (look[shape] + by + SIZES[shape]) % SIZES[shape] });
    const arrow = (by: number, text: string, label: string) => el('button', { type: 'button', 'data-look': `arrow${by}`, 'aria-label': `${tab.title}: ${label}`, onclick: () => step(by) }, text);
    options.setAttribute('aria-label', tab.title);
    options.replaceChildren(
      el('div', { class: 'looks-shape' }, arrow(-1, '◀', say('zurück', 'previous')), el('strong', { 'aria-live': 'polite' }, nameOf(shape, look, look[shape])), arrow(1, '▶', say('weiter', 'next'))),
      ...tab.colors.map(([key, title, list]) => dots(key, title, list(look))));
    if (focus) options.querySelector<HTMLElement>(`[data-look="${focus}"]`)?.focus();
  }
  const dots = (key: Key, title: string, colors: string[]) => {
    const row = el('div', { class: 'looks-dots', role: 'radiogroup', 'aria-label': title }, ...colors.map((color, i) => {
      const dot = el('button', { type: 'button', role: 'radio', 'data-look': `${key}${i}`, title: nameOf(key, look, i), 'aria-label': `${title}: ${nameOf(key, look, i)}`, 'aria-checked': String(look[key] === i), tabIndex: look[key] === i ? 0 : -1, onclick: () => set({ ...look, [key]: i }) });
      dot.style.setProperty('--dot', color);
      return dot;
    }));
    walk(row);
    return row;
  };
  const bar = el('div', { class: 'looks-tabs' }, el('div', { role: 'tablist', 'aria-label': say('Aussehen', 'Appearance') }, ...tabs), dice);
  walk(bar.firstElementChild as HTMLElement);
  draw();
  return el('div', { class: 'looks' }, bar, el('div', { class: 'looks-body' }, picture, options));
}
/** Arrow keys go from button to button within a row and choose at once. */
function walk(row: HTMLElement): void {
  row.addEventListener('keydown', (event) => {
    const by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key], all = [...row.querySelectorAll('button')], at = all.indexOf(document.activeElement as HTMLButtonElement);
    if (!by || at < 0) return;
    event.preventDefault();
    const next = all[(at + by + all.length) % all.length]!;
    next.focus(); next.click();
  });
}

interface Stage { show(look: number, joy: boolean): void; look(view: Tab['view']): void }
const VIEWS = { face: { y: 1.25, size: 0.86, yaw: 0 }, body: { y: 0.79, size: 1.78, yaw: 0 }, back: { y: 0.9, size: 1.35, yaw: Math.PI - 0.5 } };
/** The character moves and turns in its own small picture. It stops for good when the start screen is gone. */
function preview(canvas: HTMLCanvasElement, first: number, big: () => THREE.WebGLRenderer, restore: () => void): Stage {
  const avatar = new Avatar(first, ' '), small = new THREE.Scene(), eye = new THREE.PerspectiveCamera(24, canvas.width / canvas.height, 0.1, 20), at = { ...VIEWS.body }, floor = new THREE.Mesh(new THREE.CircleGeometry(0.42, 48), new THREE.MeshBasicMaterial({ color: '#0b2329', transparent: true, opacity: 0.35 }));
  let view: Tab['view'] = 'body', own: THREE.WebGLRenderer | null = null, turned = 0, held = false, x = 0, last = 0, joy = 0;
  const sun = new THREE.DirectionalLight('#fff2dc', 2.6), rim = new THREE.DirectionalLight('#bfe4ff', 1.6);
  sun.position.set(1.5, 2.2, 3); rim.position.set(-2, 2, -2.5); floor.rotation.x = -Math.PI / 2; floor.position.y = 0.002;
  avatar.hideLabel();
  small.add(avatar.group, floor, sun, rim, new THREE.HemisphereLight('#f2f8ff', '#a08a68', 2.1));
  const place = () => { const d = at.size / 2 / Math.tan((eye.fov / 2) * (Math.PI / 180)); eye.position.set(0, at.y + d * 0.1, d); eye.lookAt(0, at.y, 0); };
  try {
    own = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    own.toneMapping = THREE.ACESFilmicToneMapping;
  } catch { /* No second picture on this device: then one without movement, drawn by the big one */ }

  const still = () => {
    const target = canvas.getContext('2d'), r = big();
    if (!target) return;
    avatar.group.rotation.y = VIEWS[view].yaw + 0.35; Object.assign(at, VIEWS[view]); avatar.update(0.016, 0); place();
    r.setPixelRatio(1); r.setSize(canvas.width, canvas.height, false);
    small.background = new THREE.Color('#2f6470'); r.render(small, eye);
    target.drawImage(r.domElement, 0, 0); restore();
  };
  const frame = (now: number) => {
    // Hidden once and never shown again: the start screen only comes back with a new page.
    if (last && !canvas.getClientRects().length) { avatar.dispose(); floor.geometry.dispose(); floor.material.dispose(); own!.dispose(); own!.forceContextLoss(); return; }
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000), k = last ? 1 - Math.exp(-dt * 7) : 1, goal = VIEWS[view];
    last = now;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!held) turned *= Math.exp(-dt * 0.5);
    at.y += (goal.y - at.y) * k; at.size += (goal.size - at.size) * k; at.yaw += (goal.yaw - at.yaw) * k;
    avatar.group.rotation.y = at.yaw + turned + (calm ? 0.3 : Math.sin(now * 0.0007) * 0.75);
    avatar.anim = now < joy ? 'cheer' : '';
    avatar.update(dt, 0);
    place();
    const ratio = Math.min(2, devicePixelRatio), w = canvas.clientWidth, h = canvas.clientHeight;
    if (own!.getPixelRatio() !== ratio || canvas.width !== Math.floor(w * ratio) || canvas.height !== Math.floor(h * ratio)) { own!.setPixelRatio(ratio); own!.setSize(w, h, false); eye.aspect = w / h; eye.updateProjectionMatrix(); }
    own!.render(small, eye);
  };
  canvas.addEventListener('pointerdown', (event) => { held = true; x = event.clientX; canvas.setPointerCapture(event.pointerId); });
  canvas.addEventListener('pointermove', (event) => { if (held) { turned += (event.clientX - x) * 0.02; x = event.clientX; } });
  for (const end of ['pointerup', 'pointercancel']) canvas.addEventListener(end, () => { held = false; });
  if (own) requestAnimationFrame(frame); else { still(); setTimeout(still, 2500); }
  return {
    show(look, happy) { avatar.wear(look); if (happy) joy = performance.now() + 1100; if (!own) still(); },
    look(next) { view = next; turned = 0; if (!own) still(); },
  };
}
