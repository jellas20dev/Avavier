import { dispose } from '../engine/mesh.js';
import { makeCharacter } from '../world/characters.js';
import { TAVERN, inTavern } from '../world/tavern.js';
import { TAVERN_PLACE } from '../world/places.js';
import { GUEST_KINDS, GUEST_LINES, GUEST_NAMES, MENU, SERVER } from '../data/tavern.js';
import { TOWNS } from '../data/towns.js';
import { HAIR_COLORS, SKIN_TONES } from '../data/villagers.js';
import { gameTime } from './time.js';
import { climate } from './weather.js';
import { ACCOUNTS, pay } from './economy.js';
import { labelsEl, npcs, oneOf } from './npcs.js';
import { dialogue, endDialogue } from './dialogue.js';
import { cellar, hearNews, nowHours, serve, tavernOpen } from './tavern.js';

// ============================================================
//  STRANGERS AT THE SLEEPY BOAR — drovers, pilgrims, tinkers, sellswords...
//  They come in through the front door, take a free seat, order a drink
//  every hour or so (out of the cellar, paid to Hilda with coin they brought
//  from their town), and leave after an hour or three, or at closing time.
//  More of them in the evening, in the rain, on festival days and when a
//  rider stops at the inn. You can talk to them, buy them a drink, or play
//  dice with them, like with anyone in the tavern.
//
//  And Bess, Hilda's niece, who carries the mugs from the bar to the tables
//  while the door is open.
// ============================================================
const MAX_GUESTS = 9;
const pt = (p) => ({ x: p.x, z: p.z });
const anyOf = (a) => a[Math.floor(Math.random() * a.length)];
const between = (a, b) => a + Math.random() * (b - a);
const hilda = () => ACCOUNTS.find(a => a.name === 'Hilda');
const guests = [];
let AWAY, lastHours = null, bess;

// How many strangers walk in per game hour, by the hour of the day
function arrivalRate() {
  const h = gameTime.hour, c = gameTime.cal;
  let r = h < 12 ? 0.5 : h < 14 ? 1.3 : h < 17 ? 0.7 : h < 22 ? 2.2 : h < 24 ? 1.1 : 0.3;
  if (climate.rain > 0.3 || climate.snow > 0.3) r *= 1.5;      // nobody sits outside in this
  if (c.festival) r *= 2;
  if (c.fullMoon) r *= 1.3;
  if (c.restDay) r *= 0.6;
  return r;
}

// A stranger walks in (town: where they come from, or any)
export function guestArrives(town = null) {
  if (!tavernOpen() || guests.length >= MAX_GUESTS) return null;
  const kind = anyOf(GUEST_KINDS), from = town && kind.from.includes(town) ? town : town ?? anyOf(kind.from);
  const T = TOWNS[from], sex = Math.random() < 0.7 ? 'm' : 'f', first = anyOf(GUEST_NAMES[sex]);
  if (guests.some(g => g.def.first === first)) return null;    // two Garths at once would be confusing
  const look = {
    skin: anyOf(SKIN_TONES), hair: anyOf(HAIR_COLORS), shirt: anyOf(kind.shirt), pants: anyOf([0x3a3a3a, 0x4a3a2a, 0x2d2d3a]),
    shoes: 0x3a2a1c, hat: Math.random() < 0.7 ? kind.hat : undefined, hatColor: anyOf([0x5a4a3a, 0x3a3a32, 0x6a4a2a]),
    beard: sex === 'm' && Math.random() < 0.5 ? anyOf([0x3a2a1a, 0x5a3a1a, 0x8a8a8a]) : undefined,
    dress: sex === 'f' && Math.random() < 0.6, scale: between(0.95, 1.05),
  };
  const D = TAVERN.doorIn, n = makeCharacter(look, D.x, D.z, Math.PI);
  const acc = { name: `${first} the ${kind.role.toLowerCase()}`, kind: 'guest', purse: 0, log: [], town: T };
  pay(T.acc, acc, Math.round(between(...kind.purse)), 'Coin for the road');   // they bring it from home...
  Object.assign(n, {
    def: { name: first, first, role: `${kind.role} from ${T.name}`, schedule: 'guest', speed: 1.3, look,
           dialogue: [...kind.lines.map(l => [...l]), [oneOf(GUEST_LINES.leaving)]] },
    kind, account: acc, target: null, wait: 0.5, blockedTime: 0, routeIndex: 0, talkCount: 0,
    places: { tavern: TAVERN_PLACE, away: AWAY }, placeKey: 'tavern', route: [], hidden: false, hideTimer: 0,
    scheduleTimer: 1, stuckTime: 0,
    leaveAt: nowHours() + between(0.7, 2.6), nextDrink: nowHours() + between(0.05, 0.3),
  });
  n.label = document.createElement('div');
  n.label.innerHTML = `${first}<small>${n.def.role}</small>`;
  labelsEl.appendChild(n.label);
  npcs.push(n);
  guests.push(n);
  return n;
}

// They leave: what's left in the purse goes home with them
function guestLeaves(n) {
  if (dialogue.npc === n) endDialogue();
  if (n.seat) { n.seat.taken = null; n.seat = null; }
  pay(n.account, n.account.town.acc, n.account.purse, 'Back home with what was left');
  n.label.remove();
  dispose(n.rig.root);
  npcs.splice(npcs.indexOf(n), 1);
  guests.splice(guests.indexOf(n), 1);
}

