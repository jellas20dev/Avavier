import { box, cone } from '../engine/geometry.js';
import { add, bake, group } from '../engine/mesh.js';
import { Vec3 } from '../engine/vec3.js';
import { cyl } from './common.js';

// ============================================================
//  CHARACTERS (player and NPCs share the same body builder)
//  Feet are at y = 0 of the root; the character faces +Z
// ============================================================
export function createHumanoid(look = {}) {
  const L = { skin: 0xf1c27d, shirt: 0x3b6fd8, pants: 0x2d2d3a, shoes: 0x3a2a1c, scale: 1, ...look };
  const root = group();
  const body = group(); // separate so we can squash/stretch without touching physics
  body.parent = root;

  // Limbs: the pivot sits at the joint (shoulder/hip) so rotation looks natural
  const limb = (color, x, y, len, thick, endColor, endLen) => {
    const pivot = group();
    pivot.position.set(x, y, 0);
    pivot.parent = body;
    add(pivot, box(thick, len, thick), color, 0, -len / 2, 0);
    add(pivot, box(thick + 0.02, endLen, thick + 0.04), endColor, 0, -len - endLen / 2, 0.02);
    return pivot;
  };

  add(body, box(0.6, 0.7, 0.35), L.shirt, 0, 1.15, 0);           // torso
  add(body, box(0.62, 0.08, 0.37), 0x3a2a1c, 0, 0.84, 0);        // belt
  if (L.apron) add(body, box(0.5, 0.72, 0.04), 0xf0ece0, 0, 0.95, 0.19);
  if (L.dress) add(body, cyl(0.3, 0.45, 0.65, 8), L.shirt, 0, 0.55, 0);

  const head = add(body, box(0.45, 0.45, 0.45), L.skin, 0, 1.75, 0);
  add(head, box(0.08, 0.1, 0.02), 0x222222, -0.1, 0.03, 0.23);   // eyes (show the front)
  add(head, box(0.08, 0.1, 0.02), 0x222222,  0.1, 0.03, 0.23);
  if (L.hair) {
    add(head, box(0.49, 0.12, 0.49), L.hair, 0, 0.26, 0);
    add(head, box(0.49, 0.35, 0.1), L.hair, 0, 0.06, -0.2);
  }
  if (L.beard) add(head, box(0.4, 0.2, 0.08), L.beard, 0, -0.15, 0.23);
  const hc = L.hatColor ?? 0x6b4a2b;
  switch (L.hat) {
    case 'cap':    add(head, box(0.5, 0.12, 0.5), hc, 0, 0.28, 0); add(head, box(0.5, 0.04, 0.2), hc, 0, 0.24, 0.3); break;
    case 'wide':   add(head, cyl(0.5, 0.5, 0.04, 12), hc, 0, 0.25, 0); add(head, cone(0.25, 0.5, 8), hc, 0, 0.5, 0); break;
    case 'hood':   add(head, box(0.53, 0.53, 0.5), hc, 0, 0.04, -0.1); break;
    case 'helmet': add(head, box(0.5, 0.22, 0.5), 0x9aa0a6, 0, 0.17, 0); add(head, box(0.06, 0.2, 0.04), 0x9aa0a6, 0, 0, 0.25); break;
    case 'chef':   add(head, cyl(0.2, 0.2, 0.3, 10), 0xffffff, 0, 0.38, 0); add(head, cyl(0.27, 0.2, 0.14, 10), 0xffffff, 0, 0.58, 0); break;
  }

  const armL = limb(L.shirt, -0.4, 1.45, 0.53, 0.18, L.skin, 0.12);
  const armR = limb(L.shirt,  0.4, 1.45, 0.53, 0.18, L.skin, 0.12);
  const legL = limb(L.pants, -0.15, 0.8, 0.68, 0.22, L.shoes, 0.12);
  const legR = limb(L.pants,  0.15, 0.8, 0.68, 0.22, L.shoes, 0.12);

  // fewer draw calls: each moving part becomes one mesh (colors kept per vertex)
  for (const part of [head, armL, armR, legL, legR]) bake(part);
  bake(body, [head, armL, armR, legL, legR]);
  root.scaling.setAll(L.scale);
  return { root, body, head, armL, armR, legL, legR, scale: L.scale };
}

export function makeCharacter(look, x, z, rot = 0) {
  const rig = createHumanoid(look);
  rig.root.rotation.y = rot;
  return {
    rig, pos: new Vec3(x, 0, z), vel: new Vec3(),
    radius: 0.35 * rig.scale, height: 1.9 * rig.scale,
    grounded: true, blocked: false, walkPhase: 0, squash: 0, seed: Math.random() * 100,
  };
}

// Procedural animation: walk cycle, idle breathing, jump pose, squash & stretch
export function animateRig(c, dt, time) {
  const r = c.rig, speed = Math.hypot(c.vel.x, c.vel.z), t = Math.min(1, dt * 10);
  const approach = (obj, prop, target) => { obj[prop] += (target - obj[prop]) * t; };
  if (c.grounded) {
    if (speed > 0.2) {
      c.walkPhase += (speed * 1.8 + 3) * dt;
      const amp = Math.min(0.9, speed * 0.2 + 0.25), s = Math.sin(c.walkPhase);
      r.legL.rotation.x = s * amp;
      r.legR.rotation.x = -s * amp;
      r.armL.rotation.x = -s * amp * 0.8;
      r.armR.rotation.x = s * amp * 0.8;
      r.body.position.y = Math.abs(Math.cos(c.walkPhase)) * 0.06 * amp;
    } else {
      for (const limb of [r.legL, r.legR, r.armL, r.armR]) approach(limb.rotation, 'x', 0);
      r.body.position.y = Math.sin(time * 2 + c.seed) * 0.012; // breathing
    }
    approach(r.armL.rotation, 'z', 0);
    approach(r.armR.rotation, 'z', 0);
  } else {
    approach(r.legL.rotation, 'x', -0.5);
    approach(r.legR.rotation, 'x', 0.3);
    approach(r.armL.rotation, 'x', -0.3);
    approach(r.armR.rotation, 'x', -0.3);
    approach(r.armL.rotation, 'z', -0.6);
    approach(r.armR.rotation, 'z', 0.6);
    r.body.position.y = 0;
  }
  c.squash *= Math.exp(-dt * 10);
  r.body.scaling.set(1 + c.squash * 0.5, 1 - c.squash, 1 + c.squash * 0.5);
}
