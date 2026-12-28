// What stands in front of a Regina house: a covered veranda on brick piers, a garage door set deep in its frame, and the
// small basement windows in the concrete foot.
import { L } from './citytex.js';
import { lin, SNOW, DARK, TRIM } from './facade.js';
const DECK = lin('#7d6c5c'), CONC = lin('#77746e'), dim = (c, k) => c.map(v => v * k);

// how the front is laid out: where the free half is, how far the porch may reach towards it, and what stands there
export const frontPlan = (le, dt, k) => {
  const far = dt > le / 2 ? dt / 2 - .4 : dt + (le - dt) / 2 + .4, room = Math.abs(dt > le / 2 ? dt : le - dt) - 1.4;
  const has = le < 7 ? 0 : k < .3 && room > 4 ? 1.95 : k >= .3 && k < .72 && room > 3.2 ? 1.6 : 0, reach = Math.max(1.05, Math.abs(far - dt) - has);
  return far > dt ? [Math.max(.15, dt - 3), Math.min(le - .15, dt + Math.min(3, has ? reach : 3))] : [Math.max(.15, dt - Math.min(3, has ? reach : 3)), Math.min(le - .15, dt + 3)];
};
// low houses get their own small gable over the porch or a lean-to out from under the eaves, tall ones the lean-to under the
// upper windows; 0 keeps the plain step with a small roof
export const porchKind = (y, le, r, r2, plan) => { const w = plan[1] - plan[0]; return y > 4.4 ? (le > 6 && r2 > .22 && w > 3.2 ? 'lean' : 0) : le > 4.6 && r2 > .13 && w > 2.5 && y > 2.9 ? ((r * 7.7 + r2 * 3.1) % 1 < .62 ? 'gable' : 'lean') : 0; };
// one flat face that always looks the way it is told to
const face = (g, p, [x, y, z], col, l) => { const [a, b, c] = p, u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i]), d = (u[1] * w[2] - u[2] * w[1]) * x + (u[2] * w[0] - u[0] * w[2]) * y + (u[0] * w[1] - u[1] * w[0]) * z; g.quad(d < 0 ? (p.length > 3 ? [b, a, p[3], c] : [b, a, c]) : p, col, l); };
const UP = [0, 1, 0], DOWN = [0, -1, 0], lift = h => q => [q[0], q[1] + h, q[2]];

