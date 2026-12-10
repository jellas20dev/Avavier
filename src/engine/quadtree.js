// ============================================================
//  QUADTREE — a tree of squares over the ground (x, z), for finding things
//  near a point, along a line or inside the camera's view without looking
//  at all of them. Each item has a box { minX, minZ, maxX, maxZ } (and may
//  have minY / maxY). An item lives in the smallest square that holds all of
//  it, so big things stay near the top and small ones sink to the leaves.
// ============================================================
const MAX_ITEMS = 8, MAX_DEPTH = 8;

class Node {
  constructor(minX, minZ, maxX, maxZ, depth) {
    this.minX = minX; this.minZ = minZ; this.maxX = maxX; this.maxZ = maxZ;
    this.minY = Infinity; this.maxY = -Infinity;   // height of everything below (for the view test)
    this.depth = depth;
    this.items = [];
    this.kids = null;
  }
}

export class QuadTree {
  // bounds: { minX, minZ, maxX, maxZ } covering everything that will be added
  constructor(bounds) {
    const size = Math.max(bounds.maxX - bounds.minX, bounds.maxZ - bounds.minZ, 1);
    this.root = new Node(bounds.minX, bounds.minZ, bounds.minX + size, bounds.minZ + size, 0);
    this.size = 0;
  }
  // item.box is read now; if the item moves, remove it and insert it again
  insert(item) {
    const b = item.box;
    let n = this.root;
    for (;;) {
      n.minY = Math.min(n.minY, b.minY ?? 0);
      n.maxY = Math.max(n.maxY, b.maxY ?? 0);
      if (!n.kids && n.items.length >= MAX_ITEMS && n.depth < MAX_DEPTH) this.split(n);
      const k = n.kids && this.kidFor(n, b);
      if (!k) break;
      n = k;
    }
    n.items.push(item);
    this.size++;
  }
  split(n) {
    const mx = (n.minX + n.maxX) / 2, mz = (n.minZ + n.maxZ) / 2, d = n.depth + 1;
    n.kids = [
      new Node(n.minX, n.minZ, mx, mz, d), new Node(mx, n.minZ, n.maxX, mz, d),
      new Node(n.minX, mz, mx, n.maxZ, d), new Node(mx, mz, n.maxX, n.maxZ, d),
    ];
    const old = n.items;
    n.items = [];
    for (const it of old) {
      const k = this.kidFor(n, it.box);
      if (k) {
        k.items.push(it);
        k.minY = Math.min(k.minY, it.box.minY ?? 0);
        k.maxY = Math.max(k.maxY, it.box.maxY ?? 0);
      } else n.items.push(it);
    }
  }
  // the child square that holds the whole box, if any
  kidFor(n, b) {
    const mx = (n.minX + n.maxX) / 2, mz = (n.minZ + n.maxZ) / 2;
    const col = b.maxX <= mx ? 0 : b.minX >= mx ? 1 : -1;
    const row = b.maxZ <= mz ? 0 : b.minZ >= mz ? 1 : -1;
    return col < 0 || row < 0 ? null : n.kids[row * 2 + col];
  }

  // Everything whose box overlaps the rectangle
  queryRect(minX, minZ, maxX, maxZ, out = []) {
    const walk = (n) => {
      if (n.maxX < minX || n.minX > maxX || n.maxZ < minZ || n.minZ > maxZ) return;
      for (const it of n.items) {
        const b = it.box;
        if (b.maxX >= minX && b.minX <= maxX && b.maxZ >= minZ && b.minZ <= maxZ) out.push(it);
      }
      if (n.kids) for (const k of n.kids) walk(k);
    };
    walk(this.root);
    return out;
  }
  // Squares are tested with `test(box)`, which answers 0 (outside: skip it
  // and all below), 1 (partly inside: look closer) or 2 (all inside: take
  // everything below without testing again). Items are tested the same way.
  query(test, out = []) {
    const all = (n) => { for (const it of n.items) out.push(it); if (n.kids) for (const k of n.kids) all(k); };
    const walk = (n) => {
      const r = test(n);
      if (r === 0) return;
      if (r === 2) { all(n); return; }
      for (const it of n.items) if (test(it.box) > 0) out.push(it);
      if (n.kids) for (const k of n.kids) walk(k);
    };
    walk(this.root);
    return out;
  }
}
