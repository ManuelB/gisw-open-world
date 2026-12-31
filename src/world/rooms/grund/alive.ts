import * as THREE from 'three';
import { picture } from '../../kit';
import { shuffler, type Room } from './room';
import { H, SUN, X } from './shell';

type Update = (seconds: number) => void;

/** Station clock with the real time. Its rim and face hang at (x, y, z) and look south. */
export function clock(b: Room, x: number, y: number, z: number): Update {
  const group = new THREE.Group(); group.position.set(x, y, z); group.userData.live = true; b.group.add(group);
  const face = picture(256, 256, (c) => {
    c.fillStyle = '#fbfaf6'; c.fillRect(0, 0, 256, 256); c.translate(128, 128); c.fillStyle = '#1b1d21';
    for (let i = 0; i < 60; i++) { c.save(); c.rotate((i * Math.PI) / 30); if (i % 5) c.fillRect(-1.2, -120, 2.4, 9); else c.fillRect(-3.4, -120, 6.8, 22); c.restore(); }
    c.font = '700 34px Andika, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; for (let i = 1; i <= 12; i++) { const a = (i * Math.PI) / 6; c.fillText(String(i), Math.sin(a) * 77, -Math.cos(a) * 77 + 3); }
  });
  const add = (geometry: THREE.BufferGeometry, material: THREE.Material, at: number) => { const mesh = new THREE.Mesh(geometry, material); mesh.position.z = at; group.add(mesh); return mesh; };
  add(new THREE.CircleGeometry(0.245, 40), new THREE.MeshStandardMaterial({ map: face, roughness: 0.5 }), 0.034);
  add(new THREE.LatheGeometry([[0.243, 0.03], [0.25, 0.055], [0.268, 0.05], [0.275, 0.02], [0.272, 0]].map(([r, h]) => new THREE.Vector2(r, h)), 40).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#2a2e33', roughness: 0.35, side: THREE.DoubleSide }), 0);
  const hand = (w: number, l: number, back: number, color: string, at: number) => add(new THREE.BoxGeometry(w, l + back, 0.003).translate(0, (l - back) / 2, 0), new THREE.MeshStandardMaterial({ color, roughness: 0.5 }), at);
  const hour = hand(0.017, 0.13, 0.03, '#17191c', 0.04), minute = hand(0.012, 0.195, 0.035, '#17191c', 0.044), second = hand(0.005, 0.2, 0.05, '#d02a20', 0.048);
  return () => {
    const now = new Date(), s = now.getSeconds(), m = now.getMinutes() + s / 60;
    second.rotation.z = (-s * Math.PI) / 30; minute.rotation.z = (-m * Math.PI) / 30; hour.rotation.z = -((now.getHours() % 12) + m / 60) * (Math.PI / 6);
  };
}

/** Sun and planets on strings below the ceiling, going round slowly */
export function planets(b: Room, x: number, y: number, z: number): Update {
  const list: [orbit: number, size: number, color: string, speed: number, drop: number][] = [[0, 0.2, '#ffb81c', 0, 0], [0.36, 0.05, '#a89a8c', 0.5, 0.02], [0.55, 0.075, '#e2b469', 0.36, -0.06], [0.78, 0.08, '#2f78c8', 0.28, 0.05], [1.0, 0.062, '#c8502c', 0.22, -0.03], [1.3, 0.15, '#d8a878', 0.15, 0.03], [1.62, 0.125, '#e6cd8e', 0.11, -0.05], [1.9, 0.095, '#8fd0dc', 0.08, 0.04], [2.12, 0.09, '#3a5fc8', 0.06, -0.02]];
  const balls = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshStandardMaterial({ roughness: 0.55 }), list.length);
  const cords = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.0022, 0.0022, 1, 4).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color: '#8a8880' }), list.length);
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.35, 2.1, 36), new THREE.MeshStandardMaterial({ color: '#cbb27a', side: THREE.DoubleSide, roughness: 0.7 }));
  list.forEach(([, , color], i) => balls.setColorAt(i, new THREE.Color(color)));
  balls.frustumCulled = cords.frustumCulled = false; ring.scale.setScalar(0.125);
  b.group.add(balls, cords, ring); ring.userData.live = true;
  const matrix = new THREE.Matrix4(), at = new THREE.Vector3(), still = new THREE.Quaternion(), size = new THREE.Vector3();
  return (seconds) => {
    list.forEach(([orbit, s, , speed, drop], i) => {
      const a = seconds * speed * 0.5 + i * 2.1; at.set(x + Math.sin(a) * orbit, y + drop, z + Math.cos(a) * orbit);
      balls.setMatrixAt(i, matrix.compose(at, still, size.setScalar(s))); cords.setMatrixAt(i, matrix.compose(at, still, size.set(1, H + 0.3 - at.y, 1)));
      if (i === 6) { ring.position.copy(at); ring.rotation.set(-1.2, 0.35, 0); }
    });
    balls.instanceMatrix.needsUpdate = cords.instanceMatrix.needsUpdate = true;
  };
}

/** Specks of dust that glow where the sun comes in */
export function dust(b: Room): Update {
  const r = shuffler(6), count = 130, position = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) { const deep = r() * 4, side = -6 + r() * 12; position.set([X - 0.4 - deep, Math.max(0.2, 3.3 * r() - deep * (SUN[1] / SUN[0]) * 0.4), side - deep * (SUN[2] / SUN[0])], i * 3); }
  const geometry = new THREE.BufferGeometry(); geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
  const speck = picture(32, 32, (c) => { const g = c.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, '#fff'); g.addColorStop(0.4, '#777'); g.addColorStop(1, '#000'); c.fillStyle = g; c.fillRect(0, 0, 32, 32); });
  const points = new THREE.Points(geometry, new THREE.PointsMaterial({ color: '#fff3d0', map: speck, size: 0.02, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending }));
  points.frustumCulled = false; b.group.add(points);
  return (seconds) => { points.position.set(Math.sin(seconds * 0.11) * 0.3, Math.sin(seconds * 0.17) * 0.14, Math.sin(seconds * 0.07) * 0.45); };
}
