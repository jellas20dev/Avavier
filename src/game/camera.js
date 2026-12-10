import { B, camera, scene } from '../engine/engine.js';
import { camBlockers } from '../engine/mesh.js';
import { Vec3 } from '../engine/vec3.js';
import { player } from './npcs.js';
import { view } from './input.js';
import { myHorse } from './traffic.js';
import { wobble } from './tavern.js';
import { climate } from './weather.js';

let camTarget;
let camDir;
let camRay;
let indoor = 0; // 0..1: eases into the view from above while you're in the tavern
const isCamBlocker = (m) => camBlockerSet.has(m) && m.isEnabled(); // the tavern's upper storey hides while you're inside
let camBlockerSet = null;

export function updateCamera(dt) {
  camTarget.set(player.pos.x, player.pos.y + 1.5 + (myHorse.state === 'ridden' ? 1 : 0) + (player.onCart ? 0.8 : 0), player.pos.z);
  // Indoors the roof is gone (see game/tavern.js), so the camera rises over the
  // walls and looks down into the room, like at a doll's house.
  indoor += ((climate.indoors ? 1 : 0) - indoor) * Math.min(1, dt * 4);
  const pitch = view.pitch + (Math.max(view.pitch, 0.85) - view.pitch) * indoor;
  const distance = view.distance + (Math.max(view.distance, 7.5) - view.distance) * indoor;
  const sway = wobble(performance.now() / 1000 * 0.7) * 0.25; // the room sways a little after a few ales
  const cp = Math.cos(pitch + sway * 0.3);
  camDir.set(Math.sin(view.yaw + sway) * cp, Math.sin(pitch + sway * 0.3), Math.cos(view.yaw + sway) * cp);

  camRay.origin.set(camTarget.x, camTarget.y, camTarget.z);
  camRay.direction.set(camDir.x, camDir.y, camDir.z);
  camRay.length = distance;
  camBlockerSet ??= new Set(camBlockers);
  const pick = indoor > 0.5 ? null : scene.pickWithRay(camRay, isCamBlocker);
  const hit = pick?.hit ? pick : null;
  const allowed = hit ? Math.max(1, hit.distance - 0.3) : distance;
  view.current = allowed < view.current ? allowed : view.current + (allowed - view.current) * Math.min(1, dt * 4);

  camera.position.set(camTarget.x + camDir.x * view.current, camTarget.y + camDir.y * view.current, camTarget.z + camDir.z * view.current);
  camera.position.y = Math.max(0.3, camera.position.y);
  camera.setTarget(new B.Vector3(camTarget.x, camTarget.y, camTarget.z));

}

// Runs once at startup, in order with the other modules (see main.js)
export function init() {

  // ============================================================
  //  CAMERA (third person, pulls in when a wall is in the way)
  // ============================================================
  camTarget = new Vec3();
  camDir = new Vec3();
  camRay = new B.Ray(new B.Vector3(), new B.Vector3(0, 0, 1), 1);
}
