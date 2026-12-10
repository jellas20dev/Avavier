import { CFG } from '../config.js';
import { NPCS } from '../data/npcs.js';
import { SEASON_WORK, WEATHER_LINES } from '../data/seasons.js';
import { MONEY_LINES } from '../data/towns.js';
import { GATE_Z, turnToward } from '../world/common.js';
import { BANK_PLACE, CHAPEL_PLACE, PLAZA_PLACE, TAVERN_PLACE } from '../world/places.js';
import { animateRig, makeCharacter } from '../world/characters.js';
import { moveAxis, pointBlocked } from '../world/collision.js';
import { gameTime } from './time.js';
import { climate } from './weather.js';
import { bankVisit, dailyNeed } from './economy.js';
import { buildRoute, desiredPlace } from './routines.js';
import { dialogue } from './dialogue.js';
import { claimSeat, leaveSeat, patronLine, poseSeated } from './tavern.js';
import { TAVERN } from '../world/tavern.js';
import { actorVisible } from '../engine/culling.js';

export let player;
// how long ago the jump key was pressed / the player stood on something (coyote time)
export const jump = { sinceGrounded: 0, sincePressed: 99 };

let ROUTES;

export let labelsEl;
export let npcs;
export const isVisible = (n) => !n.hidden && n.hideTimer <= 0;

// ============================================================
//  NPC AI
// ============================================================
function startTrip(n, key) {
  leaveSeat(n); // stands up from the bench first
  const from = n.places[n.placeKey], to = n.places[key];
  n.route = buildRoute(from, to);
  if (n.hidden) { // leaving the house: step out of the door
    n.hidden = false;
    const s = n.route.shift();
    n.pos.set(s.x, 0, s.z);
  }
  n.placeKey = key;
  n.target = null;
  n.stuckTime = 0;
}

function pickTarget(n, place) {
  if (place.kind === 'patrol') {
    const route = ROUTES[place.route];
    n.routeIndex = (n.routeIndex + 1) % route.length;
    n.target = route[n.routeIndex];
    return;
  }
  for (let i = 0; i < 12; i++) {
    const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * place.radius;
    const x = place.x + Math.cos(a) * r, z = place.z + Math.sin(a) * r;
    if (!pointBlocked(x, z, 0.7)) { n.target = { x, z }; return; }
  }
  n.wait = 1; // couldn't find a free spot, try again later
}

