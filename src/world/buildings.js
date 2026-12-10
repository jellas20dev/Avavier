import { box } from '../engine/geometry.js';
import { add, addCollider, bake, camBlockers, group, liveColor, mat, toWorld } from '../engine/mesh.js';
import { Vec3 } from '../engine/vec3.js';
import { pick, prismGeo } from './common.js';

// ============================================================
//  BUILDINGS
// ============================================================
export const WALL_COLORS = [0xefe6d2, 0xe8d9b5, 0xd9c7a3, 0xf2efe6, 0xe6d0b0];
export const ROOF_COLORS = [0x8a3b2e, 0x6e4b3a, 0xb59a5a, 0x55606e, 0x7a4a2e];
const SHUTTER_COLORS = [0x4a7a4a, 0x8a3b2e, 0x3b5a8a, 0x6b4a2b];
export const BEAM = 0x5a3d26, GLASS = 0x2f3e52, DOOR = 0x6b4226, STONE = 0x8a8580, WOOD = 0x8b5a2b;
liveColor(GLASS);    // window glass glows in the evening (see updateSky)
liveColor(0x2a4a6a); // and the water in the well, on full-moon nights

export const CHIMNEYS = []; // chimney tops in world space (smoke)

// Timber-frame house. `facing` = direction the front door looks at ([x, z]).
// Local space: front door at +Z, so gardens etc. can be added to the returned group.
// `hollow`: the ground floor is a real room you can walk into, through an open
// front door. Everything above it (upper storey, roof, chimney) goes in
// `g.upper`, which the game hides while you are inside (see game/tavern.js).
export function makeHouse({ x, z, facing, w, d, h, wall, roof, twoStory = false, chimney = true, hollow = false, shutter = pick(SHUTTER_COLORS) }) {
  const g = group();
  g.position.set(x, 0, z);
  g.rotation.y = Math.atan2(facing[0], facing[1]);
  const F = twoStory ? h * 0.5 : 2.9;     // height of the ground floor
  let upper = g, solid = g;               // where the parts above the ground floor go
  if (hollow) {
    upper = group(); upper.parent = g; upper.dynamic = true; // not merged with the village: it gets hidden
    solid = group(); solid.parent = upper;                   // kept as separate meshes: they stop the camera
  }

  let walls;
  if (!hollow) walls = add(g, box(w, h, d), wall, 0, h / 2, 0);
  else {
    walls = add(solid, box(w, h - F, d), wall, 0, F + (h - F) / 2, 0); // its underside is the ceiling
    const t = 0.3, dw = 1.5, dh = 2.5, side = (w - dw) / 2;
    const panel = (pw, pd, px, pz, py = F / 2, ph = F) => { const m = add(g, box(pw, ph, pd), wall, px, py, pz); camBlockers.push(m); return m; };
    for (const sx of [-1, 1]) addCollider(panel(t, d, sx * (w / 2 - t / 2), 0));
    addCollider(panel(w - 2 * t, t, 0, -d / 2 + t / 2));
    for (const sx of [-1, 1]) addCollider(panel(side, t, sx * (dw / 2 + side / 2), d / 2 - t / 2));
    panel(dw, t, 0, d / 2 - t / 2, dh + (F - dh) / 2, F - dh);  // over the door
  }

  // timber beams: corners + horizontal bands
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    if (!hollow) add(g, box(0.3, h, 0.3), BEAM, sx * w / 2, h / 2, sz * d / 2);
    else {
      add(g, box(0.3, F, 0.3), BEAM, sx * w / 2, F / 2, sz * d / 2);
      add(upper, box(0.3, h - F, 0.3), BEAM, sx * w / 2, F + (h - F) / 2, sz * d / 2);
    }
  }
  add(upper, box(w + 0.08, 0.22, d + 0.08), BEAM, 0, h - 0.11, 0);
  if (!hollow) add(g, box(w + 0.08, 0.22, d + 0.08), BEAM, 0, F, 0);
  else { // a ring of beams, not a lid
    for (const sz of [-1, 1]) add(g, box(w + 0.08, 0.22, 0.36), BEAM, 0, F, sz * (d / 2 - 0.14));
    for (const sx of [-1, 1]) add(g, box(0.36, 0.22, d + 0.08), BEAM, sx * (w / 2 - 0.14), F, 0);
  }

  // door (with frame) + windows (with shutters and sills)
  if (!hollow) {
    add(g, box(1.6, 2.6, 0.1), BEAM, 0, 1.3, d / 2 + 0.03);
    add(g, box(1.3, 2.4, 0.12), DOOR, 0, 1.2, d / 2 + 0.05);
  } else { // an open doorway: a frame around it, the door swung in against the wall
    for (const sx of [-1, 1]) add(g, box(0.15, 2.6, 0.36), BEAM, sx * 0.8, 1.3, d / 2 - 0.13);
    add(g, box(1.75, 0.15, 0.36), BEAM, 0, 2.6, d / 2 - 0.13);
    const door = add(g, box(1.3, 2.4, 0.08), DOOR, -0.65, 1.2, d / 2 - 0.3 - 0.7);
    door.rotation.y = Math.PI / 2;
  }
  add(g, box(1.1, 2.1, 0.12), DOOR, 0, 1.05, -d / 2 - 0.05); // back door
  const frontWindow = (wx, wy, p = g) => {
    add(p, box(1, 1, 0.06), GLASS, wx, wy, d / 2 + 0.03);
    add(p, box(0.4, 1, 0.06), shutter, wx - 0.72, wy, d / 2 + 0.05);
    add(p, box(0.4, 1, 0.06), shutter, wx + 0.72, wy, d / 2 + 0.05);
    add(p, box(1.2, 0.1, 0.22), BEAM, wx, wy - 0.55, d / 2 + 0.1);
    if (hollow && p === g) add(g, box(1, 1, 0.04), GLASS, wx, wy, d / 2 - 0.32); // seen from inside
  };
  const sideWindow = (sx, wz, wy, p = g) => {
    add(p, box(0.06, 1, 1), GLASS, sx * (w / 2 + 0.03), wy, wz);
    if (hollow && p === g) add(g, box(0.04, 1, 1), GLASS, sx * (w / 2 - 0.32), wy, wz);
  };
  for (const sx of [-1, 1]) frontWindow(sx * w * 0.3, 1.6);
  if (twoStory) for (const wx of [-w / 3, 0, w / 3]) frontWindow(wx, h * 0.73, upper);
  for (const sx of [-1, 1]) for (const wz of [-d / 4, d / 4]) {
    sideWindow(sx, wz, 1.6);
    if (twoStory) sideWindow(sx, wz, h * 0.73, upper);
  }

  // roof + chimney
  const roofH = w * 0.4;
  const roofMesh = add(solid, prismGeo(w + 1, roofH, d + 0.8), roof, 0, h, 0);
  roofMesh.material = mat(roof, 0, 'roof');
  if (chimney) {
    add(upper, box(0.7, 2.4, 0.7), STONE, w * 0.22, h + roofH * 0.35 + 1.2, -d * 0.2);
    CHIMNEYS.push(toWorld(g, new Vec3(w * 0.22, h + roofH * 0.35 + 2.6, -d * 0.2)));
  }

  if (!hollow) addCollider(walls);
  camBlockers.push(walls, roofMesh);
  if (hollow) { bake(upper, [solid]); g.upper = upper; g.floorHeight = F; }
  return g;
}
