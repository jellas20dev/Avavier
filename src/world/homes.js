import { box, extrude } from '../engine/geometry.js';
import { add, addCollider, group, mat, placedGeo, proxyMesh, toWorld } from '../engine/mesh.js';
import { Vec3 } from '../engine/vec3.js';
import { cyl, pick, prismGeo } from './common.js';
import { BEAM, CHIMNEYS, DOOR, GLASS, STONE, WOOD } from './buildings.js';
import { clampN } from './planner.js';

// ============================================================
//  HOMES — builds a house from its plan. Every wall and roof also goes into
//  one invisible proxy mesh per house: the camera still can't sit inside
//  walls, but the visible meshes get merged with the rest of the village.
// ============================================================
const SHED_PLANKS = 0x9a7650;
const SHOP_GOODS = { // a few things on the shop counter: [geometry, color]
  carpenter: () => [box(0.3, 0.18, 0.22), 0xc8a06a],
  weaver:    () => [box(0.34, 0.1, 0.26), pick([0x7a3a7a, 0xb5654a, 0x8aa04a, 0x3b5a8a])],
  potter:    () => [cyl(0.1, 0.13, 0.26, 8), 0xb5653a],
  cobbler:   () => [box(0.12, 0.16, 0.26), 0x4a2a1a],
  chandler:  () => [cyl(0.04, 0.04, 0.3, 6), 0xf2ead0],
  healer:    () => [cyl(0.06, 0.08, 0.24, 6), pick([0x5a8a3a, 0x8a5ab8, 0x3a8a8a])],
};

function homeWindow(g, x, y, z, rotY, shutter, w = 1) {
  const o = group();
  o.position.set(x, y, z);
  o.rotation.y = rotY;
  o.parent = g;
  add(o, box(w, 1, 0.06), GLASS, 0, 0, 0.03);
  for (const sx of [-1, 1]) add(o, box(0.4, 1, 0.06), shutter, sx * (w / 2 + 0.22), 0, 0.05);
  add(o, box(w + 0.2, 0.1, 0.22), BEAM, 0, -0.55, 0.1);   // sill
  add(o, box(w + 0.2, 0.1, 0.08), BEAM, 0, 0.55, 0.04);   // lintel
}

// Window spots along a wall span [x0, x1], kept clear of the corners and of a door
function windowSpots(x0, x1, door = null) {
  const lo = x0 + 1.05, hi = x1 - 1.05;
  if (hi < lo) return [];
  if (door != null) return [door - 1.75, door + 1.75, door - 4.3, door + 4.3].filter(x => x >= lo && x <= hi);
  const n = Math.max(1, Math.floor((x1 - x0) / 2.8));
  return Array.from({ length: n }, (_, i) => x0 + (i + 0.5) * (x1 - x0) / n).filter(x => x >= lo && x <= hi);
}

// Pitched roof of two slabs plus the gable triangles (which take the wall color).
// along: direction of the ridge ('x' or 'z'); len: ridge length; span: width across it.
export function pitchedRoof(g, cx, cz, along, len, span, baseY, rise, color, gableColor, proxy) {
  const ov = 0.5, t = 0.18, half = span / 2, a = Math.atan2(rise, half);
  const s = Math.hypot(half, rise) + ov;
  const keep = (m) => { proxy.push(placedGeo(m)); return m; };
  for (const side of [-1, 1]) {
    const off = side * (half / 2 + ov / 2 * Math.cos(a)), y = baseY + rise / 2 - ov / 2 * Math.sin(a) + t / 2;
    const slab = along === 'x'
      ? add(g, box(len + 0.6, t, s), color, cx, y, cz + off)
      : add(g, box(s, t, len + 0.6), color, cx + off, y, cz);
    if (along === 'x') slab.rotation.x = side * a; else slab.rotation.z = -side * a;
    slab.material = mat(color, 0, 'roof');
    keep(slab);
  }
  const gable = prismGeo(span, rise, len);
  if (along === 'x') gable.rotateY(Math.PI / 2);
  keep(add(g, gable, gableColor, cx, baseY, cz));
  add(g, along === 'x' ? box(len + 0.7, 0.2, 0.2) : box(0.2, 0.2, len + 0.7), BEAM, cx, baseY + rise + 0.12, cz); // ridge
}

function chimneyAt(g, x, z, fromY, topY, size = 0.8) {
  add(g, box(size, topY - fromY, size), STONE, x, (fromY + topY) / 2, z);
  add(g, box(size + 0.15, 0.15, size + 0.15), STONE, x, topY - 0.05, z);
  CHIMNEYS.push(toWorld(g, new Vec3(x, topY + 0.2, z)));
}

