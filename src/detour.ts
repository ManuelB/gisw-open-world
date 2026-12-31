import { finalizeEvent, generateSecretKey, verifyEvent, type NostrEvent } from 'nostr-tools/pure';
import type { Profile } from './protocol';

/**
 * The way round for players whose networks allow no direct connection, not even through a TURN server: both can still
 * reach the Nostr relays that introduced them. About once per second a small encrypted packet goes that way. It is
 * enough to see each other walk, to play and to write, but not for sound and pictures. Relays do not store it.
 */
export type Action = 'pos' | 'wave' | 'game' | 'call' | 'quest';
const ACTIONS: readonly string[] = ['pos', 'wave', 'game', 'call', 'quest'] satisfies Action[];
type Part = [action: string, data: unknown, to: string[] | 0];
/** Sender, running number, profile, goodbye, positions with the time to wait before showing them, messages */
interface Packet { f: string; n: number; hi?: Profile; bye?: 1; p?: [number, unknown][]; m?: Part[] }
interface Peer { key: string; since: number; seen: number; n: number; on: boolean; profile: unknown; at: unknown; /** Messages that came before this side had begun */ early: Part[] }
type Socket = Pick<WebSocket, 'readyState' | 'send' | 'addEventListener'>;
export interface Host {
  self: string;
  /** Whether the user can be reached without this */
  direct(user: string): boolean;
  sockets(): Socket[];
  profile(): Profile;
  came(user: string, profile: unknown): void;
  left(user: string): void;
  receive(action: Action, user: string, data: unknown): void;
}
/** An ephemeral event: relays pass it on and forget it. */
export const KIND = 24712;
/** Time for a direct connection before the detour begins, and silence after which somebody has gone */
const GRACE_MS = 5000, SILENCE_MS = 40_000;
const HELLO_MS = 25_000, STILL_MS = 12_000, GAP_MS = 350, STEP_MS = 180, DELAY_MS = 1000, PAUSE_MS = 20_000;
const MAX_PEERS = 60, MAX_LENGTH = 12_000, MAX_PARTS = 24, MAX_STEPS = 6, PACKETS_PER_SECOND = 6;

const text = new TextEncoder();
const digest = async (value: string) => new Uint8Array(await crypto.subtle.digest('SHA-256', text.encode(value)));
const hex = (bytes: Uint8Array) => [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
const base64 = (bytes: Uint8Array) => btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join(''));
const bytesOf = (value: string) => Uint8Array.from(atob(value), (c) => c.charCodeAt(0));

export class Detour {
  private readonly secret = generateSecretKey();
  private readonly peers = new Map<string, Peer>();
  private readonly known = new WeakSet<Socket>();
  private readonly paused = new WeakMap<Socket, number>();
  private readonly ids = new Set<string>();
  private readonly budget = new Map<string, { second: number; count: number }>();
  private steps: [number, unknown][] = [];
  private parts: Part[] = [];
  private place: unknown = null;
  private placeKey = ''; private placeAt = 0;
  private n = 0; private turn = 0;
  private sentAt = 0; private helloAt = -Infinity;
  private greet = true; private closed = false;
  private readonly timer = setInterval(() => this.tick(), 1000);
  private soon: ReturnType<typeof setTimeout> | undefined;

  /** `room` is the secret of a private room or a name that everybody knows. `clock`: how far the clock of this device is off. */
  static async open(host: Host, room: string, clock = 0): Promise<Detour> {
    const lock = await crypto.subtle.importKey('raw', await digest(`${room}/detour/content`), 'AES-GCM', false, ['encrypt', 'decrypt']);
    return new Detour(host, lock, hex(await digest(`${room}/detour/topic`)).slice(0, 40), clock);
  }
  private constructor(private readonly host: Host, private readonly lock: CryptoKey, private readonly topic: string, private readonly clock: number) { this.tick(); }

  /** Whether somebody can only be reached this way */
  has(user: string): boolean { return !!this.peers.get(user)?.on; }
  private get needed(): boolean { for (const peer of this.peers.values()) if (peer.on) return true; return false; }

