import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import type { Builder } from './kit';

/** Files made by scripts/assets.mjs: public/assets/<zone>/<name>.glb, <name>-color.webp and so on */
const url = (path: string) => `${import.meta.env.BASE_URL}assets/${path}`;
const gltf = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), images = new THREE.TextureLoader();
export interface Model { scene: THREE.Group; animations: THREE.AnimationClip[] }

const models = new Map<string, Promise<Model>>();
/** Loads a model once. Never change the result, use `place` or `scatter`. */
export function model(path: string): Promise<Model> {
  let entry = models.get(path);
  if (!entry) {
    entry = gltf.loadAsync(url(`${path}.glb`)).then(({ scene, animations }) => {
      scene.updateMatrixWorld(true);
      scene.traverse((o) => { if (o instanceof THREE.Mesh) o.castShadow = o.receiveShadow = true; });
      return { scene, animations };
    });
    models.set(path, entry);
    entry.catch(() => models.delete(path)); // the next visit tries again
  }
  return entry;
}

/** One copy of a model. `size` is a factor. Several copies of the same thing are cheaper with `scatter`. */
export function place(b: Builder, { scene }: Model, x: number, y: number, z: number, yaw = 0, size = 1): THREE.Object3D {
  const copy = scene.clone();
  copy.position.set(x, y, z);
  copy.rotation.y = yaw;
  copy.scale.multiplyScalar(size);
  b.group.add(copy);
  return copy;
}

export interface At { x: number; y?: number; z: number; yaw?: number; size?: number; tilt?: number }
/** Many copies of a model with one draw call for each of its materials */
export function scatter(b: Builder, { scene }: Model, list: At[], tint?: (i: number) => THREE.ColorRepresentation): THREE.InstancedMesh[] {
  const copy = new THREE.Matrix4(), matrix = new THREE.Matrix4(), turn = new THREE.Euler(0, 0, 0, 'YXZ'), q = new THREE.Quaternion(), color = new THREE.Color(), made: THREE.InstancedMesh[] = [];
  scene.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const mesh = new THREE.InstancedMesh(o.geometry, o.material, list.length);
    list.forEach((at, i) => {
      copy.compose(new THREE.Vector3(at.x, at.y ?? 0, at.z), q.setFromEuler(turn.set(at.tilt ?? 0, at.yaw ?? 0, 0)), new THREE.Vector3().setScalar(at.size ?? 1));
      mesh.setMatrixAt(i, matrix.multiplyMatrices(copy, o.matrixWorld));
      if (tint) mesh.setColorAt(i, color.set(tint(i)));
    });
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.computeBoundingSphere();
    b.group.add(mesh);
    made.push(mesh);
  });
  return made;
}

async function image(path: string, repeat: [number, number], color: boolean): Promise<THREE.Texture> {
  const texture = await images.loadAsync(url(`${path}.webp`));
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(...repeat);
  texture.anisotropy = 8;
  if (color) texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
/** Material with real surface structure. `repeat`: how often the picture fits onto the surface, that is metres / size of the picture. */
export async function surface(path: string, repeat: [number, number], extra: THREE.MeshStandardMaterialParameters = {}): Promise<THREE.MeshStandardMaterial> {
  const [map, normalMap, arm] = await Promise.all([image(`${path}-color`, repeat, true), image(`${path}-normal`, repeat, false), image(`${path}-arm`, repeat, false)]);
  return new THREE.MeshStandardMaterial({ map, normalMap, roughnessMap: arm, metalnessMap: arm, aoMap: arm, metalness: 1, ...extra });
}

const skies = new Map<string, Promise<THREE.DataTexture>>();
export function skyImage(name: string): Promise<THREE.DataTexture> {
  let entry = skies.get(name);
  if (!entry) {
    skies.set(name, (entry = new HDRLoader().loadAsync(url(`env/${name}.hdr`)).then((texture) => Object.assign(texture, { mapping: THREE.EquirectangularReflectionMapping }))));
    entry.catch(() => skies.delete(name));
  }
  return entry;
}
