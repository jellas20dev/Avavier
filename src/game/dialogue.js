import { CFG } from '../config.js';
import { contextLine, isVisible, player } from './npcs.js';
import { isTouch, keyHint } from './input.js';
import { choicesFor, hideChoices, showChoices } from './trade.js';
import { actors } from './traffic.js';

let dlgEl;
let dlgName;
let dlgText;
let dlgHint;
export let promptEl;
export const dialogue = { npc: null, lines: [], index: 0, shown: 0, choices: [], choicesShown: false };

export function startDialogue(n) {
  const convs = n.def.dialogue;
  const ctx = contextLine(n), base = convs[Math.min(n.talkCount, convs.length - 1)];
  dialogue.npc = n;
  dialogue.lines = ctx ? [ctx, ...base] : base;
  dialogue.index = 0;
  dialogue.shown = 0;
  dialogue.sub = null; // e.g. Hilda's menu
  dialogue.choices = choicesFor(n);
  hideChoices();
  n.talkCount++;
  n.target = null;
  dlgName.innerHTML = `${n.def.name} <span>· ${n.def.role}</span>`;
  dlgEl.style.display = 'block';
  // the player turns to face the NPC
  player.rig.root.rotation.y = Math.atan2(n.pos.x - player.pos.x, n.pos.z - player.pos.z);
}

export function advanceDialogue() {
  const line = dialogue.lines[dialogue.index];
  if (dialogue.shown < line.length) { dialogue.shown = line.length; return; } // skip typing
  dialogue.index++;
  dialogue.shown = 0;
  if (dialogue.index >= dialogue.lines.length) endDialogue();
}
export function endDialogue() {
  if (dialogue.npc && !dialogue.npc.isVehicle) dialogue.npc.wait = 1;
  dialogue.npc = null;
  dlgEl.style.display = 'none';
  hideChoices();
}

export function updateDialogue(dt) {
  if (!dialogue.npc) return;
  const line = dialogue.lines[dialogue.index];
  dialogue.shown = Math.min(line.length, dialogue.shown + dt * CFG.textSpeed);
  dlgText.textContent = line.slice(0, Math.floor(dialogue.shown));
  const last = dialogue.index === dialogue.lines.length - 1 && dialogue.shown >= line.length;
  if (last && dialogue.choices.length && !dialogue.choicesShown) showChoices();
  dlgHint.textContent = dialogue.choicesShown ? (isTouch ? 'Tap a choice' : `[1-${dialogue.choices.length}] choose · [E] leave`)
    : keyHint + (dialogue.shown < line.length ? 'skip' : dialogue.index < dialogue.lines.length - 1 ? 'continue' : 'close');
  // walked away? end the conversation
  if (Math.hypot(player.pos.x - dialogue.npc.pos.x, player.pos.z - dialogue.npc.pos.z) > CFG.talkRange + 2) endDialogue();
}

export function nearestNPC() {
  let best = null, bestDist = CFG.talkRange;
  if (player.onCart) return null;
  for (const n of actors()) {
    if (!isVisible(n)) continue;
    const d = Math.hypot(player.pos.x - n.pos.x, player.pos.z - n.pos.z) - (n.isVehicle ? 1.2 : 0);
    if (d < bestDist) { best = n; bestDist = d; }
  }
  return best;
}

// Runs once at startup, in order with the other modules (see main.js)
export function init() {

  // ============================================================
  //  DIALOGUE
  // ============================================================
  dlgEl = document.getElementById('dialogue');
  dlgName = document.getElementById('dlg-name');
  dlgText = document.getElementById('dlg-text');
  dlgHint = document.getElementById('dlg-hint');
  promptEl = document.getElementById('prompt');
}
