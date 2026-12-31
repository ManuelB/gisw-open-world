import { hash, KEY, SIGNED, verify, type Identity } from '../identity';
import { BOARDS, stationById } from '../games/stations';

/** Another player confirms with their own signature that they were there. */
export interface Witness { by: string; at: number; sig: string }
export type Shared = 'team' | 'circle' | 'wave' | 'invite';
/** What a player has done. Facts are only kept on this device. */
export type Fact =
  | { t: 'me'; key: string }
  | { t: 'game'; ref: string; station: string; points: number; players: number }
  | { t: 'visit'; zone: string } | { t: 'find'; id: string }
  | { t: 'team'; ref: string; station: string; players: number; witnesses: Witness[] }
  | { t: 'circle'; ref: string; witnesses: Witness[] }
  | { t: 'wave'; ref: string; witnesses: Witness[] }
  /** Somebody has come through our link. `ref` belongs to the guest, so everybody counts once. */
  | { t: 'invite'; ref: string; witnesses: Witness[] }
  | { t: 'place'; place: string }
  | { t: 'tick'; quest: string } | { t: 'begin'; quest: string } | { t: 'timer'; quest: string }
  | { t: 'bus'; way: 'to' | 'from'; delay: number }
  | { t: 'litter'; kind: string; before: string; after: string };
/** `net`: the time comes from the web server, not from the clock of the device */
export interface Entry { at: number; net: boolean; prev: string; fact: Fact; sig: string }

