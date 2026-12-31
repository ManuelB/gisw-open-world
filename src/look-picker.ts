import * as THREE from 'three';
import { Avatar, LOOKS } from './avatar';
import { el, load } from './dom';
import { t } from './i18n';

/** The look from the last visit, or a random one */
export const firstLook = (): number => Number(load('look') ?? Math.floor(Math.random() * LOOKS)) % LOOKS || 0;

/** Part of the start screen where players choose what they look like. `restore` puts the size of the big picture back. */
export function lookPicker(look: number, change: (look: number) => void, renderer: () => THREE.WebGLRenderer, restore: () => void): HTMLElement {
  const face = el('canvas', { width: 180, height: 180 });
  face.style.width = face.style.height = '90px';
  const draw = () => { portrait(look, face, renderer()); restore(); };
  draw();
  return el('div', { class: 'look' }, face, el('button', { onclick: () => { look = Math.floor(Math.random() * LOOKS); change(look); draw(); } }, `🎲 ${t('newLook')}`));
}
/** Draws the avatar with the big renderer and copies the picture. */
function portrait(look: number, target: HTMLCanvasElement, renderer: THREE.WebGLRenderer): void {
  const avatar = new Avatar(look, ' '), small = new THREE.Scene(), eye = new THREE.PerspectiveCamera(30, 1, 0.1, 10), light = new THREE.DirectionalLight('#fff', 2.4);
  light.position.set(1, 2, 3);
  avatar.update(0, 0);
  small.background = new THREE.Color('#2f6470');
  small.add(avatar.group, light, new THREE.HemisphereLight('#fff', '#8a7a58', 1.8));
  eye.position.set(0.5, 1.45, 1.9);
  eye.lookAt(0, 1.22, 0);
  renderer.setPixelRatio(1);
  renderer.setSize(180, 180, false);
  renderer.render(small, eye);
  target.getContext('2d')!.drawImage(renderer.domElement, 0, 0);
  avatar.dispose();
}
