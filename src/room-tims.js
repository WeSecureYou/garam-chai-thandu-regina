// The doughnut shop: warm wood and red vinyl, a lit doughnut wall, the brewers, menu boards under a slat
// canopy, booths along one side and little tables along the other, and the drive-thru window at the back.
import * as THREE from 'three';
import { canvasTex, write } from './roomkit.js';
import { LEAN } from './lean.js';

export function* timsRoom(I, o, K) {
  const b = I.b, w = 13, d = 12, h = 3.4, r = K.r, cz = -d / 2 + 3.1, RED = b.bg;
  I.sound = 'cafe'; I.look = { level: 3.7, bounce: .5, tint: '#ffe2c0', air: '#ffe9cc', ground: '#7a5c44', mirror: 5 };
  const black = I.mat('#17181b', .38, .35), chrome = I.mat('#c9ced3', .2, .9), white = I.mat('#f3efe6', .55), glow = I.mat('#ffe7c2', 1, 0, 1.8), dark = I.mat('#2a1a10', .6);
  K.shell({ w, d, h, floor: 'porcelain:#a08b74:#62564a', walls: { n: 'paint:#3a2f29', s: 'paint:#ece2cc', all: 'paint:#e8dcc4' }, ceil: 'paint:#efe9dc', open: true });
  K.storefront({ frame: '#2e2a28' });
  K.wear([[0, d / 2 - .6, .3, cz + 1.4, 1], [.3, cz + 1.2, 3, cz + 1.2, .7], [0, 2.4, -4.4, 1.4, .5], [.3, 2, 3.6, 2.2, .5]]);

  // ----- walls
  K.box(w - .1, .42, .03, 'gloss:' + RED, 0, h - .5, -d / 2 + .02, 0, 0);
  for (const s of [-1, 1]) {
    const x = s * (w / 2 - .02), ry = -s * Math.PI / 2;
    K.box(d - .2, 1.12, .035, 'wood:#8a5a36', x, .1, 0, ry, 0);
    for (let z = -d / 2 + .6; z < d / 2 - .4; z += .62) I.box(.012, 1.05, .02, dark, x - s * .022, .13, z, 0, 0);
    I.box(.06, .05, d - .2, black, x - s * .025, 1.22, 0, 0, .012);
  }
  // framed pictures over the booths: coffee, the doughnut, the prairie
  const art = [(g) => { g.fillStyle = '#efe3c8'; g.fillRect(0, 0, 256, 320); g.fillStyle = RED; g.beginPath(); g.moveTo(74, 130); g.lineTo(182, 130); g.lineTo(168, 252); g.lineTo(88, 252); g.fill(); g.fillStyle = '#3a2418'; g.fillRect(70, 118, 116, 14); g.strokeStyle = '#8a6a52'; g.lineWidth = 5; for (const u of [104, 128, 152]) { g.beginPath(); g.moveTo(u, 108); g.bezierCurveTo(u - 18, 82, u + 18, 70, u, 40); g.stroke(); } write(g, 'હંમેશા તાજી', 128, 290, 30, '#5a2a16'); },
    (g) => { g.fillStyle = '#7a1f22'; g.fillRect(0, 0, 256, 320); g.strokeStyle = '#c98a3f'; g.lineWidth = 46; g.beginPath(); g.arc(128, 150, 66, 0, 7); g.stroke(); g.strokeStyle = '#4a2312'; g.lineWidth = 34; g.beginPath(); g.arc(128, 145, 66, 0, 7); g.stroke(); for (let i = 0; i < 70; i++) { const a = r() * 7, q = 52 + r() * 28; g.fillStyle = ['#fff', '#f2c418', '#2a8fd0', '#ef8fae'][i % 4]; g.fillRect(128 + Math.cos(a) * q, 145 + Math.sin(a) * q, 9, 3); } write(g, 'રોજ સવારે', 128, 280, 32, '#f7e6c4'); },
    (g) => { const q = g.createLinearGradient(0, 0, 0, 220); q.addColorStop(0, '#5f86b0'); q.addColorStop(1, '#f2d9b0'); g.fillStyle = q; g.fillRect(0, 0, 256, 320); g.fillStyle = '#e9edf2'; g.fillRect(0, 210, 256, 110); g.fillStyle = '#8a2c22'; g.fillRect(150, 160, 34, 62); g.beginPath(); g.moveTo(144, 164); g.lineTo(167, 130); g.lineTo(190, 164); g.fill(); g.strokeStyle = '#6a5a48'; g.lineWidth = 2; for (let x = 8; x < 256; x += 22) { g.beginPath(); g.moveTo(x, 250); g.lineTo(x, 232); g.stroke(); } write(g, 'SASKATCHEWAN', 128, 292, 22, '#33465a', { font: 'sans' }); }];
  art.forEach((draw, i) => { const z = -1 + i * 2.35, x = -w / 2 + .05; I.box(.04, .9, .74, black, x - .015, 1.6, z, 0, .008); const q = I.pic(.64, .8, K.keep(canvasTex(256, 320, draw)), x + .012, 2.05, z, Math.PI / 2); q.material.roughness = .35; });
  // the clock
  const face = K.keep(canvasTex(128, 128, g => { g.fillStyle = '#f4f1ea'; g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill(); g.strokeStyle = '#1a1a1a'; g.lineWidth = 3; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; g.beginPath(); g.moveTo(64 + Math.cos(a) * 50, 64 + Math.sin(a) * 50); g.lineTo(64 + Math.cos(a) * 57, 64 + Math.sin(a) * 57); g.stroke(); } g.lineWidth = 6; g.beginPath(); g.moveTo(64, 64); g.lineTo(40, 46); g.stroke(); g.lineWidth = 4; g.beginPath(); g.moveTo(64, 64); g.lineTo(90, 44); g.stroke(); }));
  I.put(new THREE.CylinderGeometry(.24, .24, .05, 28).rotateX(Math.PI / 2), black, 5.1, 2.5, -d / 2 + .04);
  const dial = I.pic(.42, .42, face, 5.1, 2.5, -d / 2 + .072); dial.material.transparent = true; dial.material.alphaTest = .5;

  yield;
  // ----- menu boards and the slat canopy over the counter
  I.menuBoards(2.45, -d / 2 + .09, 4, 1.56);
  for (let x = -3.9; x <= 3.91; x += .2) K.box(.07, .11, 3.6, 'wood:#9a6a3e', x, 3.08, -d / 2 + 1.8, 0, .006);
  K.box(7.9, .16, .1, 'wood:#6e4526', 0, 3.04, -d / 2 + 3.62, 0, .01);
  for (let x = -3; x <= 3; x += 1.5) { I.put(new THREE.CylinderGeometry(.075, .075, .03, 14), black, x, 3.07, cz + .15); I.put(new THREE.CylinderGeometry(.05, .05, .012, 14), glow, x, 3.05, cz + .15); K.light(x, 3.02, cz + .15, '#ffdcae', 1.1); }

  // ----- the doughnut wall: three tilted trays in a wooden case
  const bz = -d / 2 + .04, DX = -3.15, ICE = ['choc', 'pink', 'vanilla', 'maple', 'sugar', 'crust'];
  K.box(3.3, .92, .55, 'wood:#6e4526', DX, 0, bz + .28, 0, .01); K.box(3.3, .05, .6, 'stone:#2e2b29', DX, .92, bz + .3);
  for (const u of [-1.65, 1.65]) K.box(.07, 1.12, .5, 'wood:#6e4526', DX + u, .97, bz + .25);
  K.box(3.24, 1.12, .02, 'paint:#e9dcc0', DX, .97, bz + .02, 0, 0); K.box(3.37, .09, .52, 'wood:#6e4526', DX, 2.02, bz + .26);
  for (let l = 0; l < 3; l++) {
    const y = 1.04 + l * .33, z = bz + .26, tilt = .34;
    I.put(new THREE.BoxGeometry(3.2, .014, .4), chrome, DX, y, z, 0, tilt); I.box(3.2, .035, .016, chrome, DX, y - .085, z + .2, 0, 0);
    I.box(3.2, .012, .03, glow, DX, y + .26, bz + .5, 0, 0); for (const u of [-1.1, 0, 1.1]) K.light(DX + u, y + .24, bz + .52, '#ffd9a0', .16, .5);
    for (let i = 0; i < 17; i++) for (let j = 0; j < 2; j++) {
      const x = DX - 1.5 + i * .187, dz = -.085 + j * .17, yy = y + .012 - dz * Math.tan(tilt), kind = (l * 2 + (i / 3 | 0)) % 6;
      if (l === 0 && i > 11) { K.goods('muffin', kind % 2 ? 'berry' : 'choc', x, yy, z + dz, .11, .1, .11, i, tilt * .5); continue; }
      K.goods('donut', 'crust', x, yy, z + dz, .15, .055, .15, i * 1.7, tilt); if (kind < 5) K.goods('icing', ICE[kind], x, yy + .018, z + dz + .006, .148, .056, .148, i * 2.3 + j, tilt);
    }
    for (let i = 0; i < 6; i++) { I.box(.13, .045, .006, white, DX - 1.33 + i * .53, y - .105, z + .212, 0, 0); }
  }
  I.pic(1.9, .2, K.keep(canvasTex(512, 54, g => { g.fillStyle = '#6e4526'; g.fillRect(0, 0, 512, 54); write(g, 'તાજા ડોનટ · FRESH BAKED', 256, 29, 34, '#f7e6c4'); })), DX, 1.97, bz + .53);

  yield;
  // ----- the coffee line: steel bench, brewers with their pots, cups, cream
  K.box(4.9, .9, .62, 'steel', 1.35, 0, bz + .33, 0, .01); K.box(4.96, .04, .66, 'steel:#d2d6da', 1.35, .9, bz + .34);
  for (let i = 0; i < 3; i++) {
    const x = -.35 + i * .95;
    K.box(.62, .12, .46, 'gloss:#1d1f23', x, .94, bz + .3); K.box(.62, .34, .2, 'gloss:#1d1f23', x, 1.06, bz + .17); K.box(.64, .2, .46, 'steel', x, 1.4, bz + .3, 0, .03);
    I.box(.2, .05, .008, I.mat(RED, .5), x, 1.47, bz + .535, 0, 0); I.box(.02, .02, .008, I.mat('#46e06a', 1, 0, 2), x + .22, 1.45, bz + .535, 0, 0);
    for (const u of [-.15, .15]) { I.cyl(.085, .15, I.mat('#2b1408', .08, .1), x + u, 1.07, bz + .38, .095, 14); I.cyl(.096, .035, black, x + u, 1.22, bz + .38, .07, 14); I.put(new THREE.TorusGeometry(.055, .012, 6, 12, Math.PI), black, x + u, 1.14, bz + .475, Math.PI / 2, 0, -Math.PI / 2); }
  }
  for (let i = 0; i < 6; i++) for (let k = 0; k < 3 + (i * 5 % 4); k++) K.goods('cup', 'cup', 2.55 + (i % 3) * .13, .94 + k * .035, bz + .22 + (i / 3 | 0) * .14, .095, .12, .095);
  for (let i = 0; i < 2; i++) { const x = 3.15 + i * .32; K.box(.24, .42, .3, 'steel', x, .94, bz + .25, 0, .03); I.cyl(.025, .05, black, x, 1.02, bz + .43); }
  I.hard(-.55, bz + .33, 8.9, .66); K.shadow(-.55, bz + .34, 8.9, .66);

  yield;
  // ----- drive-thru window in the east wall
  const wx = w / 2 - .03, wz = -d / 2 + 1.5;
  I.box(.08, 1.3, 1.5, chrome, wx - .02, .95, wz, 0, .012);
  const out = I.pic(1.34, 1.14, K.keep(canvasTex(384, 320, g => { g.fillStyle = I.night ? '#141a2c' : '#cfd9e3'; g.fillRect(0, 0, 384, 320); g.fillStyle = '#2d4560'; g.fillRect(40, 150, 330, 170); g.fillStyle = I.night ? '#3a4a66' : '#9fb4c8'; g.fillRect(80, 90, 210, 66); g.fillStyle = '#f6f8fa'; g.fillRect(70, 76, 230, 18); for (let i = 0; i < 120; i++) { g.fillStyle = `rgba(255,255,255,${.3 + r() * .6})`; g.fillRect(r() * 384, r() * 320, 3, 3); } })), wx - .066, 1.6, wz, -Math.PI / 2, I.night ? .5 : .8);
  out.material.color.set('#151515');
  I.box(.03, 1.14, .04, chrome, wx - .08, 1.03, wz, 0, 0); K.box(.26, .05, 1.6, 'steel', wx - .12, .93, wz);
  I.pic(1.3, .2, K.keep(canvasTex(400, 62, g => { g.fillStyle = RED; g.fillRect(0, 0, 400, 62); write(g, 'DRIVE-THRU · ગાડીવાળા', 200, 33, 30, '#fff'); })), wx - .07, 2.42, wz, -Math.PI / 2, .3);

  // ----- the counter: slatted wood front, pale stone top, pastry case, two tills, pick-up
  K.box(7.3, .98, .62, 'paint:#2c2420', 0, .07, cz, 0, .01); I.box(7.2, .07, .56, black, 0, 0, cz - .02, 0, 0);
  for (let x = -3.6; x <= 3.601; x += .12) K.box(.085, .93, .035, 'wood:#a2703f', x, .08, cz + .325, 0, .012);
  K.box(7.45, .055, .8, 'stone:#e9e3d6', 0, 1.05, cz + .03, 0, .016); K.box(7.4, .05, .06, 'steel', 0, 1.0, cz + .38, 0, .012);
  I.pic(2.1, .52, K.keep(canvasTex(512, 128, g => { g.fillStyle = RED; g.fillRect(0, 0, 512, 128); write(g, 'Tim Hortons', 256, 66, 86, '#fff', { font: 'script', max: 480 }); })), 1.05, .58, cz + .347);
  K.solid(0, cz, 7.45, .8);
  // pastry case
  const px = -2.35;
  K.box(2, .06, .56, 'steel', px, 1.1, cz + .06); K.box(2, .012, .5, 'steel', px, 1.34, cz + .04);
  for (const u of [-1, 0, 1]) I.box(.025, .46, .025, chrome, px + u * .99, 1.14, cz + .32, 0, 0);
  I.box(2.02, .03, .6, chrome, px, 1.6, cz + .06, 0, .01); I.box(1.94, .012, .04, glow, px, 1.585, cz + .26, 0, 0); I.glass(1.98, .44, px, 1.38, cz + .325);
  for (let i = 0; i < 11; i++) { const x = px - .87 + i * .174; K.goods('muffin', ['berry', 'choc', 'crust'][(i / 4 | 0) % 3], x, 1.16, cz + .1, .12, .11, .12, i); for (let j = 0; j < 2; j++) K.goods(i < 6 ? 'donut' : 'loaf', 'crust', x, 1.35, cz - .06 + j * .2, i < 6 ? .15 : .1, i < 6 ? .055 : .07, i < 6 ? .15 : .16, i); if (i < 6) for (let j = 0; j < 2; j++) K.goods('icing', ICE[(i / 2 | 0) + 1], x, 1.368, cz - .06 + j * .2, .148, .056, .148, i + j); }
  // a tray of timbits
  K.box(.42, .05, .3, 'card:#c9a46c', -.95, 1.105, cz + .1); for (let i = 0; i < 22; i++) K.goods('ball', ['sugar', 'choc', 'maple', 'vanilla'][i % 4], -1.11 + (i % 6) * .063 + (i > 17 ? .03 : 0), 1.155 + (i > 17 ? .045 : 0), cz + .03 + (i > 17 ? .08 : (i / 6 | 0) * .06), .058);
  // tills: the back of the screen, the card reader and the customer's little display
  for (const x of [.15, 1.95]) {
    I.box(.3, .05, .24, black, x, 1.105, cz - .14); I.box(.04, .2, .04, black, x, 1.14, cz - .14); I.box(.42, .28, .03, black, x, 1.3, cz - .12, 0, .012);
    I.pic(.14, .09, K.keep(canvasTex(128, 80, g => { g.fillStyle = '#0f2b3d'; g.fillRect(0, 0, 128, 80); write(g, '$ 0.00', 64, 42, 28, '#8ff0c0', { font: 'sans' }); })), x + .1, 1.37, cz - .102, 0, 1);
    I.box(.085, .035, .17, black, x + .38, 1.105, cz + .24); I.box(.06, .006, .05, I.mat('#2e8f62', .5, 0, .8), x + .38, 1.14, cz + .21, 0, 0);
  }
  I.cyl(.055, .13, I.mat('#d8e6ea', .1, .3), -.45, 1.105, cz + .24); for (let k = 0; k < 5; k++) K.goods('cup', 'cup', .9, 1.105 + k * .03, cz - .05, .1, .125, .1);
  // pick-up end: tray, bags, cups waiting
  K.box(.52, .022, .38, 'gloss:#4a2a1c', 3.05, 1.105, cz + .08); K.goods('cup', 'cup', 2.92, 1.128, cz + .06, .11, .14, .11); K.goods('cup', 'cup', 3.08, 1.128, cz + .14, .09, .115, .09); K.goods('donut', 'crust', 3.18, 1.128, cz + .0, .13, .05, .13);
  for (const [u, hh] of [[3.45, .24], [-3.45, .2]]) { K.box(.18, hh, .12, 'card', u, 1.105, cz, .2, .01); I.box(.1, .06, .002, I.mat(RED, .6), u, 1.19, cz + .072, .2, 0); }
  const stand = (x, text) => { I.cyl(.012, .2, chrome, x, 1.105, cz + .28); I.pic(.5, .15, K.keep(canvasTex(256, 76, g => { g.fillStyle = RED; g.fillRect(0, 0, 256, 76); write(g, text, 128, 40, 34, '#fff', { max: 240 }); })), x, 1.37, cz + .285, 0, .25); };
  stand(.7, 'ORDER · ઓર્ડર'); stand(2.7, 'PICK UP · લો');

  yield;
  // ----- booths down the west side
  const bx = -w / 2 + .75, seats = [];
  for (const [i, z] of [-.85, 1.5, 3.85].entries()) {
    for (const s of [-1, 1]) {
      K.box(1.34, .34, .46, 'wood:#6e4526', bx, 0, z + s * .72); K.box(1.3, .13, .48, 'fabric:#97222a', bx, .34, z + s * .7, 0, .055);
      K.box(1.3, .72, .14, 'fabric:#97222a', bx, .46, z + s * .93, 0, .06); K.box(1.34, .05, .18, 'wood:#6e4526', bx, 1.18, z + s * .93, 0, .012);
      for (const u of [-.32, .32]) I.box(.008, .6, .006, I.mat('#5e1217', .9), bx + u, .52, z + s * .855, 0, 0);
      I.hard(bx, z + s * .8, 1.34, .46);
    }
    K.box(1.02, .045, .66, 'wood:#c2955f', bx + .06, .72, z, 0, .02); I.cyl(.04, .72, chrome, bx + .06, 0, z); I.cyl(.22, .025, black, bx + .06, 0, z);
    K.solid(bx, z, 1.34, 2.05);
    K.goods('cup', 'cup', bx + .3, .765, z - .14, .095, .12, .095); if (i !== 1) { I.cyl(.12, .008, white, bx - .1, .765, z + .1, .13, 18); K.goods('donut', 'crust', bx - .1, .773, z + .1, .14, .05, .14); K.goods('icing', ICE[i], bx - .1, .79, z + .1, .138, .05, .138); }
    I.spot(bx + 1.2, z, .9, 'E', { gu: 'બેસીને જમો', en: 'Sit and eat' }, () => I.dine()); seats.push([bx - .1, z - .66, 0]);
    // a black pendant over each table
    I.cyl(.006, h - 2.3, black, bx + .06, 2.3, z); I.put(new THREE.CylinderGeometry(.05, .2, .18, 18, 1, true), black, bx + .06, 2.22, z); I.put(new THREE.CylinderGeometry(.045, .045, .06, 12), black, bx + .06, 2.32, z); I.put(new THREE.SphereGeometry(.055, 10, 8), I.mat('#ffd9a0', 1, 0, 2.4), bx + .06, 2.16, z); K.light(bx + .06, 2.12, z, '#ffc988', .55, .6);
  }
  yield;
  // ----- little round tables and bent-back chairs on the east side
  const chair = (x, z, ry) => {
    const s = Math.sin(ry), c = Math.cos(ry), at = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
    K.put(new THREE.CylinderGeometry(.2, .19, .045, 20), 'wood:#9a6436', x, .47, z);
    for (const a of [-1, 1]) for (const e of [-1, 1]) { const [u, v] = at(a * .14, e * .14); I.put(new THREE.CylinderGeometry(.016, .012, .46, 7), black, u, .23, v, ry, e * .07, -a * .07); }
    for (const a of [-1, 1]) { const [u, v] = at(a * .14, -.17); I.put(new THREE.CylinderGeometry(.014, .014, .42, 7), black, u, .68, v, ry, -.1); }
    const [u, v] = at(0, -.19); K.put(new THREE.CylinderGeometry(.2, .2, .13, 14, 1, false, Math.PI - .85, 1.7).translate(0, 0, .16), 'wood:#9a6436', u, .86, v, ry);
  };
  for (const [i, z] of [-.5, 1.9].entries()) {
    const x = 4.35;
    K.put(new THREE.CylinderGeometry(.4, .4, .04, 26), 'wood:#c2955f', x, .74, z); I.cyl(.035, .72, chrome, x, 0, z); I.cyl(.25, .022, black, x, 0, z);
    chair(x - .62, z, Math.PI / 2); chair(x + .62, z + .04, -Math.PI / 2 + .12);
    K.goods('cup', 'cup', x + .12, .762, z - .1, .095, .12, .095); K.solid(x, z, 1.55, .8);
    I.spot(x, z + .9, .85, 'E', { gu: 'બેસીને જમો', en: 'Sit and eat' }, () => I.dine()); if (!i) seats.push([x - .6, z, Math.PI / 2]);
  }
  // waste and trays beside the door, coffee to take home along the front
  K.box(.55, 1.05, 1.5, 'wood:#8a5a36', w / 2 - .34, 0, 4.1, 0, .02); K.box(.6, .04, 1.55, 'stone:#2e2b29', w / 2 - .34, 1.05, 4.1);
  for (const [k, t] of ['કચરો', 'CANS', 'PAPER'].entries()) { const z = 3.62 + k * .48; I.box(.012, .2, .3, black, w / 2 - .622, .68, z, 0, .004); I.pic(.3, .08, K.keep(canvasTex(128, 34, g => { g.fillStyle = '#efe6d2'; g.fillRect(0, 0, 128, 34); write(g, t, 64, 18, 22, '#3a2a1c'); })), w / 2 - .622, .9, z, -Math.PI / 2); }
  for (let k = 0; k < 6; k++) K.box(.4, .016, .32, 'gloss:#4a2a1c', w / 2 - .34, 1.09 + k * .022, 3.7, .05 * (k % 3), .006); K.solid(w / 2 - .34, 4.1, .6, 1.55);
  for (let l = 0; l < 3; l++) { K.box(1.3, .03, .3, 'wood:#6e4526', -w / 2 + 1.1, .55 + l * .42, d / 2 - .35, 0, .006); for (let i = 0; i < 7; i++) K.goods('can', l === 1 ? 'cupwhite' : 'cup', -w / 2 + .58 + i * .173, .58 + l * .42, d / 2 - .35, .15, l === 1 ? .13 : .2, .15, i * .2); }
  K.box(.04, 1.5, .34, 'wood:#6e4526', -w / 2 + .43, 0, d / 2 - .35); K.box(.04, 1.5, .34, 'wood:#6e4526', -w / 2 + 1.77, 0, d / 2 - .35); K.solid(-w / 2 + 1.1, d / 2 - .35, 1.4, .36);
  // a folding board by the door
  for (const s of [-1, 1]) I.pic(.56, .84, K.keep(canvasTex(256, 384, g => { g.fillStyle = RED; g.fillRect(0, 0, 256, 384); g.strokeStyle = '#f7e6c4'; g.lineWidth = 8; g.strokeRect(14, 14, 228, 356); write(g, 'ગરમ ચા', 128, 90, 48, '#fff'); write(g, 'ઠંડીમાં', 128, 150, 36, '#f7e6c4'); write(g, 'DOUBLE', 128, 228, 44, '#fff', { font: 'sans', wt: 800 }); write(g, 'DOUBLE', 128, 276, 44, '#fff', { font: 'sans', wt: 800 }); write(g, '$2.09', 128, 336, 40, '#ffd76a', { font: 'sans' }); })), -2.6, .43, 3.1 + s * .12, s > 0 ? 0 : Math.PI, .06, -.27);
  K.solid(-2.6, 3.1, .6, .4);

  // ----- light: warm, pooled at the counter, the wall of doughnuts and the tables
  for (const x of [-4.4, -1.5, 1.5, 4.4]) for (const z of [-.6, 1.7, 4]) K.pot(x, h, z, '#ffe2ba', .8);
  I.lamp(-.2, 2.75, -2.1, '#ffd9a8', 17, 10); I.lamp(-4.6, 2.05, 1.5, '#ffc988', 12, 8); I.lamp(3.6, 2.8, .8, '#ffe0b8', 14, 10);
  yield;
  // ----- people: two at the tills, one filling the wall, one on the headset; a line; people sitting
  const p = I.keeper = I.staff(o, .55, cz - .72, 0, 0); yield; I.staff(o, 1.95, cz - .74, -.2, 1); yield; I.staff(o, DX + .5, bz + 1.05, Math.PI, 2); yield; I.staff(o, wx - .8, wz, Math.PI / 2, 3); yield;
  I.customer(-1.15, cz + 1.05, Math.PI, 2); yield; I.customer(-1.3, cz + 2.0, Math.PI - .15, 4);
  for (const [i, [x, z, yaw]] of seats.entries()) if (i !== 1 && (!LEAN || !i)) { yield; I.customer(x, z, yaw, 5 + i * 3, { st: 'sit', y: .5 }); }
  I.walker([[1.7, 4], [1.7, -.6], [2.8, cz + 1.3], [2.4, 3.6]], 1);
  I.kiosk(o, w / 2 - .45, -2.2, -Math.PI / 2);
  I.posts([0, cz], [w / 2 - 1.2, -d / 2 + 1.1], [[-3, cz - 1], [0, cz - 1], [3, cz - 1]]);
  I.spot(.5, cz + 1.1, 1.6, 'E', { gu: 'ઓર્ડર અથવા કામ', en: 'Order or ask for work' }, () => I.ready ? I.collect() : I.menu(o, p));
}
