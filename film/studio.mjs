// A child of the game shows an exercise in front of a quiet wall. Runs in the browser, exercises.mjs asks for one picture after the other.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { pack } from '/src/avatar/looks.ts';
import { Motion, Rig } from '/src/avatar/motion.ts';
import { dress, fabric, wardrobe } from '/src/avatar/wardrobe.ts';
import { COLORS } from '/src/games/pictogram.ts';
import { skyImage, surface } from '/src/world/assets.ts';
import { image } from '/src/world/rooms/gym/pictures.ts';

export const FPS = 30;
const soft = (t) => t * t * t * (t * (6 * t - 15) + 10);
/** Seconds for: to the turning point, staying there, back, resting. `times`: how often until the film starts anew. */
const beat = (go, stay, back, rest, times) => ({ seconds: (go + stay + back + rest) * times, best: go + stay / 2, phase: (t) => { const all = go + stay + back + rest, u = ((t % all) + all) % all; return u < go ? soft(u / go) : u < go + stay ? 1 : u < go + stay + back ? 1 - soft((u - go - stay) / back) : 0; } });
const kid = { bag: 0, shoes: 0, extra: 0, eyes: 0 };
/** Shirts have the colour of the station. `eye`, `at`: camera and what it looks at */
const SCENES = {
  squat: { ...beat(1.3, 0.5, 1.2, 0.6, 2), look: { ...kid, skin: 2, hair: 0, hairColor: 1, top: 1, topColor: 0, low: 2, lowColor: 1 }, eye: [-4.2, 1.2, 1.9], at: [0, 0.72, 0.06] },
  jack: { ...beat(0.5, 0.25, 0.5, 0.35, 4), look: { ...kid, skin: 0, hair: 10, hairColor: 7, top: 1, topColor: 2, low: 2, lowColor: 2, eyes: 3, shoes: 1 }, eye: [-0.3, 1.2, 4.6], at: [0, 0.77, 0] },
  knee: { ...beat(0.45, 0.15, 0.45, 0.1, 6), look: { ...kid, skin: 3, hair: 12, hairColor: 6, top: 3, topColor: 4, low: 1, lowColor: 5, shoes: 4 }, eye: [-3.85, 1.2, 2.55], at: [0, 0.74, 0.06] },
  arms: { ...beat(1.2, 0.5, 1.2, 0.4, 2), look: { ...kid, skin: 5, hair: 2, hairColor: 0, top: 1, topColor: 6, low: 2, lowColor: 3, shoes: 3 }, eye: [-0.3, 1.2, 4.6], at: [0, 0.77, 0] },
};

const canvas = document.querySelector('#film'), renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setSize(canvas.width, canvas.height, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1;
const sky = new THREE.PMREMGenerator(renderer).fromEquirectangular(await skyImage('school_hall')).texture;

/** Wall, floor and mat */
async function studio(exercise) {
  const scene = new THREE.Scene(), add = (shape, material, x, y, z) => { const mesh = new THREE.Mesh(shape, material); mesh.position.set(x, y, z); mesh.receiveShadow = true; scene.add(mesh); return mesh; }, yaw = Math.atan2(SCENES[exercise].eye[0], SCENES[exercise].eye[2]), back = new THREE.Group();
  scene.environment = sky; scene.environmentIntensity = 0.55;
  const parquet = await image('parquet-color', true); parquet.repeat.set(4, 4);
  add(new THREE.PlaneGeometry(14, 14), new THREE.MeshStandardMaterial({ map: parquet, roughness: 0.55 }), 0, 0, 0).rotation.x = -Math.PI / 2;
  const mat = add(new RoundedBoxGeometry(1.7, 0.05, 1.7, 2, 0.02), new THREE.MeshStandardMaterial({ color: COLORS[exercise][0], roughness: 0.75 }), 0, -0.024, 0); mat.receiveShadow = true;
  // The wall always stands straight behind the character, wherever the camera is.
  const wood = await surface('gym/wood', [6, 0.5]); wood.roughness = 0.8;
  const wall = (h, y, material, d = 0) => { const mesh = new THREE.Mesh(new THREE.PlaneGeometry(14, h), material); mesh.position.set(0, y + h / 2, -2.3 + d); mesh.receiveShadow = true; back.add(mesh); };
  wall(6, 0, new THREE.MeshStandardMaterial({ color: '#8fb3bf', roughness: 0.95 })); wall(0.42, 0, wood, 0.02);
  back.rotation.y = yaw; scene.add(back);
  const sun = new THREE.DirectionalLight('#fff4e2', 2.6), local = new THREE.Vector3(-1.9, 4.2, 3).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
  sun.position.copy(local); sun.castShadow = true; sun.shadow.mapSize.setScalar(4096); sun.shadow.radius = 5; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
  Object.assign(sun.shadow.camera, { left: -2.5, right: 2.5, top: 2.5, bottom: -2.5, near: 0.5, far: 12 });
  scene.add(sun, new THREE.HemisphereLight('#ffffff', '#c9a27a', 0.9));
  return scene;
}

const all = await wardrobe('avatar/pupils');
all.pieces.delete('bag'); // nobody does sports with a school bag
const rig = new Rig(all);
let now = null;

/** Gets everything ready and gives the number of pictures and the best one. The first loop is not filmed: hair and eyes have to find into their rhythm. */
async function prepare(exercise) {
  const { seconds, look, eye, at } = SCENES[exercise], frames = Math.round(seconds * FPS), scene = await studio(exercise), camera = new THREE.PerspectiveCamera(21.5, 1, 0.1, 40);
  // Blinks twice in every loop, so that the end fits the beginning
  const wait = (frames / 2 - 0.5) / FPS - 0.11; Math.random = () => (wait - 1.4) / 4;
  const motion = new Motion(rig), mesh = new THREE.SkinnedMesh(dress(all, pack(look))[0], fabric());
  mesh.bindMode = THREE.DetachedBindMode;
  mesh.bind(new THREE.Skeleton(motion.bones, all.bones.map((b) => new THREE.Matrix4().makeTranslation(-b.world.x, -b.world.y, -b.world.z))), new THREE.Matrix4());
  mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.position.y = 0.001;
  scene.add(mesh);
  camera.position.set(...eye); camera.lookAt(...at);
  now = { exercise, scene, camera, motion };
  for (let i = -2 * frames; i < 0; i++) step(i);
  return { frames, best: Math.round(SCENES[exercise].best * FPS) };
}
function step(i) { now.motion.update(1 / FPS, 0, now.exercise, SCENES[now.exercise].phase(i / FPS), 0); now.motion.root.updateMatrixWorld(true); }
/** Moves on by one picture and gives it as PNG */
function shoot(i) { step(i); return look(); }
function look() { renderer.render(now.scene, now.camera); return canvas.toDataURL('image/png').slice(22); }
/** For trying out: one position, from any side */
function pose(phase, eye, at) { for (let i = 0; i < 40; i++) { now.motion.update(1 / FPS, 0, now.exercise, phase, 0); } now.motion.root.updateMatrixWorld(true); if (eye) { now.camera.position.set(...eye); now.camera.lookAt(...at); } return look(); }
Object.assign(globalThis, { prepare, shoot, pose, ready: true });
