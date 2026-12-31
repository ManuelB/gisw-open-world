import { ANIM_COUNT, ZONE_COUNT } from './limits';
import type { Position } from './protocol';

/**
 * A position in 9 to 12 bytes instead of about 35 as JSON:
 *   0     version (upper half) and what follows at the end: 1 = movement, 2 = progress of an exercise
 *   1     zone and animation, half a byte each
 *   2-3   clock of the sender in steps of 10 ms. It tells older messages from newer ones and shows how long one was on its way.
 *   4-7   x and z in steps of 1/32 m
 *   8     direction
 *   then  vx and vz in 1/12 m/s (2 bytes), phase (1 byte)
 */
export const VERSION = 2;
const MOVES = 1, EXERCISES = 2;
/** 16 bits reach from -512 m to 1536 m. Every zone has to lie in between. */
const WEST = -512, GRID = 32, SPEED = 12, TURN = 256 / (2 * Math.PI);
export const TICK_MS = 10;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Math.round(v)));

export function encodePosition(p: Position, now: number): Uint8Array<ArrayBuffer> {
  const vx = clamp(p.vx * SPEED, -127, 127), vz = clamp(p.vz * SPEED, -127, 127), phase = clamp(p.phase * 255, 0, 255);
  const flags = (vx || vz ? MOVES : 0) | (phase ? EXERCISES : 0), bytes = new Uint8Array(9 + (flags & MOVES ? 2 : 0) + (flags & EXERCISES ? 1 : 0)), view = new DataView(bytes.buffer);
  bytes[0] = (VERSION << 4) | flags;
  bytes[1] = (p.zone << 4) | p.anim;
  view.setUint16(2, Math.floor(now / TICK_MS) & 0xffff);
  view.setUint16(4, clamp((p.x - WEST) * GRID, 0, 0xffff));
  view.setUint16(6, clamp((p.z - WEST) * GRID, 0, 0xffff));
  bytes[8] = Math.round(p.yaw * TURN) & 255;
  if (flags & MOVES) { view.setInt8(9, vx); view.setInt8(10, vz); }
  if (flags & EXERCISES) bytes[bytes.length - 1] = phase;
  return bytes;
}

/** The same as text, for the detour through the relays */
export const asText = (bytes: Uint8Array): string => btoa(String.fromCharCode(...bytes));

/** Everything else is dropped, also versions we do not know yet. */
export function decodePosition(data: unknown): Position | null {
  if (typeof data === 'string' && data.length <= 16) try { data = Uint8Array.from(atob(data), (c) => c.charCodeAt(0)); } catch { return null; }
  if (!(data instanceof Uint8Array) || data.length < 9 || data.length > 12) return null;
  const view = new DataView(data.buffer, data.byteOffset, data.length), flags = data[0]! & 15, zone = data[1]! >> 4, anim = data[1]! & 15;
  if (data[0]! >> 4 !== VERSION || flags > 3 || data.length !== 9 + (flags & MOVES ? 2 : 0) + (flags & EXERCISES ? 1 : 0) || zone >= ZONE_COUNT || anim >= ANIM_COUNT) return null;
  return {
    zone, anim, clock: view.getUint16(2), x: view.getUint16(4) / GRID + WEST, z: view.getUint16(6) / GRID + WEST, yaw: data[8]! / TURN,
    vx: flags & MOVES ? view.getInt8(9) / SPEED : 0, vz: flags & MOVES ? view.getInt8(10) / SPEED : 0, phase: flags & EXERCISES ? data[data.length - 1]! / 255 : 0,
  };
}
