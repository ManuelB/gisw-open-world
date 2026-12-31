// How much do positions cost, and how accurate are they? Simulates players, who walk about like children do, with the real modules of the game
// and the topology and packet format of Trystero. `node scripts/netload.mjs [seconds]` prints the tables for docs/adr/0001-netzprotokoll.md.
import { createServer } from 'vite';
import { computeShortestPathRoutes, computeTargetNeighbors, deriveMaxHops } from '../node_modules/@trystero-p2p/core/dist/scale/topology.mjs';
import { packOverlayBinary } from '../node_modules/@trystero-p2p/core/dist/scale/crypto-frame.mjs';

const SECONDS = Number(process.argv[2] ?? 30), WARM = 5, FPS = 60, DIRECT = 8, HOP_MS = 40, JITTER_MS = 30;
const vite = await createServer({ configFile: false, logLevel: 'error', server: { middlewareMode: true, hmr: false, ws: false }, optimizeDeps: { noDiscovery: true } });
const [{ Interest }, { Motion }, { decodePosition, encodePosition }] = await Promise.all(['interest', 'motion', 'wire'].map((m) => vite.ssrLoadModule(`/src/${m}.ts`)));

/** The children walk the same way in every run, whatever happens on the network. */
const dice = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
let ideas, delays;
const between = (a, b) => a + ideas() * (b - a), round = (v) => Math.round(v * 100) / 100;

// ------------------------------------------------------------- Bytes

const id = (i) => String(i).padStart(43, 'x'), SIGNATURE = 's'.repeat(86);
/** IP, UDP, DTLS and SCTP around one message; checked with e2e/netload.mjs */
const packet = (bytes) => 28 + 37 + 28 + Math.ceil(bytes / 4) * 4;
const action = (payload) => 36 + payload;
const header = (more) => ({ o: id(0), q: 4711, m: `${id(0)}:4711:${'r'.repeat(8)}`, t: 1798675200000, s: SIGNATURE, ...more });
const flooded = (payload) => packet(packOverlayBinary(2, 12, header({}), new Uint8Array(action(payload))).length);
const relayed = (payload) => packet(packOverlayBinary(3, 12, header({ d: id(1), iv: 'i'.repeat(16) }), new Uint8Array(action(payload) + 16)).length); // + 16: AES-GCM

function network(n) {
  const all = Array.from({ length: n }, (_, i) => id(i)), near = all.map((me) => new Set([...computeTargetNeighbors(me, all, DIRECT, 'room')].map((x) => all.indexOf(x))));
  near.forEach((set, i) => set.forEach((j) => near[j].add(i)));
  const adjacency = new Map(all.map((x, i) => [x, new Set([...near[i]].map((j) => all[j]))]));
  const routes = all.map((me, i) => computeShortestPathRoutes(me, adjacency, [...near[i]].map((j) => all[j]), deriveMaxHops(n, DIRECT)));
  const path = (from, to) => { const way = [from]; while (way.at(-1) !== to) way.push(all.indexOf(routes[way.at(-1)][all[to]].nextHop)); return way; };
  /** Everybody passes a message on to all neighbours except the one it came from: who sends and receives how many copies, and after how many hops? */
  const flood = (origin) => {
    const hops = Array(n).fill(0), sent = Array(n).fill(0), got = Array(n).fill(0), seen = new Set([origin]), open = [[origin, -1]];
    for (let next = open.shift(); next; next = open.shift()) for (const to of near[next[0]]) if (to !== next[1] && to !== origin) {
      sent[next[0]]++; got[to]++;
      if (!seen.has(to)) { seen.add(to); hops[to] = hops[next[0]] + 1; open.push([to, next[0]]); }
    }
    return { sent, got, hops };
  };
  return { near, path, floods: all.map((_, i) => flood(i)), mesh: n - 1 <= DIRECT, paths: all.map((_, i) => all.map((_, j) => (i === j ? [] : path(i, j)))) };
}

// ------------------------------------------------------------- Children

