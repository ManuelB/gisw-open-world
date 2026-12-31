import type { Net } from '../net';
import { MAX_PLAYERS, type GameMessage, type Mode } from '../protocol';

export interface OpenRound { id: string; host: string; station: string; mode: Mode; players: string[]; seen: number }
export interface Round { id: string; host: string; station: string; mode: Mode; players: string[]; state: 'lobby' | 'running'; seed: number; scores: Map<string, { points: number; done: boolean }> }
interface Sender { self: string; game(message: GameMessage, target?: string | string[]): void }

const ANNOUNCE_MS = 1500, FORGET_MS = 5000;
/**
 * Rounds for several players. The host announces a round and starts it. From then on nobody depends on the host:
 * the seed gives everyone the same questions, and everybody reports their own points.
 */
export class Rounds {
  readonly open = new Map<string, OpenRound>();
  current: Round | null = null;
  onChange: () => void = () => {};
  onStart: () => void = () => {};
  onClosed: () => void = () => {};
  private announced = 0;

  constructor(private readonly net: Sender | Net) {}
  private get self() { return this.net.self; }

  solo(station: string): void {
    this.leave();
    this.current = { id: crypto.randomUUID(), host: this.self, station, mode: 'versus', players: [this.self], state: 'lobby', seed: 0, scores: new Map() };
    this.start();
  }
  host(station: string, mode: Mode): void {
    this.leave();
    this.current = { id: crypto.randomUUID(), host: this.self, station, mode, players: [this.self], state: 'lobby', seed: 0, scores: new Map() };
    this.announce();
  }
  join(id: string): void {
    const round = this.open.get(id);
    if (!round || round.players.length >= MAX_PLAYERS) return;
    this.leave();
    this.current = { ...round, players: [...new Set([...round.players, this.self])], state: 'lobby', seed: 0, scores: new Map() };
    this.net.game({ t: 'join', id }, round.host);
    this.onChange();
  }
  start(): void {
    const round = this.current;
    if (!round || round.host !== this.self || round.state !== 'lobby') return;
    round.seed = crypto.getRandomValues(new Uint32Array(1))[0]!;
    const others = round.players.filter((p) => p !== this.self);
    if (others.length) this.net.game({ t: 'start', id: round.id, seed: round.seed, players: round.players }, others); // the announcement expires by itself
    this.run(round);
  }
  /** Reports our own points. */
  score(points: number, done: boolean): void {
    const round = this.current;
    if (round?.state !== 'running') return;
    round.scores.set(this.self, { points, done });
    const others = round.players.filter((p) => p !== this.self);
    if (others.length) this.net.game({ t: 'score', id: round.id, points, done }, others);
    this.onChange();
  }
  leave(): void {
    const round = this.current;
    if (!round) return;
    this.current = null;
    if (round.state === 'lobby') this.net.game(round.host === this.self ? { t: 'close', id: round.id } : { t: 'leave', id: round.id }, round.host === this.self ? undefined : round.host);
    else if (round.players.length > 1) this.net.game({ t: 'leave', id: round.id }, round.players.filter((p) => p !== this.self));
    this.onChange();
  }
  left(user: string): void {
    for (const [id, round] of this.open) if (round.host === user) this.open.delete(id);
    this.gone(user);
    this.onChange();
  }
  tick(now = Date.now()): void {
    let changed = false;
    for (const [id, round] of this.open) if (now - round.seen > FORGET_MS) { this.open.delete(id); changed = true; }
    if (changed) this.onChange();
    if (this.current?.state === 'lobby' && this.current.host === this.self && now - this.announced > ANNOUNCE_MS) this.announce(now);
  }
  private announce(now = Date.now()): void {
    const { id, station, mode, players } = this.current!;
    this.announced = now;
    this.net.game({ t: 'open', id, station, mode, players });
    this.onChange();
  }
  private run(round: Round): void {
    round.state = 'running';
    round.scores = new Map(round.players.map((p) => [p, { points: 0, done: false }]));
    this.onStart();
  }
  private gone(user: string): void {
    const round = this.current;
    if (!round || !round.players.includes(user) || user === this.self) return;
    if (round.state === 'lobby' && round.host === user) { this.current = null; return this.onClosed(); }
    if (round.state === 'lobby') { round.players = round.players.filter((p) => p !== user); if (round.host === this.self) this.announce(); }
    else { const score = round.scores.get(user); if (score) score.done = true; } // the points stay
  }

  receive(user: string, m: GameMessage): void {
    const round = this.current?.id === m.id ? this.current : null;
    switch (m.t) {
      case 'open': {
        const known = this.open.get(m.id);
        if ((known && known.host !== user) || (!known && this.open.size > 60)) return;
        this.open.set(m.id, { id: m.id, host: user, station: m.station, mode: m.mode, players: m.players, seen: Date.now() });
        if (round && round.host === user && round.state === 'lobby') {
          round.players = m.players;
          // Our request got lost or is still on its way
          if (!m.players.includes(this.self)) { round.players = [...m.players, this.self]; this.net.game({ t: 'join', id: m.id }, user); }
        }
        break;
      }
      case 'close':
        if (this.open.get(m.id)?.host === user) this.open.delete(m.id);
        if (round?.host === user && round.state === 'lobby') { this.current = null; this.onClosed(); }
        break;
      case 'join':
        if (round?.players.includes(user) && round.state === 'lobby') return;
        // Too late, or the round is full
        if (round?.host !== this.self || round.state !== 'lobby' || round.players.length >= MAX_PLAYERS) return this.net.game({ t: 'close', id: m.id }, user);
        round.players.push(user);
        this.announce();
        break;
      case 'leave': if (round) this.gone(user); break;
      case 'start':
        if (!round || round.host !== user || round.state !== 'lobby' || !m.players.includes(this.self)) return;
        this.open.delete(m.id);
        round.seed = m.seed;
        round.players = m.players;
        this.run(round);
        break;
      case 'score':
        if (round?.state !== 'running' || !round.scores.has(user) || user === this.self) return;
        round.scores.set(user, { points: m.points, done: m.done });
    }
    this.onChange();
  }
}
