import { B, scene } from '../engine/engine.js';
import { box, cone, cylinder, icosahedron } from '../engine/geometry.js';
import { add, addCollider, mat, meshOf, realize, toWorld } from '../engine/mesh.js';
import { CULL, addStatic, meshBox } from '../engine/culling.js';
import { FLOWERS } from '../data/villagers.js';
import { pick, rand, tmpV } from './common.js';

// ============================================================
//  SMALL DECORATIONS (flowers, bushes, crops, fruit)
//  Drawn with instancing: thousands of copies cost about one mesh each
// ============================================================
const INSTANCE_GEOS = {
  flower:  icosahedron(0.11),
  leaf:    icosahedron(0.17),
  bush:    icosahedron(1),
  crop:    cone(0.18, 0.45, 5),
  stem:    cylinder(0.025, 0.025, 1, 4).translate(0, 0.5, 0),
  cup:     cone(0.09, 0.18, 6).rotateX(Math.PI),
  disc:    cylinder(0.11, 0.11, 0.03, 8),
  sunHead: cylinder(0.24, 0.24, 0.06, 10).rotateX(Math.PI / 2 - 0.35),
  spike:   cone(0.045, 0.32, 5),
  fruit:   icosahedron(0.09),
  center:  icosahedron(0.09),
};
export const instancedMeshes = [];
const instanceData = new Map();
// s: uniform scale or [x, y, z]
export function scatter(kind, color, x, y, z, s = 1, rotY = rand() * Math.PI * 2) {
  const key = kind + ':' + color;
  if (!instanceData.has(key)) instanceData.set(key, { kind, color, items: [] });
  instanceData.get(key).items.push(x, y, z, ...(Array.isArray(s) ? s : [s, s, s]), rotY);
}
// One mesh per kind, color and chunk of the map, drawn many times (thin
// instances). Chunks out of view are skipped, and the small things (flowers,
// crops) aren't drawn at all past SMALL_RANGE: from there they're a pixel or two.
const SMALL_RANGE = 85;
export function buildInstances() {
  const q = new B.Quaternion(), mx = new B.Matrix(), sc = new B.Vector3(), tr = new B.Vector3();
  const parts = [];
  for (const { kind, color, items } of instanceData.values()) {
    const byChunk = new Map();
    for (let o = 0; o < items.length; o += 7) {
      const key = Math.floor(items[o] / CULL.chunkSize) + ',' + Math.floor(items[o + 2] / CULL.chunkSize);
      if (!byChunk.has(key)) byChunk.set(key, []);
      byChunk.get(key).push(o);
    }
    for (const list of byChunk.values()) parts.push({ kind, color, items, list });
  }
  for (const { kind, color, items, list } of parts) {
    const n = list.length, buf = new Float32Array(n * 16);
    for (let i = 0; i < n; i++) {
      const o = list[i];
      B.Quaternion.FromEulerAnglesToRef(0, items[o + 6], 0, q);
      B.Matrix.ComposeToRef(sc.set(items[o + 3], items[o + 4], items[o + 5]), q, tr.set(items[o], items[o + 1], items[o + 2]), mx);
      mx.copyToArray(buf, i * 16);
    }
    const m = meshOf(INSTANCE_GEOS[kind].clone(), mat(color, 0, kind === 'bush' ? 'bush' : '')); // own copy: instance buffers live on the geometry
    m.castShadow = kind === 'bush';
    m.receiveShadow = true;
    m.noMerge = true;
    realize(m);
    m.thinInstanceSetBuffer('matrix', buf, 16, true);
    m.isPickable = false;
    m.freezeWorldMatrix();
    addStatic(m, meshBox(m), { range: kind === 'bush' ? Infinity : SMALL_RANGE });
    instancedMeshes.push({ kind, color, mesh: m });
  }
}

export const GREENS = [0x3f7a3a, 0x4a8a3f, 0x356b30];
const STEM_GREEN = 0x4a7a2a;

