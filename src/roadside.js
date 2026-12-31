// The things a real Regina roadside is full of, modelled here in metres. Front is +z, standing on y = 0;
// things fixed to a wall have the wall at z = 0. Each entry of ROAD_KINDS is [maker, seen up to, how many, options].
import * as THREE from 'three';
import { hash } from './world.js';
import { trailer } from './freight.js';
import { PAINT, STEEL, IRON, WOOD, PLASTIC, STONE, GLASS, LEAF, LIT, PRINT, SNOW, bx, plank, cy, lathe, tube, ring, ball, rock, decal, snow, sprigs, scatter, bulb, paint, place } from './roadkit.js';

const H = Math.PI / 2, TAU = Math.PI * 2;
const move = (L, x = 0, y = 0, z = 0, ry = 0) => { const out = L.flat(Infinity).filter(Boolean); for (const g of out) { if (ry) g.rotateY(ry); g.translate(x, y, z); } return out; };
const tilt = (L, rx = 0, rz = 0) => { const out = L.flat(Infinity).filter(Boolean); for (const g of out) { if (rz) g.rotateZ(rz); if (rx) g.rotateX(rx); } return out; };
// narrower at the foot than at the top
const taper = (g, y0, y1, k) => { if (!g) return g; const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = Math.min(1, Math.max(0, (p.getY(i) - y0) / (y1 - y0))), s = k + (1 - k) * t; p.setX(i, p.getX(i) * s); p.setZ(i, p.getZ(i) * s); } return g; };

// ---- bins
// the city cart: black for garbage, blue for recycling
function wheelie(col, lid, tag = 'R') {
  return [
    taper(bx(.62, .94, .7, 0, .56, 0, col, PLASTIC), .1, 1.03, .8),
    ...[-.16, 0, .16].map(x => taper(bx(.035, .6, .02, x, .58, .345, col, PLASTIC), .1, 1.03, .86)),
    bx(.67, .07, .75, 0, 1.065, .01, lid, PLASTIC), bx(.56, .035, .6, 0, 1.11, .03, lid, PLASTIC),
    tube([[-.26, 1.07, -.37], [-.24, 1.09, -.43], [.24, 1.09, -.43], [.26, 1.07, -.37]], .016, '#1d1f22', PLASTIC, 8),
    ...[-1, 1].map(s => cy(.13, .13, .08, s * .27, .13, -.31, '#141517', PLASTIC, 14, 0, 0, H)),
    ...[-1, 1].map(s => cy(.05, .05, .09, s * .272, .13, -.31, '#6d7176', STEEL, 8, 0, 0, H)),
    decal(.2, .2, tag === 'R' ? 'stickers' : 'posterB', .08, .72, .355),
    bx(.5, .05, .03, 0, .075, .25, '#141517', PLASTIC), snow(.64, .075, .68, 0, 1.12, .02, 0, 2),
  ];
}
function dumpster(col) {
  const rust = '#5a3b28', L = [
    bx(1.86, 1.0, 1.06, 0, .68, 0, col), taper(bx(1.82, .2, 1.02, 0, .2, 0, col), .1, .3, .9),
    bx(1.94, .08, 1.14, 0, 1.2, 0, col), ...[-1, 1].map(s => bx(.09, .2, .96, s * .99, .92, 0, col)), ...[-1, 1].map(s => bx(.1, .14, .5, s * .99, .92, .02, '#141517', IRON)),
    ...[-.62, 0, .62].map(x => bx(.07, .9, .035, x, .68, .545, col)), bx(1.9, .06, .04, 0, .3, .545, rust, IRON), bx(1.9, .05, .04, 0, 1.12, .545, rust, IRON),
    ...[-.47, .47].flatMap(x => [bx(.9, .045, 1.12, x, 1.31, 0, '#17191b', PLASTIC, .1), bx(.5, .05, .06, x, 1.27, .55, '#17191b', PLASTIC, .1)]),
    ...[-.8, .8].flatMap(x => [-.42, .42].map(z => cy(.08, .08, .07, x, .08, z, '#101112', PLASTIC, 10, 0, 0, H))),
    decal(.46, .46, 'stickers', -.55, .72, .566), decal(.5, .25, 'work', .42, .8, .566),
    snow(1.6, .08, .8, 0, 1.34, -.06, 0, 3), snow(2.3, .14, .5, .1, 0, -.6, 0, 5),
  ];
  return L;
}

// ---- payment and posts
function paystation() {
  return [
    bx(.34, .06, .3, 0, .03, 0, '#77756f', STONE), bx(.16, .95, .12, 0, .5, 0, '#3b434b'),
    bx(.44, .66, .28, 0, 1.3, 0, '#27313b'), bx(.47, .05, .31, 0, 1.655, 0, '#1565c0'),
    decal(.36, .56, 'pay', 0, 1.3, .143), decal(.36, .56, 'pay', 0, 1.3, -.143, Math.PI),
    cy(.022, .022, .3, 0, 1.82, -.05, '#8d949a', STEEL, 8), bx(.56, .03, .38, 0, 1.98, 0, '#b9bdc0', STEEL, .45), bx(.52, .032, .34, 0, 1.99, .004, '#121a2e', GLASS, .45),
    snow(.46, .05, .26, 0, 1.68, 0, 0, 2),
  ];
}
function posterWall(seed) {
  const names = ['posterA', 'posterB', 'posterC', 'posterD'], L = [];
  for (let i = 0; i < 5; i++) {
    const x = (i % 3 - 1) * .38 + (hash(seed, i) - .5) * .14, y = 1.28 + Math.floor(i / 3) * .46 + (hash(i, seed) - .5) * .12, rz = (hash(seed, i, 2) - .5) * .14;
    L.push(decal(.36, .42, names[(i + seed) % 4], x, y, .016 + i * .0016, 0, PRINT, 0, rz));
  }
  return L;
}
// a timber post thick with old staples and posters
function posterPost() {
  const L = [cy(.1, .12, 2.9, 0, 1.45, 0, '#5b4733', WOOD, 12), cy(.102, .104, .08, 0, 2.9, 0, '#8d949a', STEEL, 12)];
  const names = ['posterA', 'posterD', 'posterC', 'posterB'];
  for (let i = 0; i < 6; i++) { const a = i * 2.2; L.push(decal(.19, .25, names[i % 4], Math.sin(a) * .122, 1.15 + (i % 3) * .24, Math.cos(a) * .122, a, PRINT, 0, (hash(i, 3) - .5) * .2)); }
  L.push(snow(.24, .07, .24, 0, 2.92, 0, 0, 1), snow(.5, .09, .5, 0, 0, 0, 0, 4));
  return L;
}

