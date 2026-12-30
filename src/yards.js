// What fills a street of houses: fences, hedges, sheds, hoops, mailboxes, toys, wood piles, dishes and
// block heater cords. Same rules as roadside.js: metres, front +z, standing on y = 0.
import * as THREE from 'three';
import { hash } from './world.js';
import { PAINT, STEEL, IRON, WOOD, PLASTIC, STONE, GLASS, LEAF, LAMP, PRINT, SNOW, bx, plank, cy, lathe, tube, ring, ball, rock, decal, snow, sprigs, scatter, bulb } from './roadkit.js';

const H = Math.PI / 2;
const move = (L, x = 0, y = 0, z = 0, ry = 0) => { const out = L.flat(Infinity).filter(Boolean); for (const g of out) { if (ry) g.rotateY(ry); g.translate(x, y, z); } return out; };

// ---- fences: one bay of 2.4 m along x, so runs can turn and break
function picket(col) {
  const L = [];
  for (const x of [-1.18, 1.18]) L.push(plank(.1, 1.08, .1, x, .54, -.03, col, 0, 0, 0, 2), snow(.14, .07, .14, x, 1.08, -.03, 0, x + 2));
  for (const y of [.3, .78]) L.push(plank(2.36, .08, .035, 0, y, 0, col, 0, 0, 0, 3));
  for (let i = 0; i < 17; i++) { const x = -1.08 + i * .135, h = .9 + (hash(i, 3) - .5) * .05, lean = (hash(i, 4) - .5) * .05; L.push(plank(.082, h, .022, x, .09 + h / 2, .03, col, 0, 0, lean, i)); }
  L.push(bx(2.3, .03, .05, 0, .82, .02, SNOW));
  return L;
}
function boards(col) {
  const L = [];
  for (const x of [-1.2, 1.2]) L.push(plank(.11, 1.86, .11, x, .93, -.05, col, 0, 0, 0, 9), snow(.15, .08, .15, x, 1.86, -.05, 0, x + 3));
  for (const y of [.35, 1.45]) L.push(plank(2.34, .09, .04, 0, y, -.02, col, 0, 0, 0, 4));
  for (let i = 0; i < 16; i++) L.push(plank(.138, 1.68 + (hash(i, 7) - .5) * .045, .024, -1.09 + i * .1455, .9, .015, ['#8c6e4f', '#80634a', '#97785a', '#75593f'][Math.floor(hash(i, 8) * 4)] , 0, 0, (hash(i, 9) - .5) * .012, i));
  L.push(snow(2.4, .07, .09, 0, 1.75, .0, 0, 5), snow(2.3, .11, .42, 0, 0, .1, 0, 8));
  return L;
}
function chainLink() {
  const L = [];
  for (const x of [-1.2, 1.2]) L.push(cy(.024, .024, 1.22, x, .61, 0, '#7f8489', STEEL, 8), ball(.035, x, 1.23, 0, '#7f8489', STEEL));
  L.push(cy(.016, .016, 2.4, 0, 1.17, 0, '#7f8489', STEEL, 8, 0, 0, H), decal(2.38, .59, 'link', 0, .32, 0, 0, [.45, .7, 0], 0, 0, true), decal(2.38, .59, 'link', 0, .88, 0, 0, [.45, .7, 0], 0, 0, true), snow(2.4, .1, .4, 0, 0, 0, 0, 6));
  return L;
}
// the front gate, left half open
function walkGate() {
  const c = '#6d7277', L = [...[-.62, .62].flatMap(x => [cy(.03, .03, 1.3, x, .65, 0, c, STEEL, 8), ball(.042, x, 1.31, 0, c, STEEL)])];
  const G = [cy(.016, .016, 1.1, .55, 1.06, 0, c, STEEL, 6, 0, 0, H), cy(.016, .016, 1.1, .55, .2, 0, c, STEEL, 6, 0, 0, H), cy(.016, .016, .9, .02, .63, 0, c, STEEL, 6), cy(.016, .016, .9, 1.1, .63, 0, c, STEEL, 6), decal(1.08, .84, 'link', .55, .63, 0, 0, [.45, .7, 0], 0, 0, true)];
  for (const g of G.flat()) if (g) L.push(g.rotateY(-.7).translate(-.6, 0, 0));
  return L;
}
// a street hockey net: red pipe frame, netting on the back and sides
function hockeyNet() {
  const r = '#a8322a', L = [];
  for (const x of [-.9, .9]) L.push(tube([[x, 0, 0], [x, 1.18, 0]], .026, r, PAINT, 2), tube([[x, 1.18, 0], [x * .8, .9, -.4], [x * .75, .04, -.75]], .02, r, PAINT, 6), tube([[x, .03, 0], [x * .75, .04, -.75]], .02, r, PAINT, 2));
  L.push(tube([[-.9, 1.18, 0], [.9, 1.18, 0]], .026, r, PAINT, 2), tube([[-.68, .04, -.75], [.68, .04, -.75]], .02, r, PAINT, 2));
  L.push(decal(1.5, 1.05, 'link', 0, .55, -.52, 0, [.8, 0, 0], .3, 0, true), snow(1.7, .07, .2, 0, 1.19, -.02, 0, 2));
  return L;
}
// a chair left out by the door all winter
const porchChair = () => [...lawnChair(), snow(.55, .09, .4, 0, .37, .08, 0, 5)];
// a clipped hedge: green and full in summer, a thicket of bare twigs under a snow cap in winter
function hedge(green) {
  const L = [];
  for (let i = 0; i < 4; i++) {
    const x = -.6 + i * .4, h = .72 + hash(i, 12) * .2;
    if (green) { L.push(ball(.3, x, h - .3, (hash(i, 13) - .5) * .08, '#2c5427', LEAF, 1, 1.15, .9), ball(.27, x + .1, .28, 0, '#24471f', LEAF, 1, 1.1, .95)); L.push(sprigs(60, x, h - .28, .0, .42, i % 2 ? '#376a2e' : '#47793a', i + 40, .9), sprigs(30, x, .35, 0, .4, '#2f5a28', i + 60, .5)); }
    else { L.push(sprigs(26, x, .08, 0, h * .68, '#4c3c30', i + 40, .48, .028, .05), sprigs(18, x + .08, .28, (hash(i, 9) - .5) * .06, h * .48, '#5f4d3f', i + 70, .42, .024, .08)); for (let k = 0; k < 3; k++) L.push(tube([[x, 0, 0], [x + (k - 1) * .09, h * .42, (hash(i, k) - .5) * .12], [x + (k - 1) * .17, h * .78, (hash(k, i) - .5) * .18]], .010, '#443428', WOOD, 3, 4)); }
  }
  if (!green) L.push(snow(1.62, .11, .46, 0, .54, 0, 0, 5), snow(1.75, .10, .60, 0, 0, 0, 0, 3));
  return L;
}