// `eave`: how steep the main roof is and how far it hangs over, when it slopes down to the street; the porch gable runs back into it
export function veranda(g, { x0, z0, dx, dz, nx, nz, ry, r, r2, y, dt, trim, brick, col, wall, roof, snowy, kind, eave }, [s0, s1]) {
  const D = 2.0, at = (s, d) => [x0 + dx * s + nx * d, z0 + dz * s + nz * d], w = s1 - s0, sc = (s0 + s1) / 2, Q = (s, d, h) => { const p = at(s, d); return [p[0], h, p[1]]; };
  const box = (s, d, a, b, y0, y1, col, l = L.plain, cap = col, cl = l) => { const p = at(s, d); g.box(p[0], p[1], a, b, y0, y1, ry, col, l, cap, cl); };
  const OUT = [nx, 0, nz], LEFT = [-dx, 0, -dz], RIGHT = [dx, 0, dz], top = roof, tl = snowy ? L.snow : L.shingle;
  box(sc, D / 2, w, D, .36, .46, DECK, L.plain, DECK, L.plain); box(sc, D / 2 - .05, w - .1, D - .14, 0, .36, dim(DARK, .5), L.batten);
  for (let i = 0; i < 2; i++) box(dt, D + .17 + i * .3, 1.5, .34, 0, .31 - i * .155, CONC, L.slab, CONC, L.slab);
  const e = D + .28, low = y < 4.4; let head = 2.72; // underside of the beam's top: where the ceiling hangs
  if (kind === 'gable') {
    const yb = eave ? y + .02 : y - .2, half = w / 2 + .3, rise = Math.min(1.25, half * (eave ? .46 : .4)), yt = yb + rise, back = h => eave ? Math.max(.02, eave.over - (h - y - .06) / eave.slope) : .02, th = lift(.13);
    head = yb - .04; const A = Q(sc - half, e, yb), T = Q(sc, e, yt), B = Q(sc + half, e, yb), a = Q(sc - half, back(yb), yb), t = Q(sc, eave ? eave.over - (yt - y - .06) / eave.slope : .02, yt), b = Q(sc + half, back(yb), yb);
    face(g, [A, T, t, a].map(th), UP, top, tl); face(g, [T, B, b, t].map(th), UP, top, tl);
    face(g, [A, T, th(T), th(A)], OUT, trim, L.plain); face(g, [T, B, th(B), th(T)], OUT, trim, L.plain); face(g, [A, a, th(a), th(A)], LEFT, trim, L.plain); face(g, [B, b, th(b), th(B)], RIGHT, trim, L.plain);
    face(g, [A, T, Q(sc, D - .05, yt), Q(sc - half, D - .05, yb)], DOWN, dim(trim, .5), L.plain); face(g, [T, B, Q(sc + half, D - .05, yb), Q(sc, D - .05, yt)], DOWN, dim(trim, .5), L.plain);
    // the gable face set back under the overhang, with a vent, a board across its foot, and the ceiling
    const gl = wall === L.lap ? (r2 > .5 ? L.batten : L.lap) : wall === L.bare ? L.batten : wall; face(g, [Q(sc - half + .06, D - .05, yb), Q(sc + half - .06, D - .05, yb), Q(sc, D - .05, yt - .03)], OUT, wall === L.bare ? dim(trim, .9) : dim(col, .92), gl);
    if (rise > .85) { box(sc, D - .02, .42, .07, yb + rise * .28, yb + rise * .28 + .32, trim); for (let i = 0; i < 3; i++) box(sc, D + .02, .32, .05, yb + rise * .28 + .05 + i * .09, yb + rise * .28 + .09 + i * .09, DARK); }
    face(g, [Q(s0, .02, head), Q(s1, .02, head), Q(s1, D, head), Q(s0, D, head)], DOWN, dim(trim, .5), L.plain);
    for (const s of [s0 + .02, s1 - .02]) box(s, D / 2, .14, D - .1, head - .26, yb + .06, trim);
    for (const [s, k] of [[sc - half - .04, LEFT], [sc + half + .04, RIGHT]]) box(s, (e + back(yb)) / 2, .1, e - back(yb), yb - .02, yb + .1, dim(trim, .85), L.plain, DARK, L.plain);
    box(sc, D - .12, w + .1, .18, head - .26, yb + .06, trim);
  } else {
    // a slope with thickness, a boarded ceiling, a beam and its gutter
    const hi = low ? y - .13 : 3.42, lo = low ? y - .62 : 2.74, A = Q(s0 - .25, e, lo), B = Q(s1 + .25, e, lo), C = Q(s1 + .25, .02, hi), E = Q(s0 - .25, .02, hi), up = lift(.12); head = lo - .02;
    face(g, [A, B, C, E].map(up), UP, top, tl); face(g, [A, B, C, E], DOWN, dim(trim, .5), L.plain);
    face(g, [A, B, up(B), up(A)], OUT, trim, L.plain); face(g, [B, C, up(C), up(B)], RIGHT, trim, L.plain); face(g, [A, E, up(E), up(A)], LEFT, trim, L.plain);
    box(sc, e + .04, w + .5, .11, lo - .02, lo + .11, dim(trim, .85), L.plain, DARK, L.plain); box(sc, D - .14, w - .1, .16, head - .24, head, trim);
    for (const [s, k] of [[s0 + .02, LEFT], [s1 - .02, RIGHT]]) face(g, [Q(s, .02, head - .02), Q(s, D - .1, head - .02), Q(s, D - .1, lo + .04), Q(s, .02, hi - .02)], k, trim, L.batten);
  }
  // posts on piers, rails between them, open where the steps come up
  const stops = [s0 + .22, Math.max(s0 + .22, dt - .95), Math.min(s1 - .22, dt + .95), s1 - .22], posts = stops.filter((s, i) => !i || s - stops[i - 1] > .6), stout = r > .45, H = head - .24, solid = g.plain || (r * 13.3) % 1 < .45;
  for (const s of posts) { if (stout) { box(s, D - .2, .38, .38, .46, 1.32, brick, L.bare); box(s, D - .2, .46, .46, 1.32, 1.39, trim, L.plain, SNOW, L.snow); box(s, D - .2, .20, .20, 1.39, H, trim); } else { box(s, D - .2, .17, .17, .46, H, trim); box(s, D - .2, .24, .24, .46, .64, trim); } box(s, D - .2, .28, .26, H - .1, H, trim); }
  const rail = (p, q, d0, d1) => { const a = at(p, d0), b = at(q, d1), len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (len < .5) return; const ra = Math.atan2(b[0] - a[0], b[1] - a[1]) + Math.PI / 2, m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    if (solid) { g.box(m[0], m[1], len, .13, .46, 1.24, ra, wall === L.bare ? brick : col, wall === L.bare ? L.bare : wall); g.box(m[0], m[1], len, .22, 1.24, 1.31, ra, trim, L.plain, SNOW, L.snow); return; }
    g.box(m[0], m[1], len, .08, 1.26, 1.33, ra, trim, L.plain, SNOW, L.snow); g.box(m[0], m[1], len, .05, .58, .63, ra, trim); const n = Math.round(len / .17); for (let i = 1; i < n; i++) g.box(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, .032, .032, .63, 1.26, ra, trim); };
  rail(s0 + .2, s0 + .2, .05, D - .3); rail(s1 - .2, s1 - .2, .05, D - .3); rail(s0 + .3, dt - .95, D - .2, D - .2); rail(dt + .95, s1 - .3, D - .2, D - .2);
}

// the garage opening: thick sides and a small roof over it, so that the door sits in shade
export function garageFrame(g, at, nx, nz, ry, s, trim, roof, snowy) {
  for (const e of [-1, 1]) { const p = at(s + e * 1.62, .20); g.box(p[0], p[1], .22, .40, 0, 2.44, ry, trim, L.plain); }
  const p = at(s, .20); g.box(p[0], p[1], 3.46, .40, 2.34, 2.62, ry, trim, L.plain);
  const Q = (q, d, h) => { const c = at(s + q, d); return [c[0], h, c[1]]; }, a = [Q(-1.95, .72, 2.60), Q(1.95, .72, 2.60), Q(1.95, .02, 2.98), Q(-1.95, .02, 2.98)], up = q => [q[0], q[1] + .1, q[2]];
  const O = [nx, 0, nz];
  face(g, a.map(up), UP, roof, snowy ? L.snow : L.shingle); face(g, a, DOWN, dim(TRIM, .5), L.plain); face(g, [a[0], a[1], up(a[1]), up(a[0])], O, trim, L.plain);
  const side = a[1].map((v, i) => v - a[0][i]); face(g, [a[1], a[2], up(a[2]), up(a[1])], side, trim, L.plain); face(g, [a[3], a[0], up(a[0]), up(a[3])], side.map(v => -v), trim, L.plain);
}
