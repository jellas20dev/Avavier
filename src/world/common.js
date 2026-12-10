import { B, scene } from '../engine/engine.js';
import { box, cylinder, plane, prism } from '../engine/geometry.js';
import { add, group, meshOf, toWorld } from '../engine/mesh.js';
import { Vec3 } from '../engine/vec3.js';

// ============================================================
//  HELPERS
// ============================================================
// (materials, add(), colliders and camera blockers live in engine/mesh.js)
export const cyl = (rt, rb, h, seg = 10) => cylinder(rt, rb, h, seg);

// Seeded random, so the village looks the same every time
let seed = 7;
export const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export const pick = (arr) => arr[Math.floor(rand() * arr.length)];

// Named places where 'stand' NPCs live: { x, z, rot }
export const SPOTS = {};
export function spotFrom(group, lx, lz, lrot = 0) {
  const p = toWorld(group, new Vec3(lx, 0, lz));
  return { x: p.x, z: p.z, rot: group.rotation.y + lrot };
}

// Triangular prism (for roofs). Slopes along X, gables face ±Z
export const prismGeo = prism;

// Wooden sign with text drawn on a canvas
export function makeSign(text, w, h) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = Math.round(512 * h / w);
  const g = c.getContext('2d');
  g.fillStyle = '#5a3d26'; g.fillRect(0, 0, c.width, c.height);
  g.strokeStyle = '#3a2616'; g.lineWidth = 12; g.strokeRect(6, 6, c.width - 12, c.height - 12);
  g.fillStyle = '#f3e2b3'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `bold ${Math.floor(c.height * 0.45)}px Georgia, serif`;
  g.fillText(text, c.width / 2, c.height / 2 + 4);
  const tex = new B.DynamicTexture('sign', c, scene, true);
  tex.update(true);
  const face = new B.StandardMaterial('sign', scene);
  face.diffuseTexture = tex;
  face.specularColor = new B.Color3(0, 0, 0);
  const sign = group('sign');
  add(sign, box(w, h, 0.08), 0x5a3d26, 0, 0, 0).receiveShadow = false;
  for (const side of [1, -1]) { // the board's two faces, both readable
    const f = meshOf(plane(w, h), face);
    f.position.z = side * 0.041;
    f.rotation.y = side > 0 ? 0 : Math.PI;
    f.parent = sign;
    f.receiveShadow = true;
  }
  return sign;
}

// Rotate an object's Y toward an angle along the shortest path
export function turnToward(obj, angle, t) {
  let diff = angle - obj.rotation.y;
  diff = Math.atan2(Math.sin(diff), Math.cos(diff));
  obj.rotation.y += diff * Math.min(1, t);
}

// ============================================================
//  WORLD LAYOUT (change these to resize the village)
// ============================================================
export const PLAZA_RADIUS = 20;
export const ROAD_WIDTH = 6, ROAD_LENGTH = 110;
export const LOT_OFFSET = 17;                // distance from road center to house center
export const LOT_DISTANCES = [45, 67, 89];   // where houses sit along each road (lots are up to ~20 wide)
export const GATE_Z = 101;                   // village gate on the south road
export const tmpV = new Vec3();
export const between = (a, b) => a + rand() * (b - a);
export const randInt = (a, b) => Math.floor(between(a, b + 1));
export function weightedPick(entries) { // [[item, weight], ...]
  const total = entries.reduce((s, [, w]) => s + w, 0);
  let r = rand() * total;
  for (const [item, w] of entries) if ((r -= w) <= 0 && w > 0) return item;
  return entries.filter(([, w]) => w > 0).pop()[0];
}
