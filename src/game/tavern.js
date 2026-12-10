import { box } from '../engine/geometry.js';
import { add, bake, group } from '../engine/mesh.js';
import { cyl } from '../world/common.js';
import { sitPose } from '../world/models.js';
import { TAVERN, inTavern } from '../world/tavern.js';
import { money } from '../data/money.js';
import { TOWNS } from '../data/towns.js';
import { CALENDAR } from '../data/calendar.js';
import { FESTIVALS } from '../data/seasons.js';
import { BAR_LINES, CELLAR, CLOSING_LINES, DICE_LINES, HOURS, HOUSE_BREW, MENU, MYSTERY_RUMORS, RESTOCK, SONGS, STEWS, THANKS } from '../data/tavern.js';
import { gameTime } from './time.js';
import { climate } from './weather.js';
import { darkness } from './sky.js';
import { ACCOUNTS, PLAYER_ACC, pay } from './economy.js';
import { npcs, oneOf, player } from './npcs.js';
import { dialogue, endDialogue } from './dialogue.js';
import { passHours } from './trade.js';
import { view } from './input.js';
import { myHorse, toggleHorse } from './traffic.js';
import { travel } from './travel.js';

// ============================================================
//  THE SLEEPY BOAR — opening hours, patrons on benches, Hilda's cellar and
//  menu, what food and drink do to you, gossip from the village, dice, the
//  music (a recording, and Finn's lute when you ask him for a song).
//  The strangers and Bess, the serving girl, are in guests.js.
// ============================================================
export const cellar = { ...CELLAR };
const heard = [];                        // news the carters brought today (for the gossip)
const told = new Set();                  // gossip the traveler has heard already
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const firstName = (n) => n.def.name.split(' ')[0];
const hilda = () => ACCOUNTS.find(a => a.name === 'Hilda');
export const nowHours = () => gameTime.day * 24 + gameTime.hour;

// --- opening hours (see HOURS): from 10 (noon on Lightsday) till 1 at night ---
const openingHour = () => gameTime.cal.restDay ? HOURS.restDayOpen : HOURS.open;
export function tavernOpen(h = gameTime.hour) {
  return h >= openingHour() || h < HOURS.close - 24;
}
const isLastOrders = (h = gameTime.hour) => h >= HOURS.lastOrders - 24 && h < HOURS.close - 24;
const clock = (h) => String(Math.floor(h % 24)).padStart(2, '0') + ':' + String(Math.round((h % 1) * 60)).padStart(2, '0');
export function hoursText() {
  return tavernOpen() ? `open till ${clock(HOURS.close)}` : `closed · opens at ${clock(openingHour())}`;
}
// A short message at the top of the screen
let toastEl, toastTimer = 0;
export function toast(text, secs = 4) {
  toastEl.textContent = text;
  toastEl.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('on'), secs * 1000);
}

// --- the cellar: carts bring ale and cheese, Hilda brews a little herself ---
export function serve(what, qty = 1) {
  if (cellar[what] < qty) return false;
  cellar[what] -= qty;
  return true;
}
export function restock(cargo, carter, town) {
  const r = RESTOCK[cargo];
  if (r) cellar[r[0]] += r[1];
  hearNews(`${carter} brought ${cargo} for Hilda from ${town} today.`);
}
export function hearNews(text) {
  heard.unshift({ text, day: gameTime.day });
  if (heard.length > 6) heard.pop();
}
export function dailyBrew(season) {
  cellar.ale = Math.min(160, cellar.ale + HOUSE_BREW.ale);
  if (season === 'autumn' || season === 'winter') cellar.cider = Math.min(60, cellar.cider + HOUSE_BREW.cider);
}

