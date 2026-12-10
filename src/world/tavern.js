import { B, scene } from '../engine/engine.js';
import { box, cone } from '../engine/geometry.js';
import { add, addCollider, color3, glow, group, mat } from '../engine/mesh.js';
import { cyl } from './common.js';
import { BEAM, STONE, WOOD } from './buildings.js';

// ============================================================
//  THE SLEEPY BOAR, INSIDE — bar, hearth, tables, stairs to the rooms.
//  Built into the tavern's group (local space: door at +Z, centre at 0, 0).
//  No rand() here: the layout of the village must not change.
//  TAVERN holds what the game needs: seats, where Hilda and Finn stand,
//  the door, the fire, and the upper storey to hide while you are inside.
// ============================================================
export const TAVERN = {
  x: 0, z: 0,                // centre in world space (set below)
  inner: { w: 0, d: 0 },     // inside size
  seats: [],                 // { x, z, rot, y, kind: 'bench' | 'stool' | 'stage', taken: null }
  bar: null, stage: null, stairs: null, doorIn: null, doorOut: null, standing: null,
  upper: null, flames: [], fireLight: null, fireBase: null,
};

// Is a point (world space) inside the tavern's walls?
export function inTavern(x, z) {
  return Math.abs(x - TAVERN.x) < TAVERN.inner.w / 2 && Math.abs(z - TAVERN.z) < TAVERN.inner.d / 2;
}

const FLOOR = 0x7a5534, PLANK = 0x8a6038, DARK = 0x4a3020, IRON = 0x3a3a3e, CLOTH = 0x8a3b2e;
const SEAT_Y = 0.68;   // hip height of a grown-up: bench and stool tops

