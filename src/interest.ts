import { ahead } from './motion';
import type { Position } from './protocol';
import { decodePosition, encodePosition } from './wire';

/** Shortest pause between two messages, tolerated error of their picture of us, and when they hear from us in any case */
interface Need { pause: number; metres: number; turn: number; anyway: number }
const CLOSE: Need = { pause: 100, metres: 0.12, turn: 0.15, anyway: 2500 };
const VISIBLE: Need = { pause: 250, metres: 0.5, turn: 0.5, anyway: 5000 };
/** A dot on the map */
const DISTANT: Need = { pause: 1000, metres: 2.5, turn: 9, anyway: 10_000 };
/** In another room only the room counts. */
const ELSEWHERE: Need = { pause: 1000, metres: Infinity, turn: 9, anyway: 10_000 };
const CLOSE_M = 12, VISIBLE_M = 45;

/** Bytes per second for positions, 384 kbit/s. That includes what WebRTC and Trystero add and what others have to pass on for us. */
const BUDGET = 48_000;
/** Bytes for one message, and for each hop of a message that has to be signed and passed on by other players */
const DIRECT = 110, RELAYED = 480;

export interface Receiver {
  /** Where they are, as far as we know, and over how many connections a message goes to them */
  at: Position | null; hops: number;
  /** Has not reloaded the page since the update and stands still between two messages */
  old: boolean;
  /** Repeats the last message without our help */
  repeats?: boolean;
  /** What we send can get lost. Then a second message follows soon, or a lost stop would let us walk on for seconds. */
  lossy?: boolean;
}

const need = (me: Position, at: Position | null): Need => {
  if (!at) return CLOSE;
  if (at.zone !== me.zone) return ELSEWHERE;
  const d = Math.hypot(at.x - me.x, at.z - me.z);
  return d <= CLOSE_M ? CLOSE : d <= VISIBLE_M ? VISIBLE : DISTANT;
};
const angle = (a: number, b: number) => Math.abs(((((a - b) % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI)) - Math.PI);

/**
 * Decides who hears about our position now. Everybody gets a message when their picture of us has become too wrong,
 * and how wrong it may be depends on how far away they are. If there is not enough budget for all, the most urgent come first.
 */
export class Interest {
  private readonly told = new Map<string, { p: Position; at: number; echo: boolean }>();
  private credit = BUDGET / 4;
  private last = 0;

  /** They have joined or left: whatever they knew does not count any more. Without a name: everybody has to hear from us now. */
  forget(user?: string): void { if (user === undefined) this.told.clear(); else this.told.delete(user); }

  due(me: Position, now: number, receivers: ReadonlyMap<string, Receiver>): string[] {
    this.credit = Math.min(BUDGET / 4, this.credit + (BUDGET * Math.max(0, now - this.last)) / 1000);
    this.last = now;
    const waiting: { user: string; urgency: number; cost: number; echo: boolean }[] = [];
    for (const [user, { at, hops, old, repeats, lossy }] of receivers) {
      const told = this.told.get(user), n = need(me, at), since = told ? now - told.at : Infinity;
      if (since < n.pause) continue;
      const wrong = told ? this.wrong(me, told.p, since, n, old) : Infinity, urgency = Math.max(repeats || !told ? 0 : since / n.anyway, wrong);
      if (urgency >= 1 || told?.echo) waiting.push({ user, urgency, cost: hops > 1 ? RELAYED * hops : DIRECT, echo: !!lossy && wrong >= 1 });
    }
    waiting.sort((a, b) => b.urgency - a.urgency);
    const chosen: string[] = [];
    let seen: Position | null = null;
    for (const { user, cost, echo } of waiting) {
      if (this.credit <= 0) break;
      this.credit -= cost;
      seen ??= decodePosition(encodePosition(me, now)); // with the same rounding as at the receiver
      this.told.set(user, { p: seen!, at: now, echo });
      chosen.push(user);
    }
    return chosen;
  }
  /** How wrong is their picture of us? From 1 on it is too wrong. */
  private wrong(me: Position, p: Position, since: number, n: Need, old: boolean): number {
    if (me.zone !== p.zone) return Infinity;
    if (n === ELSEWHERE) return 0;
    const they = old ? p : ahead(p, since / 1000); // the old version does not walk on by itself
    const far = Math.hypot(me.x - they.x, me.z - they.z) / (old ? Math.min(0.5, n.metres) : n.metres), changed = me.anim !== p.anim || (n !== DISTANT && Math.abs(me.phase - p.phase) > 0.07);
    return Math.max(far, angle(me.yaw, p.yaw) / n.turn, changed ? 2 : 0);
  }
}
