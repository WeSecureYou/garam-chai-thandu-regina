// The chemist: white and bright under a tiled ceiling. The dispensary fills the back wall behind a lit red band, a dark
// glossy beauty hall with lamps in its shelves stands on the right, low white shelving and vitamins on the left.
import * as THREE from 'three';
import { canvasTex, write } from './roomkit.js';
import { P, gondola, endcap, wallBay, fridges, board, hanging, stock } from './roomparts.js';
import { MENUS, drawSign } from './brands.js';
import { LEAN } from './lean.js';

export function* pharmacyRoom(I, o, K) {
  const b = I.b, w = 15, d = 14, h = 3.35, L = MENUS.pharm, r = K.r, RED = b.bg === '#f4f1ea' || b.bg === '#ffffff' ? b.acc : b.bg, W = 'gloss:#f4f6f6', cz = -d / 2 + 2.75;
  I.sound = 'quiet'; I.look = { level: 4.2, bounce: .7, tint: '#f6faff', air: '#f8fbff', ground: '#aab0b2', mirror: 7 };
  K.shell({ w, d, h, floor: 'vinyl:#e6e9e8', walls: { n: 'paint:#e4eaeb', e: 'paint:#1c1b20', all: 'paint:#eef1f0' }, ceil: 'ceiltile', base: '#8c9396', open: true });
  K.storefront({ frame: '#c4c9cc', sill: .12, top: 2.7, door: 2, mat: '#3a1518' });
  K.wear([[0, d / 2 - 1, 0, cz + 1.2, 1], [-3.4, 3.4, -3.4, -3, .6], [0, 2, 4.6, 1, .8]], .55);
  for (const x of [-5.4, -1.8, 1.8]) for (const z of [-5.4, -2.7, 0, 2.7, 5.4]) { K.tube(x, h + .012, z, .58, 1.18, '#fbfdff', 2.2, 1.55); I.box(.62, .012, 1.22, I.mat('#d9dcdc', .5), x, h - .004, z, 0, 0); }
  yield;
  // ----- the dispensary: a dropped white bulkhead with the lit band, the raised counter, walls of cartons
  K.box(10.4, h - 2.5, 1.5, W, -1.2, 2.5, cz + .1, 0, .01); board(K, 10.3, .52, 'ફાર્મસી · PHARMACY', RED, '#ffffff', -1.2, 2.84, cz + .862, 0, .75); I.box(10.4, .02, .05, I.mat('#ffffff', 1, 0, 2), -1.2, 2.48, cz + .8, 0, 0); for (let k = 0; k < 5; k++) K.light(-5.4 + k * 2.1, 2.44, cz + .75, '#ffffff', .8, .8);
  for (let k = 0; k < 6; k++) { K.pot(-5.6 + k * 1.75, 2.5, cz + .2, '#ffffff', .7); }
  K.box(7.6, .92, .62, W, -1.6, .08, cz, 0, .03); I.box(7.5, .08, .54, I.mat('#33383b', .6), -1.6, 0, cz, 0, 0); K.box(7.7, .05, .82, 'stone:#f2f2ee', -1.6, 1, cz + .04, 0, .02); I.box(7.62, .16, .02, I.mat(RED, .35), -1.6, .72, cz + .315, 0, .004); K.solid(-1.6, cz, 7.7, .82);
  for (const x of [-4.4, -1.6, 1.2]) { for (const u of [-.62, .62]) K.box(.03, 1.15, .5, 'gloss:#dfe5e6', x + u, 1.05, cz + .05, 0, .006); I.glassAt(1.2, .72, x, 1.72, cz + .28); I.box(1.24, .03, .04, I.mat('#c4cbce', .25, .8), x, 2.08, cz + .28, 0, 0); board(K, .95, .16, x < -3 ? 'લેવા માટે · PICK UP' : x < 0 ? 'આપવા માટે · DROP OFF' : 'સલાહ · CONSULT', '#ffffff', RED, x, 2.22, cz + .29, 0, .35); I.box(.36, .26, .03, I.mat('#1d2125', .4), x - .2, 1.3, cz - .08, 0, .01); I.box(.05, .22, .05, I.mat('#1d2125', .4), x - .2, 1.05, cz - .1, 0, 0); I.box(.08, .03, .16, I.mat('#1d2125', .4), x + .34, 1.05, cz + .3, 0, .008); K.goods('box', 'med' + (x > 0 ? 2 : 4), x + .1, 1.05, cz + .22, .13, .075, .09, .3); yield; }
  for (const [k, x] of [-4.55, -1.6, 1.35].entries()) { wallBay(K, x, -d / 2 + .02, 2.9, 0, { h: 2.35, levels: 7, depth: .34, want: l => (l + k) % 3 ? P.med : P.pill, steel: 'gloss:#eef1f1', back: 'paint:#dfe5e6', glow: '#ffffff', tags: false }); yield; }
  K.box(5.4, .9, .5, W, -1.6, 0, cz - 1.05, 0, .01); for (let k = 0; k < 14; k++) K.goods(k % 3 ? 'jar' : 'box', k % 3 ? 'pill' + k % 2 : 'med' + k % 8, -4 + k * .36, .9, cz - 1.05 + (r() - .5) * .2, k % 3 ? .06 : .12, k % 3 ? .1 : .07, .07, r() * 6); I.hard(-1.6, cz - 1.05, 5.4, .5);
  yield;
  // ----- the beauty hall: black floor, lit shelves along the wall, two glowing islands with stools
  const bx = 5.35, DK = 'gloss:#17161a'; K.box(4.1, .008, 8.8, 'stone:#26252a', bx + .05, 0, 1.6, 0, 0); K.box(4.2, .3, 9, DK, bx, h - .3, 1.6, 0, 0); for (let k = 0; k < 4; k++) for (const u of [-1.1, .7]) K.pot(bx + u, h - .3, -1.9 + k * 2.3, '#ffe9d2', 1.5);
  for (let k = 0; k < 3; k++) { const z = -1.3 + k * 2.75; wallBay(K, w / 2 - .02, z, 2.55, -Math.PI / 2, { h: 2.25, levels: 6, depth: .32, want: l => l > 3 ? P.perfume : l > 1 ? P.glam : P.glam.concat(P.lotion), steel: DK, back: 'paint:#f3e9e2', glow: '#fff1e2', foot: '#0f0f12', rail: '#caa45a', tags: false }); board(K, 2.5, .34, ['સૌંદર્ય · BEAUTY', 'સુગંધ · FRAGRANCE', 'ત્વચા · SKIN CARE'][k], '#17161a', '#f1d9b8', w / 2 - .36, 2.5, z, -Math.PI / 2, 1); yield; }
  for (const z of [-.6, 3]) {
    K.box(1.15, .86, 1.7, DK, bx - .35, .02, z, 0, .04); I.box(1.12, .02, 1.68, I.mat('#fff3e6', 1, 0, 1.1), bx - .35, .885, z, 0, .02); K.box(1.2, .03, 1.76, W, bx - .35, .905, z, 0, .012); K.box(.5, .34, 1.3, DK, bx - .35, .935, z, 0, .02); I.box(.52, .012, 1.32, I.mat('#fff3e6', 1, 0, 1.4), bx - .35, 1.275, z, 0, 0); K.light(bx - .35, 1.4, z, '#ffe9d6', .3, 0);
    for (const s of [-1, 1]) for (let k = 0; k < 22; k++) K.goods('tube', 'stick' + (k >> 1) % 6, bx - .35 + s * (.4 + (k % 2) * .07), .935, z - .74 + (k >> 1) * .145, .026, .085, .026); for (let k = 0; k < 9; k++) K.goods(k % 2 ? 'jar' : 'bottle', 'glam' + k % 5, bx - .35 + (r() - .5) * .26, 1.29, z - .54 + k * .135, .06, k % 2 ? .1 : .16, .05, r() * 6);
    I.put(new THREE.CylinderGeometry(.13, .13, .012, 26).rotateX(Math.PI / 2), I.mat('#e9f2f5', .02, 1), bx - .75, 1.2, z + .7, .5); I.cyl(.008, .2, I.mat('#caa45a', .25, .9), bx - .75, .93, z + .7); K.solid(bx - .35, z, 1.2, 1.76);
    I.cyl(.17, .06, I.mat('#efe7e2', .6), bx - 1.35, .6, z, .17, 20); I.cyl(.022, .6, I.mat('#caa45a', .25, .9), bx - 1.35, 0, z); I.cyl(.17, .015, I.mat('#caa45a', .25, .9), bx - 1.35, 0, z);
  }
  yield;
  // ----- low white shelving to the left, vitamins along the wall
  for (const [i, x] of [-2.35, -4.75].entries()) { const A = [[P.lotion, P.house], [P.med, P.pill.concat(P.med)]][i]; gondola(K, x, -2.2, 2.9, { h: 1.5, levels: 4, depth: .4, want: s => s > 0 ? A[0] : A[1], steel: 'gloss:#f3f5f5', back: 'paint:#dde3e4', foot: '#c9cfd1', rail: RED }); endcap(K, x, 2.94, i ? P.pill : P.lotion, { w: .8, levels: 4, h: 1.5, steel: 'gloss:#f3f5f5', text: i ? '2 / $9' : 'SALE', bg: '#ffffff', fg: RED }); hanging(K, 1.15, .34, ['શરીર · BODY', 'દવા · MEDICINE'][i], '#ffffff', RED, x, 2.25, 2.7, 0, h); yield; }
  wallBay(K, -w / 2 + .02, .3, 7.4, Math.PI / 2, { h: 2.1, levels: 6, depth: .36, want: l => l % 2 ? P.pill.concat(P.pill, P.med) : P.lotion.concat(P.med), steel: 'gloss:#f3f5f5', back: 'paint:#dde3e4', foot: '#c9cfd1', rail: '#5b8f2a' }); board(K, 4.4, .4, 'વિટામિન · VITAMINS & HEALTH', '#5b8f2a', '#ffffff', -w / 2 + .03, 2.5, .3, Math.PI / 2, .3); yield;
  for (const [x, z, n] of [[-1.4, -.6, 0], [-3.5, 1.2, 1], [-3.5, -1.2, 2], [-5.8, .6, 3], [3.7, 1.2, 4], [6.2, -2.7, 5]]) I.pick(x, z, L[n % L.length]);
  fridges(K, 5.95, -d / 2 + .02, 3, 0, { want: () => P.bottle, sign: 'ઠંડું · COLD DRINKS', bg: '#1d4f86' }); yield;
  // ----- the till by the door, greeting cards, chairs to wait on, the blood pressure machine
  { const x = -4.4, z = d / 2 - 2.5; K.box(2.2, .95, .6, W, x, 0, z, 0, .04); I.box(2.21, .3, .61, I.mat(RED, .35), x, .34, z, 0, .02); K.box(2.35, .045, .76, 'stone:#f2f2ee', x, .95, z, 0, .015); I.box(.36, .26, .03, I.mat('#1d2125', .4), x + .4, 1.2, z - .1, 0, .01); I.box(.05, .2, .05, I.mat('#1d2125', .4), x + .4, 1, z - .12, 0, 0); I.box(.08, .03, .16, I.mat('#1d2125', .4), x + .85, 1, z + .2, 0, .008); for (let k = 0; k < 24; k++) K.goods('box', 'med' + (k * 5) % 8, x - .95 + (k % 8) * .1, .995 + (k >> 3) * .05, z + .22 - (k >> 3) * .07, .085, .04, .05); K.solid(x, z, 2.35, .76); const q = I.staff(o, x, z - .75, 0, 1); I.till2(o, q, x, z + 1); }
  { const x = 2.2, z = d / 2 - 1; for (let l = 0; l < 6; l++) { K.box(1.5, .02, .14, W, x, .3 + l * .26, z + .3 - l * .035, 0, 0); for (let k = 0; k < 10; k++) K.goods('box', ['mag', 'glam1', 'glam3', 'med6'][(k * 3 + l) % 4], x - .66 + k * .147, .32 + l * .26, z + .27 - l * .035, .115, .17, .006, Math.PI, .12); } K.box(1.54, 1.95, .05, W, x, 0, z + .42, 0, .01); K.solid(x, z + .2, 1.54, .5); }
  for (const z of [cz + 1.4, cz + 2.05]) { const x = -w / 2 + .45; K.box(.48, .05, .48, 'fabric:#5b7f8c', x, .43, z, 0, .02); K.box(.05, .5, .48, 'fabric:#5b7f8c', x - .22, .5, z, 0, .02); for (const a of [-1, 1]) for (const e of [-1, 1]) I.box(.025, .43, .025, I.mat('#aab2b5', .25, .85), x + a * .2, 0, z + e * .2, 0, 0); K.shadow(x, z, .5, .5); }
  { const q = I.pic(3.1, .78, canvasTex(1024, 256, g => { g.fillStyle = b.bg; g.fillRect(0, 0, 1024, 256); drawSign(g, 1024, 256, b); }), -w / 2 + .03, 1.5, d / 2 - 1.9, Math.PI / 2, .3); q.material.roughness = .4; }
  I.lamp(-1.6, 2.9, cz + 1.4, '#ffffff', 14, 10); I.lamp(bx - .4, 2.6, 1.6, '#ffe9d2', 14, 9); I.lamp(-4, 3, 1, '#ffffff', 12, 10); yield;
  // ----- people
  const p = I.keeper = I.staff(o, -.9, cz - .62, 0, 0, { coat: '#f4f7f7' }); yield; I.staff(o, -3.6, -d / 2 + .95, Math.PI, 2, { coat: '#f4f7f7' }); I.till2(o, p, -1, cz + 1.1); I.posts([-1.6, cz], [w / 2 - 1.2, -d / 2 + 1.6], [[-3.5, 0], [-1.2, 0], [-5.9, 0]]); yield;
  I.staff(o, bx - 1.1, 1.2, -1.4, 3); yield;
  I.walker([[.6, 4], [.6, cz + 1.4], [-3.5, cz + 1.6], [-3.5, 3.7]], 1, false); yield; I.walker([[3.4, 4.6], [3.4, -2.4], [6.2, -2.6], [3.4, -2.2]], 2, false); if (!LEAN && !K.few) { yield; I.walker([[-1, 3.9], [-5.9, 3.7], [-5.9, -2.9], [-1, -2.9]], 3, false); }
}
