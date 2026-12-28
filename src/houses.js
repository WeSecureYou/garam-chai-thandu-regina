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
// tall enough for a lean-to roof under the upper windows, and wide enough to sit on
export const hasVeranda = (y, le, r2, plan) => y > 4.4 && le > 6 && r2 > .22 && plan[1] - plan[0] > 3.2;

export function veranda(g, { x0, z0, dx, dz, nx, nz, ry, r, y, dt, trim, brick, roof, snowy }, [s0, s1]) {
  const D = 2.0, at = (s, d) => [x0 + dx * s + nx * d, z0 + dz * s + nz * d], w = s1 - s0, sc = (s0 + s1) / 2, Q = (s, d, h) => { const p = at(s, d); return [p[0], h, p[1]]; };
  const box = (s, d, a, b, y0, y1, col, l = L.plain, cap = col, cl = l) => { const p = at(s, d); g.box(p[0], p[1], a, b, y0, y1, ry, col, l, cap, cl); };
  box(sc, D / 2, w, D, .36, .46, DECK, L.plain, DECK, L.plain); box(sc, D / 2 - .05, w - .1, D - .14, 0, .36, dim(DARK, .5), L.batten);
  for (let i = 0; i < 2; i++) box(dt, D + .17 + i * .3, 1.5, .34, 0, .31 - i * .155, CONC, L.slab, CONC, L.slab);
  // roof: a slope with thickness, a boarded ceiling, a beam and its gutter
  const hi = 3.42, lo = 2.74, e = D + .28, A = Q(s0 - .25, e, lo), B = Q(s1 + .25, e, lo), C = Q(s1 + .25, .02, hi), E = Q(s0 - .25, .02, hi), up = q => [q[0], q[1] + .12, q[2]];
  g.quad([up(A), up(B), up(C), up(E)], roof, snowy ? L.snow : L.shingle); g.quad([B, A, E, C], dim(trim, .5), L.plain);
  g.quad([A, B, up(B), up(A)], trim, L.plain); g.quad([B, C, up(C), up(B)], trim, L.plain); g.quad([E, A, up(A), up(E)], trim, L.plain);
  box(sc, e + .04, w + .5, .11, lo - .02, lo + .11, dim(trim, .85), L.plain, DARK, L.plain); box(sc, D - .14, w - .1, .16, 2.48, 2.72, trim);
  for (const s of [s0 + .02, s1 - .02]) g.quad([Q(s, .02, 2.7), Q(s, D - .1, 2.7), Q(s, D - .1, 2.78), Q(s, .02, hi - .02)], trim, L.batten);
  // posts on piers, rails between them, open where the steps come up
  const stops = [s0 + .22, Math.max(s0 + .22, dt - .95), Math.min(s1 - .22, dt + .95), s1 - .22], posts = stops.filter((s, i) => !i || s - stops[i - 1] > .6), stout = r > .45;
  for (const s of posts) { if (stout) { box(s, D - .2, .38, .38, .46, 1.32, brick, L.bare); box(s, D - .2, .46, .46, 1.32, 1.39, trim, L.plain, SNOW, L.snow); box(s, D - .2, .20, .20, 1.39, 2.48, trim); } else { box(s, D - .2, .15, .15, .46, 2.48, trim); box(s, D - .2, .24, .24, .46, .64, trim); } box(s, D - .2, .28, .26, 2.38, 2.48, trim); }
  const rail = (p, q, d0, d1) => { const a = at(p, d0), b = at(q, d1), len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (len < .5) return; const ra = Math.atan2(b[0] - a[0], b[1] - a[1]) + Math.PI / 2, m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    g.box(m[0], m[1], len, .08, 1.26, 1.33, ra, trim, L.plain, SNOW, L.snow); g.box(m[0], m[1], len, .05, .58, .63, ra, trim); const n = Math.round(len / .17); for (let i = 1; i < n; i++) g.box(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, .032, .032, .63, 1.26, ra, trim); };
  rail(s0 + .2, s0 + .2, .05, D - .3); rail(s1 - .2, s1 - .2, .05, D - .3); rail(s0 + .3, dt - .95, D - .2, D - .2); rail(dt + .95, s1 - .3, D - .2, D - .2);
}

// the garage opening: thick sides and a small roof over it, so that the door sits in shade
export function garageFrame(g, at, nx, nz, ry, s, trim, roof, snowy) {
  for (const e of [-1, 1]) { const p = at(s + e * 1.62, .20); g.box(p[0], p[1], .22, .40, 0, 2.44, ry, trim, L.plain); }
  const p = at(s, .20); g.box(p[0], p[1], 3.46, .40, 2.34, 2.62, ry, trim, L.plain);
  const Q = (q, d, h) => { const c = at(s + q, d); return [c[0], h, c[1]]; }, a = [Q(-1.95, .72, 2.60), Q(1.95, .72, 2.60), Q(1.95, .02, 2.98), Q(-1.95, .02, 2.98)], up = q => [q[0], q[1] + .1, q[2]];
  g.quad(a.map(up), roof, snowy ? L.snow : L.shingle); g.quad([a[1], a[0], a[3], a[2]], dim(TRIM, .5), L.plain); g.quad([a[0], a[1], up(a[1]), up(a[0])], trim, L.plain);
  g.quad([a[1], a[2], up(a[2]), up(a[1])], trim, L.plain); g.quad([a[3], a[0], up(a[0]), up(a[3])], trim, L.plain);
}
