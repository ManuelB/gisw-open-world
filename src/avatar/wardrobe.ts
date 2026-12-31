import * as THREE from 'three';
import { model } from '../world/assets';
import { atlas, cell, patternAt, type Cell } from './atlas';
import { BAGS, EXTRAS, HAIR_COLORS, HAIRS, LOW_COLORS, LOWS, SCARF_COLORS, SHOE_COLORS, SKINS, TOP_COLORS, TOPS, unpack } from './looks';

/** Part of a character, as it comes out of the glb: "part|slot|detail". Colours and pictures are added when somebody wears it. */
interface Piece { slot: string; mesh: THREE.Mesh }
export interface BoneAt { name: string; parent: number; at: THREE.Vector3; world: THREE.Vector3 }
export interface Wardrobe { pieces: Map<string, [Piece[], Piece[]]>; bones: BoneAt[]; animations: THREE.AnimationClip[] }

/** Reads a file made by sculpt/build.mjs. */
export async function wardrobe(path: string): Promise<Wardrobe> {
  const { scene, animations } = await model(path), bones: BoneAt[] = [], pieces: Wardrobe['pieces'] = new Map();
  const bone = (o: THREE.Object3D, parent: number, base: THREE.Vector3) => { const at = o.position.clone(), world = at.clone().add(base), i = bones.push({ name: o.name, parent, at, world }) - 1; o.children.forEach((c) => bone(c, i, world)); };
  for (const o of scene.children) {
    if (!(o instanceof THREE.Mesh)) { bone(o, -1, new THREE.Vector3()); continue; }
    const [name, slot, detail] = o.name.split('|') as [string, string, string], entry = pieces.get(name) ?? pieces.set(name, [[], []]).get(name)!;
    entry[parseInt(detail) ? 1 : 0].push({ slot, mesh: o });
  }
  return { pieces, bones, animations };
}

/** Colour, second colour for blushing cheeks and lighter strands, roughness */
export type Paint = [color: THREE.ColorRepresentation, second: THREE.ColorRepresentation, rough: number];
const mixed = (a: string, b: string, t: number) => new THREE.Color(a).lerp(new THREE.Color(b), t);
const CREAM = '#f5efe1', NAVY = '#24406b';

