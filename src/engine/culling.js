// ============================================================
//  CULLING AND STREAMING — draw only what can be seen.
//
//  - The static world is merged in chunks (a grid of CULL.chunkSize metres,
//    see mergeStatic in mesh.js), and the chunks go into a quadtree. Each
//    frame the tree hands Babylon only the chunks inside the camera's view
//    (frustum culling) and closer than the fog (distance culling).
//  - Streaming: a chunk's vertices reach the GPU only when the player comes
//    within the fog distance plus a margin (a few chunks per frame), and are
//    thrown away again when the player is far. At startup only the chunks
//    around the player are uploaded.
//  - Rooms (occlusion by walls): an interior such as the tavern is a room.
//    From inside a room nothing outside it is drawn, and from outside it
//    nothing inside it.
//  - People and animals (actorVisible): not drawn or animated when they are
//    outside the view, too far, in another room, or hidden behind a building
//    (a short line from the camera to them hits a big collision box: software
//    occlusion culling, with the boxes in their own quadtree).
//  - Shadows: only things near the player go into the shadow map.
// ============================================================
import { B, camera, scene, shadows } from './engine.js';
import { QuadTree } from './quadtree.js';

export const CULL = {
  chunkSize: 64,        // metres per chunk of the merged world (and of the flowers and bushes)
  shadowRadius: 46,     // what casts shadows: the sun's shadow box is 80 x 80 around the player
  actorRange: 115,      // people and animals further than this aren't drawn (they're tiny there)
  loadMargin: 40,       // a chunk is uploaded this far beyond the fog...
  unloadMargin: 110,    // ...and dropped this far beyond it
  uploadsPerFrame: 3,
  on: true,             // ?nocull turns it all off (to compare)
};
const stats = { chunks: 0, loaded: 0, drawn: 0, actors: 0, actorsDrawn: 0, occluded: 0, casters: 0 };
const shown = { actors: 0, actorsDrawn: 0, occluded: 0 };   // last frame's count of people and animals
export const cullStats = () => ({ ...stats, ...shown });

// --- rooms ---
const rooms = [];
export function addRoom(name, minX, minZ, maxX, maxZ) { rooms.push({ name, minX, minZ, maxX, maxZ }); }
export function roomAt(x, z) {
  for (const r of rooms) if (x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ) return r.name;
  return null;
}

// --- static things: merged chunks, thin instances, walls the camera bumps into ---
// box: world bounds { minX, minY, minZ, maxX, maxY, maxZ }. range: drawn only this close.
// vertexData: if given, the mesh has no buffers yet; they are uploaded when the player is near.
const statics = [], staticSet = new Set();
let tree = null;
export function addStatic(mesh, box, { range = Infinity, vertexData = null } = {}) {
  const it = { mesh, box, range, vd: vertexData, loaded: !vertexData, room: roomAt((box.minX + box.maxX) / 2, (box.minZ + box.maxZ) / 2) };
  mesh.cullItem = it;
  statics.push(it);
  staticSet.add(mesh);
  tree = null;
  return it;
}
// Box of a mesh with buffers, in world space
export function meshBox(m) {
  m.computeWorldMatrix(true);
  const bb = m.getBoundingInfo().boundingBox, a = bb.minimumWorld, b = bb.maximumWorld;
  return { minX: a.x, minY: a.y, minZ: a.z, maxX: b.x, maxY: b.y, maxZ: b.z };
}
function buildTree() {
  const all = { minX: Infinity, minZ: Infinity, maxX: -Infinity, maxZ: -Infinity };
  for (const { box } of statics) {
    all.minX = Math.min(all.minX, box.minX); all.minZ = Math.min(all.minZ, box.minZ);
    all.maxX = Math.max(all.maxX, box.maxX); all.maxZ = Math.max(all.maxZ, box.maxZ);
  }
  tree = new QuadTree(all);
  for (const it of statics) tree.insert(it);
  stats.chunks = statics.length;
}

// --- streaming: upload or drop a chunk's vertices ---
function load(it) {
  it.vd.applyToMesh(it.mesh, false);
  it.loaded = true;
}
function unload(it) {
  const g = it.mesh.geometry;
  if (g) { g.releaseForMesh(it.mesh, true); }
  it.loaded = false;
}
// distance on the ground from a point to a box
const boxDist = (b, x, z) => Math.hypot(Math.max(b.minX - x, 0, x - b.maxX), Math.max(b.minZ - z, 0, z - b.maxZ));
// Chunks in sight are uploaded at once; those just past the fog (so they are
// ready before you get there) a few at a time. Checked every 10 frames, or
// right away when the player jumps somewhere (a door, a journey). Only chunks
// of the space the player is in are dropped: the village stays loaded while
// you sit in the tavern, ready for when you step out.
let streamTick = 0, lastX = Infinity, lastZ = Infinity;
function stream(px, pz, far) {
  const jumped = Math.abs(px - lastX) + Math.abs(pz - lastZ) > 20;
  if (--streamTick > 0 && !jumped) return;
  streamTick = 10;
  lastX = px; lastZ = pz;
  let budget = CULL.uploadsPerFrame;
  const want = [];
  for (const it of statics) {
    if (!it.vd) continue;
    const d = boxDist(it.box, px, pz);
    if (!it.loaded && d < far) load(it);
    else if (!it.loaded && d < far + CULL.loadMargin) want.push([d, it]);
    else if (it.loaded && d > far + CULL.unloadMargin && it.room === viewerRoom) unload(it); // a step into the tavern doesn't drop the village
  }
  want.sort((a, b) => a[0] - b[0]);                  // nearest first
  for (const [, it] of want) { if (budget-- <= 0) { streamTick = 1; break; } load(it); }
  let n = 0; for (const it of statics) if (it.loaded) n++;
  stats.loaded = n;
}