// One flower of a species at a world position (y = soil surface)
function plantFlower(species, color, x, y, z) {
  const shape = species === 'herbs' ? 'herbs' : FLOWERS[species].shape;
  switch (shape) {
    case 'bush':
      scatter('leaf', pick(GREENS), x, y + 0.1, z, 0.8 + rand() * 0.5);
      scatter('flower', color, x, y + 0.27 + rand() * 0.08, z, 0.8 + rand() * 0.5);
      break;
    case 'tall': {
      const h = 1.2 + rand() * 0.5;
      scatter('stem', STEM_GREEN, x, y, z, [1, h, 1]);
      scatter('leaf', pick(GREENS), x, y + h * 0.4, z, 0.7);
      scatter('sunHead', color, x, y + h, z, 1, (rand() - 0.5) * 0.6); // all face roughly the same way
      break;
    }
    case 'spike':
      scatter('leaf', pick(GREENS), x, y + 0.06, z, 0.6);
      for (let i = 0; i < 3; i++) scatter('spike', color, x + (rand() - 0.5) * 0.14, y + 0.32, z + (rand() - 0.5) * 0.14, 0.8 + rand() * 0.4);
      break;
    case 'cup':
      scatter('stem', STEM_GREEN, x, y, z, [1, 0.4, 1]);
      scatter('cup', color, x, y + 0.46, z);
      break;
    case 'disc':
      scatter('leaf', pick(GREENS), x, y + 0.06, z, 0.6);
      scatter('disc', color, x, y + 0.22, z);
      scatter('center', 0xf2c12e, x, y + 0.24, z, 0.5);
      break;
    case 'bigcup':
      scatter('leaf', pick(GREENS), x, y + 0.08, z, 0.7);
      scatter('stem', STEM_GREEN, x, y, z, [1, 0.6, 1]);
      scatter('cup', color, x, y + 0.7, z, 1.5);
      break;
    case 'herbs':
      scatter('leaf', pick([0x5a8a3a, 0x7a9a5a, 0x4a7a4a]), x, y + 0.1, z, 0.7 + rand() * 0.4);
      if (rand() < 0.4) scatter('spike', pick([0xb8a8d8, 0xf0f0f0, 0x8a7ab8]), x, y + 0.28, z, 0.6);
      break;
  }
}

// A flower bed (or a stone planter / window box, with height, y and color). Returns its base mesh.
export function flowerBed(parent, x, z, w, d, { height = 0.25, y = 0, color = 0x5a3d26, species = 'roses', colors } = {}) {
  const base = add(parent, box(w, height, d), color, x, y + height / 2, z);
  const palette = colors ?? (species === 'herbs' ? [0] : FLOWERS[species].colors);
  const step = species !== 'herbs' && FLOWERS[species].shape === 'tall' ? 0.55 : 0.36;
  for (let fx = -w / 2 + 0.2; fx <= w / 2 - 0.15; fx += step) {
    for (let fz = -d / 2 + 0.15; fz <= d / 2 - 0.1; fz += step) {
      if (rand() < 0.12) continue;
      const p = toWorld(parent, tmpV.set(x + fx + (rand() - 0.5) * 0.12, y + height, z + fz + (rand() - 0.5) * 0.12));
      plantFlower(species, pick(palette), p.x, p.y, p.z);
    }
  }
  return base;
}

// A straight hedge or wooden fence (axis-aligned, in the parent's local space). Blocks characters.
export function boundary(parent, x1, z1, x2, z2, hedge, fenceColor = 0xd8cfb8) {
  const len = Math.hypot(x2 - x1, z2 - z1);
  if (len < 0.3) return;
  const alongX = Math.abs(x2 - x1) > Math.abs(z2 - z1);
  const cx = (x1 + x2) / 2, cz = (z1 + z2) / 2;
  if (hedge) {
    const c = pick(GREENS), m = add(parent, alongX ? box(len, 0.9, 0.6) : box(0.6, 0.9, len), c, cx, 0.45, cz);
    m.material = mat(c, 0, 'foliage');
    addCollider(m);
    return;
  }
  const n = Math.max(1, Math.round(len / 1.2));
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    add(parent, box(0.14, 1.0, 0.14), fenceColor, x1 + (x2 - x1) * t, 0.5, z1 + (z2 - z1) * t);
  }
  for (const y of [0.35, 0.75]) add(parent, alongX ? box(len, 0.1, 0.07) : box(0.07, 0.1, len), fenceColor, cx, y, cz);
  hitBox(parent, cx, 0.5, cz, alongX ? len : 0.25, 1.0, alongX ? 0.25 : len);
}

// Invisible collision box in a parent's local space
export function hitBox(parent, x, y, z, w, h, d) {
  const hit = meshOf(box(w, h, d));
  hit.position.set(x, y, z);
  if (parent !== scene) hit.parent = parent;
  addCollider(hit);
  hit.dispose();
}
