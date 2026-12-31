import { describe, expect, it } from 'vitest';
import { createIdentity, verify, type Identity } from '../src/identity';
import { busReport, QUESTS, state } from '../src/quests/catalog';
import { invitedBy, openNote, sealNote } from '../src/quests/invites';
import { alike, guestRef, Log, MINUTE, statement, type Entry, type Fact, type Shared, type Store, type Witness } from '../src/quests/log';
import { fingerprint } from '../src/quests/photo';
import { metres, nearest } from '../src/quests/where';
import { readProfile, readWitness } from '../src/protocol';

const T0 = new Date(2027, 0, 11, 8, 0).getTime(), DAY = 24 * 60 * MINUTE;
const memory = (text: string | null = null): Store & { text: string | null } => ({ text, load() { return this.text; }, save(t) { this.text = t; } });
const fresh = async (me?: Identity) => { me ??= await createIdentity(); const store = memory(); return { me, store, log: await Log.open(me, store, T0) }; };
const witness = async (by: Identity, kind: Shared, ref: string, to: string, at: number): Promise<Witness> => ({ by: by.key, at, sig: await by.sign(statement(kind, ref, by.key, to, at)) });
const tick = (quest: string): Fact => ({ t: 'tick', quest });

describe('identity', () => {
  it('signs, and nobody can read the private key', async () => {
    const me = await createIdentity(), sig = await me.sign('Hallo');
    expect(await verify(me.key, 'Hallo', sig)).toBe(true);
    expect(await verify(me.key, 'Hallo!', sig)).toBe(false);
    expect(Object.keys(me).sort()).toEqual(['key', 'sign']);
  });
});

describe('quest log', () => {
  it('survives a restart', async () => {
    const { me, store, log } = await fresh();
    expect(await log.add(tick('teeth'), T0 + 1, true)).toBeNull();
    const again = await Log.open(me, store, T0 + 2);
    expect(again.entries.map((e) => e.fact.t)).toEqual(['me', 'tick']);
  });
  it('is worthless for another player', async () => {
    const { store, log } = await fresh();
    for (let i = 0; i < 7; i++) await log.add(tick('teeth'), T0 + i * DAY, true);
    expect(state(log.entries).done.has('teeth')).toBe(true);
    const thief = await createIdentity(), stolen = await Log.open(thief, memory(store.text), T0 + 8 * DAY);
    expect(stolen.entries).toHaveLength(1);
    expect(state(stolen.entries).stars).toBe(0);
  });
  it('drops everything from the first changed, removed or swapped entry on', async () => {
    const { me, store, log } = await fresh();
    await log.add({ t: 'game', ref: 'a', station: 'grund-math', points: 100, players: 1 }, T0 + MINUTE, true);
    await log.add({ t: 'game', ref: 'b', station: 'grund-math', points: 100, players: 1 }, T0 + 3 * MINUTE, true);
    await log.add(tick('kind'), T0 + 4 * MINUTE, true);
    const change = async (edit: (list: Entry[]) => void) => { const list = JSON.parse(store.text!) as Entry[]; edit(list); return (await Log.open(me, memory(JSON.stringify(list)), T0 + DAY)).entries.length; };
    expect(await change(() => {})).toBe(4);
    expect(await change((l) => { (l[2]!.fact as { points: number }).points = 900; })).toBe(2);
    expect(await change((l) => { l.splice(1, 1); })).toBe(1);
    expect(await change((l) => { [l[2], l[3]] = [l[3]!, l[2]!]; })).toBe(2);
    expect(await change((l) => { l.push(l[3]!); })).toBe(4);
    expect((await Log.open(me, memory('{broken'), T0)).entries).toHaveLength(1);
  });
  it('counts a round once and only with possible points', async () => {
    const { log } = await fresh(), game = (ref: string, points: number): Fact => ({ t: 'game', ref, station: 'ober-english', points, players: 1 });
    expect(await log.add(game('a', 200), T0 + MINUTE, true)).toBeNull();
    expect(await log.add(game('a', 200), T0 + 3 * MINUTE, true)).toBe('counted already');
    expect(await log.add(game('b', 200), T0 + MINUTE + 5000, true)).toBe('too fast');
    expect(await log.add(game('c', 99999), T0 + 4 * MINUTE, true)).toBe('points');
    expect(await log.add(game('d', 100), T0, true)).toBe('time runs backwards');
  });
  it('needs a new day for every tick, and does not punish a missed one', async () => {
    const { log } = await fresh();
    expect(await log.add(tick('teeth'), T0 + 1, true)).toBeNull();
    expect(await log.add(tick('teeth'), T0 + 10 * 60 * MINUTE, true)).toBe('once a day');
    expect(await log.add(tick('teeth'), T0 + 3 * DAY, true)).toBeNull();
    expect(state(log.entries).count.get('teeth')).toBe(2);
    expect(await log.add(tick('seesaw'), T0 + 3 * DAY + 1, true)).toBeNull();
    expect(await log.add(tick('seesaw'), T0 + 3 * DAY + MINUTE, true)).toBe('pause');
  });
  it('measures ten minutes of reading, even with other things in between', async () => {
    const { log } = await fresh();
    expect(await log.add({ t: 'timer', quest: 'reading' }, T0 + 20 * MINUTE, true)).toBe('too short');
    await log.add({ t: 'begin', quest: 'reading' }, T0 + 20 * MINUTE, true);
    await log.add({ t: 'visit', zone: 'gym' }, T0 + 21 * MINUTE, true);
    expect(await log.add({ t: 'timer', quest: 'reading' }, T0 + 25 * MINUTE, true)).toBe('too short');
    expect(await log.add({ t: 'timer', quest: 'reading' }, T0 + 30 * MINUTE, true)).toBeNull();
    expect(await log.add({ t: 'timer', quest: 'reading' }, T0 + 41 * MINUTE, true)).toBe('too short');
  });
  it('does not accept the same photo twice', async () => {
    const { log } = await fresh(), a = '0f1e2d3c4b5a6978', b = 'f0e1d2c3b4a59687', c = '00ff00ff00ff00ff', d = 'ff00ff00aa55aa55';
    expect(await log.add({ t: 'litter', kind: 'paper', before: a, after: a }, T0 + 1, true)).toBe('picture used before');
    expect(await log.add({ t: 'litter', kind: 'paper', before: a, after: b }, T0 + 2, true)).toBeNull();
    expect(await log.add({ t: 'litter', kind: 'paper', before: '0f1e2d3c4b5a6979', after: c }, T0 + 3, true)).toBe('picture used before');
    expect(await log.add({ t: 'litter', kind: 'paper', before: c, after: d }, T0 + 4, true)).toBeNull();
    expect(alike(a, b)).toBe(false);
  });
});

