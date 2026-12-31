import * as THREE from 'three';
import { seeded } from '../../games/questions';
import { surface } from '../assets';
import { picture, tiled } from '../kit';

/** Everything that is built of `Mold` shares these few materials. The colours are in the corners. */
export interface Looks {
  brick: THREE.MeshStandardMaterial; concrete: THREE.MeshStandardMaterial;
  /** Paint, panels, plastic, wood */ plain: THREE.MeshStandardMaterial;
  metal: THREE.MeshStandardMaterial; glass: THREE.MeshStandardMaterial;
  /** Perforated metal of the balconies */ holes: THREE.MeshStandardMaterial;
  /** Rope and wire nets */ net: THREE.MeshStandardMaterial;
  /** Seen from both sides: sails, flags, grasses */ cloth: THREE.MeshStandardMaterial;
  /** White globes of the lamps */ lamp: THREE.MeshStandardMaterial;
  /** Dark glass on roofs, solar panels */ solar: THREE.MeshStandardMaterial;
  /** Lines and patterns that lie on the ground */ decal: THREE.MeshStandardMaterial;
  /** Light stone of the elementary school, 80 x 40 cm */ block: THREE.MeshStandardMaterial;
}
/** Colours that appear again and again on this campus */
export const TONE = {
  brick: '#ffffff', cream: '#e9e3d5', white: '#f1efe9', concrete: '#f3ebdc', soffit: '#e4dccb', frame: '#26292b', steel: '#a9aeb2', rail: '#eceeee', orange: '#d9691f', rust: '#b4511c', ochre: '#c9a05e',
  salmon: '#c98a63', grey1: '#eceeef', grey2: '#b9bec2', grey3: '#7e868c', blue: '#2457a8', green: '#3f8f4f', wood: '#a8794a', dark: '#33383b', kerb: '#e9b93a', roof: '#dfdcd3', lawn: '#7c9148',
};

export async function looks(): Promise<Looks> {
  const extra = { vertexColors: true, metalness: 0 };
  const [brick, concrete] = await Promise.all([surface('campus/brick', [1 / 2.01, 1 / 2.01], extra), surface('campus/concrete', [1 / 2.71, 1 / 2.71], extra)]);
  brick.normalScale.setScalar(1.4); brick.color.setRGB(0.8, 0.53, 0.47);
  concrete.color.setRGB(3.6, 4.05, 5.95); // makes the average of the picture white, so the colours in the corners count
  const plain = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62 });
  const metal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.55 });
  const solar = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.12, metalness: 0.35 });
  const lamp = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, emissive: '#fff6e2', emissiveIntensity: 0.35 });
  const holes = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.3, transparent: true, depthWrite: false, side: THREE.DoubleSide, map: perforated() });
  holes.userData.order = 2;
  const net = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, transparent: true, depthWrite: false, side: THREE.DoubleSide, map: mesh() });
  Object.assign(net.userData, { order: 3, noShadow: true });
  const cloth = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide });
  const decal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  decal.userData.noShadow = true;
  const [stone, rough] = blocks(), block = new THREE.MeshStandardMaterial({ vertexColors: true, map: stone, bumpMap: rough, bumpScale: 2.2, roughness: 0.95 });
  // Sails right in front of the camera become transparent, so that the player stays visible
  cloth.onBeforeCompile = (shader) => { shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\nif (1. - smoothstep(3., 6.5, length(vViewPosition)) > fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584)))) * .98) discard;'); };
  return { brick, concrete, plain, metal, glass: windows(), holes, net, cloth, lamp, solar, decal, block };
}

