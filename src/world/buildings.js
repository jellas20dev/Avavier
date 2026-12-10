import { box } from '../engine/geometry.js';
import { add, addCollider, camBlockers, group, liveColor, mat, toWorld } from '../engine/mesh.js';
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
// `ajar`: the front door stands a little open, with the light from inside
// (an emissive color) showing in the gap. You go in with E (game/tavern.js).
// The door is kept apart (g.frontDoor) so the game can shut it at closing time.
export function makeHouse({ x, z, facing, w, d, h, wall, roof, twoStory = false, chimney = true, ajar = 0, shutter = pick(SHUTTER_COLORS) }) {
  const g = group();
  g.position.set(x, 0, z);
  g.rotation.y = Math.atan2(facing[0], facing[1]);

  const walls = add(g, box(w, h, d), wall, 0, h / 2, 0);

  // timber beams: corners + horizontal bands
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(g, box(0.3, h, 0.3), BEAM, sx * w / 2, h / 2, sz * d / 2);
  add(g, box(w + 0.08, 0.22, d + 0.08), BEAM, 0, h - 0.11, 0);
  add(g, box(w + 0.08, 0.22, d + 0.08), BEAM, 0, twoStory ? h * 0.5 : 2.9, 0);

  // door (with frame) + windows (with shutters and sills)
  add(g, box(1.6, 2.6, 0.1), BEAM, 0, 1.3, d / 2 + 0.03);
  if (!ajar) add(g, box(1.3, 2.4, 0.12), DOOR, 0, 1.2, d / 2 + 0.05);
  else {
    const hinge = group();                                                   // not merged: it opens and shuts
    hinge.parent = g;
    hinge.dynamic = true;
    hinge.position.set(-0.65, 0, d / 2 + 0.12);
    const gap = add(g, box(1.3, 2.4, 0.04), 0x2a1a10, 0, 1.2, d / 2 + 0.09, ajar); // the gap, lit from inside
    gap.parent = hinge; gap.position.set(0.65, 1.2, -0.03);
    add(hinge, box(1.3, 2.4, 0.1), DOOR, 0.65, 1.2, 0);                     // the door turns on its left hinge
    hinge.rotation.y = -0.45;                                                // swung out a little
    g.frontDoor = { hinge, gap };
  }
  add(g, box(1.1, 2.1, 0.12), DOOR, 0, 1.05, -d / 2 - 0.05); // back door
  const frontWindow = (wx, wy) => {
    add(g, box(1, 1, 0.06), GLASS, wx, wy, d / 2 + 0.03);
    add(g, box(0.4, 1, 0.06), shutter, wx - 0.72, wy, d / 2 + 0.05);
    add(g, box(0.4, 1, 0.06), shutter, wx + 0.72, wy, d / 2 + 0.05);
    add(g, box(1.2, 0.1, 0.22), BEAM, wx, wy - 0.55, d / 2 + 0.1);
  };
  const sideWindow = (sx, wz, wy) => add(g, box(0.06, 1, 1), GLASS, sx * (w / 2 + 0.03), wy, wz);
  for (const sx of [-1, 1]) frontWindow(sx * w * 0.3, 1.6);
  if (twoStory) for (const wx of [-w / 3, 0, w / 3]) frontWindow(wx, h * 0.73);
  for (const sx of [-1, 1]) for (const wz of [-d / 4, d / 4]) {
    sideWindow(sx, wz, 1.6);
    if (twoStory) sideWindow(sx, wz, h * 0.73);
  }

  // roof + chimney
  const roofH = w * 0.4;
  const roofMesh = add(g, prismGeo(w + 1, roofH, d + 0.8), roof, 0, h, 0);
  roofMesh.material = mat(roof, 0, 'roof');
  if (chimney) {
    add(g, box(0.7, 2.4, 0.7), STONE, w * 0.22, h + roofH * 0.35 + 1.2, -d * 0.2);
    CHIMNEYS.push(toWorld(g, new Vec3(w * 0.22, h + roofH * 0.35 + 2.6, -d * 0.2)));
  }

  addCollider(walls, true);
  camBlockers.push(walls, roofMesh);
  return g;
}
