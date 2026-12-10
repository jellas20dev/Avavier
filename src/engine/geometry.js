// ============================================================
//  GEOMETRY — low-poly shapes as plain triangle lists (flat shaded).
//  Shapes match the old Three.js ones (same sizes, segments and angles),
//  so the village keeps its look. A Geo is edited in place, like Three's
//  geometries: box(1, 1, 1).translate(0, 0.5, 0).rotateY(a) ...
//  Nothing here touches the GPU: meshes get their buffers later (see mesh.js).
// ============================================================
import { B } from './engine.js';

export class Geo {
  // pos: Float32Array of triangle corners (x, y, z) * 3 per triangle; uv: optional
  constructor(pos, uv = null) {
    this.pos = pos instanceof Float32Array ? pos : Float32Array.from(pos);
    this.uv = uv && (uv instanceof Float32Array ? uv : Float32Array.from(uv));
    this.nrm = null;
    this.gpu = null; // Babylon geometry, made the first time a mesh needs it
  }
  get count() { return this.pos.length / 3; }
  clone() { const g = new Geo(this.pos.slice(), this.uv && this.uv.slice()); g.nrm = this.nrm && this.nrm.slice(); return g; }

  // --- transforms (in place, return this) ---
  map(fn) {
    const p = this.pos, v = { x: 0, y: 0, z: 0 };
    for (let i = 0; i < p.length; i += 3) {
      v.x = p[i]; v.y = p[i + 1]; v.z = p[i + 2];
      fn(v);
      p[i] = v.x; p[i + 1] = v.y; p[i + 2] = v.z;
    }
    this.nrm = null; this.gpu = null;
    return this;
  }
  translate(x, y, z) { return this.map(v => { v.x += x; v.y += y; v.z += z; }); }
  scale(x, y = x, z = x) {
    this.map(v => { v.x *= x; v.y *= y; v.z *= z; });
    if (x * y * z < 0) this.flip();
    return this;
  }
  rotateX(a) { const c = Math.cos(a), s = Math.sin(a); return this.map(v => { const y = v.y * c - v.z * s; v.z = v.y * s + v.z * c; v.y = y; }); }
  rotateY(a) { const c = Math.cos(a), s = Math.sin(a); return this.map(v => { const x = v.x * c + v.z * s; v.z = -v.x * s + v.z * c; v.x = x; }); }
  rotateZ(a) { const c = Math.cos(a), s = Math.sin(a); return this.map(v => { const x = v.x * c - v.y * s; v.y = v.x * s + v.y * c; v.x = x; }); }
  // m: a Babylon Matrix (local -> parent space)
  applyMatrix(m) {
    const t = new B.Vector3();
    this.map(v => { B.Vector3.TransformCoordinatesFromFloatsToRef(v.x, v.y, v.z, m, t); v.x = t.x; v.y = t.y; v.z = t.z; });
    if (m.determinant() < 0) this.flip();
    return this;
  }
  // reverse every triangle's winding (after a mirror)
  flip() {
    const p = this.pos, u = this.uv;
    for (let i = 0; i < p.length; i += 9) for (let k = 0; k < 3; k++) { const a = p[i + 3 + k]; p[i + 3 + k] = p[i + 6 + k]; p[i + 6 + k] = a; }
    if (u) for (let i = 0; i < u.length; i += 6) for (let k = 0; k < 2; k++) { const a = u[i + 2 + k]; u[i + 2 + k] = u[i + 4 + k]; u[i + 4 + k] = a; }
    this.nrm = null; this.gpu = null;
    return this;
  }
  // flat normals: one per triangle, from its winding (counter-clockwise = front)
  normals() {
    if (this.nrm) return this.nrm;
    const p = this.pos, n = new Float32Array(p.length);
    for (let i = 0; i < p.length; i += 9) {
      const ax = p[i + 3] - p[i], ay = p[i + 4] - p[i + 1], az = p[i + 5] - p[i + 2];
      const bx = p[i + 6] - p[i], by = p[i + 7] - p[i + 1], bz = p[i + 8] - p[i + 2];
      let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
      const l = Math.hypot(nx, ny, nz) || 1;
      nx /= l; ny /= l; nz /= l;
      for (let k = 0; k < 9; k += 3) { n[i + k] = nx; n[i + k + 1] = ny; n[i + k + 2] = nz; }
    }
    return (this.nrm = n);
  }
  bounds() {
    const p = this.pos, min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < p.length; i += 3) for (let k = 0; k < 3; k++) {
      if (p[i + k] < min[k]) min[k] = p[i + k];
      if (p[i + k] > max[k]) max[k] = p[i + k];
    }
    return { min, max };
  }
  size() { const { min, max } = this.bounds(); return { x: max[0] - min[0], y: max[1] - min[1], z: max[2] - min[2] }; }
}

