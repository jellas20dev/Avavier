import { rand } from './common.js';

// ============================================================
//  HOME PLANNER — works out what a family needs (rooms and floor area, m²)
//  and lays it out as blocks: a main house of 1 or 2 storeys, maybe a trade
//  wing facing the street and a lean-to at the back. Numbers only, no meshes,
//  so it can be tested on its own. Local space: front door looks at +Z.
// ============================================================
const TRADE_ROOMS = { // shop: a wing with a shop window; lean: a shed against the back wall
  carpenter:  { label: 'joinery',      area: 22, wing: 'shop' },
  weaver:     { label: 'loom room',    area: 18, wing: 'shop' },
  potter:     { label: 'pottery',      area: 20, wing: 'shop', fire: true },
  cobbler:    { label: 'shoe shop',    area: 13, wing: 'shop' },
  chandler:   { label: 'chandlery',    area: 15, wing: 'shop', fire: true },
  healer:     { label: 'apothecary',   area: 15, wing: 'shop' },
  farmer:     { label: 'byre',         area: 22, wing: 'lean', shed: true },
  shepherd:   { label: 'lambing shed', area: 14, wing: 'lean', shed: true },
  woodcutter: { label: 'woodshed',     area: 10, wing: 'lean', shed: true },
  hunter:     { label: 'smokehouse',   area: 9,  wing: 'lean', fire: true },
  fisher:     { label: 'net loft',     area: 9,  wing: 'lean', shed: true },
  beekeeper:  { label: 'honey room',   area: 8,  wing: 'lean' },
};
const HOME = {
  hall: (n) => 20 + 4 * n,                     // kitchen and living room around the hearth
  pantry: (n) => n >= 3 ? 6 + 1.5 * n : 0,
  couple: 16, single: 13, kids: (k) => 10 + 4 * k,
  ground2: 3.0, upper: 2.7, jetty: 0.45,       // storey heights; upper floor juts out over the street side
  minW: 6.5, minW2: 8,                         // narrowest front for 1 and 2 storeys
  oneStoreyMax: 11,                            // wider than this and the family builds upward
  maxFront: 14.5,                              // widest footprint a lot can hold (house + wing)
};
export const clampN = (v, a, b) => Math.min(b, Math.max(a, v));

