import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { finalizeEvent, generateSecretKey } from 'nostr-tools/pure';
import { Detour, KIND, type Host } from '../src/detour';
import type { Profile } from '../src/protocol';

/** A relay that passes on everything, and time that runs faster */
type Listener = (event: { data: string }) => void;
class Relay {
  readonly events: any[] = []; readonly sockets: { id: string; hear: Listener[] }[] = [];
  refuse = false;
  socket(): any {
    const own = { id: '', hear: [] as Listener[] };
    this.sockets.push(own);
    const say = (...m: unknown[]) => own.hear.forEach((f) => f({ data: JSON.stringify(m) }));
    return { readyState: 1, addEventListener: (_: string, f: Listener) => own.hear.push(f), send: (text: string) => {
      const [type, a] = JSON.parse(text);
      if (type === 'REQ') { own.id = a; this.events.forEach((e) => say('EVENT', a, e)); say('EOSE', a); return; }
      if (this.refuse) return say('OK', a.id, false, 'ERROR: rate-limited: slow down');
      this.pass(a); say('OK', a.id, true, '');
    } };
  }
  pass(event: unknown) { this.events.push(event); for (const s of this.sockets) s.hear.forEach((f) => f({ data: JSON.stringify(['EVENT', s.id, event]) })); }
}
const rest = setTimeout, breathe = () => new Promise((ok) => rest(ok, 2));
async function wait(ms: number) { for (let i = 0; i < ms; i += 250) { vi.advanceTimersByTime(250); await breathe(); } }
const open: Detour[] = [];
async function player(self: string, relays: Relay[], room = 'campus') {
  const log: string[] = [], linked = new Set<string>(), sockets = relays.map((r) => r.socket());
  const host: Host = { self, direct: (u) => linked.has(u), sockets: () => sockets, profile: () => ({ name: self, id: 'abcde', look: 0 }) as Profile, came: (u, p) => log.push(`came ${u} ${(p as Profile).name}`), left: (u) => log.push(`left ${u}`), receive: (a, u, d) => log.push(`${a} ${u} ${JSON.stringify(d)}`) };
  const detour = await Detour.open(host, room);
  open.push(detour);
  return { detour, log, linked };
}
beforeEach(() => { vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'performance'] }); });
afterEach(() => { open.splice(0).forEach((d) => d.close()); vi.useRealTimers(); });

