import { B, scene } from '../engine/engine.js';
import { box, cone, icosahedron } from '../engine/geometry.js';
import { add, clamp, color3, glow, group, lerpColor, mat, matCache, meshOf, pointMesh, realize } from '../engine/mesh.js';
import { TREES } from '../data/villagers.js';
import { CALENDAR, calendarInfo } from '../data/calendar.js';
import { MONTH_CLIMATE, SEASONS, WEATHER } from '../data/seasons.js';
import { GREENS, instancedMeshes } from '../world/decor.js';
import { CHIMNEYS } from '../world/buildings.js';
import { gameTime } from './time.js';
import { darkness, drawMoon } from './sky.js';
import { player } from './npcs.js';

// ============================================================
//  WEATHER AND SEASONS — temperature, rain, snow, fog, festivals
//  Try it: index.html?month=10&hour=11&weather=snow
//  (month 0-12, day 1-28, hour 0-24, weather = clear/cloudy/rain/storm/snow/fog)
// ============================================================
export const climate = { weather: 'clear', forced: false, hoursLeft: 4, cloud: 0, rain: 0, snow: 0, fog: 0, temp: 10,
                  dailyOffset: 0, snowCover: 0, wetness: 0, lightning: 0, nextBolt: 4 };
let MONTHS_PER_YEAR;

// Position in the year counted in months (0 .. 13): 3.5 = halfway through Highmoon
function monthFloat() {
  const c = gameTime.cal;
  return c.month + (c.day - 1 + gameTime.hour / 24) / CALENDAR.daysPerMonth;
}
// Color from [[monthFloat, Color3], ...] keys, looping over the year
function seasonalColor(keys, m, out) {
  const n = keys.length;
  let i = n - 1;
  while (i >= 0 && keys[i][0] > m) i--;
  const a = keys[(i + n) % n], b = keys[(i + 1) % n];
  const am = i < 0 ? a[0] - MONTHS_PER_YEAR : a[0], bm = i + 1 >= n ? b[0] + MONTHS_PER_YEAR : b[0];
  return lerpColor(out.copyFrom(a[1]), b[1], (m - am) / (bm - am));
}
// Temperature without the weather: month average (smoothed between months) + warm afternoons, cold nights
function baseTemp() {
  const m = monthFloat() - 0.5, i = Math.floor(m), t = m - i;
  const a = MONTH_CLIMATE[(i + MONTHS_PER_YEAR) % MONTHS_PER_YEAR][1], b = MONTH_CLIMATE[(i + 1) % MONTHS_PER_YEAR][1];
  return a + (b - a) * t + 5 * Math.cos((gameTime.hour - 15) / 24 * Math.PI * 2) + climate.dailyOffset;
}
// Rain turns to snow when it's freezing (and the other way around)
function fixPrecipitation(w, temp) {
  if ((w === 'rain' || w === 'storm') && temp < 1) return 'snow';
  if (w === 'snow' && temp > 3) return 'rain';
  return w;
}
function pickWeather() {
  const entries = Object.entries(SEASONS[gameTime.cal.season].weather);
  let r = Math.random() * entries.reduce((s, [, w]) => s + w, 0), w = entries[0][0];
  for (const [key, weight] of entries) { if ((r -= weight) <= 0) { w = key; break; } }
  climate.weather = fixPrecipitation(w, baseTemp());
  climate.hoursLeft = 3 + Math.random() * 6;
}
// dh = game hours since the last update
export function updateClimate(dh) {
  if (!climate.forced) {
    if ((climate.hoursLeft -= dh) <= 0) pickWeather();
    climate.weather = fixPrecipitation(climate.weather, climate.temp);
  }
  const W = WEATHER[climate.weather], k = 1 - Math.exp(-dh * 1.5); // changes over about an hour
  for (const key of ['cloud', 'rain', 'snow', 'fog']) climate[key] += (W[key] - climate[key]) * k;
  climate.temp += (baseTemp() + W.temp - climate.temp) * k;
  // snow piles up while it snows, melts when it's warm (faster in the rain)
  climate.snowCover += climate.snow * dh * 0.3;
  if (climate.temp > 1) climate.snowCover -= (climate.temp - 1) * 0.03 * dh * (1 + climate.rain * 2);
  climate.snowCover = clamp(climate.snowCover, 0, 1);
  // wet ground after rain, drying faster when it's warm
  climate.wetness += climate.rain > 0.1 ? climate.rain * dh * 0.8 : -dh * (0.06 + Math.max(0, climate.temp) * 0.01);
  climate.wetness = clamp(climate.wetness, 0, 1);
}

