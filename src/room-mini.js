// The corner market: narrow and full to the ceiling, tin ceiling with bare tubes, worn checker floor, sacks by the window.
// Kirti Seth's kind sells spices, dal, sweets and kites under a small shrine; a butcher or fishmonger has white tiles, a cold
// slab and sausages on a rail; the rest are farm markets in wood with crates down one side.
import * as THREE from 'three';
import { P, gondola, endcap, wallBay, fridges, crate, board, register } from './roomparts.js';
import { MENUS } from './brands.js';
import { LEAN } from './lean.js';

const DESI = /india|spice|bazaar|halal|desi|masala|gujarat|paan|filipino/i, SLAB = /meat|butcher|fish|food ?service|fellinger/i;
const SPICE = [0, 1, 2, 3, 4, 5, 6, 7].map(i => ['pouch', 'spice' + i, .13, .19, .06, 1]);

export function* miniRoom(I, o, K) {
  const slab = !o.fake && SLAB.test(o.name || ''), desi = !slab && (o.fake || DESI.test(o.name || '')), w = 9, d = 12, h = 3.1, r = K.r, menu = MENUS.mini, n = menu.length;
  const C = desi ? '#1f6b52' : slab ? '#a3201f' : '#55713a', G2 = desi ? '#f0b429' : slab ? '#f4efe6' : '#ead9a8', WD = desi ? 'wood:#8a5a34' : slab ? 'wood:#5b4030' : 'wood:#b98a58', name = o.fake ? 'કીર્તિ શેઠનું મિની માર્ટ' : o.name;
  I.sound = 'fridge'; I.look = desi ? { level: 3.4, bounce: .5, tint: '#fbecc8', air: '#fff6e2', ground: '#7b7360', mirror: 5 } : slab ? { level: 4, bounce: .6, tint: '#f1f5f5', air: '#f6fbfc', ground: '#8a8a88', mirror: 6 } : { level: 3.5, bounce: .5, tint: '#f8ebd2', air: '#fff8ea', ground: '#7c705e', mirror: 5 };
  K.shell({ w, d, h, floor: desi ? 'checker:#7f8f7c:#d6cfb8' : slab ? 'porcelain:#8e3a2c:#4a3a34' : 'wood:#94714c', walls: { all: desi ? 'paint:#b7c9a4' : slab ? 'walltile:#f3f2ec:#bfbbb0' : 'paint:#e6dcc4' }, ceil: 'deck:#cbc4b0', base: C, open: true });
  K.storefront({ frame: desi ? '#6b4a30' : '#5f666a', sill: .7, top: 2.55, door: 1.7, mat: '#3a3128' }); K.wear([[0, d / 2 - 1, 0, -4.4, .9], [.4, 2.8, 1.6, 2.8, .8], [-3, 3.4, -3, -4, .7], [-3, 3.6, 0, 3.6, .7]], 1.3);
  for (const s of [-1, 1]) I.box(.012, desi ? 1.1 : .1, d, I.mat(desi ? '#4d7a5c' : C, .5), s * (w / 2 - .008), desi ? .12 : 2.45, 0, 0, 0);
  // bare tubes on their battens, not quite in line; one is older and yellower
  for (const [i, [x, z]] of [[-3, 2.6], [-2.9, -2], [.5, 3.5], [.55, 0], [.45, -3.5], [3.4, 2.4], [3.4, -3]].entries()) { const old = i === 1; I.box(.12, .05, 1.3, I.mat('#e6e2d6', .5), x, h - .055, z, 0, .008); K.tube(x, h - .075, z, .07, 1.2, old ? '#ffdf9e' : desi ? '#fff2d4' : slab ? '#f2f9ff' : '#ffeccb', old ? 1.2 : 2, old ? 1.3 : 1.9); } yield;

  // ----- west wall: spices and dal to head height, steel tins and cookers along the top
  wallBay(K, -w / 2 + .02, -.7, 7.6, Math.PI / 2, { h: 2.05, levels: desi ? 7 : 5, depth: .36, steel: WD, back: WD, foot: '#3a2a1c', want: l => desi ? l > 1 ? SPICE : l ? P.jar.concat(P.can) : P.cereal : l > 2 ? P.jar : l ? P.can.concat(P.jar) : P.cereal.concat(P.house) }); yield;
  const M = I.mat('#cfd3d6', .16, .95); for (let k = 0, z = -4.3; z < 3; k++, z += .36 + r() * .1) { const q = .11 + r() * .05, t = desi ? .2 + (k % 3) * .06 : .16; if (desi) { I.put(new THREE.CylinderGeometry(q, q, t, K.few ? 14 : 22), M, -w / 2 + .2, 2.09 + t / 2, z); I.put(new THREE.CylinderGeometry(q * .5, q * 1.03, .03, K.few ? 14 : 22), M, -w / 2 + .2, 2.1 + t, z); I.cyl(.014, .03, I.mat('#1c1d1f', .5), -w / 2 + .2, 2.115 + t, z); } else K.box(.3, .22, .3, k % 2 ? 'card:#b78c58' : 'card:#a97c48', -w / 2 + .2, 2.08, z, (r() - .5) * .2, .006); }
  board(K, 2.6, .34, desi ? 'મસાલા · દાળ · SPICES' : slab ? 'DRY GOODS' : 'JAMS · HONEY · PICKLES', C, G2 === '#f4efe6' ? '#fff' : G2, -w / 2 + .03, 2.72, -.7, Math.PI / 2, .1); yield;
  // ----- the one run of shelves down the middle
  gondola(K, -1.75, -3.5, 2.7, { h: 1.62, levels: 5, depth: .4, steel: WD, back: 'paint:#8a7a60', foot: '#33261a', rail: '#efe3b8', want: (s, l) => s > 0 ? l > 2 ? P.crisps : l ? P.bread.concat(P.cereal) : P.paper : l > 2 ? P.can.concat(P.jar) : l ? P.bottle : P.house }); yield;
  endcap(K, -1.75, 2.74, desi ? P.crisps : P.jar, { w: .8, levels: 4, h: 1.62, steel: 'gloss:#d9d3c2', text: desi ? 'આજની ઑફર' : 'THIS WEEK', bg: '#ffe14a', fg: '#b01217' });
  for (const [i, t] of (desi ? [['ખાખરા', '$2.99'], ['ગાંઠિયા', '2 / $5']] : [['FRESH', '$3.49'], ['LOCAL', '2 / $5']]).entries()) board(K, .3, .22, t, '#ffe14a', '#b01217', -1.33, 1.76, -2 + i * 3, Math.PI / 2, .1);

  // ----- by the window: sacks of flour and rice on a pallet, or baskets of apples
  if (desi) for (const [q, x, z, tall] of [[0, -3.35, 4.95, 6], [1, -2.35, 5, 4]]) { for (let k = 0; k < 4; k++) K.box(.09, .1, .62, 'wood:#a98a60', x - .36 + k * .24, 0, z, 0, .004); K.box(.86, .02, .66, 'wood:#b4946a', x, .1, z, 0, .004); for (let l = 0; l < tall; l++) K.goods('pouch', 'sack' + (q * 2 + (l > 3 ? 1 : 0)), x + (r() - .5) * .05, .13 + l * .135, z + (r() - .5) * .04, .82, .6, .16, (r() - .5) * .08, -Math.PI / 2); K.grid.block(.8, tall * .135, .6, x, .12, z, 0); K.solid(x, z, .88, .68); board(K, .34, .24, q ? ['ચોખા', '$18.99'] : ['લોટ 20 lb', '$14.99'], '#ffe14a', '#b01217', x, .13 + tall * .135 + .16, z - .1, Math.PI, .05); }
  else for (const x of [-3.4, -2.3]) { K.box(.95, .5, .6, WD, x, 0, 4.95, 0, .01); crate(K, x, 4.95, .92, .58, Math.PI, .52, .22, ['ball', x < -3 ? 'apple' : 'greenapple', .078]); K.solid(x, 4.95, .98, .64); } yield;

  // ----- the back: two fridge doors and a chest freezer
  fridges(K, -2.85, -d / 2 + .02, 2.6, 0, { h: 2, want: l => l > 2 ? P.yogurt : l ? P.milk : P.bottle, sign: desi ? 'દૂધ · દહીં · MILK' : 'COLD', bg: C }); yield;
  { const x = .2, z = -d / 2 + .5; K.box(1.9, .84, .74, 'gloss:#eef0ee', x, .02, z, 0, .04); I.box(1.96, .05, .8, I.mat('#b9c0c2', .4, .3), x, .85, z, 0, .015); I.box(.9, .012, .62, I.mat('#cfe3ea', .06, .25), x - .46, .9, z, 0, 0); I.box(.9, .012, .62, I.mat('#cfe3ea', .06, .25), x + .46, .915, z, 0, 0); K.solid(x, z, 1.96, .82); board(K, 1.7, .36, desi ? 'ફ્રોઝન પરાઠા · FROZEN' : 'FROZEN', '#1c5fb0', '#fff', x, .46, z + .385, 0, 0); for (let k = 0; k < 9; k++) K.goods('box', 'cereal' + k % 6, x - .8 + (k % 5) * .4, .92 + (k > 4 ? .06 : 0), z - .1, .3, .055, .22, (r() - .5) * .3); board(K, 1.5, .8, desi ? ['ઉત્તરાયણ આવે છે!', 'KITES · પતંગ · ફીરકી'] : slab ? ['SMOKED ON SITE', 'since 1961'] : ['GROWN NEAR HERE'], desi ? '#b3231c' : '#22301f', '#ffe9a8', x, 1.95, -d / 2 + .03, 0, .1); } yield;
  // ----- vegetables down the east side, two steps of tilted crates with a card in each
  const VEG = [[['long', 'lime', .03, .12], 'ભીંડા'], [['ball', 'onion', .072], 'ડુંગળી'], [['spud', 'potato', .08], 'બટાકા'], [['ball', 'tomato', .066], 'ટામેટાં'], [['long', 'pepper', .024, .1], 'મરચાં'], [['ball', 'lemon', .056], 'લીંબુ']], EN = ['CUKES', 'ONIONS', 'SPUDS', 'TOMATO', 'CHILI', 'LEMONS'];
  for (let k = 0; k < 3; k++) { const z = -4.75 + k * 1.14; K.box(1.08, .42, .62, WD, 3.75, 0, z, -Math.PI / 2, .008); K.box(1.08, .74, .42, WD, 4.27, 0, z, -Math.PI / 2, .008); for (const [t, x, y, dd] of [[0, 3.75, .43, .58], [1, 4.24, .77, .48]]) { const v = VEG[k + t * 3]; crate(K, x, z, 1.04, dd, -Math.PI / 2, y + .05, .26, v[0], { layers: K.few ? 1 : 2 }); board(K, .24, .15, [desi ? v[1] : EN[k + t * 3], ['99¢', '$1.49', '$2.99'][(k + t) % 3]], '#fffbe8', '#b01217', x - dd / 2 - .02, y + .1, z + .3, -Math.PI / 2, .05); } K.solid(3.95, z, 1.1, 1.14); yield; }

  // ----- counter along the east side; a lit case of sweets, or the cold slab, stands next to the till
  const cx = 2.55; K.box(.66, .94, 2.1, WD, cx, 0, 2.95, 0, .01); I.box(.02, .5, 2, I.mat(C, .45), cx - .335, .28, 2.95, 0, 0); K.box(.78, .045, 2.2, 'stone:#cfc6b4', cx, .94, 2.95, 0, .012); K.solid(cx, 2.95, .78, 2.2); register(K, cx + .05, .985, 2.7, -Math.PI / 2);
  const cz = .85, L = 1.9; K.box(.7, .4, L, WD, cx, 0, cz, 0, .01); for (const u of [-1, 1]) K.box(.7, .86, .03, WD, cx, .4, cz + u * (L / 2 - .015), 0, .004); K.box(.72, .04, L, slab ? 'steel' : 'stone:#cfc6b4', cx, 1.26, cz, 0, .01); I.glassAt(L - .06, .84, cx - .345, .83, cz, -Math.PI / 2); K.solid(cx, cz, .74, L);
  for (let l = 0; l < 2; l++) { const y = .42 + l * .42; I.box(.6 - l * .14, .014, L - .1, I.mat(slab ? '#dfe5e8' : '#d9e6e6', .1, .3), cx + l * .07, y, cz, 0, 0); for (let k = 0; k < 4; k++) { const z = cz - .69 + k * .46, x = cx + l * .06; K.box(.44, .02, .4, slab ? 'steel' : 'gloss:#d8b25a', x, y + .015, z, 0, .004);
    if (slab) for (let q = 0; q < 5; q++) K.goods(l ? 'long' : 'loaf', /fish/i.test(o.name) ? 'fish' : 'meat', x - .1 + (q % 2) * .2, y + (l ? .06 : .035), z - .13 + q * .065, l ? .06 : .17, l ? .24 : .06, l ? .06 : .11, r() * .3, l ? Math.PI / 2 : 0);
    else { const [s, c, a, b] = [['ball', 'besan', .062, .058], ['box', 'pista', .07, .035], ['donut', 'jalebi', .085, .03], ['box', 'kaju', .075, .03], ['ball', 'jalebi', .05, .05], ['box', 'besan', .07, .045], ['ball', 'kaju', .055, .055], ['spud', 'choc', .055, .05]][desi ? k + l * 4 : (k + l) % 2 * 2]; for (let t = 0; t < 3; t++) for (let i = 0; i < 4 - t; i++) for (let j = 0; j < 4 - t; j++) K.goods(s, desi ? c : ['crust', '', 'maple'][(k + l) % 2 * 2], x + (i - (3 - t) / 2) * .092, y + .037 + t * b * .86, z + (j - (3 - t) / 2) * .092, a, b, a, s === 'box' ? .785 : 0); } } }
  for (const u of [-.5, .5]) K.light(cx - .1, 1.2, cz + u, slab ? '#eef7ff' : '#ffd9a0', .45, 1); I.box(.05, .02, L - .2, I.mat(slab ? '#f3faff' : '#ffe2b4', .5, 0, 1.6), cx - .26, 1.235, cz, 0, 0); board(K, 1.2, .2, desi ? 'તાજી મીઠાઈ · SWEETS' : slab ? 'CUT TO ORDER' : 'BAKED TODAY', C, '#fff3d0', cx - .355, .22, cz, -Math.PI / 2, 0); yield;
  // on the counter: jars of toffee, a scale; above it strips of sachets or sausages on a rail
  for (let k = 0; k < 4; k++) K.goods('jar', desi ? ['jalebi', 'besan', 'pink', 'choc'][k] : 'jar' + k % 3, cx - .22, .985, 3.35 + k * .17, .14, .2, .14); K.box(.3, .1, .3, 'steel', cx, 1.28, 1.2, 0, .02); I.box(.34, .012, .3, M, cx, 1.39, 1.2, 0, .004);
  I.box(.02, .02, 3.6, I.mat('#3a3d40', .4, .7), cx - .25, 2.34, 2.05, 0, 0); for (const z of [.4, 3.7]) I.box(.012, h - 2.34, .012, I.mat('#3a3d40', .4, .7), cx - .25, 2.35, z, 0, 0);
  for (let k = 0; k < 17; k++) { const z = .4 + k * .205; if (z > 2.35 && z < 3.15) continue; if (slab) for (let q = 0; q < 3; q++) K.goods('long', 'meat', cx - .25, 2.08 - q * .2, z, .042, .21, .042, 0, (q % 2 ? .2 : -.2)); else for (let q = 0; q < 5; q++) K.goods('pouch', desi ? 'spice' + k % 8 : 'bag' + k % 6, cx - .25, 2.24 - q * .095, z, .085, .092, .015, -Math.PI / 2); }
  // behind the till: shallow shelves of small packs
  wallBay(K, w / 2 - .02, 2.2, 3.8, -Math.PI / 2, { h: 1.7, levels: 6, depth: .24, steel: WD, back: WD, foot: '#3a2a1c', want: l => l > 3 ? P.med : l > 1 ? P.med.concat(P.pill) : P.lotion }); board(K, 2.5, .42, name, C, G2, w / 2 - .03, 2.56, 1.4, -Math.PI / 2, .35); yield;

  if (desi) { // the shrine: a little wooden house with a brass lamp burning and marigolds round it; and kites under the ceiling
    const x = w / 2 - .22, z = 3.75, y = 1.78; K.box(.34, .04, .56, WD, x, y, z, 0, .006); K.box(.03, .5, .5, WD, x + .14, y + .04, z, 0, .004); for (const u of [-.23, .23]) K.rod(.016, .42, 'wood:#a06a3a', x - .12, y + .04, z + u); K.box(.38, .04, .6, WD, x, y + .46, z, 0, .006); K.box(.28, .05, .4, WD, x, y + .5, z, 0, .02); K.box(.16, .06, .2, WD, x, y + .55, z, 0, .02); board(K, .3, .3, ['ૐ'], '#7c1230', '#f3c65a', x + .12, y + .26, z, -Math.PI / 2, .25);
    I.put(new THREE.LatheGeometry([[0, 0], [.035, 0], [.012, .02], [.012, .05], [.045, .075]].map(v => new THREE.Vector2(...v)), 14), I.mat('#d9a53a', .22, .95), x - .1, y + .045, z); I.put(new THREE.SphereGeometry(.012, 8, 8).scale(1, 2.2, 1), I.mat('#ffb43c', .5, 0, 4), x - .1, y + .145, z); K.light(x - .14, y + .2, z, '#ff9a3a', .16, 0);
    for (let k = 0; k <= 16; k++) { const u = k / 16 * 2 - 1; K.goods('ball', 'marigold', x - .19, y + .44 - (1 - u * u) * .15, z + u * .28, .04, .036, .04); }
    for (let k = 0; k <= 30; k++) { const u = k / 30 * 2 - 1; K.goods(k % 5 ? 'ball' : 'leaf', k % 5 ? 'marigold' : 'leaf', u * 1.1, 2.5 - (1 - u * u) * .22 - (k % 5 ? 0 : .05), d / 2 - .22, .06, .055, .06); }
    const kc = ['#d6245c', '#1f8f6a', '#f0b429', '#2f62c0', '#8a35a0', '#e8641b']; for (let k = 0; k < 11; k++) { const kx = -3.2 + (k % 4) * 1.35 + r() * .3, kz = -4.4 + k * .72, a = r() * 6.3, q = .3 + r() * .4, y = 2.66 + r() * .1; I.put(new THREE.BoxGeometry(.44, .004, .44), I.mat(kc[k % 6], .75, 0, .06), kx, y, kz, a, q); I.put(new THREE.BoxGeometry(.6, .008, .008).rotateY(.785), I.mat('#c9a46a', .7), kx, y, kz, a, q); I.cyl(.0015, h - y, I.mat('#dddddd', .6), kx, y, kz); }
  } yield;

  I.lamp(.5, 2.6, 0, desi ? '#fff0cf' : '#fdf6ea', 13, 10); I.lamp(cx - .6, 2.4, 1.6, '#ffe6bd', 10, 6); I.lamp(-3, 2.5, -1, '#fff0d2', 9, 7);
  for (const [i, [x, z]] of [[-2.9, 1.6], [-2.9, -2.2], [-.75, 1], [-.75, -2.4], [2.85, -3.6], [.3, -4.7]].entries()) I.pick(x, z, menu[i % n]);
  const p = I.keeper = o.fake ? I.person(3.4, 2.75, -Math.PI / 2, { who: 'kirtiseth', seed: o.seed % 900 + 1 }) : I.staff(o, 3.4, 2.75, -Math.PI / 2, 0); I.till2(o, p, 1.6, 3); I.posts([cx, 2.7], [-1.2, -4.6], [[-.75, -.8], [-2.95, -.4], [2.75, -2.4]]);
  if (o.fake) I.spot(1.55, .5, 1, 'E', { gu: 'ગલ્લો લૂંટો (ગુનો!)', en: 'Rob the till (crime)' }, () => I.G.crimes.rob(I)); yield;
  I.walker([[.6, 4.2], [.6, -4], [-.6, -4], [-.6, 4]], 1, false); if (!LEAN && !K.few) I.customer(1.65, 1.75, Math.PI / 2, 3);
}
