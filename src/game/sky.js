import { B, camera, hemi, scene, setLights, sun } from '../engine/engine.js';
import { plane } from '../engine/geometry.js';
import { color3, glow, group, lerpColor, mat, meshOf, pointMesh, setHex } from '../engine/mesh.js';
import { Vec3 } from '../engine/vec3.js';
import { GLASS } from '../world/buildings.js';
import { gameTime } from './time.js';
import { climate } from './weather.js';
import { player } from './npcs.js';

// hour, sky color, light color, light intensity, ambient intensity, darkness (0 day .. 1 night)
const SKY_KEYS = [
  [0,    0x0b1026, 0x8090c0, 0.3,  0.2,  1],
  [4.5,  0x0b1026, 0x8090c0, 0.3,  0.2,  1],
  [5.5,  0x3a3a6a, 0xffa070, 0.3,  0.3,  0.8],
  [6.5,  0xf0a878, 0xffb070, 0.9,  0.55, 0.3],
  [8,    0xa8d8ff, 0xfff1d6, 1.7,  0.9,  0],
  [17,   0xa8d8ff, 0xfff1d6, 1.7,  0.9,  0],
  [18.5, 0xf08a50, 0xff9050, 0.9,  0.55, 0.3],
  [19.5, 0x3a2a5a, 0xa080c0, 0.35, 0.3,  0.8],
  [20.5, 0x0b1026, 0x8090c0, 0.3,  0.2,  1],
  [24,   0x0b1026, 0x8090c0, 0.3,  0.2,  1],
];

let skyDome;
const starPositions = [];
let starMat;
let stars;

let moonCanvas;
let moonTex;
let moonMat;
let moon;

// Draws the moon's current phase (lit on the right while waxing, on the left while waning)
export function drawMoon() {
  const g = moonCanvas.getContext('2d'), r = 58, c = 64;
  const phase = gameTime.cal.phase, k = Math.cos(phase * Math.PI * 2), waxing = phase < 0.5;
  g.clearRect(0, 0, 128, 128);
  g.fillStyle = 'rgba(60, 70, 100, 0.35)';
  g.beginPath(); g.arc(c, c, r, 0, Math.PI * 2); g.fill();
  if (gameTime.cal.day !== 1) {
    g.fillStyle = '#f4f1de';
    g.beginPath();
    g.arc(c, c, r, -Math.PI / 2, Math.PI / 2, !waxing);
    g.ellipse(c, c, r * Math.abs(k), r, 0, Math.PI / 2, -Math.PI / 2, waxing ? k > 0 : k < 0);
    g.fill();
  }
  moonTex.update(true);
}

let glassMat;
let lanternMat;
let wellMat;

