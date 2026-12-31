import * as THREE from 'three';
import type { Place } from './watch';

/** Small round ▶ signs over everything with a video: one draw call for a whole place, far away ones fade out, close ones do not grow. */
export class Signs {
  readonly points: THREE.Points;
  private readonly material: THREE.ShaderMaterial;
  constructor(readonly places: readonly Place[], ox: number, far: number) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(places.flatMap((p) => [p.x - ox, p.y + p.thing.h, p.z]), 3));
    geometry.setAttribute('n', new THREE.Float32BufferAttribute(places.map((_, i) => i), 1));
    this.material = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { size: { value: 0 }, limit: { value: 0 }, far: { value: far }, chosen: { value: -1 } },
      vertexShader: `attribute float n; uniform float size, limit, far, chosen; varying float seen, on;
        void main() { vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; vec4 front = projectionMatrix * (p + vec4(0., 0., .5, 0.)); if (front.w > .1) gl_Position.z = front.z / front.w * gl_Position.w; // not hidden by the trunk it hangs on
          on = step(abs(n - chosen), .5);
          seen = 1. - smoothstep(far * .7, far, -p.z); gl_PointSize = seen > 0. ? min(size / -p.z, limit) * (1. + on * .35) : 0.; }`,
      fragmentShader: `varying float seen, on;
        void main() { vec2 p = (gl_PointCoord - .5) * 2.; float d = length(p), w = fwidth(d); if (d > 1.) discard;
          vec2 q = vec2(p.x + .1, abs(p.y)); float play = max(-q.x - .22, q.x * .52 + q.y * .854 - .3); // a triangle that looks to the right
          vec3 c = mix(vec3(.013, .065, .083), vec3(.92, .88, .78), max(smoothstep(w, -w, play), smoothstep(.8 - w, .8 + w, d)));
          if (on > .5) c = mix(vec3(1., .58, .03), vec3(.01, .02, .026), smoothstep(w, -w, play));
          gl_FragColor = vec4(c, (.92 * seen) * smoothstep(1., 1. - w * 1.5, d));
          #include <colorspace_fragment>
        }`,
    });
    this.points = new THREE.Points(geometry, this.material);
    this.points.frustumCulled = false; this.points.renderOrder = 5;
  }
  /** `height`: of the picture in pixels of the device */
  update(active: Place | null, height: number, fov: number): void {
    const u = this.material.uniforms;
    u.chosen!.value = active ? this.places.indexOf(active) : -1;
    u.size!.value = (0.34 * height) / (2 * Math.tan((fov * Math.PI) / 360)); u.limit!.value = height * 0.055;
  }
}