describe('confirmations by other players', () => {
  const team = (ref: string, witnesses: Witness[]): Fact => ({ t: 'team', ref, station: 'grund-math', players: 2, witnesses });
  it('count when a real other player has signed them for me', async () => {
    const { me, log, store } = await fresh(), friend = await createIdentity(), at = T0 + MINUTE;
    expect(await log.add(team('r1', [await witness(friend, 'team', 'r1', me.key, at)]), at, true)).toBeNull();
    expect((await Log.open(me, store, at)).entries).toHaveLength(2);
    expect(state(log.entries).count.get('team')).toBe(1);
  });
  it('do not count when they are my own, for somebody else, for another round, old or doubled', async () => {
    const { me, log } = await fresh(), friend = await createIdentity(), third = await createIdentity(), at = T0 + 60 * MINUTE;
    const good = await witness(friend, 'team', 'r', me.key, at);
    for (const list of [[], [await witness(me, 'team', 'r', me.key, at)], [await witness(friend, 'team', 'r', third.key, at)], [await witness(friend, 'team', 'other', me.key, at)],
      [await witness(friend, 'circle', 'r', me.key, at)], [await witness(friend, 'team', 'r', me.key, at - 20 * MINUTE)], [good, good], [{ ...good, by: third.key }]]) expect(await log.add(team('r', list), at, true)).toBe('witnesses');
    expect(await log.add(team('r', [good]), at, true)).toBeNull();
    expect(await log.add(team('r', [good]), at + 1, true)).toBe('counted already');
  });
});

describe('catalogue', () => {
  it('has unique ids, and every quest can be reached', () => {
    expect(new Set(QUESTS.map((q) => q.id)).size).toBe(QUESTS.length);
    for (const q of QUESTS) { expect(q.goal).toBeGreaterThan(0); expect(q.track === 'story').toBe(!!q.chapter); expect(q.count([], [])).toBe(0); expect(!!q.source).toBe(true); }
    for (const chapter of [1, 2, 3]) expect(QUESTS.filter((q) => q.chapter === chapter).length).toBeGreaterThanOrEqual(3);
    // Nobody who plays alone gets stuck before the chapter about friends.
    for (const chapter of [1, 2]) expect(QUESTS.filter((q) => q.chapter === chapter && !q.together).length).toBeGreaterThanOrEqual(2);
  });
  it('opens chapters one after the other', () => {
    const entry = (fact: Fact): Entry => ({ at: T0, net: true, prev: '', fact, sig: '' });
    const visits = ['kiga', 'grund', 'ober', 'gym', 'aula'].map((zone) => entry({ t: 'visit', zone }));
    expect(state(visits).chapter).toBe(1);
    expect(state([...visits, entry({ t: 'game', ref: 'x', station: 'kiga-math', points: 120, players: 1 })]).chapter).toBe(2);
  });
  it('reports how punctual the bus is', () => {
    const rides = [0, 4, 12, -1].map((delay, i): Entry => ({ at: T0 + i, net: true, prev: '', fact: { t: 'bus', way: 'to', delay }, sig: '' }));
    expect(busReport(rides)).toEqual({ rides: [0, 4, 12, -1], mean: 3.75, punctual: 3 });
  });
});

