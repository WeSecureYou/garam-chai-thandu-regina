// The edge of town and the open prairie: snow fences, bales, grain bins, highway signs, ditch reeds,
// barbed wire, farm gates and bits of railway. Models first, then where they stand.
import * as THREE from 'three';
import { hash, sampleEdge, paved, pip, TILE } from './world.js';
import { PAINT, STEEL, IRON, WOOD, PLASTIC, STONE, LEAF, PRINT, SNOW, bx, plank, cy, lathe, tube, ring, ball, rock, decal, snow, sprigs, scatter, paint } from './roadkit.js';
import { isExpressway } from './actors.js';

const H = Math.PI / 2;

// ---- models (metres, front +z)
// wooden-lath snow fence, one 3 m bay along x
function snowFence() {
  const L = [];
  for (const x of [-1.5, 1.5]) L.push(cy(.035, .045, 1.5, x, .75, -.04, '#5b4a38', WOOD, 7, 0, (hash(x, 1) - .5) * .08));
  for (const y of [.32, .72, 1.12]) L.push(bx(3.0, .012, .012, 0, y, .0, '#55585c', STEEL));
  for (let i = 0; i < 31; i++) L.push(bx(.042, 1.06 + (hash(i, 2) - .5) * .09, .012, -1.45 + i * .097, .7 + (hash(i, 3) - .5) * .05, .014 + (i % 2) * .004, ['#a8432e', '#97402d', '#b25138', '#7f4a38'][Math.floor(hash(i, 4) * 4)], [.8, 0, 0], 0, 0, (hash(i, 5) - .5) * .08));
  L.push(snow(3.2, .34, 1.3, 0, 0, .55, 0, 5));
  return L;
}
// a round bale of straw on its side; the long axis is x
function bale(wrap) {
  const col = wrap || '#b89a54', end = wrap ? '#d9dcd4' : '#c9ac66', L = [
    cy(.72, .72, 1.18, 0, .7, 0, col, [.95, 0, 0], 22, 0, H), cy(.7, .7, 1.22, 0, .7, 0, end, [.95, 0, 0], 22, 0, H),
  ];
  if (wrap) for (const x of [-.3, .1, .42]) L.push(cy(.728, .728, .05, x, .7, 0, '#c9ccc4', PLASTIC, 22, 0, H));
  else {
    for (const s of [-1, 1]) for (const R of [.18, .34, .5]) L.push(ring(R, .016, s * .612, .7, 0, '#8f7538', [.95, 0, 0], H));
    for (let i = 0; i < 90; i++) { const a = hash(i, 1) * 6.283, x = (hash(i, 2) - .5) * 1.1; L.push(tube([[x, .7 + Math.sin(a) * .72, Math.cos(a) * .72], [x + (hash(i, 3) - .5) * .25, .7 + Math.sin(a + .16) * .77, Math.cos(a + .16) * .77]], .006, ['#d8bd74', '#8f7538', '#e4cf8e'][i % 3], [.95, 0, 0], 1, 3)); }
  }
  L.push(snow(1.16, .22, .95, 0, 1.33, 0, 0, 3), snow(1.6, .14, 1.7, 0, 0, 0, 0, 8));
  return L;
}
// corrugated steel grain bin with a cone roof, ladder and hatch
function grainBin() {
  const L = [cy(3.05, 3.1, .3, 0, .15, 0, '#77746d', STONE, 28), cy(2.75, 2.75, 4.6, 0, 2.6, 0, '#a7aeb3', [.34, .75, 0], 32)];
  for (let y = .5; y < 4.9; y += .34) L.push(ring(2.755, .045, 0, y, 0, '#b8bfc4', [.3, .8, 0], 0, H));
  L.push(lathe([[2.95, 4.9], [2.7, 5.05], [.45, 6.45], [.45, 6.6], [.35, 6.66], [0, 6.75]], 0, 0, '#8b9297', [.36, .75, 0], 28));
  for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; L.push(tube([[Math.sin(a) * 2.93, 4.93, Math.cos(a) * 2.93], [Math.sin(a) * .5, 6.46, Math.cos(a) * .5]], .025, '#9ea5aa', STEEL, 1, 4)); }
  for (const x of [-.2, .2]) L.push(cy(.025, .025, 4.9, x, 2.6, 2.9, '#55595d', IRON, 6));
  for (let y = .5; y < 5; y += .3) L.push(cy(.016, .016, .4, 0, y, 2.9, '#55595d', IRON, 5, 0, 0, H));
  L.push(bx(.95, 1.5, .1, 1.1, 1.05, 2.52, '#6d7378', STEEL, 0, .41), bx(.1, .1, .08, 1.28, 1.1, 2.6, '#2b2e33', IRON), bx(.8, .5, .07, -1.2, 4.2, 2.48, '#c9372c', PRINT, 0, -.45),
    snow(3.6, .3, 3.6, 0, 6.0, 0, 0, 4), snow(2.0, .4, 2.0, -1.9, 0, 1.9, 0, 2), snow(2.4, .3, 1.6, 1.2, 0, -2.6, .4, 9));
  return L;
}
// highway signs on galvanised or timber posts
function roadSign(kind) {
  const L = [], post = (x, h) => L.push(bx(.09, h, .09, x, h / 2, -.05, '#8a7358', WOOD), snow(.4, .1, .4, x, 0, -.05, 0, x + 1));
  if (kind === 'welcome') {
    for (const x of [-1.1, 1.1]) L.push(bx(.18, 3.4, .18, x, 1.7, -.12, '#5b4a38', WOOD), snow(.24, .09, .24, x, 3.4, -.12, 0, x));
    L.push(bx(2.6, 2.6, .12, 0, 2.3, -.02, '#e9dcc0'), decal(2.44, 2.44, 'welcome', 0, 2.3, .045), bx(2.85, .14, .3, 0, 3.66, -.03, '#5b4a38', WOOD), snow(2.9, .18, .38, 0, 3.73, -.03, 0, 3), snow(3.6, .4, 1.3, 0, 0, .1, 0, 6));
    return L;
  }
  if (kind === 'hwy') { post(0, 2.2); L.push(decal(.75, .75, 'hwy', 0, 2.5, .02), bx(.78, .78, .025, 0, 2.5, 0, '#e9e8e2')); }
  else if (kind === 'speed') { post(0, 2.2); L.push(decal(.75, .94, 'speed', 0, 2.55, .02), bx(.78, .97, .025, 0, 2.55, 0, '#c6c9cc', STEEL)); }
  else { post(0, 1.9); L.push(decal(.82, .82, 'deer', 0, 2.3, .02, 0, undefined, 0, Math.PI / 4), bx(.84, .84, .025, 0, 2.3, 0, '#c6c9cc', STEEL, 0, 0, Math.PI / 4)); }
  L.push(decal(.3, .3, 'stickers', 0, 1.35, .002));
  return L;
}
// cattails and dry reeds, a clump out of the ditch snow
function reeds(seed) {
  const L = [sprigs(90, 0, 0, 0, .8, '#a8915c', seed, .42, .022, .82), sprigs(50, .42, 0, .18, .6, '#8f7748', seed + 3, .5, .022, .7), sprigs(45, -.38, 0, -.14, .52, '#b9a372', seed + 7, .5, .022, .7)];
  for (let i = 0; i < 9; i++) {
    const x = (hash(seed, i) - .5) * 1.3, z = (hash(i, seed) - .5) * .8, h = .8 + hash(i, seed, 2) * .55, lx = (hash(i, 5) - .5) * .16;
    L.push(tube([[x, 0, z], [x + lx * .4, h * .6, z], [x + lx, h, z]], .007, '#a98f5c', WOOD, 4, 4), cy(.022, .022, .15, x + lx * .93, h - .09, z, '#5a3a22', [.95, 0, 0], 8));
  }
  L.push(snow(1.6, .16, 1.1, 0, -.02, 0, 0, seed));
  return L;
}
// barbed wire on rough posts, one 4 m bay along x
function barbed() {
  const L = [];
  for (const x of [-2, 0]) L.push(cy(.055, .075, 1.35, x, .66, 0, ['#5b4a38', '#6a5743'][x ? 0 : 1], WOOD, 7, (hash(x, 3) - .5) * .1, (hash(x, 4) - .5) * .12), snow(.15, .08, .15, x, 1.33, 0, 0, x + 2));
  for (const y of [.42, .66, .9, 1.16]) {
    L.push(tube([[-2, y, .06], [-1, y - .025, .06], [0, y, .06], [1, y - .035, .06], [2, y, .06]], .0045, '#6a6460', [.5, .7, 0], 8, 3));
    for (let i = 0; i < 9; i++) L.push(bx(.008, .06, .008, -1.8 + i * .45, y - .02, .06, '#4a4440', IRON, 0, 0, .7), bx(.008, .06, .008, -1.8 + i * .45, y - .02, .06, '#4a4440', IRON, 0, 0, -.7));
  }
  return L;
}
// a sagging pipe farm gate between two heavy posts, 4.4 m
function gate() {
  const c = '#8f2f22', L = [...[-2.25, 2.25].flatMap(x => [cy(.11, .13, 1.75, x, .87, 0, '#5b4a38', WOOD, 10), snow(.28, .12, .28, x, 1.75, 0, 0, x)])];
  for (const y of [.3, .55, .8, 1.05, 1.3]) L.push(cy(.022, .022, 4.2, 0, y, 0, c, PAINT, 8, 0, 0, H + .012));
  for (const x of [-2.1, -.7, .7, 2.1]) L.push(cy(.024, .024, 1.04, x, .8, 0, c, PAINT, 8));
  L.push(tube([[-2.1, .3, .02], [2.1, 1.3, .02]], .018, c, PAINT, 1, 6), bx(.42, .3, .015, .1, .95, .035, '#e9e8e2', PRINT), bx(.3, .04, .02, .1, 1.0, .04, '#c8102e', PRINT), bx(.24, .03, .02, .1, .92, .04, '#1d1f22', PRINT), snow(4.3, .045, .05, 0, 1.33, 0, 0, 2));
  return L;
}
// stacked railway ties and a short rail or two
function ties() {
  const L = [];
  for (let row = 0; row < 3; row++) for (let i = 0; i < 5 - row; i++) L.push(plank(.23, .18, 2.5, (i - (4 - row) / 2) * .28 + (hash(row, i) - .5) * .06, .09 + row * .185, (hash(i, row) - .5) * .18, ['#4a3a2c', '#3c3026', '#5a4735'][(i + row) % 3], 0, (hash(i, row, 2) - .5) * .09, 0, i + row * 7));
  for (const x of [1.05, 1.3]) L.push(bx(.07, .12, 3.4, x, .08, .2, '#6a4a38', [.5, .7, 0]), bx(.14, .03, 3.4, x, .015, .2, '#6a4a38', [.5, .7, 0]), bx(.075, .03, 3.4, x, .15, .2, '#8d8078', [.3, .8, 0]));
  L.push(snow(1.3, .12, 2.4, 0, .55, 0, 0, 3), snow(2.8, .1, 3.2, .3, 0, 0, 0, 7));
  return L;
}
// the silver signal cabinet beside a line
function bungalow() {
  return [bx(2.0, .2, 1.3, 0, .1, 0, '#77746d', STONE), bx(1.8, 1.9, 1.1, 0, 1.15, 0, '#c2c6c9', [.35, .7, 0]), bx(1.94, .1, 1.24, 0, 2.15, 0, '#8d949a', STEEL),
    ...[-.45, .45].flatMap(x => [bx(.82, 1.66, .03, x, 1.13, .565, '#b3b8bc', [.38, .7, 0]), bx(.04, .2, .05, x - Math.sign(x) * .3, 1.15, .6, '#3a3f44', IRON)]),
    bx(.34, .24, .012, -.45, 1.6, .59, '#f2c318', PRINT), bx(.5, .2, .012, .45, 1.65, .59, '#e9e8e2', PRINT), cy(.02, .02, 1.2, .7, 2.8, -.3, '#8d949a', STEEL, 6), snow(1.9, .16, 1.2, 0, 2.2, 0, 0, 5), snow(2.6, .14, 1.8, 0, 0, 0, 0, 2)];
}
// a tractor tyre left lying, and a culvert end in the ditch
function culvert() {
  const L = [cy(.42, .42, 1.4, 0, .22, 0, '#8d949a', [.4, .75, 0], 16, H), cy(.36, .36, 1.42, 0, .22, 0, '#141516', IRON, 16, H)];
  for (let z = -.6; z <= .6; z += .2) L.push(ring(.425, .018, 0, .22, z, '#a7aeb3', [.35, .8, 0]));
  for (let i = 0; i < 9; i++) L.push(rock(.1 + hash(i, 1) * .14, (hash(i, 2) - .5) * 1.4, .05, .55 + (hash(i, 3) - .5) * .5, ['#77736d', '#8d8a85', '#665f57'][i % 3]));
  L.push(snow(1.2, .18, 1.2, 0, .5, -.1, 0, 4), snow(1.8, .12, .9, .2, 0, -.5, 0, 9));
  return L;
}
function ruralBox() {
  return [bx(.1, 1.15, .1, 0, .57, 0, '#6a5743', WOOD), plank(.1, .07, .6, 0, 1.11, .14, '#6a5743'), bx(.24, .2, .46, 0, 1.25, .17, '#c6c9cc', [.35, .7, 0]), cy(.12, .12, .46, 0, 1.35, .17, '#c6c9cc', [.35, .7, 0], 14, H), bx(.02, .18, .03, .135, 1.38, .1, '#c8102e'), bx(.02, .07, .12, .135, 1.45, .14, '#c8102e'), bx(.21, .1, .006, 0, 1.25, .403, '#e9e8e2', PRINT), snow(.26, .09, .5, 0, 1.46, .17, 0, 3), snow(.5, .12, .5, 0, 0, 0, 0, 1)];
}

