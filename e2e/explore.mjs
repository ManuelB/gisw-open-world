/**
 * Runs inside the page: every spot of a place that can be reached on foot from `from`, on a grid of `s` metres, by the rules of the game.
 * A way from one spot to the next is walked in small steps. In a single one we would jump through thin walls.
 */
export const EXPLORE = `globalThis.explore = async (from, s, limit = Infinity) => {
  const { collide, STEP } = await import('/src/world/kit.ts'), zone = game.zone, height = (x, z, top) => zone.ground?.(x, z, top) ?? 0, parts = Math.ceil(s / 0.15);
  const key = (i, j) => i * 100003 + j, seen = new Map(), open = [];
  const visit = (x, z, y) => { const k = key(Math.round(x / s), Math.round(z / s)); if (!seen.has(k)) { seen.set(k, { x, z, y }); open.push(k); } };
  visit(from.x, from.z, from.y ?? height(from.x, from.z));
  while (open.length) {
    const at = seen.get(open.pop());
    ways: for (const [dx, dz] of [[s, 0], [-s, 0], [0, s], [0, -s]]) {
      if (seen.has(key(Math.round((at.x + dx) / s), Math.round((at.z + dz) / s))) || Math.hypot(at.x + dx - from.x, at.z + dz - from.z) > limit) continue;
      let { x, z, y } = at;
      for (let i = 0; i < parts; i++) { const [nx, nz] = collide(zone, x + dx / parts, z + dz / parts, 0.35), ny = height(nx, nz, y + STEP); if (ny - y > STEP) continue ways; x = nx; z = nz; y = ny; }
      if (Math.hypot(x - at.x, z - at.z) > s * 0.5) visit(x, z, y);
    }
  }
  return [...seen.values()];
};`;