// --- building blocks ---
// Triangles from a vertex list + index list. If `out` is given (a function
// returning the "inside" point for a triangle), each triangle is turned to face away from it.
function fromIndexed(verts, idx, out = null, uvs = null) {
  const pos = [], uv = uvs ? [] : null;
  for (let i = 0; i < idx.length; i += 3) {
    let [a, b, c] = [idx[i], idx[i + 1], idx[i + 2]];
    const A = verts[a], Bv = verts[b], C = verts[c];
    const ax = Bv[0] - A[0], ay = Bv[1] - A[1], az = Bv[2] - A[2];
    const bx = C[0] - A[0], by = C[1] - A[1], bz = C[2] - A[2];
    const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
    if (nx * nx + ny * ny + nz * nz < 1e-14) continue; // degenerate (cone tips, sphere poles)
    if (out) {
      const cx = (A[0] + Bv[0] + C[0]) / 3, cy = (A[1] + Bv[1] + C[1]) / 3, cz = (A[2] + Bv[2] + C[2]) / 3;
      const [ix, iy, iz] = out(cx, cy, cz);
      if (nx * (cx - ix) + ny * (cy - iy) + nz * (cz - iz) < 0) [b, c] = [c, b];
    }
    for (const k of [a, b, c]) { pos.push(...verts[k]); if (uv) uv.push(...uvs[k]); }
  }
  return new Geo(pos, uv);
}
const fromCenter = (x = 0, y = 0, z = 0) => () => [x, y, z];

// Three's BoxGeometry
export function box(w, h, d) {
  const x = w / 2, y = h / 2, z = d / 2;
  const v = [];
  for (const sx of [-x, x]) for (const sy of [-y, y]) for (const sz of [-z, z]) v.push([sx, sy, sz]);
  // corners: index = ix*4 + iy*2 + iz
  const q = (a, b, c, d) => [a, b, c, a, c, d];
  const idx = [...q(4, 6, 7, 5), ...q(0, 1, 3, 2), ...q(2, 3, 7, 6), ...q(0, 4, 5, 1), ...q(1, 5, 7, 3), ...q(0, 2, 6, 4)];
  return fromIndexed(v, idx, fromCenter());
}

// Three's CylinderGeometry (a cone when the top radius is 0)
export function cylinder(rt, rb, h, seg = 32, hSeg = 1, open = false, thetaStart = 0, thetaLength = Math.PI * 2) {
  const verts = [], idx = [], grid = [];
  for (let y = 0; y <= hSeg; y++) {
    const row = [], v = y / hSeg, r = v * (rb - rt) + rt;
    for (let x = 0; x <= seg; x++) {
      const th = thetaStart + x / seg * thetaLength;
      row.push(verts.length);
      verts.push([r * Math.sin(th), -v * h + h / 2, r * Math.cos(th)]);
    }
    grid.push(row);
  }
  for (let x = 0; x < seg; x++) for (let y = 0; y < hSeg; y++) {
    const a = grid[y][x], b = grid[y + 1][x], c = grid[y + 1][x + 1], d = grid[y][x + 1];
    idx.push(a, b, d, b, c, d);
  }
  const caps = [];
  if (!open) for (const top of [true, false]) {
    const r = top ? rt : rb;
    if (r <= 0) continue;
    const y = top ? h / 2 : -h / 2, c = verts.length;
    verts.push([0, y, 0]);
    for (let x = 0; x < seg; x++) {
      const t0 = thetaStart + x / seg * thetaLength, t1 = thetaStart + (x + 1) / seg * thetaLength;
      const i = verts.length;
      verts.push([r * Math.sin(t0), y, r * Math.cos(t0)], [r * Math.sin(t1), y, r * Math.cos(t1)]);
      caps.push(c, i, i + 1);
    }
  }
  // sides face away from the axis, caps away from the middle
  const side = fromIndexed(verts, idx, (x, y, z) => [0, y, 0]);
  if (!caps.length) return side;
  const cap = fromIndexed(verts, caps, fromCenter());
  return merge([side, cap]);
}
export const cone = (r, h, seg = 32, hSeg = 1, open = false, thetaStart = 0, thetaLength = Math.PI * 2) =>
  cylinder(0, r, h, seg, hSeg, open, thetaStart, thetaLength);

