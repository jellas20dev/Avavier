import { box } from '../engine/geometry.js';
import { add, bake, group, mat, meshOf } from '../engine/mesh.js';
import { ANIMALS } from '../data/villagers.js';
import { pick, rand } from './common.js';

// ============================================================
//  ANIMALS (wander inside their pens)
// ============================================================
export const animals = [];
const legs = (root, color, xs, zs, h, t) => { for (const x of xs) for (const z of zs) add(root, box(t, h, t), color, x, h / 2, z); };
const ANIMAL_BODIES = {
  chicken(r, c) {
    add(r, box(0.28, 0.26, 0.38), c, 0, 0.3, 0); add(r, box(0.2, 0.15, 0.08), c, 0, 0.4, -0.2);
    add(r, box(0.16, 0.18, 0.16), c, 0, 0.48, 0.18); add(r, box(0.05, 0.08, 0.12), 0xc0392b, 0, 0.6, 0.18);
    add(r, box(0.06, 0.05, 0.08), 0xe8a03a, 0, 0.47, 0.3); legs(r, 0xe8a03a, [-0.07, 0.07], [0], 0.17, 0.04);
  },
  goose(r, c) {
    add(r, box(0.36, 0.32, 0.6), c, 0, 0.38, 0); add(r, box(0.1, 0.42, 0.1), c, 0, 0.7, 0.26);
    add(r, box(0.13, 0.12, 0.22), c, 0, 0.92, 0.32); add(r, box(0.07, 0.05, 0.12), 0xe8a03a, 0, 0.9, 0.46);
    legs(r, 0xe8a03a, [-0.08, 0.08], [0], 0.22, 0.05);
  },
  rabbit(r, c) {
    add(r, box(0.28, 0.26, 0.42), c, 0, 0.2, 0); add(r, box(0.22, 0.2, 0.2), c, 0, 0.32, 0.22);
    for (const sx of [-1, 1]) add(r, box(0.06, 0.22, 0.04), c, sx * 0.06, 0.5, 0.2);
    add(r, box(0.1, 0.1, 0.06), 0xf2f2f2, 0, 0.22, -0.23);
  },
  pig(r, c) {
    add(r, box(0.6, 0.5, 1.0), c, 0, 0.55, 0); add(r, box(0.45, 0.4, 0.35), c, 0, 0.6, 0.6);
    add(r, box(0.22, 0.16, 0.08), 0xd88880, 0, 0.55, 0.8);
    for (const sx of [-1, 1]) add(r, box(0.12, 0.12, 0.04), c, sx * 0.15, 0.85, 0.55);
    legs(r, c, [-0.2, 0.2], [-0.32, 0.32], 0.3, 0.14);
  },
  sheep(r, c) {
    add(r, box(0.75, 0.6, 1.0), c, 0, 0.7, 0); add(r, box(0.3, 0.36, 0.36), 0x2a2a2a, 0, 0.85, 0.6);
    legs(r, 0x2a2a2a, [-0.22, 0.22], [-0.3, 0.3], 0.42, 0.12);
  },
  goat(r, c) {
    add(r, box(0.5, 0.45, 0.9), c, 0, 0.72, 0); add(r, box(0.28, 0.32, 0.38), c, 0, 0.98, 0.55);
    for (const sx of [-1, 1]) add(r, box(0.06, 0.28, 0.06), 0xd8c8a8, sx * 0.08, 1.2, 0.45).rotation.x = -0.5;
    add(r, box(0.08, 0.14, 0.06), 0xd8d0c0, 0, 0.8, 0.72);
    legs(r, c, [-0.17, 0.17], [-0.3, 0.3], 0.5, 0.1);
  },
};
export function spawnAnimal(type, x, z, bounds) {
  const A = ANIMALS[type], root = group();
  ANIMAL_BODIES[type](root, pick(A.colors));
  bake(root); // one mesh per animal
  root.position.set(x, 0, z);
  root.rotation.y = rand() * Math.PI * 2;
  root.dynamic = true;
  animals.push({ type, root, x, z, bounds, speed: A.speed, hop: A.hop, target: null, wait: rand() * 3, phase: rand() * 6, moving: false });
}
export const SHELTERING = new Set(['chicken', 'rabbit', 'goose']);

// Bees buzzing around hives
export const bees = [];
export function spawnBees(x, y, z) {
  for (let i = 0; i < 4; i++) {
    const m = meshOf(box(0.07, 0.06, 0.09), mat(0xe8c04a));
    m.dynamic = true;
    bees.push({ m, x, y, z, r: 0.4 + rand() * 0.6, speed: 2 + rand() * 2, phase: rand() * 6 });
  }
}
