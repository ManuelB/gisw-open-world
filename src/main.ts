import '@fontsource/andika/latin-400.css';
import '@fontsource/andika/latin-700.css';
import './style.css';
import * as THREE from 'three';
import { $, el, load, save, toast } from './dom';
import { play, setSound, soundOn } from './audio';
import { lang, say, t } from './i18n';
import { ANIMS, Avatar } from './avatar';
import { Calls } from './call';
import { FeedbackPanel } from './feedback';
import { firstLook, lookPicker } from './look-picker';
import { STATIONS } from './games/stations';
import { Videos } from './learn/videos';
import { Mascot } from './mascot';
import { Motion } from './motion';
import { GamePanel } from './games/panel';
import { Rounds } from './games/rounds';
import { Net, newRoomCode, roomCode } from './net';
import { placeOf } from './place';
import { cleanText, type Position, type Profile } from './protocol';
import { confetti, QuestBook } from './quests/book';
import { FEATHERS, questById, rank } from './quests/catalog';
import { invitedBy } from './quests/invites';
import { Quests } from './quests/quests';
import { agree, hasConsent, track, withdraw } from './stats';
import { skyImage } from './world/assets';
import { CIRCLE, MASCOT, PLAN } from './world/campus';
import { collide, inside, STEP, ZONES, type Spot, type Zone, type ZoneId } from './world/kit';

declare const __VERSION__: string; // see vite.config.ts
document.documentElement.lang = lang;
const WALK = 3.6, RUN = 8, MEET_M = 4, WAVE_M = 14, RADIUS = 0.35;

interface Other { avatar: Avatar; profile: Profile; at: Position | null; motion: Motion; x: number; y: number; z: number; waveUntil: number; stars: number }

const isTouch = matchMedia('(pointer: coarse)').matches;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(62, 1, 0.1, 700);
let renderer: THREE.WebGLRenderer;
const SUN_FROM = [45, 80, 55] as const;
const sun = new THREE.DirectionalLight('#fff0d0', 2.6);
const sky = new THREE.HemisphereLight('#dcecff', '#8a7a58', 1.7);
let zone: Zone;
const PLACES: Record<ZoneId, () => Promise<{ build(): Promise<Zone> }>> = {
  campus: () => import('./world/campus'), kiga: () => import('./world/rooms/kiga'), grund: () => import('./world/rooms/grund'), ober: () => import('./world/rooms/ober'), gym: () => import('./world/rooms/gym'), aula: () => import('./world/rooms/aula'),
};

const net = new Net();
const rounds = new Rounds(net);
const others = new Map<string, Other>();
const me = { x: 0, y: 0, z: 0, yaw: Math.PI, speed: 0, vx: 0, vz: 0, avatar: null as Avatar | null, profile: { name: '', id: '00000', look: 0 } as Profile, anim: 0, phase: 0, waveUntil: 0, cheerUntil: 0 };
const cheer = () => { me.cheerUntil = performance.now() + 2200; };
const view = { yaw: 0, pitch: 0.22, distance: 5.2 };
let started = false, dnd = load('dnd') === 'on';

const label = (p: Profile) => p.name || `${t('user')} ${p.id}`;
/** On the sign above the head: the rank from the quests as well, if the signature is right */
const sign = (p: Profile, stars: number) => (stars > 1 ? `${rank(stars)[1]} ${label(p)}` : label(p));
const nameOf = (user: string) => (user === net.self ? label(me.profile) : others.has(user) ? label(others.get(user)!.profile) : t('user'));

/** On the public campus anybody can come along. `false`: there, both have to press a button first. Private rooms always start by themselves. */
const PUBLIC_TALK = false;
const talksByItself = () => PUBLIC_TALK || !!roomCode();
const calls = new Calls({
  net, nameOf, me, others: () => new Map([...others].filter(([user]) => distance(user) < Infinity)),
  auto: () => !dnd && talksByItself() && !document.querySelector('#panel:not([hidden]) .film'),
});
const panel = new GamePanel({ rounds, nameOf, get self() { return net.self; }, move: (exercise, phase) => { me.anim = Math.max(0, ANIMS.indexOf(exercise)); me.phase = phase; },
  finished: (result) => void quests.record({ t: 'game', ...result }), teamGoal: ({ ref, station, players }) => { cheer(); void quests.team(ref, station, players); } });
const quests = new Quests(net, { load: () => load('quests'), save: (text) => save('quests', text) });
const feedback = new FeedbackPanel({
  show: (title, ...content) => { keys.clear(); simplePanel(title, ...content); }, close: () => closePanel(), microphone: () => calls.microphone(), quiet: (on) => calls.quiet(on),
  place: () => placeOf(zone.id, zone.group.position.x, me, view, 1 / pace, __VERSION__),
});
const book = new QuestBook({ quests, show: (title, ...content) => simplePanel(title, ...content), isOpen: () => panel.isOpen });

function distance(user: string): number {
  const other = others.get(user);
  return other?.at && other.at.zone === ZONES.indexOf(zone.id) ? Math.hypot(other.x - me.x, other.z - me.z) : Infinity;
}

// ---------------------------------------------------------------- World