// ---- road works
function cone(x = 0, z = 0, seed = 0) {
  return [
    bx(.38, .04, .38, x, .02, z, '#171819', PLASTIC, 0, hash(seed, x) * 1.5),
    lathe([[.145, .04], [.115, .2], [.04, .7], [.02, .72], [0, .72]], x, z, '#e8561c', PLASTIC, 14),
    lathe([[.103, .28], [.082, .39]], x, z, '#e9e9e4', [.3, .2, 0], 14), lathe([[.072, .45], [.058, .52]], x, z, '#e9e9e4', [.3, .2, 0], 14),
  ];
}
function barrel() {
  const o = '#ea5b18';
  return [
    cy(.4, .42, .07, 0, .035, 0, '#151617', PLASTIC, 18), lathe([[.3, .06], [.3, .3], [.315, .32], [.28, .34], [.27, .62], [.29, .64], [.25, .66], [.24, .96], [.2, 1.0], [0, 1.0]], 0, 0, o, PLASTIC, 18),
    lathe([[.29, .38], [.277, .52]], 0, 0, '#ecece6', [.3, .2, 0], 18), lathe([[.262, .72], [.252, .86]], 0, 0, '#ecece6', [.3, .2, 0], 18),
    ball(.055, .0, 1.07, 0, '#ffb31c', LIT), snow(.4, .05, .4, 0, .99, 0, 0, 2),
  ];
}
function barricade() {
  const L = [];
  for (const [y, w] of [[.92, .2], [.56, .15]]) {
    L.push(bx(1.5, w, .03, 0, y, 0, '#e9e9e4', [.35, .2, 0]));
    for (let k = -3; k <= 3; k++) L.push(bx(.1, w * 1.08, .006, k * .21, y, .019, '#e8641c', [.35, .2, 0], 0, 0, -.55));
  }
  for (const x of [-.66, .66]) L.push(bx(.05, 1.1, .05, x, .52, .16, '#80878d', STEEL, -.3), bx(.05, 1.1, .05, x, .52, -.16, '#80878d', STEEL, .3), bx(.1, .03, .52, x, .015, 0, '#2c2e31', PLASTIC));
  L.push(cy(.05, .05, .07, -.66, 1.11, 0, '#ffb31c', LIT, 10));
  return L;
}
// a temporary fence panel on two blocks
function meshPanel() {
  const L = [decal(2.3, .58, 'link', 0, .5, 0, 0, [.45, .7, 0], 0, 0, true), decal(2.3, .58, 'link', 0, 1.08, 0, 0, [.45, .7, 0], 0, 0, true), decal(2.3, .58, 'link', 0, 1.66, 0, 0, [.45, .7, 0], 0, 0, true)];
  for (const x of [-1.16, 1.16]) L.push(cy(.022, .022, 1.95, x, .98, 0, '#9aa1a7', STEEL, 8), bx(.62, .11, .22, x * .97, .055, .0, '#6d6b66', STONE, 0, H * (x > 0 ? 1.08 : .93)));
  for (const y of [.2, 1.97]) L.push(cy(.02, .02, 2.32, 0, y, 0, '#9aa1a7', STEEL, 8, 0, 0, H));
  return L;
}
function closedSign() {
  return [
    ...[-.34, .34].flatMap(x => [bx(.035, .95, .035, x, .47, .09, '#777d82', STEEL, -.18), bx(.035, .95, .035, x, .47, -.09, '#777d82', STEEL, .18)]),
    bx(.94, .5, .025, 0, .98, .02, '#e8761e'), decal(.9, .45, 'closed', 0, .98, .035), decal(.9, .45, 'closed', 0, .98, .005, Math.PI),
    bx(.4, .07, .18, -.2, .035, 0, '#57534c', STONE, 0, .2), bx(.35, .09, .2, .25, .045, .02, '#57534c', STONE, 0, -.3),
  ];
}
function scaffold() {
  const st = '#8b9298', L = [], W = 1.25, D0 = .25, D1 = 1.15;
  for (const x of [-W, W]) for (const z of [D0, D1]) L.push(cy(.026, .026, 5.6, x, 2.8, z, st, STEEL, 8), bx(.16, .03, .16, x, .015, z, '#56432f', WOOD));
  for (const y of [1.9, 3.8, 5.55]) { for (const z of [D0, D1]) L.push(cy(.022, .022, 2.55, 0, y, z, st, STEEL, 8, 0, 0, H)); for (const x of [-W, W]) L.push(cy(.022, .022, .9, x, y, .7, st, STEEL, 8, H)); }
  for (const y of [1.93, 3.83]) for (let k = 0; k < 4; k++) L.push(plank(2.6, .04, .215, (hash(k, y) - .5) * .1, y + .035, .36 + k * .226, ['#a58763', '#8e7354', '#b0946f', '#977a58'][k], 0, 0, 0, k));
  for (const [y, s] of [[.95, 1], [2.85, -1]]) L.push(tube([[-W, y - .85, D1], [W, y + .85, D1]], .014, st, STEEL, 1, 5), tube([[W * s, y - .85, D0], [-W * s, y + .85, D0]], .014, st, STEEL, 1, 5));
  for (const y of [4.35, 4.85]) L.push(cy(.018, .018, 2.55, 0, y, D1, '#d9a520', PAINT, 8, 0, 0, H));
  for (const x of [-.14, .14]) L.push(cy(.016, .016, 4.1, W - .3 + x, 2.05, D1 + .09, '#b9bdc0', STEEL, 6));
  for (let k = 0; k < 13; k++) L.push(cy(.011, .011, .28, W - .3, .25 + k * .3, D1 + .09, '#b9bdc0', STEEL, 5, 0, 0, H));
  // green debris netting on the top lift, torn short on one side
  for (const [x, w] of [[-.64, 1.25], [.52, .95]]) { const g = decal(w, 1.55, 'link', x, 4.7, D1 + .04, 0, [.8, 0, 0], 0, 0, true); for (const q of g) { const c = q.attributes.color; for (let i = 0; i < c.count; i++) c.setXYZ(i, .05, .2, .13); } L.push(g); }
  L.push(snow(2.4, .07, .8, 0, 3.87, .7, 0, 2), snow(2.2, .09, .7, 0, 0, .75, 0, 6), plank(1.6, .05, .25, -.4, .06, 1.45, '#8e7354', 0, .22), plank(1.3, .05, .22, -.35, .115, 1.48, '#a58763', 0, .12));
  return L;
}

