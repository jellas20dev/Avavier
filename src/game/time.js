import { CFG } from '../config.js';
import { calendarInfo } from '../data/calendar.js';
import { drawMoon } from './sky.js';
import { applySeason, climate, updateClimate } from './weather.js';

export let gameTime;
export const ordinal = (n) => n + (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th');
export const MOON_ICONS = ['🌑', '🌒', '🌓', '🌔', '🌕', '🌖', '🌗', '🌘'];

export function advanceTime(dt) {
  advanceHours(dt * 24 / (CFG.dayLengthMinutes * 60) * (gameTime.fast ? CFG.fastForward : 1));
}
export function advanceHours(dh) {
  gameTime.hour += dh;
  if (gameTime.hour >= 24) {
    gameTime.hour -= 24;
    gameTime.day++;
    gameTime.cal = calendarInfo(gameTime.day);
    drawMoon();
    climate.dailyOffset = (Math.random() - 0.5) * 4; // some days are warmer than others
    applySeason();
  }
  updateClimate(dh);
}

// Runs once at startup, in order with the other modules (see main.js)
export function init() {

  // ============================================================
  //  TIME OF DAY, SKY, SUN, MOON AND STARS
  // ============================================================
  gameTime = { hour: CFG.startHour, day: 0, cal: calendarInfo(0), fast: false };
}
