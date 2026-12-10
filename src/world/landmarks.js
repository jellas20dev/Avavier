import { B, scene } from '../engine/engine.js';
import { box, cone } from '../engine/geometry.js';
import { add, addCollider, camBlockers, color3, group, toWorld } from '../engine/mesh.js';
import { Vec3 } from '../engine/vec3.js';
import { GATE_Z, SPOTS, cyl, makeSign, pick, spotFrom } from './common.js';
import { GREENS, boundary, flowerBed, scatter } from './decor.js';
import { BEAM, CHIMNEYS, STONE, WOOD, makeHouse } from './buildings.js';
import { furnishTavern } from './tavern.js';

// --- Tavern: "The Sleepy Boar" (north-west corner) ---
{
  const w = 13, d = 9;
  const g = makeHouse({ x: -24, z: -25, facing: [0, 1], w, d, h: 7, wall: 0xe8d9b5, roof: 0x6e4b3a, twoStory: true, hollow: true });
  furnishTavern(g, w, d, g.floorHeight);
  const sign = makeSign('The Sleepy Boar', 3.6, 0.8);
  sign.position.set(0, 2.95, d / 2 + 0.1);
  sign.parent = g;
  for (const [bx, bz] of [[-5.4, d / 2 + 1], [-4.5, d / 2 + 1.5], [5.4, d / 2 + 1.1]]) {
    addCollider(add(g, cyl(0.45, 0.45, 1.1, 10), WOOD, bx, 0.55, bz));
  }
  for (const sx of [-1, 1]) flowerBed(g, sx * 3.2, d / 2 + 0.7, 2.6, 0.9, { species: 'roses' });
  SPOTS.tavern = spotFrom(g, 2.2, d / 2 + 1.6);
}

// --- Chapel (north-east corner) ---
{
  const w = 8, d = 15;
  const g = makeHouse({ x: 28, z: -26, facing: [0, 1], w, d, h: 6.5, wall: 0xcfcac0, roof: 0x55606e, chimney: false });
  const tower = add(g, box(3.5, 14, 3.5), 0xc4bfb4, 0, 7, -5);
  const spire = add(g, cone(2.9, 5, 4), 0x55606e, 0, 16.5, -5);
  spire.rotation.y = Math.PI / 4;
  const emblem = add(g, cyl(0.55, 0.55, 0.08, 16), 0xe8c04a, 0, 3.6, d / 2 + 0.06, 0x5a4000);
  emblem.rotation.x = Math.PI / 2;
  camBlockers.push(tower);
  for (const sx of [-1, 1]) flowerBed(g, sx * 2.3, d / 2 + 0.7, 2.0, 0.9, { species: 'lilies' });
  SPOTS.chapel = spotFrom(g, 2.2, d / 2 + 1.6);
}

// --- Blacksmith's forge (south-east corner) ---
{
  const g = group();
  const W = 9, D = 6.5, H = 4.2;
  g.position.set(24, 0, 24);
  g.rotation.y = Math.PI; // open side faces north

  const posts = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) posts.push(add(g, box(0.35, H, 0.35), BEAM, sx * W / 2, H / 2, sz * D / 2));
  const roof = add(g, box(W + 0.8, 0.2, D + 1), 0x6e4b3a, 0, H + 0.3, 0);
  roof.rotation.x = 0.12;
  const backWall = add(g, box(W, H, 0.3), STONE, 0, H / 2, -D / 2);
  const forge = add(g, box(2.2, 1.1, 1.8), STONE, -2.6, 0.55, -2.0);
  add(g, box(1.7, 0.05, 1.3), 0xff6a1a, -2.6, 1.12, -2.0, 0xff4a00); // embers
  add(g, box(1, 5, 1), STONE, -2.6, 3.0, -2.4);                      // chimney
  CHIMNEYS.push(Object.assign(toWorld(g, new Vec3(-2.6, 5.7, -2.4)), { forge: true }));
  add(g, box(0.5, 0.6, 0.5), 0x3a3a3a, 1, 0.3, 0.8);                 // anvil base
  const anvil = add(g, box(1, 0.24, 0.45), 0x4a4a4a, 1, 0.72, 0.8);
  const barrel = add(g, cyl(0.5, 0.5, 1.1, 10), WOOD, 3.5, 0.55, -2.2);
  const glow = new B.PointLight('forge', new B.Vector3(-2.6, 2, -1.2), scene);
  glow.diffuse = color3(0xff7a2a);
  glow.specular = new B.Color3(0, 0, 0);
  glow.intensity = 1.1;
  glow.range = 14;
  glow.parent = g;

  for (const m of [...posts, backWall, forge, anvil, barrel]) addCollider(m);
  camBlockers.push(roof, backWall);
  SPOTS.forge = spotFrom(g, 1, -0.1);
}

// --- Farm with fence and haystacks (south-west corner) ---
{
  const [fx, fz, s] = [-26, 26, 5.5];
  boundary(scene, fx - s, fz - s, fx + s, fz - s, false, WOOD);
  boundary(scene, fx - s, fz + s, fx + s, fz + s, false, WOOD);
  boundary(scene, fx - s, fz - s, fx - s, fz + s, false, WOOD);
  boundary(scene, fx + s, fz - s, fx + s, fz - 1.2, false, WOOD);  // gap in the east side = entrance
  boundary(scene, fx + s, fz + 1.2, fx + s, fz + s, false, WOOD);
  for (const [hx, hz] of [[-29.5, 22.5], [-28.5, 29.5], [-22.8, 22.8]]) {
    addCollider(add(scene, cyl(1.0, 1.1, 1.5, 10), 0xd9c27a, hx, 0.75, hz));
  }
}

// --- Village gate on the south road ---
{
  for (const sx of [-1, 1]) {
    addCollider(add(scene, box(0.6, 6, 0.6), BEAM, sx * 4.4, 3, GATE_Z));
    scatter('bush', pick(GREENS), sx * 5.8, 0.5, GATE_Z + 1.3, 0.8);
  }
  add(scene, box(9.8, 0.45, 0.6), BEAM, 0, 5.9, GATE_Z);
  const sign = makeSign('Millbrook', 3.8, 1.0);
  sign.position.set(0, 5.0, GATE_Z);
  SPOTS.gate = { x: 6, z: GATE_Z - 1, rot: 0 };
}
