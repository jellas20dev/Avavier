import { money } from '../data/money.js';
import { HORSES, TOWNS, TOWN_BY_ROAD } from '../data/towns.js';
import { ROADS, ROAD_END, lanePt } from '../world/ground.js';
import { gameTime, ordinal } from './time.js';
import { PLAYER_ACC, pay } from './economy.js';
import { player } from './npcs.js';
import { endDialogue } from './dialogue.js';
import { isTouch, view } from './input.js';
import { PLAYER_ITEMS, passHours } from './trade.js';
import { absHour, board, mount, myHorse, randIn, roadAngle, spawnCarter, spawnRider, spawnVehicle } from './traffic.js';

// ============================================================
//  TRAVEL — walking or riding off the end of a road, or riding a cart,
//  takes you to a neighboring town. Time passes on the road; while you
//  are away the town is a page of choices, and Millbrook waits.
// ============================================================
export const travel = { town: null, how: null, news: 0 };
let journeyEl;
let jrHead, jrTime;
let jrText, jrChoicesEl;
let jrChoices = [];
const TOWN_WORK = {
  thornwick: 'You haul crates off a river barge until your arms ache. The bargemaster pays in clipped coins, but pays.',
  highcairn: 'You hold sheep for the shearers all afternoon. The sheep have opinions about this.',
  ironhollow: 'You sort ore at the pithead: good iron left, slag right, the odd green lump into a box nobody will touch.',
  fernwatch: 'You stack charcoal for the burners. They keep glancing at the trees, and so, after a while, do you.',
};