// --- seats: who sits where ---
export function claimSeat(n) {
  if (n.def.schedule === 'bard') return TAVERN.stage.taken ? null : take(TAVERN.stage, n);
  const free = TAVERN.seats.filter(s => !s.taken);
  return free.length ? take(free[Math.floor(Math.random() * free.length)], n) : null;
}
function take(s, n) { s.taken = n; return s; }
export function leaveSeat(n) {
  if (!n.seat) return;
  n.seat.taken = null;
  n.seat = null;
  n.seated = false;
  const r = n.rig;
  for (const l of [r.legL, r.legR, r.armL, r.armR]) l.rotation.set(0, 0, 0);
  r.root.position.y = 0;
  if (n === finn) lute.setEnabled(false);
}
// Sitting (or, for Finn, playing), with a sip now and then
export function poseSeated(n, time) {
  const s = n.seat, r = n.rig, sc = r.scale;
  if (s.kind === 'stage') {
    for (const l of [r.legL, r.legR]) l.rotation.set(0, 0, 0);
    r.armL.rotation.set(-1.25, 0, -0.35);
    r.armR.rotation.set(-0.75 + Math.sin(time * 11) * 0.16, 0, 0.25);
    r.body.position.y = Math.abs(Math.sin(time * 2.2)) * 0.03;          // tapping along
    r.root.position.set(s.x, 0, s.z);
    lute.setEnabled(dialogue.npc !== n);
  } else {
    sitPose(r, 'chair');
    const sip = Math.sin(time * 0.35 + n.seed) > 0.93;                  // lifts the mug now and then
    r.armR.rotation.set(sip ? -1.9 : -0.75, 0, 0);
    r.armL.rotation.set(-0.7, 0, 0);
    r.root.position.set(s.x, s.y - 0.69 * sc, s.z);
  }
  r.root.rotation.y = s.rot;
  r.head.rotation.y = Math.sin(time * 0.3 + n.seed * 3) * 0.4;          // looking about the room
}

// --- what the traveler has eaten and drunk ---
export const effects = { fed: 0, warm: 0, rested: 0, tipsy: 0, cold: false, last: null, byFire: 0 };
function updateEffects(inside) {
  const now = nowHours(), dh = effects.last === null ? 0 : Math.max(0, now - effects.last);
  effects.last = now;
  effects.tipsy = Math.max(0, effects.tipsy - dh / 1.5);
  effects.byFire = inside ? effects.byFire + dh : 0;                     // half an hour by the fire warms you
  if (effects.byFire > 0.5) effects.warm = Math.max(effects.warm, now + 1.5);
  effects.cold = !inside && climate.temp <= 2 && now >= effects.warm;
}
// How fast the traveler walks: food helps, the cold and too much ale don't
export function speedFactor() {
  const now = nowHours();
  return (now < effects.fed ? 1.1 : 1) * (now < effects.rested ? 1.06 : 1) * (effects.cold ? 0.85 : 1) * (effects.tipsy >= 3 ? 0.9 : 1);
}
// Past two drinks the world sways (radians to turn the walk and the camera by)
export function wobble(time) {
  return effects.tipsy >= 2 ? Math.sin(time * 1.3) * 0.08 * (effects.tipsy - 1) + Math.sin(time * 3.1) * 0.03 * effects.tipsy : 0;
}
function statusText() {
  const now = nowHours(), out = [];
  if (now < effects.fed) out.push('🍲 Well fed');
  if (now < effects.warm) out.push('🔥 Warm');
  if (now < effects.rested) out.push('💤 Rested');
  if (effects.tipsy >= 3.5) out.push('🍺 Drunk');
  else if (effects.tipsy >= 1.5) out.push('🍺 Tipsy');
  if (effects.cold) out.push('🥶 Cold');
  return out.join(' · ');
}

