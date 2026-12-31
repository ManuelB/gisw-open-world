import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ANIM_COUNT, LOOK_COUNT } from '../src/limits';
import { BAGS, EXTRAS, EYES, HAIR_COLORS, HAIRS, LOOKS, LOW_COLORS, LOWS, type Look, NAMES, pack, randomLook, SCARF_COLORS, SHOE_COLORS, SIZES, SKINS, TOP_COLORS, TOPS, unpack } from '../src/avatar/looks';
import { outfit } from '../src/avatar/wardrobe';
import { ANIMS } from '../src/avatar';

/** Triangles of every part, read from the head of the file: "part|slot|detail" */
function parts(file: string): Map<string, [number, number]> {
  const data = readFileSync(file), json = JSON.parse(data.subarray(20, 20 + data.readUInt32LE(12)).toString()) as { nodes: { name: string; mesh?: number }[]; meshes: { primitives: { indices: number }[] }[]; accessors: { count: number }[] }, out = new Map<string, [number, number]>();
  for (const { name, mesh } of json.nodes) {
    if (mesh === undefined) continue;
    const [part, , detail] = name.split('|') as [string, string, string], sum = out.get(part) ?? out.set(part, [0, 0]).get(part)!;
    sum[parseInt(detail) ? 1 : 0] += json.accessors[json.meshes[mesh]!.primitives[0]!.indices]!.count / 3;
  }
  return out;
}

describe('looks', () => {
  it('fit into the number that travels over the network', () => { expect(LOOKS).toBe(LOOK_COUNT); expect(LOOKS).toBeLessThan(2 ** 31); expect(ANIMS.length).toBe(ANIM_COUNT); });
  it('survive packing and unpacking', () => {
    for (const n of [0, 1, LOOKS - 1, 123456789, 2000000000]) expect(pack(unpack(n))).toBe(n);
    for (let i = 0; i < 500; i++) { const n = randomLook(); expect(n).toBeGreaterThanOrEqual(0); expect(n).toBeLessThan(LOOKS); expect(pack(unpack(n))).toBe(n); }
  });
  it('have a name and a colour for every choice', () => {
    const lists: [readonly unknown[], number][] = [[SKINS, SIZES.skin], [HAIRS, SIZES.hair], [HAIR_COLORS, SIZES.hairColor], [SCARF_COLORS, SIZES.hairColor], [TOPS, SIZES.top], [TOP_COLORS, SIZES.topColor], [LOWS, SIZES.low], [LOW_COLORS, SIZES.lowColor], [SHOE_COLORS, SIZES.shoes], [BAGS, SIZES.bag], [EXTRAS, SIZES.extra], [EYES, SIZES.eyes]];
    for (const [list, size] of lists) expect(list.length).toBe(size);
    for (const [key, names] of Object.entries(NAMES)) { expect(names.length).toBe(SIZES[(key === 'scarfColor' ? 'hairColor' : key) as keyof Look]); for (const name of names) expect(name.split('|').every((word) => word.length > 1)).toBe(true); }
  });
  it('find all their parts in the file and stay below 12 000 triangles', () => {
    const all = parts('public/assets/avatar/pupils.glb'); let most = 0, far = 0;
    for (let hair = 0; hair < SIZES.hair; hair++) for (let top = 0; top < SIZES.top; top++) for (let low = 0; low < SIZES.low; low++) for (let extra = 0; extra < SIZES.extra; extra++) {
      const wanted = outfit(pack({ ...unpack(0), hair, top, low, extra })).parts, missing = wanted.filter((part) => !all.has(part));
      expect(missing).toEqual([]);
      const sum = [0, 1].map((d) => wanted.reduce((n, part) => n + all.get(part)![d]!, 0)); if (sum[0]! > most) { most = sum[0]!; worst = wanted.join(' '); } far = Math.max(far, sum[1]!);
    }
    expect(most, worst).toBeLessThanOrEqual(12_000);
    expect(far).toBeLessThan(4000);
  });
});
let worst = '';
