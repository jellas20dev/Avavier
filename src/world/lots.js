import { box, cone, cylinder, icosahedron, sphere } from '../engine/geometry.js';
import { add, addCollider, group, mat, toWorld } from '../engine/mesh.js';
import { Vec3 } from '../engine/vec3.js';
import { NPCS } from '../data/npcs.js';
import { AGE_GROUPS, ANIMALS, FLOWERS, PROFESSIONS, TREES } from '../data/villagers.js';
import { LOT_DISTANCES, LOT_OFFSET, ROAD_WIDTH, between, cyl, makeSign, pick, rand, randInt, spotFrom, tmpV } from './common.js';
import { GREENS, boundary, flowerBed, hitBox, scatter } from './decor.js';
import { ROADS } from './ground.js';
import { BEAM, ROOF_COLORS, STONE, WALL_COLORS, WOOD } from './buildings.js';
import { planHome } from './planner.js';
import { buildHome } from './homes.js';
import { lookFor, makeHousehold, residentDialogue, roleLabel } from './households.js';
import { spawnAnimal, spawnBees } from './animals.js';

// ============================================================
//  YARD FEATURES (all in the house group's local space)
// ============================================================
function fruitTree(g, x, z, key) {
  const T = TREES[key];
  addCollider(add(g, box(0.35, 2, 0.35), 0x6b4a2b, x, 1, z));
  add(g, icosahedron(1.4), T.leaf, x, 2.8, z).material = mat(T.leaf, 0, 'canopy');
  if (!T.fruit) return;
  for (let i = 0; i < 14; i++) {
    const a = rand() * Math.PI * 2, y = (rand() - 0.6) * 1.2, r = Math.sqrt(1.35 * 1.35 - y * y);
    const p = toWorld(g, tmpV.set(x + Math.cos(a) * r, 2.8 + y, z + Math.sin(a) * r));
    scatter('fruit', T.fruit, p.x, p.y, p.z);
  }
}
function topiary(g, x, z) {
  for (const ox of [-0.9, 0, 0.9]) {
    add(g, box(0.3, 0.4, 0.3), STONE, x + ox, 0.2, z);
    const s = ox === 0 ? 0.55 : 0.42, p = toWorld(g, tmpV.set(x + ox, 0.4 + s, z));
    scatter('bush', 0x2f6f2f, p.x, p.y, p.z, s);
  }
}
function swing(g, x, z) {
  for (const sx of [-1, 1]) addCollider(add(g, box(0.15, 2.4, 0.15), WOOD, x + sx, 1.2, z));
  add(g, box(2.2, 0.12, 0.12), WOOD, x, 2.4, z);
  for (const sx of [-1, 1]) add(g, box(0.03, 1.55, 0.03), 0xc8b88a, x + sx * 0.3, 1.62, z);
  add(g, box(0.8, 0.06, 0.3), WOOD, x, 0.82, z);
}
function gardenBench(g, x, z) {
  addCollider(add(g, box(1.8, 0.12, 0.55), WOOD, x, 0.5, z));
  add(g, box(1.8, 0.55, 0.1), WOOD, x, 0.82, z - 0.25);
  for (const sx of [-1, 1]) add(g, box(0.12, 0.5, 0.45), BEAM, x + sx * 0.75, 0.25, z);
}
function hive(g, x, z) {
  for (let i = 0; i < 3; i++) add(g, box(0.6, 0.24, 0.6), i % 2 ? 0xe0c070 : 0xd9b36a, x, 0.32 + i * 0.25, z);
  add(g, box(0.16, 0.2, 0.16), 0x6b4a2b, x, 0.1, z);
  add(g, box(0.72, 0.06, 0.72), 0x6e4b3a, x, 1.0, z);
  hitBox(g, x, 0.5, z, 0.7, 1, 0.7);
  const p = toWorld(g, tmpV.set(x, 1.3, z));
  spawnBees(p.x, p.y, p.z);
}
function animalPen(g, x0, x1, z0, z1, type) { // z0 < z1
  for (const [ax, az, bx, bz] of [[x0, z0, x1, z0], [x0, z1, x1, z1], [x0, z0, x0, z1], [x1, z0, x1, z1]]) boundary(g, ax, az, bx, bz, false, WOOD);
  add(g, box(1.2, 0.35, 0.4), WOOD, x0 + 0.9, 0.18, z1 - 0.5); // trough
  add(g, box(1.0, 0.05, 0.3), 0x6a8aa0, x0 + 0.9, 0.36, z1 - 0.5);
  const a = toWorld(g, new Vec3(x0 + 0.5, 0, z0 + 0.5)), b = toWorld(g, new Vec3(x1 - 0.5, 0, z1 - 0.5));
  const bounds = { minX: Math.min(a.x, b.x), maxX: Math.max(a.x, b.x), minZ: Math.min(a.z, b.z), maxZ: Math.max(a.z, b.z) };
  const count = randInt(...ANIMALS[type].count);
  for (let i = count; i > 0; i--) {
    spawnAnimal(type, between(bounds.minX, bounds.maxX), between(bounds.minZ, bounds.maxZ), bounds);
  }
  return count;
}
function vegPatch(g, x0, x1, z0, z1, veg) {
  for (let rz = z1 - 0.5; rz > z0 + 0.3; rz -= 0.9) {
    add(g, box(x1 - x0, 0.18, 0.5), 0x5a3d26, (x0 + x1) / 2, 0.09, rz);
    const step = veg === 'pumpkins' ? 0.9 : veg === 'cabbages' ? 0.6 : 0.4;
    for (let cx = x0 + 0.3; cx <= x1 - 0.3; cx += step) {
      const p = toWorld(g, tmpV.set(cx, 0.18, rz));
      if (veg === 'cabbages') scatter('bush', 0x8ab04a, p.x, p.y + 0.15, p.z, 0.25);
      else if (veg === 'pumpkins') scatter('bush', 0xe8862a, p.x, p.y + 0.15, p.z, [0.32, 0.22, 0.32]);
      else if (veg === 'carrots') scatter('crop', 0x5a9a3a, p.x, p.y + 0.2, p.z, 0.7);
      else scatter('spike', 0x7ab04a, p.x, p.y + 0.3, p.z, [2, 2.2, 2]);
    }
  }
}