export function updateNPC(n, dt, time) {
  const talking = dialogue.npc === n;

  // check the routine now and then
  if (!talking && (n.scheduleTimer -= dt) <= 0) {
    n.scheduleTimer = 0.5 + Math.random() * 0.5;
    const want = desiredPlace(n);
    if (want !== n.placeKey) startTrip(n, want);
  }
  if (n.hideTimer > 0) n.hideTimer -= dt;
  if (!isVisible(n)) return;
  const shown = n.shown !== false;   // drawn last frame? (see cullNPCs) If not, no need to animate

  const place = n.places[n.placeKey];
  if (n.seated) { n.vel.set(0, 0, 0); if (shown) poseSeated(n, time); return; } // on a tavern bench (talking too)
  const toPX = player.pos.x - n.pos.x, toPZ = player.pos.z - n.pos.z;
  const playerDist = Math.hypot(toPX, toPZ);
  const boost = gameTime.fast ? 3 : 1; // walk faster while time is fast-forwarded
  let dirX = 0, dirZ = 0, face = null, speed = (n.def.speed ?? 1.4) * boost * (climate.snowCover > 0.5 ? 0.8 : 1);
  const traveling = n.route.length > 0;
  if (n.placeKey === 'bank' && !traveling && !talking && (n.bankTime = (n.bankTime ?? 0) + dt * boost) > 4) {
    n.bankTime = 0;
    if (n.account) bankVisit(n.account); else n.errand = null;
  }

  if (talking) face = Math.atan2(toPX, toPZ);
  else if (traveling) {
    const wp = n.route[0];
    if (wp.teleport) { // walked in one door, comes out of the other
      n.pos.set(wp.x, 0, wp.z);
      n.route.shift();
      n.hideTimer = 1.5;
    } else {
      const tx = wp.x - n.pos.x, tz = wp.z - n.pos.z, dist = Math.hypot(tx, tz);
      if (dist < 0.4) {
        n.route.shift();
        n.stuckTime = 0;
        if (!n.route.length && place.kind === 'inside') n.hidden = true; // home: goes inside
      } else if (playerDist > 1.2) {
        dirX = tx / dist; dirZ = tz / dist; speed *= 1.2; // a brisk walk
      }
    }
  } else if (place.kind === 'stand') {
    const tx = place.x - n.pos.x, tz = place.z - n.pos.z, dist = Math.hypot(tx, tz);
    if (dist > 0.3) { dirX = tx / dist; dirZ = tz / dist; } else face = place.rot;
  } else if (place.kind === 'inside') {
    n.hidden = true;
  } else if (place.kind === 'seat') { // the tavern: find a free seat and sit down
    if (!n.seat && (n.seatTry = (n.seatTry ?? 0) - dt) <= 0) { n.seat = claimSeat(n); n.seatTry = 4; }
    if (n.seat) {
      const s = n.seat, tx = s.x - n.pos.x, tz = s.z - n.pos.z, dist = Math.hypot(tx, tz);
      n.seatWalk = (n.seatWalk ?? 0) + dt;
      if (dist < 0.25 || n.seatWalk > 8) { n.pos.set(s.x, 0, s.z); n.seated = true; n.seatWalk = 0; } // squeezes past the table if need be
      else if (playerDist > 0.9) { dirX = tx / dist; dirZ = tz / dist; }
    } else if (n.wait > 0) n.wait -= dt;
    else {                                  // no free seat: stand about in the aisle
      if (!n.target) pickTarget(n, TAVERN.standing);
      if (n.target) {
        const tx = n.target.x - n.pos.x, tz = n.target.z - n.pos.z, dist = Math.hypot(tx, tz);
        if (dist < 0.3) { n.target = null; n.wait = 3 + Math.random() * 6; } else { dirX = tx / dist; dirZ = tz / dist; }
      }
    }
  } else if (place.kind === 'serve') {   // Bess: wherever place.next sends her (a table, the bar)
    if (n.wait > 0) n.wait -= dt;
    else {
      if (!n.target) n.target = place.next(n);
      const tx = n.target.x - n.pos.x, tz = n.target.z - n.pos.z, dist = Math.hypot(tx, tz);
      if (dist < 0.35) { n.wait = n.target.wait ?? 2; n.facing = n.target.face ?? null; n.target = null; }
      else if (playerDist > 0.9) { dirX = tx / dist; dirZ = tz / dist; }
    }
    if (n.wait > 0 && n.facing) face = Math.atan2(n.facing.x - n.pos.x, n.facing.z - n.pos.z);
  } else if (n.wait > 0) n.wait -= dt;
  else {
    if (!n.target) pickTarget(n, place);
    if (n.target) {
      const tx = n.target.x - n.pos.x, tz = n.target.z - n.pos.z, dist = Math.hypot(tx, tz);
      if (dist < 0.3) {
        n.target = null;
        n.wait = place.kind === 'patrol' ? 1 + Math.random() * 2 : 2 + Math.random() * 5;
      } else if (playerDist > 1.4) { // politely stop if the player is in the way
        dirX = tx / dist; dirZ = tz / dist;
      }
    }
  }

  const k = 1 - Math.exp(-8 * dt);
  n.vel.x += (dirX * speed - n.vel.x) * k;
  n.vel.z += (dirZ * speed - n.vel.z) * k;
  n.blocked = false;
  const before = n.pos.x + n.pos.z;
  moveAxis(n, 'x', n.vel.x * dt);
  moveAxis(n, 'z', n.vel.z * dt);

  if (traveling && (dirX || dirZ)) {
    // stuck on the way? after a moment, just hop to the next waypoint
    if (n.blocked || Math.abs(n.pos.x + n.pos.z - before) < 0.002) n.stuckTime += dt; else n.stuckTime = 0;
    if (n.stuckTime > 2 && n.route.length) { const wp = n.route[0]; n.pos.set(wp.x, 0, wp.z); n.stuckTime = 0; }
  } else if (n.blocked && n.target) {
    n.blockedTime += dt;
    if (n.blockedTime > 0.5) { n.target = null; n.wait = 0.5; n.blockedTime = 0; }
  } else n.blockedTime = 0;

  if (face === null && Math.hypot(n.vel.x, n.vel.z) > 0.3) face = Math.atan2(n.vel.x, n.vel.z);
  if (face === null && !traveling && place.faceTo) face = Math.atan2(place.faceTo.x - n.pos.x, place.faceTo.z - n.pos.z);
  if (face !== null) turnToward(n.rig.root, face, dt * 6);

  // standing NPCs look around a little
  const idleStand = !talking && !traveling && place.kind === 'stand';
  const headTarget = idleStand ? Math.sin(time * 0.4 + n.seed) * 0.5 : 0;
  n.rig.head.rotation.y += (headTarget - n.rig.head.rotation.y) * Math.min(1, dt * 3);

  n.rig.root.position.set(n.pos.x, n.pos.y, n.pos.z);
  if (shown) animateRig(n, dt, time);
}

