import { B, camera, scene } from '../engine/engine.js';
import { camBlockers } from '../engine/mesh.js';
import { Vec3 } from '../engine/vec3.js';
import { player } from './npcs.js';
import { view } from './input.js';
import { myHorse } from './traffic.js';

let camTarget;
let camDir;
let camRay;
const isCamBlocker = (m) => camBlockerSet.has(m);
let camBlockerSet = null;

export function updateCamera(dt) {
  camTarget.set(player.pos.x, player.pos.y + 1.5 + (myHorse.state === 'ridden' ? 1 : 0) + (player.onCart ? 0.8 : 0), player.pos.z);
  const cp = Math.cos(view.pitch);
  camDir.set(Math.sin(view.yaw) * cp, Math.sin(view.pitch), Math.cos(view.yaw) * cp);

  camRay.origin.set(camTarget.x, camTarget.y, camTarget.z);
  camRay.direction.set(camDir.x, camDir.y, camDir.z);
  camRay.length = view.distance;
  camBlockerSet ??= new Set(camBlockers);
  const pick = scene.pickWithRay(camRay, isCamBlocker);
  const hit = pick?.hit ? pick : null;
  const allowed = hit ? Math.max(1, hit.distance - 0.3) : view.distance;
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
