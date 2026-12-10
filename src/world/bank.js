import { box } from '../engine/geometry.js';
import { add, addCollider } from '../engine/mesh.js';
import { SPOTS, cyl, makeSign, spotFrom } from './common.js';
import { WOOD, makeHouse } from './buildings.js';

// --- The Counting House (the bank), north of the plaza ---
{
  const w = 9, d = 6;
  const g = makeHouse({ x: 12.5, z: -25, facing: [0, 1], w, d, h: 5.2, wall: 0xd6d0c2, roof: 0x4a5560, shutter: 0x2a4a3a });
  const sign = makeSign('Counting House', 3.4, 0.7);
  sign.position.set(0, 3.25, d / 2 + 0.1);
  sign.parent = g;
  for (const sx of [-1, 1]) addCollider(add(g, box(0.6, 3.6, 0.6), 0xe8e2d4, sx * 1.6, 1.8, d / 2 + 0.5)); // pillars
  const coin = add(g, cyl(0.45, 0.45, 0.08, 16), 0xe8c04a, 0, 4.3, d / 2 + 0.06, 0x5a4000);
  coin.rotation.x = Math.PI / 2;
  addCollider(add(g, box(1.6, 1.0, 0.7), WOOD, -2.6, 0.5, d / 2 + 1.9));     // the banker's desk
  add(g, box(0.5, 0.12, 0.35), 0xe8e2d0, -2.4, 1.06, d / 2 + 1.9);          // the ledger book
  add(g, cyl(0.12, 0.12, 0.12, 8), 0xe8c04a, -3.0, 1.06, d / 2 + 1.9);       // a stack of coins
  SPOTS.bank = spotFrom(g, -2.6, d / 2 + 1.0);
}