// Workshop props beside the house (a narrow strip along local Z, centered at x)
const PROPS = {
  lumber(g, x) {
    for (let layer = 0; layer < 4; layer++) for (let i = 0; i < 3; i++) add(g, box(0.28, 0.1, 2.6), 0xc8a06a, x - 0.35 + i * 0.35, 0.05 + layer * 0.11, -0.6);
    add(g, box(0.9, 0.08, 0.2), WOOD, x, 0.7, 1.6);
    for (const sz of [-1, 1]) add(g, box(0.8, 0.7, 0.08), WOOD, x, 0.35, 1.6 + sz * 0.3);
    hitBox(g, x, 0.4, 0.3, 1.2, 0.8, 4);
  },
  logs(g, x) {
    const log = cylinder(0.22, 0.22, 2, 7).rotateX(Math.PI / 2);
    for (const [ox, y] of [[-0.46, 0.22], [0, 0.22], [0.46, 0.22], [-0.23, 0.6], [0.23, 0.6], [0, 0.98]]) add(g, log, 0x7a5a3a, x + ox, y, -0.8);
    add(g, cyl(0.35, 0.4, 0.5, 8), 0x8a6a4a, x, 0.25, 1.4);
    add(g, box(0.06, 0.06, 0.7), 0x6b4a2b, x, 0.75, 1.4).rotation.x = 0.9;
    add(g, box(0.05, 0.16, 0.22), 0x9a9a9a, x, 0.55, 1.65);
    hitBox(g, x, 0.6, 0.2, 1.4, 1.2, 4);
  },
  clothline(g, x, colors) {
    for (const z of [-2, 2]) addCollider(add(g, box(0.1, 2, 0.1), WOOD, x, 1, z));
    add(g, box(0.02, 0.02, 4), 0xc8b88a, x, 1.95, 0);
    for (let i = 0; i < 4; i++) add(g, box(0.04, 0.7, 0.75), colors[i % colors.length], x, 1.55, -1.4 + i * 0.95);
  },
  pots(g, x) {
    add(g, box(0.5, 0.8, 2), WOOD, x, 0.4, -0.8);
    for (let i = 0; i < 4; i++) add(g, cyl(0.12 + rand() * 0.06, 0.1, 0.25 + rand() * 0.15, 8), 0xb5653a, x, 0.95, -1.5 + i * 0.45);
    for (const z of [0.6, 1.0]) add(g, cyl(0.22, 0.16, 0.5, 8), 0xa8582f, x, 0.25, z);
    add(g, sphere(0.75, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), STONE, x, 0, 1.9);
    hitBox(g, x, 0.5, 0.2, 1.4, 1, 4.4);
  },
  hides(g, x) {
    for (const z of [-1, 1]) addCollider(add(g, box(0.12, 1.8, 0.12), WOOD, x, 0.9, z));
    add(g, box(0.1, 0.1, 2.2), WOOD, x, 1.75, 0);
    for (const z of [-0.5, 0.5]) add(g, box(0.05, 1.0, 0.8), pick([0x8a6a4a, 0x6b4a2b, 0xa08060]), x, 1.2, z).rotation.z = 0.1;
  },
  nets(g, x) {
    for (const z of [-1.2, 1.2]) addCollider(add(g, box(0.12, 2, 0.12), WOOD, x, 1, z));
    add(g, box(0.03, 1.2, 2.3), 0x3a4a3a, x, 1.2, 0);
    for (const z of [1.7, 1.9]) add(g, box(0.04, 2.2, 0.04), 0x6b4a2b, x + 0.3, 1.1, z).rotation.x = 0.15;
    addCollider(add(g, cyl(0.35, 0.35, 0.9, 10), WOOD, x, 0.45, -1.9));
  },
  hives(g, x) { hive(g, x, -1); hive(g, x, 0.6); },
  herbrack(g, x) {
    for (const z of [-1, 1]) addCollider(add(g, box(0.12, 1.9, 0.12), WOOD, x, 0.95, z));
    add(g, box(0.1, 0.1, 2.2), WOOD, x, 1.85, 0);
    const bunch = cone(0.1, 0.35, 5).rotateX(Math.PI);
    for (let i = 0; i < 6; i++) add(g, bunch, pick([0x5a8a3a, 0x8a9a5a, 0x9a7ab8]), x, 1.55, -0.85 + i * 0.34);
  },
  boots(g, x) {
    addCollider(add(g, box(0.5, 0.5, 1.4), WOOD, x, 0.25, 0));
    for (let i = 0; i < 4; i++) add(g, box(0.12, 0.2, 0.25), 0x4a2a1a, x, 0.6, -0.5 + i * 0.33);
  },
  candles(g, x) {
    addCollider(add(g, box(0.6, 0.8, 1.4), WOOD, x, 0.4, 0));
    for (let i = 0; i < 6; i++) {
      const cz = -0.5 + i * 0.2, ch = 0.15 + rand() * 0.15;
      add(g, cyl(0.04, 0.04, ch, 6), 0xf2ead0, x, 0.8 + ch / 2, cz);
      add(g, box(0.03, 0.05, 0.03), 0xffb340, x, 0.82 + ch, cz, 0xff8a00);
    }
  },
  cart(g, x) {
    add(g, box(1.2, 0.4, 2), WOOD, x, 0.65, 0);
    for (const sx of [-1, 1]) add(g, cyl(0.45, 0.45, 0.1, 10), 0x5a3d26, x + sx * 0.65, 0.45, 0).rotation.z = Math.PI / 2;
    add(g, box(0.08, 0.08, 1.4), WOOD, x, 0.6, 1.6);
    const p = toWorld(g, tmpV.set(x, 0.85, 0));
    scatter('bush', 0xd9c27a, p.x, p.y + 0.15, p.z, [0.55, 0.35, 0.85]);
    hitBox(g, x, 0.6, 0.3, 1.5, 1.2, 2.8);
  },
};