// --- the view ---
const planes = Array.from({ length: 6 }, () => new B.Plane(0, 0, 0, 0));
const viewMat = new B.Matrix();
const cam = { x: 0, y: 0, z: 0 };
let viewerRoom = null, farDist = 300;
// 0 outside, 1 partly, 2 inside (a box against the six planes of the view)
function frustumTest(b) {
  if (b.minY > b.maxY) return 0;                     // an empty square of the tree
  let inside = 2;
  for (const p of planes) {
    const n = p.normal;
    const px = n.x >= 0 ? b.maxX : b.minX, py = n.y >= 0 ? b.maxY : b.minY, pz = n.z >= 0 ? b.maxZ : b.minZ;
    if (n.x * px + n.y * py + n.z * pz + p.d < 0) return 0;
    const qx = n.x >= 0 ? b.minX : b.maxX, qy = n.y >= 0 ? b.minY : b.maxY, qz = n.z >= 0 ? b.minZ : b.maxZ;
    if (n.x * qx + n.y * qy + n.z * qz + p.d < 0) inside = 1;
  }
  return inside;
}
function viewTest(b) {
  const d = Math.hypot(Math.max(b.minX - cam.x, 0, cam.x - b.maxX), Math.max(b.minZ - cam.z, 0, cam.z - b.maxZ));
  if (d > farDist) return 0;
  return frustumTest(b);
}
function sphereInView(x, y, z, r) {
  for (const p of planes) if (p.normal.x * x + p.normal.y * y + p.normal.z * z + p.d < -r) return false;
  return true;
}

// --- occluders: big collision boxes (houses, walls) hide what's behind them ---
let occTree = null, occSource = null, occCount = 0;
export function useOccluders(boxes) { occSource = boxes; occCount = -1; }
function buildOccluders() {
  const list = [];
  const all = { minX: Infinity, minZ: Infinity, maxX: -Infinity, maxZ: -Infinity };
  for (const c of occSource) {
    const w = c.max.x - c.min.x, d = c.max.z - c.min.z, h = c.max.y - c.min.y;
    if (!c.occludes || h < 2.2 || Math.max(w, d) < 2.5 || c.min.y > 0.5) continue; // only solid walls (see addCollider)
    const s = 0.25;                                                    // a little smaller: never hide what peeks out
    const box = { minX: c.min.x + s, minZ: c.min.z + s, maxX: c.max.x - s, maxZ: c.max.z - s, minY: c.min.y, maxY: c.max.y - s };
    if (box.minX > box.maxX) { box.minX = box.maxX = (c.min.x + c.max.x) / 2; }
    if (box.minZ > box.maxZ) { box.minZ = box.maxZ = (c.min.z + c.max.z) / 2; }
    list.push({ box });
    all.minX = Math.min(all.minX, box.minX); all.minZ = Math.min(all.minZ, box.minZ);
    all.maxX = Math.max(all.maxX, box.maxX); all.maxZ = Math.max(all.maxZ, box.maxZ);
  }
  occTree = new QuadTree(all);
  for (const it of list) occTree.insert(it);
  occCount = occSource.length;
}
const hits = [];
// Does the line from the camera to (x, y, z) pass through an occluder?
function blocked(x, y, z) {
  const dx = x - cam.x, dy = y - cam.y, dz = z - cam.z;
  hits.length = 0;
  occTree.queryRect(Math.min(cam.x, x), Math.min(cam.z, z), Math.max(cam.x, x), Math.max(cam.z, z), hits);
  for (const { box: b } of hits) {
    if (cam.x > b.minX && cam.x < b.maxX && cam.z > b.minZ && cam.z < b.maxZ && cam.y < b.maxY) continue; // the camera is in it
    if (x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ) continue;                                    // so is the target
    let t0 = 0, t1 = 1, ok = true;
    for (const [o, d, lo, hi] of [[cam.x, dx, b.minX, b.maxX], [cam.y, dy, b.minY, b.maxY], [cam.z, dz, b.minZ, b.maxZ]]) {
      if (Math.abs(d) < 1e-9) { if (o < lo || o > hi) { ok = false; break; } continue; }
      let a = (lo - o) / d, c = (hi - o) / d;
      if (a > c) [a, c] = [c, a];
      t0 = Math.max(t0, a); t1 = Math.min(t1, c);
      if (t0 > t1) { ok = false; break; }
    }
    if (ok) return true;
  }
  return false;
}

