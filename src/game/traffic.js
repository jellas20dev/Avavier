import { scene } from '../engine/engine.js';
import { bake, clamp, dispose, group, toWorld } from '../engine/mesh.js';
import { Vec3 } from '../engine/vec3.js';
import { CFG } from '../config.js';
import { FIRST_NAMES, HAIR_COLORS, SKIN_TONES } from '../data/villagers.js';
import { money } from '../data/money.js';
import { HAUL, HORSES, HORSE_COLORS, HORSE_NAMES, RIDERS, TOWNS } from '../data/towns.js';
import { ROADS, lanePt } from '../world/ground.js';
import { cap } from '../world/households.js';
import { HOUSEHOLDS } from '../world/lots.js';
import { animateHorse, cartModel, horseModel, sitPose } from '../world/models.js';
import { STABLE } from '../world/stable.js';
import { createHumanoid } from '../world/characters.js';
import { gameTime } from './time.js';
import { climate } from './weather.js';
import { ACCOUNTS, CHAPEL, PLAYER_ACC, TREASURY, pay } from './economy.js';
import { jump, labelsEl, npcs, player } from './npcs.js';
import { dialogue, endDialogue } from './dialogue.js';
import { isTouch } from './input.js';
import { passHours } from './trade.js';
import { goToTown, travel } from './travel.js';
import { hearNews, restock, serve } from './tavern.js';
import { guestArrives } from './guests.js';
import { inTavern } from '../world/tavern.js';

// ============================================================
//  TRAFFIC — carters and riders on the four roads. Carts come from the
//  neighboring towns to deliver or collect goods (real coin changes hands,
//  see the ledger), riders pass through or stop at the inn, the chapel or
//  the stables, and a coach waits in the square every morning and
//  afternoon. Carters take the traveler to their town for a few coppers.
//  Traffic uses Math.random, so it never changes the village layout.
// ============================================================
export const traffic = [];
const MAX_TRAFFIC = 7, WELL_RING = 8.5;
const anyOf = (arr) => arr[Math.floor(Math.random() * arr.length)];
export const randIn = (a, b) => a + Math.random() * (b - a);
const accOf = (name) => ACCOUNTS.find(a => a.name === name && a.kind === 'person');
export const roadAngle = (r) => Math.atan2(ROADS[r][0], ROADS[r][1]);
export const absHour = () => gameTime.day * 24 + gameTime.hour;
export const actors = () => traffic.length ? npcs.concat(traffic) : npcs;