// Builds a lot around a house from what its family likes and does.
// lot: { x0, x1 } fence lines, front = street fence, gx = garden gate (in line with the front door).
// Returns spots where each resident likes to stand: { owner, lx, lz, lrot }
function buildLot(g, P, lot, h) {
  const { x0: lx0, x1: lx1, front, gx } = lot, fz = P.D / 2;
  const who = (it) => h.members.filter(p => p.interests.includes(it));
  const spots = [];
  const spot = (owner, lx, lz, lrot, kind = 'front') => spots.push({ owner, lx, lz, lrot, kind });

  add(g, box(1.4, 0.04, front - fz), 0xc9bca0, gx, 0.03, (fz + front) / 2); // stone path to the road

  // --- beds along the front wall, either side of the door: favorite flowers, else herbs, else gravel ---
  const flowerFans = who('flowers'), herbFans = who('herbs');
  [[P.mx0 + 0.25, gx - 1.1], [gx + 1.1, P.mx1 - 0.25]].filter(([a, b]) => b - a >= 1).forEach(([a, b], i) => {
    const bx = (a + b) / 2, bw = b - a;
    if (flowerFans.length) {
      const fan = flowerFans[i % flowerFans.length];
      flowerBed(g, bx, fz + 0.6, bw, 0.9, { species: fan.flower });
      spot(fan, bx, fz + 1.7, Math.PI);
    } else if (herbFans.length) {
      flowerBed(g, bx, fz + 0.6, bw, 0.9, { species: 'herbs' });
      spot(herbFans[0], bx, fz + 1.7, Math.PI);
    } else add(g, box(bw, 0.06, 0.9), 0x9a9080, bx, 0.03, fz + 0.6);
  });
  if (flowerFans.length) { // window boxes under the ground-floor windows
    const sp = FLOWERS[flowerFans[0].flower].shape === 'tall' ? 'tulips' : flowerFans[0].flower;
    for (const wx of P.frontWindows.slice(0, 4)) flowerBed(g, wx, fz + 0.22, 1.1, 0.3, { y: 0.8, height: 0.22, color: BEAM, species: sp });
  }

  // --- hedge or fence; topiary lovers keep hedges and frame the gate with cypresses ---
  const topiaryFans = who('topiary');
  const hedge = topiaryFans.length > 0 || rand() < 0.4;
  boundary(g, lx0, front, gx - 1.1, front, hedge);
  boundary(g, gx + 1.1, front, lx1, front, hedge);
  for (const lx of [lx0, lx1]) boundary(g, lx, 0, lx, front, hedge);
  if (topiaryFans.length) {
    for (const sx of [-1, 1]) addCollider(add(g, cone(0.45, 2.8, 6), 0x2f5f2f, gx + sx * 1.7, 1.4, front - 0.6));
  }

  // --- front yard: one feature per half, from the family's interests ---
  const wishes = [];
  for (const p of h.members) for (const it of p.interests) {
    if (['trees', 'games', 'topiary', 'stories', 'flowers', 'herbs'].includes(it)) wishes.push([it, p]);
  }
  [[lx0 + 0.6, gx - 1.0], [gx + 1.0, lx1 - 0.6]].forEach(([a, b], i) => {
    if (b - a < 2.6) return; // no room on this side
    const hx = (a + b) / 2, wish = wishes[i];
    const reach = P.wing && P.wing.x1 > a && P.wing.x0 < b ? P.wing.z1 : fz; // a trade wing may stick out here
    const hz = Math.min(front - 1.9, (reach + 1.6 + front - 0.5) / 2);
    if (!wish) {
      const p = toWorld(g, tmpV.set(hx, 0, hz));
      scatter('bush', pick(GREENS), p.x, 0.5, p.z, 0.7 + rand() * 0.3);
      return;
    }
    const [it, p] = wish;
    switch (it) {
      case 'trees':   fruitTree(g, hx, hz, p.tree); spot(p, hx, hz + 1.7, Math.PI); break;
      case 'games':   swing(g, hx, hz); spot(p, hx, hz + 0.9, Math.PI); break;
      case 'topiary': topiary(g, hx, hz); spot(p, hx, hz + 1.3, Math.PI); break;
      case 'stories': gardenBench(g, hx, hz); spot(p, hx + 1.4, hz + 0.3, 0); break;
      case 'flowers': flowerBed(g, hx, hz, 2.2, 2.2, { species: p.flower }); spot(p, hx, hz + 1.6, Math.PI); break;
      case 'herbs':   flowerBed(g, hx, hz, 2.2, 2.2, { species: 'herbs' }); spot(p, hx, hz + 1.6, Math.PI); break;
    }
  });

  // --- beside the house: workshop props of whoever still works ---
  const workers = h.members.filter(p => p.profession && !p.retired && PROFESSIONS[p.profession].prop);
  workers.slice(0, 2).forEach((p, i) => {
    const sx = i ? 1 : -1, ax = sx < 0 ? P.bx0 - 1.25 : P.bx1 + 1.25, prof = PROFESSIONS[p.profession];
    const beside = P.wing?.side === sx ? P.wing : null;  // run the prop along the wing if it's on this side
    const pg = group();
    pg.position.z = beside ? (beside.z0 + beside.z1) / 2 - 0.4 : -0.4;
    pg.parent = g;
    PROPS[prof.prop](pg, ax, h.members.map(m => m.favColor));
    if (prof.prop === 'hives') (h.hiveOwners ??= []).push({ owner: p, count: 2 });
    spot(p, ax, (beside ? beside.z1 : fz) + 0.9, Math.PI);
    if (prof.sign) { // shop sign by the road
      add(g, box(0.15, 2.4, 0.15), BEAM, gx + sx * 2.6, 1.2, front + 0.35);
      const sign = makeSign(prof.label, 1.5, 0.45);
      sign.position.set(gx + sx * 2.6, 2.0, front + 0.45);
      sign.parent = g;
    }
  });

  // --- back yard: animal pen and/or vegetable patch, beehives in the corners ---
  const animalFans = who('animals'), vegFans = who('vegetables'), beeFans = who('bees');
  const z0 = P.bz0 - 5.6, z1 = P.bz0 - 1.4, bwid = Math.min(P.W * 0.9, 11), bcx = (P.mx0 + P.mx1) / 2;
  const parts = [];
  if (animalFans.length) parts.push('pen');
  if (vegFans.length) parts.push('veg');
  const seg = bwid / Math.max(1, parts.length);
  parts.forEach((part, i) => {
    const x0 = bcx - bwid / 2 + i * seg + (i ? 0.3 : 0), x1 = bcx - bwid / 2 + (i + 1) * seg - (i < parts.length - 1 ? 0.3 : 0);
    if (part === 'pen') { h.pen = { type: animalFans[0].animal, owner: animalFans[0], count: animalPen(g, x0, x1, z0, z1, animalFans[0].animal) }; spot(animalFans[0], (x0 + x1) / 2, z1 + 0.7, Math.PI, 'back'); }
    else { vegPatch(g, x0, x1, z0, z1, vegFans[0].veg); spot(vegFans[0], (x0 + x1) / 2, z1 + 0.7, Math.PI, 'back'); }
  });
  if (beeFans.length && !workers.some(p => p.profession === 'beekeeper')) {
    for (const hx of [P.bx0 - 1.3, P.bx1 + 1.3]) hive(g, hx, -fz - 1.2);
    (h.hiveOwners ??= []).push({ owner: beeFans[0], count: 2 });
    spot(beeFans[0], P.bx1 + 1.3, -fz - 0.6, Math.PI, 'back');
  }

  return spots;
}

