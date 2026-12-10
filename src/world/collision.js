import { colliders } from '../engine/mesh.js';

// ============================================================
//  COLLISION (resolves one axis at a time: X, then Z, then Y)
// ============================================================
function overlaps(c, b) {
  const e = 1e-4, r = c.radius, p = c.pos;
  return p.x - r < b.max.x - e && p.x + r > b.min.x + e &&
         p.y < b.max.y - e && p.y + c.height > b.min.y + e &&
         p.z - r < b.max.z - e && p.z + r > b.min.z + e;
}

export function moveAxis(c, axis, delta) {
  if (delta === 0) return;
  c.pos[axis] += delta;
  for (const b of colliders) {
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
  return colliders.some(b => b.min.y < 1.5 &&
    x > b.min.x - margin && x < b.max.x + margin && z > b.min.z - margin && z < b.max.z + margin);
}