// --- seasonal plants: flowers bloom, fruit ripens, gardens rest in winter ---
const SEASONAL_KINDS = {
  flower: [0.6, 7.6], cup: [0.6, 7.6], disc: [0.6, 7.6], center: [0.6, 7.6], sunHead: [3, 7.5],
  stem: [0.3, 9], leaf: [0.3, 9], spike: [0.3, 9], fruit: [4, 8.5], crop: [0.8, 8.5],
};
let SEASONAL_COLORS; // pumpkins, cabbages
function seasonalVisible(kind, color, m) {
  const range = SEASONAL_COLORS[kind + ':' + color] ?? SEASONAL_KINDS[kind];
  return !range || (m >= range[0] && m < range[1]);
}

let SNOW_WHITE;
const tinted = [];
function tint(m, snow, wet, keys = null) {
  tinted.push({ m, base: m.diffuseColor.clone(), cur: m.diffuseColor.clone(), snow, wet,
                keys: keys && keys.map(([mf, hex]) => [mf, color3(hex)]) });
}

export function applySeason() {
  const m = monthFloat();
  for (const { kind, color, mesh } of instancedMeshes) mesh.setEnabled(seasonalVisible(kind, color, m));
  for (const e of tinted) { if (e.keys) seasonalColor(e.keys, m, e.cur); else e.cur.copyFrom(e.base); }
}

// --- rain and snow: particles in a box that follows the player ---
const FALL_BOX = 44, FALL_TOP = 24, RAIN_N = 1500, SNOW_N = 1800;
function makeFall(n) {
  const p = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    p[i * 3] = (Math.random() - 0.5) * FALL_BOX; p[i * 3 + 1] = Math.random() * FALL_TOP; p[i * 3 + 2] = (Math.random() - 0.5) * FALL_BOX;
  }
  return p;
}
let rainDrops, snowFlakes;
let rainMat;
let rainPos;
let rainLines;
let snowMat;
let snowPos;
let snowPoints;

// keeps a particle inside the box around (cx, cz)
const wrap = (v, c) => v - c > FALL_BOX / 2 ? v - FALL_BOX : v - c < -FALL_BOX / 2 ? v + FALL_BOX : v;
function updateFall(dt, time) {
  const cx = player.pos.x, cz = player.pos.z;
  const nRain = Math.floor(RAIN_N * Math.min(1, climate.rain * 1.2));
  rainLines.setEnabled(nRain > 20 && !climate.indoors); // no rain inside the tavern (it has no ceiling while you're in)
  if (nRain > 20) {
    const out = rainPos;
    for (let i = 0; i < RAIN_N; i++) {
      if (i >= nRain) { out.fill(-100, i * 6, RAIN_N * 6); break; } // the rest wait under the ground
      const j = i * 3;
      rainDrops[j + 1] -= 20 * dt;
      if (rainDrops[j + 1] < 0) rainDrops[j + 1] += FALL_TOP;
      const x = wrap(rainDrops[j], cx), z = wrap(rainDrops[j + 2], cz), y = rainDrops[j + 1];
      rainDrops[j] = x; rainDrops[j + 2] = z;
      out.set([x, y, z, x + 0.06, y + 0.7, z], i * 6);
    }
    rainLines.updateVerticesData(B.VertexBuffer.PositionKind, out);
  }
  const nSnow = Math.floor(SNOW_N * Math.min(1, climate.snow * 1.2));
  snowPoints.setEnabled(nSnow > 20 && !climate.indoors);
  if (nSnow > 20) {
    const out = snowPos;
    for (let i = 0; i < SNOW_N; i++) {
      const j = i * 3;
      if (i >= nSnow) { out[j + 1] = -100; continue; }
      snowFlakes[j + 1] -= 1.6 * dt;
      if (snowFlakes[j + 1] < 0) snowFlakes[j + 1] += FALL_TOP;
      snowFlakes[j] = wrap(snowFlakes[j], cx); snowFlakes[j + 2] = wrap(snowFlakes[j + 2], cz);
      out[j] = snowFlakes[j] + Math.sin(time * 0.9 + i) * 0.4;
      out[j + 1] = snowFlakes[j + 1];
      out[j + 2] = snowFlakes[j + 2] + Math.cos(time * 0.7 + i * 1.3) * 0.4;
    }
    snowPoints.updateVerticesData(B.VertexBuffer.PositionKind, out);
  }
}

