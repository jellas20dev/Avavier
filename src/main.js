// ============================================================
//  AVAVIER: entry point. Builds the village by importing the world modules in
//  order (the seeded rand() makes their order matter: do not reorder), then
//  starts the game systems and the main loop.
// ============================================================
import './config.js';
import './data/npcs.js';
import './data/villagers.js';
import './data/calendar.js';
import './data/seasons.js';
import './data/money.js';
import './data/towns.js';
import './world/common.js';
import './world/decor.js';
import './world/ground.js';
import './world/buildings.js';
import './world/planner.js';
import './world/homes.js';
import './world/households.js';
import './world/animals.js';
import './world/lots.js';
import './world/landmarks.js';
import './world/plaza.js';
import './world/trees.js';
import './world/bank.js';
import './world/models.js';
import './world/stable.js';
import './world/places.js';
import './world/merge.js';
import './world/characters.js';
import './world/collision.js';
import { engine, scene } from './engine/engine.js';
import { flush } from './engine/mesh.js';
import { disableCulling, updateCulling } from './engine/culling.js';
import { animals } from './world/animals.js';
import { advanceTime } from './game/time.js';
import { updateSky } from './game/sky.js';
import { updateWeather } from './game/weather.js';
import { updateEconomy } from './game/economy.js';
import { cullNPCs, npcs, separateNPCs, updateNPC } from './game/npcs.js';
import { updateDialogue } from './game/dialogue.js';
import { updatePlayer } from './game/player.js';
import { updateCamera } from './game/camera.js';
import { updateUI } from './game/ui.js';
import { updateLedger } from './game/ledger.js';
import { updateMyHorse, updateTraffic } from './game/traffic.js';
import { travel } from './game/travel.js';
import { cullAnimals, updateAnimal, updateBees } from './game/wildlife.js';
import { player } from './game/npcs.js';
import { updateTavern } from './game/tavern.js';
import { updateGuests } from './game/guests.js';

import { init as initTime } from './game/time.js';
import { init as initSky } from './game/sky.js';
import { init as initWeather } from './game/weather.js';
import { init as initEconomy } from './game/economy.js';
import { init as initNpcs } from './game/npcs.js';
import { init as initDialogue } from './game/dialogue.js';
import { init as initInput } from './game/input.js';
import { init as initPlayer } from './game/player.js';
import { init as initCamera } from './game/camera.js';
import { init as initUi } from './game/ui.js';
import { init as initTrade } from './game/trade.js';
import { init as initLedger } from './game/ledger.js';
import { init as initTraffic } from './game/traffic.js';
import { init as initTravel } from './game/travel.js';
import { init as initTavern } from './game/tavern.js';
import { init as initGuests } from './game/guests.js';

// The game modules import each other in cycles, so their setup waits until all
// of them are loaded, then runs here in the original order.
initTime();
initSky();
initWeather();
initEconomy();
initNpcs();
initDialogue();
initInput();
initPlayer();
initCamera();
initUi();
initTrade();
initLedger();
initTraffic();
initTravel();
initTavern();
initGuests();

// ============================================================
//  MAIN LOOP
// ============================================================
let time = 0;
if (new URLSearchParams(location.search).has('nocull')) disableCulling(); // to compare: draw everything
engine.runRenderLoop(() => {
  const dt = Math.min(engine.getDeltaTime() / 1000, 1 / 30); // avoid "teleporting" if the tab stalls
  time += dt;
  if (!travel.town) advanceTime(dt);   // time stands still while you look around another town
  updateEconomy();
  updateTraffic(dt);
  if (!travel.town) updatePlayer(dt, time);
  updateMyHorse(dt);
  for (const n of npcs) updateNPC(n, dt, time);
  separateNPCs();
  for (const a of animals) updateAnimal(a, dt, time);
  updateBees(time);
  updateTavern(dt, time);
  updateGuests();
  updateDialogue(dt);
  updateCamera(dt);
  updateSky();
  updateWeather(dt, time);
  updateLedger(dt);
  updateCulling(player.pos.x, player.pos.z); // what to draw this frame (engine/culling.js)
  cullNPCs();
  cullAnimals(animals);
  flush(); // meshes made this frame (traffic, a bought horse...)
  scene.render();
  updateUI();
});