/** What somebody with this look wears and in which colours */
export function outfit(number: number): { parts: string[]; paints: Record<string, Paint>; pictures: Record<string, Cell>; pattern: { u: number; du: number; v: number; dv: number } } {
  const look = unpack(number), hair = HAIRS[look.hair]!, top = TOPS[look.top]!, low = LOWS[look.low]!, extra = EXTRAS[look.extra]!, skin = SKINS[look.skin]!, scarf = hair === 'scarf';
  const hairColor = (scarf ? SCARF_COLORS : HAIR_COLORS)[look.hairColor]!, topColor = TOP_COLORS[look.topColor]!, lowColor = LOW_COLORS[look.lowColor]!, light = look.topColor === TOP_COLORS.length - 1, [bag, pocket] = BAGS[look.bag]!;
  const parts = ['head', 'arms', 'brows', 'shoes', 'bag', `hair-${hair}`, `top-${top.model}`, `low-${low}`];
  if (low === 'shorts') parts.push('legs', 'socks');
  if (low === 'joggers') parts.push('socks');
  if (extra === 'round' || extra === 'square') parts.push(`glasses-${extra}`); else if (extra !== 'none') parts.push(extra);
  if (top.print) parts.push(top.model === 'hoodie' ? 'print-hoodie' : 'print-shirt');
  const flesh: Paint = [skin, look.skin < 4 ? mixed(skin, '#e8553f', 0.42) : mixed(skin, '#b04434', 0.3), 0.62], cloth: Paint = [topColor, topColor, 0.86], cream: Paint = [CREAM, CREAM, 0.8];
  return {
    parts, pattern: patternAt(top.pattern, light),
    pictures: { eye: `eye${look.eyes}` as Cell, blink: 'blink', glad: 'glad', smile: 'smile', laugh: 'laugh', freckles: 'freckles', plaster: 'plaster', print: top.print ?? 'star' },
    paints: {
      skin: flesh, eye: flesh, blink: flesh, glad: flesh, smile: flesh, laugh: flesh, freckles: flesh, plaster: flesh,
      brow: [scarf ? '#2a1a12' : mixed(HAIR_COLORS[look.hairColor]!, '#1a0f0a', 0.45), '#000', 0.8],
      hair: [scarf ? hairColor : new THREE.Color(hairColor).multiplyScalar(0.72), scarf ? hairColor : new THREE.Color(hairColor).multiplyScalar(1.35), scarf ? 0.85 : 0.6], tie: scarf ? [mixed(hairColor, '#0d1320', 0.45), hairColor, 0.85] : hair === 'locs' ? ['#f4b72c', '#fff', 0.35] : [bag, bag, 0.7],
      top: cloth, print: cloth, trim: light ? [NAVY, NAVY, 0.86] : top.pattern === 'plain' && top.model === 'hoodie' ? [mixed(topColor, '#0a1020', 0.25), topColor, 0.9] : cream, white: cream,
      low: [lowColor, lowColor, 0.88], low2: low === 'jeans' ? [mixed(lowColor, '#ffffff', 0.45), '#fff', 0.9] : [mixed(lowColor, '#05080f', 0.35), '#fff', 0.9], tights: look.lowColor === 1 || look.lowColor === 2 ? ['#8b929c', '#fff', 0.85] : ['#262d3f', '#fff', 0.85],
      shoe: [SHOE_COLORS[look.shoes]!, '#fff', 0.6], sole: look.shoes ? cream : ['#d9d5ca', '#fff', 0.7], bag: [bag, bag, 0.72], bag2: [pocket, pocket, 0.72], shine: ['#e9eef0', '#fff', 0.3], charm: ['#ffc933', '#fff', 0.35], frame: extra === 'square' ? ['#1c2027', '#fff', 0.3] : ['#8a2f2a', '#fff', 0.3],
    },
  };
}

/** Everything somebody wears in one piece, so that one character is one draw call. [close up, far away] */
export function dress(all: Wardrobe, look: number): [THREE.BufferGeometry, THREE.BufferGeometry] {
  const { parts, paints, pictures, pattern } = outfit(look), list = parts.map((name) => all.pieces.get(name)).filter((p) => !!p);
  const sew = (detail: 0 | 1) => merge(list.flatMap((p) => (detail ? p[0].map((near, i) => p[1].find((far) => far.mesh.name.startsWith(near.mesh.name.split('|').slice(0, 2).join('|')) && p[0].filter((n) => n.slot === near.slot).indexOf(near) === p[1].filter((n) => n.slot === near.slot).indexOf(far)) ?? (SMALL.has(near.slot) ? null : p[0][i]!)).filter((x) => !!x) : p[0])), paints, pictures, pattern);
  return [sew(0), sew(1)];
}
/** Too small to be seen from afar */
const SMALL = new Set(['brow', 'white', 'shine', 'charm', 'freckles', 'plaster', 'sole']);

