import * as THREE from 'three';
import { seeded } from '../../games/questions';
import type { Point } from '../kit';
import { smooth } from './mold';
import { closed, DOORS, ELEMENTARY, GYM_WALL, HALL, KIGA_ROOF, KIGA_TERRACE, PITCH_FRONT, PLAN, PLATFORMS, ring, SCIENCE_WALL, UPPER_WALL, WALLS, type Way } from './plan';
import { AREA, type Relief } from './relief';

const url = (path: string) => `${import.meta.env.BASE_URL}assets/campus/${path}`;
const LAYERS = ['grass', 'grain', 'pavers', 'chips', 'leaves'] as const, SIZE = 512;
const W = 2048, H = Math.round((W * AREA.d) / AREA.w), K = W / AREA.w;

/** The five surfaces as one stack of pictures: colours and normals */
async function layers(): Promise<{ tops: THREE.DataArrayTexture; bumps: THREE.DataArrayTexture }> {
  const n = SIZE * SIZE * 4, tops = new Uint8Array(n * LAYERS.length), bumps = new Uint8Array(n * LAYERS.length);
  await Promise.all(LAYERS.map(async (name, i) => {
    const image = await new THREE.ImageLoader().loadAsync(url(`ground-${name}.webp`)), c = Object.assign(document.createElement('canvas'), { width: SIZE * 2, height: SIZE }).getContext('2d', { willReadFrequently: true })!;
    c.drawImage(image, 0, 0);
    tops.set(c.getImageData(0, 0, SIZE, SIZE).data, n * i); bumps.set(c.getImageData(SIZE, 0, SIZE, SIZE).data, n * i);
  }));
  const stack = (data: Uint8Array<ArrayBuffer>, space: string) => { const t = new THREE.DataArrayTexture(data, SIZE, SIZE, LAYERS.length); Object.assign(t, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, anisotropy: 8, colorSpace: space, needsUpdate: true }); return t; };
  return { tops: stack(tops, THREE.SRGBColorSpace), bumps: stack(bumps, THREE.NoColorSpace) };
}

export const COLORS = { grass: '#8a9148', lawn: '#7f9743', pitch: '#7a9a3e', turf: '#4d8a4a', greentop: '#5c9c70', track: '#a9452f', concrete: '#b8af9f', pavers: '#aaa49b', strip: '#b0593f', asphalt: '#6f7174', chips: '#c39a6b', mulch: '#6a4a36', sand: '#e9dcbc', forest: '#8d7446', court: '#6c8f7f', rubber: '#86a77f', blue: '#5f87ad', tan: '#a88d76' };
/** Kinds of surface: red = grass, green = pavers, blue = wood chips and mulch, black = fine grain (asphalt, rubber, concrete) */
const GRASS = '#f00', PAVERS = '#0f0', LOOSE = '#00f', GRAIN = '#000';

interface Canvas { c: CanvasRenderingContext2D; texture: THREE.CanvasTexture }
function canvas(space: string, scale = 1): Canvas {
  const element = Object.assign(document.createElement('canvas'), { width: W / scale, height: H / scale }), c = element.getContext('2d', { alpha: false })!, texture = new THREE.CanvasTexture(element);
  Object.assign(texture, { flipY: false, colorSpace: space, anisotropy: 8 });
  c.scale(K / scale, K / scale); c.translate(-AREA.x0, -AREA.z0); c.lineJoin = c.lineCap = 'round';
  return { c, texture };
}
export interface Shade { x: number; z: number; r: number; leaves: number; warm: number }