  send(action: Action, data: unknown, to?: string[]): void {
    const now = performance.now();
    if (action === 'pos') {
      const key = JSON.stringify(data);
      this.place = data;
      if (key === this.placeKey) return;
      this.placeKey = key;
      const last = this.steps.at(-1), before = this.steps.at(-2);
      if (last && now - (before?.[0] ?? -Infinity) < STEP_MS) this.steps[this.steps.length - 1] = [now, data]; else this.steps.push([now, data]);
      if (this.steps.length > MAX_STEPS) this.steps.shift();
      return;
    }
    if (!this.needed) return;
    this.parts.push([action, data, to ?? 0]);
    if (this.parts.length > MAX_PARTS) this.parts.shift();
    this.soon ??= setTimeout(() => { this.soon = undefined; this.flush(); }, Math.max(30, GAP_MS - (now - this.sentAt)));
  }
  /** Our name or stars have changed. */
  introduce(): void { this.greet = true; }
  /** The direct connection has ended. If they are still there, they will be heard again. */
  lost(user: string): void { this.peers.delete(user); this.greet = true; }
  close(): void {
    if (this.closed) return;
    if (this.needed) this.post({ f: this.host.self, n: ++this.n, bye: 1 }, true);
    this.closed = true;
    clearInterval(this.timer); clearTimeout(this.soon);
  }

