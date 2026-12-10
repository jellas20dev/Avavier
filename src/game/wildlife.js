import { turnToward } from '../world/common.js';
import { SHELTERING, bees } from '../world/animals.js';
import { gameTime } from './time.js';
import { darkness } from './sky.js';
import { climate } from './weather.js';
import { actorVisible } from '../engine/culling.js';

// ============================================================
//  WILDLIFE — animals wander their pens (and take shelter), bees buzz
//  around the hives on warm days. The bodies are built in world/animals.js.
// ============================================================
 // go into the coop / hutch
export function updateAnimal(a, dt, time) {
  const away = SHELTERING.has(a.type) && (climate.rain > 0.3 || climate.snow > 0.3 || darkness > 0.7);
  a.away = away;
  if (away) return;
  a.moving = false;
  if (a.wait > 0) a.wait -= dt;
  else {
    const b = a.bounds;
    a.target ??= { x: b.minX + Math.random() * (b.maxX - b.minX), z: b.minZ + Math.random() * (b.maxZ - b.minZ) };
    const dx = a.target.x - a.x, dz = a.target.z - a.z, dist = Math.hypot(dx, dz);
    if (dist < 0.1) { a.target = null; a.wait = 1 + Math.random() * 4; }
    else {
      const step = Math.min(dist, a.speed * dt);
      a.x += dx / dist * step; a.z += dz / dist * step;
      turnToward(a.root, Math.atan2(dx, dz), dt * 5);
      a.moving = true;
    }
  }
  const hop = a.hop && a.moving ? Math.abs(Math.sin(time * 10 + a.phase)) * 0.12 : 0;
  a.root.position.set(a.x, hop, a.z);
  a.root.rotation.x = a.moving ? 0 : Math.max(0, Math.sin(time * 1.5 + a.phase)) * 0.15; // grazing / pecking
}
// Once the camera has moved: animals out of view, far away or behind a house aren't drawn
export function cullAnimals(list) {
  for (const a of list) a.root.setEnabled(!a.away && actorVisible(a.x, 0, a.z, 1.4));
}
export function updateBees(time) {
  // bees stay in the hive in winter, in the cold, in the rain and at night
  const out = gameTime.cal.season !== 'winter' && climate.temp > 10 && climate.rain < 0.2 && darkness < 0.5;
  for (const b of bees) b.m.setEnabled(out);
  if (!out) return;
  for (const b of bees) {
    const t = time * b.speed + b.phase;
    b.m.position.set(b.x + Math.cos(t) * b.r, b.y + Math.sin(t * 1.7) * 0.25, b.z + Math.sin(t) * b.r);
  }
}