// Every house remembers its doors, garden gate and road, so people can walk home
export const HOUSES = [];
export const HOUSEHOLDS = []; // { h: family, house }
export const LOTS = [];       // world-space rectangles of every house lot
export const ROAD_IDS = { north: 0, south: 1, east: 2, west: 3 };
export const roadPoint = (road, t) => ({ x: ROADS[road][0] * t, z: ROADS[road][1] * t });

const scheduleFor = (p) => p.group === 'child' ? 'child' : p.group === 'teen' ? 'teen'
  : p.group === 'elder' && p.retired ? 'elder' : 'worker';
const hoursFor = (p) => ['farmer', 'shepherd'].includes(p.profession) ? [5.5, 18] : [7, 17.5];

// Turns some family members into NPCs. Their "work" place is their favorite spot
// (or the yard), their "home" is inside the house.
function placeResidents(g, P, lot, h, spots, house) {
  const { front, gx } = lot, fz = P.D / 2;
  const W =(lx, lz) => { const p = toWorld(g, tmpV.set(lx, 0, lz)); return { x: p.x, z: p.z }; };
  const young = h.members.filter(p => p.group === 'child' || p.group === 'teen');
  const grown = h.members.filter(p => !young.includes(p));
  const visible = [];
  if (grown.length) visible.push(pick(grown));
  if (young.length && rand() < 0.6) visible.push(pick(young));

  for (const p of visible) {
    const def = { person: p, name: `${p.first} ${p.surname}`, role: roleLabel(p), look: lookFor(p, h),
                  dialogue: residentDialogue(p, h), speed: AGE_GROUPS[p.group].speed,
                  schedule: scheduleFor(p), hours: hoursFor(p), profession: p.retired ? null : p.profession,
                  social: rand() < (p.group === 'adult' ? 0.45 : p.group === 'elder' ? 0.2 : 0),
                  moonStruck: rand() < 0.35 };
    const mine = spots.filter(s => s.owner === p);
    const base = { road: house.road, t: house.t };
    let work;
    if (young.includes(p)) {  // kids roam the front yard and the road
      const c = W(gx, front + 1.5);
      work = { ...base, kind: 'wander', x: c.x, z: c.z, radius: 5, path: [c] };
    } else if (mine.length && rand() < 0.75) {
      const s = pick(mine), sp = spotFrom(g, s.lx, s.lz, s.lrot), pt = { x: sp.x, z: sp.z };
      work = { ...base, kind: 'stand', x: sp.x, z: sp.z, rot: sp.rot,
               path: s.kind === 'back' ? [pt, house.backDoor, { ...house.door, teleport: true }, house.gate]
                                       : [pt, W(gx, front - 0.8), house.gate] };
    } else {
      const c = W(gx, (fz + 1 + front) / 2);
      work = { ...base, kind: 'wander', x: c.x, z: c.z, radius: Math.min(3.5, (front - fz - 1) / 2 - 0.5), path: [c, house.gate] };
    }
    def.places = { work, home: house.inside };
    NPCS.push(def);
  }
}