// ---- what gets dropped
function litterA() {
  return [
    lathe([[.028, 0], [.04, .11], [.043, .112]], 0, 0, '#d8d2c4', PRINT, 8).rotateZ(1.62).translate(.1, .042, .05),
    lathe([[.0415, .045], [.0385, .085]], 0, 0, '#a8242a', PRINT, 8).rotateZ(1.62).translate(.1, .042, .05),
    cy(.033, .033, .11, -.34, .024, -.12, '#b9bdc0', STEEL, 10, H, .4), decal(.3, .22, 'news', .42, .016, -.1, .6, PRINT, -H),
    scatter(14, 1.6, .6, .032, ['#cfc9ba', '#8d8a80', '#b09a6a'], 3),
  ];
}
function litterB() {
  return [
    bx(.16, .012, .11, -.2, .016, .08, '#c8102e', PRINT, .05, .7), bx(.1, .014, .06, -.2, .019, .08, '#f2e9d0', PRINT, .05, .7),
    decal(.2, .14, 'stickers', .28, .014, .1, -.8, PRINT, -H), ball(.042, .06, .032, -.14, '#d7d3c8', PRINT, 1.2, .7, 1),
    scatter(16, 1.3, .55, .028, ['#d8d3c6', '#77736a', '#6e5a3c'], 8),
  ];
}
// fallen leaves banked along a kerb; the long side is x
const leaves = seed => [scatter(150, 2.6, .62, .042, ['#8a5a1f', '#b07d24', '#6a4520', '#a44e1d', '#7d6a2a'], seed), scatter(26, 1.6, .3, .048, ['#5a3a1c', '#93641f'], seed + 9, .03)];
// winter's sand and gravel, swept against the kerb, with a few lumps of grey road snow
function grit(seed) {
  const L = [scatter(130, 2.8, .55, .034, ['#5d5247', '#7a6a58', '#46403a', '#8c7c66'], seed, .014)];
  for (let i = 0; i < 6; i++) L.push(rock(.035 + hash(seed, i) * .06, (hash(i, seed) - .5) * 2.4, .025, (hash(seed, i, 2) - .5) * .4, ['#77736d', '#8d8a85', '#5f5b56'][i % 3], STONE, .65));
  return L;
}