// A stranger at a table calls for another drink (Bess brings it over)
function orderDrink(n) {
  const likes = n.kind.drinks.map(id => MENU.find(m => m.id === id)).filter(it => it && (!it.stock || cellar[it.stock] > 0));
  const it = Math.random() < 0.7 ? likes[0] : anyOf(likes);         // mostly their usual
  if (!it) { n.leaveAt = nowHours(); return; }                       // nothing they like left: off they go
  if (!pay(n.account, hilda(), it.price, `${it.label[0].toUpperCase() + it.label.slice(1)} for a stranger`)) {
    n.leaveAt = nowHours();                                          // out of coin: time to go
    return;
  }
  if (it.stock) serve(it.stock);
  n.drinks = (n.drinks ?? 0) + 1;
  bess.calls.push(n);
}

export function updateGuests() {
  const now = nowHours(), dh = lastHours === null ? 0 : Math.max(0, Math.min(2, now - lastHours));
  lastHours = now;
  // arrivals (also while time races by: the chance grows with the hours that pass)
  if (tavernOpen() && dh > 0 && Math.random() < arrivalRate() * dh) guestArrives();
  for (const n of [...guests]) {
    if (n.placeKey === 'away' && n.hidden) { guestLeaves(n); continue; }
    if (n.seated && now >= n.nextDrink) {
      orderDrink(n);
      n.nextDrink = now + between(0.6, 1.3);
    }
  }
}

// --- Bess: from the bar to whoever called for a drink, then back ---
// (the 'serve' place: npcs.js asks place.next(n) for where to walk to next)
function bessNext(n) {
  const B = TAVERN.bar, home = { x: B.x + 4.4, z: B.z + 1.6 };
  if (n.carrying) {                                    // at the bar: pick up the next mug
    n.carrying = null;
    return { ...home, wait: between(2, 5) };
  }
  let who = n.calls.shift();
  while (who && !(who.seated && npcs.includes(who))) who = n.calls.shift();
  if (!who && Math.random() < 0.4) {                   // nobody calling: wipe a table, collect mugs
    const busy = TAVERN.seats.filter(s => s.taken);
    if (busy.length) who = busy[Math.floor(Math.random() * busy.length)].taken;
  }
  if (!who?.seat) return { ...home, wait: between(3, 7) };
  n.carrying = who;
  const s = who.seat, cx = TAVERN.x, cz = TAVERN.z + 1;       // step towards the middle of the room from the seat
  const dx = cx - s.x, dz = cz - s.z, d = Math.hypot(dx, dz) || 1;
  return { x: s.x + dx / d * 0.85, z: s.z + dz / d * 0.85, wait: between(1.5, 3), face: { x: s.x, z: s.z } };
}

// Runs once at startup, in order with the other modules (see main.js)
export function init() {
  const D = TAVERN.doorIn, B = TAVERN.bar, S = TAVERN.stairs;
  AWAY = { kind: 'inside', x: D.x, z: D.z, path: [pt(D)], road: 3, t: 22, building: 'tavern', inner: 1 };
  // Bess works the floor while the inn is open and sleeps upstairs
  const work = { kind: 'serve', x: B.x + 4.4, z: B.z + 1.6, path: [pt({ x: B.x + 4.4, z: B.z + 1.6 }), pt(D)], road: 3, t: 22, building: 'tavern', inner: 1, next: bessNext };
  const home = { kind: 'inside', x: S.x, z: S.z, path: [pt(S), pt(D)], road: 3, t: 22, building: 'tavern', inner: 1 };
  const open = tavernOpen(), at = open ? work : home;
  bess = makeCharacter(SERVER.look, at.x, at.z, 0);
  Object.assign(bess, {
    def: { ...SERVER, speed: 1.7 }, target: null, wait: 1, blockedTime: 0, routeIndex: 0, talkCount: 0,
    places: { work, home }, placeKey: open ? 'work' : 'home', route: [], hidden: !open, hideTimer: 0,
    scheduleTimer: 1, stuckTime: 0, calls: [], carrying: null,
  });
  bess.label = document.createElement('div');
  bess.label.innerHTML = `${SERVER.name}<small>${SERVER.role}</small>`;
  labelsEl.appendChild(bess.label);
  npcs.push(bess);
  // the evening is already under way: a few strangers are in their seats
  if (open) {
    const n = Math.round(arrivalRate() * 1.2);
    for (let i = 0; i < n; i++) {
      const g = guestArrives();
      if (!g || !(g.seat = claimFree(g))) continue;
      g.pos.set(g.seat.x, 0, g.seat.z);
      g.seated = true;
    }
  }
  lastHours = nowHours();
  if (guests.length) hearNews(`There's a ${guests[0].kind.role.toLowerCase()} from ${guests[0].account.town.name} in tonight, drinking like it's free.`);
}
function claimFree(n) {
  const free = TAVERN.seats.filter(s => !s.taken);
  if (!free.length) return null;
  const s = free[Math.floor(Math.random() * free.length)];
  s.taken = n;
  return s;
}
export const guestCount = () => guests.filter(g => inTavern(g.pos.x, g.pos.z)).length;