// Once the camera has moved: who is drawn this frame. Out of view, far away,
// in another room or behind a house: not drawn (and not animated next frame).
export function cullNPCs() {
  for (const n of npcs) {
    n.shown = isVisible(n) && (dialogue.npc === n || actorVisible(n.pos.x, n.pos.y, n.pos.z, n.height));
    n.rig.root.setEnabled(n.shown);
  }
}

// NPCs keep a little personal space (so crowds don't melt into one blob)
export function separateNPCs() {
  const vis = npcs.filter(n => isVisible(n) && !n.seated);
  for (let i = 0; i < vis.length; i++) {
    for (let j = i + 1; j < vis.length; j++) {
      const a = vis[i], b = vis[j], dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z;
      const min = a.radius + b.radius + 0.15, dSq = dx * dx + dz * dz;
      if (dSq >= min * min || dSq < 1e-6) continue;
      const d = Math.sqrt(dSq), push = (min - d) / 2;
      a.pos.x -= dx / d * push; a.pos.z -= dz / d * push;
      b.pos.x += dx / d * push; b.pos.z += dz / d * push;
    }
  }
}

// A line that depends on the hour, the day and the moon, said before the usual talk
export const oneOf = (arr) => arr[Math.floor(Math.random() * arr.length)];
export function contextLine(n) {
  const h = gameTime.hour, c = gameTime.cal, night = h >= 21 || h < 5;
  if (n.def.schedule === 'watcher' && c.fullMoon && night) return 'Look at the water, child. Look! I told them. I told them all.';
  const f = c.festival, w = climate, kid = ['child', 'teen'].includes(n.def.schedule);
  const thanks = patronLine(n);
  if (thanks) return thanks;
  if (f && h >= f.from - 4 && h < f.to) return f.line;
  if (n.placeKey === 'bank') return oneOf(MONEY_LINES.queue);
  if (night) {
    if (c.newMoon) return 'No moon tonight. Folk here bar their doors on moonless nights. You should too.';
    if (c.fullMoon) return 'Full moon tonight. Have you looked at the well? Go on. Look.';
    return oneOf(["It's late, traveler. Only the inn and the guards keep these hours.", 'Quiet night. I like it when the village sleeps.']);
  }
  if (Math.random() < 0.7) {
    if (w.weather === 'storm' && w.rain > 0.5) return oneOf(WEATHER_LINES.storm);
    if (w.rain > 0.3) return oneOf(WEATHER_LINES.rain);
    if (w.snow > 0.3 || w.snowCover > 0.4) return oneOf(kid ? WEATHER_LINES.snowKid : WEATHER_LINES.snow);
    if (w.fog > 0.6) return oneOf(WEATHER_LINES.fog);
    if (w.temp > 27) return oneOf(WEATHER_LINES.hot);
    if (w.temp < -3) return oneOf(WEATHER_LINES.cold);
  }
  const acc = n.account;
  if (acc?.kind === 'person' && Math.random() < 0.35) {
    if (acc.lastBank === gameTime.day) return oneOf(MONEY_LINES.banked);
    if (acc.debt > 0 && acc.debt > acc.purse + acc.bank) return oneOf(MONEY_LINES.debt);
    if (acc.purse < dailyNeed(acc) * 2) return oneOf(MONEY_LINES.broke);
    if (acc.home?.type === 'rents' && c.day >= 24) return oneOf(MONEY_LINES.rent);
    if (acc.tier === 'wealthy') return oneOf(MONEY_LINES.rich);
  }
  const work = SEASON_WORK[n.def.profession]?.[c.season];
  if (work && n.placeKey === 'work' && Math.random() < 0.6) return work;
  if (n.placeKey === 'chapel') return oneOf(['Blessed Lightsday to you.', 'Brother Aldric is long-winded today. Shh.']);
  if (n.placeKey === 'tavern') return oneOf(['A drink after a long day. Nothing better.', "Hilda's ale tastes better every year. Or I get older."]);
  if (c.restDay) return 'Blessed Lightsday. No work today, thank the Light.';
  if (h < 8) return 'Early riser, eh? Good. The best hours are the first ones.';
  return null;
}

