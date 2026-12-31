// A small sculpting kit: shapes are functions that give the distance to their surface (negative inside).
// They melt into each other, are turned into triangles once by build.mjs, and only the triangles are loaded by the game.
import { MeshoptSimplifier } from 'meshoptimizer';

const { sqrt, abs, min, max, sign, sin, cos, PI } = Math;
export const clamp = (v, lo = 0, hi = 1) => min(hi, max(lo, v));
export const mix = (a, b, t) => a + (b - a) * t;
/** 0 at a, 1 at b, soft in between */
export const ramp = (v, a, b) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = (a) => { const l = sqrt(dot(a, a)) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

// ---------------------------------------------------------------- Shapes
export const ball = (cx, cy, cz, r) => (x, y, z) => sqrt((x - cx) ** 2 + (y - cy) ** 2 + (z - cz) ** 2) - r;
export const egg = ([cx, cy, cz], [rx, ry, rz]) => (x, y, z) => {
  const a = (x - cx) / rx, b = (y - cy) / ry, c = (z - cz) / rz, k = sqrt(a * a + b * b + c * c);
  if (k < 1e-6) return -min(rx, ry, rz);
  return (k * (k - 1)) / sqrt((a / rx) ** 2 + (b / ry) ** 2 + (c / rz) ** 2);
};
/** From a to b, with different radii at the ends */
export function cone(a, b, r1, r2 = r1) {
  const [ax, ay, az] = a, bx = b[0] - ax, by = b[1] - ay, bz = b[2] - az, l2 = bx * bx + by * by + bz * bz, rr = r1 - r2, a2 = l2 - rr * rr, il2 = 1 / l2;
  return (x, y, z) => {
    const px = x - ax, py = y - ay, pz = z - az, h = px * bx + py * by + pz * bz, g = h - l2;
    const x2 = (px * l2 - bx * h) ** 2 + (py * l2 - by * h) ** 2 + (pz * l2 - bz * h) ** 2, y2 = h * h * l2, z2 = g * g * l2, k = sign(rr) * rr * rr * x2;
    if (sign(g) * a2 * z2 > k) return sqrt(x2 + z2) * il2 - r2;
    if (sign(h) * a2 * y2 < k) return sqrt(x2 + y2) * il2 - r1;
    return (sqrt(x2 * a2 * il2) + h * rr) * il2 - r1;
  };
}
export const block = ([cx, cy, cz], [hx, hy, hz], r) => (x, y, z) => {
  const a = abs(x - cx) - hx + r, b = abs(y - cy) - hy + r, c = abs(z - cz) - hz + r;
  return sqrt(max(a, 0) ** 2 + max(b, 0) ** 2 + max(c, 0) ** 2) + min(max(a, b, c), 0) - r;
};
/** Upright cushion: `round` is the radius of the corners seen from above, `edge` the one at the top and the bottom */
export const cushion = ([cx, cy, cz], [hx, hy, hz], round, edge) => (x, y, z) => {
  const a = abs(x - cx) - hx + round, c = abs(z - cz) - hz + round, r = sqrt(max(a, 0) ** 2 + max(c, 0) ** 2) + min(max(a, c), 0) - round + edge, b = abs(y - cy) - hy + edge;
  return sqrt(max(r, 0) ** 2 + max(b, 0) ** 2) + min(max(r, b), 0) - edge;
};
/** Ring in the plane across `axis`, squeezed by `flat` = [rx, rz] */
export const ring = ([cx, cy, cz], R, r) => (x, y, z) => { const q = sqrt((x - cx) ** 2 + (z - cz) ** 2) - R; return sqrt(q * q + (y - cy) ** 2) - r; };

export function curve(points, n) {
  const out = [], last = points.length - 1, at = (i) => points[clamp(i, 0, last)];
  for (let i = 0; i <= n; i++) {
    const s = (i / n) * last, k = min(last - 1, Math.floor(s)), t = s - k, [p0, p1, p2, p3] = [at(k - 1), at(k), at(k + 1), at(k + 2)];
    out.push(p1.map((_, c) => 0.5 * (2 * p1[c] + (p2[c] - p0[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t * t + (3 * p1[c] - p0[c] - 3 * p2[c] + p3[c]) * t ** 3)));
  }
  return out;
}
/** A lock of hair, a strap, a rope: along the points, `width(t)` across, `thick(t)` along `up(t, point)` */
export function lock(points, width, thick, up, n = 10) {
  const path = curve(points, n), w = path.map((_, i) => width(i / n)), h = path.map((_, i) => thick(i / n));
  const frames = path.map((p, i) => {
    const along = unit(add(path[min(n, i + 1)], path[max(0, i - 1)], -1)), u0 = up(i / n, p), u = unit(add(u0, along, -dot(u0, along)));
    return { along, u };
  });
  const mid = [0, 1, 2].map((c) => (min(...path.map((p) => p[c])) + max(...path.map((p) => p[c]))) / 2), reach = max(...path.map((p) => sqrt(dot(add(p, mid, -1), add(p, mid, -1))))) + max(...w, ...h);
  return (x, y, z) => {
    const far = sqrt((x - mid[0]) ** 2 + (y - mid[1]) ** 2 + (z - mid[2]) ** 2) - reach;
    if (far > 0.06) return far;
    let best = Infinity, bi = 0, bt = 0;
    for (let i = 0; i < n; i++) {
      const a = path[i], b = path[i + 1], ex = b[0] - a[0], ey = b[1] - a[1], ez = b[2] - a[2], t = clamp(((x - a[0]) * ex + (y - a[1]) * ey + (z - a[2]) * ez) / (ex * ex + ey * ey + ez * ez));
      const d = (x - a[0] - ex * t) ** 2 + (y - a[1] - ey * t) ** 2 + (z - a[2] - ez * t) ** 2;
      if (d < best) { best = d; bi = i; bt = t; }
    }
    const a = path[bi], b = path[bi + 1], fa = frames[bi], fb = frames[bi + 1], W = mix(w[bi], w[bi + 1], bt), H = mix(h[bi], h[bi + 1], bt);
    const v = [x - mix(a[0], b[0], bt), y - mix(a[1], b[1], bt), z - mix(a[2], b[2], bt)], u = unit([mix(fa.u[0], fb.u[0], bt), mix(fa.u[1], fb.u[1], bt), mix(fa.u[2], fb.u[2], bt)]);
    const vu = dot(v, u), rest = sqrt(max(0, dot(v, v) - vu * vu)), k = sqrt((vu / H) ** 2 + (rest / W) ** 2);
    if (k < 1e-6) return -min(W, H);
    return (k * (k - 1)) / sqrt((vu / (H * H)) ** 2 + (rest / (W * W)) ** 2);
  };
}

// ---------------------------------------------------------------- Putting shapes together
export const either = (...f) => (x, y, z) => { let d = Infinity; for (const g of f) d = min(d, g(x, y, z)); return d; };
const melt2 = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25; };
/** Union with a soft seam of size k */
export const melt = (k, ...f) => (x, y, z) => { let d = f[0](x, y, z); for (let i = 1; i < f.length; i++) d = melt2(d, f[i](x, y, z), k); return d; };
/** a without b */
export const carve = (k, a, b) => (x, y, z) => -melt2(-a(x, y, z), b(x, y, z), k);
/** Only where both are */
export const common = (k, a, b) => (x, y, z) => -melt2(-a(x, y, z), -b(x, y, z), k);
export const grow = (f, r) => (x, y, z) => f(x, y, z) - r;
export const warp = (f, by) => (x, y, z) => f(x, y, z) + by(x, y, z);
/** Both sides at once */
export const twin = (f) => (x, y, z) => f(abs(x), y, z);
/** Keeps what is above (side = 1) or below (-1) of a plane through p with normal n */
export const half = (p, n) => { const u = unit(n), o = dot(u, p); return (x, y, z) => o - (x * u[0] + y * u[1] + z * u[2]); };
/** Turned around p by Euler angles (x, then y, then z) */
export function turned(f, [px, py, pz], rx = 0, ry = 0, rz = 0) {
  const [a, b, c, d, e, g] = [cos(rx), sin(rx), cos(ry), sin(ry), cos(rz), sin(rz)];
  return (x, y, z) => {
    let X = x - px, Y = y - py, Z = z - pz, t;
    t = X * e + Y * g; Y = -X * g + Y * e; X = t;
    t = X * c - Z * d; Z = X * d + Z * c; X = t;
    t = Y * a + Z * b; Z = -Y * b + Z * a; Y = t;
    return f(X + px, Y + py, Z + pz);
  };
}
export const slope = (f, p, e = 0.0008) => unit([f(p[0] + e, p[1], p[2]) - f(p[0] - e, p[1], p[2]), f(p[0], p[1] + e, p[2]) - f(p[0], p[1] - e, p[2]), f(p[0], p[1], p[2] + e) - f(p[0], p[1], p[2] - e)]);
/** Moves a point onto the surface */
export function onto(f, p, rounds = 4, step = 0.012) {
  for (let i = 0; i < rounds; i++) { const d = f(...p); if (abs(d) < 1e-5) break; p = add(p, slope(f, p), -clamp(d, -step, step)); }
  return p;
}
/** First hit of a ray */
export function hit(f, from, dir, reach = 0.6) {
  let t = 0;
  for (let i = 0; i < 200 && t < reach; i++) { const p = add(from, dir, t), d = f(...p); if (d < 1e-5) return p; t += max(d * 0.8, 2e-5); }
  return null;
}

// ---------------------------------------------------------------- Triangles
/** Surface nets on a grid; empty blocks are skipped */
export function mesh(f, [[x0, y0, z0], [x1, y1, z1]], cell) {
  const nx = Math.ceil((x1 - x0) / cell) + 1, ny = Math.ceil((y1 - y0) / cell) + 1, nz = Math.ceil((z1 - z0) / cell) + 1, B = 8, v = new Float32Array(nx * ny * nz);
  const at = (i, j, k) => i + nx * (j + ny * k), reach = B * cell * 0.87 * 1.7;
  for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) {
    const c = f(x0 + (i + B / 2) * cell, y0 + (j + B / 2) * cell, z0 + (k + B / 2) * cell), skip = abs(c) > reach;
    for (let w = k; w < min(nz, k + B); w++) for (let q = j; q < min(ny, j + B); q++) for (let u = i; u < min(nx, i + B); u++) v[at(u, q, w)] = skip ? c : f(x0 + u * cell, y0 + q * cell, z0 + w * cell);
  }
  const ids = new Int32Array(nx * ny * nz).fill(-1), points = [], index = [];
  const corners = [0, 1, 2, 3, 4, 5, 6, 7].map((c) => [c & 1, (c >> 1) & 1, c >> 2]), edges = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const c = corners.map(([a, b, d]) => v[at(i + a, j + b, k + d)]);
    if (c.every((d) => d > 0) || c.every((d) => d <= 0)) continue;
    let n = 0; const s = [0, 0, 0];
    for (const [a, b] of edges) if (c[a] > 0 !== c[b] > 0) { const t = c[a] / (c[a] - c[b]); n++; for (let q = 0; q < 3; q++) s[q] += mix(corners[a][q], corners[b][q], t); }
    ids[at(i, j, k)] = points.length;
    points.push([x0 + (i + s[0] / n) * cell, y0 + (j + s[1] / n) * cell, z0 + (k + s[2] / n) * cell]);
  }
  const quad = (a, b, c, d, flip) => { if (min(a, b, c, d) < 0) return; const l = (p, q) => dot(add(points[p], points[q], -1), add(points[p], points[q], -1)); const t = l(a, c) < l(b, d) ? [a, b, c, a, c, d] : [b, c, d, b, d, a]; index.push(...(flip ? t.reverse() : t)); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = v[at(i, j, k)] > 0;
    if (s !== v[at(i + 1, j, k)] > 0) quad(ids[at(i, j - 1, k - 1)], ids[at(i, j, k - 1)], ids[at(i, j, k)], ids[at(i, j - 1, k)], s);
    if (s !== v[at(i, j + 1, k)] > 0) quad(ids[at(i - 1, j, k - 1)], ids[at(i - 1, j, k)], ids[at(i, j, k)], ids[at(i, j, k - 1)], s);
    if (s !== v[at(i, j, k + 1)] > 0) quad(ids[at(i - 1, j - 1, k)], ids[at(i, j - 1, k)], ids[at(i, j, k)], ids[at(i - 1, j, k)], s);
  }
  return { points: points.map((p) => onto(f, p, 3, cell * 0.6)), index };
}
/** Fewer triangles, then everything back onto the true surface with its true normals */
export function sculpt(f, box, cell, tris, error = 0.004, keep = 0.5) {
  const fine = mesh(f, box, cell), positions = new Float32Array(fine.points.flat()), normals = new Float32Array(fine.points.flatMap((p) => slope(f, p, 0.002)));
  if (!fine.index.length) throw new Error('empty shape');
  const [less] = MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(fine.index), positions, 3, normals, 3, [keep, keep, keep], null, min(fine.index.length, tris * 3), error, []);
  const ids = new Map(), points = [], index = [];
  for (const i of less) { if (!ids.has(i)) { ids.set(i, points.length); points.push(fine.points[i]); } index.push(ids.get(i)); }
  return { points, normals: points.map((p) => slope(f, p, 0.002)), index };
}
export const mirror = (m) => ({ points: m.points.map(([x, y, z]) => [-x, y, z]), normals: m.normals.map(([x, y, z]) => [-x, y, z]), index: m.index.map((_, i) => m.index[i - (i % 3) + (2 - (i % 3))]), uvs: m.uvs });