let skyA, skyB, lightDir;
let cloudCol, CLOUD_DAY, CLOUD_NIGHT, FLASH;
export let darkness = 0;
export function updateSky() {
  const h = gameTime.hour, c = gameTime.cal;
  let i = 0;
  while (SKY_KEYS[i + 1][0] <= h) i++;
  const A = SKY_KEYS[i], Bk = SKY_KEYS[i + 1], t = (h - A[0]) / (Bk[0] - A[0]);
  const lerp = (a, b) => a + (b - a) * t;

  lerpColor(setHex(skyA, A[1]), setHex(skyB, Bk[1]), t);
  darkness = lerp(A[5], Bk[5]);
  lerpColor(skyA, lerpColor(cloudCol.copyFrom(CLOUD_DAY), CLOUD_NIGHT, darkness), climate.cloud * 0.9); // overcast
  lerpColor(skyA, FLASH, climate.lightning * 0.7);
  scene.clearColor.set(skyA.r, skyA.g, skyA.b, 1);
  scene.fogColor.copyFrom(skyA);
  lerpColor(setHex(sun.diffuse, A[2]), setHex(skyB, Bk[2]), t);
  const hemiI = lerp(A[4], Bk[4]) * (1 - 0.25 * climate.cloud) + climate.lightning * 2;
  lerpColor(setHex(hemi.diffuse, 0xe8f4ff), setHex(skyB, 0x6070a0), darkness);

  // The sun crosses the sky east -> west. The moon trails it by its phase:
  // a full moon rises at sunset, a new moon travels with the sun.
  const sunA = (h - 6) / 12 * Math.PI;
  const moonA = sunA - c.phase * Math.PI * 2;
  const moonHeight = Math.sin(moonA);
  const illum = (1 - Math.cos(c.phase * Math.PI * 2)) / 2;
  let sunI;
  if (darkness < 0.85) {
    lightDir.set(Math.cos(sunA) * 0.8, Math.max(0.15, Math.sin(sunA)), 0.45);
    sunI = lerp(A[3], Bk[3]);
  } else { // night: moonlight, brighter the fuller the moon
    lightDir.set(Math.cos(moonA) * 0.8, Math.max(0.2, moonHeight), 0.45);
    sunI = moonHeight > 0 ? 0.1 + 0.35 * illum : 0.08;
  }
  sunI *= 1 - 0.7 * climate.cloud; // clouds hide the sun (and the moon)
  setLights(sunI, hemiI);
  lightDir.normalize();
  sun.direction.set(-lightDir.x, -lightDir.y, -lightDir.z);
  sun.position.set(player.pos.x + lightDir.x * 70, player.pos.y + lightDir.y * 70, player.pos.z + lightDir.z * 70);

  skyDome.position.copyFrom(camera.position);
  starMat.alpha = Math.max(0, darkness - 0.2) * 1.2 * (1 - climate.cloud);
  stars.setEnabled(starMat.alpha > 0.01);
  const thick = Math.max(climate.fog, climate.rain * 0.5, climate.snow * 0.6); // fog, rain and snow shorten the view
  scene.fogStart = 90 - 82 * thick;
  scene.fogEnd = 260 - 200 * thick;
  moon.position.set(Math.cos(moonA) * 0.8, moonHeight, 0.45);
  moon.position.normalize().scaleInPlace(400);
  moon.setEnabled(moonHeight > -0.05 && c.day !== 1);
  moonMat.alpha = (0.35 + 0.65 * Math.min(1, darkness + 0.3)) * (1 - 0.85 * climate.cloud); // pale in daylight

  // windows glow while people are home and awake; lanterns at night;
  // and on full-moon nights... the well
  const awakeAtHome = (h >= 17.5 && h < 23) || (h >= 5 && h < 7);
  glow(glassMat, awakeAtHome ? 1.15 * darkness : 0);
  glow(lanternMat, 0.3 + 2.5 * darkness);
  glow(wellMat, c.fullMoon && darkness > 0.5 ? (c.midsummer ? 3 : 0.9) * darkness : 0);
}

// Runs once at startup, in order with the other modules (see main.js)
export function init() {

  // Sky dome (stars + moon) that follows the camera
  skyDome = group('sky');
  for (let i = 0; i < 900; i++) {
    const u = Math.random() * Math.PI * 2, y = 0.05 + Math.random() * 0.95, r = Math.sqrt(1 - y * y);
    starPositions.push(Math.cos(u) * r * 450, y * 450, Math.sin(u) * r * 450);
  }
  starMat = new B.StandardMaterial('stars', scene);
  starMat.disableLighting = true;
  starMat.emissiveColor = new B.Color3(1, 1, 1);
  starMat.pointsCloud = true;
  starMat.pointSize = 2;
  starMat.fogEnabled = false;
  starMat.alpha = 0;
  starMat.disableDepthWrite = true;
  stars = pointMesh('stars', starPositions, starMat);
  stars.parent = skyDome;

  moonCanvas = document.createElement('canvas');
  moonCanvas.width = moonCanvas.height = 128;
  moonTex = new B.DynamicTexture('moon', moonCanvas, scene, false);
  moonTex.hasAlpha = true;
  moonMat = new B.StandardMaterial('moon', scene);
  moonMat.diffuseTexture = moonTex;
  moonMat.useAlphaFromDiffuseTexture = true;
  moonMat.emissiveColor = new B.Color3(1, 1, 1);
  moonMat.disableLighting = true;
  moonMat.fogEnabled = false;
  moonMat.disableDepthWrite = true;
  moonMat.backFaceCulling = false;
  moon = meshOf(plane(28, 28), moonMat);
  moon.noMerge = true;
  moon.billboardMode = B.Mesh.BILLBOARDMODE_ALL;
  moon.parent = skyDome;

  // Village lights that react to the time of day
  glassMat = mat(GLASS);
  glow(glassMat, 0, 0xffa040);
  lanternMat = mat(0xffd27a, 0xffb340);
  wellMat = mat(0x2a4a6a);
  glow(wellMat, 0, 0x30ffc0);

  skyA = new B.Color3();
  skyB = new B.Color3();
  lightDir = new Vec3();
  cloudCol = new B.Color3();
  CLOUD_DAY = color3(0x7c848e);
  CLOUD_NIGHT = color3(0x14171d);
  FLASH = color3(0xdde4ff);

  drawMoon();
}