/** Wall of large stones with speckles, 1.6 m */
function blocks(): [THREE.Texture, THREE.Texture] {
  const paint = (high: boolean) => tiled(picture(512, 512, (c) => {
    const r = seeded(8), k = (v: number) => { const g = Math.round(v * 255); return `rgb(${g},${high ? g : Math.round(g * 0.985)},${high ? g : Math.round(g * 0.95)})`; };
    c.fillStyle = k(high ? 0.1 : 0.74); c.fillRect(0, 0, 512, 512);
    for (let row = 0; row < 4; row++) for (let i = -1; i < 3; i++) { const x = i * 256 + (row % 2) * 128, y = row * 128, v = high ? 0.7 : 0.9 + r() * 0.08; c.fillStyle = k(v); c.fillRect(x + 2.5, y + 2.5, 251, 123); }
    for (let i = 0; i < 5200; i++) { const v = r(); c.fillStyle = high ? `rgba(${v < 0.6 ? '0,0,0' : '255,255,255'},${0.1 + r() * 0.35})` : v < 0.6 ? `rgba(90,84,76,${0.12 + r() * 0.3})` : 'rgba(255,255,255,0.4)'; const s = 1 + r() * 2.4; c.fillRect(r() * 512, r() * 512, s, s); }
  }), 1 / 1.6, 1 / 1.6);
  const color = paint(false), height = paint(true);
  height.colorSpace = THREE.NoColorSpace; color.anisotropy = height.anisotropy = 8;
  return [color, height];
}

/** Metal sheet with small round holes. One picture is 20 cm. */
function perforated(): THREE.Texture {
  const texture = tiled(picture(64, 64, (c) => {
    c.fillStyle = 'rgba(255,255,255,0.93)'; c.fillRect(0, 0, 64, 64);
    c.globalCompositeOperation = 'destination-out';
    for (const [x, y] of [[8, 8], [24, 8], [40, 8], [56, 8], [16, 24], [32, 24], [48, 24], [0, 24], [64, 24], [8, 40], [24, 40], [40, 40], [56, 40], [16, 56], [32, 56], [48, 56], [0, 56], [64, 56]] as const) { c.beginPath(); c.arc(x, y, 4.9, 0, 7); c.fill(); }
  }), 5, 5);
  texture.anisotropy = 8;
  return texture;
}
/** Wire mesh, 5 cm wide */
function mesh(): THREE.Texture {
  const texture = tiled(picture(64, 64, (c) => { c.strokeStyle = '#fff'; c.lineWidth = 5; for (const s of [0, 32, 64]) { c.beginPath(); c.moveTo(s - 64, -1); c.lineTo(s + 1, 64); c.moveTo(s + 64, -1); c.lineTo(s - 1, 64); c.stroke(); } }), 7, 7);
  texture.anisotropy = 8;
  return texture;
}

/**
 * Glass with rooms behind it: for every pixel the shader looks where the line of sight hits the walls of a room 3.3 m high,
 * so desks, lamps and blinds move correctly when players walk past. No room has to be built.
 */
