import { describe, expect, it } from 'vitest';
import { circleOf } from '../src/closeness';

const at = (list: Record<string, [number, number]>) => new Map(Object.entries(list).map(([user, [x, z]]) => [user, { x, z }]));
const me = { x: 0, z: 0 }, nobody = new Set<string>();

describe('who is in the video chat', () => {
  it('takes people who are close, not those further away', () => expect(circleOf(me, at({ a: [3, 0], b: [9, 0] }), nobody)).toEqual(['a']));
  it('takes the whole group, also those behind the first one', () => expect(circleOf(me, at({ a: [3, 0], b: [6, 0], c: [9, 1], d: [20, 0] }), nobody)).toEqual(['a', 'b', 'c']));
  it('holds on a little longer than it takes to start', () => {
    expect(circleOf(me, at({ a: [5.5, 0] }), nobody)).toEqual([]);
    expect(circleOf(me, at({ a: [5.5, 0] }), new Set(['a']))).toEqual(['a']);
    expect(circleOf(me, at({ a: [7, 0] }), new Set(['a']))).toEqual([]);
  });
  it('does not reach further for strangers just because friends are here', () => expect(circleOf(me, at({ a: [5, 0], b: [5, 5] }), new Set(['a']))).toEqual(['a']));
  it('stops at six people and keeps those who are already talking', () => {
    const crowd = at({ a: [1, 0], b: [1, 1], c: [0, 1], d: [-1, 0], e: [0, -1], f: [2, 2], g: [3, 0] });
    expect(circleOf(me, crowd, nobody)).toHaveLength(5);
    expect(circleOf(me, crowd, new Set(['g']))[0]).toBe('g');
  });
});
