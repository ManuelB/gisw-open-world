import { describe, expect, it } from 'vitest';
import { Interest, type Receiver } from '../src/interest';
import { ANIM_COUNT, ZONE_COUNT } from '../src/limits';
import { Lanes } from '../src/lane';
import { ahead, Motion } from '../src/motion';
import { readPosition, readProfile, type Position } from '../src/protocol';
import { asText, decodePosition, encodePosition } from '../src/wire';

const at = (more: Partial<Position> = {}): Position => ({ zone: 0, x: 0, z: 0, yaw: 0, anim: 0, phase: 0, vx: 0, vz: 0, ...more });

describe('positions in a few bytes', () => {
  it('come back nearly the same, everywhere in the world', () => {
    for (let i = 0; i < 2000; i++) {
      const p = at({ zone: i % ZONE_COUNT, anim: i % ANIM_COUNT, x: Math.random() * 1700 - 200, z: Math.random() * 400 - 200, yaw: Math.random() * 20 - 10, phase: Math.random(), vx: Math.random() * 16 - 8, vz: Math.random() * 16 - 8 });
      const q = decodePosition(encodePosition(p, 1234567))!;
      expect([q.zone, q.anim, q.clock]).toEqual([p.zone, p.anim, 123456 & 0xffff]);
      expect(Math.max(Math.abs(q.x - p.x), Math.abs(q.z - p.z))).toBeLessThanOrEqual(1 / 64 + 1e-9);
      expect(Math.max(Math.abs(q.vx - p.vx), Math.abs(q.vz - p.vz))).toBeLessThanOrEqual(1 / 24 + 1e-9);
      expect(Math.abs(q.phase - p.phase)).toBeLessThan(0.003);
      expect(Math.cos(q.yaw - p.yaw)).toBeGreaterThan(0.9999);
    }
  });
  it('take 9 bytes standing, 11 walking, 12 at most, and 16 letters as text', () => {
    const size = (p: Partial<Position>) => encodePosition(at(p), 0).length;
    expect([size({}), size({ vx: 3.6 }), size({ phase: 0.5 }), size({ vz: -8, phase: 1 })]).toEqual([9, 11, 10, 12]);
    expect(asText(encodePosition(at({ vz: -8, phase: 1 }), 0))).toHaveLength(16);
    expect(readPosition(asText(encodePosition(at({ x: 5, vx: 3 }), 0)))).toMatchObject({ x: 5, vx: 3 });
  });
  it('stay inside the world instead of coming out on the other side', () => expect(decodePosition(encodePosition(at({ x: 1e9, z: -1e9, vx: 1e9 }), 0))).toMatchObject({ x: -512 + 65535 / 32, z: -512, vx: 127 / 12 }));
  it('drop nonsense without an exception', () => {
    const good = encodePosition(at({ vx: 1, phase: 0.5 }), 0), change = (i: number, value: number) => { const copy = good.slice(); copy[i] = value; return copy; };
    for (const bad of [null, undefined, 7, {}, '', 'ä', '%%%%', 'A'.repeat(17), 'AAAA', new ArrayBuffer(12), new Uint8Array(0), new Uint8Array(12), good.slice(0, 11), new Uint8Array([...good, 0]),
      change(0, 0x33), change(0, 0x21), change(0, 0x27), change(1, ZONE_COUNT << 4), change(1, ANIM_COUNT)]) expect(readPosition(bad), String(bad)).toBeNull();
    for (let i = 0; i < 5000; i++) {
      const p = readPosition(crypto.getRandomValues(new Uint8Array(i % 14)));
      if (p) expect(Object.values(p).every(Number.isFinite) && p.zone < ZONE_COUNT && p.anim < ANIM_COUNT && p.phase <= 1 && Math.hypot(p.vx, p.vz) < 16).toBe(true);
    }
  });
  it('are also understood in the format of the version before', () => expect(readPosition([1, 1000.25, -2, 1, 2, 0.5])).toEqual({ zone: 1, x: 1000.25, z: -2, yaw: 1, anim: 2, phase: 0.5, vx: 0, vz: 0 }));
  it('the profile says which format somebody reads', () => {
    const profile = { name: 'Mia', id: '3f2a9', look: 0 };
    expect(readProfile(profile)!.wire).toBeUndefined();
    expect(readProfile({ ...profile, wire: 2 })!.wire).toBe(2);
    expect(readProfile({ ...profile, wire: '2' })!.wire).toBeUndefined();
  });
});