export function merge(list: Piece[], paints: Record<string, Paint>, pictures: Record<string, Cell>, pattern: { u: number; du: number; v: number; dv: number }): THREE.BufferGeometry {
  const total = (f: (g: THREE.BufferGeometry) => number) => list.reduce((n, p) => n + f(p.mesh.geometry), 0), n = total((g) => g.attributes.position!.count);
  const position = new Float32Array(n * 3), normal = new Int8Array(n * 4), color = new Uint8Array(n * 4), uv = new Uint16Array(n * 2), joints = new Uint8Array(n * 4), weights = new Uint8Array(n * 4), index = new Uint16Array(total((g) => g.index!.count));
  const a = new THREE.Color(), b = new THREE.Color(), c = new THREE.Color(), whole = (v: number, k: number) => Math.round(Math.min(1, Math.max(0, v)) * k);
  let o = 0, io = 0;
  for (const { slot, mesh: { geometry } } of list) {
    const { position: p, normal: m, color: l, uv: t, skinIndex: j, skinWeight: w } = geometry.attributes as Record<string, THREE.BufferAttribute>, [first, second, rough] = paints[slot] ?? ['#f0f', '#f0f', 1];
    const at = pictures[slot] ? cell(pictures[slot]) : null, striped = slot === 'top' && !!t;
    a.set(first); b.set(second);
    for (let i = 0; i < p!.count; i++, o++) {
      position.set([p!.getX(i) * 2, p!.getY(i) * 2, p!.getZ(i) * 2], o * 3);
      normal.set([m!.getX(i) * 127, m!.getY(i) * 127, m!.getZ(i) * 127], o * 4);
      // Square roots keep dark colours apart in 8 bits. Soft shadows are a little warm.
      const light = l!.getX(i), dark = 0.34 + 0.66 * light;
      c.copy(a).lerp(b, l!.getY(i));
      color.set([whole(Math.sqrt(c.r * Math.min(1, dark + 0.05 * (1 - light))), 255), whole(Math.sqrt(c.g * dark), 255), whole(Math.sqrt(c.b * dark), 255), whole(rough, 255)], o * 4);
      const u = at ? at.u + t!.getX(i) * at.du : pattern.u + (striped ? t!.getX(i) * pattern.du : -1), v = at ? at.v + t!.getY(i) * at.dv : striped ? pattern.v + t!.getY(i) * pattern.dv : 0;
      uv.set(at || striped ? [whole(u, 65535), whole(v, 65535)] : BLANK, o * 2);
      joints.set([j!.getX(i), j!.getY(i), j!.getZ(i), j!.getW(i)], o * 4);
      weights.set([whole(w!.getX(i), 255), whole(w!.getY(i), 255), whole(w!.getZ(i), 255), whole(w!.getW(i), 255)], o * 4);
    }
    for (let i = 0; i < geometry.index!.count; i++) index[io++] = geometry.index!.getX(i) + o - p!.count;
  }
  const out = new THREE.BufferGeometry();
  out.setIndex(new THREE.BufferAttribute(index, 1));
  out.setAttribute('position', new THREE.BufferAttribute(position, 3)); out.setAttribute('normal', new THREE.BufferAttribute(normal, 4, true)); out.setAttribute('color', new THREE.BufferAttribute(color, 4, true));
  out.setAttribute('uv', new THREE.BufferAttribute(uv, 2, true)); out.setAttribute('skinIndex', new THREE.BufferAttribute(joints, 4)); out.setAttribute('skinWeight', new THREE.BufferAttribute(weights, 4, true));
  out.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.8, 0), 1.2);
  return out;
}
/** A place in the picture where there is nothing: the first stripe pattern is plain */
const BLANK = (() => { const { u, v, dv } = patternAt('plain', false); return [Math.round(u * 65535), Math.round((v + dv / 2) * 65535)]; })();

let shared: THREE.MeshStandardMaterial | null = null;
/** One material for everybody. The colour of each point is in the geometry, the picture lies on top of it. */
export function fabric(): THREE.MeshStandardMaterial {
  if (shared) return shared;
  shared = new THREE.MeshStandardMaterial({ vertexColors: true, map: atlas(), roughness: 1 });
  shared.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', '')
      .replace('#include <color_fragment>', 'vec4 picture = texture2D( map, vMapUv ); diffuseColor.rgb = vColor.rgb * vColor.rgb * ( 1.0 - picture.a ) + picture.rgb;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix( vColor.a, 0.75, picture.a );');
  };
  return shared;
}
