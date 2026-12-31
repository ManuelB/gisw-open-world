import { describe, expect, it } from 'vitest';
import { ITEMS, questions, seeded, type Question } from '../src/games/questions';
import { STATIONS, BOARDS, QUIZ_SECONDS } from '../src/games/stations';
import { Rounds } from '../src/games/rounds';
import type { GameMessage } from '../src/protocol';

const take = (station: (typeof STATIONS)[number], seed: number, n: number): Question[] => { const s = questions(station.level, station.subject!, seed); return Array.from({ length: n }, () => s.next().value); };
describe('questions', () => {
  for (const station of STATIONS.filter((s) => s.subject)) {
    it(`${station.id}: every question can be solved and is unambiguous`, () => {
      for (let seed = 0; seed < 30; seed++) for (const q of take(station, seed, 60)) {
        if (q.kind === 'spell') { expect([...q.options].sort()).toEqual([...q.answer].sort()); expect(q.options.join('')).not.toBe(q.answer); continue; }
        expect(q.options.filter((o) => o === q.answer), JSON.stringify(q)).toHaveLength(1);
        expect(new Set(q.options).size, JSON.stringify(q)).toBe(q.options.length);
        expect(q.options.length).toBeGreaterThanOrEqual(3);
        if (station.subject === 'math') for (const option of q.options) expect(option).toMatch(/^−?\d+$/);
      }
    });
    it(`${station.id}: the same seed gives everyone the same questions`, () => expect(take(station, 42, 40)).toEqual(take(station, 42, 40)));
  }
  it('calculates correctly', () => {
    for (const q of take(STATIONS.find((s) => s.id === 'grund-math')!, 5, 300)) {
      const [, a, op, b] = /^(\d+) (.) (\d+)$/.exec(q.prompt)!;
      const x = Number(a), y = Number(b);
      expect(Number(q.answer)).toBe(op === '+' ? x + y : op === '−' ? x - y : op === '·' ? x * y : x / y);
    }
    for (const q of take(STATIONS.find((s) => s.id === 'ober-math')!, 6, 600)) {
      const p = q.prompt.replaceAll('−', '-'), answer = Number(q.answer.replaceAll('−', '-'));
      let m: RegExpExecArray | null;
      if ((m = /^(\d+)x \+ (\d+) = (-?\d+),/.exec(p))) expect(Number(m[1]) * answer + Number(m[2])).toBe(Number(m[3]));
      else if ((m = /^(\d+) % · (\d+)$/.exec(p))) expect(answer).toBe((Number(m[1]) * Number(m[2])) / 100);
      else if ((m = /^\((-?\d+)\) · \((-?\d+)\)$/.exec(p))) expect(answer).toBe(Number(m[1]) * Number(m[2]) || 0);
      else if ((m = /^log₂ (\d+)$/.exec(p))) expect(2 ** answer).toBe(Number(m[1]));
      else if ((m = /^2\^(\d+)$/.exec(p))) expect(answer).toBe(2 ** Number(m[1]));
      else if ((m = /^f\(x\) = (\d+)x²,  f′\((\d+)\)/.exec(p))) expect(answer).toBe(2 * Number(m[1]) * Number(m[2]));
      else if ((m = /^f\(x\) = x³ - (\d+)x,  f\((\d+)\)/.exec(p))) expect(answer).toBe(Number(m[2]) ** 3 - Number(m[1]) * Number(m[2]));
      else expect(p).toMatch(/²|√/);
    }
  });
  it('has no duplicate words or gaps without an answer', () => {
    expect(new Set(ITEMS.WORDS.map((w) => w[0])).size).toBe(ITEMS.WORDS.length);
    for (const item of [...ITEMS.DEUTSCH, ...ITEMS.ENGLISH]) expect(new Set(item.slice(1)).size, item[0]).toBe(item.length - 1);
  });
  it('spreads random numbers', () => { const r = seeded(1), n = Array.from({ length: 1000 }, r); expect(n.reduce((a, b) => a + b) / 1000).toBeCloseTo(0.5, 1); });
  it('accepts the results of a perfect player on the leaderboard', () => { for (const s of STATIONS.filter((x) => x.subject)) expect(BOARDS[s.id]!.maxPoints).toBeGreaterThan(15 * QUIZ_SECONDS); });
});

describe('rounds', () => {
  const network = (...names: string[]) => {
    const players: Record<string, Rounds> = {};
    for (const self of names) players[self] = new Rounds({ self, game(m: GameMessage, target?: string | string[]) {
      for (const to of target === undefined ? names.filter((n) => n !== self) : [target].flat()) players[to]?.receive(self, structuredClone(m));
    } });
    return players;
  };
  it('lets friends join, gives them the same seed and shares points', () => {
    const { a, b, c } = network('a', 'b', 'c') as Record<'a' | 'b' | 'c', Rounds>;
    a.host('kiga-math', 'coop');
    const id = a.current!.id;
    b.join(id); c.join(id);
    expect(a.current!.players).toEqual(['a', 'b', 'c']);
    expect(b.current!.players).toEqual(['a', 'b', 'c']);
    b.start(); expect(b.current!.state).toBe('lobby'); // only the host
    a.start();
    expect([b.current!.state, c.current!.seed]).toEqual(['running', a.current!.seed]);
    b.score(30, true);
    expect(a.current!.scores.get('b')).toEqual({ points: 30, done: true });
    a.leave(); // the host may go
    expect(c.current!.state).toBe('running');
    expect(c.current!.scores.get('a')!.done).toBe(true);
  });
  it('ignores strangers who interfere', () => {
    const { a, b, x } = network('a', 'b', 'x') as Record<'a' | 'b' | 'x', Rounds>;
    a.host('gym-squat', 'versus');
    const id = a.current!.id;
    b.join(id);
    b.receive('x', { t: 'start', id, seed: 1, players: ['b'] });
    b.receive('x', { t: 'close', id });
    expect(b.current!.state).toBe('lobby');
    a.start();
    a.receive('x', { t: 'score', id, points: 999, done: true });
    expect(a.current!.scores.has('x')).toBe(false);
    x.join(id); // too late
    expect(x.current).toBe(null);
  });
  it('closes the lobby when the host disappears', () => {
    const { a, b } = network('a', 'b') as Record<'a' | 'b', Rounds>;
    a.host('gym-squat', 'versus'); b.join(a.current!.id);
    b.left('a');
    expect(b.current).toBe(null); expect(b.open.size).toBe(0);
  });
});