// ---- cafes and shop fronts
function chair(x, z, ry, col) {
  const L = [];
  for (const sx of [-.19, .19]) L.push(tube([[sx, 0, .2], [sx, .45, .17]], .014, '#24282c', IRON, 1, 6), tube([[sx, 0, -.22], [sx, .45, -.18], [sx, .87, -.24]], .015, '#24282c', IRON, 8, 6));
  for (let i = 0; i < 4; i++) L.push(plank(.44, .022, .085, 0, .46, -.14 + i * .098, col, 0, 0, 0, i));
  L.push(plank(.44, .09, .022, 0, .72, -.22, col, -.12), plank(.44, .09, .022, 0, .83, -.235, col, -.12));
  return move(L, x, 0, z, ry);
}
function patio(seed) {
  const col = ['#8a5a30', '#6f7d4a', '#2e5f6b'][seed % 3], shade = ['#a8332b', '#1f6f5c', '#d28a1f'][seed % 3], L = [
    cy(.38, .38, .028, 0, .74, 0, '#c6c9cc', STEEL, 20), cy(.028, .028, .72, 0, .37, 0, '#24282c', IRON, 8), lathe([[.25, 0], [.21, .03], [.05, .07]], 0, 0, '#24282c', IRON),
    chair(0, .66, Math.PI + .25, col), chair(-.68, -.06, H - .35, col), chair(.62, -.3, -H - .7, col),
    cy(.018, .018, 1.55, 0, 1.52, 0, '#d9d4c6', STEEL, 8),
    lathe([[1.08, 2.02], [1.07, 2.06], [.62, 2.28], [.06, 2.47], [0, 2.48]], 0, 0, shade, [.85, 0, 0], 10), lathe([[0, 2.44], [.6, 2.25], [1.06, 2.03]], 0, 0, shade, [.9, 0, 0], 10),
    lathe([[1.082, 1.92], [1.08, 2.022]], 0, 0, '#ece6d4', [.85, 0, 0], 10), lathe([[1.072, 2.022], [1.074, 1.92]], 0, 0, '#ece6d4', [.85, 0, 0], 10), ball(.035, 0, 2.5, 0, '#d9d4c6', STEEL),
    cy(.035, .028, .1, .12, .81, .08, '#e9e4d6', PLASTIC, 10), cy(.04, .032, .14, -.14, .83, -.02, '#c98a2e', GLASS, 10), decal(.16, .2, 'posterC', -.02, .758, .18, .3, PRINT, -H),
  ];
  return L;
}
function flowers() {
  const L = [], petals = ['#e23b5a', '#ffd21f', '#f06aa8', '#ffffff', '#7b4fd0', '#ff7a1c'];
  for (const [y, z, w] of [[.3, .17, 1.3], [.62, -.17, 1.3]]) L.push(plank(w, .035, .32, 0, y, z, '#9c7a52'), ...[-1, 1].map(s => plank(.05, y, .3, s * (w / 2 - .06), y / 2, z, '#7d5f3e')));
  for (let i = 0; i < 9; i++) {
    const low = i > 4, x = low ? (i - 7) * .34 + .16 : (i - 2) * .27, z = low ? .17 : -.17, y = low ? .32 : .64, h = .22 + hash(i, 7) * .08;
    L.push(lathe([[.07, 0], [.095, h], [.102, h + .012]], x, z, i % 2 ? '#2d3033' : '#8d949a', i % 2 ? PLASTIC : STEEL, 10).translate(0, y, 0));
    L.push(sprigs(18, x, y + h - .03, z, .2, '#2f6a32', i * 7 + 2, .95));
    for (let k = 0; k < 7; k++) L.push(rock(.032, x + (hash(i, k) - .5) * .17, y + h + .06 + hash(k, i) * .13, z + (hash(i, k, 2) - .5) * .15, petals[(i * 2 + (k > 4 ? 1 : 0)) % 6], LEAF));
  }
  L.push(decal(.34, .4, 'chalk2', .85, .42, .22, -.25), plank(.4, .46, .025, .85, .42, .2, '#8a5a30', 0, -.25), bx(.03, .42, .25, .85, .2, .1, '#56432f', WOOD, .3, -.25));
  return L;
}
function produce() {
  const L = [], fruit = ['#c8252b', '#f28c18', '#7fa82e', '#e8c21c'];
  for (const s of [-1, 1]) L.push(plank(.05, .66, .5, s * .72, .33, 0, '#6d5236'));
  for (let k = 0; k < 3; k++) {
    const x = (k - 1) * .47, C = [plank(.44, .03, .5, 0, 0, 0, '#b08c5e'), ...[-.26, .26].map(z => plank(.44, .14, .022, 0, .07, z, '#a07d52')), ...[-.215, .215].map(q => plank(.022, .14, .5, q, .07, 0, '#8f6e47'))];
    for (let i = 0; i < 17; i++) C.push(ball(.052, (i % 4 - 1.5) * .092 + (hash(k, i) - .5) * .02, .09 + (i > 11 ? .07 : 0), (Math.floor(i / 4) % 3 - 1) * .13 + (i > 11 ? .06 : 0), fruit[(k + (i > 14 ? 1 : 0)) % 4], [.35, 0, 0]));
    L.push(move(tilt(C, .3), x, .62, .02));
    L.push(bx(.2, .11, .012, x, .66, .29, '#f4f1e8', PRINT, .2), bx(.12, .016, .006, x, .675, .298, '#1d1f22', PRINT, .2));
  }
  L.push(plank(1.5, .05, .06, 0, .56, .22, '#6d5236'), plank(1.5, .05, .06, 0, .7, -.22, '#6d5236'));
  return L;
}
// bundles of split firewood on a rack
function firewood() {
  const L = [...[-.62, .62].flatMap(x => [bx(.05, 1.2, .05, x, .6, -.24, '#3a3f44', IRON), bx(.05, .06, .56, x, .03, 0, '#3a3f44', IRON)]), ...[.14, .58].map(y => bx(1.3, .035, .52, 0, y, 0, '#3a3f44', IRON))];
  for (let s = 0; s < 6; s++) {
    const x = (s % 3 - 1) * .4, y = s < 3 ? .16 : .6;
    for (let i = 0; i < 8; i++) { const lx = x + (i % 3 - 1) * .11 + (hash(s, i) - .5) * .03, ly = y + .06 + Math.floor(i / 3) * .1, r = .05 + hash(i, s) * .012; L.push(cy(r, r, .44, lx, ly, 0, ['#8a6b47', '#6d5033', '#9c7c55'][i % 3], WOOD, 7, H), cy(r * .88, r * .88, .446, lx, ly, 0, '#d6b98c', WOOD, 7, H)); }
    L.push(bx(.37, .05, .012, x, y + .17, .228, '#e8e2cf', PRINT), bx(.012, .3, .012, x - .1, y + .14, .225, '#c8102e', PRINT));
  }
  L.push(decal(.5, .25, 'work', 0, 1.14, -.21), bx(.54, .28, .02, 0, 1.14, -.225, '#e8761e'), snow(1.35, .09, .5, 0, 1.0, -.02, 0, 4));
  return L;
}
// bags of road salt on a skid
function saltBags() {
  const L = [...pallet(0)];
  const col = ['#e8e4d8', '#2f6fa8', '#e8e4d8'];
  for (let i = 0; i < 11; i++) { const layer = Math.floor(i / 4), x = (i % 2 ? .27 : -.27) + (hash(i, 2) - .5) * .09, z = (i % 4 < 2 ? .22 : -.22) + (hash(2, i) - .5) * .07, y = .21 + layer * .13, ry = (hash(i, 5) - .5) * .35; L.push(bx(.5, .13, .4, x, y, z, col[layer], PLASTIC, 0, ry), bx(.24, .012, .2, x, y + .066, z, layer === 1 ? '#e8e4d8' : '#d9531e', PRINT, 0, ry)); }
  L.push(snow(.9, .08, .7, .1, .55, -.05, 0, 3));
  return L;
}
// windshield washer jugs, stacked on a flat
function jugs() {
  const L = [bx(1.0, .1, .56, 0, .05, 0, '#2d3033', PLASTIC)];
  for (let layer = 0; layer < 3; layer++) for (let i = 0; i < (layer === 2 ? 3 : 5); i++) {
    const x = (i - 2) * .19 + (layer === 2 ? .06 : 0), y = .1 + layer * .31;
    if (layer && hash(i, layer, 3) < .22) continue;
    const turn = (hash(i, layer, 9) - .5) * .5;
    for (const z of [-.13, .13]) L.push(bx(.165, .28, .22, x, y + .14, z, ['#476f96', '#3f668c', '#52779c'][(i + layer) % 3], [.28, .02, 0]).translate(-x, 0, -z).rotateY(turn).translate(x, 0, z), cy(.028, .028, .05, x + .04, y + .3, z + .05, '#c9b23a', PLASTIC, 8));
    L.push(bx(.11, .1, .006, x, y + .14, .25, '#d9d5ca', PRINT), bx(.08, .022, .008, x, y + .16, .251, '#a9562f', PRINT));
  }
  L.push(bx(1.02, .012, .02, 0, .72, .26, '#3a3f44', IRON));
  return L;
}
function clothesRack() {
  const L = [...[-.75, .75].flatMap(x => [tube([[x, 0, .28], [x, .1, 0], [x, 1.55, 0]], .018, '#9aa1a7', STEEL, 8), tube([[x, 0, -.28], [x, .1, 0]], .018, '#9aa1a7', STEEL, 2)]), cy(.016, .016, 1.54, 0, 1.55, 0, '#9aa1a7', STEEL, 8, 0, 0, H)];
  const col = ['#2c3547', '#5c302b', '#414c3a', '#8a7350', '#4a4a50', '#2a2b2e', '#354b4f'];
  for (let i = 0; i < 9; i++) { const x = -.6 + i * .15 + (hash(i, 4) - .5) * .04, c = col[i % 7], len = .62 + hash(4, i) * .28, ry = (hash(i, 8) - .5) * .25;
    L.push(tube([[x, 1.56, -.2], [x, 1.5, 0], [x, 1.56, .2]], .007, '#6d5236', WOOD, 4, 4), taper(bx(.07, len, .36, 0, 1.45 - len / 2, 0, c, [.95, 0, 0]), 1.45 - len, 1.45, 1.18).rotateY(ry).translate(x, 0, 0),
      ...[-1, 1].map(k => bx(.045, .56, .09, 0, 1.16, k * .235, c, [.95, 0, 0], k * -.16).rotateY(ry).translate(x, 0, 0))); }
  L.push(bx(.3, .2, .012, 0, 1.73, 0, '#f4d21c', PRINT), bx(.2, .03, .016, 0, 1.75, 0, '#1d1f22', PRINT), cy(.008, .008, .1, 0, 1.6, 0, '#9aa1a7', STEEL, 5));
  return L;
}

