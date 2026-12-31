import { identity, verify, type Identity } from '../identity';
import type { Profile, WitnessMessage } from '../protocol';
import { QUESTS, state, type Quest, type State } from './catalog';
import { now } from './clock';
import { awaitNotes, leaveNote } from './invites';
import { guestRef, Log, MINUTE, statement, WITNESS_MINUTES, type Fact, type Shared, type Store, type Witness } from './log';

interface Sender { readonly self: string; witness(message: WitnessMessage, target: string): void }
const PROOF = (user: string, stars: number) => `gisw-open-world/profile/1|${user}|${stars}`;
/** Facts that are worthless if somebody can simply change the clock of their device. They need the time from the web server. */
const TIMED = new Set<Fact['t']>(['tick', 'begin', 'timer', 'place', 'bus']);
/** How long we wait for everybody's confirmation before we count those we have */
const COLLECT_MS = 6000, WAVE_MS = 30_000;

/** Keeps the quests of this player: writes facts into the signed log and exchanges confirmations with other players. */
export class Quests {
  state: State = state([]);
  onChange: () => void = () => {};
  onDone: (quest: Quest) => void = () => {};
  private me!: Identity;
  private log!: Log;
  /** Keys whose owner has proved that they belong to this connection */
  private readonly keys = new Map<string, string>();
  private readonly heard = new Map<string, Map<string, Witness>>();
  private readonly waved = new Map<string, number>();

  constructor(private readonly net: Sender, private readonly store: Store) {}
  get entries() { return this.log?.entries ?? []; }
  get key(): string { return this.me?.key ?? ''; }

  async open(): Promise<void> {
    this.me = await identity();
    this.log = await Log.open(this.me, this.store, (await now()).at);
    this.state = state(this.log.entries);
    this.onChange();
  }
  /** Adds what is needed so that others can check who we are. */
  async sign(profile: Profile, self: string): Promise<Profile> {
    if (!this.me) return profile;
    const { stars } = this.state;
    return { ...profile, key: this.me.key, stars, proof: await this.me.sign(PROOF(self, stars)) };
  }
  /** Returns whether the key and the stars in a profile really belong to this user. */
  async meet(user: string, profile: Profile): Promise<boolean> {
    if (!profile.key || !profile.proof || profile.key === this.key || !(await verify(profile.key, PROOF(user, profile.stars!), profile.proof))) { this.keys.delete(user); return false; }
    this.keys.set(user, profile.key);
    return true;
  }
  left(user: string): void { this.keys.delete(user); }

  /** Returns null when it counts, otherwise the reason. */
  async record(fact: Fact): Promise<string | null> {
    if (!this.log) return 'not ready';
    const before = this.state.done, { at, net } = await now();
    if (!net && TIMED.has(fact.t)) return 'no clock';
    const reason = await this.log.add(fact, at, net);
    if (reason) return reason;
    this.state = state(this.log.entries);
    this.onChange();
    for (const quest of QUESTS) if (this.state.done.has(quest.id) && !before.has(quest.id)) this.onDone(quest);
    return null;
  }

  /** Confirms to other players that they were there. Only call it for things this browser has seen itself. */
  private async confirm(kind: Shared, ref: string, users: string[]): Promise<void> {
    const { at } = await now();
    for (const user of users) {
      const to = this.keys.get(user);
      if (to) this.net.witness({ kind, ref, at, sig: await this.me.sign(statement(kind, ref, this.me.key, to, at)) }, user);
    }
  }
  private async together(kind: 'team' | 'circle', ref: string, users: string[], make: (witnesses: Witness[]) => Fact): Promise<void> {
    if (!this.me) return;
    const slot = `${kind}|${ref}`, expected = new Set(users.flatMap((u) => this.keys.get(u) ?? []));
    await this.confirm(kind, ref, users);
    const until = performance.now() + COLLECT_MS;
    while ((this.heard.get(slot)?.size ?? 0) < expected.size && performance.now() < until) await new Promise((ok) => setTimeout(ok, 150));
    const witnesses = [...(this.heard.get(slot)?.values() ?? [])].filter((w) => expected.has(w.by));
    this.heard.delete(slot);
    if (witnesses.length) await this.record(make(witnesses));
  }
  team(ref: string, station: string, players: string[]): Promise<void> {
    return this.together('team', ref, players.filter((p) => p !== this.net.self), (witnesses) => ({ t: 'team', ref, station, players: players.length, witnesses }));
  }
  /** `users`: the others who stand in the circle */
  circle(users: string[]): Promise<void> {
    const ref = `circle-${new Date().toISOString().slice(0, 10)}`;
    return this.together('circle', ref, users, (witnesses) => ({ t: 'circle', ref, witnesses }));
  }
  /** We have come through somebody's link. Returns whether the confirmation has reached a relay. */
  async thank(host: string): Promise<boolean> {
    if (!this.me || host === this.me.key) return true;
    const { at } = await now(), by = this.me.key;
    return leaveNote(host, { by, at, sig: await this.me.sign(statement('invite', guestRef(by), by, host, at)) });
  }
  private listening = false;
  /** Listens for guests until the quest is done. */
  async expectGuests(): Promise<void> {
    if (!this.me || this.listening || this.state.done.has('invite')) return;
    this.listening = true;
    const stop = await awaitNotes(this.me.key, async (note) => {
      await this.record({ t: 'invite', ref: guestRef(note.by), witnesses: [note] });
      if (this.state.done.has('invite')) stop();
    });
  }
  wave(user: string): void { this.waved.set(user, performance.now()); }
  /** Somebody has waved at us: we confirm it, so that it counts for them. */
  wavedAt(user: string): void { if (this.me) void this.confirm('wave', `wave-${new Date().toISOString().slice(0, 10)}-${this.me.key.slice(-12)}`, [user]); }

  async receive(user: string, { kind, ref, at, sig }: WitnessMessage): Promise<void> {
    const by = this.keys.get(user);
    if (!by || !this.me || Math.abs(at - (await now()).at) > WITNESS_MINUTES * MINUTE || !(await verify(by, statement(kind, ref, by, this.me.key, at), sig))) return;
    const witness = { by, at, sig };
    if (kind === 'wave') {
      if (performance.now() - (this.waved.get(user) ?? -Infinity) < WAVE_MS) { this.waved.delete(user); await this.record({ t: 'wave', ref, witnesses: [witness] }); }
      return;
    }
    const slot = `${kind}|${ref}`;
    if (!this.heard.has(slot)) { if (this.heard.size > 20) this.heard.delete(this.heard.keys().next().value!); this.heard.set(slot, new Map()); }
    this.heard.get(slot)!.set(by, witness);
  }
}