// For debugging: why is something at (x, y, z) not drawn?
export function whyHidden(x, y, z, h) {
  const d = Math.hypot(x - cam.x, z - cam.z);
  return JSON.stringify({ room: roomAt(x, z), viewerRoom, d: d.toFixed(1), far: farDist, cam,
    inView: sphereInView(x, y + h / 2, z, h + 2.5), head: !!occTree && blocked(x, y + h * 0.95, z), mid: !!occTree && blocked(x, y + h * 0.45, z) });
}

// Should a person or animal standing at (x, y, z), h tall, be drawn this frame?
export function actorVisible(x, y, z, h) {
  stats.actors++;
  if (!CULL.on) { stats.actorsDrawn++; return true; }
  if (roomAt(x, z) !== viewerRoom) return false;
  const d = Math.hypot(x - cam.x, z - cam.z);
  if (d > Math.min(CULL.actorRange, farDist)) return false;
  if (d > 6 && !sphereInView(x, y + h / 2, z, h + 2.5)) return false;   // a margin: their shadow may still show
  if (occTree && d > 4 && blocked(x, y + h * 0.95, z) && blocked(x, y + h * 0.45, z)) { stats.occluded++; return false; }
  stats.actorsDrawn++;
  return true;
}

// --- what Babylon looks at each frame ---
const picked = [];
const candidates = { data: [], length: 0 };
let dynamic = [], dynamicDirty = true;
function candidateList() {
  if (dynamicDirty) { dynamic = scene.meshes.filter(m => !staticSet.has(m)); dynamicDirty = false; }
  const out = candidates.data;
  out.length = 0;
  picked.length = 0;
  if (tree) tree.query(viewTest, picked);
  let drawn = 0;
  for (const it of picked) {
    if (!it.loaded || it.room !== viewerRoom) continue;
    if (it.range < Infinity && boxDist(it.box, cam.x, cam.z) > it.range) continue;
    out.push(it.mesh);
    drawn++;
  }
  stats.drawn = drawn;
  // Moving things: Babylon tests them against the view itself. Only the very far
  // ones are dropped here (a cart on the road while you sit in the tavern); people
  // and animals are switched off by actorVisible. A dropped mesh keeps its old
  // position, so the limit is wide enough that anything in the village comes back.
  for (const m of dynamic) {
    const p = m.absolutePosition;
    if (Math.abs(p.x - cam.x) + Math.abs(p.z - cam.z) > 450) continue;
    out.push(m);
  }
  candidates.length = out.length;
  return candidates;
}

// Shadows: only casters near the player
let shadowX = 0, shadowZ = 0;
const casters = [];
function casterList(layer, list, count) {
  casters.length = 0;
  const r = CULL.shadowRadius;
  for (let i = 0; i < count; i++) {
    const m = list[i];
    if (m.cullItem && (!m.cullItem.loaded || m.cullItem.room !== viewerRoom)) continue;
    if (!m.cullItem && !m.isEnabled()) continue;
    const bb = m.getBoundingInfo().boundingBox, a = bb.minimumWorld, b = bb.maximumWorld;
    if (Math.max(a.x - shadowX, 0, shadowX - b.x) > r || Math.max(a.z - shadowZ, 0, shadowZ - b.z) > r) continue;
    casters.push(m);
  }
  stats.casters = casters.length;
  return casters;
}

let hooked = false;
function hook() {
  hooked = true;
  scene.onNewMeshAddedObservable.add(() => { dynamicDirty = true; });
  scene.onMeshRemovedObservable.add(() => { dynamicDirty = true; });
  scene.getActiveMeshCandidates = candidateList;
  shadows.getShadowMap().getCustomRenderList = casterList;
}

// Each frame, after the camera has moved. (vx, vz): where the player is.
export function updateCulling(vx, vz) {
  if (!CULL.on) return;
  if (!hooked) hook();
  if (!tree && statics.length) buildTree();
  if (occSource && occCount !== occSource.length) buildOccluders();
  viewerRoom = roomAt(vx, vz);
  shadowX = vx; shadowZ = vz;
  farDist = scene.fogMode ? scene.fogEnd + 5 : camera.maxZ;
  stream(vx, vz, farDist);
  const p = camera.position;
  cam.x = p.x; cam.y = p.y; cam.z = p.z;
  camera.getViewMatrix(true).multiplyToRef(camera.getProjectionMatrix(true), viewMat);
  B.Frustum.GetPlanesToRef(viewMat, planes);
  shown.actors = stats.actors; shown.actorsDrawn = stats.actorsDrawn; shown.occluded = stats.occluded;
  stats.actors = stats.actorsDrawn = stats.occluded = 0;
}
// Turns everything off (?nocull) so the two can be compared
export function disableCulling() {
  CULL.on = false;
  for (const it of statics) if (!it.loaded) load(it);
}
