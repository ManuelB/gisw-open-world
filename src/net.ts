import { getRelaySockets, joinRoom, scale } from 'trystero';
import type { DataPayload, MessageAction, Room } from '@trystero-p2p/core/types';
import { SIGNALING, TURN } from '../relays.mjs';
import type { Action, Detour } from './detour';
import { Interest, type Receiver } from './interest';
import { Lanes } from './lane';
import { readCall, readGame, readPosition, readProfile, readWitness, type CallMessage, type GameMessage, type Position, type Profile, type WitnessMessage } from './protocol';
import { asText, encodePosition, VERSION } from './wire';

const TEST_RELAYS = import.meta.env.VITE_RELAYS as string | undefined;
const APP = 'manuelb.github.io/gisw-open-world/1';
const ICE: RTCIceServer[] = [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun.cloudflare.com:3478' }];
/** Where two networks allow no direct connection, a TURN server passes on everything, still encrypted. `user:password` from the secret TURN, see scripts/turn.sh */
const [username, credential] = ((import.meta.env.VITE_TURN as string | undefined) ?? '').split(':');
if (username && credential) ICE.splice(1, 1, { urls: TURN, username, credential });
/** More direct connections mean fewer detours, but more work for phones. Beyond that, messages hop from player to player. */
const DIRECT = 8;
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', CODE_LENGTH = 10;
/** Messages per second we accept from one player */
const RATE = 60;
/** Bits per second for the small picture of a video chat. Without a limit Chrome takes up to 600,000, and that for each person in a group. */
const VIDEO = 250_000;

export interface Handlers {
  profile(user: string, profile: Profile): void;
  position(user: string, position: Position): void;
  left(user: string): void;
  wave(user: string): void;
  game(user: string, message: GameMessage): void;
  call(user: string, message: CallMessage): void;
  witness(user: string, message: WitnessMessage): void;
  stream(user: string, stream: MediaStream): void;
  /** Until now this user could only be reached through the relays. */
  direct(user: string): void;
}

/** Relays refuse messages with a wrong time, and some phones have one. The server of this page knows better. */
async function clockError(): Promise<number> {
  try {
    const date = Date.parse((await fetch(location.pathname, { method: 'HEAD', cache: 'no-store', signal: AbortSignal.timeout(4000) })).headers.get('date') ?? ''), off = date - Date.now();
    return Math.abs(off) > 5000 ? off : 0;
  } catch { return 0; }
}

export function newRoomCode(): string {
  let code = '';
  while (code.length < CODE_LENGTH) {
    const byte = crypto.getRandomValues(new Uint8Array(1))[0]!;
    if (byte < 248) code += ALPHABET[byte % 31];
  }
  return code;
}
export function roomCode(): string {
  const code = (/^#(?:raum|room)=([A-Za-z0-9]+)$/.exec(location.hash)?.[1] ?? '').toUpperCase();
  return code.length === CODE_LENGTH && [...code].every((c) => ALPHABET.includes(c)) ? code : '';
}

/** The connection to everyone in the same room. Public Nostr relays introduce the browsers, after that they talk directly (WebRTC). */
export class Net {
  self = '';
  readonly users = new Set<string>();
  /** Those of them with a connection from browser to browser. The others are reached through the relays. */
  private readonly linked = new Set<string>();
  private detour: Detour | null = null;
  /** Chosen by the player. Nothing from them gets through any more. */
  readonly blocked = new Set<string>();
  /** What we know about each of them, to decide how often they hear from us. The detour counts as one more receiver. */
  private readonly known = new Map<string, Receiver>();
  private readonly interest = new Interest();
  private readonly round = new Interest();
  private readonly busy = new Set<string>();
  private readonly lanes = new Lanes((user, data) => { if (this.linked.has(user)) this.inbox.get('pos')?.(user, data); });
  private here: Position | null = null;
  private movedAt = 0; private routesAt = 0;
  private room!: Room;
  private actions!: Record<Action, MessageAction>;
  private readonly inbox = new Map<Action, (user: string, data: unknown) => void>();
  private me!: Profile;
  private profile!: { set(value: Profile): Promise<void> };
  private readonly budget = new Map<string, { second: number; count: number }>();

  get connected(): boolean {
    return this.users.size > 0 || Object.values(getRelaySockets()).some((socket) => socket?.readyState === WebSocket.OPEN);
  }

  /** Sound and pictures need this. */
  direct(user: string): boolean { return this.linked.has(user); }

  async start(code: string, me: (self: string) => Promise<Profile>, on: Handlers): Promise<void> {
    let name = 'campus';
    if (code) {
      const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${APP}/${code}`));
      name = `class-${[...new Uint8Array(hash)].slice(0, 16).map((b) => b.toString(16).padStart(2, '0')).join('')}`;
    }
    const [clock, { Detour }] = await Promise.all([clockError(), import('./detour')]);
    const room = (this.room = joinRoom({
      appId: APP, identity: 'none', use: [scale({ maxDirectPeers: DIRECT })], rtcConfig: { iceServers: TEST_RELAYS ? [] : ICE },
      relayConfig: { urls: TEST_RELAYS?.split(',') ?? SIGNALING, redundancy: SIGNALING.length, warnOnRelayFailure: false }, ...(code ? { password: code } : {}),
    }, name) as unknown as Room);
    this.self = (await room.getSelf()).userId;
    const listen = <T>(action: Action, read: (data: unknown) => T | null, handler: (user: string, value: T) => void) => {
      const pass = (user: string, data: unknown) => { if (this.allowed(user)) { const value = read(data); if (value !== null) handler(user, value); } };
      this.inbox.set(action, pass);
      this.actions[action].onMessage((data, { userId }) => pass(userId, data));
    };
    this.actions = { pos: room.makeAction('pos'), wave: room.makeAction('wave'), game: room.makeAction('game'), call: room.makeAction('call'), quest: room.makeAction('quest') };
    listen('pos', readPosition, (user, at) => { this.knows(user).at = at; on.position(user, at); });
    listen('wave', () => true, on.wave);
    listen('game', readGame, on.game);
    listen('call', readCall, on.call);
    listen('quest', readWitness, on.witness);
    const profile = (this.me = { ...(await me(this.self)), wire: VERSION }), met = (user: string, other: Profile) => { this.knows(user).old = (other.wire ?? 0) < VERSION; this.routesAt = 0; this.interest.forget(user); on.profile(user, other); };
    const state = room.makeUserState<Profile>('me', profile as never);
    this.profile = state as unknown as typeof this.profile;
    state.onChange((value, { userId, self }) => { const other = self ? null : readProfile(value); if (other && !this.blocked.has(userId)) met(userId, other); }, { replay: true });
    await this.profile.set(profile);
    room.onUserJoin(({ userId }) => { const known = this.users.has(userId); this.linked.add(userId); this.users.add(userId); this.interest.forget(userId); this.routesAt = 0; if (known) on.direct(userId); }, { replay: true });
    room.onUserLeave(({ userId }) => { this.linked.delete(userId); this.detour?.lost(userId); this.users.delete(userId); this.budget.delete(userId); this.known.delete(userId); this.lanes.close(userId); this.interest.forget(userId); on.left(userId); });
    room.onPeerStream((stream, { userId }) => { if (!this.blocked.has(userId)) on.stream(userId, stream); });
    room.onError((error) => console.info('Network:', error.code));
    this.detour = await Detour.open({
      self: this.self, direct: (user) => this.linked.has(user), profile: () => this.me,
      sockets: () => Object.values(getRelaySockets()).filter((socket) => !!socket),
      came: (user, value) => { const other = readProfile(value); if (!other || this.blocked.has(user)) return; this.users.add(user); met(user, other); },
      left: (user) => { this.users.delete(user); this.budget.delete(user); this.known.delete(user); on.left(user); },
      receive: (action, user, data) => { if (this.users.has(user)) this.inbox.get(action)?.(user, data); },
    }, `${APP}/${name}/${code}`, clock);
  }

  private allowed(user: string): boolean {
    if (this.blocked.has(user)) return false;
    const second = Math.floor(performance.now() / 1000), entry = this.budget.get(user);
    if (entry?.second !== second) { this.budget.set(user, { second, count: 1 }); return true; }
    return ++entry.count <= RATE;
  }

  private send(action: Action, data: DataPayload, target?: string | string[]): void {
    if (!this.actions) return;
    const all = target === undefined ? undefined : [target].flat(), direct = all?.filter((user) => this.linked.has(user)), round = all?.filter((user) => !this.linked.has(user));
    if (direct ? direct.length : this.linked.size) this.actions[action].send(data, direct ? { target: direct } : {}).catch(() => { /* they have just left */ });
    if (round?.length !== 0) this.detour?.send(action, data, round);
  }
  private knows(user: string): Receiver {
    let receiver = this.known.get(user);
    if (!receiver) this.known.set(user, (receiver = { at: null, hops: 1, old: true }));
    return receiver;
  }
  /** Where somebody was when we last heard from them */
  place(user: string): Position | null { return this.known.get(user)?.at ?? null; }
  /** To be called all the time. Who really hears about it is up to interest.ts. `last`: there will be nothing more for a while. */
  position(p: Position, last = false): void {
    if (last) { this.movedAt = 0; this.interest.forget(); this.round.forget(); }
    const now = performance.now(), linked = new Map<string, Receiver>(), round: Receiver = { at: null, hops: 1, old: false, repeats: true };
    this.here = p;
    if (!this.actions || now - this.movedAt < 45) return;
    this.movedAt = now;
    if (now - this.routesAt > 2000) {
      this.routesAt = now;
      for (const { userId, hops, direct, connection } of Object.values(this.room.getPeers())) {
        const receiver = this.known.get(userId);
        if (!receiver) continue;
        receiver.hops = hops;
        if (direct && connection && !receiver.old) this.lanes.open(userId, connection); else this.lanes.close(userId);
      }
    }
    for (const user of this.users) {
      const receiver = this.knows(user);
      if (!this.linked.has(user)) { round.old ||= receiver.old; if (!round.at || away(p, receiver.at) < away(p, round.at)) round.at = receiver.at; }
      else if (!this.busy.has(user)) linked.set(user, Object.assign(receiver, { lossy: this.lanes.has(user) })); // What cannot be sent now will be outdated later.
    }
    const list = [p.zone, hundredths(p.x), hundredths(p.z), hundredths(p.yaw), p.anim, hundredths(p.phase)], bytes = encodePosition(p, now);
    for (const user of this.interest.due(p, now, linked)) {
      if (this.lanes.send(user, bytes)) continue;
      this.busy.add(user);
      this.actions.pos.send(linked.get(user)!.old ? list : bytes, { target: user }).catch(() => { /* they have just left */ }).finally(() => this.busy.delete(user));
    }
    if (this.round.due(p, now, new Map([[round.old ? 'old' : 'new', round]])).length) this.detour?.send('pos', round.old ? list : asText(bytes));
  }
  wave(user: string): void { this.send('wave', 1, user); }
  private neighbours(): string[] { return [...this.users].filter((user) => (this.place(user)?.zone ?? this.here?.zone) === this.here?.zone); }
  /** Without a target it concerns everybody in the same place. */
  game(message: GameMessage, target: string | string[] = this.neighbours()): void { this.send('game', { ...message }, target); }
  call(message: CallMessage, target: string | string[]): void { this.send('call', { ...message }, target); }
  witness(message: WitnessMessage, target: string): void { this.send('quest', { ...message }, target); }
  /** Tells everyone about a new name or more stars */
  async introduce(me: Profile): Promise<void> { this.me = { ...me, wire: VERSION }; this.detour?.introduce(); await this.profile?.set(this.me); }
  addStream(stream: MediaStream, target: string): void { this.room.addStream(stream, { target }).then(() => this.limit(target)).catch((error) => console.info('Stream:', error)); }
  /** The picture is shown as small as a stamp, and a TURN server or a phone may have to pay for every byte. */
  private limit(user: string): void {
    for (const { userId, connection } of Object.values(this.room.getPeers())) if (userId === user) for (const sender of connection?.getSenders() ?? []) {
      if (sender.track?.kind !== 'video') continue;
      const wish = sender.getParameters();
      for (const encoding of wish.encodings ?? []) encoding.maxBitrate = VIDEO;
      sender.setParameters(wish).catch((error) => console.info('Video:', error));
    }
  }
  removeStream(stream: MediaStream, target?: string): void { this.room.removeStream(stream, target ? { target } : {}); }
  leave(): Promise<void> { this.detour?.close(); return this.room?.leave() ?? Promise.resolve(); }
}
const hundredths = (v: number) => Math.round(v * 100) / 100;
const away = (p: Position, at: Position | null) => (at?.zone === p.zone ? Math.hypot(at.x - p.x, at.z - p.z) : Infinity);