// ---- behind and beside the shops
function pallet(y0 = 0, x = 0, z = 0, ry = 0, seed = 1) {
  const col = i => ['#a98a62', '#8f7453', '#b59a72', '#7f684c'][(seed + i) % 4], L = [];
  for (let i = 0; i < 6; i++) L.push(plank(1.18, .022, .13, 0, y0 + .133, -.435 + i * .174, col(i), 0, 0, 0, i + seed));
  for (const px of [-.54, 0, .54]) for (const pz of [-.43, 0, .43]) L.push(bx(.095, .085, .1, px, y0 + .079, pz, col(1), WOOD));
  for (const pz of [-.43, 0, .43]) L.push(plank(1.18, .022, .1, 0, y0 + .025, pz, col(2), 0, 0, 0, seed + pz * 9));
  return move(L, x, 0, z, ry);
}
const pallets = () => [pallet(0, 0, 0, .03, 1), pallet(.146, .04, -.02, -.07, 2), pallet(.292, -.03, .03, .12, 3), pallet(.438, .02, .0, -.02, 0),
  move(tilt(move(pallet(0, 0, 0, 0, 2), 0, 0, 0), -1.33), .1, .52, .66, .06), snow(1.0, .07, .8, .05, .59, -.03, .1, 3)];
function boxes() {
  const L = [], card = ['#a67c4e', '#96704a', '#b08a5a'];
  const box = (w, h, d, x, y, z, ry, i) => L.push(bx(w, h, d, x, y + h / 2, z, card[i % 3], [.92, 0, 0], 0, ry), bx(.06, .008, d * 1.01, x, y + h + .002, z, '#cbb488', [.3, 0, 0], 0, ry), decal(w * .4, h * .45, 'posterB', x + Math.sin(ry) * (d / 2 + .004), y + h * .5, z + Math.cos(ry) * (d / 2 + .004), ry));
  box(.62, .46, .5, -.2, 0, 0, .12, 0); box(.5, .38, .46, .38, 0, .08, -.3, 1); box(.42, .34, .4, -.16, .46, -.02, -.2, 2);
  L.push(bx(.6, .03, .5, .34, .42, .1, card[2], [.92, 0, 0], .12, -.3, -.2), bx(.02, .75, .85, -.62, .34, -.05, card[1], [.92, 0, 0], 0, 0, -.24), snow(.4, .05, .35, -.16, .8, -.02, 0, 2));
  return L;
}
function crates() {
  const L = [], col = ['#1f5fa8', '#c23b22', '#2f7d4a', '#d99a1c'];
  const crate = (x, y, z, ry, c) => {
    const C = [bx(.34, .03, .34, 0, .015, 0, c, PLASTIC)];
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) C.push(bx(.035, .28, .035, sx * .155, .14, sz * .155, c, PLASTIC));
    for (const y2 of [.09, .18, .27]) for (const s of [-1, 1]) C.push(bx(.33, .028, .018, 0, y2, s * .162, c, PLASTIC), bx(.018, .028, .33, s * .162, y2, 0, c, PLASTIC));
    L.push(move(C, x, y, z, ry));
  };
  crate(-.2, 0, 0, .1, col[0]); crate(-.19, .29, .01, -.06, col[1]); crate(-.2, .58, 0, .18, col[0]); crate(.22, 0, .05, -.4, col[3]); crate(.2, .29, .06, -.3, col[2]); crate(.56, 0, -.06, .6, col[1]);
  return L;
}
// wall-hung air conditioner and its conduit, gas meter beside it
function acUnit() {
  const L = [bx(.82, .6, .34, 0, 1.05, .22, '#cfd0cb'), ...[-.3, .3].map(x => bx(.05, .05, .42, x, .73, .2, '#55595d', IRON)), cy(.23, .23, .03, -.12, 1.05, .39, '#22252a', IRON, 18, H), ring(.24, .012, -.12, 1.05, .405, '#8d949a', STEEL)];
  for (let k = -3; k <= 3; k++) L.push(bx(.44, .012, .012, -.12, 1.05 + k * .06, .415, '#8d949a', STEEL));
  L.push(tube([[.38, .9, .1], [.55, .8, .06], [.55, .1, .05]], .022, '#b9bdc0', STEEL, 10), bx(.34, .3, .18, .9, .62, .1, '#8d949a', STEEL), cy(.07, .07, .03, .9, .65, .21, '#e9e9e4', GLASS, 12, H),
    tube([[.72, 0, .09], [.72, .6, .09], [.76, .62, .09]], .025, '#d9a520', PAINT, 8), tube([[1.05, .62, .09], [1.16, .62, .07], [1.16, 1.9, .03]], .022, '#8d949a', STEEL, 10), snow(.86, .08, .36, 0, 1.35, .22, 0, 2));
  return L;
}
function propane() {
  const cage = '#c9ccd0', L = [bx(1.36, .06, .66, 0, .07, 0, '#55595d', IRON), bx(1.36, .05, .66, 0, 1.62, 0, '#8d949a', STEEL), ...[-.66, .66].flatMap(x => [-.3, .3].map(z => bx(.045, 1.6, .045, x, .82, z, cage, STEEL)))];
  for (let k = -7; k <= 7; k++) L.push(cy(.007, .007, 1.55, k * .086, .84, .31, cage, STEEL, 5));
  for (let k = -3; k <= 3; k++) for (const x of [-.665, .665]) L.push(cy(.007, .007, 1.55, x, .84, k * .086, cage, STEEL, 5));
  L.push(bx(1.34, .025, .03, 0, .85, .31, cage, STEEL), bx(1.3, .035, .6, 0, .85, 0, '#8d949a', STEEL));
  for (const y of [.1, .87]) for (let i = 0; i < 4; i++) { const x = -.46 + i * .31; L.push(lathe([[.1, 0], [.14, .05], [.145, .36], [.12, .44], [.05, .47], [0, .475]], x, 0, (i + (y > .5)) % 3 ? '#e2e3e0' : '#9aa1a7', PAINT, 12).translate(0, y, 0), ring(.07, .012, x, y + .5, 0, '#55595d', IRON, 0, H)); }
  L.push(decal(1.1, .55, 'propane', 0, 1.93, .33), bx(1.16, .6, .03, 0, 1.93, .3, '#e9e6dc'), ...[-.3, .3].map(x => bx(.12, .1, .02, x, .5, .33, '#d9d6cc', PRINT)), snow(1.3, .12, .62, 0, 1.65, -.02, 0, 5), snow(1.8, .1, .5, 0, 0, -.3, 0, 3));
  return L;
}
function iceBox() {
  return [
    bx(1.5, .1, .7, 0, .05, 0, '#3a3f44', IRON), bx(1.56, 1.55, .76, 0, .89, 0, '#e6ecef', [.3, .1, 0]), bx(1.62, .14, .82, 0, 1.73, 0, '#0b5394'),
    ...[-.38, .38].flatMap(x => [bx(.7, 1.12, .035, x, .72, .395, '#cfd8de', [.25, .4, 0]), bx(.04, .3, .045, x - Math.sign(x) * .27, .8, .43, '#8d949a', STEEL)]),
    decal(1.4, .46, 'ice', 0, 1.47, .388), bx(.012, 1.14, .02, 0, .72, .415, '#55595d', IRON), snow(1.5, .14, .72, 0, 1.8, 0, 0, 2), snow(2.0, .12, .5, .1, 0, -.35, 0, 7),
  ];
}
function vending() {
  return [
    bx(.92, .1, .72, 0, .05, 0, '#1d1f22', IRON), bx(.96, 1.74, .76, 0, .97, 0, '#8e0f18', [.32, .3, 0]),
    decal(.86, 1.64, 'vend', 0, .99, .385, 0, LIT), bx(.6, .14, .03, -.1, .3, .39, '#101214', PLASTIC),
    tube([[.4, .4, -.38], [.5, .05, -.42], [.9, .02, -.44]], .012, '#141517', PLASTIC, 8), snow(.96, .1, .76, 0, 1.84, 0, 0, 3),
  ];
}
function cart(x = 0, z = 0, ry = 0, tag = '#c8102e') {
  const w = '#b9bec3', L = [], S = [.3, .9, 0];
  const t = (a, b, r = .006) => L.push(tube([a, b], r, w, S, 1, 4));
  // basket: wider and higher at the back than at the nose
  const at = (u, v, side) => [side * (.2 + .07 * u), .52 + v * (.34 + .1 * u) - .04 * u, .4 - u * .82];
  for (const side of [-1, 1]) { for (let v = 0; v <= 3; v++) t(at(0, v / 3, side), at(1, v / 3, side)); for (let u = 0; u <= 7; u++) t(at(u / 7, 0, side), at(u / 7, 1, side)); }
  for (let v = 0; v <= 3; v++) { t(at(0, v / 3, -1), at(0, v / 3, 1)); t(at(1, v / 3, -1), at(1, v / 3, 1)); }
  for (let u = 0; u <= 7; u++) t(at(u / 7, 0, -1), at(u / 7, 0, 1));
  for (let k = -2; k <= 2; k++) { t([k * .08, .52, .4], [k * .08, .86, .4]); t([k * .1, .48, -.42], [k * .1, .92, -.42]); }
  L.push(tube([[-.26, .96, -.44], [-.26, 1.0, -.52], [.26, 1.0, -.52], [.26, .96, -.44]], .016, tag, PLASTIC, 8));
  for (const side of [-1, 1]) { L.push(tube([[side * .22, .09, .32], [side * .2, .26, .2], [side * .24, .26, -.34], [side * .27, .96, -.44]], .013, '#8d949a', STEEL, 12, 5), tube([[side * .24, .26, -.34], [side * .26, .09, -.38]], .013, '#8d949a', STEEL, 2, 5));
    for (const z2 of [.34, -.4]) L.push(cy(.062, .062, .035, side * (z2 > 0 ? .22 : .26), .062, z2, '#17181a', PLASTIC, 10, 0, 0, H)); }
  return move(L, x, 0, z, ry);
}
// the trolley bay: two rails and a sign, a few carts left in it
function corral() {
  const L = [], g = '#2f6b4a';
  for (const x of [-.85, .85]) L.push(tube([[x, 0, -1.5], [x, .9, -1.5], [x, .9, 1.5], [x, 0, 1.5]], .032, g, PAINT, 30, 8), cy(.025, .025, .9, x, .45, 0, g, PAINT, 8), tube([[x, .45, -1.5], [x, .45, 1.5]], .022, g, PAINT, 1, 6));
  L.push(cy(.03, .03, 2.2, -.85, 1.1, -1.5, g, PAINT, 8), decal(.6, .3, 'work', -.85, 2.3, -1.47), decal(.6, .3, 'work', -.85, 2.3, -1.53, Math.PI), bx(.64, .34, .03, -.85, 2.3, -1.5, '#e9e9e4'),
    cart(.3, -.8, .04), cart(.31, -.42, -.02), cart(.28, -.02, .03), cart(-.36, .65, .5, '#1565c0'), snow(.5, .1, 3.0, -.95, 0, 0, 0, 3));
  return L;
}
function priceBoard() {
  const L = [...[-.62, .62].map(x => bx(.13, 2.1, .13, x, 1.05, 0, '#8d949a', STEEL)), bx(1.9, .1, .5, 0, .05, 0, '#8f8d86', STONE), bx(1.7, 2.14, .24, 0, 3.14, 0, '#d9dcde'), bx(1.78, .1, .3, 0, 4.24, 0, '#c8102e')];
  for (const s of [1, -1]) L.push(decal(1.6, 2.04, 'price', 0, 3.14, s * .126, s < 0 ? Math.PI : 0, LIT));
  L.push(snow(1.8, .12, .34, 0, 4.29, 0, 0, 2), snow(2.4, .18, .9, 0, 0, 0, 0, 5));
  return L;
}
// a yellow steel post filled with concrete, guarding a door or a meter
const guard = () => [cy(.085, .085, 1.0, 0, .5, 0, '#e0b01c', PAINT, 14), lathe([[.085, 1.0], [.06, 1.05], [0, 1.065]], 0, 0, '#e0b01c'), cy(.088, .088, .07, 0, .82, 0, '#1d1f22', PAINT, 14), cy(.12, .14, .06, 0, .03, 0, '#77736d', STONE, 14), snow(.34, .07, .34, 0, 0, 0, 0, 2)];
// a bicycle, standing on y = 0 along x
function bike(col, lean = 0) {
  const L = [], t = (a, b, c = col, r = .019) => L.push(tube([a, b], r, c, PAINT, 1, 6));
  const rear = [-.53, .34, 0], front = [.55, .34, 0], bb = [-.07, .3, 0], seat = [-.2, .8, 0], head = [.37, .79, 0];
  for (const w of [rear, front]) { L.push(ring(.32, .022, w[0], w[1], 0, '#17181a', PLASTIC), ring(.292, .008, w[0], w[1], 0, '#aeb4b9', STEEL), cy(.02, .02, .09, w[0], w[1], 0, '#55595d', IRON, 8, H)); for (let i = 0; i < 8; i++) L.push(bx(.58, .004, .004, w[0], w[1], 0, '#aeb4b9', STEEL, 0, 0, i * Math.PI / 8)); }
  t(bb, seat); t(bb, head); t([-.17, .72, 0], head); t(bb, rear, col, .013); t([-.17, .72, 0], rear, col, .013); t(head, front, '#5d6064', .015); t(head, [.33, .95, 0], '#5d6064', .014);
  L.push(tube([[.3, .93, -.24], [.34, .96, -.12], [.34, .96, .12], [.3, .93, .24]], .013, '#1c1c1c', PLASTIC, 10), bx(.25, .045, .1, -.22, .845, 0, '#1a1a1a', PLASTIC), ring(.09, .012, bb[0], bb[1], .035, '#777d82', STEEL), bx(.03, .012, .2, bb[0] + .06, .26, 0, '#777d82', STEEL), snow(.26, .06, .11, -.22, .865, 0, 0, 8));
  return tilt(L, lean);
}

