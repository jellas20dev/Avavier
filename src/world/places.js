import { NPCS } from '../data/npcs.js';
import { GATE_Z, SPOTS, pick } from './common.js';
import { buildInstances } from './decor.js';
import { HOUSES, ROAD_IDS } from './lots.js';
import { TAVERN } from './tavern.js';

// ============================================================
//  PLACES — where people go during the day. Each place knows how to walk
//  from it to a road (path + road + t = distance along the road).
// ============================================================
const pt = (x, z) => ({ x, z });
// The tavern: patrons walk up to the front door, go through it to the room
// inside (a hop: the inside is somewhere else, see world/tavern.js) and take a
// free seat. `building` + `inner` (how many path points are indoors) let
// people move about inside without walking out to the road and back.
const T = TAVERN, tavernDoor = [pt(T.doorIn.x, T.doorIn.z), { ...pt(T.doorOut.x, T.doorOut.z), teleport: true }, pt(-22, -15)];
export const TAVERN_PLACE = { kind: 'seat', x: T.doorIn.x, z: T.doorIn.z, path: tavernDoor, road: 3, t: 22, building: 'tavern', inner: 1 };
export const CHAPEL_PLACE = { kind: 'wander', x: 24, z: -11, radius: 5, path: [pt(24, -11)], road: 2, t: 24, faceTo: pt(28, -18.5) };
export const PLAZA_PLACE  = { kind: 'wander', x: 0, z: 0, radius: 14, path: [pt(0, 12)], road: 1, t: 12 };
const TAVERN_INSIDE = { kind: 'inside', x: T.stairs.x, z: T.stairs.z, path: [pt(T.stairs.x, T.stairs.z), ...tavernDoor], road: 3, t: 22, building: 'tavern', inner: 2 }; // up the stairs
export const BANK_PLACE   = { kind: 'wander', x: 12.5, z: -18.6, radius: 1.6, path: [pt(12.5, -18.6), pt(4, -18.6)], road: 0, t: 18.6, faceTo: pt(10, -20) };
const BANK_INSIDE  = { kind: 'inside', x: 12.5, z: -21.6, path: [pt(12.5, -21.6), pt(12.5, -18.6), pt(4, -18.6)], road: 0, t: 18.6 };
const CHAPEL_INSIDE = { kind: 'inside', x: 28, z: -18.3, path: [pt(28, -18.3), pt(26.5, -15)], road: 2, t: 26.5 };

// How to get from each named spot to a road
const SPOT_ACCESS = {
  gate:   { path: [], road: 1, t: GATE_Z - 1 },
  herbs:  { path: [pt(-25, 4)], road: 3, t: 25 },
  forge:  { path: [pt(22, 19)], road: 2, t: 22 },
  tavern: { path: [pt(-22, -15)], road: 3, t: 22 },
  chapel: { path: [pt(26.5, -15)], road: 2, t: 26.5 },
  well:   { path: [], road: 1, t: 3 },
  bank:   { path: [pt(9.9, -18.4), pt(4, -18.4)], road: 0, t: 18.4 },
  stable: { path: [pt(4.5, SPOTS.stable.z)], road: 1, t: SPOTS.stable.z },
};
const STABLE_INSIDE = { kind: 'inside', x: 13.6, z: 111.5, path: [pt(13.6, 111.5), pt(4.5, 111.5)], road: 1, t: 111.5 };
function plazaAccess(x, z) { // market stalls: step outward, then to the nearest road
  const r = Math.hypot(x, z);
  const road = Math.abs(x) >= Math.abs(z) ? (x > 0 ? 2 : 3) : (z > 0 ? 1 : 0);
  return { path: [pt(x / r * 15.5, z / r * 15.5)], road, t: 15.5 };
}
for (const def of NPCS) {
  if (def.places) continue; // residents already have theirs
  let work;
  if (def.behavior === 'stand') {
    const s = SPOTS[def.spot], acc = SPOT_ACCESS[def.spot] ?? plazaAccess(s.x, s.z);
    work = { kind: 'stand', x: s.x, z: s.z, rot: s.rot, path: [pt(s.x, s.z), ...acc.path], road: acc.road, t: acc.t };
  } else if (def.behavior === 'patrol') {
    work = { kind: 'patrol', route: def.route, path: [pt(0, 16)], road: 1, t: 16 };
  } else {
    const a = def.access, c = pt(...def.home);
    work = { kind: 'wander', x: c.x, z: c.z, radius: def.radius, path: [c, ...a.path.map(([x, z]) => pt(x, z))], road: ROAD_IDS[a.road], t: a.t };
  }
  const home = def.spot === 'tavern' ? TAVERN_INSIDE : def.spot === 'chapel' ? CHAPEL_INSIDE
             : def.spot === 'bank' ? BANK_INSIDE : def.spot === 'stable' ? STABLE_INSIDE : pick(HOUSES).inside;
  if (def.schedule === 'innkeeper') { // behind the bar, inside
    const B = T.bar, end = pt(B.x + 4.2, B.z), aisle = pt(B.x + 4.2, B.z + 2.3);
    work = { kind: 'stand', x: B.x, z: B.z, rot: B.rot, path: [pt(B.x, B.z), end, aisle, ...tavernDoor], road: 3, t: 22, building: 'tavern', inner: 4 };
  }
  def.places = { work, home };
}

buildInstances();