// ---- sheds with a gable roof, siding and a door
function shed(wall, roof, trim) {
  const L = [bx(2.4, 1.9, 1.95, 0, .99, 0, wall, [.7, 0, 0]), bx(2.55, .08, 2.1, 0, .04, 0, '#6d5236', WOOD)];
  for (let y = .24; y < 1.9; y += .19) L.push(bx(2.425, .018, 1.975, 0, y, 0, trim, [.8, 0, 0]));
  for (const x of [-1.2, 1.2]) for (const z of [-.975, .975]) L.push(plank(.1, 1.9, .1, x, .99, z, trim));
  // gable ends
  for (const s of [-1, 1]) for (let k = 0; k < 5; k++) L.push(bx(2.3 - k * .48, .12, .05, 0, 2.0 + k * .11, s * .95, wall, [.7, 0, 0]));
  for (const s of [-1, 1]) L.push(bx(1.5, .07, 2.3, s * .66, 2.24, 0, roof, [.6, .3, 0], 0, 0, -s * .43), snow(1.42, .1, 2.22, 0, 0, 0, 0, s + 3).rotateZ(-s * .43).translate(s * .68, 2.28, 0));
  L.push(bx(.2, .08, 2.34, 0, 2.55, 0, trim));
  // door with a cross brace, window, lamp
  L.push(plank(.9, 1.62, .045, -.35, .87, .99, '#7d5f3e', 0, 0, 0, 5), plank(1.0, .07, .03, -.35, 1.72, 1.0, trim), plank(.82, .07, .02, -.35, 1.5, 1.02, trim), plank(.82, .07, .02, -.35, .25, 1.02, trim), plank(.07, 1.45, .02, -.35, .87, 1.022, trim, 0, 0, .58), bx(.04, .14, .04, .02, .9, 1.04, '#23272a', IRON));
  L.push(bx(.55, .5, .03, .7, 1.25, .99, '#22303c', GLASS), bx(.64, .05, .06, .7, .98, 1.0, trim), bx(.64, .05, .05, .7, 1.52, 1.0, trim), bx(.03, .5, .04, .7, 1.25, 1.0, trim));
  L.push(snow(2.9, .2, 1.0, 0, 0, -1.2, 0, 4), snow(1.0, .12, .5, .9, 0, 1.15, 0, 9));
  return L;
}

