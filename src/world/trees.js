import { scene } from '../engine/engine.js';
import { box, cone } from '../engine/geometry.js';
import { add, addCollider, mat } from '../engine/mesh.js';
import { ROAD_WIDTH, pick, rand } from './common.js';
import { LOTS } from './lots.js';

// ============================================================
//  TREES around the village (the trunk has collision)
// ============================================================
function tree(x, z) {
  const s = 1 + rand() * 0.8;
  addCollider(add(scene, box(0.5 * s, 1.6 * s, 0.5 * s), 0x6b4a2b, x, 0.8 * s, z));
  const c = pick([0x3f8f4a, 0x357a3f, 0x4a9a4a]);
  add(scene, cone(1.6 * s, 3.2 * s, 7), c, x, 3.1 * s, z).material = mat(c, 0, 'foliage');
}
LOTS.push({ minX: 2, maxX: 24, minZ: 103, maxZ: 129 }); // the stables and paddock by the gate
for (let placed = 0, tries = 0; placed < 170 && tries < 4000; tries++) {
  const a = rand() * Math.PI * 2, r = 30 + rand() * 110;
  const x = Math.cos(a) * r, z = Math.sin(a) * r;
  const offRoad = Math.abs(x) > ROAD_WIDTH && Math.abs(z) > ROAD_WIDTH;
  const outsideVillage = r > 100 || (Math.abs(x) > 26 && Math.abs(z) > 26 && r > 46);
  const inLot = LOTS.some(b => x > b.minX - 2.5 && x < b.maxX + 2.5 && z > b.minZ - 2.5 && z < b.maxZ + 2.5);
  if (offRoad && outsideVillage && !inLot) { tree(x, z); placed++; }
}
