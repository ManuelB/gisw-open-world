import type { Position } from './protocol';
import { TICK_MS } from './wire';

/** After this many seconds without news nobody walks on. */
const LEAD_S = 1.5;
/** An error this large is a jump, not a step. */
const JUMP_M = 6;
/** A message that was held up longer than this is not made up for completely. */
const LATE_TICKS = 50;

/** Dead reckoning: where somebody is `seconds` after a message, if they just walk on. Both sides calculate the same. */
export function ahead(p: Position, seconds: number): { x: number; z: number } {
  const s = Math.min(LEAD_S, Math.max(0, seconds));
  return { x: p.x + p.vx * s, z: p.z + p.vz * s };
}
/** The clock of the messages has 16 bits and starts again every eleven minutes. */
const signed = (ticks: number) => ((ticks + 0x8000) & 0xffff) - 0x8000;

/** Turns the rare messages of one player into a smooth movement. */
export class Motion {
  x = 0; z = 0; yaw = 0;
  last: Position | null = null;
  /** When the last message was sent, on our clock */
  private at = 0;
  private heard = 0;
  /** Difference between their clock and ours for the fastest message of the last ten to twenty seconds. It shows how late the others are. */
  private offset = 0; private next = 0; private since = -Infinity;
  private errorX = 0; private errorZ = 0;

  /** Returns false if a newer message has already been here. */
  hear(p: Position, now: number): boolean {
    let late = 0;
    if (p.clock !== undefined) {
      if (this.last?.clock !== undefined && now - this.heard < 60_000 && signed(p.clock - this.last.clock) < 0) return false;
      const offset = Math.floor(now / TICK_MS) - p.clock, less = (than: number) => (signed(offset - than) < 0 ? offset : than);
      if (now - this.since > 10_000) { this.offset = now - this.since > 20_000 ? offset : this.next; this.next = offset; this.since = now; } // devices sleep, clocks drift
      this.next = less(this.next);
      this.offset = less(this.offset);
      late = signed(offset - this.offset);
    }
    const before = this.last;
    this.last = p;
    this.heard = now;
    this.at = now - Math.min(LATE_TICKS, late) * TICK_MS;
    const { x, z } = ahead(p, (now - this.at) / 1000);
    if (!before || before.zone !== p.zone || Math.hypot(this.x - x, this.z - z) > JUMP_M) { this.x = x; this.z = z; this.yaw = p.yaw; }
    // What we show does not jump. The difference fades away.
    this.errorX = this.x - x;
    this.errorZ = this.z - z;
    return true;
  }
  update(now: number, dt: number): void {
    if (!this.last) return;
    const { x, z } = ahead(this.last, (now - this.at) / 1000), left = Math.exp(-dt * 9);
    this.errorX *= left;
    this.errorZ *= left;
    this.x = x + this.errorX;
    this.z = z + this.errorZ;
    const turn = ((((this.last.yaw - this.yaw) % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI)) - Math.PI;
    this.yaw += turn * (1 - Math.exp(-dt * 10));
  }
}