let mirrors: THREE.PMREMGenerator;
async function setup(): Promise<void> {
  renderer = new THREE.WebGLRenderer({ canvas: $<HTMLCanvasElement>('world'), antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  mirrors = new THREE.PMREMGenerator(renderer);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(isTouch ? 1024 : 2048);
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.05;
  scene.add(sun, sun.target, sky);
  resize();
  addEventListener('resize', resize);
  const campus = (await loadZone('campus')).zone;
  campus.group.add(greif.group);
  campus.spots.push({ x: greif.at.x, z: greif.at.z, r: 2.6, talk: true });
  await enter(campus, scatter(campus, campus.spawn, 1.6));
}

interface Ready { zone: Zone; env: THREE.Texture | null }
const ready = new Map<ZoneId, Promise<Ready>>();
/** Rooms are only loaded when somebody comes near them. */
function loadZone(id: ZoneId): Promise<Ready> {
  let entry = ready.get(id);
  if (!entry) {
    entry = PLACES[id]().then((m) => m.build()).then(async (built) => {
      const env = built.light.env ? await skyImage(built.light.env).then((image) => mirrors.fromEquirectangular(image).texture, () => null) : null;
      built.group.visible = false;
      scene.add(built.group);
      return { zone: built, env };
    });
    ready.set(id, entry);
    entry.catch(() => ready.delete(id));
  }
  return entry;
}
/** Slow devices get a coarser picture instead of a jerky one. */
let sharpness = 1, slowFrames = 0;
/** Seconds per picture, averaged over the last few */
let pace = 1 / 60;
function adapt(dt: number): void {
  if (document.hidden || dt > 0.099) return;
  pace += (dt - pace) * 0.05;
  slowFrames = dt > 1 / 32 ? slowFrames + 1 : Math.max(0, slowFrames - 0.5);
  if (slowFrames > 45 && sharpness > 0.5) { sharpness -= 0.17; slowFrames = 0; resize(); }
}
function resize(): void {
  renderer.setPixelRatio(Math.min(devicePixelRatio, isTouch ? 1.5 : 2) * sharpness);
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
/** Puts the sun in front of the hall and returns the smallest frame that holds all of it */
function shadowOf({ from, to }: NonNullable<Zone['light']['hall']>, sunFrom: readonly [number, number, number]) {
  const low = new THREE.Vector3(...from), high = new THREE.Vector3(...to);
  sun.target.position.addVectors(low, high).multiplyScalar(0.5);
  sun.position.copy(sun.target.position).add(new THREE.Vector3(...sunFrom));
  const seen = new THREE.Box3(low, high).applyMatrix4(new THREE.Matrix4().lookAt(sun.position, sun.target.position, sun.up).setPosition(sun.position).invert());
  return { left: seen.min.x, right: seen.max.x, bottom: seen.min.y, top: seen.max.y, near: Math.max(0.5, -seen.max.z - 1), far: -seen.min.z + 1 };
}
/** Nobody arrives in the middle of somebody else. */
function scatter(place: Zone, at: Zone['spawn'], reach: number): Zone['spawn'] {
  const a = Math.random() * 2 * Math.PI, r = Math.sqrt(Math.random()) * reach, [x, z] = collide(place, at.x + Math.sin(a) * r, at.z + Math.cos(a) * r, 0.35);
  return { x, z, yaw: at.yaw };
}
async function enter(next: Zone, at: { x: number; z: number; yaw: number }): Promise<void> {
  if (zone) zone.group.visible = false;
  zone = next;
  zone.group.visible = true;
  const { light } = zone, indoors = zone.id !== 'campus', reach = indoors ? 18 : 45;
  Object.assign(me, { x: at.x, z: at.z, yaw: at.yaw, y: zone.ground?.(at.x, at.z) ?? 0 });
  view.yaw = at.yaw;
  view.distance = indoors ? 4 : 5.2;
  scene.background = new THREE.Color(light.background ?? '#14333a');
  scene.fog = light.fog ? new THREE.Fog(light.fog.color, light.fog.near, light.fog.far) : null;
  scene.environment = (await loadZone(zone.id)).env;
  scene.environmentIntensity = light.envIntensity ?? 1;
  sky.intensity = light.sky;
  sun.intensity = light.sun;
  renderer.toneMappingExposure = light.exposure ?? 0.95;
  Object.assign(sun.shadow.camera, light.hall ? shadowOf(light.hall, light.sunFrom ?? SUN_FROM) : { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: 220 });
  sun.shadow.camera.updateProjectionMatrix();
  $('zone').textContent = t(`zone_${zone.id}`);
  $('map').hidden = indoors;
  hideFound();
  if (started) void quests.record({ t: 'visit', zone: zone.id });
}
let travelling = false;
/** Through a door, or straight to a room from the menu */
async function travel(to: ZoneId): Promise<void> {
  if (travelling) return;
  travelling = true;
  const from = zone.id;
  play('door');
  $('fade').textContent = '';
  $('fade').classList.add('on');
  const hint = setTimeout(() => { $('fade').textContent = t('loadingZone', t(`zone_${to}`)); }, 500);
  try {
    const [{ zone: next }] = await Promise.all([loadZone(to), new Promise((ok) => setTimeout(ok, 200))]);
    let at = next.spawn;
    // The door that leads back. The upper school has none to the outside: from there people come out of the main entrance.
    const door = next.spots.find((s) => s.to === from) ?? (from === 'campus' ? undefined : next.spots.find((s) => s.to === 'aula'));
    if (door && to !== 'campus' && door.yaw !== undefined) at = { x: door.x, z: door.z, yaw: door.yaw };
    else if (door && to === 'campus') {
      // Look away from the building
      const yaw = [door.yaw ?? 0, 0, 1, 2, 3, 4, 5, 6, 7].map((i, k) => (k ? (i * Math.PI) / 4 : i)).find((a) => !next.walls.some((ring) => [2, 5, 9].some((d) => inside(door.x + Math.sin(a) * d, door.z + Math.cos(a) * d, ring)))) ?? 0;
      at = { x: door.x, z: door.z, yaw };
    }
    await enter(next, scatter(next, at, 0.7));
    // Uploads the new textures while the screen is still dark
    placeCamera();
    renderer.render(scene, camera);
    track('room_enter', { room: to });
  } catch (error) {
    console.warn('Room:', error);
    toast(t('loadFail'));
  }
  clearTimeout(hint);
  $('fade').classList.remove('on');
  travelling = false;
}

// ---------------------------------------------------------------- Quests in the world

const found = () => new Set(quests.entries.flatMap((e) => (e.fact.t === 'find' ? [e.fact.id] : [])));
function hideFound(): void { const have = found(); for (const find of zone.finds) find.mesh.visible = !have.has(find.id); }
function lookForFeathers(): void {
  for (const { id, x, y, z, mesh } of zone.finds) {
    if (!mesh.visible || Math.hypot(x - me.x, z - me.z) > 1.3 || Math.abs(y - me.y - 0.8) > 1.6) continue;
    mesh.visible = false;
    play('good');
    cheer();
    void quests.record({ t: 'find', id }).then((reason) => { if (!reason) toast(`🪶 ${say('Du hast eine goldene Feder gefunden!', 'You found a golden feather!')} ${quests.state.count.get('feathers-all')} / ${FEATHERS}`); });
  }
}
/** Three players who stand in the circle together for five seconds */
let circleSince = 0, circleDay = '';
function watchCircle(now: number): void {
  const within = (x: number, z: number) => Math.hypot(x - CIRCLE.x, z - CIRCLE.z) < CIRCLE.r + 0.4, day = new Date().toDateString();
  const users = zone.id === 'campus' && within(me.x, me.z) && circleDay !== day ? [...others].filter(([, o]) => o.at?.zone === 0 && within(o.x, o.z)).map(([user]) => user) : [];
  if (users.length < 2) { circleSince = 0; return; }
  circleSince ||= now;
  if (now - circleSince < 5000) return;
  circleDay = day;
  circleSince = 0;
  toast(`⭕ ${say('Ihr steht im Freundschaftskreis!', 'You are in the friendship circle!')}`);
  void quests.circle(users);
}
function tracker(): void {
  const q = book.pinned, line = $('tracker');
  line.hidden = !q || quests.state.done.has(q.id);
  if (q) line.textContent = `📌 ${q.icon} ${q.title}: ${quests.state.count.get(q.id) ?? 0} / ${q.goal}`;
}
/** The griffin of the quests. It stands where everybody arrives, turns to whoever comes close and explains the quest book. */
const greif = Object.assign(new Mascot(), { at: MASCOT, joy: 0 });
function greet(dt: number): void {
  if (zone.id !== 'campus') return;
  const { at, group } = greif, dx = me.x - at.x, dz = me.z - at.z, near_ = Math.hypot(dx, dz) < 7;
  greif.joy = Math.max(0, greif.joy - dt);
  group.position.set(at.x, zone.ground?.(at.x, at.z) ?? 0, at.z);
  group.rotation.y = turn(group.rotation.y, near_ ? Math.atan2(dx, dz) : at.yaw, 1 - Math.exp(-dt * 4));
  greif.anim = greif.joy ? 'cheer' : Math.hypot(dx, dz) < 2.6 ? 'talk' : 'idle';
  greif.update(dt);
}
quests.onChange = tracker;
quests.onDone = (quest) => {
  play('win');
  confetti();
  cheer();
  greif.joy = 4;
  toast(`⭐ ${say('Quest geschafft:', 'Quest complete:')} ${quest.title}`);
  if (quest.track === 'story') track('quest_done', { quest: quest.id }); // what players do in real life stays on their device
  if (quest.think && quest.track === 'story') setTimeout(() => { if (!panel.isOpen) book.think(quest); }, 2500);
  if (started && net.self) void quests.sign(me.profile, net.self).then((p) => net.introduce(p));
};

// ---------------------------------------------------------------- Input

const keys = new Set<string>();
const stick = { id: -1, x0: 0, y0: 0, x: 0, y: 0 };
let looking = -1, lookX = 0, lookY = 0;
const typing = () => /^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName ?? '');

function listen(): void {
  addEventListener('keydown', (event) => {
    if (!started) return;
    if (event.key === 'Escape' && panel.isOpen) return closePanel();
    if (typing() || panel.isOpen || event.ctrlKey || event.metaKey || event.altKey) return;
    if (/^Arrow|^Space$/.test(event.code)) event.preventDefault();
    if (event.code === 'KeyE' && !event.repeat) use();
    keys.add(event.code);
  });
  addEventListener('keyup', (event) => keys.delete(event.code));
  addEventListener('blur', () => keys.clear());
  // In the background the loop stands still. Without a last word the others would see us walk on.
  document.addEventListener('visibilitychange', () => { if (started && document.hidden) { keys.clear(); me.vx = me.vz = 0; tell(0, true); } });
  const canvas = $('world');
  canvas.addEventListener('pointerdown', (event) => {
    if (!started) return;
    canvas.focus();
    canvas.setPointerCapture(event.pointerId);
    if (event.pointerType !== 'mouse' && event.clientX < innerWidth * 0.45 && event.clientY > innerHeight * 0.3 && stick.id < 0) {
      Object.assign(stick, { id: event.pointerId, x0: event.clientX, y0: event.clientY, x: 0, y: 0 });
      drawStick();
    } else { looking = event.pointerId; lookX = event.clientX; lookY = event.clientY; }
  });
  canvas.addEventListener('pointermove', (event) => {
    if (event.pointerId === stick.id) {
      const dx = (event.clientX - stick.x0) / 45, dy = (event.clientY - stick.y0) / 45, l = Math.max(1, Math.hypot(dx, dy));
      stick.x = dx / l; stick.y = dy / l;
      drawStick();
    } else if (event.pointerId === looking) {
      view.yaw -= (event.clientX - lookX) * 0.006;
      view.pitch = Math.min(1.1, Math.max(-0.15, view.pitch + (event.clientY - lookY) * 0.004));
      lookX = event.clientX; lookY = event.clientY;
    }
  });
  const release = (event: PointerEvent) => {
    if (event.pointerId === stick.id) { Object.assign(stick, { id: -1, x: 0, y: 0 }); drawStick(); }
    if (event.pointerId === looking) looking = -1;
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('wheel', (event) => { view.distance = Math.min(12, Math.max(2, view.distance * (1 + event.deltaY * 0.001))); }, { passive: true });
  $('prompt').addEventListener('click', use);
}
function drawStick(): void {
  $('stick').hidden = stick.id < 0;
  const box = $('stick').getBoundingClientRect(), dot = $('stick').firstElementChild as HTMLElement;
  dot.style.left = `${stick.x0 - box.left}px`; dot.style.top = `${stick.y0 - box.top}px`;
  dot.style.setProperty('--x', `${50 + stick.x * 30}%`); dot.style.setProperty('--y', `${50 + stick.y * 30}%`);
}

let near: Spot | null = null;
const videos = new Videos(() => $('world').focus());
function use(): void {
  if (!near || panel.isOpen || travelling) return;
  if (near.to) void travel(near.to);
  else if (near.talk) book.open('story');
  else { keys.clear(); panel.open(near.station!); }
}

// ---------------------------------------------------------------- Loop

function move(dt: number): void {
  const pressed = (...codes: string[]) => (codes.some((c) => keys.has(c)) ? 1 : 0);
  let x = pressed('KeyD', 'ArrowRight') - pressed('KeyA', 'ArrowLeft') + stick.x, y = pressed('KeyW', 'ArrowUp') - pressed('KeyS', 'ArrowDown') - stick.y;
  const strength = Math.min(1, Math.hypot(x, y));
  if (strength < 0.12 || panel.isOpen || travelling) { me.speed = me.vx = me.vz = 0; return; }
  const l = Math.hypot(x, y);
  x /= l; y /= l;
  const run = keys.has('ShiftLeft') || keys.has('ShiftRight') || (stick.id >= 0 && strength > 0.92);
  const speed = (run ? RUN : WALK) * strength, s = Math.sin(view.yaw), c = Math.cos(view.yaw);
  const dx = s * y - c * x, dz = c * y + s * x;
  me.yaw = turn(me.yaw, Math.atan2(dx, dz), 1 - Math.exp(-dt * 14));
  // Without the mouse, the view slowly follows.
  if (looking < 0) view.yaw = turn(view.yaw, me.yaw, dt * 1.1 * Math.max(0, Math.abs(x)) * (y >= 0 ? 1 : 0.3));
  const [bx, bz] = [me.x, me.z], steps = Math.ceil((speed * dt) / 0.2);
  const floor = (px: number, pz: number) => zone.ground?.(px, pz) ?? 0;
  for (let i = 0; i < steps; i++) {
    const before = floor(me.x, me.z), way: [number, number][] = [[dx, dz], [dx, 0], [0, dz]]; // along the edge if it is too high
    for (const [wx, wz] of way) {
      const [nx, nz] = collide(zone, me.x + (wx * speed * dt) / steps, me.z + (wz * speed * dt) / steps, RADIUS);
      if (floor(nx, nz) - before > STEP) continue;
      me.x = nx; me.z = nz;
      break;
    }
  }
  me.vx = (me.x - bx) / dt; me.vz = (me.z - bz) / dt;
  me.speed = Math.hypot(me.vx, me.vz);
}
function turn(from: number, to: number, share: number): number {
  const difference = ((((to - from) % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI)) - Math.PI;
  return from + difference * Math.min(1, share);
}
let held = 0;
function placeCamera(): void {
  const height = me.y + 1.5, cp = Math.cos(view.pitch), sp = Math.sin(view.pitch), s = Math.sin(view.yaw), c = Math.cos(view.yaw);
  let d = view.distance, x = me.x, z = me.z;
  const b = zone.camera ?? zone.bounds;
  if (zone.height) {
    const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
    let free = cp * d;
    if (zone.top) {
      const eye = Math.min(zone.height - 0.3, height + 0.35 + sp * d);
      for (let at = 0.3; at < free; at += 0.1) {
        const top = zone.top(me.x - s * at, me.z - c * at);
        if (top > eye - 0.12) free = Math.max(0.5, at - 0.4); // too high to look over it
        else if (top > height - 0.1) free = Math.min(free, (at * (eye - height)) / (top + 0.15 - height)); // look down over it from close by
      }
      free = held = free < held ? free : Math.min(free, held + 0.12 + held * 0.04); // back in at once, out again slowly
    }
    x = clamp(me.x - s * free, b.x0 + 0.25, b.x1 - 0.25); z = clamp(me.z - c * free, b.z0 + 0.25, b.z1 - 0.25);
  } else {
    for (let i = 1; i <= 12; i++) {
      const at = (view.distance * i) / 12;
      if (zone.walls.some((ring) => inside(me.x - s * cp * (at + 0.4), me.z - c * cp * (at + 0.4), ring))) { d = Math.max(0.6, at - 0.45); break; }
    }
    x = me.x - s * cp * d; z = me.z - c * cp * d;
  }
  camera.position.set(x, Math.min((zone.height ?? 99) - 0.3, Math.max((zone.ground?.(x, z, height) ?? 0) + 0.35, height + 0.35 + sp * d)), z);
  camera.lookAt(me.x + s * 0.8, height, me.z + c * 0.8);
}

const tell = (anim: number, last = false) => net.position({ zone: ZONES.indexOf(zone.id), x: me.x, z: me.z, yaw: me.yaw, anim, phase: me.phase, vx: me.vx, vz: me.vz }, last);
const eye = new THREE.Vector3(), along = new THREE.Vector3();
const here: THREE.Vector3[] = [];
let last = 0, slowAt = 0, seenPeople = '';
function frame(now: number): void {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - last) / 1000 || 0.016);
  last = now;
  if (!started) { // The start screen circles above the campus.
    const a = now * 0.00004 + 0.6;
    camera.position.set(-55 + Math.sin(a) * 105, 48, -50 + Math.cos(a) * 105);
    camera.lookAt(-62, 0, -48);
    sun.position.set(-20, 90, 10); sun.target.position.set(-70, 0, -50);
    renderer.render(scene, camera);
    return;
  }
  adapt(dt);
  move(dt);
  me.y += ((zone.ground?.(me.x, me.z) ?? 0) - me.y) * (1 - Math.exp(-dt * 14));
  here.length = 0;
  here.push(me.avatar!.group.position);
  for (const [user, other] of others) if (distance(user) < Infinity) here.push(other.avatar.group.position);
  zone.update?.(dt, now / 1000, here);
  for (const find of zone.finds) find.mesh.rotation.y += dt * 1.6;
  const anim = now < me.waveUntil ? ANIMS.indexOf('wave') : now < me.cheerUntil && !me.anim ? ANIMS.indexOf('cheer') : me.anim;
  me.avatar!.group.position.set(me.x, me.y, me.z);
  me.avatar!.group.rotation.y = me.yaw;
  me.avatar!.anim = ANIMS[anim]!;
  me.avatar!.phase = me.phase;
  me.avatar!.update(dt, me.speed);
  const place = ZONES.indexOf(zone.id);
  for (const other of others.values()) {
    const { avatar, at, motion } = other;
    avatar.group.visible = !!at && at.zone === place;
    if (!at) continue;
    const px = other.x, pz = other.z;
    motion.update(now, dt);
    other.x = motion.x; other.z = motion.z;
    const step = Math.hypot(other.x - px, other.z - pz);
    if (at.zone === place) other.y += ((zone.ground?.(other.x, other.z) ?? 0) - other.y) * (1 - Math.exp(-dt * 12));
    avatar.group.position.set(other.x, other.y, other.z);
    avatar.group.rotation.y = motion.yaw;
    avatar.anim = now < other.waveUntil ? 'wave' : ANIMS[at.anim]!;
    avatar.phase += (at.phase - avatar.phase) * Math.min(1, dt * 14);
    avatar.update(dt, step > 3 ? 0 : step / dt); // a jump is not a run
  }
  greet(dt);
  placeCamera();
  const free = (globalThis as { game?: { eye?: { from: [number, number, number]; to: [number, number, number]; me?: boolean } | null } }).game?.eye; // only in tests
  // In a corner the camera ends up right behind the head, which would then fill the picture.
  me.avatar!.group.visible = free ? !!free.me : Math.hypot(camera.position.x - me.x, camera.position.y - me.y - 1.2, camera.position.z - me.z) > 1.1;
  if (free) { camera.position.set(...free.from); camera.lookAt(...free.to); }
  for (const { avatar } of others.values()) if (avatar.group.visible) avatar.signFrom(camera.position.distanceTo(avatar.group.position));
  // Signs right in front of the camera would hide everything.
  for (const child of zone.group.children) if (child instanceof THREE.Sprite) child.visible = child.position.distanceToSquared(eye.copy(camera.position).sub(zone.group.position)) > 9;
  if (!zone.light.hall) {
    const [fx, fy, fz] = zone.light.sunFrom ?? SUN_FROM;
    // In whole pixels of the shadow, or all edges would flicker while walking
    const pixel = (sun.shadow.camera.right * 2) / sun.shadow.mapSize.x, at = sun.target.position.copy(me.avatar!.group.position);
    along.setFromMatrixColumn(sun.shadow.camera.matrixWorld, 0); at.addScaledVector(along, Math.round(at.dot(along) / pixel) * pixel - at.dot(along));
    along.setFromMatrixColumn(sun.shadow.camera.matrixWorld, 1); at.addScaledVector(along, Math.round(at.dot(along) / pixel) * pixel - at.dot(along));
    sun.position.set(at.x + fx, at.y + fy, at.z + fz);
  }
  videos.follow(camera, renderer);
  renderer.render(scene, camera);

  tell(anim);
  if (now - slowAt > 200) { slowAt = now; hud(); lookForFeathers(); watchCircle(now); calls.tick(now); rounds.tick(); videos.tick(now, zone, me, !!near || travelling || !$('panel').hidden, calls.active); }
}

// ---------------------------------------------------------------- HUD

let map: HTMLCanvasElement;
const MAP = { x0: -190, z0: -185, scale: 220 / 300 };
function drawPlan(): void {
  map = Object.assign(document.createElement('canvas'), { width: 220, height: 220 });
  const c = map.getContext('2d')!, colors: Record<string, string> = { wood: '#6f8d46', parking: '#8c8f92', paving: '#d9d4c8', greentop: '#2f8f5b', pitch: '#a5cf7c', track: '#c25a40', playground: '#d8b06f', building: '#f6f3e8' };
  c.fillStyle = '#8fae5a'; c.fillRect(0, 0, 220, 220);
  for (const [kind, color] of Object.entries(colors)) for (const way of PLAN.filter((w) => w.kind === kind)) {
    c.beginPath();
    way.points.forEach(([x, z], i) => c[i ? 'lineTo' : 'moveTo']((x - MAP.x0) * MAP.scale, (z - MAP.z0) * MAP.scale));
    c.fillStyle = color; c.fill();
    if (kind === 'building') { c.strokeStyle = '#1f4851'; c.lineWidth = 1.2; c.stroke(); }
  }
}
function hud(): void {
  $('online').textContent = others.size ? t('online', others.size + 1) : t(net.connected ? 'alone' : 'connecting');
  if (zone.id === 'campus') {
    const c = $<HTMLCanvasElement>('map').getContext('2d')!;
    c.drawImage(map, 0, 0);
    const dot = (x: number, z: number, color: string, r: number) => { c.beginPath(); c.arc((x - MAP.x0) * MAP.scale, (z - MAP.z0) * MAP.scale, r, 0, 7); c.fillStyle = color; c.fill(); c.strokeStyle = '#14333a'; c.lineWidth = 1.5; c.stroke(); };
    for (const spot of zone.spots) dot(spot.x, spot.z, '#ffc933', 4);
    for (const other of others.values()) if (other.at?.zone === 0) dot(other.x, other.z, '#7fd0ff', 4);
    dot(me.x, me.z, '#c8402f', 5.5);
  }
  // Close to a door the room behind it starts to load.
  const door = zone.spots.find((s) => s.to && s.to !== 'campus' && Math.hypot(s.x - me.x, s.z - me.z) < 22);
  if (door) loadZone(door.to!).catch(() => {});
  // Closest door or game
  near = zone.spots.filter((s) => Math.hypot(s.x - me.x, s.z - me.z) < s.r).sort((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z))[0] ?? null;
  const prompt = $('prompt'), station = near?.station, key = isTouch ? '' : '[E] ';
  prompt.hidden = !near || panel.isOpen;
  if (near) prompt.textContent = key + (near.to ? (near.to === 'campus' ? t('leave') : t('enter', t(`zone_${near.to}`))) : near.talk ? `📜 ${say('Mit Greif sprechen', 'Talk to the griffin')}` : t('playGame', stationTitle(station!)));
  // People close by
  const close = panel.isOpen ? [] : [...others.keys()].filter((user) => distance(user) < MEET_M).sort((a, b) => distance(a) - distance(b)).slice(0, 3);
  const signature = JSON.stringify(close.map((user) => [user, nameOf(user), calls.has(user), calls.wanted, calls.asks(user)]));
  if (signature === seenPeople) return;
  seenPeople = signature;
  $('people').replaceChildren(...close.map((user) => el('div', { class: 'person' }, el('strong', {}, nameOf(user)), el('div', { class: 'row' },
    el('button', { onclick: () => { quests.wave(user); net.wave(user); me.waveUntil = performance.now() + 2000; } }, `👋 ${t('wave')}`),
    !calls.has(user) && !calls.wanted && el('button', { class: calls.asks(user) ? 'primary' : '', onclick: () => calls.start() }, `📹 ${t('call')}`),
    el('button', { onclick: () => block(user) }, t('block'))))));
}
const stationTitle = (id: string) => t(id.includes('gym-') ? (`ex_${id.slice(4)}` as 'ex_squat') : (`sub_${id.split('-')[1]}` as 'sub_math'));

function block(user: string): void {
  toast(t('blocked', nameOf(user)));
  calls.drop(user);
  rounds.left(user);
  net.blocked.add(user);
  quests.left(user);
  forget(user);
  track('block');
}
function forget(user: string): void {
  const other = others.get(user);
  if (!other) return;
  scene.remove(other.avatar.group);
  other.avatar.dispose();
  others.delete(user);
}
function closePanel(): void { if (rounds.current || panel.isOpen) panel.close(); }

function simplePanel(title: string, ...content: (Node | string | false | null)[]): void {
  $('panel').hidden = false;
  $('panel').replaceChildren(el('div', { class: 'board', role: 'dialog', 'aria-label': title }, el('header', {}, el('h2', {}, title), el('button', { 'aria-label': t('close'), onclick: closePanel }, '✕')), ...content));
}
function places(): void {
  simplePanel(`🧭 ${t('goTo')}`, el('div', { class: 'modes' }, ...ZONES.map((id, i) => el('button', { onclick: () => { closePanel(); if (id !== zone.id || id === 'campus') void travel(id); } }, el('strong', {}, `${['🌳', '🦓', '📚', '🧪', '🏐', '🎭'][i]} ${t(`zone_${id}`)}`)))));
}
/** The same film on YouTube, to pass it on. Only a link: nothing is loaded from there before somebody opens it. A new film is a new address. */
const FILM = 'https://youtu.be/jpDuydM1VIw';
/** The film that explains the game. After the first consent it is offered by itself, later it is in the settings. */
function film(first = false): void {
  if (first && load('film')) return;
  save('film', 'offered');
  const source = `video/gisw-open-world-${lang}`, video = el('video', { class: 'film', controls: true, playsInline: true, preload: 'none', poster: `${source}.jpg`, src: `${source}.mp4` },
    el('track', { kind: 'captions', src: `${source}.vtt`, srclang: lang, label: say('Untertitel', 'Captions'), default: true }));
  video.addEventListener('play', () => track('film'), { once: true });
  simplePanel(`🎬 ${say('So geht’s', 'How it works')}`, video, el('div', { class: 'row' }, el('button', { class: 'primary', onclick: closePanel }, say(first ? 'Überspringen und losspielen' : 'Weiterspielen', first ? 'Skip and play' : 'Keep playing')),
    el('a', { href: FILM, target: '_blank', rel: 'noopener noreferrer', onclick: () => video.pause() }, say('Auf YouTube ansehen', 'Watch on YouTube (in German)'))));
}
function settings(): void {
  const toggle = (text: string, on: boolean, change: (value: boolean) => void) => el('label', { class: 'check' }, el('input', { type: 'checkbox', checked: on, onchange: (event: Event) => change((event.target as HTMLInputElement).checked) }), text);
  const link = () => void navigator.clipboard.writeText(location.href).then(() => toast(t('copied')), () => toast(location.href));
  const go = (hash: string) => { history.replaceState(null, '', location.pathname + location.search + hash); location.reload(); };
  simplePanel(`⚙️ ${t('settings')}`,
    el('div', { class: 'row' }, el('button', { onclick: () => film() }, `🎬 ${say('Erklärvideo ansehen', 'Watch the video')}`)),
    toggle(t('sound'), soundOn(), setSound),
    toggle(t('videos'), videos.allowed === true, (value) => { videos.allowed = value; }),
    toggle(t('dnd'), dnd, (value) => { dnd = value; save('dnd', value ? 'on' : null); }),
    el('div', { class: 'group' }, el('h3', {}, t('privateRoom')), el('p', { class: 'dim' }, t('privateText')), el('div', { class: 'row' },
      ...(roomCode() ? [el('button', { class: 'primary', onclick: link }, t('copyLink')), el('button', { onclick: () => go('') }, t('publicRoom'))]
        : [el('button', { onclick: () => { track('private_room'); setTimeout(() => go(`#${lang === 'de' ? 'raum' : 'room'}=${newRoomCode()}`), 100); } }, t('createRoom'))]))),
    el('div', { class: 'group' }, el('p', { class: 'dim' }, t('withdrawText')), el('button', { class: 'danger', onclick: async (event: Event) => { (event.target as HTMLButtonElement).disabled = true; await withdraw(); location.reload(); } }, t('withdraw'))),
    el('p', { class: 'consent' }, t('unofficial'), '. ', el('a', { href: 'credits.txt', target: '_blank', rel: 'noopener' }, say('Quellen und Lizenzen', 'Sources and licences'))));
}

// ---------------------------------------------------------------- Start

function startScreen(): void {
  let look = firstLook();
  const name = el('input', { type: 'text', maxLength: 16, value: load('name') ?? '', autocomplete: 'off', placeholder: `${t('user')} 3f2a9` });
  const go = el('button', { class: 'primary' }, t('play'));
  go.addEventListener('click', () => { go.disabled = true; start(cleanText(name.value, 16), look).catch((error) => { console.warn('Start:', error); track('network', { ok: false }); }); });
  name.addEventListener('keydown', (event) => { if (event.key === 'Enter') go.click(); });
  $('start-board').replaceChildren(
    el('div', {}, el('h1', {}, t('title')), el('p', {}, t('subtitle'))),
    lookPicker(look, (next) => { look = next; }, () => renderer, resize),
    ...(!invitedBy() ? [] : [el('p', {}, `💌 ${say('Du wurdest eingeladen! Wenn du losspielst, erfährt die Person, dass jemand über ihren Link gekommen ist.', 'You have been invited! When you start playing, that person learns that somebody has come through their link.')}`)]),
    el('label', {}, el('span', {}, t('nameLabel')), name, el('small', {}, t('nameHint'))),
    el('p', { class: 'consent' }, t('consent', t(talksByItself() ? 'talkNear' : 'talkAsk'))), go, el('div', { class: 'consent' }, el('details', {}, el('summary', {}, t('more')), t('moreText')), t('unofficial')));
  if (hasConsent()) name.focus();
}

/** Thanks whoever has invited us, again at the next start if no relay can be reached, and looks for our own guests. */
async function invitations(): Promise<void> {
  const host = invitedBy() ?? load('invited-by');
  if (host) {
    save('invited-by', host);
    if (invitedBy()) history.replaceState(null, '', location.pathname + location.search);
    if (await quests.thank(host).catch(() => false)) save('invited-by', null);
  }
  if (load('invited')) await quests.expectGuests();
}

async function start(name: string, look: number): Promise<void> {
  save('name', name || null);
  save('look', String(look));
  play('tick'); // unlocks sound while the click counts
  const [id] = await Promise.all([agree(name), quests.open()]);
  me.profile = { name, id, look };
  void invitations();
  hideFound();
  me.avatar = new Avatar(look, label(me.profile));
  me.avatar.hideLabel();
  scene.add(me.avatar.group);
  started = true;
  document.body.classList.remove('at-start');
  $('start').hidden = true;
  $('hud').hidden = false;
  $('world').focus();
  track('loaded', { seconds: Math.round(performance.now() / 1000), touch: isTouch });
  track('screen', { name: 'campus' });
  setTimeout(() => { $('help').style.opacity = '0'; }, 14_000);
  $('me').textContent = label(me.profile);
  film(true);
  await net.start(roomCode(), (self) => quests.sign(me.profile, self), {
    left: (user) => { calls.left(user); rounds.left(user); quests.left(user); forget(user); },
    profile(user, profile) {
      const known = others.get(user), stars = known?.stars ?? 0;
      void quests.meet(user, profile).then((real) => { const other = others.get(user); if (other && other.stars !== (real ? profile.stars! : 0)) { other.stars = real ? profile.stars! : 0; other.avatar.rename(sign(other.profile, other.stars)); } });
      if (known) { if (known.profile.look === profile.look) { if (known.profile.name !== profile.name) known.avatar.rename(sign(profile, stars)); known.profile = profile; return; } forget(user); }
      const avatar = new Avatar(profile.look, sign(profile, stars));
      avatar.group.visible = false;
      scene.add(avatar.group);
      const motion = known?.motion ?? new Motion(), at = known?.at ?? net.place(user); // the position is often here before the profile
      if (!known && at) motion.hear(at, performance.now());
      others.set(user, { avatar, profile, at, motion, x: motion.x, y: known?.y ?? 0, z: motion.z, waveUntil: 0, stars });
    },
    position(user, at) {
      const other = others.get(user);
      if (!other) return;
      if (!other.motion.hear(at, performance.now())) return;
      if (other.at?.zone !== at.zone) Object.assign(other, { x: at.x, y: 0, z: at.z });
      other.at = at;
    },
    wave(user) { const other = others.get(user); if (!other || distance(user) > WAVE_M) return; other.waveUntil = performance.now() + 2000; quests.wavedAt(user); toast(`👋 ${t('waves', nameOf(user))}`); },
    game: (user, message) => rounds.receive(user, message),
    call: (user, message) => calls.receive(user, message),
    stream: (user, stream) => calls.stream(user, stream),
    direct: (user) => calls.direct(user),
    witness: (user, message) => void quests.receive(user, message),
  });
}

function texts(): void {
  $('help').textContent = t(isTouch ? 'helpTouch' : 'help');
  $('menu').append(
    el('button', { onclick: () => book.open(), 'aria-label': 'Quests' }, '📜 ', el('span', {}, 'Quests')),
    el('button', { onclick: places, 'aria-label': t('goTo') }, '🧭 ', el('span', {}, t('goTo'))),
    el('button', { onclick: () => panel.leaderboards(STATIONS.find((s) => s.level === zone.id)?.id), 'aria-label': t('boards') }, '🏆 ', el('span', {}, t('boards'))),
    el('button', { onclick: settings, 'aria-label': t('settings') }, '⚙️ ', el('span', {}, t('settings'))),
    el('button', { onclick: () => feedback.open(), 'aria-label': 'Feedback' }, '🎙️ ', el('span', {}, 'Feedback')));
  $('tracker').addEventListener('click', () => book.open(book.pinned?.track));
  for (const [id, icon, text] of [['call-mic', '🎙', t('mic')], ['call-cam', '📷', t('cam')], ['call-end', '✕', t('hangup')]] as const) { $(id).replaceChildren(`${icon} `, el('span', {}, text)); $(id).setAttribute('aria-label', text); }
  $('call-write').setAttribute('aria-label', t('chat')); $('call-send').textContent = t('send');
  $<HTMLInputElement>('call-text').placeholder = t('chat');
}

async function boot(): Promise<void> {
  $('start-board').textContent = t('loading');
  // The signs in the world are painted with the font, so it has to be there first.
  await Promise.all([document.fonts.load('700 40px Andika'), document.fonts.load('400 40px Andika')]).catch(() => {});
  try { await setup(); } catch (error) { console.error(error); $('start-board').textContent = t('noWebgl'); return; }
  texts();
  drawPlan();
  listen();
  startScreen();
  requestAnimationFrame(frame);
  addEventListener('hashchange', () => location.reload());
  addEventListener('pagehide', () => { calls.end(); void net.leave(); });
}
if (import.meta.env.VITE_RELAYS) Object.assign(globalThis, { game: { me, net, others, rounds, calls, panel, quests, book, videos, questById, CIRCLE, travel, view, get zone() { return zone; }, renderer: () => renderer, scene } }); // for the end-to-end test
void boot();