// Three's IcosahedronGeometry with detail 0 (20 faces)
export function icosahedron(r) {
  const t = (1 + Math.sqrt(5)) / 2, l = Math.hypot(1, t);
  const v = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]]
    .map(p => p.map(c => c / l * r));
  const idx = [0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11, 1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1, 8,
    3, 9, 4, 3, 4, 2, 3, 2, 6, 3, 6, 8, 3, 8, 9, 4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1];
  return fromIndexed(v, idx, fromCenter());
}

// Three's SphereGeometry (phi around Y, theta down from the top)
export function sphere(r, wSeg = 32, hSeg = 16, phiStart = 0, phiLength = Math.PI * 2, thetaStart = 0, thetaLength = Math.PI) {
  const verts = [], grid = [], idx = [];
  for (let iy = 0; iy <= hSeg; iy++) {
    const row = [], v = iy / hSeg;
    for (let ix = 0; ix <= wSeg; ix++) {
      const u = ix / wSeg, ph = phiStart + u * phiLength, th = thetaStart + v * thetaLength;
      row.push(verts.length);
      verts.push([-r * Math.cos(ph) * Math.sin(th), r * Math.cos(th), r * Math.sin(ph) * Math.sin(th)]);
    }
    grid.push(row);
  }
  for (let iy = 0; iy < hSeg; iy++) for (let ix = 0; ix < wSeg; ix++) {
    const a = grid[iy][ix + 1], b = grid[iy][ix], c = grid[iy + 1][ix], d = grid[iy + 1][ix + 1];
    idx.push(a, b, d, b, c, d);
  }
  return fromIndexed(verts, idx, fromCenter());
}

// Three's TorusGeometry (lies in the XY plane; arc = how much of the ring)
export function torus(R, tube, radialSeg = 12, tubularSeg = 48, arc = Math.PI * 2) {
  const verts = [], idx = [], grid = [];
  for (let j = 0; j <= radialSeg; j++) {
    const row = [];
    for (let i = 0; i <= tubularSeg; i++) {
      const u = i / tubularSeg * arc, v = j / radialSeg * Math.PI * 2;
      row.push(verts.length);
      verts.push([(R + tube * Math.cos(v)) * Math.cos(u), (R + tube * Math.cos(v)) * Math.sin(u), tube * Math.sin(v)]);
    }
    grid.push(row);
  }
  for (let j = 1; j <= radialSeg; j++) for (let i = 1; i <= tubularSeg; i++) {
    const a = grid[j][i - 1], b = grid[j - 1][i - 1], c = grid[j - 1][i], d = grid[j][i];
    idx.push(a, b, d, b, c, d);
  }
  return fromIndexed(verts, idx, (x, y) => { const l = Math.hypot(x, y) || 1; return [x / l * R, y / l * R, 0]; });
}

// Flat rectangle / disc in the XY plane, facing +Z (with uv for textures)
export function plane(w, h) {
  const x = w / 2, y = h / 2;
  return new Geo([-x, -y, 0, x, -y, 0, x, y, 0, -x, -y, 0, x, y, 0, -x, y, 0], [0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1]);
}
export function circle(r, seg = 32) {
  const pos = [];
  for (let i = 0; i < seg; i++) {
    const a0 = i / seg * Math.PI * 2, a1 = (i + 1) / seg * Math.PI * 2;
    pos.push(0, 0, 0, r * Math.cos(a0), r * Math.sin(a0), 0, r * Math.cos(a1), r * Math.sin(a1), 0);
  }
  return new Geo(pos);
}

// A flat 2D outline (convex, [[x, y], ...] in the XY plane) pulled along +Z by `depth`
export function extrude(outline, depth) {
  const n = outline.length, v = [];
  for (const z of [0, depth]) for (const [x, y] of outline) v.push([x, y, z]);
  const idx = [];
  for (let i = 1; i < n - 1; i++) idx.push(0, i, i + 1, n, n + i, n + i + 1);
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; idx.push(i, j, n + j, i, n + j, n + i); }
  const cx = outline.reduce((s, p) => s + p[0], 0) / n, cy = outline.reduce((s, p) => s + p[1], 0) / n;
  return fromIndexed(v, idx, fromCenter(cx, cy, depth / 2));
}

// Triangular prism (roofs): slopes along X, gables face ±Z
export const prism = (w, h, d) => extrude([[-w / 2, 0], [w / 2, 0], [0, h]], d).translate(0, 0, -d / 2);

// Several shapes as one
export function merge(geos) {
  const n = geos.reduce((s, g) => s + g.pos.length, 0), pos = new Float32Array(n);
  let o = 0;
  for (const g of geos) { pos.set(g.pos, o); o += g.pos.length; }
  return new Geo(pos);
}
