import { canvas } from '../engine/engine.js';
import { clamp } from '../engine/mesh.js';
import { CFG } from '../config.js';
import { gameTime } from './time.js';
import { jump } from './npcs.js';
import { advanceDialogue, dialogue, startDialogue } from './dialogue.js';
import { choose } from './trade.js';
import { ledgerEl, toggleLedger } from './ledger.js';
import { myHorse, toggleHorse } from './traffic.js';
import { goToTown, roadEnd, townChoose, travel } from './travel.js';
import { doorNear, useDoor } from './tavern.js';

// ============================================================
//  INPUT
// ============================================================
export const keys = {};
// who you can talk to right now (set by the UI every frame)
export const interaction = { nearby: null };

// the camera: turned by mouse / touch, pulled in by walls
export const view = { yaw: 0, pitch: 0.35, distance: 7, current: 7 };
let overlay;

export let isTouch;
export let keyHint;
export const joy = { id: null, x: 0, y: 0, cx: 0, cy: 0 };
const look = { id: null, x: 0, y: 0 };
let joyEl;
let knobEl;
export let talkBtn;

function interact() {
  if (travel.town) return;
  const door = doorNear();
  if (dialogue.npc) advanceDialogue();
  else if (door) useDoor(door);
  else if (interaction.nearby) startDialogue(interaction.nearby);
  else {
    const town = roadEnd();
    if (town) goToTown(town, myHorse.state === 'ridden' ? 'horse' : 'foot');
  }
}

// Runs once at startup, in order with the other modules (see main.js)
export function init() {
  addEventListener('keydown', (e) => {
    keys[e.code] = true;
    if (e.code === 'Space') { jump.sincePressed = 0; e.preventDefault(); }
    if (e.code === 'KeyE' && !e.repeat) interact();
    if (e.code === 'KeyT' && !e.repeat) gameTime.fast = !gameTime.fast;
    if (e.code === 'KeyL' && !e.repeat) toggleLedger();
    if (e.code === 'KeyH' && !e.repeat) toggleHorse();
    if (e.code === 'Tab') { e.preventDefault(); if (!e.repeat) document.body.classList.toggle('hud-hidden'); } // hide the panel, see the view
    if (travel.town && /^Digit[1-9]$/.test(e.code)) townChoose(+e.code.slice(5) - 1);
    if (e.code === 'Escape' && ledgerEl.classList.contains('open')) toggleLedger();
    if (/^Digit[1-9]$/.test(e.code) && dialogue.choicesShown) choose(+e.code.slice(5) - 1);
  });
  addEventListener('keyup', (e) => { keys[e.code] = false; });
  overlay = document.getElementById('click-overlay');
  overlay.addEventListener('click', () => canvas.requestPointerLock());
  document.addEventListener('pointerlockchange', () => {
    overlay.style.display = document.pointerLockElement ? 'none' : 'flex';
  });
  addEventListener('mousemove', (e) => {
    if (!document.pointerLockElement) return;
    view.yaw -= e.movementX * CFG.mouseSensitivity;
    view.pitch = clamp(view.pitch + e.movementY * CFG.mouseSensitivity, -0.3, 1.3);
  });
  addEventListener('wheel', (e) => {
    view.distance = clamp(view.distance + e.deltaY * 0.01, 3, 15);
  });

  // ============================================================
  //  TOUCH CONTROLS (phones/tablets): joystick, drag to look, buttons
  // ============================================================
  isTouch = matchMedia('(pointer: coarse)').matches;
  keyHint = isTouch ? 'Talk: ' : '[E] ';
  joyEl = document.getElementById('joy');
  knobEl = document.getElementById('joy-knob');
  talkBtn = document.getElementById('btn-talk');

  if (isTouch) {
    document.body.classList.add('touch');
    overlay.style.display = 'none';
    const JOY_MAX = 50; // pixels the knob can travel

    const moveJoy = (t) => {
      let dx = t.clientX - joy.cx, dy = t.clientY - joy.cy;
      const d = Math.hypot(dx, dy);
      if (d > JOY_MAX) { dx *= JOY_MAX / d; dy *= JOY_MAX / d; }
      joy.x = dx / JOY_MAX; joy.y = dy / JOY_MAX;
      knobEl.style.transform = `translate(${dx}px, ${dy}px)`;
    };

    joyEl.addEventListener('touchstart', (e) => {
      e.preventDefault();
      const t = e.changedTouches[0], r = joyEl.getBoundingClientRect();
      joy.id = t.identifier;
      joy.cx = r.left + r.width / 2; joy.cy = r.top + r.height / 2;
      moveJoy(t);
    }, { passive: false });

    // dragging anywhere else on the screen rotates the camera
    canvas.addEventListener('touchstart', (e) => {
      e.preventDefault();
      const t = e.changedTouches[0];
      if (look.id === null) Object.assign(look, { id: t.identifier, x: t.clientX, y: t.clientY });
    }, { passive: false });

    addEventListener('touchmove', (e) => {
      if (e.target.closest?.('#ledger')) return; // let the ledger scroll
      e.preventDefault();
      for (const t of e.changedTouches) {
        if (t.identifier === joy.id) moveJoy(t);
        else if (t.identifier === look.id) {
          view.yaw -= (t.clientX - look.x) * 0.006;
          view.pitch = clamp(view.pitch + (t.clientY - look.y) * 0.006, -0.3, 1.3);
          look.x = t.clientX; look.y = t.clientY;
        }
      }
    }, { passive: false });

    const endTouch = (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === joy.id) { joy.id = null; joy.x = joy.y = 0; knobEl.style.transform = ''; }
        if (t.identifier === look.id) look.id = null;
      }
    };
    addEventListener('touchend', endTouch);
    addEventListener('touchcancel', endTouch);

    const jumpBtn = document.getElementById('btn-jump');
    jumpBtn.addEventListener('touchstart', (e) => { e.preventDefault(); keys.Space = true; jump.sincePressed = 0; }, { passive: false });
    jumpBtn.addEventListener('touchend', () => { keys.Space = false; });
    talkBtn.addEventListener('touchstart', (e) => { e.preventDefault(); interact(); }, { passive: false });
    document.getElementById('btn-time').addEventListener('touchstart', (e) => { e.preventDefault(); gameTime.fast = !gameTime.fast; }, { passive: false });
  }
}