export function travelHours(key, how) {
  const T = TOWNS[key];
  return how === 'horse' ? T.hours * HORSES[myHorse.owned.breed].travel : how === 'cart' ? T.hours * 0.6 : T.hours;
}
export function roadEnd() {
  if (player.onCart || travel.town) return null;
  for (let r = 0; r < 4; r++) {
    const [dx, dz] = ROADS[r], t = player.pos.x * dx + player.pos.z * dz, o = -player.pos.x * dz + player.pos.z * dx;
    if (t > ROAD_END && Math.abs(o) < 8) return TOWN_BY_ROAD[r];
  }
  return null;
}
export function goToTown(key, how) {
  const T = TOWNS[key];
  endDialogue();
  passHours(Math.max(0.2, travelHours(key, how) - (how === 'cart' ? 0.4 : 0)));
  Object.assign(travel, { town: key, how });
  player.rig.root.setEnabled(false);
  if (how === 'horse') myHorse.model.root.setEnabled(false);
  if (document.pointerLockElement) document.exitPointerLock();
  journeyEl.classList.add('open');
  const way = how === 'cart' ? 'after a long, bumpy ride on the back of a cart' : how === 'horse' ? `on ${myHorse.owned.name}'s back` : 'on tired feet';
  renderTown(`<p>You reach ${T.name} ${way}.</p>` + T.about.map(p => `<p>${p}</p>`).join(''));
}
function leaveTown(how) {
  const key = travel.town, T = TOWNS[key];
  if (how === 'cart' && !pay(PLAYER_ACC, T.acc, T.fare, `Fare home from ${T.name}`)) return '<p>You count your coppers twice. Not enough for the fare.</p>';
  passHours(Math.max(0.2, travelHours(key, how) - (how === 'cart' ? 0.5 : 0)));
  travel.town = null;
  journeyEl.classList.remove('open');
  player.rig.root.setEnabled(true);
  view.yaw = roadAngle(T.road);           // camera behind you, looking toward the village
  if (how === 'cart') {
    const v = spawnCarter({ town: key, kind: 'deliver', startT: 70 }) ?? spawnVehicle({ type: 'coach', town: key, stopKind: 'market', departAt: absHour() + 1 });
    board(v);
    return null;
  }
  const p = lanePt(T.road, ROAD_END - 3, 0);
  player.pos.set(p.x, 0, p.z);
  player.vel.set(0, 0, 0);
  player.rig.root.rotation.y = roadAngle(T.road) + Math.PI;
  if (how === 'horse') {
    myHorse.model.root.setEnabled(true);
    Object.assign(myHorse, { x: p.x, z: p.z, rot: player.rig.root.rotation.y });
    mount();
  }
  return null;
}
function renderTown(msg) {
  const T = TOWNS[travel.town], h = gameTime.hour, P = PLAYER_ACC;
  jrHead.innerHTML = `${T.name}<small>${T.kind}</small>`;
  const c = gameTime.cal, hh = String(Math.floor(h)).padStart(2, '0'), mm = String(Math.floor(h % 1 * 60)).padStart(2, '0');
  jrTime.textContent = `${c.weekdayName}, ${ordinal(c.day)} of ${c.monthName} · ${hh}:${mm} · 👛 ${money(P.purse)}`;
  jrText.innerHTML = msg;
  const night = h >= 20 || h < 6;
  jrChoices = [
    ['Ask around for news', townNews],
    ...T.goods.map(([item, price]) => [`Buy ${item} (${money(price)})`, () => townBuy(item, price)]),
    [`Work at the market for 3 hours (${money(T.work[0])}–${money(T.work[1])})`, townWork, night && 'closed at night'],
    [`Take a room at the inn (${money(T.inn)})`, townSleep],
    [`Ride back to Millbrook with a carter (${money(T.fare)}, about ${Math.round(T.hours * 0.6)} hours)`, () => leaveTown('cart'),
     !(h >= 6 && h < 18) ? 'no carts until morning' : P.purse < T.fare && 'not enough coin'],
    travel.how === 'horse' ? [`Ride ${myHorse.owned.name} home (about ${Math.round(travelHours(travel.town, 'horse'))} hours)`, () => leaveTown('horse')]
                           : [`Walk back to Millbrook (about ${T.hours} hours)`, () => leaveTown('foot')],
  ];
  jrChoicesEl.innerHTML = '';
  jrChoices.forEach(([label, , no], i) => {
    const b = document.createElement('button');
    b.textContent = `${isTouch ? '' : i + 1 + '. '}${label}${no ? ` (${no})` : ''}`;
    b.disabled = !!no;
    b.addEventListener('click', () => townChoose(i));
    b.addEventListener('touchstart', (e) => { e.preventDefault(); townChoose(i); }, { passive: false });
    jrChoicesEl.appendChild(b);
  });
}
export function townChoose(i) {
  const c = jrChoices[i];
  if (!travel.town || !c || c[2]) return;
  const msg = c[1]();
  if (travel.town) renderTown(msg);
}
function townNews() {
  const T = TOWNS[travel.town], line = T.news[travel.news++ % T.news.length];
  return `<p class="said">"${line}"</p>`;
}
function townBuy(item, price) {
  const T = TOWNS[travel.town];
  if (!pay(PLAYER_ACC, T.acc, price, `Bought ${item} in ${T.name}`)) return `<p>The stallholder looks at your purse, then at you, and shakes her head.</p>`;
  PLAYER_ITEMS.push(`${item} (from ${T.name})`);
  return `<p>You buy ${item}. It goes in your bag.</p>`;
}
function townWork() {
  const T = TOWNS[travel.town], c = Math.round(randIn(...T.work));
  passHours(3);
  pay(T.acc, PLAYER_ACC, c, `Work in ${T.name}`);
  return `<p>${TOWN_WORK[travel.town]}</p><p>You earn ${money(c)}.</p>`;
}
function townSleep() {
  const T = TOWNS[travel.town];
  if (!pay(PLAYER_ACC, T.acc, T.inn, `A room at the inn in ${T.name}`)) return '<p>The innkeeper points you to the stable. You decline.</p>';
  passHours((24 - gameTime.hour + 7) % 24 || 24);
  return `<p>You sleep in a strange bed in ${T.name} and wake to strange bells.</p>`;
}

// Runs once at startup, in order with the other modules (see main.js)
export function init() {
  journeyEl = document.getElementById('journey');
  jrHead = document.getElementById('jr-head');
  jrTime = document.getElementById('jr-time');
  jrText = document.getElementById('jr-text');
  jrChoicesEl = document.getElementById('jr-choices');

  // a few carts and a rider already on the roads when the game starts
  spawnCarter({ startT: 60 });
  spawnCarter({ startT: 95 });
  spawnRider({ startT: 80 });
}