describe('who hears from us how often', () => {
  const near: Receiver = { at: at({ x: 5 }), hops: 1, old: false };
  /** Ten seconds at 50 frames per second. How many messages does each of them get? */
  const count = (receivers: Record<string, Receiver>, path: (t: number) => Position) => {
    const interest = new Interest(), map = new Map(Object.entries(receivers)), got: Record<string, number> = Object.fromEntries([...map.keys()].map((user) => [user, 0]));
    for (let now = 1000; now < 11_000; now += 20) for (const user of interest.due(path((now - 1000) / 1000), now, map)) got[user]!++;
    return got;
  };
  const straight = (t: number) => at({ x: 3.6 * t, vx: 3.6 }), zigzag = (t: number) => { const right = Math.floor(t * 2) % 2; return at({ x: (right ? 1 - ((t * 2) % 1) : (t * 2) % 1) * 1.8, vx: right ? -3.6 : 3.6 }); };
  const circle = (t: number) => at({ x: 3 * Math.sin(1.6 * t), z: 3 * Math.cos(1.6 * t), vx: 4.8 * Math.cos(1.6 * t), vz: -4.8 * Math.sin(1.6 * t), yaw: 1.6 * t });
  it('standing and walking straight on need next to nothing', () => {
    expect(count({ near }, () => at()).near).toBeLessThanOrEqual(5);
    expect(count({ near }, straight).near).toBeLessThanOrEqual(8);
  });
  it('the closer, the more often, and other rooms only that we are there', () => {
    const got = count({ near, visible: { ...near, at: at({ x: 30 }) }, distant: { ...near, at: at({ x: 150 }) }, elsewhere: { ...near, at: at({ zone: 3 }) } }, circle);
    expect(got.near).toBeGreaterThan(got.visible!); expect(got.visible).toBeGreaterThan(got.distant!); expect(got.elsewhere).toBeLessThanOrEqual(2);
  });
  it('everybody hears at once when we change the room', () => {
    const interest = new Interest(), receivers = new Map(Object.entries({ near, elsewhere: { ...near, at: at({ zone: 3 }) } }));
    expect(interest.due(at(), 1000, receivers)).toHaveLength(2);
    expect(interest.due(at(), 2100, receivers)).toHaveLength(0);
    expect(interest.due(at({ zone: 2 }), 2200, receivers)).toHaveLength(2);
  });
  it('keeps to the budget in a crowd, and nobody is left out', () => {
    const got = count(Object.fromEntries(Array.from({ length: 60 }, (_, i) => [`u${i}`, { ...near, hops: 2 }])), zigzag), all = Object.values(got);
    expect(all.reduce((a, b) => a + b) * 960).toBeLessThan(48_000 * 11);
    expect(Math.min(...all)).toBeGreaterThan(3);
  });
  it('players with the version before get more, because they do not calculate ahead', () => { const got = count({ near, old: { ...near, old: true } }, straight); expect(got.old).toBeGreaterThan(50); });
  it('says it a second time when it can get lost, but only once', () => {
    const interest = new Interest(), map = new Map([['near', { ...near, lossy: true }]]), sent: number[] = [];
    interest.due(at(), 1000, map);
    for (let now = 2000; now < 4000; now += 20) if (interest.due(at({ x: 1 }), now, map).length) sent.push(now);
    expect(sent).toEqual([2000, 2100]);
  });
  it('does not repeat what the detour repeats by itself', () => expect(count({ relays: { ...near, repeats: true } }, () => at()).relays).toBe(1));
  it('the picture of those close by is never far wrong', () => {
    const interest = new Interest(), motion = new Motion(), map = new Map([['near', near]]);
    let worst = 0;
    for (let now = 1000; now < 21_000; now += 20) {
      const p = zigzag((now - 1000) / 1000);
      if (interest.due(p, now, map).length) motion.hear(decodePosition(encodePosition(p, now))!, now);
      motion.update(now, 0.02);
      worst = Math.max(worst, Math.hypot(motion.x - p.x, motion.z - p.z));
    }
    expect(worst).toBeLessThan(0.8);
  });
});