/** Paints the map of the campus in metres: one picture for colours, one for kinds, one for shade and fallen leaves */
function paintAll(shades: Shade[]): { paint: THREE.Texture; kinds: THREE.Texture; mood: THREE.Texture } {
  const color = canvas(THREE.SRGBColorSpace), kind = canvas(THREE.NoColorSpace), mood = canvas(THREE.NoColorSpace, 2), r = seeded(7);
  const trace = (c: CanvasRenderingContext2D, points: Point[]) => { c.beginPath(); points.forEach(([x, z], i) => (i ? c.lineTo(x, z) : c.moveTo(x, z))); };
  const area = (points: Point[], fill: string, type: string, line = 0) => { for (const [canvas, style] of [[color, fill], [kind, type]] as const) { trace(canvas.c, points); canvas.c.closePath(); canvas.c.fillStyle = style; canvas.c.fill(); if (line) { canvas.c.strokeStyle = style; canvas.c.lineWidth = line; canvas.c.stroke(); } } };
  const line = (points: Point[], width: number, fill: string, type: string, cap: CanvasLineCap = 'butt') => { for (const [canvas, style] of [[color, fill], [kind, type]] as const) { trace(canvas.c, points); canvas.c.lineCap = cap; canvas.c.strokeStyle = style; canvas.c.lineWidth = width; canvas.c.stroke(); } };
  const blot = (c: CanvasRenderingContext2D, x: number, z: number, radius: number, from: string, to: string) => { const g = c.createRadialGradient(x, z, 0, x, z, radius); g.addColorStop(0, from); g.addColorStop(1, to); c.fillStyle = g; c.fillRect(x - radius, z - radius, radius * 2, radius * 2); };
  const ways = (test: (way: Way) => boolean) => PLAN.filter(test);

  // Meadow with lighter and darker spots
  area([[AREA.x0, AREA.z0], [AREA.x0 + AREA.w, AREA.z0], [AREA.x0 + AREA.w, AREA.z0 + AREA.d], [AREA.x0, AREA.z0 + AREA.d]], COLORS.grass, GRASS);
  for (let i = 0; i < 1500; i++) { const x = AREA.x0 + r() * AREA.w, z = AREA.z0 + r() * AREA.d, tone = r(), a = 0.05 + r() * 0.12; blot(color.c, x, z, 3 + r() * 13, tone < 0.4 ? `rgba(190,170,90,${a})` : tone < 0.75 ? `rgba(88,122,50,${a})` : `rgba(150,120,70,${a})`, 'rgba(120,130,60,0)'); }
  const woods = ways((w) => w.kind === 'wood' || w.kind === 'scrub').map(ring);
  for (const wood of woods) { color.c.save(); trace(color.c, wood); color.c.filter = 'none'; color.c.fillStyle = 'rgba(141,116,70,0.72)'; color.c.fill(); color.c.strokeStyle = 'rgba(141,116,70,0.35)'; color.c.lineWidth = 3; color.c.stroke(); color.c.restore(); }

  const fill: [string, (way: Way) => [string, string]][] = [
    ['parking', () => [COLORS.asphalt, GRAIN]], ['paving', () => [COLORS.concrete, GRAIN]], ['greentop', () => [COLORS.greentop, GRAIN]],
    ['pitch', (w) => (w.surface === 'sand' ? [COLORS.sand, GRAIN] : w.surface === 'artificial_turf' ? [COLORS.turf, GRASS] : w.sport?.includes('tennis') ? [COLORS.court, GRAIN] : w.sport === 'athletics' ? [COLORS.concrete, GRAIN] : [COLORS.pitch, GRASS])],
    ['track', () => [COLORS.track, GRAIN]], ['mulch', () => [COLORS.mulch, LOOSE]],
  ];
  for (const [name, look] of fill) for (const way of ways((w) => w.kind === name && closed(w))) { const [c, k] = look(way); area(ring(way), c, k); }
  // The field shows the tracks of the mower
  const field = ring(PLAN.find((w) => w.id === 689793502)!);
  color.c.save(); trace(color.c, field); color.c.clip();
  for (let i = -2; i < 26; i++) { color.c.fillStyle = i % 2 ? 'rgba(255,255,190,0.09)' : 'rgba(30,60,0,0.09)'; color.c.save(); color.c.translate(3, -155); color.c.rotate(-0.17); color.c.fillRect(-10, i * 4.6, 100, 4.6); color.c.restore(); }
  for (let i = 0; i < 26; i++) blot(color.c, 8 + r() * 66, -150 + r() * 88, 1.5 + r() * 3, 'rgba(176,150,90,0.4)', 'rgba(176,150,90,0)');
  color.c.restore();

  // Playground of the lower school: wood chips, rubber and lawn as in the aerial picture
  const blob = (points: Point[], c: string, k: string) => area(smooth(points, true, 3), c, k);
  blob([[-162, -120], [-160, -123], [-155.6, -125], [-152, -122], [-147, -117.6], [-148.6, -113.6], [-151, -107], [-156.6, -108.4], [-161, -114]], COLORS.chips, LOOSE);
  blob([[-165, -103], [-162.6, -106.8], [-157, -106.6], [-155, -102.4], [-157.4, -98], [-163, -97.6]], COLORS.chips, LOOSE);
  area([[-142.4, -107.4], [-138.9, -89.6], [-139.6, -84], [-146.5, -81.4], [-152.4, -83], [-147.6, -89], [-147.3, -97]], COLORS.chips, LOOSE, 0.4);
  area([[-147.5, -114], [-142.9, -111], [-146, -104.4], [-151, -108]], COLORS.blue, GRAIN);
  line([[-148, -97.4], [-142.4, -108.6]], 1.8, COLORS.concrete, GRAIN);
  area([[4.3, -91.5], [-8.6, -89.3], [-12.2, -110], [-0.3, -112]], COLORS.chips, LOOSE, 0.6);

  // Paths
  const road = ways((w) => w.kind === 'road' && w.id !== 689792021);
  for (const way of road) line(way.points, way.highway === 'residential' ? 8 : 6, COLORS.asphalt, GRAIN, 'round');
  const skip = new Set([1548587730, 1548516685, 1548516686, 1548587729, 1554665519, 1554665520, 1548587734, 1549002142, 1549002140, 689792021, 689794346]);
  for (const way of ways((w) => w.kind === 'path' && !closed(w) && !skip.has(w.id))) { const soft = way.surface === 'ground' || way.surface === 'gravel' || way.surface === 'unpaved'; line(way.points, soft ? 1.5 : 2.4, soft ? '#a48c64' : COLORS.concrete, soft ? LOOSE : GRAIN, 'round'); }
  // Wide concrete strip around the drive, drive with its island
  area([[-49.5, -29.3], [-23, -34.9], [-9, -37.6], [12, -41.8], [39, -46], [40, -38], [-36, -23.5], [-39.4, -18], [-35.4, 2.4], [-31, 5.6], [10, -2], [10.5, 1.6], [-35, 11.4], [-41.6, 13], [-46, -9.6], [-47.6, -15.2], [-48.6, -23.4], [-50, -27.6]], COLORS.concrete, GRAIN);
  const lot = ring(PLAN.find((w) => w.id === 689792010)!);
  area(lot, COLORS.asphalt, GRAIN);
  area(smooth([[-27, -8], [-37.4, -10.5], [-37, -17], [-29, -20], [-22, -16]], true), COLORS.mulch, LOOSE);
  line([[-23, -13.2], [6.5, -18.4]], 1.6, COLORS.lawn, GRASS);
  area(smooth([[5, -15], [5.4, -21], [16, -25], [17, -22], [12, -15.6]], true), COLORS.lawn, GRASS);
  // Car park: islands with mulch and grass, path with trees in the middle
  const island = (points: Point[], c: string, k: string) => area(smooth(points, true, 2), c, k);
  island([[-121, 18.6], [-119, 14], [-112.4, 12.8], [-111.4, 17.4]], COLORS.lawn, GRASS); island([[-108.6, 16.6], [-107.6, 12.6], [-103, 13.4], [-102.4, 17]], COLORS.mulch, LOOSE);
  island([[-111.8, 63], [-104.4, 61.6], [-101.8, 72.6]], COLORS.lawn, GRASS); island([[-98, 66], [-92.6, 65.2], [-90.4, 72], [-93.6, 76]], COLORS.mulch, LOOSE);
  area([[-110.8, 19], [-108.4, 18.6], [-101, 60.6], [-103.6, 61.4]], COLORS.concrete, GRAIN); area([[-113.6, 19.6], [-111, 19], [-103.8, 61.2], [-106.4, 61.8]], COLORS.lawn, GRASS);

  // Lawns next to the main building in the west, bed with ginkgos and grasses
  area([[-111.6, -8.6], [-108.6, 4.6], [-114.4, 5.4], [-121, -26.6], [-117, -27.6], [-113, -27]], COLORS.mulch, LOOSE);
  area([[-117.6, -37.4], [-120.6, -37], [-125.6, -58.6], [-131.4, -86.6], [-128, -84.4], [-124.4, -76]], COLORS.mulch, LOOSE);
  // The red strip with light bands that leads to the lower school, light pavers next to it
  const walk = PLAN.find((w) => w.id === 689792021)!.points;
  line(walk, 7.4, COLORS.pavers, PAVERS);
  area([[-124.8, -58], [-117.6, -36.6], [-119.4, -30.4], [-128, -28.8], [-138.4, -29.2], [-133.4, -37], [-129.6, -42.6], [-135, -46.2], [-143.2, -51.6], [-138, -58.8], [-131, -60]], COLORS.pavers, PAVERS);
  for (const part of [walk.slice(0, 3), walk.slice(4, 9)]) line(part, 3.1, COLORS.strip, PAVERS);
  area([[-113, -122.9], [-136, -118.2], [-137.4, -120.6], [-144.6, -119.4], [-143, -109.2], [-136.8, -110.8], [-134.6, -119], [-113, -123.4], [-111.5, -124.6]], COLORS.concrete, GRAIN);
  // Kindergarten: soft green floor, blue paths, tan rubber mulch
  area(KIGA_TERRACE, COLORS.rubber, GRAIN);
  area([[-81.2, 4.6], [-74, 3.4], [-70.6, 15], [-69, 26], [-65.4, 32.4], [-77, 35.6], [-81.4, 24], [-83.4, 13]], COLORS.tan, LOOSE); line([[-44, 15], [-42.4, 26], [-43.6, 34], [-49.4, 38], [-55.6, 34.6], [-58.4, 26]], 1.8, COLORS.blue, GRAIN);
  for (const p of PLATFORMS) if (p.ring !== KIGA_TERRACE) area(p.ring, COLORS.concrete, GRAIN);
  area([[-46.2, -7.4], [-61.4, -4.4], [-62, -12], [-47, -15]], COLORS.pavers, PAVERS); area([[-41.6, 14.4], [-46.2, -9.2], [-44.8, -9.6], [-40.2, 15]], COLORS.mulch, LOOSE); area([[-43.1, 5], [-45.1, -4.4], [-42.6, -4.9], [-40.6, 4.5]], COLORS.concrete, GRAIN); // free in front of the door
  blob([[-46.9, -14], [-45.3, -14.4], [-43.6, -10.4], [-45, -9.9]], COLORS.mulch, LOOSE); // bed of the bushes that hide the stairs to the sunken yard
  // Large plates have joints
  const joints = (ringOf: Point[], angle: number, step: number, style = 'rgba(60,50,40,0.34)') => {
    color.c.save(); trace(color.c, ringOf); color.c.closePath(); color.c.clip(); color.c.translate(ringOf[0]![0], ringOf[0]![1]); color.c.rotate(angle); color.c.strokeStyle = style; color.c.lineWidth = 0.09;
    for (let i = -90; i < 90; i++) { color.c.beginPath(); color.c.moveTo(i * step, -200); color.c.lineTo(i * step, 200); color.c.moveTo(-200, i * step); color.c.lineTo(200, i * step); color.c.stroke(); }
    color.c.restore();
  };
  for (const way of ways((w) => w.kind === 'paving' && w.points[0]![0] < 0 && w.points[0]![1] < -60)) joints(ring(way), -0.21, 1.9);
  joints([[-49.5, -29.3], [-23, -34.9], [-9, -37.6], [12, -41.8], [40, -46], [40, -39], [-36, -23.5], [-39.4, -18], [-35.4, 2.4], [-41.6, 13], [-46, -9.6], [-48.6, -23.4]], -0.2, 1.8);
  joints([[-111, -124.4], [-102.4, -84], [-99.4, -83], [-103, -100.5], [-106.5, -117.4], [-105.6, -121.2]], -0.21, 1.9);

  for (const [wall, wide] of [[SCIENCE_WALL, 3.4], [UPPER_WALL.slice(3, 9), 4.4]] as const) line(wall, wide, COLORS.concrete, GRAIN);
  // Beds along the walls hide the edge between lawn and building
  for (const wall of [ELEMENTARY, GYM_WALL]) { trace(color.c, wall); color.c.closePath(); color.c.strokeStyle = 'rgba(106,84,58,0.45)'; color.c.lineWidth = 1.6; color.c.stroke(); }

  // Shade: trees, walls. Fallen leaves: their number is green, how red they are is blue.
  const m = mood.c;
  m.fillStyle = '#ff0020'; m.fillRect(AREA.x0, AREA.z0, AREA.w, AREA.d);
  m.globalCompositeOperation = 'lighter';
  for (const wood of woods) { trace(m, wood); m.fillStyle = '#005800'; m.fill(); m.strokeStyle = '#002000'; m.lineWidth = 5; m.stroke(); }
  for (const s of shades) { const g = Math.round(s.leaves * 255); blot(m, s.x, s.z, s.r * 1.5, `rgba(0,${g},${Math.round(s.warm * 255)},1)`, `rgba(0,${Math.round(g * 0.2)},${Math.round(s.warm * 200)},0)`); }
  m.globalCompositeOperation = 'multiply';
  for (const s of shades) blot(m, s.x - s.r * 0.25, s.z - s.r * 0.3, s.r * 1.15, 'rgba(140,255,255,1)', 'rgba(255,255,255,1)');
  m.lineJoin = 'round';
  for (const [wall, dark] of [[UPPER_WALL, 1], [SCIENCE_WALL, 0.8], [GYM_WALL, 0.7], [HALL, 0.7], [ELEMENTARY, 0.8], [KIGA_ROOF, 0.7]] as const) for (const [width, a] of [[7, 0.1], [4, 0.14], [2, 0.18], [0.9, 0.25]] as const) { trace(m, wall); m.closePath(); m.strokeStyle = `rgba(${Math.round(255 * (1 - a * dark * 1.6))},255,255,1)`; m.lineWidth = width; m.stroke(); }
  for (const wall of [...Object.values(WALLS), PITCH_FRONT]) for (const [width, a] of [[3, 0.12], [1.2, 0.25]] as const) { trace(m, wall); m.strokeStyle = `rgba(${Math.round(255 * (1 - a))},255,255,1)`; m.lineWidth = width; m.stroke(); }
  for (const door of DOORS) blot(m, door.x, door.z, 3, 'rgba(255,60,255,1)', 'rgba(255,255,255,1)');
  m.globalCompositeOperation = 'source-over';
  return { paint: color.texture, kinds: kind.texture, mood: mood.texture };
}

