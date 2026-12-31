import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ANIMS, LOOKS } from '../src/avatar';
import { pickLang } from '../src/i18n';
import { ANIM_COUNT, LOOK_COUNT, ZONE_COUNT } from '../src/limits';
import { cleanText, readCall, readGame, readPosition, readProfile } from '../src/protocol';
import { collide, inside, ZONES, type Zone } from '../src/world/kit';
import { STATISTICS } from '../relays.mjs';

describe('messages from other browsers', () => {
  it('keeps the limits in step', () => expect([ANIMS.length, LOOKS, ZONES.length]).toEqual([ANIM_COUNT, LOOK_COUNT, ZONE_COUNT]));
  it('drops nonsense', () => {
    for (const bad of [null, 1, 'x', [], {}, [1, 2], [0, NaN, 0, 0, 0, 0], [9, 0, 0, 0, 0, 0], [0, 1e9, 0, 0, 0, 0], [0, 0, 0, 0, 0.5, 0]]) expect(readPosition(bad), String(bad)).toBeNull();
    expect(readPosition([1, 1000, 2, 1, 0, 7])).toMatchObject({ phase: 1 });
    expect(readProfile({ name: 'Mia', id: '<img>', look: 0 })).toBeNull();
    expect(readProfile({ name: 'x'.repeat(99) + '\u202e', id: '3f2a9', look: 1 })!.name).toHaveLength(16);
    expect(readGame({ t: 'open', id: 'a', station: '__proto__', mode: 'coop', players: [] })).toBeNull();
    expect(readGame({ t: 'score', id: 'a', points: 1e9, done: true })).toBeNull();
    for (const bad of [null, { t: 'here' }, { t: 'here', on: 1 }, { t: 'invite', id: 'a', members: ['x'] }, { t: 'chat', text: '  \n ' }]) expect(readCall(bad)).toBeNull();
  });
  it('cleans names', () => expect(cleanText(' Turbo\u0000\u200b  Zebra 🦓 ', 16)).toBe('Turbo Zebra 🦓'));
});
it('picks the language of the browser', () => expect([['de-AT', 'en'], ['DE'], ['en-US', 'de'], ['fr'], []].map(pickLang)).toEqual(['de', 'de', 'en', 'en', 'en']));
it('allows every relay the statistics SDK may use', () => {
  const sdk = readFileSync('src/vendor/crypto-manager/sdk.mjs', 'utf8');
  expect([...new Set(sdk.match(/wss:\/\/[a-z0-9.-]+/g))].sort()).toEqual([...STATISTICS].sort());
});
it('keeps players out of walls', () => {
  const zone = { bounds: { x0: -50, x1: 50, z0: -50, z1: 50 }, boxes: [{ x0: 5, x1: 8, z0: -1, z1: 1 }], walls: [[[-10, -10], [-5, -10], [-5, -5], [-10, -5]]], posts: [] } as unknown as Zone;
  let x = 0, z = 0;
  for (let i = 0; i < 200; i++) [x, z] = collide(zone, x + 0.1, z, 0.35);
  expect(x).toBeLessThanOrEqual(4.66);
  [x, z] = [0, -7];
  for (let i = 0; i < 200; i++) [x, z] = collide(zone, x - 0.1, z, 0.35);
  expect(inside(x, z, zone.walls[0]!)).toBe(false);
  expect(collide(zone, 999, 0, 0.35)[0]).toBe(49.65);
});
