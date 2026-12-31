import { ANIM_COUNT, LOOK_COUNT, ZONE_COUNT } from './limits';
import { stationById } from './games/stations';
import { KEY, SIGNED } from './identity';
import type { Shared } from './quests/log';
import { decodePosition } from './wire';

/** Everything other browsers send is untrusted. Whatever does not pass these checks is dropped. */
export type Mode = 'versus' | 'coop';
export interface Profile {
  name: string; id: string; look: number;
  /** Public key of the identity, number of finished quests, and the signature that ties both to this connection */
  key?: string; stars?: number; proof?: string;
  /** The latest format of positions that this browser reads, see wire.ts */
  wire?: number;
}
/** `vx`, `vz`: movement in metres per second. `clock` belongs to the binary format in wire.ts. */
export interface Position { zone: number; x: number; z: number; yaw: number; anim: number; phase: number; vx: number; vz: number; clock?: number }
export type GameMessage =
  | { t: 'open'; id: string; station: string; mode: Mode; players: string[] }
  | { t: 'join' | 'leave' | 'close'; id: string }
  | { t: 'start'; id: string; seed: number; players: string[] }
  | { t: 'score'; id: string; points: number; done: boolean };
/** `sig` belongs to the statement in quests/log.ts: the sender was there when the receiver did this. */
export interface WitnessMessage { kind: Shared; ref: string; at: number; sig: string }
export type CallMessage =
  /** "You are close to me and I would like to talk" — or no longer */
  | { t: 'here'; on: boolean }
  | { t: 'chat'; text: string };

export const MAX_CALL = 6;
export const MAX_PLAYERS = 12;
type Raw = Record<string, unknown>;
const record = (v: unknown): v is Raw => typeof v === 'object' && v !== null && !Array.isArray(v);
const whole = (v: unknown, max: number): v is number => Number.isInteger(v) && (v as number) >= 0 && (v as number) <= max;
const key = (v: unknown): v is string => typeof v === 'string' && v.length > 0 && v.length <= 100;
const keys = (v: unknown, max: number): v is string[] => Array.isArray(v) && v.length <= max && v.every(key);

/** Removes control and invisible characters and shortens. */
export const cleanText = (v: unknown, max: number): string =>
  typeof v === 'string' ? [...v.normalize('NFC').replace(/[\p{C}\p{Z}]+/gu, ' ').trim()].slice(0, max).join('') : '';

export function readProfile(v: unknown): Profile | null {
  if (!record(v) || !whole(v.look, LOOK_COUNT - 1) || typeof v.id !== 'string' || !/^[0-9a-f]{5}$/.test(v.id)) return null;
  const signed = typeof v.key === 'string' && KEY.test(v.key) && typeof v.proof === 'string' && SIGNED.test(v.proof) && whole(v.stars, 99);
  return { name: cleanText(v.name, 16), id: v.id, look: v.look, ...(signed ? { key: v.key as string, proof: v.proof as string, stars: v.stars as number } : {}), ...(whole(v.wire, 99) ? { wire: v.wire } : {}) };
}
export function readWitness(v: unknown): WitnessMessage | null {
  if (!record(v) || !key(v.ref) || (v.kind !== 'team' && v.kind !== 'circle' && v.kind !== 'wave')) return null;
  return Number.isSafeInteger(v.at) && typeof v.sig === 'string' && SIGNED.test(v.sig) ? { kind: v.kind, ref: v.ref, at: v.at as number, sig: v.sig } : null;
}
/** Lists are the format before wire.ts. Players who have not reloaded the page since the update still send it. */
export function readPosition(v: unknown): Position | null {
  if (!Array.isArray(v)) return decodePosition(v);
  if (v.length !== 6 || !v.every(Number.isFinite)) return null;
  const [zone, x, z, yaw, anim, phase] = v as [number, number, number, number, number, number];
  if (!whole(zone, ZONE_COUNT - 1) || !whole(anim, ANIM_COUNT - 1) || Math.abs(x) > 2000 || Math.abs(z) > 400) return null;
  return { zone, x, z, yaw: yaw % (2 * Math.PI), anim, phase: Math.min(1, Math.max(0, phase)), vx: 0, vz: 0 };
}
export function readGame(v: unknown): GameMessage | null {
  if (!record(v) || !key(v.id)) return null;
  const id = v.id;
  switch (v.t) {
    case 'open': return typeof v.station === 'string' && stationById.has(v.station) && (v.mode === 'versus' || v.mode === 'coop') && keys(v.players, MAX_PLAYERS)
      ? { t: 'open', id, station: v.station, mode: v.mode, players: v.players } : null;
    case 'join': case 'leave': case 'close': return { t: v.t, id };
    case 'start': return whole(v.seed, 2 ** 32) && keys(v.players, MAX_PLAYERS) ? { t: 'start', id, seed: v.seed, players: v.players } : null;
    case 'score': return whole(v.points, 1500) && typeof v.done === 'boolean' ? { t: 'score', id, points: v.points, done: v.done } : null;
    default: return null;
  }
}
export function readCall(v: unknown): CallMessage | null {
  if (!record(v)) return null;
  if (v.t === 'here') return typeof v.on === 'boolean' ? { t: 'here', on: v.on } : null;
  const text = v.t === 'chat' ? cleanText(v.text, 200) : '';
  return text ? { t: 'chat', text } : null;
}