// --- the menu ---
const season = () => gameTime.cal.season;
export const stewOfTheDay = () => { const list = STEWS[season()]; return list[gameTime.day % list.length]; };
const onMenu = (it) => (!it.seasons || it.seasons.includes(season())) && (it.below === undefined || climate.temp < it.below || season() === 'winter');
function itemLabel(it) { return it.id === 'stew' ? `a bowl of ${stewOfTheDay()} stew` : it.label; }
function order(n, it) {
  if (it.stock && cellar[it.stock] < 1) return BAR_LINES.out[it.stock];
  if (!tavernOpen()) return oneOf(CLOSING_LINES.closing);
  if (it.tipsy && effects.tipsy >= 4) return oneOf(BAR_LINES.cutOff);
  if (!pay(PLAYER_ACC, hilda(), it.price, `${cap(itemLabel(it))} at the Sleepy Boar`)) return oneOf(BAR_LINES.broke);
  if (it.stock) cellar[it.stock]--;
  const now = nowHours();
  if (it.fed) effects.fed = Math.max(effects.fed, now) + it.fed;
  if (it.warm) effects.warm = Math.max(effects.warm, now) + it.warm;
  if (it.tipsy) effects.tipsy += it.tipsy;
  if (it.sober) effects.tipsy = Math.max(0, effects.tipsy - it.sober);
  return oneOf(it.lines);
}
const listOf = (items) => items.length > 1 ? `${items.slice(0, -1).join(', ')} and ${items.at(-1)}` : items[0];
function menuIntro(kind) {
  const items = MENU.filter(it => it.kind === kind && onMenu(it) && (!it.stock || cellar[it.stock] > 0)).map(itemLabel);
  if (kind === 'food') return `Today's pot is ${stewOfTheDay()}. There's ${listOf(items)}.`;
  const low = cellar.ale < 12 ? " Go easy on the ale, there's not much left." : '';
  const last = isLastOrders() ? ' And be quick, love, it is last orders.' : '';
  return `To drink there's ${listOf(items)}.${low}${last}`;
}
const patrons = () => npcs.filter(n => n.placeKey === 'tavern' && !n.route.length && inTavern(n.pos.x, n.pos.z));

// --- gossip, made from whatever is really going on in the village ---
function nextFestival() {
  const c = gameTime.cal, D = CALENDAR.daysPerMonth, Y = CALENDAR.months.length * D, today = c.month * D + c.day - 1;
  return FESTIVALS.map(f => ({ f, days: (f.month * D + f.day - 1 - today + Y) % Y })).sort((a, b) => a.days - b.days)[0];
}
export function gossip(teller) {
  const pool = [], me = teller?.def.name;
  const people = ACCOUNTS.filter(a => a.kind === 'person' && a.name !== me && a.name !== 'Hilda');
  const debtor = people.filter(a => a.debt > a.purse + a.bank).sort((a, b) => b.debt - a.debt)[0];
  if (debtor) pool.push(`${debtor.name} owes the Counting House ${money(debtor.debt)}. More than ${debtor.name.split(' ')[0]} will see this year, if you ask me.`);
  const rich = [...people].sort((a, b) => b.purse + b.bank - a.purse - a.bank)[0];
  if (rich) pool.push(`${rich.name} has ${money(rich.purse + rich.bank)} put away, they say. And still haggles over a copper.`);
  const banked = people.filter(a => a.lastBank === gameTime.day);
  if (banked.length) pool.push(`${oneOf(banked).name} was at the Counting House today. Wonder what for.`);
  const broke = people.filter(a => a.social && a.purse < 4 && a.debt === 0);
  if (broke.length) pool.push(`${oneOf(broke).name} hasn't been in all week. Can't afford it. Times are hard.`);
  for (const h of heard) if (gameTime.day - h.day <= 1) pool.push(h.text);
  const t = TOWNS[oneOf(Object.keys(TOWNS))];
  pool.push(`A carter from ${t.name} was saying: ${oneOf(t.news)}`);
  const fest = nextFestival();
  if (fest.days > 0 && fest.days <= 10) pool.push(`${fest.f.name} in ${fest.days} day${fest.days > 1 ? 's' : ''}. Hilda's been hoarding ale for it.`);
  if (cellar.ale < 15) pool.push("Hilda's nearly out of ale. If the Thornwick cart doesn't come soon, there'll be trouble.");
  const late = gameTime.hour >= 21 || gameTime.hour < 3;
  if (late || effects.tipsy >= 2) pool.push(oneOf(MYSTERY_RUMORS), oneOf(MYSTERY_RUMORS));
  const fresh = pool.filter(p => !told.has(p));
  const line = oneOf(fresh.length ? fresh : pool);
  told.add(line);
  return line;
}