const SCENES = {
  stand: () => ({ zone: 0, x: -43, z: -17, r: 8, moves: 0 }),
  walk: () => ({ zone: 0, x: -43, z: -17, r: 25, moves: 0.75 }),
  spread: (i) => (i % 5 < 3 ? { zone: 0, x: -40, z: -45, r: 110, moves: 0.6 } : { zone: 1 + (i % 5 - 3) * 2 + (i % 2), x: 1000, z: 0, r: 8, moves: 0.3 }),
  crowd: () => ({ zone: 5, x: 1400, z: 0, r: 7, moves: 0.75 }),
};
class Child {
  constructor(home) {
    const a = between(0, 7), d = Math.sqrt(ideas()) * home.r;
    Object.assign(this, { home, x: home.x + Math.sin(a) * d, z: home.z + Math.cos(a) * d, yaw: a, way: a, curve: 0, speed: 0, vx: 0, vz: 0, until: between(0, 2) });
  }
  step(t, dt) {
    if (t > this.until) { // a new idea every few seconds
      const { home } = this, moves = ideas() < home.moves;
      this.until = t + between(0.5, moves ? 4 : 6);
      this.speed = moves ? (ideas() < 0.3 ? 8 : 3.6) : 0;
      this.way = Math.hypot(this.x - home.x, this.z - home.z) > home.r ? Math.atan2(home.x - this.x, home.z - this.z) : between(0, 7);
      this.curve = ideas() < 0.5 ? between(-0.8, 0.8) : 0;
    }
    this.way += this.curve * dt;
    this.vx = Math.sin(this.way) * this.speed; this.vz = Math.cos(this.way) * this.speed;
    this.x += this.vx * dt; this.z += this.vz * dt;
    if (this.speed) this.yaw += (((this.way - this.yaw + 9 * Math.PI) % (2 * Math.PI)) - Math.PI) * (1 - Math.exp(-dt * 14));
  }
  position(now) { return { zone: this.home.zone, x: this.x, z: this.z, yaw: this.yaw, anim: 0, phase: 0, vx: this.vx, vz: this.vz, clock: Math.floor(now / 10) & 0xffff }; }
}

// ------------------------------------------------------------- Before and after

/** Version 1: everybody gets everything, about nine times per second at most. The picture follows with some delay. */
class Before {
  constructor(n, i) { Object.assign(this, { n, i, sentAt: -1e9, key: '' }); }
  send(p, now) {
    const key = `${p.x.toFixed(2)} ${p.z.toFixed(2)} ${p.yaw.toFixed(1)}`;
    if (now - this.sentAt <= (key === this.key ? 2500 : Math.max(110, (this.n - 1) * 9))) return null;
    Object.assign(this, { sentAt: now, key });
    return { to: 'all', bytes: JSON.stringify([p.zone, round(p.x), round(p.z), round(p.yaw), 0, 0]).length };
  }
  static picture = () => ({ x: null, hear(p) { this.at = p; if (this.x === null) Object.assign(this, { x: p.x, z: p.z }); }, update(_, dt) {
    if (!this.at) return;
    const k = Math.hypot(this.at.x - this.x, this.at.z - this.z) > 6 ? 1 : 1 - Math.exp(-dt * 9);
    this.x += (this.at.x - this.x) * k; this.z += (this.at.z - this.z) * k;
  } });
}
class After {
  constructor(n, i, net) { Object.assign(this, { i, net, interest: new Interest() }); }
  send(p, now, pictures) {
    const receivers = new Map(pictures.map((picture, j) => [j, { at: picture?.last ?? null, hops: this.net.paths[this.i][j].length - 1 }]).filter(([j]) => j !== this.i));
    for (const receiver of receivers.values()) receiver.lossy = receiver.hops === 1; // see src/lane.ts
    const to = this.interest.due(p, now, receivers);
    return to.length ? { to, bytes: encodePosition(p, now).length } : null;
  }
  static picture = () => new Motion();
}
/** For comparison: like before, but the receiver shows everything 150 ms late and draws straight lines between two messages. */
class Buffered extends Before {
  static picture = () => ({ x: 0, z: 0, list: [], hear(p, now) { this.list.push({ p, at: now }); if (this.list.length > 9) this.list.shift(); }, update(now) {
    const then = now - 150, next = this.list.findIndex((m) => m.at > then), a = this.list.at(next < 0 ? -1 : Math.max(0, next - 1)), b = next < 0 ? a : this.list[next];
    if (!a) return;
    const k = b.at > a.at ? Math.min(1, Math.max(0, (then - a.at) / (b.at - a.at))) : 1;
    this.x = a.p.x + (b.p.x - a.p.x) * k; this.z = a.p.z + (b.p.z - a.p.z) * k;
  } });
}