// Points around the well, from road a to road b, always turning the same way (a roundabout)
function aroundWell(a, b) {
  let steps = Math.round((((roadAngle(a) - roadAngle(b)) / (Math.PI / 4)) % 8 + 8) % 8);
  if (steps === 0) steps = 8; // same road: all the way round
  const pts = [];
  for (let k = 1; k < steps; k++) {
    const ang = roadAngle(a) - k * Math.PI / 4;
    pts.push({ x: Math.sin(ang) * WELL_RING, z: Math.cos(ang) * WELL_RING });
  }
  return pts;
}
// Where a cart parks: road, distance along it and side (o > 0 or < 0)
function stopFor(kind, arrival, house) {
  switch (kind) {
    case 'forge':  return { road: 2, t: 22, o: 1.8 };
    case 'tavern': return { road: 3, t: 22.5, o: 1.8 };
    case 'chapel': return { road: 2, t: 27, o: -1.8 };
    case 'stable': return { road: 1, t: 111.5, o: -1.9 };
    case 'market': return { road: arrival, t: 15.5, o: 1.6 };
    case 'home': {
      const [dx, dz] = ROADS[house.road];
      const side = Math.sign((house.gate.x - dx * house.t) * -dz + (house.gate.z - dz * house.t) * dx) || 1;
      return { road: house.road, t: house.t, o: side * 1.9 };
    }
  }
  return null;
}
function freeStop(stop) { // queue behind whoever is already parked there
  for (let i = 0; i < 4; i++) {
    const taken = traffic.some(v => v.stop && v.state !== 'leaving' && v.stop.road === stop.road &&
                                    Math.sign(v.stop.o) === Math.sign(stop.o) && Math.abs(v.stop.t - stop.t) < 5.5);
    if (!taken) break;
    stop.t += 5.5;
  }
  return stop;
}
function arrivalRoute(A, stop) {
  const pts = [lanePt(A, 160, 1.4)];
  if (stop.road === A) pts.push(lanePt(A, stop.t + 6, 1.4));
  else {
    pts.push(lanePt(A, 16, 1.4), ...aroundWell(A, stop.road), lanePt(stop.road, 16, -1.4));
    if (stop.t > 22) pts.push(lanePt(stop.road, stop.t - 6, -1.4));
  }
  pts.push(lanePt(stop.road, stop.t, stop.o));
  return pts;
}
// From a stop (road r at t, facing the square if inbound) to the far end of road E
function exitRoute(r, t, inbound, E) {
  const pts = [];
  if (inbound) {
    if (E === r && t > 30) pts.push(lanePt(r, t - 4.5, 0), lanePt(r, t - 2.5, -1.4)); // turn round in the road
    else {
      if (t > 17) pts.push(lanePt(r, 16, 1.4));
      pts.push(...aroundWell(r, E), lanePt(E, 16, -1.4));
    }
  } else if (E !== r) {
    pts.push(lanePt(r, t + 4.5, 0), lanePt(r, t + 2.5, 1.4), lanePt(r, 16, 1.4), ...aroundWell(r, E), lanePt(E, 16, -1.4));
  }
  pts.push(lanePt(E, 175, -1.4));
  return pts;
}

// A job for a carter from `town`: who buys or sells what, and where the cart parks
function chooseHaul(town, kind = null) {
  const season = gameTime.cal.season, options = [];
  for (const H of HAUL) {
    if ((town && H.town !== town) || (kind && H.kind !== kind) || (H.seasons && !H.seasons.includes(season))) continue;
    let acc = null, house = null;
    if (H.stop === 'home') {
      const cands = [];
      for (const { h, house: hs } of HOUSEHOLDS) for (const p of h.members) {
        if (p.profession === H.who && !p.retired && p.account) cands.push([p.account, hs]);
      }
      if (!cands.length) continue;
      [acc, house] = anyOf(cands);
    } else if (!(acc = accOf(H.who))) continue;
    options.push({ ...H, acc, house });
  }
  return options.length ? anyOf(options) : null;
}

function personLook(extra = {}) {
  return { skin: anyOf(SKIN_TONES), hair: anyOf(HAIR_COLORS), shirt: anyOf([0x6a5a3a, 0x5a6a4a, 0x7a4a3a, 0x4a4a5a, 0x8a7a5a]),
           pants: anyOf([0x3a3a3a, 0x4a3a2a, 0x2d2d3a]), beard: Math.random() < 0.4 ? 0x3a2a1a : undefined, ...extra };
}
const CARGO_WORDS = { sacks: 'sacks', crates: 'crates', barrels: 'barrels', logs: 'logs', ore: 'iron', hay: 'hay' };