// a park picnic table, seats both sides
function picnic() {
  const L = [], c = i => ['#8a6441', '#7a573a', '#94704c'][i % 3];
  for (let i = 0; i < 5; i++) L.push(plank(1.85, .045, .14, 0, .76, -.3 + i * .15, c(i), 0, 0, 0, i));
  for (const z of [-.68, .68]) for (let i = 0; i < 2; i++) L.push(plank(1.85, .045, .13, 0, .45, z + (i - .5) * .145, c(i + 1), 0, 0, 0, i + 5));
  for (const x of [-.68, .68]) L.push(bx(.07, .07, 1.62, x, .4, 0, '#2c2f33', IRON), bx(.07, .07, .72, x, .72, 0, '#2c2f33', IRON), ...[-1, 1].map(s => bx(.07, .86, .07, x, .37, s * .4, '#2c2f33', IRON, -s * .5)));
  L.push(snow(1.8, .12, .66, 0, .785, 0, 0, 3), snow(1.6, .07, .24, .1, .47, .68, 0, 6), snow(2.3, .1, 1.7, 0, 0, 0, 0, 8));
  return L;
}

// a 20-ft corrugated steel shipping container (no real logos), doors facing +z
function container(col, dark, seed = 1) {
  const w = 2.44, h = 2.59, l = 6.06, L = [
    bx(w - .08, h - .14, l - .08, 0, h / 2, 0, col, [.55, .42, 0]),
    // corner posts and top/bottom rail frames
    ...[-1, 1].flatMap(sx => [-1, 1].map(sz => bx(.13, h, .13, sx * (w / 2 - .065), h / 2, sz * (l / 2 - .065), dark, [.48, .55, 0]))),
    ...[-1, 1].map(sx => bx(.11, .13, l, sx * (w / 2 - .055), h - .065, 0, dark, [.48, .55, 0])),
    ...[-1, 1].map(sx => bx(.11, .13, l, sx * (w / 2 - .055), .065, 0, dark, [.48, .55, 0])),
    ...[-1, 1].map(sz => bx(w, .13, .11, 0, h - .065, sz * (l / 2 - .055), dark, [.48, .55, 0])),
    ...[-1, 1].map(sz => bx(w, .13, .11, 0, .065, sz * (l / 2 - .055), dark, [.48, .55, 0])),
  ];
  // corrugated vertical side ribs & roof ribs (subtle 3D steel silhouette, zero logos)
  for (let z = -2.62; z <= 2.62; z += .38) {
    for (const sx of [-1, 1]) L.push(bx(.045, h - .28, .16, sx * (w / 2 - .02), h / 2, z, col, [.52, .45, 0]));
    L.push(bx(w - .24, .035, .18, 0, h - .02, z, dark, [.58, .38, 0]));
  }
  // recessed double rear doors at +z with center seam & vertical steel lock bars
  L.push(bx(.03, h - .30, .04, 0, h / 2, l / 2 - .02, '#1f2326', IRON));
  for (const bx0 of [-.36, -.12, .12, .36]) L.push(cy(.018, .018, h - .34, bx0, h / 2, l / 2 + .018, '#8d949a', STEEL, 6));
  // subtle weathering/wear patches & corner castings
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (const y of [.07, h - .07]) L.push(bx(.16, .14, .16, sx * (w / 2 - .06), y, sz * (l / 2 - .06), '#2f3338', IRON));
  L.push(snow(w - .14, .14, l - .2, 0, h, 0, 0, seed + 1), snow(w + .65, .14, l + .65, 0, 0, 0, 0, seed + 4));
  return L;
}
// precast concrete Jersey barrier (2.6 m along x, sloped profile, forklift slots, reflector tab)
function jersey(seed = 1) {
  const c = '#9d988f', cD = '#848078', L = [
    bx(2.6, .24, .62, 0, .12, 0, cD, STONE),
    bx(2.6, .34, .40, 0, .41, 0, c, STONE),
    bx(2.6, .28, .20, 0, .71, 0, c, STONE),
    ...[-1, 1].map(sx => bx(.06, .08, .22, sx * .92, .72, 0, '#d89c1c', PAINT)),
    ...[-1, 1].map(sx => bx(.22, .11, .64, sx * .72, .055, 0, '#2a2d30', IRON)),
    snow(2.5, .09, .24, 0, .85, 0, 0, seed), snow(2.85, .12, .95, 0, 0, 0, 0, seed + 3),
  ];
  return L;
}