export const MAX_ENTRIES = 6000;
export const MINUTE = 60_000, READING_MINUTES = 10, TICK_PAUSE_MINUTES = 10, WITNESS_MINUTES = 5;
/** Guests come while the player who has invited them is away, so their confirmation may be older. */
const INVITE_MINUTES = 40 * 24 * 60;
export const guestRef = (guest: string): string => `invite-${guest.slice(0, 32)}`;
export const day = (at: number): string => { const d = new Date(at); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
/** Quests that count once a day. The others may be ticked again after a pause. */
export const DAILY = new Set(['teeth', 'kind', 'energy']);
const text = (v: unknown, max = 60): v is string => typeof v === 'string' && v.length > 0 && v.length <= max;

export const statement = (kind: Shared, ref: string, by: string, to: string, at: number): string => ['gisw-open-world/witness/1', kind, ref, by, to, at].join('|');
const body = (e: Omit<Entry, 'sig'>): string => `gisw-open-world/log/1|${JSON.stringify([e.at, e.net, e.prev, e.fact])}`;

/** The rules. They hold when something is added and again whenever the log is loaded. Returns why a fact does not count. */
export function refuse(fact: Fact, at: number, before: readonly Entry[]): string | null {
  if (before.length >= MAX_ENTRIES) return 'full';
  const last = before.at(-1), facts = before.map((e) => e.fact);
  if (last && at < last.at) return 'time runs backwards';
  if ((before.length === 0) !== (fact.t === 'me')) return 'order';
  const today = (t: Fact['t'], same: (f: never) => boolean) => before.some((e) => e.fact.t === t && day(e.at) === day(at) && same(e.fact as never));
  switch (fact.t) {
    case 'me': return KEY.test(fact.key) ? null : 'key';
    case 'game': {
      const board = BOARDS[fact.station];
      if (!board || !text(fact.ref) || !Number.isInteger(fact.points) || fact.points < 1 || fact.points > board.maxPoints) return 'points';
      const rounds = before.filter((e) => e.fact.t === 'game');
      if (rounds.some((e) => (e.fact as { ref: string }).ref === fact.ref)) return 'counted already';
      return rounds.length && at - rounds.at(-1)!.at < board.minSeconds * 1000 ? 'too fast' : null;
    }
    case 'visit': return text(fact.zone, 10) && !facts.some((f) => f.t === 'visit' && f.zone === fact.zone) ? null : 'known';
    case 'find': return text(fact.id, 20) && !facts.some((f) => f.t === 'find' && f.id === fact.id) ? null : 'known';
    case 'team': case 'circle': case 'wave': case 'invite': {
      if (!text(fact.ref) || (fact.t === 'team' && !stationById.has(fact.station)) || !Array.isArray(fact.witnesses) || fact.witnesses.length === 0 || fact.witnesses.length > 12) return 'witnesses';
      const own = facts[0]?.t === 'me' ? facts[0].key : '', by = fact.witnesses.map((w) => w.by);
      if (by.includes(own) || new Set(by).size !== by.length) return 'witnesses';
      if (fact.witnesses.some((w) => !KEY.test(w.by) || !SIGNED.test(w.sig) || w.at - at > WITNESS_MINUTES * MINUTE || at - w.at > (fact.t === 'invite' ? INVITE_MINUTES : WITNESS_MINUTES) * MINUTE)) return 'witnesses';
      if (fact.t === 'invite' && (by.length !== 1 || fact.ref !== guestRef(by[0]!))) return 'witnesses';
      if (facts.some((f) => f.t === fact.t && 'ref' in f && f.ref === fact.ref)) return 'counted already';
      if (fact.t === 'circle' && today('circle', () => true)) return 'once a day';
      return null;
    }
    case 'place': return text(fact.place) && !today('place', (f: { place: string }) => f.place === fact.place) ? null : 'once a day';
    case 'tick': {
      if (!text(fact.quest, 20)) return 'quest';
      if (DAILY.has(fact.quest)) return today('tick', (f: { quest: string }) => f.quest === fact.quest) ? 'once a day' : null;
      const same = before.filter((e) => e.fact.t === 'tick' && e.fact.quest === fact.quest).at(-1);
      return same && at - same.at < TICK_PAUSE_MINUTES * MINUTE ? 'pause' : null;
    }
    case 'begin': return text(fact.quest, 20) ? null : 'quest';
    case 'timer': {
      const mark = before.findLast((e) => (e.fact.t === 'begin' || e.fact.t === 'timer') && e.fact.quest === fact.quest);
      return mark?.fact.t === 'begin' && at - mark.at >= READING_MINUTES * MINUTE - 2000 && at - mark.at < 180 * MINUTE ? null : 'too short';
    }
    case 'bus': return Number.isInteger(fact.delay) && fact.delay >= -15 && fact.delay <= 90 && (fact.way === 'to' || fact.way === 'from') && !today('bus', (f: { way: string }) => f.way === fact.way) ? null : 'once a day';
    case 'litter': {
      const seen = facts.flatMap((f) => (f.t === 'litter' ? [f.before, f.after] : []));
      if (![fact.before, fact.after].every((h) => /^[0-9a-f]{16}$/.test(h)) || !text(fact.kind, 12)) return 'picture';
      return [fact.before, fact.after].some((h) => seen.some((s) => alike(h, s))) || alike(fact.before, fact.after) ? 'picture used before' : null;
    }
    default: return 'unknown';
  }
}
/** Two picture hashes that differ in only a few of their 64 bits show the same thing. */
export function alike(a: string, b: string): boolean {
  let bits = 0;
  for (let i = 0; i < 16; i++) bits += (parseInt(a[i]!, 16) ^ parseInt(b[i]!, 16)).toString(2).replaceAll('0', '').length;
  return bits <= 5;
}
const witnessed = async (fact: Fact, own: string): Promise<boolean> => !('witnesses' in fact)
  || (await Promise.all(fact.witnesses.map((w) => verify(w.by, statement(fact.t, fact.ref, w.by, own, w.at), w.sig)))).every(Boolean);

export interface Store { load(): string | null; save(text: string): void }
/**
 * What a player has done, as a chain: every entry contains the hash of the one before and the signature of the player.
 * Entries of other players, changed ones and ones that break a rule do not survive the next start.
 */
export class Log {
  entries: Entry[] = [];
  private queue: Promise<unknown> = Promise.resolve();
  private written: string | null = null;
  private constructor(private readonly me: Identity, private readonly store: Store) {}

  static async open(me: Identity, store: Store, now = Date.now()): Promise<Log> {
    const log = new Log(me, store);
    await log.read();
    if (log.entries.length === 0) await log.add({ t: 'me', key: me.key }, now, false);
    return log;
  }
  private async read(): Promise<void> {
    const saved = (this.written = this.store.load());
    this.entries = [];
    let list: Entry[] = [];
    try { const parsed = JSON.parse(saved ?? '[]'); if (Array.isArray(parsed)) list = parsed; } catch { /* start again */ }
    let prev = '';
    for (const entry of list) {
      if (!(await this.valid(entry, prev))) break;
      this.entries.push(entry);
      prev = await hash(body(entry) + entry.sig);
    }
  }
  private async valid(entry: Entry, prev: string): Promise<boolean> {
    try {
      const { at, net, fact, sig } = entry;
      if (entry.prev !== prev || !Number.isSafeInteger(at) || typeof net !== 'boolean' || (fact.t === 'me' && fact.key !== this.me.key)) return false;
      return refuse(fact, at, this.entries) === null && (await verify(this.me.key, body({ at, net, prev, fact }), sig)) && (await witnessed(fact, this.me.key));
    } catch { return false; }
  }
  /** Returns the reason if the fact does not count. One after the other, because every entry needs the one before. */
  add(fact: Fact, at: number, net: boolean): Promise<string | null> {
    const work = this.queue.then(async () => {
      if (this.store.load() !== this.written) await this.read(); // another tab has added something
      const reason = refuse(fact, at, this.entries) ?? ((await witnessed(fact, this.me.key)) ? null : 'witnesses');
      if (reason) return reason;
      const last = this.entries.at(-1), prev = last ? await hash(body(last) + last.sig) : '', entry = { at, net, prev, fact };
      this.entries.push({ ...entry, sig: await this.me.sign(body(entry)) });
      this.store.save((this.written = JSON.stringify(this.entries)));
      return null;
    });
    this.queue = work.catch(() => {});
    return work;
  }
}
