import * as THREE from 'three';

const NOISE = `
  float dice(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(dice(i), dice(i + vec2(1, 0)), f.x), mix(dice(i + vec2(0, 1)), dice(i + 1.), f.x), f.y); }
  float cloud(vec2 p) { float v = 0., a = .5; for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + vec2(17.3, 9.1); a *= .5; } return v; }`;
/** Clear autumn sky with a few clouds that move. Always around the camera. */
export function sky(sun: THREE.Vector3, clock: { value: number }): THREE.Mesh {
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { sun: { value: sun.clone().normalize() }, clock },
    vertexShader: 'varying vec3 vWay; void main() { vWay = position; vec4 p = projectionMatrix * viewMatrix * vec4(position * 300. + cameraPosition, 1.); gl_Position = p.xyww; }',
    fragmentShader: `uniform vec3 sun; uniform float clock; varying vec3 vWay; ${NOISE}
      void main() {
        vec3 way = normalize(vWay); float up = max(way.y, 0.), near = max(dot(way, sun), 0.);
        vec3 c = mix(vec3(.5, .7, .93), vec3(.07, .22, .62), pow(clamp(up * 1.25, 0., 1.), .5));
        c += vec3(1., .86, .6) * (pow(near, 900.) * 9. + pow(near, 60.) * .22 + pow(near, 8.) * .09);
        c = mix(c, vec3(.74, .82, .88), exp(-up * 16.) * .7);
        if (way.y > .015) {
          vec2 p = way.xz / (way.y + .16); vec2 wind = vec2(clock * .006, clock * .0025);
          float veil = smoothstep(.5, .95, cloud(vec2(p.x * .55 + p.y * .3, p.y * 2.1 - p.x * .4) + wind * 1.6)), body = cloud(p * 1.25 + wind), d = smoothstep(.56, .74, body), fade = smoothstep(.015, .16, way.y);
          float light = clamp(.62 + (body - cloud(p * 1.25 + wind + sun.xz * .09)) * 3.4, .5, 1.12);
          c = mix(c, vec3(1.), veil * .3 * fade); c = mix(c, vec3(.96, .97, 1.) * light + vec3(.35, .3, .2) * pow(near, 6.), d * .9 * fade);
        }
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), material);
  mesh.frustumCulled = false; mesh.renderOrder = 10; /* last, so that hidden parts cost nothing */ mesh.matrixAutoUpdate = false;
  return mesh;
}
