import { scene } from '../engine/engine.js';
import { box } from '../engine/geometry.js';
import { add, addCollider, bake, group, proxyMesh } from '../engine/mesh.js';
import { HORSE_COLORS } from '../data/towns.js';
import { SPOTS, between, cyl, makeSign, spotFrom } from './common.js';
import { boundary } from './decor.js';
import { BEAM, DOOR, WOOD } from './buildings.js';
import { pitchedRoof } from './homes.js';
import { animals } from './animals.js';
import { horseModel } from './models.js';

// --- The stables by the gate (outside the village, east of the South Road) ---
export const STABLE = { w: 10, d: 6, h: 3.2 };
{
  const { w, d, h } = STABLE, PLANK = 0x8a6a48;
  const g = group();
  g.position.set(15.5, 0, 111.5);
  g.rotation.y = -Math.PI / 2;            // the open front looks at the road
  const proxy = [];
  const solid = (geo, color, x, y, z, collide = true) => {
    const m = add(g, geo, color, x, y, z);
    if (collide) addCollider(m, true);
    proxy.push(geo.clone().translate(x, y, z));
    return m;
  };
  solid(box(w, h, 0.3), PLANK, 0, h / 2, -d / 2 + 0.15);
  for (const sx of [-1, 1]) solid(box(0.3, h, d), PLANK, sx * (w / 2 - 0.15), h / 2, 0);
  for (const x of [-w / 2 + 0.15, -w / 6, w / 6, w / 2 - 0.15]) addCollider(add(g, box(0.3, h, 0.3), BEAM, x, h / 2, d / 2 - 0.15));
  add(g, box(w, 0.4, 0.3), BEAM, 0, h - 0.2, d / 2 - 0.15);
  for (const sx of [-1, 1]) {
    addCollider(add(g, box(0.15, 1.6, d - 0.6), PLANK, sx * w / 6, 0.8, -0.15));              // stall walls
    addCollider(add(g, box(w / 3 - 0.35, 1.25, 0.12), DOOR, sx * w / 3, 0.63, d / 2 - 0.1)); // half doors
    const hm = horseModel(HORSE_COLORS[sx < 0 ? 2 : 4]);                                       // a head over each door
    hm.root.position.set(sx * w / 3, 0, d / 2 - 1.55);
    hm.root.rotation.y = sx * 0.15;
    hm.root.parent = g;
  }
  for (const y of [0.25, 0.75]) add(g, box(1.3, 0.5, 0.85), 0xd9c27a, 0, y, -d / 2 + 0.9); // hay in the middle bay
  pitchedRoof(g, 0, 0, 'x', w, d, h, d * 0.42, 0x6e4b3a, PLANK, proxy);
  const sign = makeSign('Millbrook Stables', 3.2, 0.6);
  sign.position.set(0, h - 0.75, d / 2 + 0.05);
  sign.parent = g;
  addCollider(add(g, box(1.8, 0.45, 0.5), WOOD, w / 3, 0.22, d / 2 + 1.2));   // water trough
  add(g, box(1.6, 0.05, 0.35), 0x6a8aa0, w / 3, 0.46, d / 2 + 1.2);
  for (const x of [-4.4, -2.2]) addCollider(add(g, box(0.15, 1.1, 0.15), BEAM, x, 0.55, d / 2 + 2.4)); // hitching rail
  add(g, box(2.4, 0.1, 0.1), BEAM, -3.3, 1.0, d / 2 + 2.4);
  proxyMesh(g, proxy);
  SPOTS.stable = spotFrom(g, 1.6, d / 2 + 1.4);
  const t = spotFrom(g, -3.3, d / 2 + 1.7);
  STABLE.tether = { x: t.x, z: t.z, rot: Math.PI };          // where a bought horse waits for its rider

  // the paddock, with a few horses for sale grazing
  const [x0, x1, z0, z1] = [12, 21.5, 118.5, 127];
  for (const [ax, az, bx, bz] of [[x0, z0, x1, z0], [x0, z1, x1, z1], [x0, z0, x0, z1], [x1, z0, x1, z1]]) boundary(scene, ax, az, bx, bz, false, WOOD);
  for (const [hx, hz] of [[22.8, 116.5], [23.2, 119]]) addCollider(add(scene, cyl(0.9, 1.0, 1.3, 10), 0xd9c27a, hx, 0.65, hz)); // hay bales
  const bounds = { minX: x0 + 1.2, maxX: x1 - 1.2, minZ: z0 + 1.2, maxZ: z1 - 1.2 };
  [0x9a5a2a, 0x2a2420, 0xb08a5a].forEach((c, i) => {
    const hm = horseModel(c);
    bake(hm.root);
    hm.root.dynamic = true;
    const x = between(bounds.minX, bounds.maxX), z = bounds.minZ + i * 2.5;
    hm.root.position.set(x, 0, z);
    animals.push({ type: 'horse', root: hm.root, x, z, bounds, speed: 1.1, hop: false, target: null, wait: i * 2, phase: i * 2, moving: false });
  });
}
