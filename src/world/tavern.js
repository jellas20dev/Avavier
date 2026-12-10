import { B, scene } from '../engine/engine.js';
import { box, cone } from '../engine/geometry.js';
import { add, addCollider, camBlockers, color3, glow, group, mat } from '../engine/mesh.js';
import { addRoom } from '../engine/culling.js';
import { cyl } from './common.js';
import { BEAM, GLASS, STONE } from './buildings.js';

// ============================================================
//  THE SLEEPY BOAR, INSIDE — a room of its own, far from the village (like
//  the inside of a building in most games): you go through the front door
//  and the game puts you here. Bar, hearth, tables, stairs to the rooms.
//  No rand() here: the layout of the village must not change.
//  TAVERN holds what the game needs: seats, where Hilda and Finn stand,
//  both sides of the door, the fire and the lights.
// ============================================================
const ORIGIN = { x: 420, z: -420 };   // off the edge of the map, nothing else around
const IW = 16, ID = 11, H = 4.2;      // inside size and ceiling height

export const TAVERN = {
  x: ORIGIN.x, z: ORIGIN.z, inner: { w: IW, d: ID },
  seats: [],                 // { x, z, rot, y, kind: 'bench' | 'stool', taken: null }
  bar: null, stage: null, stairs: null, standing: null,
  doorIn: null,              // inside, just by the door
  arrive: null,              // a few steps further in: the traveler comes in here
  doorOut: null,             // outside, in front of the tavern's front door
  flames: [], fireLight: null, lampLight: null, frontDoor: null,
};

// Is a point (world space) inside the tavern?
export function inTavern(x, z) {
  return Math.abs(x - TAVERN.x) < IW / 2 && Math.abs(z - TAVERN.z) < ID / 2;
}

const FLOOR = 0x7a5534, PLANK = 0x8a6038, DARK = 0x4a3020, IRON = 0x3a3a3e, CLOTH = 0x8a3b2e;
const WALL = 0xe0cfa8, PLASTER = 0xd8c49c;
const SEAT_Y = 0.68;   // hip height of a grown-up: bench and stool tops