function hoop() {
  const L = [
    bx(.7, .14, .5, 0, .07, 0, '#1d1f22', PLASTIC), cy(.052, .06, 2.9, 0, 1.55, -.05, '#2b2e33', IRON, 10), bx(.07, .07, .42, 0, 2.9, .12, '#2b2e33', IRON),
    bx(1.1, .68, .035, 0, 3.08, .34, '#dfe8ee', GLASS), ...[-1, 1].map(s => bx(.04, .72, .05, s * .57, 3.08, .34, '#c8102e')), ...[-1, 1].map(s => bx(1.18, .04, .05, 0, 3.08 + s * .36, .34, '#c8102e')),
    bx(.44, .03, .006, 0, 3.12, .362, '#c8102e'), bx(.44, .03, .006, 0, 2.86, .362, '#c8102e'), ...[-1, 1].map(s => bx(.03, .29, .006, s * .2, 2.99, .362, '#c8102e')),
    ring(.23, .013, 0, 2.82, .62, '#e8641c', PAINT, 0, H), bx(.06, .05, .08, 0, 2.82, .38, '#e8641c'),
  ];
  for (let k = 0; k < 10; k++) { const a = k / 10 * 6.283, b = (k + 2) / 10 * 6.283; L.push(tube([[Math.cos(a) * .225, 2.81, .62 + Math.sin(a) * .225], [Math.cos(b) * .14, 2.45, .62 + Math.sin(b) * .14]], .004, '#e9e9e4', PRINT, 1, 3), tube([[Math.cos(b) * .225, 2.81, .62 + Math.sin(b) * .225], [Math.cos(a) * .14, 2.45, .62 + Math.sin(a) * .14]], .004, '#e9e9e4', PRINT, 1, 3)); }
  L.push(snow(1.16, .08, .09, 0, 3.45, .34, 0, 2), snow(.8, .11, .6, 0, .12, 0, 0, 5), ball(.12, .55, .12, .35, '#c25a1c', [.8, 0, 0]));
  return L;
}
// the community mailbox at the end of every block
function communityBox() {
  const L = [bx(1.5, .1, .7, 0, .05, 0, '#8f8d86', STONE)];
  for (const [x, ry] of [[-.36, .03], [.36, -.02]]) L.push(bx(.16, .5, .16, x, .35, 0, '#55595d', IRON), bx(.62, .9, .42, x, 1.05, 0, '#a7acb1', [.4, .55, 0], 0, ry), bx(.66, .07, .46, x, 1.53, 0, '#7d848a', STEEL, 0, ry), decal(.56, .8, 'post', x, 1.06, .216, ry), snow(.64, .1, .44, x, 1.56, 0, ry, x * 5));
  L.push(snow(1.9, .12, .9, 0, 0, -.1, 0, 7));
  return L;
}

