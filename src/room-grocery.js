// The supermarket: an open steel roof with long rows of lamps, polished concrete, one aisle straight ahead between
// packed shelves, fruit and vegetables in wooden crates on the left, bread in the corner, fridges along the back.
import * as THREE from 'three';
import { canvasTex, write } from './roomkit.js';
import { P, gondola, wallBay, fridges, board, hanging, crate } from './roomparts.js';
import { MENUS, drawSign } from './brands.js';
import { LEAN } from './lean.js';

const NAMES = [['1', 'અનાજ · CEREAL', 'BREAKFAST'], ['2', 'ડબ્બા · CANNED', 'SAUCES'], ['3', 'નાસ્તો · SNACKS', 'CHIPS'], ['4', 'પીણાં · DRINKS', 'WATER'], ['5', 'સફાઈ · HOME', 'PAPER']];
const FILL = [[P.cereal, [...P.cereal, ...P.jar]], [P.can, [...P.jar, ...P.can]], [P.crisps, P.crisps], [P.bottle, [...P.bottle, ...P.pop]], [P.house, [...P.paper, ...P.house]]];
// what lies in the crates: shape, skin, size, height
const FRUIT = [['ball', 'apple', .078], ['ball', 'orange', .08], ['ball', 'greenapple', .076], ['spud', 'potato', .085, .062], ['ball', 'tomato', .07, .06], ['ball', 'lemon', .066, .06], ['bell', 'pepper', .09, .1], ['ball', 'onion', .078, .07], ['leaf', 'cabbage', .17, .15], ['ball', 'lime', .056, .052], ['long', 'eggplant', .085, .2], ['spud', 'carrot', .05, .045]];