// Runs once at startup, in order with the other modules (see main.js)
export function init() {

  // ============================================================
  //  SPAWN PLAYER AND NPCs
  // ============================================================
  player = makeCharacter({ shirt: 0x3b6fd8, hair: 0x5a3a1a }, 0, GATE_Z + 8, Math.PI);
  player.radius = CFG.radius;
  player.height = CFG.height;

  ROUTES = {
    plazaRing: Array.from({ length: 8 }, (_, i) => {
      const a = i * Math.PI / 4;
      return { x: Math.sin(a) * 16, z: Math.cos(a) * 16 };
    }),
  };

  labelsEl = document.getElementById('labels');
  npcs = NPCS.map((def) => {
    const n = makeCharacter(def.look, 0, 0, 0);
    Object.assign(n, {
      def, target: null, wait: Math.random() * 3, blockedTime: 0, routeIndex: 0, talkCount: 0,
      places: { ...def.places, tavern: TAVERN_PLACE, chapel: CHAPEL_PLACE, plaza: PLAZA_PLACE, bank: BANK_PLACE },
      placeKey: null, route: [], hidden: false, hideTimer: 0, scheduleTimer: Math.random(), stuckTime: 0,
    });
    // start the game already where they want to be
    n.placeKey = desiredPlace(n);
    const p = n.places[n.placeKey];
    if (p.kind === 'patrol') n.pos.set(ROUTES[p.route][0].x, 0, ROUTES[p.route][0].z);
    else if (p.kind === 'wander') n.pos.set(p.x + (Math.random() - 0.5) * 2, 0, p.z + (Math.random() - 0.5) * 2);
    else n.pos.set(p.x, 0, p.z);
    if (p.kind === 'stand') n.rig.root.rotation.y = p.rot;
    n.hidden = p.kind === 'inside';
    n.rig.root.position.set(n.pos.x, n.pos.y, n.pos.z);

    n.label = document.createElement('div');
    n.label.innerHTML = `${def.name}<small>${def.role}</small>`;
  labelsEl.appendChild(n.label);
    return n;
  });
}