export function furnishTavern(g, w, d, F) {
  const W = (lx, lz) => ({ x: g.position.x + lx, z: g.position.z + lz }); // the tavern faces +Z, no rotation
  const iw = w - 0.6, id = d - 0.6;                                        // inside the 0.3 m walls
  Object.assign(TAVERN, { x: g.position.x, z: g.position.z, inner: { w: iw, d: id }, upper: g.upper });
  const seat = (lx, lz, rot, kind) => TAVERN.seats.push({ ...W(lx, lz), rot, y: SEAT_Y, kind, taken: null });

  // --- floor, rug, beams under the ceiling ---
  add(g, box(iw, 0.04, id), FLOOR, 0, 0.02, 0);
  for (let i = -3; i <= 3; i++) add(g, box(0.03, 0.045, id), DARK, i * 1.75, 0.02, 0);   // plank lines
  add(g, box(2.2, 0.05, 3.2), CLOTH, 0.1, 0.03, 1.5);                                    // the long rug by the door
  for (const lx of [-4, 0, 4]) add(g.upper, box(0.25, 0.3, id), BEAM, lx, F - 0.15, 0); // hidden with the ceiling

  // --- the bar, along the back wall ---
  const barX = -2.6, barZ = -2.5, barLen = 6;
  addCollider(add(g, box(barLen, 1.05, 0.7), PLANK, barX, 0.525, barZ));
  add(g, box(barLen + 0.2, 0.08, 0.85), DARK, barX, 1.09, barZ);                        // the counter top
  for (let i = 0; i < 4; i++) add(g, box(0.06, 0.9, 0.04), DARK, barX - 2.4 + i * 1.6, 0.5, barZ + 0.36); // panels
  for (const [mx, mz] of [[-4.6, -2.45], [-4.3, -2.6], [-1.2, -2.4], [-0.1, -2.55]]) {   // mugs on the counter
    add(g, cyl(0.08, 0.07, 0.18, 8), 0xb8a888, mx, 1.22, mz);
  }
  // taps: three casks on a rack at the end of the bar
  for (let i = 0; i < 3; i++) {
    const cask = add(g, cyl(0.32, 0.32, 0.6, 10), 0x8b5a2b, -5.45, 0.42 + i * 0.66, -3.75);
    cask.rotation.x = Math.PI / 2;
    add(g, box(0.62, 0.05, 0.05), IRON, -5.45, 0.42 + i * 0.66, -3.6);
    add(g, box(0.05, 0.12, 0.12), 0xb08a3a, -5.45, 0.32 + i * 0.66, -3.4);               // brass tap
  }
  for (const sx of [-1, 1]) addCollider(add(g, box(0.06, 2.1, 0.7), DARK, -5.45 + sx * 0.36, 1.05, -3.75)); // the rack
  // shelves of bottles and plates behind the bar
  for (const sy of [1.5, 2.15]) {
    add(g, box(4.2, 0.06, 0.35), DARK, -2.4, sy, -4.0);
    for (let i = 0; i < 9; i++) {
      const bx = -4.2 + i * 0.45, tall = (i * 7 + sy * 10) % 3;
      if (sy > 2) add(g, cyl(0.16, 0.16, 0.04, 10), 0xd8d0c0, bx, sy + 0.18, -4.05).rotation.x = Math.PI / 2 - 0.2;
      else add(g, cyl(0.07, 0.08, 0.28 + tall * 0.05, 6), [0x3a5a3a, 0x6a3a2a, 0x4a4a6a][i % 3], bx, sy + 0.17, -4.0);
    }
  }
  TAVERN.bar = { ...W(-2.6, -3.45), rot: 0 };           // Hilda's place behind the counter
  for (let i = 0; i < 4; i++) {                          // bar stools
    const sx = -4.5 + i * 1.2;
    add(g, cyl(0.24, 0.2, 0.08, 10), PLANK, sx, SEAT_Y - 0.04, -1.75);
    add(g, cyl(0.06, 0.08, SEAT_Y - 0.08, 6), DARK, sx, (SEAT_Y - 0.08) / 2, -1.75);
    seat(sx, -1.72, Math.PI, 'stool');
  }

  // --- the hearth, against the back wall on the right ---
  const hx = 3.6, hz = -3.85;
  addCollider(add(g, box(2.6, 2.3, 0.8), STONE, hx, 1.15, hz));
  add(g, box(1.6, 1.1, 0.1), 0x1e1612, hx, 0.6, hz + 0.36);                               // the dark mouth
  add(g, box(2.9, 0.18, 0.55), DARK, hx, 2.35, hz + 0.2);                                // mantel
  add(g, box(1.9, F - 2.3, 0.6), STONE, hx, 2.3 + (F - 2.3) / 2, hz - 0.1);              // chimney breast
  add(g, box(2.0, 0.08, 0.7), 0x6a6560, hx, 0.04, hz + 0.75);                            // hearthstone
  for (const lx of [-0.3, 0, 0.3]) add(g, box(0.9, 0.14, 0.14), 0x5a3a22, hx + lx * 0.4, 0.12, hz + 0.33).rotation.y = lx * 1.5; // logs
  // the boar the inn is named after, over the fire
  add(g, box(0.6, 0.55, 0.5), 0x4a3a2e, hx, 2.85, hz + 0.25);
  add(g, box(0.36, 0.32, 0.35), 0x5a4636, hx, 2.75, hz + 0.6);
  for (const sx of [-1, 1]) {
    add(g, box(0.05, 0.2, 0.05), 0xefe6d2, hx + sx * 0.14, 2.66, hz + 0.8).rotation.z = sx * 0.4; // tusks
    add(g, box(0.12, 0.18, 0.06), 0x3a2a20, hx + sx * 0.27, 3.12, hz + 0.3);                     // ears
  }
  const fire = group();
  fire.position.set(hx, 0.18, hz + 0.3);
  fire.parent = g;
  fire.dynamic = true;                                  // flickers (see game/tavern.js)
  const flameMat = mat(0xffa030, 0xff6010, 'hearth');
  glow(flameMat, 2);
  TAVERN.flames = [[0, 0, 1], [0.25, 0.05, 0.7], [-0.22, -0.04, 0.75]].map(([x, z, s]) => {
    const f = add(fire, cone(0.28 * s, 0.9 * s, 6), 0xffa030, x, 0.4 * s, z);
    f.material = flameMat;
    f.baseScale = s;
    return f;
  });
  const light = new B.PointLight('hearth', new B.Vector3(W(hx, 0).x, 1.4, W(0, hz + 1.2).z), scene);
  light.diffuse = color3(0xff9a4a);
  light.specular = new B.Color3(0, 0, 0);
  light.range = 12;
  light.intensity = 0.8;
  TAVERN.fireLight = light;
  TAVERN.fireBase = 0.8;
  TAVERN.stage = { ...W(5.2, -2.4), rot: -1.05, y: 0, kind: 'stage', taken: null }; // Finn, by the fire

  // --- tables with benches (two seats on each bench) ---
  const table = (tx, tz) => {
    addCollider(add(g, box(1.7, 0.08, 0.95), PLANK, tx, 1.0, tz));
    for (const sx of [-1, 1]) add(g, box(0.1, 0.96, 0.7), DARK, tx + sx * 0.7, 0.48, tz);
    for (const sz of [-1, 1]) {
      add(g, box(1.7, 0.07, 0.34), PLANK, tx, SEAT_Y - 0.035, tz + sz * 0.85);
      for (const sx of [-1, 1]) add(g, box(0.07, SEAT_Y - 0.07, 0.28), DARK, tx + sx * 0.7, (SEAT_Y - 0.07) / 2, tz + sz * 0.85);
      for (const sx of [-1, 1]) seat(tx + sx * 0.42, tz + sz * 0.85, sz > 0 ? Math.PI : 0, 'bench');
    }
    add(g, cyl(0.07, 0.07, 0.16, 8), 0xb8a888, tx - 0.3, 1.12, tz + 0.15);                // a mug left behind
    add(g, cyl(0.06, 0.06, 0.2, 6), 0xefe6d2, tx + 0.35, 1.14, tz - 0.1);                 // a candle
    add(g, box(0.05, 0.06, 0.05), 0xffd27a, tx + 0.35, 1.27, tz - 0.1, 0xffa030);
  };
  table(-3.2, 0.4);
  table(-3.2, 2.85);
  table(3.1, 2.4);
  // a round table near the fire, with three stools
  addCollider(add(g, cyl(0.6, 0.6, 0.08, 12), PLANK, 3.3, 1.0, -0.6));
  add(g, cyl(0.1, 0.16, 0.96, 8), DARK, 3.3, 0.48, -0.6);
  for (const a of [Math.PI * 0.25, Math.PI * 0.95, Math.PI * 1.6]) {
    const sx = 3.3 + Math.sin(a) * 0.95, sz = -0.6 + Math.cos(a) * 0.95;
    add(g, cyl(0.24, 0.2, 0.08, 10), PLANK, sx, SEAT_Y - 0.04, sz);
    add(g, cyl(0.06, 0.08, SEAT_Y - 0.08, 6), DARK, sx, (SEAT_Y - 0.08) / 2, sz);
    seat(sx, sz, a + Math.PI, 'stool');
  }

  // --- stairs up to the rooms, along the left wall ---
  const steps = 10, run = 0.4, rise = F / steps;
  for (let i = 0; i < steps; i++) {
    const top = (i + 1) * rise, sz = 3.75 - i * run;
    addCollider(add(g, box(1.1, top, run), PLANK, -5.65, top / 2, sz));
    add(g, box(1.1, 0.05, 0.08), DARK, -5.65, top - 0.02, sz + run / 2 - 0.04);
  }
  add(g, box(0.08, 1.0, 0.08), DARK, -5.05, 0.9, 3.9);                                     // newel post
  add(g, box(0.06, 0.06, Math.hypot(steps * run, F - 1)), DARK, -5.05, 1.0 + (F - 1) / 2 + 0.4, 3.95 - steps * run / 2)
    .rotation.x = Math.atan2(F - 1, steps * run);                                         // handrail
  TAVERN.stairs = W(-4.6, 3.8);

  // --- lanterns hanging from the beams, a notice board by the door ---
  const lampMat = mat(0xffe2a0, 0xffb040, 'lamp');
  glow(lampMat, 1.6);
  for (const [lx, lz] of [[-4, 1.6], [0, -0.6], [4, 1.2]]) {
    add(g, box(0.03, 0.5, 0.03), IRON, lx, F - 0.55, lz);
    add(g, box(0.26, 0.32, 0.26), IRON, lx, F - 0.95, lz);
    add(g, box(0.2, 0.26, 0.2), 0xffe2a0, lx, F - 0.95, lz).material = lampMat;
  }
  add(g, box(1.4, 1.0, 0.06), DARK, 2.3, 1.75, d / 2 - 0.33);
  for (const [px, py, c] of [[1.95, 1.9, 0xefe6d2], [2.5, 1.95, 0xe8d9b5], [2.3, 1.55, 0xf2efe6], [2.75, 1.6, 0xd9c7a3]]) {
    add(g, box(0.36, 0.42, 0.02), c, px, py, d / 2 - 0.37);
  }

  // --- where people walk ---
  TAVERN.doorIn = W(0, id / 2 - 0.6);
  TAVERN.doorOut = W(0, d / 2 + 1.1);
  TAVERN.standing = { ...W(0.3, 1.3), radius: 1.1 };   // no free seat: stand in the aisle
}
