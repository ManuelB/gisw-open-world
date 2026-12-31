import * as THREE from 'three';
import { COURT, HALL, SUN, WINDOW } from './plan';

/** Everything that decides how light falls into the hall: daylight through the windows, sun on the floor, reflections in the varnish. */
const sun = new THREE.Vector3(...SUN).normalize();
const f = (n: number) => n.toFixed(4);

export const clock = { value: 0 };
const PLACE = /* glsl */`varying vec3 vHall;`;
/** Share of the sun that comes through the windows at this place. Costs nothing compared with real shadows of walls and window bars and is sharper. */
const THROUGH_WINDOWS = /* glsl */`
  float gymNoise(vec2 p) { vec2 i = floor(p), w = fract(p); w = w * w * (3. - 2. * w);
    vec4 h = fract(sin(vec4(dot(i, vec2(12.99, 78.23)), dot(i + vec2(1., 0.), vec2(12.99, 78.23)), dot(i + vec2(0., 1.), vec2(12.99, 78.23)), dot(i + 1., vec2(12.99, 78.23)))) * 437.585);
    return mix(mix(h.x, h.y, w.x), mix(h.z, h.w, w.x), w.y); }
  float gymBar(float d, float w, float s) { return 1. - smoothstep(-w - s, -w + s, d) * (1. - smoothstep(w - s, w + s, d)); }
  float throughWindows(vec3 p, float time) {
    const vec3 l = vec3(${sun.toArray().map(f).join()});
    float way = (${f(WINDOW.z)} - p.z) / l.z;
    if (p.x < ${f(-HALL.x - 0.02)}) return .1;
    if (way < 0.) return .3;
    vec2 q = p.xy + l.xy * way;
    float s = 0.012 + way * 0.011, x = abs(mod(q.x + ${f(WINDOW.bay / 2)}, ${f(WINDOW.bay)}) - ${f(WINDOW.bay / 2)});
    float open = (1. - smoothstep(${f(WINDOW.half)} - s, ${f(WINDOW.half)} + s, x)) * smoothstep(${f(WINDOW.sill)} - s, ${f(WINDOW.sill)} + s, q.y) * (1. - smoothstep(${f(WINDOW.head)} - s, ${f(WINDOW.head)} + s, q.y)) * step(abs(q.x), ${f(HALL.x)});
    if (open <= 0.) return .3;
    open *= gymBar(x - ${f(WINDOW.post)}, .05, s) * gymBar(q.y - ${f(WINDOW.rail)}, .05, s) * gymBar(q.y - ${f(WINDOW.top)}, .05, s);
    // leaves of the trees outside
    vec2 leaf = q * 1.15 + vec2(sin(time * .45 + q.y * .7), cos(time * .37 + q.x * .5)) * .14;
    float shade = gymNoise(leaf + 7.) * .6 + gymNoise(leaf * 2.7) * .4;
    return .3 + open * (.25 + 1.0 * smoothstep(.34, .6, shade));
  }`;