function run(Version, n, scene) {
  [ideas, delays] = [dice(7), dice(8)];
  const net = network(n), children = Array.from({ length: n }, (_, i) => new Child(SCENES[scene](i))), senders = children.map((_, i) => new Version(n, i, net));
  const pictures = children.map((_, me) => children.map((_, i) => (i === me ? null : Version.picture()))), mail = [], arrived = new Map();
  const load = children.map(() => ({ sent: 0, got: 0, up: 0, down: 0, signs: 0 })), errors = { talk: [], near: [], far: [] };
  let on = false;
  const count = (i, what, times, bytes) => { if (on) { load[i][what] += times; load[i][what === 'sent' ? 'up' : 'down'] += times * bytes; } };
  const post = (from, to, p, hops, now) => { const key = from * n + to, at = Math.max(arrived.get(key) ?? 0, now + hops * (HOP_MS + delays() * JITTER_MS)); arrived.set(key, at); mail.push({ at, from, to, p }); };
  for (let tick = 0; tick < (SECONDS + WARM) * FPS; tick++) {
    const now = 1000 + (tick * 1000) / FPS, dt = 1 / FPS;
    on = tick >= WARM * FPS;
    children.forEach((c) => c.step(now / 1000, dt));
    children.forEach((c, i) => {
      const p = c.position(now), out = senders[i].send(p, now, pictures[i]);
      if (!out) return;
      const heard = Version === After ? decodePosition(encodePosition(p, now)) : p;
      if (out.to === 'all' && !net.mesh) {
        const { sent, got, hops } = net.floods[i], bytes = flooded(out.bytes);
        if (on) load[i].signs++;
        for (let j = 0; j < n; j++) { count(j, 'sent', sent[j], bytes); count(j, 'got', got[j], bytes); if (j !== i) post(i, j, heard, hops[j], now); }
      } else for (const j of out.to === 'all' ? children.keys() : out.to) {
        if (j === i) continue;
        const way = net.paths[i][j], bytes = way.length > 2 ? relayed(out.bytes) : packet(Version === After ? out.bytes : action(out.bytes));
        if (on && way.length > 2) load[i].signs++;
        for (let k = 1; k < way.length; k++) { count(way[k - 1], 'sent', 1, bytes); count(way[k], 'got', 1, bytes); }
        post(i, j, heard, way.length - 1, now);
      }
    });
    for (let k = mail.length - 1; k >= 0; k--) if (mail[k].at <= now) { const [m] = mail.splice(k, 1); (mail.due ??= []).push(m); }
    for (const m of (mail.due ?? []).sort((a, b) => a.at - b.at)) pictures[m.to][m.from].hear(m.p, m.at);
    mail.due = [];
    children.forEach((c, me) => pictures[me].forEach((picture, i) => {
      if (!picture) return;
      picture.update(now, dt);
      const other = children[i];
      if (!on || tick % 6 || other.home.zone !== c.home.zone) return;
      const d = Math.hypot(other.x - c.x, other.z - c.z), e = Math.hypot(picture.x - other.x, picture.z - other.z);
      errors[d < 6.5 ? 'talk' : d < 45 ? 'near' : 'far'].push(e);
    }));
  }
  const mean = (what) => load.reduce((s, l) => s + l[what], 0) / n / SECONDS, most = (what) => Math.max(...load.map((l) => l[what])) / SECONDS;
  const quantile = (list, q) => (list.length ? list.sort((a, b) => a - b)[Math.floor((list.length - 1) * q)].toFixed(2) : '–');
  return { sent: mean('sent'), got: mean('got'), up: (mean('up') * 8) / 1000, down: (mean('down') * 8) / 1000, most: (most('up') * 8) / 1000, signs: mean('signs'), errors: Object.fromEntries(Object.entries(errors).map(([k, list]) => [k, `${quantile(list, 0.5)} / ${quantile(list, 0.95)}`])) };
}

console.log(`Bytes on the wire per position: direct ${packet(action(34))} → ${packet(11)}, flooded ${flooded(34)}, relayed ${relayed(11)}\n`);
console.log('| Szene | Spieler | | Pakete/s gesendet | empfangen | kbit/s hoch | herunter | Maximum hoch | Signaturen/s | Fehler < 6,5 m | < 45 m | weiter |\n|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const scene of Object.keys(SCENES)) for (const n of [2, 8, 20, 50]) for (const [name, Version] of [['vorher', Before], ['nachher', After]]) {
  const r = run(Version, n, scene);
  console.log(`| ${scene} | ${n} | ${name} | ${r.sent.toFixed(1)} | ${r.got.toFixed(1)} | ${r.up.toFixed(1)} | ${r.down.toFixed(1)} | ${r.most.toFixed(0)} | ${r.signs.toFixed(1)} | ${r.errors.talk} | ${r.errors.near} | ${r.errors.far} |`);
}
const late = run(Buffered, 8, 'walk');
console.log(`\nBuffered interpolation, walk with 8 players: error ${late.errors.talk} m (< 6.5 m), ${late.errors.near} m (< 45 m)`);
await vite.close();
