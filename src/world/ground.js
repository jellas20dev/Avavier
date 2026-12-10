import { scene } from '../engine/engine.js';
import { box, circle, plane } from '../engine/geometry.js';
import { add, mat, meshOf } from '../engine/mesh.js';
import { TOWNS, TOWN_BY_ROAD } from '../data/towns.js';
import { PLAZA_RADIUS, ROAD_LENGTH, ROAD_WIDTH, makeSign } from './common.js';

// ============================================================
//  GROUND, PLAZA, ROADS
// ============================================================
const ground = meshOf(plane(600, 600), mat(0x7cb35a, 0, 'ground'));
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;

const plaza = meshOf(circle(PLAZA_RADIUS, 48), mat(0xb8ab94, 0, 'ground'));
plaza.rotation.x = -Math.PI / 2;
plaza.position.y = 0.03;
plaza.receiveShadow = true;

// 4 dirt roads leaving the plaza: north, south, east, west
export const ROADS = [[0, -1], [0, 1], [1, 0], [-1, 0]];
for (const [dx, dz] of ROADS) {
  const road = meshOf(plane(ROAD_WIDTH, ROAD_LENGTH), mat(0xa58a62, 0, 'ground'));
  road.rotation.x = -Math.PI / 2;
  road.rotation.z = Math.atan2(dx, dz);
  road.position.set(dx * ROAD_LENGTH / 2, 0.02, dz * ROAD_LENGTH / 2);
  road.receiveShadow = true;
}
// Past the village the roads go on as cart tracks to the neighboring towns
export const lanePt = (r, t, o = 0) => ({ x: ROADS[r][0] * t - ROADS[r][1] * o, z: ROADS[r][1] * t + ROADS[r][0] * o });
export const ROAD_END = 116; // walk past this and you're on your way to the next town
ROADS.forEach(([dx, dz], r) => {
  const track = meshOf(plane(4.2, 180), mat(0xa58a62, 0, 'ground'));
  track.rotation.x = -Math.PI / 2;
  track.rotation.z = Math.atan2(dx, dz);
  track.position.set(dx * (ROAD_LENGTH + 90), 0.015, dz * (ROAD_LENGTH + 90));
  track.receiveShadow = true;
  // a signpost pointing the way
  const T = TOWNS[TOWN_BY_ROAD[r]], p = lanePt(r, 112, r === 1 ? -4.6 : 4.6);
  add(scene, box(0.2, 3, 0.2), 0x5a3d26, p.x, 1.5, p.z);
  const sign = makeSign(`${T.name} · ${T.hours}h →`, 2.2, 0.45);
  sign.position.set(p.x, 2.55, p.z);
  sign.rotation.y = Math.atan2(dx, dz) + Math.PI / 2;
});