/** Thin sheet that hugs a surface, for eyes, mouths and prints. `uv(s, t)`: from 0…1 across and up to the place in the picture. */
export function sheet(f, center, out, w, h, lift, uv, n = 10, m = 10, up = [0, 1, 0]) {
  const o = unit(out), side = unit(cross(up, o)), top = cross(o, side), points = [], normals = [], uvs = [], index = [];
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) {
    const s = i / n, t = j / m, from = add(add(add(center, side, (s - 0.5) * w), top, (t - 0.5) * h), o, 0.12), p = hit(f, from, o.map((c) => -c)) ?? add(from, o, -0.12), nn = slope(f, p, 0.004);
    points.push(add(p, nn, lift)); normals.push(nn); uvs.push(uv(s, t));
    if (i < n && j < m) { const a = j * (n + 1) + i; index.push(a, a + 1, a + n + 2, a, a + n + 2, a + n + 1); }
  }
  return { points, normals, uvs, index };
}

/** Soft shadow in corners: 1 = open, 0 = closed in. `around` is everything that may cast it. */
export function shade(around, p, n, reach = 0.09) {
  const a = unit(abs(n[1]) < 0.9 ? cross(n, [0, 1, 0]) : cross(n, [1, 0, 0])), b = cross(n, a);
  let sum = 0, all = 0;
  for (let i = 0; i < 17; i++) {
    const tilt = i ? (i % 2 ? 0.55 : 0.95) : 0, turn = (i * PI * 2) / 8, dir = add(add([n[0] * cos(tilt), n[1] * cos(tilt), n[2] * cos(tilt)], a, sin(tilt) * cos(turn)), b, sin(tilt) * sin(turn));
    for (const h of [0.25, 0.6, 1]) { const l = h * reach, d = around(...add(p, dir, l)), w = cos(tilt) / (0.6 + h); sum += w * clamp(d / (l * cos(tilt) * 0.9)); all += w; }
  }
  return sum / all;
}
