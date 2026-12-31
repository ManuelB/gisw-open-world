import * as THREE from 'three';
import { calm, clip } from '../../../games/coach';
import { COLORS } from '../../../games/pictogram';
import type { Exercise } from '../../../games/stations';
import { signPicture } from './pictures';
import { Atlas, type Maker } from './make';

/** From this far away the film starts, a little further away it stops again */
const START = 8, STOP = 9;
/** Which of the films should run: the one that is closest. It does not change at once when two are equally far away. */
export function choose(now: number, distances: readonly number[]): number {
  const best = distances.indexOf(Math.min(...distances));
  if (now >= 0 && distances[now]! < STOP && distances[now]! < distances[best]! + 0.7) return now;
  return distances[best]! < START ? best : -1;
}

/** Side of the picture in metres */
const SIZE = 1.44, Y = 1.88;
/**
 * At every station: a screen on the pier behind the mat and a board with the pictogram next to it.
 * All still pictures are one draw call, and a single film moves to the screen that somebody stands in front of.
 */
export function screens(m: Maker, spots: readonly { x: number; z: number; exercise: Exercise; title: string }[]): (me: THREE.Vector3) => void {
  const { b } = m, z = -10.24, signs = new Atlas(1032, 1032), stills = new Atlas(1032, 1032);
  const board = new THREE.MeshStandardMaterial({ map: signs.texture, roughness: 0.6, emissiveMap: signs.texture, emissive: '#ffffff', emissiveIntensity: 0.18 });
  // A screen glows by itself, so neither the light of the hall nor its exposure changes the picture.
  const screen = new THREE.MeshBasicMaterial({ map: stills.texture, toneMapped: false, fog: false });
  for (const { x, exercise, title } of spots) {
    const [color] = COLORS[exercise];
    // Screen on two arms at the pier
    m.box('satin', SIZE + 0.08, SIZE + 0.08, 0.05, x, Y - SIZE / 2 - 0.04, z - 0.03, '#14181c', 0.02);
    for (const dx of [-0.25, 0.25]) m.box('metal', 0.08, 0.3, 0.1, x + dx, Y - 0.15, z - 0.09, '#6d757a', 0.01);
    const picture = stills.plane(512, 512, SIZE, (c) => { c.fillStyle = '#b9c8c6'; c.fillRect(0, 0, 512, 512); });
    b.mesh(picture, screen, x, Y, z, false);
    const still = new Image(), uv = picture.attributes.uv!, left = uv.getX(0) * stills.w, top = (1 - uv.getY(0)) * stills.h;
    still.onload = () => { (stills.texture.image as HTMLCanvasElement).getContext('2d')!.drawImage(still, left, top, 512, 512); stills.texture.needsUpdate = true; };
    still.src = clip(exercise).still;
    // Board on two feet, right of the mat and out of everybody's way
    const W = 1.42, H = 1.38, bx = x + 1.98, by = 1.42, bz = -10.05, turn = -0.24;
    const put = (kind: 'satin' | 'metal', w: number, h: number, d: number, dx: number, y: number, dz: number, tint: string) => m.box(kind, w, h, d, bx + dx * Math.cos(turn) + dz * Math.sin(turn), y, bz - dx * Math.sin(turn) + dz * Math.cos(turn), tint, 0.012, [0, turn, 0]);
    put('satin', W + 0.06, H + 0.06, 0.035, 0, by - H / 2 - 0.03, -0.02, color);
    for (const s of [-1, 1]) { put('metal', 0.05, by - H / 2 + 0.2, 0.03, s * 0.5, 0, -0.05, '#8d9498'); put('metal', 0.07, 0.03, 0.5, s * 0.5, 0, -0.03, '#6d757a'); }
    b.mesh(signs.plane(512, 498, W, (c) => signPicture(c, 512, 498, exercise, title)), board, bx + 0.001 * Math.sin(turn), by, bz + 0.001 * Math.cos(turn), false).rotation.y = turn;
    b.block(bx, bz, 1.4, 0.45);
  }

  const video = Object.assign(document.createElement('video'), { muted: true, loop: true, playsInline: true, preload: 'none' });
  const map = new THREE.VideoTexture(video); map.colorSpace = THREE.SRGBColorSpace;
  const front = b.mesh(new THREE.PlaneGeometry(SIZE, SIZE), new THREE.MeshBasicMaterial({ map, toneMapped: false, fog: false }), 0, Y, z + 0.004, false);
  front.userData.live = true; front.visible = false;
  let on = -1, seen = 0, tryAt = 0, watch = 0;
  const stop = () => { if (!video.paused) video.pause(); front.visible = false; };
  const start = () => {
    tryAt = performance.now() + 3000;
    video.requestVideoFrameCallback(() => { if (on >= 0 && !video.paused) { front.position.x = spots[on]!.x; front.visible = true; } });
    void video.play().catch(() => {}); // phones that save power may say no, then the still picture stays
  };
  return (me) => {
    seen = performance.now();
    // While somebody plays, the picture belongs to the panel and the computing time to the webcam.
    const next = calm() || !document.getElementById('panel')?.hidden ? -1 : choose(on, spots.map((s) => Math.hypot(s.x - me.x, s.z - me.z)));
    if (next !== on) {
      stop();
      on = next;
      if (on >= 0) { const { video: src } = clip(spots[on]!.exercise); if (video.getAttribute('src') !== src) video.src = src; start(); }
    } else if (on >= 0 && video.paused && seen > tryAt) start();
    // Nobody tells us when we leave the hall: then these pictures simply do not come any more.
    if (on >= 0 && !watch) watch = window.setInterval(() => { if (performance.now() - seen > 500) { stop(); on = -1; clearInterval(watch); watch = 0; } }, 500);
  };
}
