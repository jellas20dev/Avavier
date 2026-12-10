import { toScreen } from '../engine/engine.js';
import { Vec3 } from '../engine/vec3.js';
import { CFG } from '../config.js';
import { SEASONS, WEATHER } from '../data/seasons.js';
import { money } from '../data/money.js';
import { TOWNS } from '../data/towns.js';
import { MOON_ICONS, gameTime, ordinal } from './time.js';
import { climate } from './weather.js';
import { PLAYER_ACC } from './economy.js';
import { isVisible, player } from './npcs.js';
import { dialogue, nearestNPC, promptEl } from './dialogue.js';
import { interaction, isTouch, talkBtn } from './input.js';
import { actors, myHorse } from './traffic.js';
import { roadEnd, travel, travelHours } from './travel.js';
import { inTavern } from '../world/tavern.js';
import { doorNear } from './tavern.js';

let tmp;
let clockEl;
let lastClockText = '', lastWeatherText = '', lastPurseText = '';
let purseEl;
let weatherEl;
const MAX_LABELS = 6;
export function updateUI() {
  const c = gameTime.cal, hh = Math.floor(gameTime.hour), mm = Math.floor((gameTime.hour % 1) * 60);
  const text = `${MOON_ICONS[Math.round(c.phase * 8) % 8]} ${c.phaseName} · ${c.weekdayName}, ${ordinal(c.day)} of ${c.monthName}, Year ${c.year} · ${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}${gameTime.fast ? ' ⏩' : ''}`;
  if (text !== lastClockText) { clockEl.textContent = text; lastClockText = text; }
  const S = SEASONS[c.season], W = WEATHER[climate.weather];
  const wText = `${S.icon} ${S.label} · ${W.icon} ${W.label} · ${Math.round(climate.temp)}°C${c.festival ? ' · 🎉 ' + c.festival.name : ''}`;
  if (wText !== lastWeatherText) { weatherEl.textContent = wText; lastWeatherText = wText; }
  const P = PLAYER_ACC;
  const pText = `👛 ${money(P.purse)}${P.hasAccount ? ' · 🏦 ' + money(P.bank) : ''}${P.debt ? ' · owe ' + money(P.debt) : ''}`;
  if (pText !== lastPurseText) { purseEl.textContent = pText; lastPurseText = pText; }

  const all = actors(), playerIn = inTavern(player.pos.x, player.pos.z);
  const sameSide = (n) => inTavern(n.pos.x, n.pos.z) === playerIn; // no names through the tavern walls
  const labelled = new Set(all.filter(n => isVisible(n) && sameSide(n))
    .map(n => [n, player.pos.distanceTo(n.pos)]).sort((a, b) => a[1] - b[1]).slice(0, MAX_LABELS).map(([n]) => n));
  for (const n of all) {
    const dist = player.pos.distanceTo(n.pos);
    const s = toScreen(n.pos.x, n.pos.y + n.height + 0.35, n.pos.z);
    if (!labelled.has(n) || dist > CFG.labelRange || !s) { n.label.style.display = 'none'; continue; }
    const { x, y } = s;
    n.label.style.display = 'block';
    n.label.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`;
    n.label.style.opacity = Math.min(1, (CFG.labelRange - dist) / 4);
  }

  const door = dialogue.npc || travel.town ? null : doorNear();   // the tavern door comes first
  interaction.nearby = dialogue.npc || travel.town || door ? null : nearestNPC();
  const away = !interaction.nearby && !dialogue.npc ? roadEnd() : null;
  const nearHorse = !interaction.nearby && myHorse.owned && myHorse.state === 'idle' && !player.onCart &&
                    Math.hypot(player.pos.x - myHorse.x, player.pos.z - myHorse.z) < 3.2;
  const key = (k) => isTouch ? '' : `<b>[${k}]</b> `;
  let prompt = '';
  if (door) prompt = `${key('E')}${door === 'in' ? 'Go into the Sleepy Boar' : 'Go outside'}`;
  else if (interaction.nearby) prompt = `${key('E')}Talk to ${interaction.nearby.def.name}`;
  else if (away) {
    const how = myHorse.state === 'ridden' ? 'horse' : 'foot';
    prompt = `${key('E')}Travel to ${TOWNS[away].name} (about ${Math.round(travelHours(away, how))} hours ${how === 'horse' ? 'in the saddle' : 'on foot'})`;
  } else if (nearHorse) prompt = `${isTouch ? '🐎 ' : '<b>[H]</b> '}Ride ${myHorse.owned.name}`;
  else if (player.onCart && !dialogue.npc) prompt = `${isTouch ? 'Jump' : '<b>[Space]</b>'} to hop off the cart`;
  if (prompt) { promptEl.innerHTML = prompt; promptEl.style.display = 'block'; } else promptEl.style.display = 'none';
  talkBtn.classList.toggle('active', !!(door || interaction.nearby || dialogue.npc || away));
}

// Runs once at startup, in order with the other modules (see main.js)
export function init() {

  // ============================================================
  //  UI: NPC NAME LABELS AND "TALK" PROMPT
  // ============================================================
  tmp = new Vec3();
  clockEl = document.getElementById('clock');
  purseEl = document.getElementById('purse');
  weatherEl = document.getElementById('weather');
}
