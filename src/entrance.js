// Real front doors: a bay of the ground floor is left out of the wall and built as a porch you could walk into, with
// steps, side walls, a ceiling lamp, glazed doors with rooms behind them, and a canopy or a stone surround.
import { L } from './citytex.js';
import { grid } from './glazing.js';
import { lin, SNOW, DARK, STONE, TRIM } from './facade.js';

const FRAME = ['#2b2e32', '#8d9296', '#3a2c22', '#1f3a33'].map(lin), WOOD = ['#5a2f1d', '#2a4438', '#22334a', '#3c2417'].map(lin), PIPE = lin('#6d7377'), LAMP = lin('#ffe2b0'), STEP = lin('#8f8b84'), BRASS = lin('#b08d4a');
const dim = (c, k) => c.map(v => v * k);
// what the sides of an opening are made of, for each kind of wall
export const bodyOf = (l, col) => l === L.brick || l === L.arch ? [dim(col, .62), L.bare] : l === L.stone ? [dim(col, .75), L.lime] : l === L.apt || l === L.stucco ? [dim(col, .72), L.render] : l === L.ribbon ? [dim(col, .72), L.slab] : [dim(STONE, .6), L.slab];

// the wall a (as GB.wall takes it) with the ground floor of one bay missing. Returns the opening in metres, or nothing
export function wallWithDoor(g, a, le, H, col, l, cw, fh, ou, ov) {
  const [nu, nv] = grid(le, H, cw, fh), cu = le / nu, cv = H / nv, c = nu >> 1, tx = (a[2] - a[0]) / le, tz = (a[3] - a[1]) / le, X = s => a[0] + tx * s, Z = s => a[1] + tz * s;
  const s1 = le - c * cu, s0 = s1 - cu, top = Math.min(3.05, cv - .3), [bc, bl] = bodyOf(Math.floor(l), col);
  if (nv > 1) g.wall(...a, cv, H, col, l, cw, fh, ou, ov + 1, nv - 1);
  if (s0 > .05) g.wall(a[0], a[1], X(s0), Z(s0), 0, cv, col, l, cu, cv, ou + c + 1, ov, 1);
  if (c) g.wall(X(s1), Z(s1), a[2], a[3], 0, cv, col, l, cu, cv, ou, ov, 1);
  g.wall(X(s0), Z(s0), X(s1), Z(s1), top, cv, bc, bl, 3, 3);
  return { s0, s1, top, c, cv, bc, bl };
}

// the house number as raised metal figures. Each figure is seven strokes, on or off
const SEG = ['1110111', '0010010', '1011101', '1011011', '0111010', '1101011', '1101111', '1010010', '1111111', '1111011'];
function number(box, sc, d, y, h, no, col) {
  const t = String(no), w = h * .52, b = h * .17, gap = h * .24, half = (h - b) / 2; const wide = c => c === '1' ? b : w; let s = sc + ([...t].reduce((v, c) => v + wide(c) + gap, 0) - gap) / 2; // read from the street the figures run the other way
  for (const c of t) { if (c === '1') { box(s - b / 2, d, b, .03, y, y + h, col); s -= b + gap; continue; } s -= w / 2; const q = SEG[+c]; for (const [i, y0] of [[0, h - b], [3, half], [6, 0]]) if (q[i] === '1') box(s, d, w, .03, y + y0, y + y0 + b, col);
    for (const [i, e, y0] of [[1, 1, half], [2, -1, half], [4, 1, 0], [5, -1, 0]]) if (q[i] === '1') box(s + e * (w - b) / 2, d, b, .03, y + y0, y + y0 + half + b, col); s -= w / 2 + gap; }
}

