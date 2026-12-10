import { colliders } from '../engine/mesh.js';
import { QuadTree } from '../engine/quadtree.js';
import { useOccluders } from '../engine/culling.js';

// ============================================================
//  COLLISION (resolves one axis at a time: X, then Z, then Y)
//  The boxes live in a quadtree, so each character only checks the few
//  boxes around it instead of every fence and wall in the village.
// ============================================================
let tree = null, indexed = 0;
const near = [];
function index() {
  if (tree && indexed === colliders.length) return;
  const all = { minX: Infinity, minZ: Infinity, maxX: -Infinity, maxZ: -Infinity };
  for (const b of colliders) {
    all.minX = Math.min(all.minX, b.min.x); all.minZ = Math.min(all.minZ, b.min.z);
    all.maxX = Math.max(all.maxX, b.max.x); all.maxZ = Math.max(all.maxZ, b.max.z);
  }
  tree = new QuadTree(all);
  for (const b of colliders) tree.insert({ b, box: { minX: b.min.x, minZ: b.min.z, maxX: b.max.x, maxZ: b.max.z } });
  indexed = colliders.length;
}
function around(x, z, r) {
  index();
  near.length = 0;
  return tree.queryRect(x - r, z - r, x + r, z + r, near);
}

function overlaps(c, b) {
  const e = 1e-4, r = c.radius, p = c.pos;
  return p.x - r < b.max.x - e && p.x + r > b.min.x + e &&
         p.y < b.max.y - e && p.y + c.height > b.min.y + e &&
         p.z - r < b.max.z - e && p.z + r > b.min.z + e;
}

export function moveAxis(c, axis, delta) {
  if (delta === 0) return;
  c.pos[axis] += delta;
  for (const { b } of around(c.pos.x, c.pos.z, c.radius + Math.abs(delta) + 0.1)) {
    if (!overlaps(c, b)) continue;
    if (axis === 'y') {
      if (delta < 0) { c.pos.y = b.max.y; c.grounded = true; }  // landed on top
      else           { c.pos.y = b.min.y - c.height; }          // hit the ceiling
      c.vel.y = 0;
    } else {
      c.pos[axis] = delta > 0 ? b.min[axis] - c.radius : b.max[axis] + c.radius;
      c.vel[axis] = 0;
      c.blocked = true;
    }
  }
}

export function pointBlocked(x, z, margin) {
  return around(x, z, margin + 0.1).some(({ b }) => b.min.y < 1.5 &&
    x > b.min.x - margin && x < b.max.x + margin && z > b.min.z - margin && z < b.max.z + margin);
}

// the same boxes hide people and animals behind them (see engine/culling.js)
useOccluders(colliders);