// Houses along the 4 roads: each family shapes its own house and lot
ROADS.forEach(([dx, dz], road) => {
  for (const dist of LOT_DISTANCES) {
    for (const side of [-1, 1]) {
      const px = -dz * side, pz = dx * side;  // perpendicular to the road
      const h = makeHousehold();
      const P = planHome(h);   // the family decides the rooms, the rooms decide the house
      const elderly = h.members.every(p => p.group === 'elder');
      const wall = elderly ? pick([0xcfc3a5, 0xd6caa8]) : pick(WALL_COLORS);
      const g = buildHome(dx * dist + px * LOT_OFFSET, dz * dist + pz * LOT_OFFSET, [-px, -pz], P, {
        wall, upper: rand() < 0.5 ? wall : pick(WALL_COLORS),
        roof: elderly ? 0x6a7a4a : pick(ROOF_COLORS),           // old houses get mossy roofs
        shutter: h.members[0].favColor,
      });
      const lot = { x0: P.bx0 - 2.6, x1: P.bx1 + 2.6, front: LOT_OFFSET - ROAD_WIDTH / 2 - 1.0, gx: P.doorX };
      const spots = buildLot(g, P, lot, h);
      const W = (lx, lz) => { const p = toWorld(g, tmpV.set(lx, 0, lz)); return { x: p.x, z: p.z }; };
      const house = { door: W(P.doorX, P.D / 2 + 0.5), backDoor: W(P.backDoor.x, P.backDoor.z),
                      gate: W(lot.gx, lot.front + 0.9), road, t: dist, plan: P };
      house.inside = { kind: 'inside', ...house.door, path: [house.door, house.gate], road, t: dist };
      HOUSES.push(house);
      const a = W(lot.x0, P.bz0 - 6.2), b = W(lot.x1, lot.front + 0.5); // the whole lot, for keeping trees out
      LOTS.push({ minX: Math.min(a.x, b.x), maxX: Math.max(a.x, b.x), minZ: Math.min(a.z, b.z), maxZ: Math.max(a.z, b.z) });
      placeResidents(g, P, lot, h, spots, house);
      HOUSEHOLDS.push({ h, house });
    }
  }
});
