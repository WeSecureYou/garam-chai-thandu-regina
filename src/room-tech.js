// Electronics: a dark hall. Black open ceiling, blue-grey carpet tiles, a wall of running screens that light the
// floor in front of them, pale tables of laptops and phones on stands, boxes stacked to the shoulder.
import * as THREE from 'three';
import { canvasTex, write } from './roomkit.js';
import { P, board, hanging, register, wallBay } from './roomparts.js';
import { MENUS, drawSign } from './brands.js';
import { LEAN } from './lean.js';

export function* techRoom(I, o, K) {
  const b = I.b, w = 18, d = 15, h = 4.6, L = MENUS.elec, menu = MENUS[b.menu] || L, r = K.r, N = I.mat('#121417', .35, .3), S = I.mat('#b9bfc4', .3, .8), white = b.bg === '#f4f1ea' || b.bg === '#ffffff', BG = white ? b.acc : b.bg, TOP = 'gloss:#eceae5';
  I.sound = 'hum'; I.look = { level: 2.8, bounce: .35, tint: '#dfe8ff', air: '#e4ecff', ground: '#3c4250', mirror: 2, sun: .16 };
  K.shell({ w, d, h, floor: 'fabric:#4a505c', walls: { n: 'paint:#1c1e23', all: 'paint:#3a3e46' }, ceil: 'paint:#141518', base: '#0e0f11', open: true });
  K.storefront({ frame: '#1b1d20', sill: .2, top: 3, door: 2.2, mat: '#17181a' }); K.wear([[0, d / 2 - 1, 0, -4, 1.1]], .5);
  for (let z = -d / 2 + 1; z < d / 2; z += 2) { I.box(w, .05, .06, N, 0, h - .3, z, 0, 0); I.box(w, .1, .16, N, 0, h - .1, z, 0, 0); } for (const x of [-6, -2, 2, 6]) for (const z of [-3.4, 0, 3.4]) K.tube(x, h - .55, z, .09, 2.4, '#eef4ff', 1.5, 2); I.put(new THREE.CylinderGeometry(.26, .26, d - 1, 16).rotateX(Math.PI / 2), I.mat('#2a2d33', .5, .5), 4, h - .62, 0); yield;
  // ----- the wall of screens, all showing the same game
  const t = I.live(), live = I.junk; live.push(t); let i = 0; const tv = (sz, x, y, z, ry = 0) => { const c = Math.cos(ry), s = Math.sin(ry); K.grid.block(sz, sz * .57, .06, x, y - sz * .285, z, ry); I.box(sz + .03, sz * .57 + .03, .045, N, x - s * .025, y - sz * .285 - .015, z - c * .025, ry, .01); const m = I.pic(sz, sz * .565, t, x, y, z, ry, 1.5); m.material.color.set('#080808'); m.material.roughness = .12; K.light(x + s * .3, y, z + c * .3, '#7fa8ff', sz * .5, 1, [s, -.2, c]); };
  for (const [x, y, sz] of [[-7, 2.6, 1.7], [-7, 1.35, 1.7], [-4.7, 2.55, 2.3], [-4.7, 1.2, 1.5], [-1.4, 2.1, 3.6], [2.3, 2.6, 1.9], [2.3, 1.3, 1.9], [4.6, 2.6, 1.9], [4.6, 1.3, 1.9], [7, 2.55, 2.2], [7, 1.2, 1.5]]) { tv(sz, x, y, -d / 2 + .12); if (i++ % 4 === 3) yield; }
  K.box(w - .6, .42, .5, 'gloss:#1b1d21', 0, 0, -d / 2 + .27, 0, .01); for (let k = 0; k < 9; k++) K.box(1, .08, .11, 'gloss:#0f1012', -7.4 + k * 1.85, .42, -d / 2 + .34, 0, .02); I.hard(0, -d / 2 + .27, w, .56); I.pick(0, -d / 2 + 1.5, menu[menu.length - 1]);
  { const q = I.pic(3.6, .9, canvasTex(1024, 256, g => { g.fillStyle = b.bg; g.fillRect(0, 0, 1024, 256); drawSign(g, 1024, 256, b); }), 0, 3.65, -d / 2 + .06, 0, 1); q.material.roughness = .4; } yield;
  // ----- tables: laptops open on one side, phones on tethered stands on the other
  const face = K.keep(canvasTex(256, 160, g => { const q = g.createLinearGradient(0, 0, 256, 160); q.addColorStop(0, '#16355f'); q.addColorStop(.5, '#7a4ea0'); q.addColorStop(1, '#f0a860'); g.fillStyle = q; g.fillRect(0, 0, 256, 160); g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(70, 148, 116, 8); for (let k = 0; k < 6; k++) { g.fillStyle = ['#e4572e', '#29a36a', '#f2c14e', '#3a86ff', '#fff', '#8d5bd6'][k]; g.fillRect(76 + k * 18, 146, 12, 12); } }));
  const glow = K.keep(new THREE.MeshStandardMaterial({ map: face, emissiveMap: face, emissive: '#ffffff', emissiveIntensity: 1.1, roughness: .15 })), faces = [];
  for (const [k, [x, z]] of [[-5.2, -2.6], [-5.2, .7], [-1.5, -2.6], [-1.5, .7]].entries()) {
    K.box(2.7, .06, 1.15, TOP, x, .86, z, 0, .02); K.box(2.2, .84, .1, 'wood:#a98660', x, .02, z, 0, 0); for (const u of [-1, 1]) K.box(.08, .86, 1, 'wood:#a98660', x + u * 1.2, 0, z, 0, .01); K.solid(x, z, 2.7, 1.15); I.box(2.6, .012, .02, I.mat('#cfe0ff', 1, 0, 1.6), x, .845, z + .56, 0, 0);
    for (let j = 0; j < (k % 2 ? 6 : 4); j++) for (const s of [-1, 1]) {
      const n = k % 2 ? 6 : 4, X = x + (j - (n - 1) / 2) * 2.5 / n, ry = s > 0 ? 0 : Math.PI; if (k % 2 === 0) { K.box(.34, .016, .23, 'steel:#a9afb4', X, .92, z + s * .24, 0, .004); I.box(.28, .002, .1, N, X, .936, z + s * .2, 0, 0); I.put(new THREE.BoxGeometry(.34, .225, .008), S, X, 1.045, z + s * .09, ry, -.25); faces.push([.322, .205, X, 1.046, z + s * .0955, ry, -.25]); }
      else { I.cyl(.035, .1, S, X, .92, z + s * .28, .025, 12); I.put(new THREE.BoxGeometry(.076, .155, .009), N, X, 1.06, z + s * .28, ry, -.45); faces.push([.07, .148, X, 1.0625, z + s * .286, ry, -.45]); } K.goods('box', 'tag' + (j % 3), X + .17, .921, z + s * .44, .07, .045, .004, ry, -.5);
    }
    I.pick(x, z + 1.1, menu[k % menu.length]); hanging(K, 1.5, .4, [['લેપટોપ · LAPTOPS'], ['ફોન · PHONES'], ['ટેબ્લેટ · TABLETS'], ['કેમેરા · CAMERAS']][k], BG, '#ffffff', x, 2.75, z, 0, h - .3); yield;
  }
  { const list = faces.map(([a, c, x, y, z, ry, rx]) => { const q = new THREE.PlaneGeometry(a, c); q.translate(0, 0, .0052); q.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, 0, 'YXZ')).setPosition(x, y, z)); return q; }); K.screens(list, glow); }
  // ----- boxes stacked on pallets, headphones and leads on pegs, the gaming corner under violet lamps
  const carton = (x, z, n, sz, text) => { K.box(1.2, .12, 1, 'wood:#9a7a52', x, 0, z, 0, 0); for (let l = 0; l < n; l++) for (let k = 0; k < Math.floor(1.15 / sz[2]); k++) { K.box(sz[0], sz[1], sz[2] - .02, 'card:' + (l % 2 ? '#e7e2d8' : '#b98e5c'), x + (r() - .5) * .04, .12 + l * sz[1], z - .5 + sz[2] * (k + .5), 0, .004); } K.solid(x, z, 1.2, 1); board(K, .8, .4, text, '#ffe14a', '#1a1a1a', x, .3 + n * sz[1] + .25, z); }; carton(2.2, 3.1, 4, [1.1, .3, .5], ['55" 4K', '$449']); carton(4, 3.1, 3, [.9, .28, .5], ['SOUND', '$129']); yield;
  wallBay(K, 3.4, -.7, 4.2, Math.PI / 2, { h: 1.9, levels: 5, depth: .36, want: l => l % 2 ? P.med.concat(P.glam) : P.glam.slice(0, 3).concat(P.med), steel: 'gloss:#24272c', back: 'paint:#2c3037', foot: '#0f1012', rail: BG }); I.pick(4.5, -2, L[0]); I.pick(4.5, .5, L[2]); yield;
  for (let k = 0; k < 3; k++) { const X = w / 2 - .45, z = -4.2 + k * 1.75, c = ['#ff3d6e', '#7a5cff', '#22d3a6'][k]; K.box(.75, .04, 1.35, 'gloss:#17181c', X, .74, z, 0, .01); for (const u of [-1, 1]) I.box(.6, .74, .04, N, X, 0, z + u * .62, 0, 0); tv(.95, w / 2 - .22, 1.22, z, -Math.PI / 2); I.box(.012, .02, 1.2, I.mat(c, 1, 0, 2.4), w / 2 - .02, .78, z, 0, 0); I.box(.14, .02, .42, N, X - .18, .78, z, 0, .006); I.box(.4, .44, .2, N, X + .05, .02, z + .42, 0, .02); I.box(.01, .3, .02, I.mat(c, 1, 0, 2.2), X - .152, .1, z + .42, 0, 0); K.light(X - .3, 1, z, c, .6, 0);
    const q = X - 1.15; K.box(.48, .12, .5, 'fabric:#1c1d22', q, .42, z, 0, .05); K.put(new THREE.BoxGeometry(.12, .8, .46, 2, 4, 2), 'fabric:#1c1d22', q - .26, .95, z, 0, 0, .12); I.box(.1, .5, .1, I.mat(c, .7), q - .2, .62, z, 0, .02); I.cyl(.03, .36, N, q, .06, z); for (let a = 0; a < 5; a++) I.put(new THREE.BoxGeometry(.3, .035, .045), N, q + Math.cos(a * 1.257) * .15, .06, z + Math.sin(a * 1.257) * .15, -a * 1.257); K.solid(X, z, .8, 1.35); K.shadow(q, z, .5, .5); }
  board(K, 3.6, .62, 'GAMING · રમત', '#1a0f33', '#9dffe0', w / 2 - .03, 2.6, -2.45, -Math.PI / 2, 1.6); I.pick(w / 2 - 2.4, -3.3, L[3]); if (!LEAN && !K.few) I.customer(w / 2 - 1.6, -2.45, Math.PI / 2, 4, { st: 'sit', y: .5 }); yield;
  const cx = -5, cz = d / 2 - 3.4; K.box(3.4, .98, .65, 'gloss:#25282e', cx, 0, cz, 0, .02); I.box(3.42, .3, .02, I.mat(BG, .35, 0, .5), cx, .5, cz + .33, 0, 0); K.box(3.5, .045, .78, TOP, cx, .98, cz, 0, .014); K.solid(cx, cz, 3.5, .78); register(K, cx + .7, 1.025, cz - .05); register(K, cx - .8, 1.025, cz - .05);
  I.lamp(-3, 3.6, 0, '#e8f0ff', 10, 10); I.lamp(0, 2, -5.6, '#8fb4ff', 12, 8); I.lamp(w / 2 - 2, 1.8, -2.4, '#9a6cff', 8, 6); yield;
  const p = I.keeper = I.staff(o, cx + .7, cz - .78, 0, 0); I.till2(o, p, cx, cz + 1.05); I.posts([cx, cz], [w / 2 - 1.2, d / 2 - 3], [[-3.4, -1], [.4, 0], [5, 1]]); yield; I.staff(o, .7, -4.6, -.5, 1); yield;
  I.walker([[.6, 2.4], [.6, -4.6], [-3.35, -4.7], [-3.35, 2.4]], 1); yield; I.walker([[5.4, 2], [5.4, -5], [.4, -5], [.5, 2]], 2);
}
