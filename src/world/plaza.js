import { scene } from '../engine/engine.js';
import { box, sphere } from '../engine/geometry.js';
import { add, addCollider, group } from '../engine/mesh.js';
import { PLAZA_RADIUS, SPOTS, cyl, pick, prismGeo, rand, spotFrom } from './common.js';
import { flowerBed } from './decor.js';
import { BEAM, STONE, WOOD } from './buildings.js';

// ============================================================
//  PLAZA: WELL, PLANTERS, MARKET STALLS, BENCHES, LAMPS
// ============================================================
// Well in the center, with flower planters around it
{
  const g = group();
  g.scaling.setAll(1.3);
  const ring = add(g, cyl(1.2, 1.25, 0.9, 12), STONE, 0, 0.45, 0);
  add(g, cyl(1.0, 1.0, 0.04, 12), 0x2a4a6a, 0, 0.88, 0);
  for (const sx of [-1, 1]) add(g, box(0.15, 2.2, 0.15), BEAM, sx * 1.1, 1.1, 0);
  add(g, box(0.08, 0.08, 2.4), BEAM, 0, 1.7, 0).rotation.y = Math.PI / 2;
  add(g, prismGeo(1.3, 0.8, 2.8), 0x8a3b2e, 0, 2.2, 0).rotation.y = Math.PI / 2;
  addCollider(ring);
  const plazaFlowers = ['tulips', 'roses', 'daisies', 'lavender'];
  for (let i = 0; i < 4; i++) {
    const a = (i + 0.5) * Math.PI / 2;
    addCollider(flowerBed(scene, Math.sin(a) * 4.6, Math.cos(a) * 4.6, 1.8, 1.8, { height: 0.5, color: STONE, species: plazaFlowers[i] }));
  }
  SPOTS.well = { x: 0, z: 3.0, rot: 0 };
}

// What each stall sells: returns [geometry, color, emissive]
function goodsFor(type) {
  switch (type) {
    case 'bread': return () => [sphere(0.16, 6, 4).scale(1.5, 0.8, 1), 0xc8873f, 0];
    case 'fruit': return () => [sphere(0.12, 6, 4), pick([0xc0392b, 0x8fbf3a, 0xe8c04a]), 0];
    case 'fish':  return () => [box(0.45, 0.1, 0.15), 0x9fb3c0, 0];
    case 'cloth': return () => [box(0.4, 0.12, 0.3), pick([0x7a3a7a, 0xb5654a, 0x8aa04a, 0xd8a03a]), 0];
    case 'herbs': return () => {
      const c = pick([0x8a3ac0, 0x3ac08a, 0xc03a6a]);
      return [cyl(0.06, 0.09, 0.3, 6), c, c]; // glowing potion bottles
    };
  }
}

// Market stall that faces the plaza center. The merchant stands behind it.
function makeStall(name, x, z, canopyColor, goods) {
  const g = group();
  g.position.set(x, 0, z);
  g.rotation.y = Math.atan2(-x, -z);

  const table = add(g, box(2.4, 0.9, 1), WOOD, 0, 0.45, 0);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(g, box(0.12, 2.3, 0.12), BEAM, sx * 1.15, 1.15, sz * 0.45);
  const canopy = group();
  canopy.position.set(0, 2.3, 0);
  canopy.rotation.x = 0.18;
  canopy.parent = g;
  for (let i = 0; i < 4; i++) add(canopy, box(0.7, 0.08, 1.7), i % 2 ? 0xf2ead8 : canopyColor, -1.05 + i * 0.7, 0, 0);

  const make = goodsFor(goods);
  for (let i = 0; i < 8; i++) {
    const [geo, color, emissive] = make();
    const item = add(g, geo, color, -0.9 + (i % 4) * 0.6, 0.98 + (goods === 'herbs' ? 0.08 : 0), i < 4 ? 0.2 : -0.2, emissive);
    item.rotation.y = rand() * Math.PI;
  }
  const crate = add(g, box(0.7, 0.7, 0.7), 0xa57c4b, 1.7, 0.35, -0.3);

  addCollider(table);
  addCollider(crate);
  SPOTS[name] = spotFrom(g, 0, -1.0);
}
makeStall('bread', -9,  9, 0xc0392b, 'bread');
makeStall('fruit',  9,  9, 0x2e7d32, 'fruit');
makeStall('fish',   9, -9, 0x2e5d8a, 'fish');
makeStall('cloth', -9, -9, 0x7a3a7a, 'cloth');
makeStall('herbs', -24, 7.5, 0x2a2a3a, 'herbs'); // a bit off the square... on purpose

// Benches (with small planters) and lamp posts around the plaza edge
for (let i = 0; i < 8; i++) {
  const a = (i + 0.5) * Math.PI / 4;

  const bench = group();
  bench.position.set(Math.sin(a) * 17.5, 0, Math.cos(a) * 17.5);
  bench.rotation.y = a + Math.PI; // faces the center
  const seat = add(bench, box(2.2, 0.12, 0.6), WOOD, 0, 0.5, 0);
  add(bench, box(2.2, 0.6, 0.1), WOOD, 0, 0.85, -0.3);
  for (const sx of [-1, 1]) add(bench, box(0.12, 0.5, 0.5), BEAM, sx * 0.95, 0.25, 0);
  addCollider(seat);
  for (const sx of [-1, 1]) addCollider(flowerBed(bench, sx * 1.7, 0, 0.8, 0.8, { height: 0.5, color: STONE, species: 'roses' }));

  const r = PLAZA_RADIUS - 1, x = Math.sin(a) * r, z = Math.cos(a) * r;
  addCollider(add(scene, box(0.18, 4, 0.18), 0x2a2a2a, x, 2, z));
  add(scene, box(0.4, 0.5, 0.4), 0xffd27a, x, 4.1, z, 0xffb340);
  add(scene, box(0.55, 0.1, 0.55), 0x2a2a2a, x, 4.4, z);
}

// Crates and barrels scattered around
for (const [x, z] of [[12.5, 4], [13.2, 5], [-13, -4], [4, -14], [21, 5.2], [-24.5, -4.2]]) {
  addCollider(rand() > 0.5
    ? add(scene, box(0.7, 0.7, 0.7), 0xa57c4b, x, 0.35, z)
    : add(scene, cyl(0.35, 0.35, 0.9, 10), WOOD, x, 0.45, z));
}