// --- dice: two each, higher total takes the stake ---
const STAKE = 2;
function dice(n) {
  const acc = n.account, P = PLAYER_ACC;
  if (P.purse < STAKE) return "You can't cover the stake. Two coppers, friend.";
  if (!acc || acc.purse < STAKE * 3) return oneOf(DICE_LINES.refuse);
  const roll = () => 1 + Math.floor(Math.random() * 6);
  const a = [roll(), roll()], b = [roll(), roll()], sa = a[0] + a[1], sb = b[0] + b[1];
  const text = `You roll ${a[0]} and ${a[1]}. ${firstName(n)} rolls ${b[0]} and ${b[1]}. `;
  if (sa > sb) { pay(acc, P, STAKE, 'Lost at dice'); return text + `You win ${money(STAKE)}. "${oneOf(DICE_LINES.win)}"`; }
  if (sb > sa) { pay(P, acc, STAKE, 'Lost at dice'); return text + `You lose ${money(STAKE)}. "${oneOf(DICE_LINES.lose)}"`; }
  return text + `"${oneOf(DICE_LINES.tie)}"`;
}

// --- choices at the end of a talk (see game/trade.js) ---
export function tavernChoices(n) {
  const out = [], hostess = n.def.schedule === 'innkeeper';
  if ((hostess || n.def.schedule === 'server') && n.placeKey === 'work' && inTavern(n.pos.x, n.pos.z)) {
    if (!tavernOpen()) {
      out.push({ label: 'Heard anything lately?', run: () => gossip(n) });
      if (hostess) out.push({ label: `A room for the night (${money(2)})`, run: () => sleep(n) });
      return out;
    }
    if (dialogue.sub === 'drink' || dialogue.sub === 'food') {
      for (const it of MENU.filter(it => it.kind === dialogue.sub && onMenu(it))) {
        const out_ = it.stock && cellar[it.stock] < 1 ? ' · none left' : '';
        out.push({ label: `${cap(itemLabel(it))} (${money(it.price)}${out_})`, run: () => order(n, it) });
      }
      out.push({ label: 'Back', run: () => { dialogue.sub = null; return 'Anything else, love?'; } });
      return out;
    }
    out.push({ label: 'What is there to drink?', run: () => { dialogue.sub = 'drink'; return menuIntro('drink'); } });
    out.push({ label: 'What is there to eat?', run: () => { dialogue.sub = 'food'; return menuIntro('food'); } });
    out.push({ label: 'Heard anything lately?', run: () => gossip(n) });
    if (!hostess) return out;
    const here = patrons();
    if (here.length >= 2) out.push({ label: `Buy a round for the house (${money(here.length)})`, run: () => round(n, here) });
    out.push({ label: `A room for the night (${money(2)})`, run: () => sleep(n) });
    return out;
  }
  if (n.placeKey !== 'tavern' || !n.seated) return out;
  if (n.seat.kind === 'stage') {
    out.push({ label: `Ask for a song (${money(1)})`, run: () => request(n) });
    return out;
  }
  out.push({ label: `Buy ${firstName(n)} a drink (${money(1)})`, run: () => treat(n) });
  if (n.account?.kind === 'person' || n.account?.kind === 'guest') out.push({ label: `Play at dice (${money(STAKE)} a throw)`, run: () => dice(n) });
  return out;
}
function treat(n) {
  if (!serve('ale')) return 'Hilda shakes her head from the bar: the ale has run dry.';
  if (!pay(PLAYER_ACC, hilda(), 1, `An ale for ${n.def.name}`)) { cellar.ale++; return oneOf(BAR_LINES.broke); }
  n.treated = gameTime.day;
  return `${oneOf(THANKS)} ${gossip(n)}`;
}
function round(n, here) {
  if (cellar.ale < here.length) return BAR_LINES.out.ale;
  if (!pay(PLAYER_ACC, n.account ?? hilda(), here.length, 'A round for the house')) return oneOf(BAR_LINES.broke);
  cellar.ale -= here.length;
  for (const p of here) p.treated = gameTime.day;
  return oneOf(BAR_LINES.round);
}
function sleep(n) {
  if (!pay(PLAYER_ACC, n.account ?? hilda(), 2, 'A room at the Sleepy Boar')) return oneOf(BAR_LINES.broke);
  passHours((24 - gameTime.hour + 7) % 24 || 24);
  Object.assign(effects, { tipsy: 0, fed: 0, rested: nowHours() + 8, last: nowHours() });
  return 'Morning already! You slept like a stone. The third step did squeak, though.';
}
function request(n) {
  if (!pay(PLAYER_ACC, n.account ?? hilda(), 1, `A song from ${n.def.name}`)) return '"Music is free. Requests are a copper." Finn grins.';
  const next = SONGS[(SONGS.indexOf(music.song) + 1 + Math.floor(Math.random() * (SONGS.length - 1))) % SONGS.length];
  playSong(next);
  music.solo = music.notes.length * 2;                    // twice through, then the band again
  return `"${next.title}." ${next.about}`;
}
// What a patron you treated says next time
export function patronLine(n) {
  if (n.treated === gameTime.day && n.placeKey === 'tavern') return oneOf(['Thanks again for the ale, friend!', 'You! You bought me a drink. Good person.']);
  return null;
}