// tall industrial galvanized chain-link security fence bay (3.0 m wide x 2.3 m high + angled outrigger arms & 3 wire strands)
function indFence(seed = 1) {
  const c = '#737980', w = 3.0, h = 2.30, L = [];
  for (const x of [-1.5, 1.5]) {
    L.push(cy(.042, .042, h + .04, x, h / 2, 0, c, STEEL, 8), ball(.052, x, h + .05, 0, c, STEEL));
    // 45-degree angled top outrigger arm pointing outward (-z)
    L.push(tube([[x, h - .02, 0], [x, h + .34, -.26]], .024, c, STEEL, 2, 6));
  }
  for (const [y, r] of [[.08, .020], [1.18, .022], [h - .02, .028]]) L.push(cy(r, r, w, 0, y, 0, c, STEEL, 8, 0, 0, H));
  // 3 horizontal tensioned security wires on outrigger arms
  for (const t of [.36, .68, 1.0]) L.push(cy(.008, .008, w, 0, h - .02 + .36 * t, -.26 * t, '#9aa1a7', STEEL, 5, 0, 0, H));
  // square-ish industrial diamond mesh panels (4 across x 3 high)
  for (const y of [.45, 1.17, 1.89]) {
    for (let k = 0; k < 4; k++) L.push(decal(.75, .73, 'link', -1.125 + k * .75, y, 0, 0, [.45, .65, 0], 0, 0, true));
  }
  L.push(snow(w, .12, .46, 0, 0, 0, 0, seed + 5));
  return L;
}
// matching 3.0 m tall industrial chain-link gate leaf swung open inward (+z) so 12 m driveways stay clear
function indGate(side = 1) {
  const c = '#697077', h = 2.30, w = 2.95, L = [];
  // hinge post on edge side
  L.push(cy(.052, .052, h + .14, side * -1.5, (h + .14) / 2, 0, c, STEEL, 8), ball(.062, side * -1.5, h + .15, 0, c, STEEL));
  const G = [];
  const x0 = side * -1.5, x1 = side * (-1.5 + w), xm = (x0 + x1) * .5;
  for (const x of [x0, x1]) G.push(cy(.028, .028, h - .14, x, h / 2 + .02, 0, c, STEEL, 6));
  for (const y of [.12, 1.18, h - .06]) G.push(cy(.026, .026, w, xm, y, 0, c, STEEL, 6, 0, 0, H));
  G.push(tube([[x0, .14, 0], [x1, h - .08, 0]], .018, c, STEEL, 2, 5));
  for (const y of [.48, 1.18, 1.88]) for (let k = 0; k < 4; k++) G.push(decal(.73, .70, 'link', x0 + side * (.37 + k * .73), y, 0, 0, [.45, .65, 0], 0, 0, true));
  // pivot inward (+z) around hinge post x0
  const ang = side * -1.18;
  for (const g of G.flat()) if (g) L.push(g.translate(-x0, 0, 0).rotateY(ang).translate(x0, 0, 0));
  return L;
}