describe('the detour through the relays', () => {
  it('brings together two players without a direct connection, with movements and messages', async () => {
    const relay = new Relay(), a = await player('anna', [relay]), b = await player('ben', [relay]);
    a.detour.send('pos', [0, 1, 2]);
    await wait(3000);
    expect(b.log).toEqual([]); // still time for a direct connection
    await wait(7000);
    expect(b.log.slice(0, 2)).toEqual(['came anna anna', 'pos anna [0,1,2]']);
    a.detour.send('call', { t: 'chat', text: 'Hallo' }, ['ben']); a.detour.send('wave', 1, ['somebody']); a.detour.send('pos', [0, 3, 3]);
    await wait(2500);
    expect(b.log).toContain('call anna {"t":"chat","text":"Hallo"}'); expect(b.log.join()).not.toContain('wave'); expect(b.log.at(-1)).toBe('pos anna [0,3,3]');
    expect(JSON.stringify(relay.events)).not.toMatch(/anna|Hallo/);
  });
  it('keeps messages for somebody who is not ready yet', async () => {
    const relay = new Relay(), a = await player('anna', [relay]);
    await wait(500);
    const b = await player('ben', [relay]);
    b.linked.add('anna'); await wait(4000); b.linked.delete('anna'); // Ben still believes in the direct connection
    await wait(2500);
    a.detour.send('call', { t: 'here', on: true }, ['ben']); await wait(1000);
    expect(b.log).toEqual([]);
    await wait(5000);
    expect(b.log).toContain('call anna {"t":"here","on":true}');
  });
  it('stays silent when everybody has a direct connection', async () => {
    const relay = new Relay(), a = await player('anna', [relay]), b = await player('ben', [relay]);
    a.linked.add('ben'); b.linked.add('anna');
    await wait(8000);
    const before = relay.events.length;
    for (let i = 0; i < 40; i++) { a.detour.send('pos', [0, i, 0]); a.detour.send('wave', 1); await wait(250); }
    expect(b.log).toEqual([]); expect(relay.events.length - before).toBeLessThanOrEqual(2);
  });
  it('sends at most about one packet per second while walking and spreads them over the relays', async () => {
    const relays = [new Relay(), new Relay(), new Relay(), new Relay()], a = await player('anna', relays), b = await player('ben', relays);
    await wait(10_000);
    const before = relays.map((r) => r.events.length), places = b.log.length;
    for (let i = 0; i < 40; i++) { a.detour.send('pos', [0, i, 0]); await wait(250); }
    await wait(1500);
    for (const [i, r] of relays.entries()) expect(r.events.length - before[i]!).toBeLessThanOrEqual(9);
    expect(b.log.length - places).toBeGreaterThan(30); // several steps in each packet
  });
  it('notices who leaves, with and without a goodbye', async () => {
    const relay = new Relay(), a = await player('anna', [relay]), b = await player('ben', [relay]), c = await player('cem', [relay]);
    await wait(10_000);
    a.detour.close(); await wait(500);
    expect(b.log).toContain('left anna');
    vi.spyOn(c.detour as any, 'post').mockResolvedValue(undefined);
    await wait(45_000);
    expect(b.log).toContain('left cem');
  });
  it('keeps other rooms apart and lets nobody speak for somebody else', async () => {
    const relay = new Relay(), a = await player('anna', [relay]), b = await player('ben', [relay]), other = await player('eve', [relay], 'class');
    await wait(10_000);
    expect(other.log).toEqual([]);
    const thief = await player('anna', [relay]); // the same name with another key
    await wait(8000);
    const before = b.log.length;
    thief.detour.send('call', { t: 'chat', text: 'falsch' }); await wait(1500);
    expect(b.log.slice(before).join()).not.toContain('falsch');
    b.linked.add('anna'); a.detour.send('wave', 1); await wait(1500);
    expect(b.log.join()).not.toContain('wave'); // a direct connection counts more
  });
  it('survives nonsense', async () => {
    const relay = new Relay(), b = await player('ben', [relay]), topic = relay.events[0]?.tags ?? [['x', 'y']];
    await wait(1000);
    const send = (content: string) => relay.pass(finalizeEvent({ kind: KIND, created_at: 1, tags: topic, content }, generateSecretKey()));
    for (const content of ['', '.', 'AAAA.AAAA', '💥.💥', 'x'.repeat(20_000)]) send(content);
    relay.pass(null); relay.pass({ kind: KIND }); relay.pass({ kind: KIND, id: 'a', pubkey: 'b', content: 'AAAA.AAAA', sig: 'c', tags: [], created_at: 0 });
    for (const s of relay.sockets) s.hear.forEach((f) => { f({ data: 'no json' }); f({ data: '3' }); });
    await wait(7000);
    expect(b.log).toEqual([]);
  });
  it('spares a relay that asks for less', async () => {
    const busy = new Relay(), calm = [new Relay(), new Relay(), new Relay()], a = await player('anna', [busy, ...calm]); await player('ben', [busy, ...calm]);
    busy.refuse = true;
    await wait(10_000);
    const post = vi.spyOn(busy, 'pass'), count = calm[0]!.events.length;
    for (let i = 0; i < 8; i++) { a.detour.send('pos', [0, i, 0]); await wait(1000); }
    expect(post).not.toHaveBeenCalled(); expect(calm[0]!.events.length).toBeGreaterThan(count);
  });
});
