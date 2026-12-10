import { box, cylinder, merge as mergeGeos, torus } from '../engine/geometry.js';
import { add, bake, group } from '../engine/mesh.js';
import { cyl } from './common.js';
import { BEAM, WOOD } from './buildings.js';

// ============================================================
//  HORSES AND CARTS — models shared by the stable, the traffic and the
//  traveler's own horse. Everything faces +Z with its feet at y = 0.
//  bake() merges a model's meshes by material, so a whole cart costs a
//  handful of draw calls; parts that move (legs, wheels) are kept apart.
// ============================================================
// (bake() lives in engine/mesh.js)

export function horseModel(color, { mane = 0x2a1a10, saddle = false } = {}) {
  const root = group();
  add(root, box(0.7, 0.75, 1.9), color, 0, 1.3, 0);                          // barrel
  add(root, box(0.34, 0.95, 0.42), color, 0, 1.78, 0.98).rotation.x = 0.55;   // neck
  add(root, box(0.3, 0.34, 0.72), color, 0, 2.12, 1.38);                     // head
  add(root, box(0.27, 0.22, 0.2), 0x3a2a22, 0, 2.03, 1.72);                  // muzzle
  for (const sx of [-1, 1]) add(root, box(0.07, 0.18, 0.07), color, sx * 0.09, 2.36, 1.12);
  add(root, box(0.1, 0.9, 0.16), mane, 0, 1.97, 0.86).rotation.x = 0.55;      // mane
  add(root, box(0.14, 0.8, 0.16), mane, 0, 1.15, -1.02).rotation.x = 0.35;    // tail
  if (saddle) {
    add(root, box(0.8, 0.08, 0.8), 0x7a2e2e, 0, 1.69, 0.05);                 // blanket
    add(root, box(0.6, 0.12, 0.55), 0x4a2a18, 0, 1.76, 0.05);                // saddle
  }
  const legs = [];
  for (const [x, z] of [[-0.22, 0.68], [0.22, 0.68], [-0.22, -0.68], [0.22, -0.68]]) {
    const leg = group();
    leg.position.set(x, 0.95, z);
    leg.parent = root;
    add(leg, box(0.17, 0.85, 0.19), color, 0, -0.42, 0);
    add(leg, box(0.2, 0.12, 0.22), 0x2a2220, 0, -0.89, 0.01);                // hoof
    legs.push(leg);
  }
  bake(root, legs);
  return { root, legs, phase: Math.random() * 6 };
}
// Trot: diagonal legs move together. speed in units per second.
export function animateHorse(h, dt, speed) {
  const amp = Math.min(0.7, speed * 0.11);
  h.phase += dt * (2 + speed * 1.6);
  const s = Math.sin(h.phase);
  h.legs[0].rotation.x = h.legs[3].rotation.x = s * amp;
  h.legs[1].rotation.x = h.legs[2].rotation.x = -s * amp;
}

