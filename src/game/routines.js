import { INDOOR_JOBS, JOB_SEASONS } from '../data/seasons.js';
import { ROADS } from '../world/ground.js';
import { roadPoint } from '../world/lots.js';
import { gameTime } from './time.js';
import { climate } from './weather.js';
import { bankOpen, dailyNeed } from './economy.js';
import { nowHours, tavernOpen } from './tavern.js';

// ============================================================
//  DAILY ROUTINES — where each NPC wants to be right now:
//  'work' | 'home' | 'tavern' | 'chapel' | 'plaza'
// ============================================================
const NO_ERRANDS = ['guard', 'banker', 'innkeeper', 'priest', 'child', 'teen'];
export function desiredPlace(n) {
  const h = gameTime.hour, c = gameTime.cal, d = n.def, w = climate;
  const at = (a, b) => h >= a && h < b;
  const curfew = c.newMoon ? 20 : 23;                         // moonless nights: folk bar their doors early
  const broke = n.account?.kind === 'person' && n.account.purse < dailyNeed(n.account) * 2;
  const goesOut = (d.social || (c.fullMoon && d.moonStruck)) && !broke; // full moon: the inn gets busy; no coin, no ale
  const inn = () => tavernOpen() ? 'tavern' : 'home';            // the Sleepy Boar keeps its hours
  const evening = (from) => (h >= from && h < curfew && goesOut) ? inn() : 'home';
  const service = c.restDay && at(9, 11);                     // Lightsday morning: everyone to the chapel
  const storm = w.weather === 'storm' && w.rain > 0.5;
  const wet = w.rain > 0.35 || w.snow > 0.45;                 // proper rain or snowfall
  const deepSnow = w.snowCover > 0.6;
  const shelter = () => d.social ? inn() : 'home';
  const fest = c.festival && at(c.festival.from, c.festival.to) && !storm; // the whole village gathers

  if (n.errand && !fest && !storm && bankOpen() && h < 15.5 && !NO_ERRANDS.includes(d.schedule)) return 'bank';

  switch (d.schedule) {
    case 'guest':     return tavernOpen() && nowHours() < n.leaveAt ? 'tavern' : 'away'; // strangers (see guests.js)
    case 'server':    return tavernOpen() ? 'work' : 'home';      // Bess carries the mugs while the door is open
    case 'guard':     return 'work';                          // rain or shine
    case 'banker':    if (fest) return 'plaza'; return bankOpen() ? 'work' : evening(16);
    case 'innkeeper': return h >= 9 || h < 1.5 ? 'work' : 'home'; // in before opening, sweeping up after closing
    case 'priest':    if (fest) return 'plaza'; return at(6, 21) ? 'work' : 'home';
    case 'bard':
      if (fest) return 'plaza';
      if (wet || storm) return at(10, 24) ? inn() : 'home';    // plays indoors when it rains
      return at(10, 18) ? 'work' : at(18, 24) ? inn() : 'home';
    case 'watcher':   // Granny Agna keeps watch on the well on full-moon nights (not even a storm stops her)
      if (c.fullMoon && (h >= 21 || h < 2)) return 'work';
      if (fest) return 'plaza';
      if (service) return 'chapel';
      if (wet || storm || w.temp < -4) return 'home';
      return at(8, 12) || at(14, 19) ? 'work' : 'home';
    case 'merchant': { // the market is closed on Lightsday, in storms, and early on bitter days
      if (fest) return 'plaza';
      if (c.restDay) return service ? 'chapel' : at(11, 18) && !wet ? 'plaza' : evening(18);
      if (storm) return shelter();
      const close = deepSnow || w.temp < -6 ? 15 : 18;
      return at(8, close) ? 'work' : evening(close);
    }
    case 'worker': {
      if (fest) return 'plaza';
      if (service) return 'chapel';
      if (storm) return shelter();
      const job = d.profession, bySeason = JOB_SEASONS[job];
      const hours = bySeason && c.season in bySeason ? bySeason[c.season] : d.hours ?? [7, 17.5];
      if (!hours) return evening(17);                           // nothing to do this season
      if (c.restDay) return at(11, 17) && !wet ? 'work' : evening(17); // a day for the garden, not the job
      const [start, end] = hours;
      if (!at(start, end)) return evening(end);
      const indoor = INDOOR_JOBS.includes(job);
      if (wet && indoor) return 'home';                         // working by the fire
      if (w.rain > 0.6 || w.snow > 0.6 || (deepSnow && job !== 'woodcutter')) {
        return h >= 14 && goesOut ? inn() : 'home';             // rainy afternoons fill the tavern
      }
      if (!indoor && w.temp > 28 && at(12, 15)) return 'home';  // too hot: siesta
      return 'work';
    }
    case 'elder':
      if (fest) return 'plaza';
      if (service) return 'chapel';
      if (wet || storm || deepSnow || w.temp < -2 || w.temp > 29) return 'home';
      return at(8, 12) || at(14, 19) ? 'work' : 'home';         // naps after lunch
    case 'teen':
      if (fest) return 'plaza';
      if (service) return 'chapel';
      if (storm || w.rain > 0.35) return 'home';
      if (w.snowCover > 0.3 && w.snow < 0.6 && at(9, 17)) return 'plaza'; // snowball fights
      return at(7, 18) ? 'work' : at(18, Math.min(21.5, curfew)) ? 'plaza' : 'home';
    case 'child':
      if (fest) return h < 21.5 ? 'plaza' : 'home';
      if (service) return 'chapel';
      if (storm || w.rain > 0.3 || w.temp < -8) return 'home';
      if (w.snowCover > 0.3 && at(9, 16.5)) return 'plaza';
      return at(7.5, c.newMoon ? 18 : 19.5) ? 'work' : 'home';
    default:          // wanderers
      if (fest) return 'plaza';
      if (storm || wet) return 'home';
      return at(8, 20) ? 'work' : 'home';
  }
}

// A walk between two places: out along the place's path to its road, along the
// roads (around the well when crossing the plaza), then in along the target's path.
function reversePath(path) {
  const rev = path.map(p => ({ x: p.x, z: p.z })).reverse();
  path.forEach((p, i) => { if (p.teleport) rev[path.length - i].teleport = true; }); // a door-to-door hop
  return rev;
}
export function buildRoute(from, to) {
  if (from.building && from.building === to.building) { // across the same building: no need to go out
    return [...from.path.slice(0, from.inner).map(p => ({ ...p })), ...reversePath(to.path.slice(0, to.inner))];
  }
  const pts = from.path.map(p => ({ ...p }));
  pts.push(roadPoint(from.road, from.t));
  if (from.road !== to.road) {
    const [ax, az] = ROADS[from.road], [bx, bz] = ROADS[to.road];
    pts.push(roadPoint(from.road, 10));
    if (ax === -bx && az === -bz) pts.push({ x: -az * 10, z: ax * 10 }); // opposite roads: go around the well
    pts.push(roadPoint(to.road, 10));
  }
  pts.push(roadPoint(to.road, to.t));
  pts.push(...reversePath(to.path));
  return pts;
}