// type: 'cart' | 'coach' | 'rider'. Returns the new vehicle (also an actor you can talk to).
export function spawnVehicle({ type, town, haul = null, rider = null, stopKind = null, exit = null, startT = 0, departAt = 0 }) {
  const T = TOWNS[town], A = T.road;
  const stop = stopKind ? freeStop(stopFor(stopKind, A, haul?.house)) : null;
  const v = { isVehicle: true, type, town, T, haul, stop, stopKind, exit: exit ?? A, inbound: stop ? stop.road === A : true,
              heading: 0, cur: 0, state: stop ? 'arriving' : 'leaving', wait: 0, departAt, paid: false, helped: false,
              hidden: false, hideTimer: 0, talkCount: 0, passenger: false, radius: 1.2, height: type === 'rider' ? 3.0 : 2.5,
              wheels: [], cargo: null, account: T.acc, speed: type === 'rider' ? RIDERS[rider].speed : type === 'coach' ? 4.6 : 4.2 };
  const root = group();
  root.dynamic = true;
  const sex = Math.random() < (type === 'rider' ? 0.7 : 0.8) ? 'm' : 'f', first = anyOf(FIRST_NAMES[sex]);
  if (type === 'rider') {
    const R = RIDERS[rider], horse = horseModel(anyOf(HORSE_COLORS), { saddle: true });
    const rig = createHumanoid(personLook({ ...R.look, beard: sex === 'm' && Math.random() < 0.5 ? 0x3a2a1a : undefined }));
    rig.root.position.set(0, 0.98, 0.05);
    sitPose(rig, 'astride');
    rig.root.parent = horse.root;
    bake(horse.root, horse.legs);
    horse.root.parent = root;
    v.horse = horse;
    v.def = { name: R.title && sex === 'm' ? `${R.title} ${first}` : `${first} of ${T.name}`, role: `${R.role} · ${T.name}`,
              dialogue: [[anyOf(R.lines), `News from ${T.name}: ${anyOf(T.news)}`], [anyOf(R.lines)]] };
  } else {
    const m = cartModel({ covered: type === 'coach', cargo: haul?.cargo, horseColor: anyOf(HORSE_COLORS) });
    const rig = createHumanoid(personLook(type === 'coach' ? { hat: 'cap', hatColor: 0x3a2a1a } : Math.random() < 0.5 ? { hat: 'wide', hatColor: 0x8a6a3a } : {}));
    rig.root.position.set(0, 0.62, 0.3);
    sitPose(rig, 'drive');
    rig.root.parent = m.root;
    bake(m.root, [...m.wheels, m.horse.root, ...(m.cargo ? [m.cargo] : [])]);
    m.root.parent = root;
    Object.assign(v, { horse: m.horse, wheels: m.wheels, cargo: m.cargo });
    if (m.cargo) m.cargo.setEnabled(haul.kind === 'deliver');
    if (type === 'coach') {
      const hh = String(Math.floor(departAt % 24)).padStart(2, '0');
      v.def = { name: `${first} the Coachman`, role: `${T.name} Coach`,
                dialogue: [[`The ${T.name} coach. We leave the square at ${hh}:00 sharp. Well. Sharp-ish.`,
                            `News from ${T.name}: ${anyOf(T.news)}`, `A seat is ${money(T.fare)}. Mail rides free, passengers don't.`],
                           [`${money(T.fare)} to ${T.name}. Climb aboard or wave goodbye.`]] };
    } else {
      const who = haul.acc.name;
      v.def = { name: `${first} the Carter`, role: `Carter · ${T.name}`,
                dialogue: [[haul.kind === 'deliver' ? `${cap(haul.what)} for ${who}, all the way from ${T.name}.`
                                                    : `I've come for ${who}'s ${haul.what}. ${T.name} pays well for it.`,
                            `News from ${T.name}: ${anyOf(T.news)}`,
                            `I head back to ${T.name} when I'm done. There's room on the back for ${money(T.fare)}, if you want it.`],
                           [`Back to ${T.name} soon. ${money(T.fare)} and you can ride along.`]] };
    }
  }
  v.root = root;
  v.route = stop ? arrivalRoute(A, stop) : [lanePt(A, 160, 1.4), ...exitRoute(A, 160, true, v.exit)];
  const start = v.route.shift();
  if (startT && Math.hypot(v.route[0].x, v.route[0].z) < startT - 4) Object.assign(start, lanePt(A, startT, 1.4));
  v.pos = new Vec3(start.x, 0, start.z);
  v.heading = Math.atan2(v.route[0].x - start.x, v.route[0].z - start.z);
  root.position.set(v.pos.x, v.pos.y, v.pos.z);
  root.rotation.y = v.heading;
  v.label = document.createElement('div');
  v.label.innerHTML = `${v.def.name}<small>${v.def.role}</small>`;
  labelsEl.appendChild(v.label);
  traffic.push(v);
  return v;
}

