// Where roadside props stand. Nothing on a road, in a doorway zone, in a wall or on top of another thing;
// groups at slight angles with irregular gaps, never a repeated row.
import { cellKey, inZone } from './streetgrid.js';
import { hash, sampleEdge, pip, paved, TILE } from './world.js';
import { onTrack, inVenue } from './track.js';
import { AIRFIELD } from './plane.js';
import { isExpressway } from './actors.js';

// one per square. claim: something else already stands here. put: place if the ground is free.
export function placer(G, list, posts, inCar) {
  const taken = new Map(), C = 4, key = (i, j) => i * 65536 + j;
  const claim = (x, z, r) => { const k = key(Math.floor(x / C), Math.floor(z / C)); let a = taken.get(k); if (!a) taken.set(k, a = []); a.push(x, z, r); };
  const used = (x, z, r) => {
    const i0 = Math.floor(x / C), j0 = Math.floor(z / C);
    for (let i = i0 - 1; i <= i0 + 1; i++) for (let j = j0 - 1; j <= j0 + 1; j++) { const a = taken.get(key(i, j)); if (a) for (let n = 0; n < a.length; n += 3) if (Math.hypot(a[n] - x, a[n + 1] - z) < a[n + 2] + r) return true; }
    // trees, lamps and poles that are already there
    const P = G.props?.posts, pi = Math.floor(x / 8), pj = Math.floor(z / 8);
    if (P) for (let i = pi - 1; i <= pi + 1; i++) for (let j = pj - 1; j <= pj + 1; j++) {
      const nearby = P.get(cellKey(i, j));
      if (nearby) for (const q of nearby) if (Math.hypot(q[0] - x, q[1] - z) < q[2] + r) return true;
    }
    return false;
  };
  // road: how far the thing's edge stays off any road
  const clear = (x, z, r, road = .25) => {
    if (AIRFIELD(x, z) || inVenue(x, z) || onTrack(x, z, r + 1) || used(x, z, r) || G.onIce(x, z)) return false;
    // doorways and stalls keep their room; a parked car only keeps its own outline
    if (inCar?.(x, z, r * .5) || inZone(G.zones, x, z, r)) return false;
    if (G.walls.inside(G.M, x, z) || G.walls.push({ x, z }, r * .9)) return false;
    const n = G.roads.near(x, z, null);
    return !n || n.d > n.e.w / 2 + r + road;
  };
  // hit: how wide the thing is to walk or drive into (0: it is light, or out of the way)
  // r: half the depth. len: how much further it reaches to each side, so long things can stand close to a wall
  const put = (id, x, z, ry, r, { hit = 0, road, y, sx, free, len = 0 } = {}) => {
    const ux = Math.cos(ry), uz = -Math.sin(ry), ends = len > .05 ? [0, -len, len] : [0];
    if (!free && !ends.every(u => clear(x + ux * u, z + uz * u, r, road))) return false;
    list.push({ id, x, z, ry, y, sx });
    if (r > .15 && !free) for (const u of ends) claim(x + ux * u, z + uz * u, r);
    if (hit) { const q = G.props?.post?.(x, z, hit); if (q) posts.push(q); }
    return true;
  };
  // a collision made by hand: handed back when the square is forgotten
  const post = q => { if (q) posts.push(q); };
  return { claim, clear, put, post };
}

const SHOP = k => k === 2 || k === 3 || k === 4 || k === 6;
// wares set out against a shop wall: [kind, half depth, half width]
const WARES = { flowers: [.34, .75], firewood: [.3, .72], produce: [.35, .75], saltBags: [.5, .62], clothes: [.3, .8], jugs: [.3, .52] };
const LONE = [['vending', .42, .5], ['bikeStand', .3, .8], ['crates', .22, .5], ['boxes', .32, .65], ['iceBox', .42, .84], ['guard', .14, .14]];