describe('smooth movement from rare messages', () => {
  const hear = (m: Motion, p: Partial<Position>, sent: number, arrived = sent) => m.hear(decodePosition(encodePosition(at(p), sent))!, arrived);
  it('walks on between two messages, but not for ever', () => {
    expect(ahead(at({ vx: 4 }), 1).x).toBe(4);
    expect(ahead(at({ vx: 4 }), 99).x).toBe(6);
    expect(ahead(at({ vx: 4 }), -5).x).toBe(0);
  });
  it('corrects itself without a jump', () => {
    const m = new Motion();
    hear(m, { vx: 3 }, 1000);
    m.update(2000, 0.02);
    expect(m.x).toBeCloseTo(3, 1);
    hear(m, { x: 2 }, 2000); // they stopped earlier
    m.update(2020, 0.02);
    expect(m.x).toBeGreaterThan(2.7);
    for (let now = 2040; now < 3000; now += 20) m.update(now, 0.02);
    expect(m.x).toBeCloseTo(2, 1);
  });
  it('jumps when somebody has really jumped or changed the room', () => {
    const m = new Motion();
    hear(m, {}, 1000); hear(m, { x: 50 }, 1100); expect(m.x).toBe(50);
    hear(m, { x: 52, zone: 1 }, 1200); expect(m.x).toBe(52);
  });
  it('ignores what comes too late and makes up for a delay', () => {
    const m = new Motion();
    expect(hear(m, { x: 1, vx: 4 }, 1000, 1050)).toBe(true);
    expect(hear(m, { x: 3, vx: 4 }, 1500, 1850)).toBe(true); // 300 ms later than usual
    for (let now = 1850; now < 2400; now += 10) m.update(now, 0.01);
    expect(m.x).toBeCloseTo(3 + 4 * 0.85, 0);
    expect(hear(m, { x: 2 }, 1250, 2400)).toBe(false);
  });
  it('gets along with a clock that starts again and with one that jumps', () => {
    const m = new Motion();
    hear(m, { x: 1 }, 655_300, 1000); expect(hear(m, { x: 2 }, 655_400, 1100)).toBe(true);
    for (let i = 0; i < 40; i++) hear(m, { x: 3, vx: 1 }, 700_000 + i * 1000, 10_000 + i * 1000); // their device has slept
    m.update(49_010, 0.01);
    for (let now = 49_020; now < 49_500; now += 10) m.update(now, 0.01);
    expect(m.x).toBeCloseTo(3.5, 1);
  });
});

describe('the channel that does not wait', () => {
  /** Stands in for RTCPeerConnection */
  const connection = () => {
    const channel = { readyState: 'open', bufferedAmount: 0, sent: [] as Uint8Array[], onmessage: null as null | ((event: { data: unknown }) => void), send(b: Uint8Array) { this.sent.push(b); }, close() { this.readyState = 'closed'; } };
    let made = 0;
    return { channel, made: () => made, link: { createDataChannel: () => { made++; return channel; } } as unknown as RTCPeerConnection };
  };
  const bytes = encodePosition(at(), 0);
  it('counts on it only when the other side has been heard there', () => {
    const got: string[] = [], lanes = new Lanes((user, data) => got.push(`${user} ${data.length}`)), { channel, link, made } = connection();
    expect(lanes.send('ben', bytes)).toBe(false);
    lanes.open('ben', link); lanes.open('ben', link);
    expect(made()).toBe(1);
    expect(lanes.send('ben', bytes)).toBe(false); expect(channel.sent).toHaveLength(1); // both ways until then
    channel.onmessage!({ data: bytes.buffer });
    expect([lanes.send('ben', bytes), lanes.has('ben'), got]).toEqual([true, true, ['ben 9']]);
    lanes.close('ben');
    expect([lanes.send('ben', bytes), lanes.has('ben'), channel.readyState]).toEqual([false, false, 'closed']);
  });
  it('leaves out what would arrive too late, and survives nonsense and closed connections', () => {
    const got: unknown[] = [], lanes = new Lanes((_, data) => got.push(readPosition(data))), { channel, link } = connection();
    lanes.open('ben', link);
    for (const data of ['text', null, new ArrayBuffer(0), new ArrayBuffer(5000)]) channel.onmessage!({ data });
    expect(got).toEqual([null, null]);
    channel.bufferedAmount = 5000;
    expect(lanes.send('ben', bytes)).toBe(true); expect(channel.sent).toHaveLength(0);
    channel.bufferedAmount = 0; channel.send = () => { throw new Error('closed'); };
    expect(lanes.send('ben', bytes)).toBe(false);
    lanes.open('cem', { createDataChannel: () => { throw new Error('closed'); } } as unknown as RTCPeerConnection);
    expect(lanes.has('cem')).toBe(false);
  });
});