describe('places and photos', () => {
  it('finds libraries and parks, but not the school: nobody should bring a device there for a quest', () => {
    expect(metres(39, -77, 40, -77)).toBeCloseTo(111195, -2);
    for (const kind of ['library', 'park'] as const) expect(nearest(kind, 39.0105, -77.1769, 20).away).toBeGreaterThan(100);
    expect(QUESTS.some((q) => q.id === 'school')).toBe(false);
    expect(nearest('library', 39.01929, -77.2079, 15)).toEqual({ name: 'Potomac Library', away: 0 });
    // A bad signal does not turn into a visit.
    expect(nearest('library', 39.0105, -77.1769, 5000).away).toBeGreaterThan(1000);
  });
  it('gives 64 bits per photo', () => {
    expect(fingerprint(Array.from({ length: 72 }, (_, i) => i % 9))).toBe('0'.repeat(16));
    expect(fingerprint(Array.from({ length: 72 }, (_, i) => -i))).toBe('f'.repeat(16));
  });
});

describe('messages', () => {
  it('checks keys, proofs and confirmations', async () => {
    const me = await createIdentity(), sig = await me.sign('x'), base = { name: 'Lama', id: '0a1b2', look: 1 };
    expect(readProfile({ ...base, key: me.key, proof: sig, stars: 3 })).toMatchObject({ key: me.key, stars: 3 });
    for (const bad of [{ key: 'x', proof: sig, stars: 3 }, { key: me.key, proof: 'x', stars: 3 }, { key: me.key, proof: sig, stars: 1000 }, { key: me.key }]) expect(readProfile({ ...base, ...bad })).toEqual(base);
    expect(readWitness({ kind: 'team', ref: 'r', at: 5, sig })).toEqual({ kind: 'team', ref: 'r', at: 5, sig });
    for (const bad of [null, { kind: 'x', ref: 'r', at: 5, sig }, { kind: 'team', ref: '', at: 5, sig }, { kind: 'team', ref: 'r', at: 'now', sig }, { kind: 'team', ref: 'r', at: 5, sig: 'kurz' }]) expect(readWitness(bad)).toBeNull();
  });
});

describe('invitations', () => {
  const invite = async (host: Identity, guest: Identity, at: number): Promise<Fact> => ({ t: 'invite', ref: guestRef(guest.key), witnesses: [await witness(guest, 'invite', guestRef(guest.key), host.key, at)] });
  it('are done when two different people have come', async () => {
    const { me, log } = await fresh(), [anna, ben] = [await createIdentity(), await createIdentity()];
    expect(await log.add(await invite(me, anna, T0 + 1), T0 + DAY, true)).toBeNull();
    expect(await log.add(await invite(me, anna, T0 + 2), T0 + DAY, true)).toBe('counted already');
    expect(state(log.entries).done.has('invite')).toBe(false);
    expect(await log.add(await invite(me, ben, T0 + DAY), T0 + 9 * DAY, true)).toBeNull(); // came while we were away
    expect(state(log.entries).done.has('invite')).toBe(true);
  });
  it('do not count for ourselves, for others, twice under another name or after a long time', async () => {
    const { me, log } = await fresh(), [guest, other] = [await createIdentity(), await createIdentity()], good = await invite(me, guest, T0) as Extract<Fact, { t: 'invite' }>;
    expect(await log.add(await invite(me, me, T0), T0 + 1, true)).toBe('witnesses');
    expect(await log.add(await invite(other, guest, T0), T0 + 1, true)).toBe('witnesses');
    expect(await log.add({ ...good, ref: guestRef(other.key) }, T0 + 1, true)).toBe('witnesses');
    expect(await log.add(good, T0 + 60 * DAY, true)).toBe('witnesses');
  });
  it('reads links and notes, and only with the right key', async () => {
    const [host, other, guest] = [await createIdentity(), await createIdentity(), await createIdentity()], note = { by: guest.key, at: T0, sig: 'x' };
    expect(invitedBy(`#von=${host.key}`)).toBe(host.key);
    expect(invitedBy(`#from=${host.key}`)).toBe(host.key);
    for (const hash of ['', '#raum=ABCDEFGHJK', '#von=abc', `#von=${host.key}&x=1`]) expect(invitedBy(hash)).toBeNull();
    const sealed = await sealNote(host.key, note);
    expect(sealed).not.toContain(guest.key);
    expect(await openNote(host.key, sealed)).toEqual(note);
    expect(await openNote(other.key, sealed)).toBeNull();
    expect(await openNote(host.key, 'nonsense')).toBeNull();
  });
});
