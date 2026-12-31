import { MAX_CALL } from './protocol';

export interface Point { x: number; z: number }
/** A chat starts at NEAR metres and ends at FAR, so that it does not flicker at the edge. */
const NEAR = 4, FAR = 6.5;
/** Everyone who stands with us: close to us, or close to somebody who is. `together` are those we already talk to. */
export function circleOf(me: Point, others: ReadonlyMap<string, Point>, together: ReadonlySet<string>): string[] {
  const far = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z), found = new Set<string>(), open: [string, Point][] = [['', me]];
  for (let next = open.pop(); next; next = open.pop()) {
    const [from, at] = next;
    for (const [user, p] of others) if (!found.has(user) && far(at, p) <= (together.has(user) && (!from || together.has(from)) ? FAR : NEAR)) { found.add(user); open.push([user, p]); }
  }
  return [...found].sort((a, b) => Number(together.has(b)) - Number(together.has(a)) || far(me, others.get(a)!) - far(me, others.get(b)!)).slice(0, MAX_CALL - 1);
}