export function spawnCarter(opts = {}) {
  const town = opts.town ?? anyOf(Object.keys(TOWNS)), haul = opts.haul ?? chooseHaul(town, opts.kind);
  if (!haul) return null;
  return spawnVehicle({ type: 'cart', town, haul, stopKind: haul.stop, ...opts });
}
export function spawnRider(opts = {}) {
  const town = anyOf(Object.keys(TOWNS)), rider = anyOf(['knight', 'courier', 'courier', 'merchant', 'merchant', 'pilgrim']);
  const stopKind = anyOf(RIDERS[rider].stops), A = TOWNS[town].road;
  const exit = stopKind && Math.random() < 0.5 ? A : anyOf([0, 1, 2, 3].filter(r => r !== A));
  return spawnVehicle({ type: 'rider', town, rider, stopKind, exit, ...opts });
}
function spawnCoach(leaveHour) {
  const keys = Object.keys(TOWNS), town = keys[(gameTime.day * 2 + (leaveHour > 12 ? 1 : 0)) % keys.length];
  return spawnVehicle({ type: 'coach', town, stopKind: 'market', departAt: gameTime.day * 24 + leaveHour });
}

// --- what happens when a vehicle reaches its stop, and when it leaves ---
function vehicleArrived(v) {
  v.state = 'stopped';
  v.wait = randIn(35, 65);
  const H = v.haul, T = v.T;
  if (H) {
    const price = Math.round(randIn(...H.price));
    v.paid = H.kind === 'deliver' ? pay(H.acc, T.acc, price, `${cap(H.what)} from ${T.name}`)
                                  : pay(T.acc, H.acc, price, `${cap(H.what)} sold to ${T.name}`);
    if (H.kind === 'deliver' && v.paid && H.who === 'Hilda') restock(H.what, v.def.name, T.name);
    else if (v.paid) hearNews(`${v.def.name} ${H.kind === 'deliver' ? 'brought' : 'took'} ${H.what} ${H.kind === 'deliver' ? 'for' : 'from'} ${H.acc.name} today. From ${T.name}, of course.`);
    if (H.kind === 'deliver' && !v.paid) v.def.dialogue[0].unshift(`${H.acc.name} can't pay for the ${CARGO_WORDS[H.cargo]}. Back to ${T.name} they go, then.`);
  } else if (v.type === 'rider' && v.stop) {
    const where = v.stopKind;
    if (where === 'tavern' && serve('ale')) pay(T.acc, accOf('Hilda'), Math.round(randIn(2, 6)), 'A meal and a mug for a rider');
    if (where === 'tavern' && Math.random() < 0.5) guestArrives(v.town);   // a friend from the road comes in for a seat
    if (where === 'stable') pay(T.acc, accOf('Tamsin'), Math.round(randIn(2, 4)), 'Oats and a rub-down for a horse');
    if (where === 'chapel') pay(T.acc, CHAPEL, Math.round(randIn(1, 3)), 'Alms from a traveler');
  }
  if (v.passenger) releasePlayer(v);
}
function vehicleDepart(v) {
  v.state = 'leaving';
  if (v.cargo && v.haul) v.cargo.setEnabled(v.haul.kind === 'collect' ? v.paid : !v.paid); // what it took, or what nobody bought
  v.route = exitRoute(v.stop.road, v.stop.t, v.inbound, v.exit);
}
function despawn(v) {
  if (dialogue.npc === v) endDialogue();
  dispose(v.root);
  v.label.remove();
}