  private tick(): void {
    const now = performance.now();
    for (const socket of this.host.sockets()) if (socket.readyState === 1 && !this.known.has(socket)) this.listen(socket);
    for (const [user, peer] of this.peers) {
      if (now - peer.seen > SILENCE_MS) { this.peers.delete(user); if (peer.on) this.host.left(user); continue; }
      if (this.host.direct(user)) { peer.on = false; peer.since = now; continue; }
      if (peer.on || now - peer.since < GRACE_MS || !peer.profile) continue;
      peer.on = true;
      this.host.came(user, peer.profile);
      if (peer.at) this.host.receive('pos', user, peer.at);
      this.pass(user, peer.early.splice(0));
    }
    this.flush();
  }
  private flush(): void {
    const now = performance.now(), hello = now - this.helloAt > (this.greet ? 3000 : HELLO_MS), needed = this.needed;
    const packet: Packet = { f: this.host.self, n: 0 };
    if (hello) { packet.hi = this.host.profile(); this.helloAt = now; this.greet = false; }
    if (needed && this.steps.length) packet.p = this.steps.map(([at, data]) => [Math.round(Math.max(0, DELAY_MS - (now - at))), data]); // all of them equally late, so that nobody overshoots
    else if (this.place && (hello || (needed && now - this.placeAt > STILL_MS))) packet.p = [[0, this.place]];
    if (this.parts.length) packet.m = this.parts;
    if (!packet.hi && !packet.p && !packet.m) return;
    if (packet.p) { this.placeAt = now; this.steps = []; }
    this.parts = []; this.sentAt = now; packet.n = ++this.n;
    this.post(packet, !!(packet.hi || packet.m));
  }
  /** Steps go to two relays in turn, everything that must arrive goes to all of them. */
  private async post(packet: Packet, all: boolean): Promise<void> {
    const iv = crypto.getRandomValues(new Uint8Array(12)), box = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, this.lock, text.encode(JSON.stringify(packet))));
    const event = finalizeEvent({ kind: KIND, created_at: Math.floor((Date.now() + this.clock) / 1000), tags: [['x', this.topic]], content: `${base64(iv)}.${base64(box)}` }, this.secret);
    this.remember(event.id);
    const open = this.host.sockets().filter((s) => s.readyState === 1), ready = open.filter((s) => (this.paused.get(s) ?? 0) < performance.now()), from = ready.length ? ready : open;
    const chosen = all || from.length < 3 ? from : [0, 1].map((i) => from[(this.turn + i) % from.length]!);
    this.turn += 2;
    for (const socket of chosen) socket.send(JSON.stringify(['EVENT', event]));
  }

  private listen(socket: Socket): void {
    this.known.add(socket);
    const id = `detour-${hex(crypto.getRandomValues(new Uint8Array(6)))}`;
    let live = false; // Some relays keep the last minutes. Only what comes after that is news.
    setTimeout(() => { live = true; }, 4000);
    socket.addEventListener('message', ({ data }) => {
      if (this.closed || typeof data !== 'string' || data.length > 2 * MAX_LENGTH) return;
      let message: unknown;
      try { message = JSON.parse(data); } catch { return; }
      if (!Array.isArray(message)) return;
      if (message[0] === 'OK' && message[2] === false && this.ids.has(message[1]) && /rate-limit/.test(String(message[3]))) this.paused.set(socket, performance.now() + PAUSE_MS);
      else if (message[1] !== id) return;
      else if (message[0] === 'EOSE') live = true;
      else if (message[0] === 'EVENT' && live) void this.receive(message[2]);
    });
    socket.send(JSON.stringify(['REQ', id, { kinds: [KIND], '#x': [this.topic] }]));
    this.greet = true;
  }
  private remember(id: string): void { this.ids.add(id); if (this.ids.size > 3000) for (const old of this.ids) { this.ids.delete(old); if (this.ids.size <= 2000) break; } }

  /** Everything in here comes from strangers. */
  private async receive(event: NostrEvent): Promise<void> {
    if (event?.kind !== KIND || typeof event.id !== 'string' || typeof event.pubkey !== 'string' || typeof event.content !== 'string' || event.content.length > MAX_LENGTH || this.ids.has(event.id)) return;
    const second = Math.floor(performance.now() / 1000), entry = this.budget.get(event.pubkey);
    if (entry?.second === second) { if (++entry.count > PACKETS_PER_SECOND) return; } else { if (this.budget.size > 500) this.budget.clear(); this.budget.set(event.pubkey, { second, count: 1 }); }
    let packet: Partial<Packet> | null;
    try {
      if (!verifyEvent(event)) return;
      this.remember(event.id); // only now, or a forged copy could hide the real one
      const [iv, box] = event.content.split('.').map(bytesOf);
      packet = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: iv! }, this.lock, box!)));
    } catch { return; }
    if (this.closed || typeof packet !== 'object' || !packet || typeof packet.f !== 'string' || !packet.f || packet.f.length > 100 || packet.f === this.host.self || !Number.isSafeInteger(packet.n)) return;
    const user = packet.f, now = performance.now();
    let peer = this.peers.get(user);
    // Whoever used the name first keeps it, and nobody can speak for a player with a direct connection.
    if (peer ? peer.key !== event.pubkey : this.peers.size >= MAX_PEERS) return;
    if (packet.bye) { this.peers.delete(user); if (peer?.on) this.host.left(user); return; }
    if (!peer) { this.peers.set(user, (peer = { key: event.pubkey, since: now, seen: now, n: 0, on: false, profile: null, at: null, early: [] })); this.greet = true; }
    peer.seen = now;
    if (packet.hi) { peer.profile = packet.hi; if (peer.on) this.host.came(user, packet.hi); }
    const fresh = packet.n! > peer.n;
    peer.n = Math.max(peer.n, packet.n!);
    const steps = Array.isArray(packet.p) ? packet.p.slice(0, MAX_STEPS).filter(Array.isArray) : [];
    if (fresh && steps.length) peer.at = steps.at(-1)![1];
    if (this.host.direct(user)) return;
    const parts = (Array.isArray(packet.m) ? packet.m.slice(0, MAX_PARTS) : []).filter((part) => Array.isArray(part) && part[0] !== 'pos' && ACTIONS.includes(part[0]) && (part[2] === 0 || (Array.isArray(part[2]) && part[2].includes(this.host.self))));
    if (!peer.on) { peer.early = [...peer.early, ...parts].slice(-MAX_PARTS); return; }
    if (fresh) for (const [after, data] of steps) setTimeout(() => this.pass(user, [['pos', data, 0]]), Math.min(1500, Math.max(0, Number(after) || 0)));
    this.pass(user, parts);
  }
  private pass(user: string, parts: Part[]): void {
    for (const [action, data] of parts) if (!this.closed && this.has(user) && !this.host.direct(user)) this.host.receive(action as Action, user, data);
  }
}