// ---- winter and summer odds and ends of a front yard
function sled() {
  const col = '#c8241c', L = [];
  for (let i = 0; i < 3; i++) L.push(bx(1.05, .022, .13, 0, .09, (i - 1) * .14, col, PLASTIC), bx(.22, .022, .13, .6, .14, (i - 1) * .14, col, PLASTIC, 0, 0, .55), bx(.1, .022, .13, .69, .22, (i - 1) * .14, col, PLASTIC, 0, 0, 1.3));
  L.push(tube([[.68, .24, -.2], [.82, .1, 0], [.68, .24, .2]], .006, '#e8e2cf', PRINT, 8, 3), ...[-.2, .2].map(z => bx(1.0, .07, .03, -.02, .045, z, '#8e1a14', PLASTIC)));
  return L;
}
function snowman() {
  const L = [ball(.36, 0, .3, 0, SNOW, PRINT, 1, .92, 1), ball(.26, .02, .76, 0, SNOW, PRINT), ball(.18, 0, 1.11, .02, SNOW, PRINT)];
  L.push(cy(.0, .03, .17, 0, 1.11, .24, '#e8761e', PLASTIC, 8, H), ...[-.06, .06].map(x => ball(.022, x, 1.16, .185, '#141414', IRON)), ...[0, 1, 2].map(i => ball(.022, 0, .64 + i * .11, .25 - i * .004, '#141414', IRON)));
  L.push(ring(.155, .035, 0, .95, 0, '#b3202a', [.9, 0, 0], 0, H), bx(.09, .26, .035, .12, .82, .2, '#b3202a', [.9, 0, 0], .2, 0, .2), lathe([[.19, 1.24], [.17, 1.27], [.14, 1.28], [.12, 1.4], [.05, 1.47], [0, 1.48]], 0, 0, '#1f4a7a', [.9, 0, 0], 12), ball(.045, 0, 1.5, 0, '#e9e9e4', [.9, 0, 0]));
  for (const s of [-1, 1]) L.push(tube([[s * .22, .82, 0], [s * .46, .98, .03], [s * .62, 1.14, .0]], .011, '#4a382b', WOOD, 6, 4), tube([[s * .46, .98, .03], [s * .55, .96, .08]], .007, '#4a382b', WOOD, 1, 4));
  return L;
}
function trike() {
  const col = '#1f8a5b', L = [ring(.15, .025, .28, .17, 0, '#17181a', PLASTIC), ...[-.2, .2].map(z => ring(.09, .022, -.22, .11, z, '#17181a', PLASTIC))];
  L.push(tube([[.28, .17, 0], [.18, .48, 0], [.14, .56, 0]], .018, col, PAINT, 6), tube([[.18, .42, 0], [-.05, .26, 0], [-.22, .11, 0]], .022, col, PAINT, 6), tube([[-.22, .11, -.2], [-.22, .11, .2]], .012, '#8d949a', STEEL, 1), tube([[.14, .55, -.17], [.14, .57, .17]], .012, '#c8102e', PLASTIC, 1), bx(.17, .05, .12, -.12, .36, 0, '#c8102e', PLASTIC), tube([[-.12, .34, 0], [-.1, .22, 0]], .012, col, PAINT, 1));
  return L;
}
function pool() {
  return [ring(.62, .07, 0, .07, 0, '#2a9fd6', [.3, 0, 0], 0, H), ring(.62, .07, 0, .19, 0, '#4cc3e8', [.3, 0, 0], 0, H), cy(.6, .6, .02, 0, .1, 0, '#7fd3ee', GLASS, 20), ball(.14, .2, .25, .1, '#f2b81c', [.3, 0, 0]), ball(.07, -.25, .17, -.2, '#e23b5a', [.3, 0, 0])];
}
function lawnChair() {
  const c = '#2f7d6a', L = [];
  for (const x of [-.34, .34]) L.push(plank(.09, .03, .8, x, .56, .02, '#7d5f3e'), plank(.07, .56, .07, x, .28, .34, '#7d5f3e'), plank(.07, .72, .07, x, .34, -.28, '#7d5f3e', -.25));
  for (let i = 0; i < 6; i++) L.push(bx(.6, .022, .085, 0, .36 - i * .012, .3 - i * .098, c, PAINT, -.1));
  for (let i = 0; i < 5; i++) L.push(bx(.095, .74 - Math.abs(i - 2) * .05, .022, (i - 2) * .115, .68 - Math.abs(i - 2) * .02, -.33, c, PAINT, -.3));
  return L;
}
function gardenLight() {
  return [cy(.012, .012, .42, 0, .21, 0, '#2b2e33', IRON, 6), cy(.045, .035, .08, 0, .46, 0, '#f4e3b0', LAMP, 10), lathe([[.085, .5], [.05, .54], [0, .55]], 0, 0, '#2b2e33', IRON, 10), snow(.12, .05, .12, 0, .54, 0, 0, 1)];
}
// split logs stacked under a tarp against the house wall
function woodPile() {
  const L = [];
  for (let row = 0; row < 6; row++) for (let i = 0; i < 11 - (row > 3 ? row - 3 : 0); i++) {
    const r = .062 + hash(row, i) * .022, x = -.75 + i * .14 + (row % 2) * .065 + (hash(i, row) - .5) * .03, y = .07 + row * .118;
    L.push(cy(r, r, .4, x, y, .24 + (hash(i, row, 3) - .5) * .06, ['#6d5033', '#7d5e3e', '#5b4430'][(i + row) % 3], WOOD, 8, H), cy(r * .84, r * .84, .404, x, y, .24 + (hash(i, row, 3) - .5) * .06, ['#cfae7c', '#d8bb8c', '#bf9a68'][(i * 2 + row) % 3], WOOD, 8, H));
  }
  L.push(plank(.07, .95, .07, -.86, .47, .24, '#5b4430'), plank(.07, .95, .07, .84, .47, .24, '#5b4430'), bx(1.3, .025, .48, -.1, .8, .23, '#1f5fa8', PLASTIC, .04, 0, -.03), snow(1.3, .09, .46, -.1, .81, .23, 0, 4), rock(.05, .95, .05, .4, '#c9a878'));
  return L;
}
// wall at z = 0, hung near the eaves
function dish() {
  return [bx(.14, .2, .04, 0, 2.55, .02, '#55595d', IRON), tube([[0, 2.55, .03], [0, 2.56, .3], [0, 2.72, .34]], .022, '#8d949a', STEEL, 10),
    ball(.32, 0, 2.78, .4, '#d9dcde', [.35, .35, 0], 1, .9, .16), ball(.27, 0, 2.78, .435, '#c6cacd', [.35, .35, 0], 1, .9, .09), tube([[0, 2.52, .42], [0, 2.62, .72], [0, 2.7, .78]], .01, '#55595d', IRON, 8, 4), cy(.035, .045, .09, 0, 2.72, .77, '#2b2e33', PLASTIC, 8, H),
    tube([[0, 2.45, .03], [.08, 1.9, .025], [.08, .6, .022], [.06, .05, .03]], .006, '#17181a', PLASTIC, 14, 3)];
}
// the orange lead from the house to the car's nose: 4.2 m along +z, outlet post at z = 0
function heaterCord() {
  const c = '#e8641c';
  return [bx(.09, .62, .09, 0, .31, 0, '#6d5236', WOOD), bx(.13, .15, .07, 0, .58, .05, '#d9d6cc', PLASTIC), bx(.06, .07, .05, 0, .58, .11, c, PLASTIC), snow(.14, .06, .14, 0, .66, 0, 0, 1),
    tube([[0, .58, .13], [.04, .22, .5], [.1, .025, .9], [-.14, .02, 1.7], [.12, .02, 2.5], [-.08, .02, 3.3], [.02, .12, 3.85], [0, .56, 4.2]], .012, c, PLASTIC, 40, 4), bx(.07, .06, .09, 0, .56, 4.22, '#17181a', PLASTIC)];
}
function blower() {
  const r = '#c8241c';
  return [bx(.62, .3, .3, 0, .2, .3, r), lathe([[.0, 0], [.1, .02], [.12, .1]], 0, 0, '#2b2e33', IRON, 8).translate(0, .1, .3), ...[-1, 1].map(s => bx(.04, .36, .34, s * .33, .23, .32, r)), bx(.34, .26, .34, 0, .44, -.05, '#2b2e33', IRON), bx(.22, .14, .2, 0, .62, -.03, r), tube([[.08, .42, .26], [.1, .7, .2], [.06, .86, .34]], .055, r, PAINT, 8, 8),
    ...[-1, 1].map(s => cy(.17, .17, .11, s * .32, .17, -.12, '#141517', PLASTIC, 14, 0, 0, H)), ...[-1, 1].map(s => tube([[s * .22, .34, -.1], [s * .24, .8, -.55], [s * .2, .95, -.72]], .018, '#2b2e33', IRON, 8)), tube([[-.2, .95, -.72], [.2, .95, -.72]], .014, '#17181a', PLASTIC, 1), snow(.62, .06, .3, 0, .36, .3, 0, 2)];
}
// a row of sticks with orange tips marking where the lawn begins, for the plough
function stakes() {
  const L = [];
  for (const x of [-.9, 0, .9]) L.push(cy(.009, .009, 1.1, x, .55, (hash(x, 1) - .5) * .06, '#8a6b47', WOOD, 5), cy(.014, .014, .18, x, 1.05, (hash(x, 1) - .5) * .06, '#e8641c', PLASTIC, 6));
  return L;
}

