import { Vec3 } from '../engine/vec3.js';
import { CFG } from '../config.js';
import { HORSES } from '../data/towns.js';
import { GATE_Z, turnToward } from '../world/common.js';
import { sitPose } from '../world/models.js';
import { animateRig } from '../world/characters.js';
import { moveAxis } from '../world/collision.js';
import { isVisible, jump, npcs, player } from './npcs.js';
import { dialogue } from './dialogue.js';
import { joy, keys, view } from './input.js';
import { myHorse, rideCart, traffic } from './traffic.js';
import { speedFactor, wobble } from './tavern.js';

let moveDir;

export function updatePlayer(dt, time) {
  if (player.onCart) { rideCart(); return; }
  const talking = !!dialogue.npc;
  const H = myHorse.state === 'ridden' ? HORSES[myHorse.owned.breed] : null;

  // --- movement direction relative to the camera ---
  const forward = talking ? 0 : (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - joy.y;
  const strafe  = talking ? 0 : (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + joy.x;
  const sy = Math.sin(view.yaw), cy = Math.cos(view.yaw);
  moveDir.set(-sy * forward + cy * strafe, 0, -cy * forward - sy * strafe);
  if (moveDir.lengthSq() > 0) moveDir.normalize();
  const sway = H ? 0 : wobble(time);       // one ale too many: you weave as you walk
  if (sway && moveDir.lengthSq() > 0) {
    const sx = moveDir.x, sz = moveDir.z, cs = Math.cos(sway), sn = Math.sin(sway);
    moveDir.set(sx * cs + sz * sn, 0, -sx * sn + sz * cs);
  }

  const running = keys.ShiftLeft || keys.ShiftRight || Math.hypot(joy.x, joy.y) > 0.95; // joystick pushed all the way = run
  const targetSpeed = (running ? (H?.run ?? CFG.runSpeed) : (H?.walk ?? CFG.walkSpeed)) * (H ? 1 : speedFactor());
  const k = 1 - Math.exp(-(player.grounded ? CFG.groundAccel : CFG.airAccel) * dt);
  player.vel.x += (moveDir.x * targetSpeed - player.vel.x) * k;
  player.vel.z += (moveDir.z * targetSpeed - player.vel.z) * k;

  // --- turn the character toward the movement direction ---
  if (moveDir.lengthSq() > 0) turnToward(player.rig.root, Math.atan2(moveDir.x, moveDir.z), dt * 12);

  // --- jump (with coyote time and input buffer) ---
  jump.sincePressed += dt;
  jump.sinceGrounded = player.grounded ? 0 : jump.sinceGrounded + dt;
  if (!talking && jump.sincePressed < CFG.jumpBuffer && jump.sinceGrounded < CFG.coyoteTime) {
    player.vel.y = CFG.jumpForce;
    jump.sincePressed = jump.sinceGrounded = 99;
    player.squash = -0.25; // stretch on jump
  }
  // shorter jump if space is released early
  if (!keys.Space && player.vel.y > 0) player.vel.y -= CFG.gravity * dt;
  player.vel.y -= CFG.gravity * dt;

  // --- move + collide ---
  const wasAirborne = !player.grounded, fallSpeed = player.vel.y;
  player.grounded = false;
  moveAxis(player, 'x', player.vel.x * dt);
  moveAxis(player, 'z', player.vel.z * dt);
  moveAxis(player, 'y', player.vel.y * dt);
  if (player.pos.y <= 0) { player.pos.y = 0; player.vel.y = 0; player.grounded = true; }
  if (player.grounded && wasAirborne && fallSpeed < -6) player.squash = Math.min(0.3, -fallSpeed * 0.02);

  // --- don't walk through NPCs ---
  for (const n of npcs) {
    if (!isVisible(n)) continue;
    const dx = player.pos.x - n.pos.x, dz = player.pos.z - n.pos.z;
    const min = player.radius + n.radius, dSq = dx * dx + dz * dz;
    if (dSq < min * min && dSq > 1e-6 && player.pos.y < n.height) {
      const d = Math.sqrt(dSq);
      player.pos.x += dx / d * (min - d);
      player.pos.z += dz / d * (min - d);
    }
  }

  // --- don't walk through carts and horses either ---
  for (const v of traffic) {
    const sh = Math.sin(v.heading), ch = Math.cos(v.heading);
    for (const [lz, r] of v.type === 'rider' ? [[0.3, 1.0]] : [[2.4, 0.9], [-0.7, 1.15]]) {
      const cx = v.pos.x + sh * lz, cz = v.pos.z + ch * lz, dx = player.pos.x - cx, dz = player.pos.z - cz;
      const min = player.radius + r, dSq = dx * dx + dz * dz;
      if (dSq < min * min && dSq > 1e-6 && player.pos.y < 1.6) {
        const d = Math.sqrt(dSq);
        player.pos.x += dx / d * (min - d);
        player.pos.z += dz / d * (min - d);
      }
    }
  }

  if (player.pos.y < -30) { player.pos.set(0, 5, GATE_Z + 8); player.vel.set(0, 0, 0); }
  if (H) { // in the saddle: the horse is drawn under you (see updateMyHorse)
    player.rig.root.position.set(player.pos.x, player.pos.y + 0.98, player.pos.z);
    sitPose(player.rig, 'astride');
  } else {
    player.rig.root.position.set(player.pos.x, player.pos.y, player.pos.z);
    animateRig(player, dt, time);
  }
}

// Runs once at startup, in order with the other modules (see main.js)
export function init() {

  // ============================================================
  //  PLAYER UPDATE
  // ============================================================
  moveDir = new Vec3();
}