export const PRAIRIE_KINDS = {
  snowFence: [snowFence, 190, 90, { near: 30, when: 'snow', low: true }], bale: [() => bale(), 240, 60, { near: 30, low: true }], baleWrap: [() => bale('#e4e6e0'), 240, 30, { near: 30 }],
  grainBin: [grainBin, 600, 14, { near: 90, low: true, shade: .4 }],
  signSpeed: [() => roadSign('speed'), 200, 8, { low: true }], signHwy: [() => roadSign('hwy'), 200, 8], signDeer: [() => roadSign('deer'), 200, 8], welcome: [() => roadSign('welcome'), 320, 4, { near: 60, low: true }],
  reeds: [() => reeds(4), 95, 90, { near: 22, shade: .3 }], reeds2: [() => reeds(11), 95, 70, { near: 22, shade: .3 }],
  barbed: [barbed, 130, 160, { near: 22, shade: 0, low: true }], gate: [gate, 160, 8, { near: 30, low: true }], ties: [ties, 110, 10], bungalow: [bungalow, 180, 6, { low: true }], culvert: [culvert, 90, 12], ruralBox: [ruralBox, 90, 12],
};

// ---- where they stand
export function* prairie(G, { x0, z0, d, AR, place }) {
  const { put } = place, q = {};
  const mid = Math.hypot(x0 + TILE / 2, z0 + TILE / 2);
  // open country: well clear of every building, not paved and not a park
  const houses = G.M.blds.filter(b => b.x > x0 - 140 && b.x < x0 + TILE + 140 && b.z > z0 - 140 && b.z < z0 + TILE + 140);
  // squares next door may not be unpacked yet: one corner of each of their buildings is enough
  for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const raw of G.M.outer?.b[(Math.round(x0 / TILE) + i) + ',' + (Math.round(z0 / TILE) + j)] || []) houses.push({ x: raw[4][0] / 10, z: raw[4][1] / 10, r: 10 });
  const parks = AR.filter(a => a.k === 'p');
  const open = (x, z, far = 70) => !paved(x, z) && !houses.some(b => Math.hypot(b.x - x, b.z - z) < b.r + far) && !parks.some(a => pip(x, z, a.p));
  const town = mid < 1100;
  let step = 0;
  if (d && !town) for (const [e, s] of d.e) {
    if (++step % 8 === 0) yield;
    if (e.c > 3 || e.len < 30) continue;
    const i = Math.round(s / 4), hw = e.w / 2;
    if (s < (G.M.nr[e.a] || 3) + 8 || s > e.len - (G.M.nr[e.b] || 3) - 8) continue;
    sampleEdge(e, s, q);
    if (q.x < x0 || q.x >= x0 + TILE || q.z < z0 || q.z >= z0 + TILE) continue;
    const big = e.c <= 1 || isExpressway(G.M, e), along = Math.atan2(q.dx, q.dz) + Math.PI / 2;
    for (const sd of [-1, 1]) {
      const nx = -q.dz * sd, nz = q.dx * sd, faceRoad = Math.atan2(-nx, -nz), at = (o, a = 0) => [q.x + nx * (hw + o) + q.dx * a, q.z + nz * (hw + o) + q.dz * a];
      if (!open(...at(14))) continue;
      const block = hash(e.id, Math.floor(s / 96), 81 + sd), h = hash(e.id * 3.3 + sd, i, 82), h2 = hash(i, e.id * 1.7 + sd, 83);
      // highway signs look at the drivers on their own side
      const toDriver = Math.atan2(q.dx, q.dz) + (sd > 0 ? Math.PI : 0);
      if (i % 46 === 6 && block < .7) put(['signSpeed', 'signHwy', 'signDeer'][Math.floor(h * 3)], ...at(3.3), toDriver, .5, { hit: .2, road: 1.5 });
      else if (i % 90 === 40 && big && sd > 0 && block < .5 && mid > 1200) put('welcome', ...at(8), toDriver, 1.6, { hit: 1.2, road: 4 });
      // the ditch: reeds in clumps, a culvert now and then
      if (h < .2) { put(h2 < .5 ? 'reeds' : 'reeds2', ...at(4 + h2 * 2.5, h * 8), h * 30, .7, { road: 2 }); if (h < .07) put('reeds2', ...at(4.6 + h2 * 2, h * 8 + 1.6), h2 * 30, .7, { road: 2 }); }
      else if (i % 37 === 11 && h > .7) put('culvert', ...at(4.2), Math.atan2(nx, nz), .9, { road: 2.4 });
      // what runs along the field: barbed wire, or a snow fence on one side
      const fenced = block < .46, gap = hash(e.id, Math.floor(s / 96), 86) < .4 && i % 24 === 10;
      if (fenced && gap) put('gate', ...at(9), faceRoad, 2.2, { hit: .5, road: 5 });
      else if (fenced && !(i % 24 === 9 || i % 24 === 11)) put('barbed', ...at(9), along, .6, { road: 5 });
      else if (!fenced && block < .66 && sd < 0) put('snowFence', ...at(15 + block * 4), along, .9, { road: 6, hit: .5 });
      if (i % 24 === 13 && h2 < .22) put('ruralBox', ...at(2.2), faceRoad, .35, { hit: .2, road: 1 });
      // bales left where they dropped: a loose line of them
      const field = hash(e.id, Math.floor(s / 140), 84 + sd);
      if (field < .22 && i % 3 === 0 && h < .75) { const o = 19 + field * 60 + (h2 - .5) * 5; put(field < .06 ? 'baleWrap' : 'bale', ...at(o, h * 6), along + (h2 - .5) * .5, .9, { hit: .8, road: 8 }); if (h < .12) put('bale', ...at(o + 1.9, h * 6 + .4), along + (h - .5) * .3, .9, { hit: .8, road: 8 }); }
      // a yard of grain bins
      if (hash(e.id, Math.floor(s / 260), 85 + sd) < .12 && i % 65 === 20) {
        const n = 2 + Math.floor(h * 3), o = 36 + h2 * 16;
        for (let k = 0; k < n; k++) put('grainBin', ...at(o + (k % 2) * 1.5, k * 7.4), faceRoad + (hash(k, i) - .5) * .5, 3.2, { hit: 3, road: 12 });
      }
    }
  }
  // the fields themselves, one thing to a patch: bales where the baler dropped them, a run of fence, a bin yard
  if (mid > 1800) for (let i = 0; i < 5; i++) {
    yield;
    for (let j = 0; j < 5; j++) {
      const c = TILE / 5, cx = x0 + (i + .2 + hash(x0 + i, z0 + j, 90) * .6) * c, cz = z0 + (j + .2 + hash(z0 + j, x0 + i, 91) * .6) * c;
      const h = hash(cx, cz, 92), h2 = hash(cz, cx, 93);
      if (h > .34 || !open(cx, cz, 90)) continue;
      // fields are worked in one direction over a wide area
      const yaw = hash(Math.floor(cx / 400), Math.floor(cz / 400), 94) * Math.PI, ux = Math.cos(yaw), uz = -Math.sin(yaw);
      const at = (t, o = 0) => [cx + ux * t - uz * o, cz + uz * t + ux * o];
      if (h < .14) { for (let k = 0; k < 4 + Math.floor(h2 * 4); k++) put('bale', ...at(k * 7.5 - 18 + hash(k, cx, 95) * 3, (hash(cz, k, 96) - .5) * 4), yaw + (hash(k, cz, 97) - .5) * .5, .9, { hit: .8, road: 8 }); }
      else if (h < .17) { for (let k = 0; k < 5; k++) put(h2 < .5 ? 'baleWrap' : 'bale', ...at((k % 3) * 1.8, Math.floor(k / 3) * 1.6), yaw + (hash(k, cx, 98) - .5) * .12, .8, { hit: .8, road: 8, free: k > 0 && k !== 3 }); }
      else if (h < .24) { for (let k = -4; k <= 4; k++) if (hash(k, cx, 99) < .93) put('snowFence', ...at(k * 2), yaw, .9, { road: 6, hit: .5 }); }
      else if (h < .30) { for (let k = 0; k < 4; k++) put(k % 2 ? 'reeds' : 'reeds2', ...at((hash(k, cx, 100) - .5) * 7, (hash(cz, k, 101) - .5) * 5), k * 2.1, .7, { road: 3 }); }
      else if (h < .315) { for (let k = 0; k < 3; k++) put('grainBin', ...at(k * 7.4, (k % 2) * 1.5), yaw + Math.PI + (hash(k, cx, 102) - .5) * .5, 3.2, { hit: 3, road: 14 }); }
    }
  }
  // the big parks further out: a table, a seat, a snowman, a run of drift fence, well apart
  if (mid >= 1100 && parks.length) for (let i = 0; i < 7; i++) {
    yield;
    for (let j = 0; j < 7; j++) {
      const c = TILE / 7, cx = x0 + (i + .15 + hash(x0 + i, z0 + j, 103) * .7) * c, cz = z0 + (j + .15 + hash(z0 + j, x0 + i, 104) * .7) * c;
      const h = hash(cx, cz, 105), h2 = hash(cz, cx, 106);
      if (h > .24 || paved(cx, cz) || !parks.some(a => pip(cx, cz, a.p)) || houses.some(b => Math.hypot(b.x - cx, b.z - cz) < b.r + 16)) continue;
      const yaw = h2 * 6.28, ux = Math.cos(yaw), uz = -Math.sin(yaw);
      if (h < .07) { if (put('picnic', cx, cz, yaw, .85, { hit: .8, road: 3 }) && h2 < .5) put('dbin', cx + ux * 1.7, cz + uz * 1.7, yaw, .34, { hit: .3, road: 3 }); }
      else if (h < .12) put('bench', cx, cz, yaw, .4, { len: .5, hit: .6, road: 3 });
      else if (h < .16) put(h2 < .65 ? 'snowman' : 'sled', cx, cz, yaw, .5, { road: 3 });
      else for (let k = -3; k <= 3; k++) put('snowFence', cx + ux * k * 2, cz + uz * k * 2, yaw, .9, { road: 4, hit: .5 });
    }
  }
  // along the railway: spare ties, rail lengths and a signal cabinet
  yield;
  for (const line of G.M.rails || []) {
    for (let i = 0; i + 3 < line.length; i += 2) {
      const ax = line[i], az = line[i + 1], bx2 = line[i + 2], bz = line[i + 3], l = Math.hypot(bx2 - ax, bz - az);
      if (l < 1) continue;
      for (let t = hash(ax, az, 87) * 40; t < l; t += 70) {
        const ux = (bx2 - ax) / l, uz = (bz - az) / l, s = hash(ax + t, az, 88) < .5 ? 1 : -1, x = ax + ux * t - uz * s * 5.2, z = az + uz * t + ux * s * 5.2;
        if (x < x0 || x >= x0 + TILE || z < z0 || z >= z0 + TILE) continue;
        const h = hash(x, z, 89);
        if (h < .3) put('ties', x, z, Math.atan2(ux, uz) + (h - .15) * .4, 1.6, { road: 1, hit: .9 });
        else if (h < .44) put('bungalow', x - uz * s * 1.5, z + ux * s * 1.5, Math.atan2(uz * s, -ux * s), 1.3, { road: 1, hit: 1 });
      }
    }
  }
}