export function planHome(h, r = rand) {
  const M = h.members, n = M.length;
  const rooms = [];
  const room = (kind, label, area, floor, who = [], block = 'main') => {
    const o = { kind, label, area, floor, block, who: who.map(p => p.first) };
    rooms.push(o);
    return o;
  };
  const sum = (list) => list.reduce((s, o) => s + o.area, 0);
  const main = (floor) => rooms.filter(o => o.block === 'main' && o.floor === floor);

  // --- what the family needs ---
  const hall = room('hall', 'hall', HOME.hall(n), 0, M);
  if (HOME.pantry(n)) room('pantry', 'pantry', HOME.pantry(n), 0);
  const adults = M.filter(p => p.rel === 'adult'), elders = M.filter(p => p.rel === 'elder');
  if (adults.length) room('bed', 'bedroom', adults.length > 1 ? HOME.couple : HOME.single, 1, adults);
  if (elders.length) room('bed', 'bedroom', elders.length > 1 ? HOME.couple : HOME.single, 0, elders); // old knees: no stairs
  // brothers share with brothers, sisters with sisters; small children of both sexes may share; 3 at most
  const kidRooms = [];
  for (const k of M.filter(p => p.rel === 'kid').sort((a, b) => b.age - a.age)) {
    const mate = kidRooms.find(rm => rm.length < 3 && rm.every(o => o.sex === k.sex || (o.group === 'child' && k.group === 'child')));
    if (mate) mate.push(k); else kidRooms.push([k]);
  }
  for (const rm of kidRooms) room('bed', rm.length > 1 ? 'shared bedroom' : 'bedroom', HOME.kids(rm.length), 1, rm);

  // the trades: the first craft gets a wing, the first outdoor trade a lean-to
  let wing = null, lean = null;
  for (const p of M.filter(p => p.profession && !p.retired && TRADE_ROOMS[p.profession])) {
    const T = TRADE_ROOMS[p.profession];
    if (T.wing === 'shop' && !wing) wing = { ...T, trade: p.profession, who: [p] };
    else if (T.wing === 'lean' && !lean) lean = { ...T, trade: p.profession, who: [p] };
    else if (T.wing === 'shop' && wing.trade === p.profession) { wing.area += T.area * 0.5; wing.who.push(p); } // same craft: a bigger shop
    else if (T.wing === 'shop') room('trade', T.label, T.area, 0, [p]);   // a second craft moves into the house
    else {
      lean.area += T.area * (lean.trade === p.profession ? 0.5 : 0.6);
      if (!lean.label.includes(T.label)) lean.label += ` and ${T.label}`;
      lean.who.push(p);
    }
  }

  // --- shape: one storey if it fits, else two (old folk always stay on one) ---
  let D = clampN(6.8 + 0.35 * n + r() * 0.8, 7, 9.5);
  const wingW = wing ? clampN(Math.sqrt(wing.area), 3.8, 5) : 0;
  const maxW = HOME.maxFront - wingW;
  const elderOnly = M.every(p => p.rel === 'elder');
  const flatW = sum(rooms) / D;
  const storeys = elderOnly || (flatW <= Math.min(HOME.oneStoreyMax, maxW) && !(n >= 3 && r() < 0.25)) ? 1 : 2;
  if (storeys === 1) for (const o of rooms) o.floor = 0;
  let W = storeys === 1 ? Math.max(flatW, HOME.minW + r() * 1.2)
                        : Math.max(sum(main(0)) / D, sum(main(1)) / D, HOME.minW2);
  if (W > maxW) { D = Math.min(10.5, D * W / maxW); W = maxW; } // too wide for the lot: build deeper

  // spare floor becomes a parlour (downstairs) or a loft (upstairs), or just bigger rooms
  const fill = (floor, label) => {
    const spare = W * D - sum(main(floor));
    if (spare >= 9) room(floor ? 'loft' : 'parlour', label, spare, floor);
    else if (spare > 0) main(floor).sort((a, b) => b.area - a.area)[0].area += spare;
  };
  fill(0, 'parlour');
  if (storeys === 2) fill(1, 'loft');

  // rooms side by side along the front; downstairs the hall sits in the middle
  const lay = (list) => { let x = 0; for (const o of list) { o.x0 = x; x += o.area / D; o.x1 = x; } };
  const others = main(0).filter(o => o !== hall), k = Math.floor((others.length + (r() < 0.5 ? 0 : 1)) / 2);
  const order = [...others.slice(0, k), hall, ...others.slice(k)];
  lay(r() < 0.5 ? order.reverse() : order);
  lay(main(1));

  const P = { D, W, storeys, rooms, hall, wing: null, lean: null,
              J: storeys === 2 ? HOME.jetty : 0,
              h1: storeys === 2 ? HOME.ground2 : 3.3 + r() * 0.4 };
  P.H = storeys === 2 ? P.h1 + HOME.upper : P.h1;

  if (wing) { // L-shaped: the wing sits beside the house and juts toward the street
    const side = r() < 0.5 ? -1 : 1, ww = wingW, wd = clampN(wing.area / ww, 3.8, D + 2);
    const z1 = D / 2 + Math.min(2.4, wd - 1.5), x0 = side < 0 ? -ww : W;
    P.wing = { ...wing, side, x0, x1: x0 + ww, z0: z1 - wd, z1, h: 3.3,
               room: room('trade', wing.label, ww * wd, 0, wing.who, 'wing') };
  }
  if (lean) { // a shed against the back wall
    const ld = clampN(lean.area / (W * 0.6), 2.6, 4), lw = clampN(lean.area / ld, 3, W - 0.6);
    const x0 = r() < 0.5 ? 0.3 : W - 0.3 - lw;
    P.lean = { ...lean, x0, x1: x0 + lw, z0: -D / 2 - ld, z1: -D / 2,
               room: room('trade', lean.label, lw * ld, 0, lean.who, 'lean') };
  }

  // center the footprint on the lot (x = 0)
  const bx0 = Math.min(0, P.wing?.x0 ?? 0), bx1 = Math.max(W, P.wing?.x1 ?? W), off = -(bx0 + bx1) / 2;
  for (const o of rooms) if (o.block === 'main') { o.x0 += off; o.x1 += off; }
  for (const b of [P.wing, P.lean]) if (b) { b.x0 += off; b.x1 += off; }
  Object.assign(P, { mx0: off, mx1: W + off, bx0: bx0 + off, bx1: bx1 + off,
                     bz0: P.lean ? P.lean.z0 : -D / 2 });
  // front door in the hall: centered if a window fits on each side, else beside one window (toward the middle)
  const hc = (hall.x0 + hall.x1) / 2, hs = hall.x1 - hall.x0;
  P.doorX = hs >= 5.6 || hs < 3.8 ? hc : hc < (P.mx0 + P.mx1) / 2 ? hall.x1 - 1.0 : hall.x0 + 1.0;
  // the back door opens from the hall, unless the lean-to is in the way (then it's the shed's door)
  const blocked = P.lean && P.doorX > P.lean.x0 - 0.8 && P.doorX < P.lean.x1 + 0.8;
  P.backDoor = blocked ? { x: (P.lean.x0 + P.lean.x1) / 2, z: P.lean.z0 - 0.5, shed: true } : { x: P.doorX, z: -D / 2 - 0.5 };
  P.area = sum(rooms);
  return P;
}

// "Two storeys, 118 m²: hall, pantry, 3 bedrooms, loft; pottery wing; byre at the back"
export function describeHome(P) {
  const beds = P.rooms.filter(o => o.kind === 'bed').length;
  const inside = ['hall', ...P.rooms.filter(o => o.kind === 'pantry').map(o => o.label),
                  `${beds} bedroom${beds > 1 ? 's' : ''}`,
                  ...P.rooms.filter(o => o.block === 'main' && ['parlour', 'loft', 'trade'].includes(o.kind)).map(o => o.label)];
  let s = `${P.storeys === 2 ? 'Two storeys' : 'One storey'}, ${Math.round(P.area)} m²: ${inside.join(', ')}`;
  if (P.wing) s += `; ${P.wing.label} wing`;
  if (P.lean) s += `; ${P.lean.label} at the back`;
  return s;
}