// ============================================================
//  MUSIC — while the inn is open the band plays (a recording, looped:
//  assets/audio/tavern-music.mp3). Outside you hear it through the walls,
//  muffled and fading with the distance from the door. Ask Finn for a song
//  and the band rests while he plays it alone on his lute: a little tune made
//  in the browser (Web Audio) from a five-note scale, with a bass on the beat.
//  Each song has its own key, mode, tempo and melody (seeded by its title).
// ============================================================
const MUSIC_URL = 'assets/audio/tavern-music.mp3';
const SCALES = { major: [0, 2, 4, 7, 9], minor: [0, 3, 5, 7, 10], dorian: [0, 2, 3, 7, 9] };
const music = { ctx: null, out: null, song: SONGS[0], notes: [], step: 0, next: 0, on: false, solo: 0 };
const band = { el: null, gain: null, filter: null, silent: 0 };
function seeded(str) { let h = 2166136261; for (const ch of str) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909)) >>> 0) / 4294967296; }
function playSong(song) {
  const r = seeded(song.title), sc = SCALES[song.scale];
  let deg = 5;
  music.song = song;
  music.notes = Array.from({ length: 64 }, (_, i) => {   // 8 bars of 8 eighth notes
    if (i % 8 !== 0 && r() < 0.22) return null;          // a rest
    deg = Math.max(0, Math.min(10, deg + Math.round((r() - 0.5) * 4)));
    if (i % 32 === 31) deg = 5;                          // back home at the end of the phrase
    return song.root + 12 * Math.floor(deg / 5) + sc[deg % 5];
  });
  music.step = 0;
}
// Browsers only allow sound after a click or a key: everything starts here
function startAudio() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  if (!music.ctx) {
    const ctx = music.ctx = new AC();
    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass'; lowpass.frequency.value = 2400;
    music.out = ctx.createGain();
    music.out.gain.value = 0;
    music.out.connect(lowpass).connect(ctx.destination);
    // the band: the recording goes through its own filter (muffled outside) and volume
    band.el = new Audio(MUSIC_URL);
    band.el.loop = true;
    band.el.preload = 'auto';
    band.filter = ctx.createBiquadFilter();
    band.filter.type = 'lowpass'; band.filter.frequency.value = 18000;
    band.gain = ctx.createGain();
    band.gain.gain.value = 0;
    ctx.createMediaElementSource(band.el).connect(band.filter).connect(band.gain).connect(ctx.destination);
    band.el.play().catch(() => {});                       // started inside the click, so phones allow it later too
  }
  if (music.ctx.state === 'suspended') music.ctx.resume();
}
function pluck(t, midi, vel, dur) {
  const ctx = music.ctx, f = 440 * 2 ** ((midi - 69) / 12), g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vel, t + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  g.connect(music.out);
  for (const [type, mul, v] of [['triangle', 1, 1], ['sawtooth', 2, 0.12]]) {
    const o = ctx.createOscillator(), og = ctx.createGain();
    o.type = type; o.frequency.value = f * mul; og.gain.value = v;
    o.connect(og).connect(g);
    o.start(t); o.stop(t + dur + 0.05);
  }
}
function updateMusic(inside, dt) {
  const ctx = music.ctx;
  if (!ctx || ctx.state !== 'running') return;
  const D = TAVERN.doorOut, dist = Math.hypot(player.pos.x - D.x, player.pos.z - D.z);   // outside: heard through the door
  const reach = inside ? 1 : Math.max(0, 1 - dist / 26);
  const away = travel.town;                                                               // visiting another town
  // Finn alone, when asked (and on his stool)
  const finnPlays = music.solo > 0 && finn && finn.seated && finn.seat.kind === 'stage' && dialogue.npc !== finn;
  if (!finnPlays) music.solo = 0;
  const lute = !finnPlays || away ? 0 : inside ? 0.22 : 0.07 * reach;
  music.out.gain.setTargetAtTime(lute, ctx.currentTime, 0.4);
  // the band, while the door is open
  const bandVol = !tavernOpen() || finnPlays || away ? 0 : inside ? 0.42 : 0.16 * reach * reach;
  band.gain.gain.setTargetAtTime(bandVol, ctx.currentTime, 0.6);
  band.filter.frequency.setTargetAtTime(inside ? 18000 : 650, ctx.currentTime, 0.3);     // walls let the low notes through
  band.silent = bandVol > 0 ? 0 : band.silent + dt;
  if (bandVol > 0 && band.el.paused) band.el.play().catch(() => {});
  else if (band.silent > 4 && !band.el.paused) band.el.pause();                           // nobody listening: save the battery
  if (lute === 0) { music.on = false; return; }
  if (!music.on) { music.on = true; music.next = ctx.currentTime + 0.05; }
  const beat = 30 / music.song.bpm;                       // one eighth note
  while (music.next < ctx.currentTime + 0.2) {
    const i = music.step % music.notes.length, note = music.notes[i];
    if (note) pluck(music.next, note, 0.5, beat * 2.2);
    if (i % 4 === 0) pluck(music.next, music.song.root - 12 + (i % 16 === 8 ? 7 : 0), 0.35, beat * 3.5);
    music.next += beat;
    music.step++;
    music.solo--;
  }
}