export function* groceryRoom(I, o, K) {
  const b = I.b, big = !!b.big, w = big ? 25 : 18, d = big ? 20 : 17, h = big ? 5.4 : 4.4, L = MENUS[b.menu] || MENUS.grocery, r = K.r, z0 = -d / 2 + 2.9, z1 = d / 2 - 6.6;
  I.sound = 'store'; I.look = { level: 3.3, bounce: .62, tint: '#fdf6e8', air: '#fff8ee', ground: '#8d8a84', mirror: 8 };
  K.shell({ w, d, h, floor: 'terrazzo:#c9c6be', walls: { n: 'paint:#e9e6dd', w: 'paint:#dfe4d6', all: 'paint:#ebe8e0' }, ceil: 'deck:#d9dbda', base: '#54585b', open: true });
  K.storefront({ frame: '#555b60', sill: .3, top: 3, door: 2.4, mat: '#2d3033' });
  K.wear([[0, d / 2 - 1, 0, z0, 1.2], [-w * .4, z1 + 1.4, w * .4, z1 + 1.4, 1.1], [-w * .33, z1, -w * .33, z0, .8], [w * .2, d / 2 - 2, w * .2, z1, .8]], .8);
  yield;
  // ----- roof: open joists, ducts and three continuous rows of lamps to each side
  const steel = I.mat('#c9ccca', .6, .3);
  for (let z = -d / 2 + 1.2; z < d / 2; z += 2.4) { I.box(w, .05, .06, steel, 0, h - .12, z, 0, 0); I.box(w, .04, .05, steel, 0, h - .5, z, 0, 0); for (let x = -w / 2 + .4; x < w / 2 - .4; x += .8) for (const s of [-1, 1]) I.put(new THREE.BoxGeometry(.022, .53, .022), steel, x + .2 + s * .2, h - .3, z, 0, 0, s * .82); }
  I.put(new THREE.CylinderGeometry(.32, .32, w - 2, 18).rotateZ(Math.PI / 2), I.mat('#cfd3d4', .35, .7), 0, h - .85, -d / 2 + 1.7); yield;
  const aisles = big ? [-3.1, 0, 3.1, 6.2] : [-3.1, 0, 3.1], racks = big ? [-4.65, -1.55, 1.55, 4.65, 7.75] : [-4.65, -1.55, 1.55, 4.65];
  for (const x of [-w / 2 + 2.6, ...aisles, big ? 9.6 : 6.6]) for (let k = 0, n = Math.floor((d - 1.6) / 2.6); k < n; k++) K.tube(x, h - .62, -d / 2 + 1.6 + k * 2.6 + 1.2, .16, 2.35, '#fffaf0', 3, 1.9);
  yield;
  // ----- five aisles of real shelving, each with its own kind of goods
  for (const [i, x] of racks.entries()) {
    const [A, B] = FILL[i % 5]; gondola(K, x, z0, z1, { h: big ? 1.95 : 1.8, want: s => s > 0 ? A : B, steel: 'gloss:#dcdedb', back: 'paint:#b9bcb9' }); yield;
    // the end of each unit carries what is on offer
    const ez = z1 + .24; K.box(.94, .16, .5, 'gloss:#3c4043', x, 0, ez); for (let l = 0; l < 4; l++) { const p = [P.pop, P.crisps, P.paper, P.cereal, P.house][(i + 1) % 5], q = p[(l + i) % p.length], y = .16 + l * .42; if (l) K.box(.92, .022, .44, 'gloss:#dcdedb', x, y - .02, ez, 0, 0); const n = Math.floor(.88 / (q[2] + .01)); for (let k = 0; k < n; k++) for (let j = 0; j < Math.min(q[5], Math.floor(.38 / q[3])); j++) K.goods(q[0], q[1], x + (k - (n - 1) / 2) * (q[2] + .01), y + j * q[3], ez + .06, q[2], q[3], Math.min(.36, q[4] * 1.4), (r() - .5) * .06); }
    for (const s of [-1, 1]) K.box(.03, 1.86, .48, 'gloss:#dcdedb', x + s * .47, 0, ez, 0, 0); board(K, .9, .2, ['ખાસ ભાવ', 'WEEKLY SPECIAL'], '#ffd91f', '#b01217', x, 1.95, ez + .25, 0, .1); K.solid(x, ez, .96, .5);
    I.pick(x + .95, z0 + 1.4 + i % 3 * 1.6, L[i % L.length]); I.pick(x - .95, z1 - 1 - i % 2 * 1.8, L[(i + 6) % L.length]); yield;
  }
  for (const [i, x] of aisles.entries()) { const [n, gu, en] = NAMES[i % 5]; hanging(K, 1.5, .62, [`${n}   ${gu}`, en], b.bg === '#f4f1ea' ? '#7a1f22' : b.bg, '#ffffff', x, 2.95, z1 - .3, 0, h - .5); }
  yield;
  // ----- the cold walls: milk and drinks along the back, frozen food down the east side
  fridges(K, 3.2, -d / 2 + .02, big ? 14.8 : 9.2, 0, { want: l => l > 2 ? P.yogurt.concat(P.milk) : l ? P.milk.concat(P.bottle.slice(4, 5)) : P.milk, sign: 'દૂધ અને ઠંડું · DAIRY & COLD', bg: '#1d4f86' }); yield;
  fridges(K, w / 2 - .02, -1.6, d - 9, -Math.PI / 2, { want: () => P.cereal.concat(P.pop, P.bottle), sign: 'થીજેલું · FROZEN', bg: '#22333f' }); I.pick(2, -d / 2 + 1.7, L[Math.min(3, L.length - 1)]); I.pick(w / 2 - 1.7, -2, L[L.length - 1]); yield;
  // ----- fruit and vegetables: stepped wooden tables with crates, a green cold wall behind, chalk signs
  const px = -w / 2 + (big ? 4.6 : 3.1), tables = big ? [[px - .6, -1.3], [px - .6, 1.9]] : [[px, .2]], WD = 'wood:#8d5f38'; let f = 0;
  for (const [x, z] of tables) {
    K.box(2.5, .56, 1.5, WD, x, 0, z, 0, .02); K.box(2.3, .3, .44, WD, x, .56, z, 0, .02); K.solid(x, z, 2.6, 1.9);
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { crate(K, x + (k - 1) * .83, z + s * .56, .8, .72, s > 0 ? 0 : Math.PI, .72, .36, FRUIT[f++ % FRUIT.length]); const sx = x + (k - 1) * .83; board(K, .3, .15, `$${1 + (r() * 4 | 0)}.${['29', '49', '99'][k]}`, '#22251f', '#f4f0dc', sx, .82, z + s * .985, s > 0 ? 0 : Math.PI); }
    for (let k = 0; k < 5; k++) K.goods('banana', 'banana', x - 1 + k * .5, .87, z + (k % 2 - .5) * .16, .24, .2, .2, r() * 6); yield;
    I.box(.04, 1.1, .04, I.mat('#2b2b28', .6), x - 1.15, .86, z, 0, 0); board(K, .95, .4, ['તાજું · FRESH', 'ખેતરથી સીધું'], '#20241d', '#e9f0c8', x - .7, 1.76, z + .03); board(K, .95, .4, ['તાજું · FRESH', 'ખેતરથી સીધું'], '#20241d', '#e9f0c8', x - .7, 1.76, z - .03, Math.PI);
  }
  { const len = big ? 8 : 6, z = .2, X = -w / 2 + .02; K.box(.9, .62, len, 'paint:#262a26', X + .45, 0, z, 0, .02); K.box(.06, 2.2, len, 'paint:#1e2a1c', X + .03, 0, z, 0, 0); K.box(.95, .18, len, 'paint:#262a26', X + .48, 2.15, z, 0, .02); I.box(.05, .02, len - .1, I.mat('#fff4dc', 1, 0, 2), X + .85, 2.13, z, 0, 0); for (let k = 0; k < 6; k++) K.light(X + .82, 2.1, z + ((k + .5) / 6 - .5) * len, '#fff0d4', .35, .4);
    for (let s = 0; s < 3; s++) for (let k = 0, n = Math.floor(len / .8); k < n; k++) { const q = [['leaf', 'leaf', .19, .16], ['leaf', 'cabbage', .18, .16], ['spud', 'carrot', .055, .05], ['bell', 'pepper', .095, .1], ['long', 'eggplant', .08, .2], ['ball', 'tomato', .07, .06], ['ball', 'lime', .056]][(k + s * 3) % 7]; crate(K, X + .72 - s * .24, z - len / 2 + .4 + k * .8, .78, .36, Math.PI / 2, .72 + s * .42, .42, q, { layers: s ? 1 : 2, wood: 'paint:#262a26' }); }
    K.solid(X + .45, z, .95, len); board(K, 3.4, .62, ['તાજાં શાકભાજી', 'FRESH PRODUCE'], '#2d5a2b', '#f3f0dc', X + .02, 2.85, z, Math.PI / 2, .25); I.pick(X + 1.6, 3, L[0]); I.pick(px + .2, z + (big ? 3 : 2.2), L[1]); yield; }
  // ----- the bakery corner: wood, warm lamps, loaves on slanted racks
  { const x = -w / 2 + 2.1, z = -d / 2 + .02, len = 3.7; K.box(len, 2.6, .06, 'walltile:#d8c7ae:#a8977c', x, 0, z + .03, 0, 0); K.box(len, .72, .8, WD, x, 0, z + .42, 0, .02); K.box(len + .2, .12, 1, WD, x, 2.55, z + .5, 0, .01); for (let k = 0; k < 4; k++) { const lx = x + (k - 1.5) * .95; I.put(new THREE.CylinderGeometry(.045, .13, .16, 14, 1, true), I.mat('#2a2521', .5, .4), lx, 2.34, z + .75); I.put(new THREE.SphereGeometry(.045, 8, 6), I.mat('#ffd79a', 1, 0, 2.4), lx, 2.28, z + .75); K.light(lx, 2.24, z + .75, '#ffc27a', .9, .7); }
    for (let l = 0; l < 3; l++) { const y = .8 + l * .44; if (l) K.box(len - .1, .03, .5, WD, x, y - .03, z + .34, 0, 0); for (let k = 0; k < 11; k++) for (let j = 0; j < (l ? 1 : 2); j++) { const lx = x - len / 2 + .26 + k * .32, q = (k + l) % 4; q === 3 ? K.goods('spud', 'crust', lx, y, z + .3 + j * .26, .16, .13, .16, r() * 6) : q === 2 ? K.goods('loaf', 'bread' + (k % 3), lx, y, z + .3 + j * .28, .13, .13, .26) : K.goods('loaf', 'crust', lx, y, z + .32 + j * .26, .13, .1, q ? .44 : .28, (r() - .5) * .3); } }
    K.solid(x, z + .42, len, .82); board(K, 2.6, .46, 'બેકરી · BAKERY', '#4a2d1a', '#ffe3b4', x, 2.95, z + .07, 0, .5); I.pick(x, z + 1.6, L[2]); yield; }
  // the shop's own sign over the fridges
  { const q = I.pic(5.6, 1.4, canvasTex(1024, 256, g => { g.fillStyle = b.bg; g.fillRect(0, 0, 1024, 256); drawSign(g, 1024, 256, b); }), 3.2, h - 1.75, -d / 2 + .06, 0, .35); q.material.roughness = .4; }
  // ----- tills: belts, bagging wells, numbered lamps; self checkout to the right
  const tz = d / 2 - 3.6, tills = big ? [-7.4, -4.4] : [-5], black = I.mat('#1d2023', .4, .3), G = I.G, body = b.bg === '#f4f1ea' ? b.acc : b.bg; let p;
  for (const [i, x] of tills.entries()) {
    K.box(.62, .84, 2.9, 'gloss:#d6d8d6', x, 0, tz, 0, .03); I.box(.64, .16, 2.92, I.mat(body, .45), x, .3, tz, 0, .02); K.box(.68, .05, 1.7, 'steel', x, .84, tz + .55, 0, .01); I.box(.46, .012, 1.62, I.mat('#17181a', .75), x, .885, tz + .55, 0, 0); K.box(.68, .03, 1.1, 'steel:#c9ced1', x, .84, tz - .9, 0, .01);
    const row = [...P.can.slice(i, i + 2), P.cereal[i], P.bottle[i + 1], P.crisps[i], P.milk[0], P.jar[i]]; row.forEach((q, k) => K.goods(q[0], q[1], x + (r() - .5) * .22, .9, tz + 1.2 - k * .17, q[2], q[3], q[4], r() * 6)); K.goods('box', 'tag1', x, .9, tz - .05, .4, .035, .035);
    I.box(.3, .02, .3, black, x, .9, tz - .3, 0, .004); I.box(.04, .36, .04, black, x - .2, .87, tz - .52, 0, 0); I.box(.34, .24, .03, black, x - .2, 1.2, tz - .5, .5, .01); I.box(.09, .16, .04, black, x + .3, 1.02, tz - .5, -.3, .01); I.box(.03, .2, .03, black, x + .3, .87, tz - .5, 0, 0);
    I.cyl(.018, 1.7, I.mat('#9da2a5', .3, .8), x + .3, .86, tz + .1); board(K, .34, .34, String(i + 1), '#ffffff', '#1a1a1a', x + .3, 2.6, tz + .13, 0, 1.1); board(K, .34, .34, String(i + 1), '#ffffff', '#1a1a1a', x + .3, 2.6, tz + .07, Math.PI, 1.1); K.solid(x, tz, .7, 2.95);
    // sweets and magazines at the queue
    for (let l = 0; l < 4; l++) { K.box(.3, .02, .8, 'gloss:#d6d8d6', x + .62, .35 + l * .3, tz + 1, 0, 0); for (let k = 0; k < 7; k++) K.goods(l > 2 ? 'box' : 'pouch', l > 2 ? 'mag' : 'bag' + (k + l) % 6, x + .7, .37 + l * .3, tz + .68 + k * .11, l > 2 ? .18 : .1, l > 2 ? .24 : .14, .03, Math.PI / 2); } K.box(.03, 1.5, .84, 'gloss:#d6d8d6', x + .5, 0, tz + 1, 0, 0); K.solid(x + .62, tz + 1, .32, .84);
    yield; const q = I.staff(o, x - .72, tz - .2, Math.PI / 2, i); if (!i) p = I.keeper = q; I.till2(o, q, x + 1.15, tz - .2); yield;
  }
  for (let i = 0; i < (big ? 3 : 2); i++) { const x = 4 + i * 1.75, z = tz + .1; K.box(.62, .9, .5, 'gloss:#eceeed', x, 0, z, 0, .03); K.box(.5, .62, .16, 'gloss:#eceeed', x, .9, z - .14, 0, .03); I.screen(.36, .3, canvasTex(320, 266, g => { g.fillStyle = '#f7f8f8'; g.fillRect(0, 0, 320, 266); g.fillStyle = body; g.fillRect(0, 0, 320, 64); write(g, 'જાતે બિલ બનાવો', 160, 34, 32, '#fff', { max: 300 }); write(g, 'START', 160, 180, 46, '#2c7a3a', { font: 'sans', wt: 800 }); g.strokeStyle = '#2c7a3a'; g.lineWidth = 6; g.strokeRect(64, 140, 192, 80); }), x, 1.34, z - .04, 0); I.box(.3, .012, .26, I.mat('#0f1113', .12), x, .9, z + .1, 0, 0); K.box(.52, .72, .5, 'steel', x + .6, 0, z, 0, .02); I.cyl(.014, .7, I.mat('#9da2a5', .3, .8), x - .28, 1.5, z - .14); I.cyl(.035, .12, I.mat('#46c26a', 1, 0, 1.6), x - .28, 2.2, z - .14); K.solid(x + .28, z, 1.2, .56); }
  I.spot(5, tz + 1.3, 1.5, 'E', { gu: 'જાતે બિલ ભરો', en: 'Self checkout' }, () => I.basket.length ? I.pay(o, p) : G.hud.note({ gu: 'ટોપલી ખાલી છે', en: 'Your basket is empty' }, 'warn'));
  // drinks stacked for the hockey game, baskets by the door, a wet floor board
  for (let l = 0; l < 6; l++) for (let k = 0; k < 4 - (l >> 1); k++) for (let j = 0; j < 2; j++) K.goods('box', 'case' + ((l >> 1) + (k > 1 ? 1 : 0)) % 3, 2.05 + (k - (3 - (l >> 1)) / 2) * .415, .1 + l * .132, z1 + 2.05 + j * .28, .4, .13, .27, (r() - .5) * .05); K.box(1.75, .1, .7, WD, 2.05, 0, z1 + 2.2); K.solid(2.05, z1 + 2.2, 1.75, .7); board(K, .8, .3, ['$6.99', '12 × 355 mL'], '#c8102e', '#ffffff', 2.05, 1.12, z1 + 2.2, 0, .1);
  for (let k = 0; k < 9; k++) { I.box(.44, .012, .3, I.mat(body, .5), 2, .1 + k * .035, d / 2 - 1, 0, .004); } for (const s of [-1, 1]) { I.box(.44, .22, .012, I.mat(body, .5), 2, .4, d / 2 - 1 + s * .15, 0, .004); I.box(.012, .22, .3, I.mat(body, .5), 2 + s * .22, .4, d / 2 - 1, 0, .004); } K.solid(2, d / 2 - 1, .5, .4);
  I.lamp(0, 4, 2, '#fff6e8', 14, 14); I.lamp(-w * .35, 3.4, .5, '#fff3dc', 12, 10); I.lamp(w * .3, 3.6, -3, '#f2f7ff', 12, 12);
  // ----- people
  I.posts([tills[0], tz], [w / 2 - 1.8, -d / 2 + 1.7], racks.slice(0, 4).map(x => [x + 1.4, 0]));
  const front = z1 + 1.2, rear = z0 - .9, count = K.few || LEAN ? 3 : big ? 7 : 4; for (let i = 0; i < count; i++) { yield; const a = aisles[i % aisles.length], c = aisles[(i + 1) % aisles.length], q = [[a, front], [a, rear], [c, rear], [c, front]]; I.walker(i % 2 ? q.reverse() : q, i + 1, i % 3 !== 2); }
}