export const YARD_KINDS = {
  picket: [() => picket('#e4e0d6'), 110, 140, { near: 24, shade: .35, low: true }], picketB: [() => picket('#8a5a3a'), 110, 80, { near: 24, shade: .35 }],
  boards: [() => boards('#8a6c4e'), 120, 170, { near: 24, low: true }], chain: [chainLink, 90, 140, { near: 24, shade: .2 }], walkGate: [walkGate, 70, 16, { near: 22, shade: .2 }], hockeyNet: [hockeyNet, 90, 10, {}], porchChair: [porchChair, 55, 20, { when: 'snow' }],
  hedgeW: [() => hedge(false), 70, 60, { near: 18, when: 'snow' }], hedgeG: [() => hedge(true), 90, 60, { near: 22, when: 'bare', low: true }],
  shedA: [() => shed('#8e9aa3', '#3d4248', '#e4e0d6'), 160, 24, { low: true, near: 34 }], shedB: [() => shed('#9c4a38', '#2f3338', '#d9d2c0'), 160, 24, { near: 34 }],
  hoop2: [hoop, 110, 14], mailbank: [communityBox, 90, 10, { low: true }],
  sled: [sled, 55, 16, { when: 'snow' }], snowman: [snowman, 90, 10, { when: 'snow' }], trike: [trike, 50, 14, { when: 'bare' }], pool: [pool, 60, 8, { when: 'bare' }], lawnChair: [lawnChair, 60, 20, { when: 'bare' }],
  gardenLight: [gardenLight, 40, 60, { near: 18, shade: .3 }], woodPile: [woodPile, 70, 16], dish: [dish, 80, 24, { shade: 0 }], heater: [heaterCord, 45, 20, { near: 22, shade: 0, when: 'snow' }], blower: [blower, 60, 10, { when: 'snow' }], stakes: [stakes, 45, 40, { near: 20, shade: 0, when: 'snow' }],
};