function updateVehicle(v, dt) {
  const boost = gameTime.fast ? 3 : 1, talking = dialogue.npc === v;
  if (v.state === 'stopped' && !talking) {
    if (v.type === 'coach' ? absHour() >= v.departAt : (v.wait -= dt * boost) <= 0) vehicleDepart(v);
  }
  let target = 0;
  if (v.state !== 'stopped' && v.route.length && !talking) {
    const wp = v.route[0], dx = wp.x - v.pos.x, dz = wp.z - v.pos.z, dist = Math.hypot(dx, dz);
    const parking = v.route.length === 1 && v.state === 'arriving';
    if (dist < (parking ? 0.4 : 1.6)) {
      v.route.shift();
      if (!v.route.length) { if (v.state === 'arriving') vehicleArrived(v); else v.done = true; }
    } else {
      let diff = Math.atan2(dx, dz) - v.heading;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      v.heading += clamp(diff, -2.2 * dt * boost, 2.2 * dt * boost);
      target = v.speed * boost * Math.max(0.3, Math.cos(diff)) * (parking ? Math.min(1, dist / 4 + 0.2) : 1);
      // don't run the traveler over
      const px = player.pos.x - v.pos.x, pz = player.pos.z - v.pos.z, sh = Math.sin(v.heading), ch = Math.cos(v.heading);
      const ahead = px * sh + pz * ch, side = Math.abs(px * ch - pz * sh);
      if (!player.onCart && !travel.town && ahead > 0 && ahead < (v.type === 'rider' ? 3.2 : 5.2) && side < 1.5) target = 0;
    }
  }
  v.cur += (target - v.cur) * Math.min(1, dt * 3);
  v.pos.x += Math.sin(v.heading) * v.cur * dt;
  v.pos.z += Math.cos(v.heading) * v.cur * dt;
  v.root.position.set(v.pos.x, v.pos.y, v.pos.z);
  v.root.rotation.y = v.heading;
  for (const w of v.wheels) w.rotation.x += v.cur * dt / 0.55;
  animateHorse(v.horse, dt, v.cur);
}

// How busy the roads are (vehicles per game hour)
function trafficRates() {
  const h = gameTime.hour, c = gameTime.cal, w = climate;
  let carts = h >= 6 && h < 18 ? 0.9 : 0;
  let riders = h >= 6 && h < 19 ? 0.55 : h >= 19 && h < 22 ? 0.25 : 0.08;
  if (c.restDay) carts *= 0.25;                    // no trading on Lightsday
  if (c.festival) riders *= 2;                     // folk ride in for the festival
  const weather = w.weather === 'storm' && w.rain > 0.5 ? 0.15 : w.rain > 0.35 || w.snow > 0.45 ? 0.55 : 1;
  const snow = w.snowCover > 0.6 ? 0.5 : 1;
  return [carts * weather * snow, riders * weather * snow];
}
let trafficHour = null; // the game hour at the last update
export function updateTraffic(dt) {
  if (!travel.town) {
    const gh = dt * 24 / (CFG.dayLengthMinutes * 60) * (gameTime.fast ? CFG.fastForward : 1);
    const [carts, riders] = trafficRates(), room = traffic.length < MAX_TRAFFIC;
    if (room && Math.random() < carts * gh) spawnCarter();
    else if (room && Math.random() < riders * gh) spawnRider();
    const h = gameTime.hour, storm = climate.weather === 'storm' && climate.rain > 0.5;
    trafficHour ??= h - 0.01;
    for (const [at, leave] of [[7.5, 10], [13.5, 16]]) if (trafficHour < at && h >= at && !storm) spawnCoach(leave);
    trafficHour = h;
  }
  for (const v of traffic) updateVehicle(v, dt);
  for (let i = traffic.length - 1; i >= 0; i--) {
    const v = traffic[i];
    if (!v.done) continue;
    if (v.passenger && player.onCart === v) { player.onCart = null; goToTown(v.town, 'cart'); }
    despawn(v);
    traffic.splice(i, 1);
  }
}

