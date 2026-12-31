import type { Thing } from './things';

/** One place of a thing in the world. `y` is the height of the floor there. */
export interface Place { thing: Thing; x: number; y: number; z: number }
export interface Me { x: number; y: number; z: number; speed: number }
/** Who runs past does not start anything. Who has a video keeps it a little beyond the edge and for a moment, so that it does not flicker. */
export const DWELL_MS = 900, LEAVE_MS = 500, SLOW = 1.5, EDGE = 1.35, STOREY = 1.7;

/** Decides which thing has our attention. Knows nothing about the page and the player. */
export class Watch {
  current: Place | null = null;
  private wish: Place | null = null;
  private wishedAt = 0;
  private awayAt = 0;
  private readonly closed = new Set<string>();

  /** A few times per second. `busy`: a game, a panel or a door is more important. */
  step(now: number, places: readonly Place[], me: Me, busy: boolean): Place | null {
    const far = (p: Place) => (Math.abs(p.y - me.y) > STOREY ? Infinity : Math.hypot(p.x - me.x, p.z - me.z) / p.thing.r);
    // Closed stays closed until somebody has really gone away.
    for (const id of this.closed) if (!places.some((p) => p.thing.id === id && far(p) < EDGE)) this.closed.delete(id);
    if (busy || (this.current && !places.includes(this.current))) { this.current = this.wish = null; return null; }
    if (this.current) {
      if (far(this.current) < EDGE) this.awayAt = now;
      else if (now - this.awayAt >= LEAVE_MS) this.current = null;
    }
    let best: Place | null = null;
    for (const p of places) if (far(p) < Math.min(1, best ? far(best) : 1) && !this.closed.has(p.thing.id)) best = p;
    if (this.current && (!best || far(this.current) < 1)) best = this.current;
    if (best !== this.wish || me.speed > SLOW) { this.wish = best; this.wishedAt = now; }
    if (best && best !== this.current && now - this.wishedAt >= DWELL_MS) { this.current = best; this.awayAt = now; }
    return this.current;
  }
  close(): void {
    if (this.current) this.closed.add(this.current.thing.id);
    this.current = this.wish = null;
  }
}