export function* roadside(G, { x0, z0, d, AR, place }) {
  const { put, clear } = place, q = {}; let step = 0;
  const parks = AR.filter(a => a.k === 'p');
  const near = G.M.blds.filter(b => b.x > x0 - 70 && b.x < x0 + TILE + 70 && b.z > z0 - 70 && b.z < z0 + TILE + 70);
  const grid = new Map(), GC = 24, gk = (i, j) => i * 65536 + j;
  for (const b of near) for (let i = Math.floor((b.x - b.r) / GC); i <= Math.floor((b.x + b.r) / GC); i++) for (let j = Math.floor((b.z - b.r) / GC); j <= Math.floor((b.z + b.r) / GC); j++) { const k = gk(i, j); (grid.get(k) || grid.set(k, []).get(k)).push(b); }
  // what a stretch of street fronts onto
  const front = (x, z) => { let best = null, bd = 6; for (const b of grid.get(gk(Math.floor(x / GC), Math.floor(z / GC))) || []) { const dist = Math.hypot(b.x - x, b.z - z) - b.r; if (dist < bd && b.k !== 1) { bd = dist; best = b; } } return best ? (SHOP(best.k) ? 'shop' : best.k === 5 ? 'works' : 'house') : paved(x, z) ? 'shop' : 'open'; };
  yield;

  // ---- along the sidewalks
  if (d) for (const [e, s] of d.e) {
    if (++step % 6 === 0) yield;
    if (e.c > 3 || isExpressway(G.M, e)) continue;
    const i = Math.round(s / 4), r0 = (G.M.nr[e.a] || 3) + 3, r1 = (G.M.nr[e.b] || 3) + 3, hw = e.w / 2;
    if (s < r0 || s > e.len - r1) continue;
    sampleEdge(e, s, q);
    for (const sd of [-1, 1]) {
      const nx = -q.dz * sd, nz = q.dx * sd, faceRoad = Math.atan2(-nx, -nz), along = Math.atan2(q.dx, q.dz);
      const at = (o, a = 0) => [q.x + nx * (hw + o) + q.dx * a, q.z + nz * (hw + o) + q.dz * a];
      const h = hash(e.id * 4.3 + sd, i, 21), h2 = hash(i, e.id * 2.1 + sd, 22), h3 = hash(e.id * 9.7 + sd, i, 23);
      // the edge of a park near the middle of town is furnished like a street
      const [px, pz] = at(7), park = Math.hypot(px, pz) < 900 && parks.some(a => pip(px, pz, a.p));
      const zone = park ? 'park' : front(...at(8));
      if (zone === 'open') continue;
      const busy = zone !== 'house';
      // what gathers along a kerb: sand in winter, leaves the rest of the year, and litter outside shops
      if (h < (busy ? .5 : .28)) { const o = .55 + h2 * .5, ry = along + Math.PI / 2 + (h3 - .5) * .25; put(h3 < .5 ? 'grit' : 'grit2', ...at(o, h2 * 2), ry, .1, { road: 0 }); put(h3 < .5 ? 'leaves' : 'leaves2', ...at(o - .12, h2 * 2), ry, .1, { road: 0 }); }
      if (h3 < (busy ? .2 : .035)) put(h2 < .5 ? 'litterA' : 'litterB', ...at(.6 + h * 3, h2 * 3 - 1.5), h2 * 6.28, .1, { road: .1 });
      if (!busy) continue;
      if (park) {
        if (i % 4 === 0 && h < .8) { put('bench', ...at(3.3, h2), faceRoad + (h - .4) * .12, .4, { len: .5, hit: .6 }); if (h < .5) put('dbin', ...at(3.2, 1.7), faceRoad, .34, { hit: .3 }); }
        else if (i % 8 === 2) put(h < .5 ? 'bikeStand' : 'bikeLean', ...at(.85, h2), faceRoad + (h - .5) * .15, .25, { len: .6 });
        else if (i % 8 === 6 && h < .7) put(h < .35 ? 'planter' : 'planter2', ...at(3.2, h2), h * 6, .4, { hit: .3 });
        if (i % 6 === 1 && h2 < .65) { const o = 6 + h * 9; if (put('picnic', ...at(o, h3 * 3), h3 * 6.28, .85, { hit: .8 }) && h3 < .5) put('dbin', ...at(o + 1.5, h3 * 3 + 1), h * 6, .34, { hit: .3 }); }
        if (i % 11 === 7) put('posterPost', ...at(3.1, h2), h * 6, .26, { hit: .14 });
        // what people leave in a park in winter
        if (i % 5 === 3 && h3 < .5) put(h < .5 ? 'snowman' : 'sled', ...at(4.5 + h2 * 9, h * 4), faceRoad + (h - .5), .5);
        continue;
      }
      // a stretch of works on the odd block: cones along the kerb, a barrier at each end
      const work = hash(e.id, sd, 91);
      if (work < .075 && e.len > 46 && e.c >= 2) {
        const i0 = Math.round((r0 + 6 + hash(sd, e.id, 92) * (e.len - r0 - r1 - 24)) / 4), k = i - i0;
        if (k >= 0 && k < 4) {
          for (const a of [0, 2]) put('cone', ...at(.75 + hash(i, a) * .2, a), h * 6, .2, { road: .1 });
          if (k === 0 || k === 3) { put('barricade', ...at(1.45, k ? 1.4 : -1), along + (h - .5) * .3, .3, { len: .5, hit: .5 }); put('barrel', ...at(.95, k ? 2.6 : -2), h * 6, .42, { hit: .36 }); }
          else put('meshPanel', ...at(1.6, 0), faceRoad + (h - .5) * .08, .2, { len: .9, hit: .35 });
          if (k === 0) put('closedSign', ...at(1.6, -2.4), along + Math.PI + (h - .5) * .3, .45, { hit: .3 });
          continue;
        }
      }
      // kerb furniture the older pass does not set out. Parked cars stand at even marks: these are slim.
      if (i % 12 === 2 && e.c <= 3) put('paystation', ...at(.85, 1.6), faceRoad, .3, { hit: .24 });
      else if (i % 14 === 9 && h < .7) put('posterPost', ...at(.8, 1.2), h * 6, .26, { hit: .14 });
      else if (i % 9 === 4 && h < .55) { const a = 1.9, ry = faceRoad + (h2 - .5) * .2; if (put('trash', ...at(.9, a), ry, .36, { hit: .3 })) put('recycle', ...at(.92, a + .8), ry + (h - .3) * .4, .36, { hit: .3 }); }
      else if (i % 7 === 5 && h < .6) put(h2 < .6 ? 'bikeLean' : 'bikeStand', ...at(.85, 1.7), faceRoad + (h - .3) * .2, .25, { len: .6 });

      // against the shop fronts, in the gaps between what the older pass set there (hence the half step)
      if (i % 2) continue;
      const wall = G.walls.ray(q.x + q.dx * 2, q.z + q.dz * 2, nx, nz, hw + 11);
      if (wall > hw + 10.5 || !G.walls.inside(G.M, q.x + q.dx * 2 + nx * (wall + .6), q.z + q.dz * 2 + nz * (wall + .6))) continue;
      const o = wall - hw, on = (id, depth, hwid, hit) => put(id, ...at(o - depth - .07, 2), faceRoad, depth * .9, { len: hwid - depth, hit, road: .2 });
      if (o < 2.6) { if (h2 < .35) put(h2 < .17 ? 'posterWall' : 'posterWall2', ...at(o - .01, 2), faceRoad, .6, { free: true }); continue; }
      if (h2 < .2) put(h2 < .1 ? 'posterWall' : 'posterWall2', ...at(o - .01, 2), faceRoad, .6, { free: true });
      else if (h2 < .62) {
        // the season's wares: one for snow and one for bare ground share the spot
        const g = Math.floor(h3 * 3), winter = ['firewood', 'saltBags', 'jugs'][g], summer = ['flowers', 'produce', 'clothes'][g];
        const [wd, ww] = WARES[winter], [sd2] = WARES[summer];
        if (on(winter, wd, ww, ww * .7)) put(summer, ...at(o - sd2 - .07, 2), faceRoad, .3, { free: true });
      } else if (h2 < .86) { const L = LONE[Math.floor(h3 * LONE.length)]; on(L[0], L[1], L[2], L[2] * .7); }
    }
  }

  // ---- behind and beside shops, flats, offices and warehouses
  for (const b of near) {
    if (b.k === 0 || b.k === 1 || b.x < x0 || b.x >= x0 + TILE || b.z < z0 || b.z >= z0 + TILE) continue;
    yield;
    const p = b.p, n = p.length / 2; let dumps = 0, spent = 0;
    for (let w = 0; w < n && spent < 14; w++) {
      const v = (w + 1) % n, ax = p[w * 2], az = p[w * 2 + 1], ex = p[v * 2] - ax, ez = p[v * 2 + 1] - az, len = Math.hypot(ex, ez);
      if (len < 4) continue;
      let ux = ex / len, uz = ez / len, nx = uz, nz = -ux;
      if (G.walls.inside(G.M, ax + ex / 2 + nx * .5, az + ez / 2 + nz * .5)) { nx = -nx; nz = -nz; }
      const mx = ax + ex / 2 + nx * 2, mz = az + ez / 2 + nz * 2, rn = G.roads.near(mx, mz, null), road = rn ? rn.d - rn.e.w / 2 : 99;
      const face = rn && rn.e.c <= 3 && road < 16 && (rn.x - mx) * nx + (rn.z - mz) * nz > 0;
      const out = Math.atan2(nx, nz), at = (t, o) => [ax + ux * t + nx * o, az + uz * t + nz * o];
      // close to the street the sidewalk pass has it; set back from it, it is a shop front on a lot
      if (face && road < 5) continue;
      for (let t = 1.2 + hash(b.x, w, 31) * 2.5, k = 0; t < len - 1.2 && spent < 14; t += 2.6 + hash(w * 7 + k, b.z, 32) * 3.6, k++) {
        const h = hash(b.x * 1.7 + w, b.z + k, 33), ry = out + (hash(k, b.x, 34) - .5) * .18;
        let done = false;
        if (face) {
          if (b.k !== 2 && h > .25) continue;
          if (h < .1) done = put('propane', ...at(t, .42), out, .33, { len: .4, hit: .6 });
          else if (h < .2) done = put('iceBox', ...at(t, .48), out, .4, { len: .42, hit: .7 });
          else if (h < .27) done = put('vending', ...at(t, .48), out, .4, { len: .1, hit: .45 });
          else if (h < .38) done = put('cart', ...at(t, .7 + h), h * 17, .45);
          else if (h < .46) done = put('bikeStand', ...at(t, .4), out, .28, { len: .55 });
          else if (h < .62) { const wares = h < .54 ? ['firewood', 'flowers'] : ['saltBags', 'produce']; done = put(wares[0], ...at(t, .6), out, .45, { len: .3, hit: .5 }); if (done) put(wares[1], ...at(t, .45), out, .3, { free: true }); }
          else if (h < .72) done = put(h < .67 ? 'posterWall' : 'posterWall2', ...at(t, .012), out, .5, { free: true });
          else if (h < .8) done = put('guard', ...at(t, .7), 0, .14, { hit: .12 });
        } else {
          if (h < .16 && dumps < 2 && len > 7) { done = put(dumps ? 'dumpB' : hash(b.x, b.z, 35) < .6 ? 'dumpA' : 'dumpB', ...at(t, .85), ry, .6, { len: .45, hit: .9 }); if (done) { dumps++; t += 1.6; if (h < .08) put('litterA', ...at(t - .2, 1.3), h * 30, .1); } }
          else if (h < .27) { done = put('pallets', ...at(t, .85), ry, .65, { hit: .6 }); if (done && h < .21) put('pallet', ...at(t + 1.5, .75), ry + .25, .6, { hit: .4 }); }
          else if (h < .36) done = put('boxes', ...at(t, .45), ry, .3, { len: .35 });
          else if (h < .43) done = put('crates', ...at(t, .35), ry, .22, { len: .3 });
          else if (h < .56) done = put('acUnit', ...at(t, .012), out, .7, { free: true });
          else if (h < .66) { done = put('trash', ...at(t, .46), ry, .38, { hit: .3 }); if (done) put('recycle', ...at(t + .78, .48), ry + (h - .6), .38, { hit: .3 }); }
          else if (h < .7) done = put('guard', ...at(t, .3), 0, .14, { hit: .12 });
          else if (h < .74 && b.k !== 3) done = put('litterB', ...at(t, .7), h * 40, .3);
          else if (h < .765 && len > 10 && b.h < 12 && t > 1.6 && t < len - 1.6 && clear(...at(t, .75), .55, 1) && clear(...at(t - .8, .75), .55, 1) && clear(...at(t + .8, .75), .55, 1)) done = put('scaffold', ...at(t, .02), out, .6, { free: true, hit: .6 });
        }
        if (done) spent++;
      }
    }
  }

  // ---- parking lots: trolley bays in empty stalls, a price board by the street
  for (const a of AR) {
    if (a.k !== 'k' || !a.bb || a.ind) continue;
    const bb = a.bb;
    if (bb[0] > x0 + TILE || bb[2] < x0 || bb[1] > z0 + TILE || bb[3] < z0) continue;
    yield;
    for (let lx = Math.max(x0, Math.floor(bb[0] / 34) * 34); lx < Math.min(x0 + TILE, bb[2]); lx += 34) for (let lz = Math.max(z0, Math.floor(bb[1] / 34) * 34); lz < Math.min(z0 + TILE, bb[3]); lz += 34) {
      for (let k = 0; k < 4; k++) { const px = lx + 7 + k * 2.8, pz = lz + 3.2; if (pip(px, pz, a.p) && put('corral', px, pz, hash(lx, lz, 51) < .5 ? 0 : Math.PI, 1.55, { hit: .7 })) break; }
      const h = hash(lx, lz, 52);
      if (h < .45) { const px = lx + 3 + h * 50, pz = lz + 14 + h * 20; if (pip(px, pz, a.p)) put(h < .2 ? 'cart' : 'litterA', px, pz, h * 40, .45); }
    }
    // the board stands at whichever corner of the lot is closest to a street
    if (hash(a.p[0], a.p[1], 53) < .34) {
      let best = null, bd = 30;
      for (let i = 0; i < a.p.length; i += 2) { const x = a.p[i], z = a.p[i + 1]; if (x < x0 || x >= x0 + TILE || z < z0 || z >= z0 + TILE) continue; const rn = G.roads.near(x, z, e => e.c <= 2); if (rn && rn.d - rn.e.w / 2 < bd) { bd = rn.d - rn.e.w / 2; best = [x, z, rn]; } }
      if (best) { const [x, z, rn] = best, dx = x - rn.x, dz = z - rn.z, l = Math.hypot(dx, dz) || 1, o = rn.e.w / 2 + 3.6; put('priceBoard', rn.x + dx / l * o, rn.z + dz / l * o, Math.atan2(dx, dz) + Math.PI / 2, 1.1, { hit: .9, road: 1 }); }
    }
  }
}