let SEAT;
export function board(v) {
  if (myHorse.state === 'ridden') dismount();
  player.onCart = v;
  v.passenger = true;
}
export function rideCart() {
  const v = player.onCart;
  toWorld(v.root, SEAT.set(0.35, 0.17, -1.75));
  player.pos.copy(SEAT);
  player.vel.set(0, 0, 0);
  player.rig.root.position.set(player.pos.x, player.pos.y, player.pos.z);
  player.rig.root.rotation.y = v.heading + Math.PI;   // sitting on the tailboard, legs over the edge
  sitPose(player.rig, 'edge');
  if (jump.sincePressed < 0.2 && !dialogue.npc) releasePlayer(v); // jump off
  jump.sincePressed += 1 / 60;
}
function releasePlayer(v) {
  if (player.onCart !== v) return;
  player.onCart = null;
  v.passenger = false;
  toWorld(v.root, SEAT.set(1.7, 0, -0.8));
  player.pos.set(SEAT.x, 0, SEAT.z);
  for (const l of [player.rig.legL, player.rig.legR, player.rig.armL, player.rig.armR]) l.rotation.set(0, 0, 0);
  jump.sincePressed = 99;
}

// --- the traveler's own horse (bought from Tamsin) ---
export const myHorse = { owned: null, model: null, x: 0, z: 0, rot: 0, state: 'idle', cur: 0 };
let horseBtn;
export function buyHorse(n, key) {
  const H = HORSES[key];
  if (myHorse.owned) return 'One horse at a time, traveler. They get jealous.';
  if (!pay(PLAYER_ACC, n.account ?? TREASURY, H.price, `Bought ${H.label}`)) return "No coin, no horse. That's the oldest rule there is.";
  const name = anyOf(HORSE_NAMES), item = [`${name}, ${H.label}`, Math.round(H.price * 0.6)];
  PLAYER_ACC.items.push(item);
  myHorse.owned = { breed: key, name, item };
  myHorse.model = horseModel(anyOf(H.colors), { saddle: true });
  bake(myHorse.model.root, myHorse.model.legs);
  myHorse.model.root.dynamic = true;
  Object.assign(myHorse, { x: STABLE.tether.x, z: STABLE.tether.z, rot: STABLE.tether.rot, state: 'idle' });
  horseBtn.classList.add('owned');
  return `This is ${name}. ${key === 'courser' ? 'Fast as gossip.' : key === 'pony' ? 'Small, stubborn, and never tired.' : 'Slow, but she has never once thrown a rider.'} ${name} is waiting at the rail. (${isTouch ? 'Tap 🐎' : 'Press H'} to ride, and again to get down.)`;
}
export function sellHorse(n) {
  const half = Math.round(HORSES[myHorse.owned.breed].price / 2), name = myHorse.owned.name;
  if (!n.account || !pay(n.account, PLAYER_ACC, half, `Sold ${name} back to the stables`)) return "I can't pay you today. Come back after market day.";
  if (myHorse.state === 'ridden') dismount();
  PLAYER_ACC.items.splice(PLAYER_ACC.items.indexOf(myHorse.owned.item), 1);
  scene.remove(myHorse.model.root);
  myHorse.owned = myHorse.model = null;
  horseBtn.classList.remove('owned');
  return `I'll look after ${name}. You can visit. Bring an apple.`;
}
export function mount() {
  myHorse.state = 'ridden';
  player.pos.set(myHorse.x, 0, myHorse.z);
  player.rig.root.rotation.y = myHorse.rot;
  player.radius = 0.55;
}
function dismount() {
  const r = player.rig.root.rotation.y;
  Object.assign(myHorse, { state: 'idle', x: player.pos.x, z: player.pos.z, rot: r, cur: 0 });
  player.pos.x += Math.cos(r) * 1.2;
  player.pos.z -= Math.sin(r) * 1.2;
  player.pos.y = 0;
  player.radius = CFG.radius;
  for (const l of [player.rig.legL, player.rig.legR, player.rig.armL, player.rig.armR]) l.rotation.set(0, 0, 0);
}
export function toggleHorse() {
  if (!myHorse.owned || travel.town || player.onCart || dialogue.npc) return;
  if (inTavern(player.pos.x, player.pos.z)) return;   // no horses in the tavern
  if (myHorse.state === 'ridden') dismount();
  else if (Math.hypot(player.pos.x - myHorse.x, player.pos.z - myHorse.z) < 3.2) mount();
  else myHorse.state = 'coming'; // a whistle: the horse trots over
}
export function updateMyHorse(dt) {
  if (!myHorse.owned) return;
  const m = myHorse.model;
  if (myHorse.state === 'ridden') { // follows the rider (see updatePlayer)
    m.root.position.set(player.pos.x, player.pos.y, player.pos.z);
    m.root.rotation.y = player.rig.root.rotation.y;
    animateHorse(m, dt, player.grounded ? Math.hypot(player.vel.x, player.vel.z) : 0);
    return;
  }
  let target = 0;
  if (myHorse.state === 'coming') {
    const dx = player.pos.x - myHorse.x, dz = player.pos.z - myHorse.z, d = Math.hypot(dx, dz);
    if (d < 2) mount();
    else { myHorse.rot = Math.atan2(dx, dz); target = Math.min(7, d); }
  }
  myHorse.cur += (target - myHorse.cur) * Math.min(1, dt * 3);
  myHorse.x += Math.sin(myHorse.rot) * myHorse.cur * dt;
  myHorse.z += Math.cos(myHorse.rot) * myHorse.cur * dt;
  m.root.position.set(myHorse.x, 0, myHorse.z);
  m.root.rotation.y = myHorse.rot;
  animateHorse(m, dt, myHorse.cur);
}