export const ROAD_KINDS = {
  containerA: [() => container('#7d3e32', '#5b2d24', 1), 200, 48, { near: 42 }],
  containerB: [() => container('#385561', '#273c45', 3), 200, 48, { near: 42 }],
  containerC: [() => container('#4e5950', '#38403a', 5), 200, 44, { near: 42 }],
  trailerA: [() => trailer(0), 420, 40, { near: 60, shade: 0, cast: 110 }], trailerB: [() => trailer(1), 420, 40, { near: 60, shade: 0, cast: 110 }], trailerC: [() => trailer(2), 420, 40, { near: 60, shade: 0, cast: 110 }],
  jersey: [() => jersey(2), 140, 72, { near: 30 }],
  indFence: [() => indFence(2), 185, 280, { near: 42, shade: .25 }],
  indGateL: [() => indGate(1), 185, 16, { near: 42, shade: .25 }],
  indGateR: [() => indGate(-1), 185, 16, { near: 42, shade: .25 }],
  picnic: [picnic, 150, 30, { low: true }],
  trash: [() => wheelie('#26292d', '#1b1d20', 'G'), 80, 40, { low: true }], recycle: [() => wheelie('#1d4f9c', '#17407f'), 80, 40, { low: true }],
  dumpA: [() => dumpster('#2f4f3b'), 130, 28, { low: true, near: 36 }], dumpB: [() => dumpster('#5a3a2c'), 130, 18, {}],
  paystation: [paystation, 80, 20], posterWall: [() => posterWall(1), 55, 16, { shade: 0 }], posterWall2: [() => posterWall(3), 55, 16, { shade: 0 }], posterPost: [posterPost, 75, 16],
  cone: [() => cone(), 70, 40, { near: 18 }], barrel: [barrel, 100, 24], barricade: [barricade, 90, 16], meshPanel: [meshPanel, 85, 20, { shade: .35 }], closedSign: [closedSign, 70, 6], scaffold: [scaffold, 150, 4, { near: 45 }],
  litterA: [litterA, 30, 45, { near: 16, shade: 0 }], litterB: [litterB, 30, 45, { near: 16, shade: 0 }],
  leaves: [() => leaves(2), 38, 60, { near: 18, shade: 0, when: 'bare' }], leaves2: [() => leaves(7), 38, 60, { near: 18, shade: 0, when: 'bare' }],
  grit: [() => grit(3), 36, 70, { near: 17, shade: 0, when: 'snow' }], grit2: [() => grit(9), 36, 70, { near: 17, shade: 0, when: 'snow' }],
  patio: [() => patio(0), 80, 10, { when: 'bare' }], patio2: [() => patio(1), 80, 10, { when: 'bare' }],
  flowers: [flowers, 60, 10, { when: 'bare' }], produce: [produce, 60, 10, { when: 'bare' }], firewood: [firewood, 70, 10, { when: 'snow' }], saltBags: [saltBags, 70, 10, { when: 'snow' }], jugs: [jugs, 70, 10, { when: 'snow' }], clothes: [clothesRack, 60, 8, { when: 'bare' }],
  pallets: [pallets, 90, 36], pallet: [() => pallet(0), 60, 24], boxes: [boxes, 60, 32], crates: [crates, 60, 32], acUnit: [acUnit, 80, 24, { shade: 0 }],
  propane: [propane, 90, 8], iceBox: [iceBox, 90, 8, { low: true }], vending: [vending, 80, 8], cart: [() => cart(), 70, 30, { near: 22 }], corral: [corral, 110, 8, { near: 26 }], priceBoard: [priceBoard, 220, 6, { low: true, near: 50 }], guard: [guard, 70, 40],
  bikeLean: [() => bike('#1f5f8c', -.2), 60, 14, { shade: .25 }], bikeStand: [() => [bike('#b0342a'), bx(.02, .42, .02, -.12, .19, .14, '#2a2d30', IRON, .62)], 60, 14, { shade: .35 }],
};
