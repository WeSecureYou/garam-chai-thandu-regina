// Posts and parked cars share the same 8 m squares. Keep neighbourhood lookups
// numeric even on the negative side of town (65536 rows span over 500 km).
export const cellKey = (i, j) => i * 65536 + j;
export const streetKey = (x, z) => cellKey(Math.floor(x / 8), Math.floor(z / 8));

// Stalls, venues and doors append clearance circles as the city loads. Keep the
// original list for the city worker, indexing only additions since the last query.
const indices = new WeakMap();
export function inZone(zones, x, z, r) {
  let grid = indices.get(zones);
  if (!grid || grid.count > zones.length) {
    grid = { count: 0, cells: new Map() };
    indices.set(zones, grid);
  }
  const cells = grid.cells;
  while (grid.count < zones.length) {
    const q = zones[grid.count++], [cx, cz, radius] = q;
    for (let i = Math.floor((cx - radius) / 64); i <= Math.floor((cx + radius) / 64); i++) {
      for (let j = Math.floor((cz - radius) / 64); j <= Math.floor((cz + radius) / 64); j++) {
        const key = cellKey(i, j);
        let list = cells.get(key);
        if (!list) cells.set(key, list = []);
        list.push(q);
      }
    }
  }
  for (let i = Math.floor((x - r) / 64); i <= Math.floor((x + r) / 64); i++) {
    for (let j = Math.floor((z - r) / 64); j <= Math.floor((z + r) / 64); j++) {
      const list = cells.get(cellKey(i, j));
      if (list) for (const q of list) if (Math.hypot(q[0] - x, q[1] - z) < q[2] + r) return true;
    }
  }
  return false;
}