export function entrance(g, a, le, nx, nz, { s0, s1, top, bc, bl }, { k, r, r2, H, no }) {
  const tx = (a[2] - a[0]) / le, tz = (a[3] - a[1]) / le, ry = Math.atan2(nx, nz), at = (s, d) => [a[0] + tx * s + nx * d, a[1] + tz * s + nz * d], sc = (s0 + s1) / 2, W = s1 - s0, D = 1.35;
  const box = (s, d, w, dp, y0, y1, col, l = L.plain, cap = col, cl = l) => { const p = at(s, d); g.box(p[0], p[1], w, dp, y0, y1, ry, col, l, cap, cl); };
  const pane = (x0, x1, y0, y1, d, id) => { const q = [[x1, y0, .98, .02], [x0, y0, .02, .02], [x0, y1, .02, .98], [x1, y1, .98, .98]].map(([s, y, u, v]) => { const p = at(s, d); return g.v(p[0], y, p[1], nx, 0, nz, [1, 1, 1], id + u, (id * 7 % 13) + v, L.pane); }); g.i.push(q[0], q[1], q[2], q[0], q[2], q[3]); };
  const wall = (p, q, y0, y1, col, l) => g.wall(p[0], p[1], q[0], q[1], y0, y1, col, l, 3, 3), fl = k === 4 ? .06 : .34, id = Math.floor(r2 * 83);
  // side walls, back, ceiling, floor
  wall(at(s0, 0), at(s0, -D), 0, top, dim(bc, .86), bl); wall(at(s1, -D), at(s1, 0), 0, top, dim(bc, .86), bl); wall(at(s0, -D), at(s1, -D), 0, top, dim(bc, .7), bl);
  const Q = (s, d, y) => { const p = at(s, d); return [p[0], y, p[1]]; };
  g.quad([Q(s0, 0, top), Q(s1, 0, top), Q(s1, -D, top), Q(s0, -D, top)], dim(TRIM, .7), L.plain);
  box(sc, -D / 2, W, D, 0, fl, STEP, L.slab);
  if (fl > .1) { box(sc, .17, Math.min(W - .3, 2.8), .36, 0, fl * .66, STEP, L.slab); box(sc, .50, Math.min(W - .1, 3), .34, 0, fl * .33, STEP, L.slab);
    for (const s of [-1, 1]) { const e = sc + s * (Math.min(W - .3, 2.8) / 2 - .06); box(e, .30, .05, .05, 0, 1.12, DARK); box(e, -.12, .05, .05, fl, 1.32, DARK); box(e, .09, .05, .48, 1.12, 1.18, DARK); } }
  box(sc, -D + .75, 1.7, .9, fl, fl + .015, lin('#26282b')); // door mat
  // the doors: two leaves, a light on each side, and a light above
  const fc = k === 6 ? WOOD[Math.floor(r * 4)] : FRAME[Math.floor(r * 4)], gw = Math.min(W - .4, 3.1), dh = fl + 2.2, hi = Math.min(top - .14, dh + .55), x0 = sc - gw / 2, x1 = sc + gw / 2, z = -D + .06, lw = .95;
  const side = (gw - lw * 2) / 2 > .32, xs = side ? [x0, sc - lw, sc, sc + lw, x1] : [sc - lw, sc, sc + lw], F = .055;
  for (const x of xs) box(x, z, F * 2, .10, fl, hi, fc);
  box(sc, z, xs.at(-1) - xs[0] + F * 2, .11, dh - .05, dh + .06, fc); box(sc, z, xs.at(-1) - xs[0] + F * 2, .11, hi - .05, hi + .05, fc);
  for (let i = 0; i < xs.length - 1; i++) { const m = (xs[i] + xs[i + 1]) / 2, leaf = Math.abs(m - sc) < lw; pane(xs[i] + F, xs[i + 1] - F, dh + .06, hi - .05, z, id + i); pane(xs[i] + F, xs[i + 1] - F, fl + .06, dh - .05, z, id + i);
    const kick = leaf ? k === 6 ? .95 : .26 : .12; box(m, z + .01, xs[i + 1] - xs[i] - F, .08, fl + .02, fl + kick, fc);
    if (leaf) { const e = sc + Math.sign(m - sc) * .13; box(e, z + .11, .035, .035, fl + .95, fl + 1.45, k === 6 ? BRASS : lin('#c4c9cc')); } }
  // lamp in the ceiling, one on each side outside
  box(sc, -D * .45, .5, .5, top - .05, top + .01, LAMP, L.clock);
  const stone = k === 6 || (k === 3 && r < .45), off = stone ? .56 : .34;
  for (const s of [s0 - off, s1 + off]) if (s > .2 && s < le - .2) { box(s, .05, .20, .10, 1.86, 2.46, DARK); box(s, .15, .15, .13, 1.94, 2.36, LAMP, L.clock); box(s, .15, .19, .18, 2.36, 2.42, DARK); }
  // the drainpipe from the roof with its brackets, on the line between two bays so that it never crosses a window
  { const s = s1 + W < le - .3 ? s1 + W : s0 - W; if (s > .3) { const p = at(s, .13); g.cyl(p[0], p[1], .06, .06, .15, H - .35, PIPE, L.plain, 7); box(s, .14, .26, .22, H - .62, H - .30, DARK); for (let y = 1.2; y < H - 1; y += 2.2) box(s, .09, .19, .14, y, y + .06, DARK); box(s, .24, .12, .3, .08, .2, PIPE); } }
  if (stone) { // stone surround with a small gable
    for (const s of [s0 - .02, s1 + .02]) { box(s, .10, .42, .26, 0, .5, dim(STONE, .72), L.lime); box(s, .08, .34, .20, .5, top, dim(STONE, .85), L.lime); box(s, .11, .46, .28, top - .22, top, dim(STONE, .85), L.lime); }
    box(sc, .12, W + .55, .32, top, top + .34, dim(STONE, .85), L.lime, SNOW, L.snow); box(sc, .18, W + .75, .46, top + .34, top + .46, dim(STONE, .85), L.plain, SNOW, L.snow); number(box, sc, .29, top + .06, .22, no, DARK);
  } else { // a slab canopy on two steel ties
    const cd = 1.5, cw = W + .5; box(sc, cd / 2, cw, cd, top + .04, top + .24, DARK, L.plain, SNOW, L.snow); box(sc, cd - .02, cw + .04, .06, top - .04, top + .32, fc); number(box, sc, cd + .02, top + .02, .24, no, lin('#d9dcdc'));
    g.quad([Q(sc - cw / 2, 0, top + .03), Q(sc + cw / 2, 0, top + .03), Q(sc + cw / 2, cd, top + .03), Q(sc - cw / 2, cd, top + .03)], dim(TRIM, .5), L.plain);
    for (const s of [-1, 1]) box(sc + s * cw * .3, .75, .3, .3, top, top + .035, LAMP, L.clock);
    for (const s of [-1, 1]) { const e = sc + s * (cw / 2 - .2), p = Q(e - .02, 1.3, top + .24), q = Q(e + .02, 1.3, top + .24), u = Q(e + .02, .02, top + 1.15), v = Q(e - .02, .02, top + 1.15); g.quad([p, q, u, v], DARK, L.plain); g.quad([v, u, q, p], DARK, L.plain); }
  }
}

// a darker stone foot along the wall with its ledge, and a course over the ground floor, both open at the door
export function footAndBelt(g, a, le, nx, nz, { s0, s1, cv }, { k, col, foot = .62 }) {
  const tx = (a[2] - a[0]) / le, tz = (a[3] - a[1]) / le, ry = Math.atan2(nx, nz), at = (s, d) => [a[0] + tx * s + nx * d, a[1] + tz * s + nz * d], c = k === 3 ? dim(col, .5) : dim(STONE, .5);
  for (const [p, q] of [[-.06, s0], [s1, le + .06]]) { const w = q - p; if (w < .2) continue; const m = at((p + q) / 2, .04); g.box(m[0], m[1], w, .14, 0, foot, ry, c, L.slab); g.box(m[0] + nx * .02, m[1] + nz * .02, w, .18, foot, foot + .06, ry, dim(TRIM, .8), L.plain, SNOW, L.snow); }
  const m = at(le / 2, .07); g.box(m[0], m[1], le + .14, .20, cv - .12, cv + .10, ry, k === 3 ? TRIM : STONE, L.plain, SNOW, L.snow);
}
