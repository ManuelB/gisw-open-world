import { ANIM_COUNT, LOOK_COUNT, ZONE_COUNT } from './limits';
import { stationById } from './games/stations';

/** Everything other browsers send is untrusted. Whatever does not pass these checks is dropped. */
export type Mode = 'versus' | 'coop';
export interface Profile { name: string; id: string; look: number }
export interface Position { zone: number; x: number; z: number; yaw: number; anim: number; phase: number }
export type GameMessage =
  | { t: 'open'; id: string; station: string; mode: Mode; players: string[] }
  | { t: 'join' | 'leave' | 'close'; id: string }
  | { t: 'start'; id: string; seed: number; players: string[] }
  | { t: 'score'; id: string; points: number; done: boolean };
export type CallMessage =
  | { t: 'invite'; id: string; members: string[] }
  | { t: 'join' | 'decline' | 'leave'; id: string }
  | { t: 'welcome'; id: string; members: string[] }
  | { t: 'chat'; id: string; text: string };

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
  return { name: cleanText(v.name, 16), id: v.id, look: v.look };
}
export function readPosition(v: unknown): Position | null {
  if (!Array.isArray(v) || v.length !== 6 || !v.every(Number.isFinite)) return null;
  const [zone, x, z, yaw, anim, phase] = v as [number, number, number, number, number, number];
  if (!whole(zone, ZONE_COUNT - 1) || !whole(anim, ANIM_COUNT - 1) || Math.abs(x) > 2000 || Math.abs(z) > 400) return null;
  return { zone, x, z, yaw: yaw % (2 * Math.PI), anim, phase: Math.min(1, Math.max(0, phase)) };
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
  if (!record(v) || !key(v.id)) return null;
  const id = v.id;
  switch (v.t) {
    case 'invite': case 'welcome': return keys(v.members, MAX_CALL) ? { t: v.t, id, members: v.members } : null;
    case 'join': case 'decline': case 'leave': return { t: v.t, id };
    case 'chat': { const text = cleanText(v.text, 200); return text ? { t: 'chat', id, text } : null; }
    default: return null;
  }
}
