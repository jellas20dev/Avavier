// ============================================================
//  MESHES — materials, groups, placing shapes, world positions,
//  collision boxes, and merging static meshes for speed.
//
//  Meshes made with add() / meshOf() get their GPU buffers late (flush()),
//  so the thousands of small pieces of the village can be merged first
//  without ever being uploaded one by one.
// ============================================================
import { B, scene, shadows } from './engine.js';
import { Geo } from './geometry.js';
import { CULL, addStatic, meshBox, roomAt } from './culling.js';

// --- colors ---
export const color3 = (hex) => new B.Color3(((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255);
export const setHex = (c, hex) => c.set(((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255);
// in place: c = c + (to - c) * t
export const lerpColor = (c, to, t) => c.set(c.r + (to.r - c.r) * t, c.g + (to.g - c.g) * t, c.b + (to.b - c.b) * t);
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// --- materials: flat, matte, cached by color ---
// tag: a separate copy for things that change color (snow on roofs, grass...);
// such materials, and glowing ones, are never baked into vertex colors.
export const matCache = new Map();
const LIVE_COLORS = new Set(); // colors whose material changes at runtime (window glass, well water)
export const liveColor = (hex) => LIVE_COLORS.add(hex);
export function mat(color, emissive = 0, tag = '') {
  const key = color + ':' + emissive + ':' + tag;
  let m = matCache.get(key);
  if (!m) {
    m = new B.StandardMaterial(key, scene);
    m.diffuseColor = color3(color);
    m.specularColor = new B.Color3(0, 0, 0);
    m.emissiveColor = color3(emissive);
    m.glowColor = color3(emissive); // emissive at intensity 1 (see glow())
    m.hex = color;
    m.plain = !emissive && !tag;
    m.maxSimultaneousLights = 6; // sun, sky, forge, bonfire, the tavern hearth
    matCache.set(key, m);
  }
  return m;
}
const isPlain = (m) => m && m.plain && !LIVE_COLORS.has(m.hex) && !m.diffuseTexture;
// Light given off by a material: color (hex) and strength, like Three's emissive + emissiveIntensity
export function glow(m, intensity, hex = null) {
  if (hex !== null) setHex(m.glowColor, hex);
  const k = intensity > 0 ? Math.pow(intensity, 1 / 2.2) : 0;
  m.emissiveColor.set(m.glowColor.r * k, m.glowColor.g * k, m.glowColor.b * k);
}
// Material used by merged meshes that carry their colors per vertex
export const vcMat = new B.StandardMaterial('vertex-colors', scene);
vcMat.diffuseColor = new B.Color3(1, 1, 1);
vcMat.specularColor = new B.Color3(0, 0, 0);
vcMat.maxSimultaneousLights = 6;

// --- nodes ---
export const group = (name = 'g') => new B.TransformNode(name, scene);
const pending = [];
// A mesh from a Geo; it reaches the GPU at the next flush()
export function meshOf(geo, material = null) {
  const m = new B.Mesh('m', scene);
  m.srcGeo = geo;
  m.material = material;
  m.castShadow = m.receiveShadow = false;
  pending.push(m);
  return m;
}
// Adds a shape to a parent (a group, or the scene) at (x, y, z)
export function add(parent, geo, color, x, y, z, emissive = 0) {
  const m = meshOf(geo, mat(color, emissive));
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  if (parent && parent !== scene) m.parent = parent;
  return m;
}
// Triangle order for Babylon: our shapes wind counter-clockwise seen from outside
// (like Three.js); Babylon's right-handed mode treats the other order as the front.
function triIndices(count) {
  const idx = new Uint32Array(count);
  for (let i = 0; i < count; i += 3) { idx[i] = i; idx[i + 1] = i + 2; idx[i + 2] = i + 1; }
  return idx;
}
function gpuGeometry(geo) {
  if (!geo.gpu || geo.gpu.isDisposed()) {
    const vd = new B.VertexData();
    vd.positions = geo.pos;
    vd.normals = geo.normals();
    vd.indices = triIndices(geo.count);
    if (geo.uv) vd.uvs = geo.uv;
    geo.gpu = new B.Geometry('geo', scene, vd, false);
  }
  return geo.gpu;
}
// Gives one mesh its buffers and shadows now
export function realize(m) {
  if (m.isDisposed() || m.geometry) return m;
  gpuGeometry(m.srcGeo).applyToMesh(m);
  m.receiveShadows = !!m.receiveShadow;
  if (m.castShadow && m.isVisible) shadows.addShadowCaster(m, false);
  return m;
}
// Gives the waiting meshes their buffers and shadows. Called every frame (cheap when idle).
export function flush() {
  for (const m of pending) realize(m);
  pending.length = 0;
}
export function dispose(node) {
  for (const m of node.getChildMeshes ? node.getChildMeshes(false) : []) shadows.removeShadowCaster(m, false);
  node.dispose(false, false);
}
// Every descendant mesh (like Three's traverse)
export const meshesUnder = (node) => node.getChildMeshes(false);

// Points or line pieces (stars, rain, snow) from a flat list of x, y, z
export function pointMesh(name, positions, material, updatable = false) {
  const m = new B.Mesh(name, scene), vd = new B.VertexData();
  vd.positions = positions;
  vd.indices = Uint32Array.from({ length: positions.length / 3 }, (_, i) => i);
  vd.applyToMesh(m, updatable);
  m.material = material;
  m.alwaysSelectAsActiveMesh = true; // they move around the player: never culled
  m.isPickable = false;
  return m;
}

// --- positions ---
// World matrix, freshly computed up the parent chain
export function worldMatrix(node) {
  if (!node || !node.computeWorldMatrix) return B.Matrix.IdentityReadOnly; // the scene itself
  const chain = [];
  for (let n = node; n; n = n.parent) chain.push(n);
  for (let i = chain.length - 1; i >= 0; i--) chain[i].computeWorldMatrix(true);
  return node.getWorldMatrix();
}
const tv = new B.Vector3();
// A point in a node's local space -> world space. Writes into v (anything with x, y, z) and returns it.
export function toWorld(node, v) {
  B.Vector3.TransformCoordinatesFromFloatsToRef(v.x, v.y, v.z, worldMatrix(node), tv);
  v.x = tv.x; v.y = tv.y; v.z = tv.z;
  return v;
}
const tq = new B.Quaternion();
export function localMatrix(node) {
  B.Quaternion.FromEulerAnglesToRef(node.rotation.x, node.rotation.y, node.rotation.z, tq);
  return B.Matrix.Compose(node.scaling, tq, node.position);
}
// A mesh's shape, moved to where the mesh sits inside its parent
export const placedGeo = (m) => m.srcGeo.clone().applyMatrix(localMatrix(m));

// --- collision: everything that blocks characters is an axis-aligned box ---
export const colliders = [];
export function boxOf(m) {
  const g = m.srcGeo.clone().applyMatrix(worldMatrix(m)), { min, max } = g.bounds();
  return { min: { x: min[0], y: min[1], z: min[2] }, max: { x: max[0], y: max[1], z: max[2] } };
}
// occludes: a solid wall or a house's body, which hides people behind it (see culling.js)
export function addCollider(m, occludes = false) { const b = boxOf(m); b.occludes = occludes; colliders.push(b); return m; }
// Meshes that pull the camera in so walls don't hide the player
export const camBlockers = [];
// An invisible stand-in for a building (made of placed shapes) that only the camera sees
export function proxyMesh(parent, geos) {
  const m = new B.Mesh('proxy', scene);
  const g = new Geo(Float32Array.from(geos.flatMap(q => Array.from(q.pos))));
  gpuGeometry(g).applyToMesh(m);
  m.parent = parent;
  m.isVisible = false;
  m.isPickable = true;
  camBlockers.push(m);
  return m;
}

// --- merging ---
// Collects meshes into vertex arrays: plain colors go into one vertex-colored
// mesh, materials that change (snow, glow) get a merged mesh each.
function collector() {
  const byMat = new Map();
  return {
    put(m, matrix, g = m.srcGeo.clone().applyMatrix(matrix)) {
      const key = isPlain(m.material) ? vcMat : m.material;
      if (!byMat.has(key)) byMat.set(key, []);
      byMat.get(key).push([g, m.material]);
    },
    // stream: keep the vertices on the side; culling.js uploads them when the player is near
    build(parent, cast, receive, stream = false) {
      const out = [];
      for (const [material, parts] of byMat) {
        const n = parts.reduce((s, [g]) => s + g.pos.length, 0);
        const pos = new Float32Array(n), nrm = new Float32Array(n), col = material === vcMat ? new Float32Array(n / 3 * 4) : null;
        let o = 0;
        for (const [g, m] of parts) {
          pos.set(g.pos, o); nrm.set(g.normals(), o);
          if (col) { const c = m.diffuseColor; for (let i = o / 3; i < (o + g.pos.length) / 3; i++) col.set([c.r, c.g, c.b, 1], i * 4); }
          o += g.pos.length;
        }
        const vd = new B.VertexData();
        vd.positions = pos; vd.normals = nrm;
        vd.indices = triIndices(n / 3);
        if (col) vd.colors = col;
        const mesh = new B.Mesh('merged', scene);
        if (stream) {
          let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
          for (let i = 0; i < n; i += 3) {
            const x = pos[i], y = pos[i + 1], z = pos[i + 2];
            if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z;
          }
          addStatic(mesh, { minX: x0, minY: y0, minZ: z0, maxX: x1, maxY: y1, maxZ: z1 }, { vertexData: vd });
        } else vd.applyToMesh(mesh, false);
        mesh.material = material;
        if (parent) mesh.parent = parent;
        mesh.receiveShadows = receive;
        if (cast) shadows.addShadowCaster(mesh, false);
        out.push(mesh);
      }
      return out;
    },
  };
}
const mergeable = (m) => m.srcGeo && !m.geometry && !m.noMerge && m.isVisible && m.material && !m.material.diffuseTexture;

// Merges a model's meshes (relative to its root) so a whole cart is a couple
// of draw calls. Parts under `keep` (legs, wheels) stay separate so they can move.
export function bake(root, keep = []) {
  const inv = worldMatrix(root).clone().invert();
  const kept = (o) => { for (let p = o; p && p !== root; p = p.parent) if (keep.includes(p)) return true; return false; };
  const c = collector(), dead = [];
  for (const m of root.getChildMeshes(false)) {
    if (!mergeable(m) || kept(m)) continue;
    c.put(m, worldMatrix(m).multiply(inv));
    dead.push(m);
  }
  for (const m of dead) m.dispose();
  for (const m of c.build(root, true, true)) m.isPickable = false;
  return root;
}

// Merges every static mesh of the world, chunk by chunk (a grid of
// CULL.chunkSize metres, or a whole room such as the tavern's inside), so the
// chunks out of view can be skipped (see culling.js). Moving things (marked
// `dynamic`) and camera blockers are left alone. Run once, after the world is built.
const chunkOf = (g) => {   // a grid cell or a room, from the middle of the shape
  const { min, max } = g.bounds(), x = (min[0] + max[0]) / 2, z = (min[2] + max[2]) / 2;
  return roomAt(x, z) ?? Math.floor(x / CULL.chunkSize) + ',' + Math.floor(z / CULL.chunkSize);
};
export function mergeStatic() {
  const keep = new Set(camBlockers), chunks = new Map(), dead = [];
  const dynamic = (n) => { for (let p = n; p; p = p.parent) if (p.dynamic) return true; return false; };
  for (const m of pending) {
    if (m.isDisposed() || !mergeable(m) || keep.has(m) || !m.isEnabled() || m.getChildren().length || dynamic(m)) continue;
    const matrix = worldMatrix(m), g = m.srcGeo.clone().applyMatrix(matrix), key = chunkOf(g);
    if (!chunks.has(key)) chunks.set(key, collector());
    chunks.get(key).put(m, matrix, g);
    dead.push(m);
  }
  for (const m of dead) m.dispose();
  for (const c of chunks.values()) for (const m of c.build(null, true, true, true)) { m.isPickable = false; m.freezeWorldMatrix(); }
  flush();
  // the walls and roofs kept apart for the camera don't move either
  for (const m of camBlockers) if (m.isVisible && m.geometry && !m.isDisposed()) { addStatic(m, meshBox(m)); m.freezeWorldMatrix(); }
}
