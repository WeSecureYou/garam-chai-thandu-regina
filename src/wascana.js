// The grounds of the Legislative Building and the shore of Wascana Lake, as open photographs show them (sources in
// studio/BUILDINGS.md): a thick belt of trees along the water in front of the building, open lawns before its wings, a
// formal garden with nothing tall on the middle line, rows of trees on both sides of it and two old spruces at the steps.
import { hash, pip, TILE } from './world.js';

const MID = -206; // the middle line of the building, metres east of the origin; its front is at z 1688
const inR = (x, z, a, b, c, d) => x > a && x < c && z > b && z < d;
// no tree of the random park planting here
export const bare = (x, z) => inR(x, z, MID - 122, 1425, MID + 122, 1716);

// how thick the wood on the shore is, by place, and how tall. In front of the building the trees are low and rounded, so both
// wings stand clear of them from across the water; past its ends they are old and tall
const low = (x, z) => x > MID - 118 && z > 1400 && (x < MID + 118 && z < 1716 || x < 140 && z < 1650); // to the east it reaches further: people look from the north-east too
const thick = (x, z) => low(x, z) ? .34 : x < 60 && z > 1430 && z < 2150 ? .86 : z < 1260 ? 0 : .42; // none on the north shore: that is where people stand and look
let plan = null;
function draw(M) {
  plan = new Map(); const put = (id, x, z, s) => { const k = Math.floor(x / TILE) + ',' + Math.floor(z / TILE); (plan.get(k) || plan.set(k, []).get(k)).push({ id, x, z, ry: hash(x, z, 3) * 6.28, s }); };
  for (const s of [-1, 1]) {
    put('spruce', MID + s * 25, 1703, 1.5);
    for (let z = 1476; z < 1622; z += 9) for (const d of [43, 54]) { const h = hash(MID + s * d, z, 7); if (h < .9) put('elm', MID + s * (d + h * 3), z + h * 4, .34 + h * .14); }
    for (let z = 1500; z < 1640; z += 17) for (const d of [68, 84, 101]) { const h = hash(MID + s * d, z, 8), h2 = hash(z, MID + s * d, 8); if (h < .5) put(h < .06 ? 'spruce' : 'elm', MID + s * (d + h2 * 12), z + h * 20, .3 + h2 * .24); }
  }
  const lake = M.areas.filter(a => a.k === 'w' && M.names[a.n] === 'Wascana Lake').sort((a, b) => b.p.length - a.p.length)[0]; if (!lake) return;
  const p = lake.p, n = p.length / 2; let left = 0;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, ax = p[i * 2], az = p[i * 2 + 1], dx = p[j * 2] - ax, dz = p[j * 2 + 1] - az, l = Math.hypot(dx, dz); if (l < .1) continue;
    for (; left < l; left += 4.6) {
      const x = ax + dx * left / l, z = az + dz * left / l, side = pip(x + dz / l * 2, z - dx / l * 2, p) ? -1 : 1;
      for (const row of [5, 11, 18]) {
        const h = hash(x, z, row), h2 = hash(z, x, row); if (h > thick(x, z) * (row === 5 ? .75 : 1)) continue;
        const o = row + h2 * 5, X = x + dz / l * side * o + (h2 - .5) * 3, Z = z - dx / l * side * o + (h - .5) * 3; if (pip(X, Z, p) || bare(X, Z)) continue;
        const h3 = hash(X, Z, 12), q = low(X, Z); put(h2 < (q ? .03 : .12) ? 'spruce' : 'elm', X, Z, q ? .2 + h3 * .2 : .5 + h3 * h3 * .85);
      }
    }
    left -= l;
  }
}
export const grove = (M, k) => { if (!plan) draw(M); return plan.get(k) || []; };