export function buildHome(x, z, facing, P, look) {
  const g = group();
  g.position.set(x, 0, z);
  g.rotation.y = Math.atan2(facing[0], facing[1]);

  const proxy = [];
  const solid = (geo, color, px, py, pz, collide = true) => {
    const m = add(g, geo, color, px, py, pz);
    if (collide) addCollider(m, true);
    proxy.push(geo.clone().translate(px, py, pz));
    return m;
  };
  const posts = (x0, x1, z0, z1, y0, y1) => {
    for (const px of [x0, x1]) for (const pz of [z0, z1]) add(g, box(0.3, y1 - y0, 0.3), BEAM, px, (y0 + y1) / 2, pz);
  };
  const band = (w, d, cx, cz, y) => add(g, box(w + 0.1, 0.24, d + 0.1), BEAM, cx, y, cz);
  const { D, W, J, h1, H, mx0, mx1, wing, lean, doorX } = P;
  const mcx = (mx0 + mx1) / 2, fz = D / 2, shutter = look.shutter;

  // --- main block: ground floor, then the upper floor jutting over the front ---
  solid(box(W, h1, D), look.wall, mcx, h1 / 2, 0);
  posts(mx0, mx1, -fz, fz, 0, h1);
  band(W, D, mcx, 0, h1 - 0.12);
  if (P.storeys === 2) {
    solid(box(W, H - h1, D + J), look.upper, mcx, (h1 + H) / 2, J / 2, false);
    posts(mx0, mx1, -fz, fz + J, h1, H);
    band(W, D + J, mcx, J / 2, H - 0.12);
    for (let bx = mx0 + 0.4; bx < mx1; bx += (W - 0.8) / Math.max(1, Math.round(W / 2.2))) { // jetty brackets
      add(g, box(0.16, 0.16, 0.75), BEAM, bx, h1 - 0.3, fz + 0.15).rotation.x = 0.7;
    }
  }
  // the timber frame shows where the inside walls are
  for (const o of P.rooms) {
    if (o.block !== 'main' || o.x0 < mx0 + 0.1) continue;
    const [y0, y1, zf] = o.floor ? [h1, H, fz + J] : [0, h1, fz];
    add(g, box(0.22, y1 - y0, 0.1), BEAM, o.x0, (y0 + y1) / 2, zf + 0.03);
    add(g, box(0.22, y1 - y0, 0.1), BEAM, o.x0, (y0 + y1) / 2, -fz - 0.03);
  }

  // roof: the ridge runs along the longer side
  const along = W >= D + J ? 'x' : 'z';
  const span = along === 'x' ? D + J : W, rise = span * 0.42;
  pitchedRoof(g, mcx, J / 2, along, along === 'x' ? W : D + J, span, H, rise, look.roof, P.storeys === 2 ? look.upper : look.wall, proxy);

  // the hearth's chimney rises from the hall
  const hx = (P.hall.x0 + P.hall.x1) / 2;
  if (along === 'x') chimneyAt(g, hx, J / 2 - span * 0.18, H - 0.5, H + rise * 0.64 + 1.2);
  else {
    const cx = clampN(hx, mcx - W * 0.3, mcx + W * 0.3);
    chimneyAt(g, cx, -D * 0.2, H - 0.5, H + rise * (1 - Math.abs(cx - mcx) / (W / 2)) + 1.2);
  }

  // doors
  add(g, box(1.6, 2.6, 0.1), BEAM, doorX, 1.3, fz + 0.03);
  add(g, box(1.3, 2.4, 0.12), DOOR, doorX, 1.2, fz + 0.05);
  add(g, box(1.7, 0.12, 0.7), STONE, doorX, 0.06, fz + 0.4); // doorstep
  if (P.storeys === 1) add(g, box(2.0, 0.1, 0.9), BEAM, doorX, 2.85, fz + 0.4).rotation.x = 0.25; // little hood
  if (!P.backDoor.shed) add(g, box(1.1, 2.1, 0.12), DOOR, doorX, 1.05, -fz - 0.05);

  // windows: each room gets its own, front and back; gable ends get some too
  const yUp = h1 + (H - h1) * 0.5, covered = (wx) => lean && wx > lean.x0 - 0.7 && wx < lean.x1 + 0.7;
  P.frontWindows = [];
  for (const o of P.rooms.filter(o => o.block === 'main')) {
    const ground = o.floor === 0, y = ground ? 1.6 : yUp, w = ground ? 1 : 0.9;
    for (const wx of windowSpots(o.x0, o.x1, o === P.hall ? doorX : null)) {
      homeWindow(g, wx, y, ground ? fz : fz + J, 0, shutter, w);
      if (ground) P.frontWindows.push(wx);
    }
    if (o.kind === 'pantry') continue; // pantries stay dark and cool
    for (const wx of windowSpots(o.x0, o.x1, o === P.hall && !P.backDoor.shed ? doorX : null)) {
      if (!ground || !covered(wx)) homeWindow(g, wx, y, -fz, Math.PI, shutter, w);
    }
  }
  for (const sx of [-1, 1]) {
    const ex = sx < 0 ? mx0 : mx1;
    for (const wz of [-D / 4, D / 4]) {
      if (wing && wing.side === sx && wz > wing.z0 - 0.9) continue; // the wing covers this side
      homeWindow(g, ex, 1.6, wz, sx * Math.PI / 2, shutter);
      if (P.storeys === 2) homeWindow(g, ex, yUp, wz, sx * Math.PI / 2, shutter, 0.9);
    }
  }

  // --- trade wing: gable to the street, shop window with a counter and an awning ---
  if (wing) {
    const ww = wing.x1 - wing.x0, wd = wing.z1 - wing.z0, wcx = (wing.x0 + wing.x1) / 2, wcz = (wing.z0 + wing.z1) / 2, wh = wing.h;
    const s = wing.side, wz = wing.z1;
    solid(box(ww, wh, wd), look.wall, wcx, wh / 2, wcz);
    posts(wing.x0, wing.x1, wing.z0, wing.z1, 0, wh);
    band(ww, wd, wcx, wcz, wh - 0.12);
    pitchedRoof(g, wcx, wcz, 'z', wd, ww, wh, ww * 0.5, look.roof, look.wall, proxy);
    const dx = wcx - s * (ww / 2 - 1.0), sx = wcx + s * (ww / 2 - 1.25);
    add(g, box(1.3, 2.5, 0.1), BEAM, dx, 1.25, wz + 0.03);
    add(g, box(1.05, 2.3, 0.12), DOOR, dx, 1.15, wz + 0.05);
    add(g, box(1.4, 1.0, 0.06), GLASS, sx, 1.65, wz + 0.03);
    add(g, box(1.6, 0.1, 0.55), WOOD, sx, 1.08, wz + 0.3);                          // counter
    add(g, box(1.8, 0.08, 0.95), shutter, sx, 2.4, wz + 0.42).rotation.x = 0.35;    // awning
    const goods = SHOP_GOODS[wing.trade];
    for (let i = 0; i < 4; i++) {
      const [geo, color] = goods();
      add(g, geo, color, sx - 0.55 + i * 0.37, 1.13 + geo.size().y / 2, wz + 0.3);
    }
    homeWindow(g, s < 0 ? wing.x0 : wing.x1, 1.6, wcz, s * Math.PI / 2, shutter); // on its outer side
    if (wing.fire) chimneyAt(g, wcx, wing.z0 + 0.8, wh - 0.3, wh + ww * 0.5 * 0.6 + 1.4, 0.7); // kiln
  }

  // --- lean-to: low shed roof sloping away from the house ---
  if (lean) {
    const lw = lean.x1 - lean.x0, ld = lean.z1 - lean.z0, lcx = (lean.x0 + lean.x1) / 2, lcz = (lean.z0 + lean.z1) / 2;
    const hi = h1 - 0.25, lo = 2.3, color = lean.shed ? SHED_PLANKS : look.wall;
    solid(box(lw, lo, ld), color, lcx, lo / 2, lcz);
    // the triangle between the low wall top and the roof
    const wedgeGeo = extrude([[-ld / 2, 0], [ld / 2, 0], [ld / 2, hi - lo]], lw).translate(0, 0, -lw / 2).rotateY(-Math.PI / 2);
    solid(wedgeGeo, color, lcx, lo, lcz, false);
    posts(lean.x0, lean.x1, lean.z0, lean.z0, 0, lo);
    const a = Math.atan2(hi - lo, ld), len = Math.hypot(ld, hi - lo) + 0.5;
    const roofM = add(g, box(lw + 0.4, 0.16, len), look.roof, lcx, (hi + lo) / 2 - 0.25 * Math.sin(a) + 0.1, lcz - 0.25 * Math.cos(a));
    roofM.rotation.x = -a;
    roofM.material = mat(look.roof, 0, 'roof');
    proxy.push(placedGeo(roofM));
    const doorW = lean.shed ? 1.8 : 1.1;
    add(g, box(doorW + 0.2, 2.1, 0.1), BEAM, P.backDoor.x, 1.05, lean.z0 - 0.03);
    add(g, box(doorW, 1.95, 0.12), DOOR, P.backDoor.x, 0.98, lean.z0 - 0.05);
    if (lean.fire) chimneyAt(g, lean.x1 - 0.6, lcz, lo, hi + 1.4, 0.5);
  }

  proxyMesh(g, proxy); // the camera's stand-in for all of the above
  return g;
}