// ============================================================
//  THE FRONT DOOR: E (or Talk) by the door takes you in or out. The screen
//  fades to black while the game moves you to the room inside. Outside the
//  opening hours the door is barred.
// ============================================================
let fadeEl, placeEl, fading = false;
export function doorNear() {
  if (player.onCart || fading) return null;
  const near = (p) => Math.hypot(player.pos.x - p.x, player.pos.z - p.z) < 1.7;
  return near(TAVERN.doorOut) ? 'in' : near(TAVERN.doorIn) ? 'out' : null;
}
// What the prompt by the door says
export function doorPrompt(which) {
  if (which === 'out') return 'Go outside';
  return tavernOpen() ? `Go into the Sleepy Boar (${hoursText()})` : `The Sleepy Boar is ${hoursText()}`;
}
export function useDoor(which) {
  if (fading) return;
  if (which === 'in' && !tavernOpen()) { toast(CLOSING_LINES.shut, 6); return; }
  fading = true;
  endDialogue();
  if (myHorse.state === 'ridden') toggleHorse();               // the horse waits outside
  if (myHorse.state === 'coming') myHorse.state = 'idle';
  fadeEl.classList.add('on');
  setTimeout(() => {
    const to = which === 'in' ? TAVERN.arrive : TAVERN.doorOut;
    player.pos.set(to.x, 0, to.z);
    player.vel.set(0, 0, 0);
    player.rig.root.rotation.y = which === 'in' ? Math.PI : 0;  // facing into the room, or away from the door
    view.yaw = which === 'in' ? 0 : Math.PI;                    // the camera behind you
    placeEl.textContent = which === 'in' ? 'The Sleepy Boar' : 'Millbrook';
    fadeEl.classList.remove('on');
    fading = false;
  }, 350);
}