type Shader = Parameters<THREE.Material['onBeforeCompile']>[0];
function prepare(shader: Shader, ox: number): void {
  shader.uniforms.gymTime = clock;
  shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\n${PLACE}`)
    .replace('#include <begin_vertex>', `#include <begin_vertex>\n#ifdef USE_INSTANCING\nvHall = (modelMatrix * instanceMatrix * vec4(position, 1.)).xyz;\n#else\nvHall = (modelMatrix * vec4(position, 1.)).xyz;\n#endif\nvHall.x -= ${f(ox)};`);
  shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\n${PLACE}\nuniform float gymTime;\n${THROUGH_WINDOWS}`)
    .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight );\ndirectLight.color *= throughWindows(vHall, gymTime);'));
}
/** Lets the sun reach a material only through the windows */
export function sunlit<T extends THREE.MeshStandardMaterial>(material: T, ox: number): T {
  material.onBeforeCompile = (shader) => prepare(shader, ox);
  material.customProgramCacheKey = () => 'gym-sun';
  return material;
}

/** Light that a small surface gets from the sky behind the windows (Lambert's formula for a glowing rectangle), about 0 … 0.4 */
export function daylight(p: THREE.Vector3, n: THREE.Vector3): number {
  let sum = 0;
  const low = WINDOW.sill - p.y, high = WINDOW.head - p.y, z = -HALL.z - p.z;
  for (let i = -2; i <= 2; i++) {
    const x0 = i * WINDOW.bay - WINDOW.half - p.x, x1 = x0 + 2 * WINDOW.half;
    sum += Math.max(0, (edge(n, x0, low, x0, high, z) + edge(n, x0, high, x1, high, z) + edge(n, x1, high, x1, low, z) + edge(n, x1, low, x0, low, z)) / (2 * Math.PI));
  }
  return sum;
}
/** Part of one side of the window, from (ax, ay, z) to (bx, by, z) as seen from the surface */
function edge(n: THREE.Vector3, ax: number, ay: number, bx: number, by: number, z: number): number {
  const x = (ay - by) * z, y = (bx - ax) * z, w = ax * by - ay * bx, l = Math.hypot(x, y, w), size = Math.sqrt((ax * ax + ay * ay + z * z) * (bx * bx + by * by + z * z));
  return l < 1e-5 * size ? 0 : (Math.acos(Math.max(-1, Math.min(1, (ax * bx + ay * by + z * z) / size))) * (n.x * x + n.y * y + n.z * w)) / l;
}

/** What the hall looks like from its middle: a sharp picture for the varnish and a small one that lights all things. Made once, before the first picture. */
export class Mirror {
  readonly sharp: THREE.WebGLCubeRenderTarget;
  readonly soft = new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType });
  private done = false;
  private readonly from: THREE.Vector3;
  constructor(readonly ox: number) {
    this.sharp = new THREE.WebGLCubeRenderTarget(matchMedia('(pointer: coarse)').matches ? 512 : 1024, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    this.from = new THREE.Vector3(ox, MIDDLE, 0);
  }
  /** Takes the picture as soon as `mesh` is drawn. `shown` and what is in it is visible in the picture, `instead` only there. */
  watch(mesh: THREE.Mesh, shown: THREE.Object3D, instead: THREE.Object3D): void {
    instead.visible = false;
    mesh.onBeforeRender = (renderer, scene) => {
      if (this.done) return;
      this.done = true;
      const hidden: THREE.Object3D[] = [], hide = (o: THREE.Object3D) => { if (o.visible) { o.visible = false; hidden.push(o); } };
      const keep = new Set<THREE.Object3D>();
      for (let o: THREE.Object3D | null = shown; o; o = o.parent) keep.add(o);
      const visit = (o: THREE.Object3D) => { for (const child of o.children) if (child === shown || child instanceof THREE.Light) continue; else if (keep.has(child)) visit(child); else hide(child); };
      visit(scene);
      hide(mesh);
      shown.traverse((o) => { if (o.userData.unseen) hide(o); });
      instead.visible = true;
      const shadows = renderer.shadowMap.autoUpdate, tone = renderer.toneMapping;
      renderer.shadowMap.autoUpdate = false;
      renderer.toneMapping = THREE.NoToneMapping;
      const shot = (target: THREE.WebGLCubeRenderTarget) => { const camera = new THREE.CubeCamera(0.1, 260, target); camera.position.copy(this.from); camera.updateMatrixWorld(true); camera.update(renderer, scene); };
      shot(this.soft);
      this.soft.texture.needsPMREMUpdate = true;
      shot(this.sharp); // now with the light that walls and floor throw back
      renderer.shadowMap.autoUpdate = shadows;
      renderer.toneMapping = tone;
      instead.visible = false;
      for (const o of hidden) o.visible = true;
    };
  }
}
const MIDDLE = 2.4;
/** Follows a ray to the walls of the hall and looks up what is there. Exact for windows, piers and lamps, because they lie on the walls. */
const REFLECT = /* glsl */`
  uniform samplerCube gymRoom;
  vec3 seen(vec3 p, vec3 r, float blur) {
    p.xz = clamp(p.xz, vec2(${f(-HALL.x + 0.01)}, ${f(-HALL.z + 0.01)}), vec2(${f(HALL.x - 0.01)}, ${f(HALL.z - 0.01)}));
    vec3 t = max((vec3(${f(HALL.x)}, ${f(HALL.ceiling)}, ${f(HALL.z)}) - p) / r, (vec3(${f(-HALL.x)}, -1., ${f(-HALL.z)}) - p) / r);
    float way = min(min(t.x, t.y), t.z);
    vec3 d = p + r * way - vec3(0., ${f(MIDDLE)}, 0.);
    return textureLod(gymRoom, d, log2(1. + blur * way / length(d))).rgb;
  }`;

/** Everybody in the hall: place on the floor and height above it. The varnish shows them as soft dark shapes, for a real mirror image the hall would have to be drawn twice. */
export const PEOPLE = 10;
export const people = { value: Array.from({ length: PEOPLE }, () => new THREE.Vector3(0, 1e3, 0)) };
const FEET = /* glsl */`
  uniform vec3 gymPeople[${PEOPLE}];
  /** x: dark place under the feet, y: hidden part of the mirror image */
  vec2 persons(vec3 p, vec3 r) {
    vec2 sum = vec2(0.);
    for (int i = 0; i < ${PEOPLE}; i++) {
      vec3 who = gymPeople[i]; vec2 d = who.xy - p.xz;
      float near = dot(d, d);
      if (near > 60.) continue;
      sum.x += exp(-near * 9.) * max(0., 1. - who.z * 2.5);
      float t = dot(d, r.xz) / dot(r.xz, r.xz), y = r.y * t - who.z;
      if (t > 0.) sum.y += (1. - smoothstep(.12, .3 + t * .02, length(r.xz * t - d))) * smoothstep(-.02, .06, y) * (1. - smoothstep(1.45, 1.75, y));
    }
    return min(sum, 1.);
  }`;

/** Lines of the court as distances, so they stay sharp from every distance */
const LINES = /* glsl */`
  float seg(vec2 p, vec2 a, vec2 b) { vec2 d = b - a; return length(p - a - d * clamp(dot(p - a, d) / dot(d, d), 0., 1.)); }
  float edge(vec2 p, vec2 half_) { vec2 d = abs(p) - half_; return abs(length(max(d, 0.)) + min(max(d.x, d.y), 0.)); }
  float basketball(vec2 q) {
    vec2 p = abs(q);
    float d = edge(p, vec2(${f(COURT.x)}, ${f(COURT.z)}));
    d = min(d, seg(p, vec2(0.), vec2(0., ${f(COURT.z)})));
    d = min(d, abs(length(p) - ${f(COURT.lane)}));
    d = min(d, seg(p, vec2(${f(COURT.free)}, ${f(COURT.lane)}), vec2(${f(COURT.x)}, ${f(COURT.lane)})));
    d = min(d, seg(p, vec2(${f(COURT.free)}, 0.), vec2(${f(COURT.free)}, ${f(COURT.lane)})));
    vec2 c = p - vec2(${f(COURT.free)}, 0.);
    if (c.x < 0. || fract(atan(c.y, c.x) * 3.5) > .45) d = min(d, abs(length(c) - ${f(COURT.lane)}));
    vec2 h = p - vec2(${f(COURT.rim)}, 0.);
    d = min(d, h.x < 0. ? abs(length(h) - ${f(COURT.arc)}) : abs(p.y - ${f(COURT.arc)}) + max(0., p.x - ${f(COURT.x)}));
    float k = clamp(floor((10.67 - p.x) / .91 + .5), 0., 3.), mark = 10.67 - k * .91;
    return min(d, seg(p, vec2(mark, ${f(COURT.lane)}), vec2(mark, ${f(COURT.lane + 0.2)})));
  }
  float volleyball(vec2 q) { vec2 p = abs(q); return min(edge(p, vec2(9., 4.5)), seg(p, vec2(3., 0.), vec2(3., 4.5))); }
  float ink(float d, float w) { float a = max(fwidth(d), 1e-4); return clamp((w - d) / a + .5, 0., 1.) * min(1., 2. * w / a); }`;

export interface Parquet { color: THREE.Texture; shape: THREE.Texture }
/** Varnished maple with the lines of the court under the varnish */
export function varnished({ color, shape }: Parquet, mirror: Mirror): THREE.MeshStandardMaterial {
  const material = new THREE.MeshStandardMaterial({ map: color, color: '#ffe9cf', roughness: 0.7, vertexColors: true, envMap: mirror.soft.texture, envMapIntensity: 1.7 });
  material.onBeforeCompile = (shader) => {
    prepare(shader, mirror.ox);
    Object.assign(shader.uniforms, { gymRoom: { value: mirror.sharp.texture }, gymShape: { value: shape }, gymPeople: people });
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_pars_fragment>', `#include <map_pars_fragment>\nuniform sampler2D gymShape;\n${REFLECT}\n${LINES}\n${FEET}`)
      // Every row of the picture is pushed along by another length, so nobody sees it repeat.
      .replace('#include <map_fragment>', /* glsl */`
        vec2 tile = vec2(vHall.x / 4.1, vHall.z / 2.05), dx = dFdx(tile), dy = dFdy(tile);
        tile.x += fract(sin(floor(tile.y) * 78.233) * 43.7585);
        vec3 strip = textureGrad(gymShape, tile, dx, dy).rgb;
        diffuseColor.rgb *= textureGrad(map, tile, dx, dy).rgb * (.93 + .14 * gymNoise(vHall.xz * .37));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.42, .035, .015), .8 * ink(volleyball(vHall.xz), .025));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.006, .007, .008), .95 * ink(basketball(vHall.xz), .025));`)
      .replace('#include <opaque_fragment>', /* glsl */`
        {
          vec3 view = normalize(cameraPosition - vec3(${f(mirror.ox)}, 0., 0.) - vHall);
          // Each strip is a little hollow and leans a little, that breaks up the reflections like in the real hall.
          vec2 lean = (strip.rg - .5) * 2.;
          vec2 slow = vec2(gymNoise(vHall.xz * 1.7), gymNoise(vHall.xz * 1.7 + 31.)) - .5;
          vec3 up = normalize(vec3(lean.x * .006 + slow.x * .007, 1., lean.y * .011 + slow.y * .007));
          vec3 ray = reflect(-view, up);
          ray.y = max(ray.y, .012);
          float fresnel = .045 + .955 * pow(1. - clamp(dot(view, up), 0., 1.), 4.6);
          vec2 someone = persons(vHall, ray);
          // The store room lies outside of what the mirror knows.
          vec3 image = vHall.x < ${f(-HALL.x)} ? vec3(.3, .27, .23) : seen(vHall, ray, 7.);
          outgoingLight = mix(outgoingLight * (1. - .5 * someone.x), image * (1. - .82 * someone.y), fresnel * (.55 + .45 * strip.b));
        }
        #include <opaque_fragment>`);
  };
  material.customProgramCacheKey = () => 'gym-floor';
  return material;
}

/** Thin glass that only adds what it mirrors. `n`: the side people look at */
export function pane(mirror: Mirror, n: [number, number, number], strength: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { gymRoom: { value: mirror.sharp.texture } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `${PLACE}\nvoid main() { vHall = (modelMatrix * vec4(position, 1.)).xyz - vec3(${f(mirror.ox)}, 0., 0.); gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.); }`,
    fragmentShader: /* glsl */`${PLACE}\n${REFLECT}
      void main() {
        vec3 view = normalize(cameraPosition - vec3(${f(mirror.ox)}, 0., 0.) - vHall), n = vec3(${n.map(f).join()}), r = reflect(-view, n);
        r += step(abs(r), vec3(1e-4)) * 1e-4;
        float c = dot(view, n);
        if (c <= 0.) discard;
        gl_FragColor = vec4(seen(vHall, r, 2.) * (${f(strength)} + (1. - ${f(strength)}) * pow(1. - c, 5.)), 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}