// --- chimney smoke when it's cold (and at mealtimes); the forge smokes while it works ---
// Each puff is a small grey ball (thin instances: one draw call for all of them)
const SMOKE_PER = 8;
let smokeMat;
let smoke;
let smokeBuf;
function updateSmoke(time) {
  const h = gameTime.hour, out = smokeBuf;
  const homeFires = climate.temp < 14 || (h >= 6 && h < 8) || (h >= 18 && h < 20.5);
  const forgeFire = h >= 7 && h < 19 && !gameTime.cal.restDay;
  CHIMNEYS.forEach((c, j) => {
    const on = c.forge ? forgeFire : homeFires;
    for (let k = 0; k < SMOKE_PER; k++) {
      const i = (j * SMOKE_PER + k) * 16;
      const age = (time * 0.16 + k / SMOKE_PER + j * 0.37) % 1, s = on ? 0.6 + age * 1.4 : 0; // puffs grow as they rise
      out[i] = out[i + 5] = out[i + 10] = s; out[i + 15] = 1;
      out[i + 12] = c.x + age * 1.8 + Math.sin(time + k) * 0.15;
      out[i + 13] = c.y + age * 5;
      out[i + 14] = c.z + age * 0.6;
    }
  });
  smoke.thinInstanceBufferUpdated('matrix');
}

let bonfire;
let flameMat;
let flames;
let fireLight;
function updateBonfire(time) {
  const f = gameTime.cal.festival, h = gameTime.hour;
  const on = !!f && f.bonfire && h >= f.from - 0.5 && h < f.to && climate.rain < 0.5;
  bonfire.setEnabled(on);
  fireLight.intensity = on ? (0.5 + 0.9 * darkness) * (0.85 + 0.15 * Math.sin(time * 17)) : 0;
  if (on) flames.forEach((m, i) => { m.scaling.y = 1 + 0.25 * Math.sin(time * 11 + i * 2); m.rotation.y = time * (i % 2 ? 1 : -1); });
}

export function updateWeather(dt, time) {
  updateFall(dt, time);
  // lightning in storms
  if (climate.weather === 'storm' && climate.rain > 0.6 && (climate.nextBolt -= dt) <= 0) {
    climate.lightning = 1;
    climate.nextBolt = 4 + Math.random() * 10;
  }
  climate.lightning *= Math.exp(-dt * 7);
  // snow on roofs, grass and trees; wet, darker ground after rain
  for (const e of tinted) {
    const c = lerpColor(e.m.diffuseColor.copyFrom(e.cur), SNOW_WHITE, climate.snowCover * e.snow);
    c.scaleInPlace(1 - climate.wetness * e.wet);
  }
  updateSmoke(time);
  updateBonfire(time);
}