// outside: the tavern's group (door at local +Z, d = its depth)
export function buildTavernInterior(outside, d) {
  TAVERN.doorOut = { x: outside.position.x, z: outside.position.z + d / 2 + 1.1 };
  TAVERN.frontDoor = outside.frontDoor;    // ajar while open, shut after hours (game/tavern.js)
  // a room for culling.js: from inside, nothing of the village is drawn, and the other way round
  addRoom('tavern', ORIGIN.x - IW / 2 - 3, ORIGIN.z - ID / 2 - 3, ORIGIN.x + IW / 2 + 3, ORIGIN.z + ID / 2 + 3);
  const g = group();
  g.position.set(ORIGIN.x, 0, ORIGIN.z);
  const W = (lx, lz) => ({ x: ORIGIN.x + lx, z: ORIGIN.z + lz });
  const seat = (lx, lz, rot, kind) => TAVERN.seats.push({ ...W(lx, lz), rot, y: SEAT_Y, kind, taken: null });
  const solid = (geo, color, x, y, z) => { const m = add(g, geo, color, x, y, z); camBlockers.push(addCollider(m, true)); return m; };

  // --- the shell: floor, walls, ceiling with beams ---
  add(g, box(IW + 0.6, 0.1, ID + 0.6), FLOOR, 0, -0.03, 0);
  for (let i = -4; i <= 4; i++) add(g, box(0.03, 0.03, ID), DARK, i * 1.8, 0.02, 0);      // plank lines
  for (const sx of [-1, 1]) solid(box(0.3, H, ID + 0.6), WALL, sx * (IW / 2 + 0.15), H / 2, 0);
  solid(box(IW, H, 0.3), WALL, 0, H / 2, -ID / 2 - 0.15);
  solid(box(IW, H, 0.3), WALL, 0, H / 2, ID / 2 + 0.15);
  camBlockers.push(add(g, box(IW + 0.6, 0.3, ID + 0.6), PLASTER, 0, H + 0.15, 0));     // ceiling
  for (const lz of [-3.6, 0, 3.6]) add(g, box(IW, 0.3, 0.3), BEAM, 0, H - 0.15, lz);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(g, box(0.3, H, 0.3), BEAM, sx * (IW / 2 - 0.15), H / 2, sz * (ID / 2 - 0.15));
  add(g, box(IW, 0.25, 0.1), DARK, 0, 0.12, -ID / 2 + 0.05);                               // skirting
  // windows: glass that shows the time of day (it glows in the evening, see updateSky)
  const window = (x, z, ry) => {
    const w = group(); w.parent = g; w.position.set(x, 1.9, z); w.rotation.y = ry;
    add(w, box(1.1, 1.2, 0.04), GLASS, 0, 0, 0);
    add(w, box(1.3, 0.1, 0.2), BEAM, 0, -0.65, 0.05);
    add(w, box(1.3, 0.08, 0.08), BEAM, 0, 0.62, 0.02);
    add(w, box(0.06, 1.2, 0.06), BEAM, 0, 0, 0.03);
  };
  for (const lz of [-1.5, 2.6]) { window(-IW / 2 + 0.02, lz, Math.PI / 2); window(IW / 2 - 0.02, lz, -Math.PI / 2); }
  for (const lx of [-4.5, 4.5]) window(lx, ID / 2 - 0.02, Math.PI);

  // --- the way out: the front door (closed), a mat, a coat rack ---
  add(g, box(1.8, 2.8, 0.12), BEAM, 0, 1.4, ID / 2 - 0.04);
  add(g, box(1.4, 2.5, 0.1), 0x6b4226, 0, 1.25, ID / 2 - 0.1);
  add(g, box(0.08, 0.3, 0.08), 0xb08a3a, 0.5, 1.2, ID / 2 - 0.18);                         // handle
  add(g, box(1.6, 0.03, 1.0), 0x6a5a3a, 0, 0.02, ID / 2 - 0.8);
  add(g, box(0.1, 1.8, 0.1), DARK, -1.3, 0.9, ID / 2 - 0.3);
  for (const s of [-1, 1]) add(g, box(0.3, 0.05, 0.05), DARK, -1.3 + s * 0.12, 1.7, ID / 2 - 0.3);
  add(g, box(0.4, 0.7, 0.25), 0x5a4a6a, -1.3, 1.35, ID / 2 - 0.25);                         // someone's cloak (not blue)
  TAVERN.doorIn = W(0, ID / 2 - 1.2);
  TAVERN.arrive = W(0, ID / 2 - 3.4);                 // where the traveler stands after coming in
  add(g, box(2.6, 0.04, 7), CLOTH, 0, 0.02, 0.6);                                            // the long rug

  // --- the bar, along the back wall ---
  const barX = -3.6, barZ = -3.3, barLen = 7.2;
  addCollider(add(g, box(barLen, 1.05, 0.75), PLANK, barX, 0.525, barZ));
  add(g, box(barLen + 0.2, 0.08, 0.9), DARK, barX, 1.09, barZ);
  for (let i = 0; i < 5; i++) add(g, box(0.06, 0.9, 0.04), DARK, barX - 3 + i * 1.5, 0.5, barZ + 0.39);
  for (const [mx, mz] of [[-6.2, -3.25], [-5.8, -3.4], [-2.4, -3.2], [-0.9, -3.35], [-4.1, -3.3]]) {
    add(g, cyl(0.08, 0.07, 0.18, 8), 0xb8a888, mx, 1.22, mz);
  }
  for (let i = 0; i < 3; i++) {                                                            // casks with brass taps
    const cask = add(g, cyl(0.34, 0.34, 0.62, 10), 0x8b5a2b, -7.35, 0.45 + i * 0.7, -4.6);
    cask.rotation.x = Math.PI / 2;
    add(g, box(0.66, 0.05, 0.05), IRON, -7.35, 0.45 + i * 0.7, -4.44);
    add(g, box(0.05, 0.12, 0.12), 0xb08a3a, -7.35, 0.33 + i * 0.7, -4.22);
  }
  for (const sx of [-1, 1]) addCollider(add(g, box(0.06, 2.2, 0.75), DARK, -7.35 + sx * 0.38, 1.1, -4.6));
  for (const sy of [1.5, 2.2, 2.9]) {                                                      // shelves of bottles and plates
    add(g, box(5.6, 0.06, 0.35), DARK, -3.2, sy, -5.3);
    for (let i = 0; i < 12; i++) {
      const bx = -5.7 + i * 0.45, tall = (i * 7 + sy * 10) % 3;
      if (sy > 2.5) add(g, cyl(0.16, 0.16, 0.04, 10), 0xd8d0c0, bx, sy + 0.18, -5.36).rotation.x = Math.PI / 2 - 0.2;
      else add(g, cyl(0.07, 0.08, 0.28 + tall * 0.05, 6), [0x3a5a3a, 0x6a3a2a, 0x4a4a6a][i % 3], bx, sy + 0.17, -5.3);
    }
  }
  TAVERN.bar = { ...W(-3.6, -4.55), rot: 0 };                                               // Hilda's place
  for (let i = 0; i < 5; i++) {                                                            // bar stools
    const sx = -6.6 + i * 1.3;
    add(g, cyl(0.24, 0.2, 0.08, 10), PLANK, sx, SEAT_Y - 0.04, -2.45);
    add(g, cyl(0.06, 0.08, SEAT_Y - 0.08, 6), DARK, sx, (SEAT_Y - 0.08) / 2, -2.45);
    seat(sx, -2.42, Math.PI, 'stool');
  }

  // --- the hearth, against the back wall on the right ---
  const hx = 4.6, hz = -5.1;
  addCollider(add(g, box(2.8, 2.4, 0.8), STONE, hx, 1.2, hz));
  add(g, box(1.7, 1.15, 0.1), 0x1e1612, hx, 0.62, hz + 0.36);                               // the dark mouth
  add(g, box(3.1, 0.18, 0.55), DARK, hx, 2.45, hz + 0.2);                                  // mantel
  add(g, box(2.0, H - 2.4, 0.6), STONE, hx, 2.4 + (H - 2.4) / 2, hz - 0.1);                // chimney breast
  add(g, box(2.2, 0.08, 0.8), 0x6a6560, hx, 0.04, hz + 0.8);                               // hearthstone
  for (const lx of [-0.3, 0, 0.3]) add(g, box(0.9, 0.14, 0.14), 0x5a3a22, hx + lx * 0.4, 0.12, hz + 0.33).rotation.y = lx * 1.5;
  for (const [cx, cz] of [[hx - 1.9, hz + 0.3], [hx + 1.8, hz + 0.25]]) {                // firewood stacks
    for (let i = 0; i < 4; i++) add(g, cyl(0.1, 0.1, 0.7, 6), 0x6a4a2a, cx, 0.1 + (i % 2) * 0.18, cz + (i - 1.5) * 0.12).rotation.z = Math.PI / 2;
  }
  // the boar the inn is named after, over the fire
  add(g, box(0.62, 0.56, 0.5), 0x4a3a2e, hx, 3.0, hz + 0.25);
  add(g, box(0.36, 0.32, 0.36), 0x5a4636, hx, 2.9, hz + 0.6);
  for (const sx of [-1, 1]) {
    add(g, box(0.05, 0.2, 0.05), 0xefe6d2, hx + sx * 0.14, 2.8, hz + 0.8).rotation.z = sx * 0.4;
    add(g, box(0.12, 0.18, 0.06), 0x3a2a20, hx + sx * 0.27, 3.27, hz + 0.3);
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
  const light = (name, hex, x, y, z, range) => {
    const l = new B.PointLight(name, new B.Vector3(ORIGIN.x + x, y, ORIGIN.z + z), scene);
    l.diffuse = color3(hex); l.specular = new B.Color3(0, 0, 0); l.range = range; l.intensity = 0;
    return l;
  };
  TAVERN.fireLight = light('hearth', 0xff9a4a, hx, 1.4, hz + 1.4, 13);
  TAVERN.lampLight = light('tavern-lamps', 0xffc880, -1, 3.2, 0.5, 16);
  TAVERN.stage = { ...W(6.9, -3.6), rot: -1.0, y: 0, kind: 'stage', taken: null };        // Finn, by the fire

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
  table(-4.4, -0.3);
  table(-4.4, 2.7);
  table(4.4, 0.4);
  table(4.4, 3.2);
  addCollider(add(g, cyl(0.6, 0.6, 0.08, 12), PLANK, 4.4, 1.0, -2.2));                     // a round table by the fire
  add(g, cyl(0.1, 0.16, 0.96, 8), DARK, 4.4, 0.48, -2.2);
  for (const a of [Math.PI * 0.7, Math.PI * 1.3, Math.PI * 1.75]) {
    const sx = 4.4 + Math.sin(a) * 0.95, sz = -2.2 + Math.cos(a) * 0.95;
    add(g, cyl(0.24, 0.2, 0.08, 10), PLANK, sx, SEAT_Y - 0.04, sz);
    add(g, cyl(0.06, 0.08, SEAT_Y - 0.08, 6), DARK, sx, (SEAT_Y - 0.08) / 2, sz);
    seat(sx, sz, a + Math.PI, 'stool');
  }

  // --- stairs up to the rooms, along the left wall ---
  const steps = 10, run = 0.42, rise = H / steps;
  for (let i = 0; i < steps; i++) {
    const top = (i + 1) * rise, sz = ID / 2 - 0.5 - i * run;
    addCollider(add(g, box(1.1, top, run), PLANK, -IW / 2 + 0.55, top / 2, sz));
    add(g, box(1.1, 0.05, 0.08), DARK, -IW / 2 + 0.55, top - 0.02, sz + run / 2 - 0.04);
  }
  add(g, box(0.08, 1.0, 0.08), DARK, -IW / 2 + 1.15, 0.9, ID / 2 - 0.35);                   // newel post
  add(g, box(0.06, 0.06, Math.hypot(steps * run, H - 1)), DARK, -IW / 2 + 1.15, 1.0 + (H - 1) / 2 + 0.4, ID / 2 - 0.3 - steps * run / 2)
    .rotation.x = Math.atan2(H - 1, steps * run);                                         // handrail
  TAVERN.stairs = W(-IW / 2 + 1.7, ID / 2 - 0.7);

  // --- lanterns from the beams, a notice board by the door, a barrel or two ---
  const lampMat = mat(0xffe2a0, 0xffb040, 'lamp');
  glow(lampMat, 1.6);
  for (const [lx, lz] of [[-4.4, 1.2], [0, -1.2], [4.4, 1.8], [0, 3.2]]) {
    add(g, box(0.03, 0.6, 0.03), IRON, lx, H - 0.6, lz);
    add(g, box(0.28, 0.34, 0.28), IRON, lx, H - 1.05, lz);
    add(g, box(0.22, 0.28, 0.22), 0xffe2a0, lx, H - 1.05, lz).material = lampMat;
  }
  add(g, box(1.4, 1.0, 0.06), DARK, 2.6, 1.75, ID / 2 - 0.05);
  for (const [px, py, c] of [[2.25, 1.9, 0xefe6d2], [2.8, 1.95, 0xe8d9b5], [2.6, 1.55, 0xf2efe6], [3.05, 1.6, 0xd9c7a3]]) {
    add(g, box(0.36, 0.42, 0.02), c, px, py, ID / 2 - 0.09);
  }
  for (const [bx, bz] of [[7.4, 4.9], [6.8, 5.0]]) addCollider(add(g, cyl(0.4, 0.4, 1.0, 10), 0x8b5a2b, bx, 0.5, bz));

  TAVERN.standing = { ...W(0, 1.2), radius: 1.4 };   // no free seat: stand in the aisle
}