function windows(): THREE.MeshStandardMaterial {
  const glass = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.04, metalness: 0 });
  glass.defines = { ...glass.defines, USE_UV: '' };
  glass.userData.noShadow = true;
  const rooms = { value: interior() };
  glass.onBeforeCompile = (shader) => {
    shader.uniforms.rooms = rooms;
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vEye; varying vec3 vSide; varying vec3 vOut;').replace('#include <fog_vertex>', '#include <fog_vertex>\nvec4 onGlass = modelMatrix * vec4(position, 1.); vEye = onGlass.xyz - cameraPosition; vOut = normalize(mat3(modelMatrix) * normal); vSide = normalize(cross(vec3(0., 1., 0.), vOut) + vec3(1e-5, 0., 0.));');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
      uniform sampler2D rooms; varying vec3 vEye; varying vec3 vSide; varying vec3 vOut;
      float dice(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
      vec3 room(vec2 at, vec3 ray) {
        const vec3 SIZE = vec3(5.6, 3.3, 5.); vec2 cell = floor(at / SIZE.xy); vec3 from = vec3(at - cell * SIZE.xy, 0.);
        vec3 inv = 1. / (ray + vec3(1e-5)), hit3 = (step(vec3(0.), ray) * SIZE - from) * inv; float s = min(min(hit3.x, hit3.y), hit3.z); vec3 p = from + ray * s, q = p / SIZE;
        float d = dice(cell), lit = step(.35, d); vec3 wall = mix(vec3(.5, .46, .38), mix(vec3(.55, .42, .26), vec3(.36, .45, .48), step(.7, d)), step(.45, d)), c;
        if (s == hit3.z) c = texture2D(rooms, vec2((q.x + floor(d * 4.)) * .25, q.y)).rgb * .9;
        else if (s == hit3.x) c = wall * (.55 + .45 * q.y) * mix(1., .6, step(.9, p.y) * step(p.y, 2.) * step(fract(p.z * .7), .7) * .6);
        else if (ray.y > 0.) { vec2 l = abs(fract(vec2(p.x / 1.86, p.z / 2.5)) - .5); c = vec3(.5) + lit * 2.4 * step(l.x, .12) * step(l.y, .36); }
        else c = vec3(.23, .19, .15) * (.7 + .3 * step(.5, fract(p.z * .8)));
        float depth = exp(-p.z * .16); c *= mix(.24, .62, lit) * (.35 + depth);
        // Some blinds are half closed
        float blind = 3.3 - max(0., dice(cell + 7.) - .45) * 2.6; if (from.y > blind) c = mix(c, vec3(.62, .6, .55) * (.7 + .3 * step(.35, fract(from.y * 14.))), .85);
        return c;
      }`)
      .replace('#include <map_fragment>', 'vec3 look = normalize(vEye), ray = vec3(dot(look, vSide), look.y, max(.02, -dot(look, vOut)));')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = room(vUv, ray) * diffuseColor.rgb * (.35 + .65 * ray.z);')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.diffuseColor = material.diffuseContribution = vec3(0.); material.specularColor = material.specularColorBlended = vec3(.13, .15, .16);');
  };
  return glass;
}
/** Back walls of four rooms: a blackboard, shelves, a colourful pinboard, a door */
function interior(): THREE.Texture {
  const r = seeded(5), W = 256, H = 150, texture = tiled(picture(W * 4, H, (c) => {
    const box = (color: string, x: number, y: number, w: number, h: number) => { c.fillStyle = color; c.fillRect(x, y, w, h); };
    const bright = ['#c8543a', '#e3a93c', '#4a83b5', '#5f9a57', '#e8e2d2', '#8a5a9c'];
    ['#b9ab8e', '#a89c84', '#c4b89c', '#9fa9a6'].forEach((wall, i) => {
      const x = i * W; box(wall, x, 0, W, H);
      for (let k = 0; k < 6; k++) box(['#5d4a36', '#38444d'][k % 2]!, x + 14 + k * 41, 112, 30, 4), box('#2a2a2a', x + 17 + k * 41, 116, 2, 24), box('#2a2a2a', x + 40 + k * 41, 116, 2, 24);
      if (i === 0) { box('#e9e9e4', x + 40, 38, 150, 56); box('#2f5a48', x + 44, 41, 92, 50); box('#f7f7f4', x + 140, 41, 46, 50); }
      if (i === 1) for (let row = 0; row < 3; row++) { box('#6d5136', x + 20, 40 + row * 24, 214, 24); for (let k = 0; k < 40; k++) box(bright[Math.floor(r() * 6)]!, x + 24 + k * 5.2, 45 + row * 24 + r() * 5, 4, 15); }
      if (i === 2) for (let k = 0; k < 18; k++) box(bright[Math.floor(r() * 6)]!, x + 20 + (k % 9) * 24, 30 + Math.floor(k / 9) * 32 + r() * 5, 18, 24);
      if (i === 3) { box('#c9691f', x + 30, 50, 44, 92); box('#d8d2c2', x + 110, 36, 100, 50); box('#4a83b5', x + 116, 42, 40, 38); }
    });
  }));
  texture.wrapT = THREE.ClampToEdgeWrapping;
  return texture;
}
