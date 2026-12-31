import { getRelaySockets, joinRoom, scale } from 'trystero';
import type { DataPayload, MessageAction, Room } from '@trystero-p2p/core/types';
import { SIGNALING } from '../relays.mjs';
import { readCall, readGame, readPosition, readProfile, readWitness, type CallMessage, type GameMessage, type Position, type Profile, type WitnessMessage } from './protocol';

const TEST_RELAYS = import.meta.env.VITE_RELAYS as string | undefined;
const APP = 'manuelb.github.io/gisw-open-world/1';
const ICE = [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun.cloudflare.com:3478' }];
/** More direct connections mean fewer detours, but more work for phones. Beyond that, messages hop from player to player. */
const DIRECT = 8;
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', CODE_LENGTH = 10;
/** Messages per second we accept from one player */
const RATE = 60;

export interface Handlers {
  profile(user: string, profile: Profile): void;
  position(user: string, position: Position): void;
  left(user: string): void;
  joined(user: string): void;
  wave(user: string): void;
  game(user: string, message: GameMessage): void;
  call(user: string, message: CallMessage): void;
  witness(user: string, message: WitnessMessage): void;
  stream(user: string, stream: MediaStream): void;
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
  /** Chosen by the player. Nothing from them gets through any more. */
  readonly blocked = new Set<string>();
  private room!: Room;
  private actions!: Record<'pos' | 'wave' | 'game' | 'call' | 'quest', MessageAction>;
  private profile!: { set(value: Profile): Promise<void> };
  private readonly budget = new Map<string, { second: number; count: number }>();

  get connected(): boolean {
    return this.users.size > 0 || Object.values(getRelaySockets()).some((socket) => socket?.readyState === WebSocket.OPEN);
  }

  async start(code: string, me: (self: string) => Promise<Profile>, on: Handlers): Promise<void> {
    let name = 'campus';
    if (code) {
      const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${APP}/${code}`));
      name = `class-${[...new Uint8Array(hash)].slice(0, 16).map((b) => b.toString(16).padStart(2, '0')).join('')}`;
    }
    const room = (this.room = joinRoom({
      appId: APP, identity: 'none', use: [scale({ maxDirectPeers: DIRECT })], rtcConfig: { iceServers: TEST_RELAYS ? [] : ICE },
      relayConfig: { urls: TEST_RELAYS?.split(',') ?? SIGNALING, redundancy: SIGNALING.length, warnOnRelayFailure: false }, ...(code ? { password: code } : {}),
    }, name) as unknown as Room);
    this.self = (await room.getSelf()).userId;
    const listen = <T>(action: MessageAction, read: (data: unknown) => T | null, handler: (user: string, value: T) => void) =>
      action.onMessage((data, { userId }) => { if (this.allowed(userId)) { const value = read(data); if (value !== null) handler(userId, value); } });
    this.actions = { pos: room.makeAction('pos'), wave: room.makeAction('wave'), game: room.makeAction('game'), call: room.makeAction('call'), quest: room.makeAction('quest') };
    listen(this.actions.pos, readPosition, on.position);
    listen(this.actions.wave, () => true, on.wave);
    listen(this.actions.game, readGame, on.game);
    listen(this.actions.call, readCall, on.call);
    listen(this.actions.quest, readWitness, on.witness);
    const profile = await me(this.self);
    const state = room.makeUserState<Profile>('me', profile as never);
    this.profile = state as unknown as typeof this.profile;
    state.onChange((value, { userId, self }) => { const other = self ? null : readProfile(value); if (other && !this.blocked.has(userId)) on.profile(userId, other); }, { replay: true });
    await this.profile.set(profile);
    room.onUserJoin(({ userId }) => { this.users.add(userId); on.joined(userId); }, { replay: true });
    room.onUserLeave(({ userId }) => { this.users.delete(userId); this.budget.delete(userId); on.left(userId); });
    room.onPeerStream((stream, { userId }) => { if (!this.blocked.has(userId)) on.stream(userId, stream); });
    room.onError((error) => console.info('Network:', error.code));
  }

  private allowed(user: string): boolean {
    if (this.blocked.has(user)) return false;
    const second = Math.floor(performance.now() / 1000), entry = this.budget.get(user);
    if (entry?.second !== second) { this.budget.set(user, { second, count: 1 }); return true; }
    return ++entry.count <= RATE;
  }

  private send(action: 'pos' | 'wave' | 'game' | 'call' | 'quest', data: DataPayload, target?: string | string[]): void {
    if (!this.actions || (Array.isArray(target) && target.length === 0)) return;
    this.actions[action].send(data, target === undefined ? {} : { target }).catch(() => { /* they have just left */ });
  }
  position(p: Position): void { if (this.users.size) this.send('pos', [p.zone, round(p.x), round(p.z), round(p.yaw), p.anim, round(p.phase)]); }
  wave(user: string): void { this.send('wave', 1, user); }
  game(message: GameMessage, target?: string | string[]): void { this.send('game', { ...message }, target); }
  call(message: CallMessage, target: string | string[]): void { this.send('call', { ...message }, target); }
  witness(message: WitnessMessage, target: string): void { this.send('quest', { ...message }, target); }
  /** Tells everyone about a new name or more stars */
  async introduce(me: Profile): Promise<void> { await this.profile?.set(me); }
  addStream(stream: MediaStream, target: string): void { this.room.addStream(stream, { target }).catch((error) => console.info('Stream:', error)); }
  removeStream(stream: MediaStream, target?: string): void { this.room.removeStream(stream, target ? { target } : {}); }
  leave(): Promise<void> { return this.room?.leave() ?? Promise.resolve(); }
}
const round = (v: number) => Math.round(v * 100) / 100;