export interface Ground { near: THREE.Material; far: THREE.Material; grass: THREE.InstancedMesh; clock: { value: number }; uniforms: Record<string, THREE.IUniform> }

export async function ground(relief: Relief, shades: Shade[], touch: boolean): Promise<Ground> {
  const { tops, bumps } = await layers(), { paint, kinds, mood } = paintAll(shades), clock = { value: 0 };
  const uniforms = { paint: { value: paint }, kinds: { value: kinds }, mood: { value: mood }, tops: { value: tops }, bumps: { value: bumps }, area: { value: new THREE.Vector4(AREA.x0, AREA.z0, 1 / AREA.w, 1 / AREA.d) } };
  const near = new THREE.MeshStandardMaterial({ roughness: 1 });
  near.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt; varying vec3 vUp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position; vUp = normal;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
      uniform sampler2D paint, kinds, mood; uniform highp sampler2DArray tops, bumps; uniform vec4 area; varying vec3 vAt; varying vec3 vUp;
      vec3 bump = vec3(0.); vec3 top = vec3(0.); float gloss = 0.;
      void layer(float i, vec2 p, vec2 dx, vec2 dy, float weight, float strength, float tint) {
        vec3 t = textureGrad(tops, vec3(p, i), dx, dy).rgb * 5.; t = mix(vec3(dot(t, vec3(.33))), t, tint);
        top += t * weight; bump += (textureGrad(bumps, vec3(p, i), dx, dy).xyz * 2. - 1.) * vec3(strength, strength, 1.) * weight;
      }`)
      .replace('#include <map_fragment>', `
      vec2 at = (vAt.xz - area.xy) * area.zw, p = vAt.xz, dx = dFdx(p), dy = dFdy(p);
      vec3 base = texture2D(paint, at).rgb, kind = texture2D(kinds, at).rgb, feel = texture2D(mood, at).rgb;
      float far = clamp(length(vViewPosition) / 90., 0., 1.), grain = clamp(1. - kind.r - kind.g - kind.b, 0., 1.);
      if (kind.r > .01) { layer(0., p / 2.1, dx / 2.1, dy / 2.1, kind.r * .55, 1.3, .55); vec2 q = vec2(p.x * .8 - p.y * .6, p.x * .6 + p.y * .8) / 7.3; layer(0., q, dx / 7.3, dy / 7.3, kind.r * .45, .8, .7); }
      if (grain > .01) layer(1., p / 3.1, dx / 3.1, dy / 3.1, grain, 1.2, .35);
      if (kind.g > .01) { mat2 turn = mat2(.978, .207, -.207, .978); layer(2., turn * p / 1.7, turn * dx / 1.7, turn * dy / 1.7, kind.g, 1.4, .5); }
      if (kind.b > .01) layer(3., p / 1.6, dx / 1.6, dy / 1.6, kind.b, 1.5, .8);
      vec3 ground = base * mix(top, vec3(1.), far * .35);
      // Fallen leaves: the more there are, the darker the leaf that still shows
      float many = feel.g * (1. - .55 * grain - .3 * kind.g);
      if (many > .02) {
        vec3 leaf = textureGrad(tops, vec3(p / 1.9, 4.), dx / 1.9, dy / 1.9).rgb * 5.; float light = dot(leaf, vec3(.3, .5, .2));
        float show = smoothstep(1.75 - many * 1.9, 2.05 - many * 1.9, light) * smoothstep(0., .12, many);
        show = mix(show, clamp(many * .55, 0., .8), far * .8);
        vec3 tone = mix(vec3(.66, .42, .07), vec3(.5, .13, .05), clamp(feel.b * 1.3 + (fract(leaf.r * 7.) - .5) * .35, 0., 1.));
        ground = mix(ground, tone * (.35 + .42 * light), show); bump = mix(bump, textureGrad(bumps, vec3(p / 1.9, 4.), dx / 1.9, dy / 1.9).xyz * 2. - 1., show * .8);
      }
      diffuseColor.rgb = ground * mix(.42, 1., feel.r);`)
      .replace('#include <normal_fragment_maps>', `vec3 up = normalize(vUp); float flat_ = 1. - far * .75; normal = normalize((viewMatrix * vec4(up + (vec3(bump.x, 0., -bump.y)) * flat_ * .8, 0.)).xyz);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(.95, .82, grain);');
  };
  const far = new THREE.MeshStandardMaterial({ color: '#7d7440', roughness: 1 });

  const heights = new THREE.DataTexture(relief.heights, AREA.w / 2 + 1, AREA.d / 2 + 1, THREE.RedFormat, THREE.FloatType);
  heights.needsUpdate = true;
  const all = { ...uniforms, heights: { value: heights }, clock };
  return { near, far, grass: blades(all, touch), clock, uniforms: all };
}