// Runs once at startup, in order with the other modules (see main.js)
export function init() {
  MONTHS_PER_YEAR = CALENDAR.months.length;
  SEASONAL_COLORS = { ['bush:' + 0xe8862a]: [6, 9], ['bush:' + 0x8ab04a]: [1, 9] };

  // --- materials that change with the season, snow and rain ---
  SNOW_WHITE = color3(0xf2f5fa);
  rainDrops = makeFall(RAIN_N);
  snowFlakes = makeFall(SNOW_N);
  rainMat = new B.StandardMaterial('rain', scene);
  rainMat.disableLighting = true;
  rainMat.emissiveColor = color3(0xb4c4d8);
  rainMat.alpha = 0.5;
  rainMat.fillMode = B.Material.LineListDrawMode;
  rainPos = new Float32Array(RAIN_N * 6);
  rainLines = pointMesh('rain', rainPos, rainMat, true);
  snowMat = new B.StandardMaterial('snow', scene);
  snowMat.disableLighting = true;
  snowMat.emissiveColor = new B.Color3(1, 1, 1);
  snowMat.alpha = 0.95;
  snowMat.pointsCloud = true;
  snowMat.pointSize = 3;
  snowPos = new Float32Array(SNOW_N * 3);
  snowPoints = pointMesh('snow', snowPos, snowMat, true);
  for (const o of [rainLines, snowPoints]) o.setEnabled(false);
  smokeMat = new B.StandardMaterial('smoke', scene);
  smokeMat.diffuseColor = color3(0xd0d0d0);
  smokeMat.emissiveColor = color3(0x606060);
  smokeMat.specularColor = new B.Color3(0, 0, 0);
  smokeMat.alpha = 0.4;
  smokeMat.disableDepthWrite = true;
  smoke = meshOf(icosahedron(0.32), smokeMat);
  smoke.noMerge = true;
  realize(smoke);
  smokeBuf = new Float32Array(CHIMNEYS.length * SMOKE_PER * 16);
  smoke.thinInstanceSetBuffer('matrix', smokeBuf, 16, false);
  smoke.alwaysSelectAsActiveMesh = true;
  smoke.isPickable = false;

  // --- festival bonfire in the plaza ---
  bonfire = group('bonfire');
  bonfire.position.set(0, 0, -7.5);
  bonfire.dynamic = true;
  for (let i = 0; i < 5; i++) {
    const log = add(bonfire, box(0.25, 0.25, 1.6), 0x5a3d26, 0, 0.2, 0);
    log.rotation.y = i * Math.PI / 5;
  }
  flameMat = mat(0xffa030, 0xff6010, 'flame');
  glow(flameMat, 2);
  flames = [[0, 0, 1.5], [0.3, 0.2, 1], [-0.25, -0.2, 1.1], [0.05, 0.3, 0.8]].map(([x, z, s]) => {
    const f = meshOf(cone(0.45 * s, 1.4 * s, 6), flameMat);
    f.position.set(x, 0.3 + 0.7 * s, z);
    f.parent = bonfire;
    return f;
  });
  bonfire.setEnabled(false);
  fireLight = new B.PointLight('fire', new B.Vector3(0, 1.8, -7.5), scene);  // always in the scene (no shader rebuilds)
  fireLight.diffuse = color3(0xff8a3a);
  fireLight.specular = new B.Color3(0, 0, 0);
  fireLight.range = 24;
  fireLight.intensity = 0;

  // --- which materials snow, rain and the seasons recolor ---
  tint(mat(0x7cb35a, 0, 'ground'), 0.92, 0.2,   // grass: fresh in spring, dry in late summer, dull in winter
    [[0.5, 0x7cb35a], [3.5, 0x86b850], [5.5, 0x9ab04a], [7.5, 0xa8a050], [9.2, 0x8a9468], [12.5, 0x86a060]]);
  tint(mat(0xb8ab94, 0, 'ground'), 0.85, 0.35);  // plaza
  tint(mat(0xa58a62, 0, 'ground'), 0.8, 0.4);  // roads (mud!)
  for (const [key, m] of matCache) if (key.endsWith(':roof')) tint(m, 0.95, 0.25);  // every roof, mossy ones too
  for (const c of [...GREENS, 0x3f8f4a, 0x357a3f, 0x4a9a4a]) tint(mat(c, 0, 'foliage'), 0.55, 0);
  for (const c of [...GREENS, 0x2f6f2f]) tint(mat(c, 0, 'bush'), 0.5, 0);
  for (const T of Object.values(TREES)) tint(mat(T.leaf, 0, 'canopy'), 0.45, 0, T.keys);

  // --- start: URL options for exploring (?month=10&day=3&hour=14&weather=snow), then today's weather ---
  {
    const q = new URLSearchParams(location.search);
    if (q.has('month') || q.has('day')) {
      gameTime.day = clamp(+q.get('month') || 0, 0, MONTHS_PER_YEAR - 1) * CALENDAR.daysPerMonth
                   + clamp((+q.get('day') || 1) - 1, 0, CALENDAR.daysPerMonth - 1);
      gameTime.cal = calendarInfo(gameTime.day);
      drawMoon();
    }
    if (q.has('hour')) gameTime.hour = clamp(+q.get('hour') || 0, 0, 23.99);
    climate.dailyOffset = (Math.random() - 0.5) * 4;
    pickWeather();
    if (WEATHER[q.get('weather')]) { climate.weather = q.get('weather'); climate.forced = true; }
    const W = WEATHER[climate.weather];
    Object.assign(climate, { cloud: W.cloud, rain: W.rain, snow: W.snow, fog: W.fog, temp: baseTemp() + W.temp });
    climate.snowCover = climate.weather === 'snow' ? 0.8 : MONTH_CLIMATE[gameTime.cal.month][1] <= 0 ? 0.7 : 0;
    climate.wetness = W.rain > 0.3 ? 0.8 : 0;
    applySeason();
  }
}