// A cart wheel is one mesh (rim + spokes) so it can spin
const WHEEL_GEO = (() => {
  const parts = [cylinder(0.55, 0.55, 0.1, 12).rotateZ(Math.PI / 2),
                 box(0.14, 1.12, 0.12), box(0.14, 0.12, 1.12)];
  return mergeGeos(parts);
})();
const CARGO = {
  sacks:   (g) => { for (const [x, z, y] of [[-0.32, -0.2, 0], [0.32, -0.2, 0], [-0.32, -1.0, 0], [0.32, -1.0, 0], [0, -0.6, 0.32], [0, -1.4, 0.32]]) add(g, box(0.5, 0.34, 0.62), 0xd8c8a0, x, 1.14 + y, z); },
  crates:  (g) => { for (const [x, z, y] of [[-0.32, -0.25, 0], [0.32, -0.25, 0], [-0.32, -1.1, 0], [0.32, -1.1, 0], [0, -0.7, 0.56]]) add(g, box(0.55, 0.55, 0.55), 0xa57c4b, x, 1.25 + y, z); },
  barrels: (g) => { for (const [x, z] of [[-0.33, -0.2], [0.33, -0.2], [-0.33, -0.9], [0.33, -0.9], [0, -1.55]]) add(g, cyl(0.27, 0.27, 0.62, 9), WOOD, x, 1.28, z); },
  logs:    (g) => { const log = cylinder(0.16, 0.16, 2.3, 7).rotateX(Math.PI / 2);
                    for (const [x, y] of [[-0.45, 0], [-0.15, 0], [0.15, 0], [0.45, 0], [-0.3, 0.28], [0, 0.28], [0.3, 0.28], [0, 0.54]]) add(g, log, 0x7a5a3a, x, 1.14 + y, -0.7); },
  ore:     (g) => { for (const [x, z, c] of [[-0.3, -0.3, 0x3a3a3a], [0.3, -0.3, 0x5a5a5a], [-0.3, -1.1, 0x5a5a5a], [0.3, -1.1, 0x3a3a3a]]) add(g, box(0.5, 0.3, 0.6), c, x, 1.12, z); },
  hay:     (g) => { add(g, box(1.3, 0.65, 2.2), 0xd9c27a, 0, 1.3, -0.7); },
};
// Returns { root, horse, wheels, cargo }. The horse walks ahead of the cart.
export function cartModel({ covered = false, cargo = null, horseColor = 0x7a4a2a } = {}) {
  const root = group();
  add(root, box(1.5, 0.22, 2.5), WOOD, 0, 0.86, -0.7);                       // bed
  for (const sx of [-1, 1]) add(root, box(0.08, 0.35, 2.5), 0x7a5030, sx * 0.72, 1.12, -0.7);
  add(root, box(1.5, 0.35, 0.08), 0x7a5030, 0, 1.12, -1.95);
  add(root, box(1.5, 0.5, 0.08), 0x7a5030, 0, 1.2, 0.55);
  add(root, box(2.0, 0.1, 0.1), BEAM, 0, 0.55, -0.7);                        // axle
  for (const sx of [-1, 1]) add(root, box(0.08, 0.08, 2.4), BEAM, sx * 0.42, 0.98, 1.65); // shafts
  add(root, box(1.3, 0.12, 0.45), BEAM, 0, 1.36, 0.3);                       // bench
  add(root, box(0.06, 1.0, 0.06), BEAM, 0.74, 1.65, 0.55);                   // lantern pole
  add(root, box(0.18, 0.24, 0.18), 0xffd27a, 0.74, 2.2, 0.55, 0xffb340);     // lantern (glows at night)
  if (covered) {
    const canvas = cylinder(0.82, 0.82, 2.4, 10, 1, true, Math.PI / 2, Math.PI).rotateX(Math.PI / 2);
    add(root, canvas, 0xe8dcc0, 0, 1.05, -0.7);
    for (const z of [-1.85, 0.45]) add(root, torus(0.82, 0.05, 4, 10, Math.PI), BEAM, 0, 1.05, z);
  }
  const wheels = [-1, 1].map(sx => add(root, WHEEL_GEO, 0x5a3d26, sx * 0.95, 0.55, -0.7));
  const horse = horseModel(horseColor);
  horse.root.position.z = 2.25;
  horse.root.parent = root;
  bake(root, [...wheels, horse.root]);
  let cargoGroup = null;
  if (cargo && CARGO[cargo]) {
    cargoGroup = group();
    CARGO[cargo](cargoGroup);
    bake(cargoGroup);
    cargoGroup.parent = root;
  }
  return { root, horse, wheels, cargo: cargoGroup };
}
// Sitting poses for a humanoid rig: astride a horse, or on a bench / cart edge
export function sitPose(rig, how) {
  const astride = how === 'astride';
  const lx = astride ? -0.35 : how === 'edge' ? -0.8 : -1.45;
  rig.legL.rotation.set(lx, 0, astride ? -0.5 : -0.08);
  rig.legR.rotation.set(lx, 0, astride ? 0.5 : 0.08);
  rig.armL.rotation.set(astride ? -0.75 : how === 'drive' ? -0.9 : -0.2, 0, 0);
  rig.armR.rotation.set(astride ? -0.75 : how === 'drive' ? -0.9 : -0.2, 0, 0);
  rig.body.position.y = 0;
  rig.body.scaling.set(1, 1, 1);
}
