// How high the ground is under one wheel. The city is drawn flat, with a painted kerb, a ploughed
// snow bank and the railway standing on it, so those are what a wheel can feel.
import { SZ } from './season.js';
import { hash } from './world.js';

const CELL = 200, REACH = 22;
const smooth = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
const bump = t => Math.abs(t) >= 1 ? 0 : (1 - t * t) * (1 - t * t);
// value noise: the same everywhere for everyone, so a friend's car feels the same road
const noise = (x, z) => {
  const i = Math.floor(x), j = Math.floor(z), u = smooth(x - i), w = smooth(z - j);
  return (hash(i, j, 3) * (1 - u) + hash(i + 1, j, 3) * u) * (1 - w) + (hash(i, j + 1, 3) * (1 - u) + hash(i + 1, j + 1, 3) * u) * w - .5;
};
const vn = (seed, t, k) => { const i = Math.floor(t), u = smooth(t - i); return hash(seed, i, k) * (1 - u) + hash(seed, i + 1, k) * u; };
// the cross section of a snow bank (world.js draws the same one)
const AT = [-.74, -.58, -.40, -.22, -.04, .14, .32, .50, .72], TALL = [0, .30, .72, .80, 1, .84, .60, .34, 0];

// The few road and rail pieces near one car, picked up again only after it has moved on.
export class Near {
  constructor() { this.x = this.z = 1e9; this.roads = []; this.rails = []; }
  look(G, x, z) {
    if (Math.abs(x - this.x) < 8 && Math.abs(z - this.z) < 8) return;
    this.x = x; this.z = z; this.roads.length = this.rails.length = 0;
    const R = G.roads, C = R.C, seen = this.seen ||= new Set(); seen.clear();
    for (let i = Math.floor((x - REACH) / C); i <= Math.floor((x + REACH) / C); i++) for (let j = Math.floor((z - REACH) / C); j <= Math.floor((z + REACH) / C); j++) for (const [e, k] of R.g.get(i + ',' + j) || []) {
      const x0 = e.p[k * 2 - 2], z0 = e.p[k * 2 - 1], x1 = e.p[k * 2], z1 = e.p[k * 2 + 1], m = REACH + e.w / 2;
      if (Math.max(x0, x1) < x - m || Math.min(x0, x1) > x + m || Math.max(z0, z1) < z - m || Math.min(z0, z1) > z + m) continue;
      const id = e.id * 512 + k; if (seen.has(id)) continue; seen.add(id); this.roads.push(e, k);
    }
    const T = G.rail;
    if (T?.grid) for (let i = Math.floor((x - REACH) / CELL); i <= Math.floor((x + REACH) / CELL); i++) for (let j = Math.floor((z - REACH) / CELL); j <= Math.floor((z + REACH) / CELL); j++) for (const [L, s] of T.grid.get(i + ',' + j) || []) {
      const c = L.cum, p = L.p; for (let k = 1; k < c.length; k++) if (c[k] >= s && c[k - 1] <= s + 4 && !seen.has(p.length * 1e6 + k)) { seen.add(p.length * 1e6 + k); this.rails.push(p[k * 2 - 2], p[k * 2 - 1], p[k * 2], p[k * 2 + 1], c[k - 1]); }
    }
  }
  height(G, x, z) {
    let edge = 99, E = null, ES = 0, side = 1;
    const r = this.roads;
    for (let n = 0; n < r.length; n += 2) {
      const e = r[n], k = r[n + 1], p = e.p, x0 = p[k * 2 - 2], z0 = p[k * 2 - 1], dx = p[k * 2] - x0, dz = p[k * 2 + 1] - z0, l = dx * dx + dz * dz || 1;
      let t = ((x - x0) * dx + (z - z0) * dz) / l; t = t < 0 ? 0 : t > 1 ? 1 : t;
      const d = Math.hypot(x - x0 - dx * t, z - z0 - dz * t) - e.w / 2;
      if (d < edge) { edge = d; E = e; ES = e.cum[k - 1] + Math.sqrt(l) * t; side = (z - z0) * dx - (x - x0) * dz > 0 ? 1 : -1; }
    }
    const snow = SZ.sno.value;
    let h = 0;
    // frost heave and patched tarmac on the road; frozen ruts and tufts off it
    if (edge < 0) h = noise(x * .21, z * .21) * .016 + noise(x * .9, z * .9) * .006;
    else h = smooth(edge / .6) * (noise(x * 1.1, z * 1.1) * .03 + noise(x * .28, z * .28) * .035);
    if (E && E.c <= 3 && edge < 1.4) {
      const M = G.M, len = E.len, clear = Math.min(ES - (M.nr[E.a] || 0), len - (M.nr[E.b] || 0) - ES);
      // the concrete kerb stone, dropped at junctions
      if (edge > -.3 && edge < .24 && !E.rural) h += .085 * bump((edge + .03) / .25) * smooth((clear - .1) / .6);
      // the ploughed ridge: soft, so the wheel only climbs part of it
      if (snow > .7 && edge > -.45 && clear > 6) {
        const s = Math.floor(ES / 4) * 4, f = (ES - s) / 4, seed = E.id * 1.7 + side, high = q => { const d = hash(seed, q / 4); return d < .22 ? 0 : .085 + .2 * d; };
        const tall = high(s) * (1 - f) + high(s + 4) * f;
        if (tall) {
          const width = .8 + vn(seed, ES / 2.6, 2) * .55, off = (edge - .38 - (vn(seed, ES / 5, 3) - .5) * .28) / width;
          if (off > AT[0] && off < AT[8]) {
            let i = 1; while (AT[i] < off) i++;
            const y = TALL[i - 1] + (TALL[i] - TALL[i - 1]) * (off - AT[i - 1]) / (AT[i] - AT[i - 1]);
            h += Math.min(.16, Math.max(0, tall * y * (.3 + 1.5 * vn(seed, ES / 1.7, 4)) * 1.15 - .05) * .45) * (snow > .995 ? 1 : (snow - .7) / .3 * .9);
          }
        }
      }
    }
    // the railway: ballast, sleepers and the two rails; on a level crossing, the slabs with their grooves
    const t = this.rails;
    for (let n = 0; n < t.length; n += 5) {
      const x0 = t[n], z0 = t[n + 1], dx = t[n + 2] - x0, dz = t[n + 3] - z0, l = Math.hypot(dx, dz) || 1, s = ((x - x0) * dx + (z - z0) * dz) / l;
      if (s < -.05 || s > l + .05) continue;
      const u = Math.abs((x - x0) * dz - (z - z0) * dx) / l; if (u > 2.4) continue;
      const rail = .07 * bump((u - .72) / .13);
      let y;
      if (G.rail.onRoad(x, z)) y = (u < .64 || Math.abs(u - 1.13) < .31 ? .16 : u < 2.35 ? .11 : 0) - .05 * bump((u - .66) / .07) + rail * .3;
      else y = (u < 1.55 ? .09 : u < 2.3 ? .09 * (2.3 - u) / .75 : 0) + rail + (u < 1.3 ? .065 * bump((((t[n + 4] + s) / .65 % 1) - .5) / .3) : 0);
      if (y > h) h = y;
      break;
    }
    return h;
  }
}