/** Tufts that always stand around the camera. The graphics card moves, lifts and hides them, the processor has nothing to do. */
function blades(uniforms: Record<string, THREE.IUniform>, touch: boolean): THREE.InstancedMesh {
  const r = seeded(11), p: number[] = [], bend: number[] = [], RADIUS = touch ? 15 : 21, count = touch ? 6000 : 14000;
  // Three blades in every tuft, each with three triangles
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * 6.283 + r(), x = Math.cos(a) * 0.045, z = Math.sin(a) * 0.045, w = 0.011, t: [number, number] = [-Math.sin(a) * w, Math.cos(a) * w], lean = 0.05 + r() * 0.07, h = 0.75 + r() * 0.5;
    const v = (s: number, y: number, side: number) => { p.push(x + Math.cos(a) * lean * s * s * 1.6 + t[0] * side, y * h, z + Math.sin(a) * lean * s * s * 1.6 + t[1] * side); bend.push(s); };
    v(0, 0, -1); v(0, 0, 1); v(0.55, 0.6, 0.7); v(0, 0, -1); v(0.55, 0.6, 0.7); v(0.55, 0.6, -0.7); v(0.55, 0.6, -0.7); v(0.55, 0.6, 0.7); v(1, 1, 0);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('bend', new THREE.Float32BufferAttribute(bend, 1));
  const material = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms, { reach: { value: RADIUS } });
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>
      uniform sampler2D paint, kinds, mood; uniform highp sampler2D heights; uniform vec4 area; uniform float clock, reach; attribute float bend; varying vec3 vGrass;
      float lift(vec2 at) { vec2 g = (at - area.xy) / 2.; ivec2 c = ivec2(floor(g)); vec2 f = fract(g);
        float a = texelFetch(heights, c, 0).r, b = texelFetch(heights, c + ivec2(1, 0), 0).r, d = texelFetch(heights, c + ivec2(0, 1), 0).r, e = texelFetch(heights, c + ivec2(1, 1), 0).r;
        return f.x + f.y < 1. ? a + (b - a) * f.x + (d - a) * f.y : e + (d - e) * (1. - f.x) + (b - e) * (1. - f.y); }`)
      .replace('#include <project_vertex>', `
      vec3 seed = instanceMatrix[3].xyz; vec2 middle = cameraPosition.xz - normalize(vec2(viewMatrix[0][2], viewMatrix[2][2])) * reach * .72;
      vec2 spot = middle + mod(seed.xz - middle + reach, 2. * reach) - reach, at = (spot - area.xy) * area.zw;
      vec3 k = texture2D(kinds, at).rgb, feel = texture2D(mood, at).rgb, tone = texture2D(paint, at).rgb;
      float edge = 1. - smoothstep(.62, 1., length(spot - middle) / reach), size = edge * step(.75, k.r) * step(seed.y, 1.15 - feel.g * .9) * (.6 + fract(seed.y * 7.) * .6);
      size *= tone.g > tone.r * .98 ? .72 : 1.25; // mown turf is shorter than the meadow
      float wind = sin(clock * 1.7 + spot.x * .35 + spot.y * .22) * .5 + sin(clock * 3.1 + spot.x * .9) * .25;
      transformed = mat3(instanceMatrix) * transformed * vec3(1., .105, 1.) * size; transformed.x += wind * bend * bend * .035 * size; transformed.xz += spot; transformed.y += lift(spot) - .008;
      vGrass = tone * mix(.5, 1., feel.r) * mix(.55, 1.5, bend) * mix(vec3(1.), vec3(1.25, 1.08, .8), step(.72, fract(seed.y * 13.)));
      vec4 mvPosition = viewMatrix * vec4(transformed, 1.); gl_Position = projectionMatrix * mvPosition;`)
      .replace('#include <worldpos_vertex>', 'vec4 worldPosition = vec4(transformed, 1.);').replace('#include <defaultnormal_vertex>', 'vec3 transformedNormal = (viewMatrix * vec4(0., 1., 0., 0.)).xyz;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vGrass;').replace('#include <map_fragment>', 'diffuseColor.rgb = vGrass;').replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;');
  };
  const mesh = new THREE.InstancedMesh(g, material, count), m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), s = new THREE.Vector3(1, 1, 1);
  for (let i = 0; i < count; i++) mesh.setMatrixAt(i, m.compose(new THREE.Vector3(r() * RADIUS * 2, r(), r() * RADIUS * 2), q.setFromAxisAngle(up, r() * 6.283), s));
  mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.matrixAutoUpdate = false;
  return mesh;
}