// Last orders, and closing time: Hilda sees the last drinkers out of the door
const closing = { warned: null, called: null, showOut: null };
function closingTime(inside) {
  const night = Math.floor((nowHours() - 2) / 24);             // which night it is (changes at 2 in the morning)
  if (inside && isLastOrders() && closing.warned !== night) {
    closing.warned = night;
    toast(`🔔 Hilda: "${oneOf(CLOSING_LINES.lastOrders)}"`, 5);
  }
  if (!inside || tavernOpen()) { closing.showOut = null; return; }
  if (closing.called !== night) {
    closing.called = night;
    closing.showOut = nowHours() + 0.25;                       // a quarter of an hour to finish your mug
    toast(`🔔 Hilda: "${oneOf(CLOSING_LINES.closing)}"`, 6);
  }
  if (closing.showOut !== null && nowHours() >= closing.showOut && !dialogue.npc) {
    closing.showOut = null;
    useDoor('out');
    setTimeout(() => toast('Hilda bolts the door behind you. Somewhere upstairs, a bed creaks.', 5), 400);
  }
}

// ============================================================
//  EVERY FRAME: the fire and the lamps, effects, music, closing time
// ============================================================
let finn, lute, statusEl, lastStatus = '';
export function updateTavern(dt, time) {
  const inside = inTavern(player.pos.x, player.pos.z);
  climate.indoors = inside;                                     // no rain indoors, a closer camera
  const f = 0.85 + Math.sin(time * 9) * 0.06 + Math.sin(time * 23) * 0.04;
  const small = season() === 'summer' ? 0.6 : 1;                                       // just a cooking fire in summer
  for (const fl of TAVERN.flames) fl.scaling.set(small * f, small * (f + Math.sin(time * 13 + fl.baseScale * 5) * 0.12), small * f);
  TAVERN.fireLight.intensity = (0.7 + small * 0.5) * f * (0.7 + darkness * 0.6);
  TAVERN.lampLight.intensity = 0.25 + darkness * 0.65;
  const open = tavernOpen(), door = TAVERN.frontDoor;
  if (door && door.open !== open) {                           // the front door: ajar while open, shut after hours
    door.open = open;
    door.hinge.rotation.y = open ? -0.45 : 0;
    door.gap.setEnabled(open);
  }
  updateEffects(inside);
  updateMusic(inside, dt);
  closingTime(inside);
  const s = statusText();
  if (s !== lastStatus) { statusEl.textContent = s; statusEl.style.display = s ? 'block' : 'none'; lastStatus = s; }
}

// Runs once at startup, in order with the other modules (see main.js)
export function init() {
  statusEl = document.getElementById('status');
  fadeEl = document.getElementById('fade');
  placeEl = document.getElementById('place');
  toastEl = document.getElementById('toast');
  finn = npcs.find(n => n.def.schedule === 'bard');
  lute = group();
  lute.parent = finn.rig.body;
  lute.position.set(0.05, 1.08, 0.3);
  lute.rotation.z = -0.5;
  const body = add(lute, cyl(0.2, 0.2, 0.09, 10), 0x9a6a3a, 0.12, 0, 0);
  body.rotation.x = Math.PI / 2;
  add(lute, cyl(0.05, 0.05, 0.1, 8), 0x2a1a10, 0.12, 0, 0.01).rotation.x = Math.PI / 2;  // the sound hole
  add(lute, box(0.55, 0.06, 0.05), 0x5a3a22, -0.3, 0, 0);
  add(lute, box(0.12, 0.1, 0.06), 0x5a3a22, -0.62, 0.03, 0);
  bake(lute);
  lute.setEnabled(false);
  playSong(SONGS[0]);
  for (const ev of ['pointerdown', 'keydown', 'touchstart']) addEventListener(ev, startAudio, { passive: true }); // browsers only allow sound after a click
}
