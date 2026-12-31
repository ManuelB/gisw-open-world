/**
 * Seven days of brushing teeth must take seven days, even if somebody changes the clock of their device.
 * The web server that delivers the game also sends the time (header `Date`), so nobody else has to be asked.
 */
let offset: number | null = null, askedAt = 0;
export async function now(): Promise<{ at: number; net: boolean }> {
  if (offset === null || performance.now() - askedAt > 10 * 60_000) {
    askedAt = performance.now();
    try {
      const answer = await fetch(`icon.svg?${Math.random().toString(36).slice(2)}`, { method: 'HEAD', cache: 'no-store', signal: AbortSignal.timeout(4000) });
      const date = Date.parse(answer.headers.get('date') ?? '') + 1000 * Number(answer.headers.get('age') ?? 0); // a cache may have kept the answer
      // performance.now() keeps running correctly when the clock is changed.
      offset = answer.ok && Number.isFinite(date) ? date - performance.now() : null;
    } catch { offset = null; }
  }
  return offset === null ? { at: Date.now(), net: false } : { at: Math.round(offset + performance.now()), net: true };
}