// --- choices when talking to traffic ---
export function vehicleChoices(v) {
  const out = [], T = v.T;
  if (v.type !== 'rider' && v.state === 'stopped' && !player.onCart) {
    out.push({ label: `Ride to ${T.name} (${money(T.fare)}, about ${Math.round(T.hours * 0.6)} hours)`, run: () => rideWith(v) });
  }
  if (v.type === 'cart' && v.state === 'stopped' && !v.helped && v.paid) {
    out.push({ label: `Help ${v.haul.kind === 'deliver' ? 'unload' : 'load'} the ${CARGO_WORDS[v.haul.cargo]} (1 hour)`, run: () => helpCarter(v) });
  }
  return out;
}
function rideWith(v) {
  const T = v.T;
  if (!pay(PLAYER_ACC, T.acc, T.fare, `Fare to ${T.name}`)) return 'Coin first, friend. The road is long and my horse eats.';
  board(v);
  v.wait = 0; v.departAt = 0; // off we go as soon as you're settled
  return v.type === 'coach' ? `Right, that's everyone. Next stop, ${T.name}!`
                            : `Climb on the back, then. Mind the ${CARGO_WORDS[v.haul?.cargo] ?? 'mud'}. Next stop, ${T.name}! (Jump to get off.)`;
}
function helpCarter(v) {
  v.helped = true;
  passHours(1);
  const c = 2 + Math.floor(Math.random() * 3);
  pay(v.T.acc, PLAYER_ACC, c, `Helped a carter from ${v.T.name}`);
  return `"Many hands, light work." An hour later the carter presses ${money(c)} into your palm.`;
}

// Runs once at startup, in order with the other modules (see main.js)
export function init() {

  // --- riding on the back of a cart ---
  SEAT = new Vec3();
  horseBtn = document.getElementById('btn-horse');
  horseBtn.addEventListener('touchstart', (e) => { e.preventDefault(); toggleHorse(); }, { passive: false });
}
