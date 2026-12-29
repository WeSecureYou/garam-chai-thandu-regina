// Recognisable models of real Regina buildings, in winter. Geometry only, drawn into world.js's GB builder.
// buildLandmark(g, b, o, ctx) returns true when it has fully drawn building b. Two footprints are unnamed in
// OSM (Casino Regina / Union Station and the Globe Theatre), so call it for every building, not only named ones.
import { LEAN } from './lean.js';
import { LITE } from './power.js';
const LOW = LEAN || LITE > 0;

const NAMED = [
  ['legis', /Saskatchewan Legislative Building/], ['cityhall', /^Regina City Hall$/], ['mc1', /McCallum Hill Centre - Tower I$/], ['mc2', /McCallum Hill Centre - Tower II$/],
  ['rosary', /Holy Rosary Cathedral/], ['hotelsask', /Hotel Saskatchewan/], ['casino', /^Casino Regina$/], ['saskpower', /^SaskPower Building$/], ['museum', /Royal Saskatchewan Museum/],
  ['science', /Saskatchewan Science Centre/], ['imax', /Kramer IMAX/], ['brandt', /Brandt Centre/], ['globe', /^Globe Theatre$/], ['cornwall', /^Cornwall Centre$/], ['conexus', /^Conexus Arts Centre$/],
  ['fcc', /^FCC Tower$/], ['delta', /^Delta Hotels Regina$/], ['knox', /Knox Metropolitan/], ['darke', /^Darke Hall$/], ['college', /^College Building$/], ['library', /Regina Public Library Central/],
  ['sasktel', /^Sask[Tt]el$/], ['avord', /^Avord Tower$/], ['canadalife', /Canada Life Assurance/], ['govhouse', /^Government House$/], ['mackenzie', /^Mackenzie Art Gallery$/i],
  ['fnuniv', /First Nations University/], ['archer', /Dr John Archer Library/],
  ['sgi', /^SGI$/], ['hill3', /^Hill Centre III$/], ['cooperators', /^Co-operators/], ['dominion', /^Government of Canada Building$/],
  ['victower', /^Victoria Tower$/], ['chateau', /^Chateau Tower$/], ['grenfell', /^Grenfell Tower$/], ['tdtower', /^TD Building$/], ['thehamilton', /^The Hamilton$/], ['conexusplaza', /^Conexus Plaza$/],
  ['alvin', /^Alvin Hamilton Building$/], ['agriculture', /^Agriculture Place$/], ['ramada', /^Ramada Plaza Regina/], ['blessed', /^Blessed Sacrament/], ['gardens', /^The Gardens on Rose$/], ['canadapost', /^Canada Post - Regina Distribution/], ['nco', /^NCO Building$/], ['cooper', /^Cooper Place$/], ['cornwallflats', /^Cornwall$/], ['dunning', /^Dunning Place$/], ['sportannex', /^Administration Centre for Sport.*Annex$/], ['court', /^Regina Local Registrar/], ['stpaul', /^St\. Paul's Cathedral$/], ['trianon', /^The Trianon Tower$/], ['parkade', /^Cornwall Centre ExpressPark$/], ['broadcross', /^Broad Street Crossing$/], ['doubletree', /^DoubleTree by Hilton Hotel & Conference/],
];
// heights the open map lacks or has wrong, read off the aerial photograph (studio/BUILDINGS.md); the roof, in metres
export const HEIGHT = { 'Cooper Place': 40, Cornwall: 21.3, 13491: 13, 13245: 8.6, 13246: 8.2, 'Dunning Place': 10.2, 13258: 12.4, 22787: 19.4, 13201: 17, 13202: 12.5, 13348: 8.4, 13208: 20, 13485: 19.4, 13229: 46, 13288: 13, 13228: 35, 13234: 29, 'Avord Tower': 48.5, 'Regina City Hall': 59.5, Sasktel: 50.7, 'The Hamilton': 43.5, 'Victoria Tower': 42, 'Chateau Tower': 50, 'Grenfell Tower': 46.5, 'TD Building': 55, 'Alvin Hamilton Building': 43, 'Ramada Plaza Regina Downtown': 38, 'Broad Street Crossing': 11, 'DoubleTree by Hilton Hotel & Conference Centre Regina': 43 };
export const LANDMARK_NAMES = new RegExp(NAMED.map(n => n[1].source).join('|'), 'i');
// unnamed footprints: a point (metres) that lies inside each
const UNNAMED = [['casino', 309, -550], ['globe', 130, -224], ['archertower', 1554, 3245], ['willoughby', 125, -170], ['leader', 230, -160], ['trustloan', 226, 47], ['vic1901', 280, 128], ['bmo', 72, -231], ['canlifetower', 128, -42], ['fnuniv', 2100, 3205], ['fnuniv', 2115, 3205], ['parkade', -150, -356], ['parkade', 278, -351], ['parkade', 270, -140], ['smithwhite', -184, 6], ['ribbed', -338, -10], ['landtitles', -32, 130], ['yellowflats', -154, 140], ['redroof', -131, 175], ['baptist', -82, 128], ['whitegrid', -30, -114], ['blackglass', -74, -132], ['kettle', 135, 10], ['century', 257, -60], ['telephone', -440, 715], ['hail', -29, 305], ['dewdney2206', -27, -817]];

let g, L, lin, SNOW, pip, hash, deck, T, FAR = false; // set per call
const within = (x, z, p) => { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > z) !== (p[j + 1] > z) && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; }; // works before the first call too
export const keyOf = b => { if (b.name === 'Cornwall Centre ExpressPark' && b.x > 60 && b.h < 6) return 'hidden'; if (b.name === 'RBC') return Math.hypot(b.x - 175, b.z + 291) < 30 ? 'rbc' : null; if (b.name) { for (const [k, re] of NAMED) if (re.test(b.name)) return k; return null; } for (const [k, x, z] of UNNAMED) if (Math.hypot(b.x - x, b.z - z) < 120 && within(x, z, b.p)) return k; return null; };

export function buildLandmark(gb, b, o, ctx) {
  g = gb; FAR = false; ({ L, lin, SNOW, pip, hash, deck } = ctx);
  const key = keyOf(b); if (!key) return false;
  T = { lime: L.lime ?? L.plain, arch: L.arch ?? L.brick, curtain: L.curtain ?? L.glass, plain: L.plain, snow: L.snow, glass: L.glass, blue: L.bluglass, metal: L.metal, clock: L.clock ?? L.plain, shop: L.shop ?? L.glass, slab: L.slab ?? L.plain, bare: L.bare ?? L.plain, render: L.render ?? L.plain };
  return BUILD[key](b, o) !== false;
}

// the few that are known by their outline, light enough for the city far away (src/farcity.js); false: a plain block will do
export function farLandmark(gb, b, o, ctx) {
  const key = keyOf(b); if (key !== 'legis' && key !== 'mc1' && key !== 'mc2') return false;
  g = gb; FAR = true; ({ L, lin, SNOW, pip, hash } = ctx); deck = null;
  T = { lime: L.lime ?? L.plain, arch: L.arch ?? L.brick, curtain: L.curtain ?? L.glass, plain: L.plain, snow: L.snow, glass: L.glass, blue: L.bluglass, metal: L.metal, clock: L.clock ?? L.plain, shop: L.shop ?? L.glass, slab: L.slab ?? L.plain, bare: L.bare ?? L.plain, render: L.render ?? L.plain };
  if (key === 'legis') legisFar(b); else BUILD[key](b, o); return true;
}

// ---------------------------------------------------------------- footprint helpers
const pts = p => { const o = []; for (let i = 0; i < p.length; i += 2) o.push([p[i], p[i + 1]]); let A = 0; o.forEach((q, i) => { const r = o[(i + 1) % o.length]; A += q[0] * r[1] - r[0] * q[1]; }); if (A < 0) o.reverse(); return o; }; // positive area => (dz,-dx) is outward
const flatP = P => P.flat();
function clean(P, tol = .6) { let q = P.filter((v, i) => { const u = P[(i + P.length - 1) % P.length]; return Math.hypot(v[0] - u[0], v[1] - u[1]) > tol; }); for (let i = 0; i < q.length && q.length > 3; i++) { const a = q[(i + q.length - 1) % q.length], v = q[i], c = q[(i + 1) % q.length], dx = c[0] - a[0], dz = c[1] - a[1], l = Math.hypot(dx, dz) || 1; if (Math.abs((v[0] - a[0]) * dz - (v[1] - a[1]) * dx) / l < tol * .6) { q.splice(i, 1); i--; } } return q; }
const edge = (a, c) => { const len = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1e-6, tx = (c[0] - a[0]) / len, tz = (c[1] - a[1]) / len, nx = tz, nz = -tx; return { a, c, len, tx, tz, nx, nz, P: (s, y, d = 0) => [a[0] + tx * s + nx * d, y, a[1] + tz * s + nz * d] }; };
const edges = P => P.map((a, i) => edge(a, P[(i + 1) % P.length]));
function offset(P, d) { const E = edges(P); return P.map((v, i) => { const e0 = E[(i + P.length - 1) % P.length], e1 = E[i]; let mx = e0.nx + e1.nx, mz = e0.nz + e1.nz; const k = 1 + e0.nx * e1.nx + e0.nz * e1.nz; if (k < .05) { mx = e1.nx; mz = e1.nz; } else { mx /= k; mz /= k; } const l = Math.hypot(mx, mz); if (l > 2) { mx *= 2 / l; mz *= 2 / l; } return [v[0] + mx * d, v[1] + mz * d]; }); }
const bbox = P => { const x = P.map(p => p[0]), z = P.map(p => p[1]); const x0 = Math.min(...x), x1 = Math.max(...x), z0 = Math.min(...z), z1 = Math.max(...z); return { x0, x1, z0, z1, cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0 }; };
const rectP = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
// edge whose outward normal points most towards (dx,dz), weighted by length
const facing = (P, dx, dz) => edges(P).reduce((best, e) => { const s = (e.nx * dx + e.nz * dz > .7 ? 1 : 0) * e.len + (e.nx * (e.a[0] + e.c[0]) / 2 + e.nz * (e.a[1] + e.c[1]) / 2) * 0; return !best || s > best[0] ? [s, e] : best; }, null)[1];

// ---------------------------------------------------------------- primitives
// planar convex polygon, wound to face n; uv from uvf(p) in texture cells*4 units (GB stores cells)
function poly(P, n, col, l, uvf) {
  let ax = 0, ay = 0, az = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; ax += (a[1] - b[1]) * (a[2] + b[2]); ay += (a[2] - b[2]) * (a[0] + b[0]); az += (a[0] - b[0]) * (a[1] + b[1]); }
  if (ax * n[0] + ay * n[1] + az * n[2] < 0) { P = P.slice().reverse(); ax = -ax; ay = -ay; az = -az; }
  const q = Math.hypot(ax, ay, az); if (q < 1e-6) return; ax /= q; ay /= q; az /= q;
  const flat = Math.abs(ay) > .7, hx = -az, hz = ax, hl = Math.hypot(hx, hz) || 1;
  const id = P.map(p => { const [u, v] = uvf ? uvf(p) : flat ? [p[0] / 4, p[2] / 4] : [(p[0] * hx + p[2] * hz) / hl / 4, p[1] / 4]; return g.v(p[0], p[1], p[2], ax, ay, az, col, u, v, l); });
  for (let k = 2; k < id.length; k++) g.i.push(id[0], id[k - 1], id[k]);
}
const N = e => [e.nx, 0, e.nz];
const rect = (e, s0, s1, y0, y1, d, col, l = T.plain) => poly([e.P(s0, y0, d), e.P(s1, y0, d), e.P(s1, y1, d), e.P(s0, y1, d)], N(e), col, l);
// window-textured wall: whole cells across s0..s1 and y0..y1
function tex(e, s0, s1, y0, y1, d, col, l, cw, fh, ou = 0, ov = 0) { const nu = Math.max(1, Math.round((s1 - s0) / cw)), nv = Math.max(1, Math.round((y1 - y0) / fh)); poly([e.P(s0, y0, d), e.P(s1, y0, d), e.P(s1, y1, d), e.P(s0, y1, d)], N(e), col, l, p => { const s = (p[0] - e.a[0]) * e.tx + (p[2] - e.a[1]) * e.tz; return [ou + (s1 - s) / (s1 - s0) * nu, ov + (p[1] - y0) / (y1 - y0) * nv]; }); }
// one pane of glass from the glass layer (reflective, lights up at night); world-hashed cell avoids 16-pane repetition
let paneN = 0;
function glass(P, n, tint = WHITE_) {
  const k = paneN++;
  let cx = 0, cy = 0, cz = 0;
  for (const p of P) { cx += p[0]; cy += p[1]; cz += p[2]; }
  cx /= P.length; cy /= P.length; cz /= P.length;
  const h1 = Math.abs(Math.sin(cx * 12.9898 + cz * 78.233 + cy * 37.719) * 43758.5453);
  const h2 = Math.abs(Math.sin(cz * 39.346 + cx * 11.135 + cy * 53.17) * 24634.6345);
  const cu = (k % 4) + 4 * Math.floor((h1 - Math.floor(h1)) * 16);
  const cv = ((k * 7 >> 2) % 4) + 4 * Math.floor((h2 - Math.floor(h2)) * 16);
  let y0 = 1e9, y1 = -1e9; for (const p of P) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); } const hx = -n[2], hz = n[0]; let s0 = 1e9, s1 = -1e9; for (const p of P) { const s = p[0] * hx + p[2] * hz; s0 = Math.min(s0, s); s1 = Math.max(s1, s); } poly(P, n, tint, tint[3] ? T.blue : T.glass, p => [cu + .06 + .34 * (p[0] * hx + p[2] * hz - s0) / (s1 - s0 || 1), cv + .07 + .67 * (p[1] - y0) / (y1 - y0 || 1)]);
}
const WHITE_ = [1, 1, 1];
// mirror glass in a colour of its own: the shader takes any colour brighter than 1.5 on this layer as the tint of the mirror
const mirror = (r, g, b) => { const k = 2.5 / Math.max(r, g, b); return [r * k, g * k, b * k, 1]; };
const pane = (e, s0, s1, y0, y1, d, tint) => glass([e.P(s0, y0, d), e.P(s1, y0, d), e.P(s1, y1, d), e.P(s0, y1, d)], N(e), tint);
// box standing on a facade, from depth d0 out to d1: front, ends, top (snow by default), underside
function slab(e, s0, s1, y0, y1, d0, d1, col, l = T.plain, top = SNOW, tl = T.snow) {
  rect(e, s0, s1, y0, y1, d1, col, l);
  poly([e.P(s0, y0, d0), e.P(s0, y0, d1), e.P(s0, y1, d1), e.P(s0, y1, d0)], [-e.tx, 0, -e.tz], col, l);
  poly([e.P(s1, y0, d0), e.P(s1, y0, d1), e.P(s1, y1, d1), e.P(s1, y1, d0)], [e.tx, 0, e.tz], col, l);
  poly([e.P(s0, y1, d0), e.P(s1, y1, d0), e.P(s1, y1, d1), e.P(s0, y1, d1)], [0, 1, 0], top, tl);
  if (y0 > .3) poly([e.P(s0, y0, d0), e.P(s1, y0, d0), e.P(s1, y0, d1), e.P(s0, y0, d1)], [0, -1, 0], col, l);
}
// continuous mitred band (cornice, plinth, belt, parapet) around a footprint
function ring(P, y0, y1, out, col, { top = SNOW, tl = T.snow, l = T.plain, soffit = true } = {}) {
  const O = offset(P, out);
  for (let i = 0; i < P.length; i++) { const j = (i + 1) % P.length, e = edge(P[i], P[j]), a = O[i], b = O[j];
    poly([[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]], N(e), col, l);
    if (out > .02) { poly([[P[i][0], y1, P[i][1]], [P[j][0], y1, P[j][1]], [b[0], y1, b[1]], [a[0], y1, a[1]]], [0, 1, 0], top, tl); if (soffit && y0 > 2) poly([[P[i][0], y0, P[i][1]], [P[j][0], y0, P[j][1]], [b[0], y0, b[1]], [a[0], y0, a[1]]], [0, -1, 0], col, l); } }
}
// parapet: a thin wall with inner face and snow coping, rising above the roof
function parapet(P, y0, y1, col, l = T.plain, th = .35) { const I = offset(P, -th); for (let i = 0; i < P.length; i++) { const j = (i + 1) % P.length, e = edge(P[i], P[j]), w = y => q => [q[0], y, q[1]]; poly([P[i], P[j]].map(w(y0)).concat([P[j], P[i]].map(w(y1))), N(e), col, l); poly([I[i], I[j]].map(w(y0)).concat([I[j], I[i]].map(w(y1))), [-e.nx, 0, -e.nz], col, l); poly([P[i], P[j], I[j], I[i]].map(w(y1)), [0, 1, 0], SNOW, T.snow); } }
const roof = (P, y, col = SNOW, l = T.snow) => { if (!(col === SNOW && l === T.snow && deck?.(g, flatP(P), y))) g.flat(flatP(P), y, col, l); };
const soffit = (P, y, col) => { const c = P.map(p => [p[0], y, p[1]]); if (c.length === 4) poly(c, [0, -1, 0], col, T.plain); };
function walls(P, y0, y1, col, l = T.plain, cw = 4, fh = 4) { for (const e of edges(P)) { if (e.len < .05) continue; if (l === T.plain || l === T.lime || l === T.snow) rect(e, 0, e.len, y0, y1, 0, col, l); else tex(e, 0, e.len, y0, y1, 0, col, l, cw, fh); } }
const prism = (P, y0, y1, col, l = T.plain, cw, fh) => { walls(P, y0, y1, col, l, cw, fh); roof(P, y1); };
const box = (x0, z0, x1, z1, y0, y1, col, l = T.plain, top = SNOW, tl = T.snow) => { walls(rectP(x0, z0, x1, z1), y0, y1, col, l); roof(rectP(x0, z0, x1, z1), y1, top, tl); };
function cyl(x, z, r0, r1, y0, y1, col, n = 10, l = T.plain) { g.cyl(x, z, r0, r1, y0, y1, col, l, n, n > 14 ? .5 : .25); }
const disc = (x, z, r, y, col, n = 12, l = T.plain) => { const P = []; for (let i = 0; i < n; i++) P.push([x + Math.cos(i / n * 6.28319) * r, y, z + Math.sin(i / n * 6.28319) * r]); poly(P, [0, 1, 0], col, l); };
function column(x, z, r, y0, y1, col, n = 10) { box(x - r * 1.35, z - r * 1.35, x + r * 1.35, z + r * 1.35, y0, y0 + r * .8, col); cyl(x, z, r, r * .84, y0 + r * .8, y1 - r * .9, col, n); box(x - r * 1.3, z - r * 1.3, x + r * 1.3, z + r * 1.3, y1 - r * .9, y1, col); }
// arched (round headed) polygon on a facade, springline ys
let POINTED = false; // churches with pointed heads switch this on while they are built; n must be even then
const arc = (i, n, r) => { if (!POINTED) { const a = i / n * Math.PI; return [Math.cos(a) * r, Math.sin(a) * r]; } const k = i * 2 <= n ? 1 : -1, a = (k > 0 ? i : n - i) / n * 2 * Math.PI / 3; return [k * (2 * Math.cos(a) - 1) * r, 2 * Math.sin(a) * r]; };
function archPts(e, sc, w, y0, ys, d, n = 6) { const r = w / 2, P = [e.P(sc - r, y0, d), e.P(sc + r, y0, d)]; for (let i = 0; i <= n; i++) { const [x, y] = arc(i, n, r); P.push(e.P(sc + x, ys + y, d)); } return P; }
// Lightweight projecting reveal strip for recessed window surrounds (front + inner reveal face)
function revealStrip(e, s0, s1, y0, y1, d0, d1, col, innerSide = 0) {
  rect(e, s0, s1, y0, y1, d1, col);
  if (innerSide < 0) poly([e.P(s1, y0, d0), e.P(s1, y0, d1), e.P(s1, y1, d1), e.P(s1, y1, d0)], [e.tx, 0, e.tz], col.map(v => v * .68), T.plain);
  else if (innerSide > 0) poly([e.P(s0, y0, d0), e.P(s0, y0, d1), e.P(s0, y1, d1), e.P(s0, y1, d0)], [-e.tx, 0, -e.tz], col.map(v => v * .68), T.plain);
}
function archWin(e, sc, w, y0, ys, trim, d = .05, n = 6) {
  if (LOW) {
    if (trim) poly(archPts(e, sc, w + .36, y0 - .16, ys, d, n), N(e), trim, T.plain);
    glass(archPts(e, sc, w, y0, ys, d + .05, n), N(e));
    return;
  }
  const jamb = trim ? trim.map(v => v * .74) : C('#2a2c30');
  const hw = w / 2, dRim = d + .14, dIn = d + .025;
  // Recessed glass sits behind the stone arch opening
  glass(archPts(e, sc, w, y0, ys, dIn, n), N(e));
  rect(e, sc - hw, sc + hw, ys - .03, ys + .03, dIn + .02, jamb);
  rect(e, sc - .03, sc + .03, y0, ys + hw * (POINTED ? 1.68 : .96), dIn + .02, jamb);
  if (trim) {
    const rOut = hw + .22, darkIn = jamb.map(v => v * .52);
    // Projecting stone sill + jamb pilasters
    slab(e, sc - hw - .24, sc + hw + .24, y0 - .18, y0, d, d + .18, trim);
    revealStrip(e, sc - hw - .20, sc - hw, y0, ys, dIn, dRim, trim, -1);
    revealStrip(e, sc + hw, sc + hw + .20, y0, ys, dIn, dRim, trim, 1);
    // Carved stone archivolt ring + shadowed inner arch soffit reveal
    for (let i = 0; i < n; i++) {
      const [c0, s0] = arc(i, n, 1), [c1, s1] = arc(i + 1, n, 1);
      poly([e.P(sc + c0 * hw, ys + s0 * hw, dRim), e.P(sc + c0 * rOut, ys + s0 * rOut, dRim), e.P(sc + c1 * rOut, ys + s1 * rOut, dRim), e.P(sc + c1 * hw, ys + s1 * hw, dRim)], N(e), trim, T.plain);
      poly([e.P(sc + c0 * hw, ys + s0 * hw, dIn), e.P(sc + c0 * hw, ys + s0 * hw, dRim), e.P(sc + c1 * hw, ys + s1 * hw, dRim), e.P(sc + c1 * hw, ys + s1 * hw, dIn)], [-c0 * e.tx, -s0, -c0 * e.tz], darkIn, T.plain);
    }
  }
}
function win(e, sc, w, y0, h, trim, d = .05, tint) {
  if (LOW) {
    if (trim) rect(e, sc - w / 2 - .16, sc + w / 2 + .16, y0 - .16, y0 + h + .2, d, trim);
    pane(e, sc - w / 2, sc + w / 2, y0, y0 + h, d + .05, tint);
    return;
  }
  const hw = w / 2;
  if (trim) {
    const shade = trim.map(v => v * .68);
    // Projecting stone sill + hood lintel + deep side jamb reveals framing glass behind
    slab(e, sc - hw - .20, sc + hw + .20, y0 - .16, y0, d, d + .17, trim);
    slab(e, sc - hw - .18, sc + hw + .18, y0 + h, y0 + h + .20, d, d + .14, trim);
    revealStrip(e, sc - hw - .16, sc - hw, y0, y0 + h, d + .01, d + .11, trim, -1);
    revealStrip(e, sc + hw, sc + hw + .16, y0, y0 + h, d + .01, d + .11, trim, 1);
    // Inner dark shadow reveal under lintel
    rect(e, sc - hw, sc + hw, y0 + h - .06, y0 + h, d + .025, shade.map(v => v * .5));
    pane(e, sc - hw, sc + hw, y0, y0 + h, d + .02, tint);
    if (w > 1.1) rect(e, sc - .025, sc + .025, y0, y0 + h, d + .04, shade);
  } else {
    pane(e, sc - hw, sc + hw, y0, y0 + h, d + .03, tint);
    rect(e, sc - hw, sc + hw, y0 + h - .05, y0 + h, d + .045, C('#24282c'));
  }
}
// gable / pediment: triangular front at depth d1, two roof slopes running back to d0
function gable(e, sc, w, y, h, d0, d1, col, l = T.plain, roofCol = SNOW, rl = T.snow) {
  const a = sc - w / 2, b = sc + w / 2;
  poly([e.P(a, y, d1), e.P(b, y, d1), e.P(sc, y + h, d1)], N(e), col, l);
  if (d0 < -2) poly([e.P(a, y, d0), e.P(b, y, d0), e.P(sc, y + h, d0)], [-e.nx, 0, -e.nz], col, l); // the far end shows above lower roofs
  poly([e.P(a, y, d0), e.P(sc, y + h, d0), e.P(sc, y + h, d1), e.P(a, y, d1)], [-e.tx * h, w / 2, -e.tz * h], roofCol, rl);
  poly([e.P(b, y, d0), e.P(sc, y + h, d0), e.P(sc, y + h, d1), e.P(b, y, d1)], [e.tx * h, w / 2, e.tz * h], roofCol, rl);
}
// hip roof over an axis aligned rectangle
function hip(x0, z0, x1, z1, y, h, col = SNOW, l = T.snow) { const w = x1 - x0, d = z1 - z0, r = Math.min(w, d) / 2, A = [x0, y, z0], B = [x1, y, z0], C = [x1, y, z1], D = [x0, y, z1], R0 = w >= d ? [x0 + r, y + h, z0 + r] : [x0 + r, y + h, z0 + r], R1 = w >= d ? [x1 - r, y + h, z0 + r] : [x0 + r, y + h, z1 - r];
  if (w >= d) { poly([A, B, R1, R0], [0, 1, -1], col, l); poly([D, C, R1, R0], [0, 1, 1], col, l); poly([A, D, R0], [-1, 1, 0], col, l); poly([B, C, R1], [1, 1, 0], col, l); }
  else { poly([A, D, R1, R0], [-1, 1, 0], col, l); poly([B, C, R1, R0], [1, 1, 0], col, l); poly([A, B, R0], [0, 1, -1], col, l); poly([D, C, R1], [0, 1, 1], col, l); } }
// a window sill: just its face and snowy top
function sill(e, s0, s1, y0, y1, d, col) { rect(e, s0, s1, y0, y1, d, col); poly([e.P(s0, y1, 0), e.P(s1, y1, 0), e.P(s1, y1, d), e.P(s0, y1, d)], [0, 1, 0], SNOW, T.snow); }
// bays along a facade
const bays = (e, sp, f, m = 0) => { const n = Math.floor((e.len - 2 * m) / sp + .35); if (n < 1) return; const w = (e.len - 2 * m) / n; for (let i = 0; i < n; i++) f(m + w * (i + .5), w, i, n); };

const C = h => lin(h);

// ---------------------------------------------------------------- Saskatchewan Legislative Building
function legis(b) {
  if (b.h < 12) return true; // the small OSM building:parts are all inside the main model
  const P = pts(b.p), bb = bbox(P), cx = bb.cx, zN = bb.z0, zC = zN + 40.3;
  const stone = C('#d8ccb0'), rustic = C('#c6b99c'), trim = C('#ece2ca'), dark = C('#8d836d'), domeC = C('#343a42'), domeHi = C('#4a515a'), wood = C('#5a3b25'), step = C('#b9b3a6');
  const E = edges(P), portico = e => e.nz < -.9 && e.a[1] < zN + .5 && e.len > 10;
  for (const e of E) {
    if (e.len < .05) continue;
    rect(e, 0, e.len, 0, 5, 0, rustic, T.lime); rect(e, 0, e.len, 5, 14.6, 0, stone, T.lime);
    for (const y of e.len > 8 ? [1.25, 3.75] : []) rect(e, 0, e.len, y, y + .11, .03, dark);
    if (e.len < 2.2) { if (e.len > .9) slab(e, .1, e.len - .1, 5.5, 13.6, 0, .2, trim); continue; }
    if (portico(e)) continue;
    const short = e.len < 14;
    bays(e, 3.9, (sc, w, i, n) => {
      win(e, sc, 1.25, 1.55, 2.05, portico(e) || short ? trim : null);
      archWin(e, sc, 1.6, 6.25, 9.25, trim, .05, 5);
      sill(e, sc - 1.1, sc + 1.1, 5.82, 6.09, .24, trim);
      win(e, sc, 1.3, 11.15, 1.85, short ? trim : null);
      if (i && (short || i % 4 === 0)) slab(e, sc - w / 2 - .26, sc - w / 2 + .26, 5.5, 13.6, 0, .24, trim);
    }, .5);
    if (e.len > 4) { slab(e, .02, .55, 5.5, 13.6, 0, .28, trim); slab(e, e.len - .55, e.len - .02, 5.5, 13.6, 0, .28, trim); }
    // end pavilions get their own little pediment
    if (e.len > 8 && e.len < 17 && (e.nx > .9 || e.nx < -.9 || e.nz > .9)) gable(e, e.len / 2, e.len - 1.2, 15.6, 2.4, -1.5, .3, trim);
  }
  const S = clean(P, 1.2);
  ring(P, 0, .55, .16, rustic); ring(S, 5, 5.5, .34, trim); ring(S, 14.05, 14.6, .75, trim);
  roof(P, 14.62); parapet(clean(P, 4), 14.6, 15.7, stone, T.lime, .4);

  // ---- north entrance pavilion: three doors, six columns, entablature and pediment
  const e = edge([cx - 8.1, zN], [cx + 8.1, zN]); // s runs west -> east
  for (const s of [-4.2, 0, 4.2]) { const sc = 8.1 + s; poly(archPts(e, sc, 2.6, 2.4, 4, .05), N(e), trim, T.plain); poly(archPts(e, sc, 1.95, 2.4, 3.9, .1), N(e), wood, T.plain); glass(archPts(e, sc, 1.5, 3.55, 3.9, .15), N(e)); rect(e, sc - .04, sc + .04, 2.4, 3.55, .15, C('#2c1c10')); }
  slab(e, -.3, 16.5, 5.15, 5.75, 0, 1.7, trim); // loggia floor
  for (let i = 0; i < 5; i++) { const sc = 1.45 + i * 3.32; win(e, sc, 1.5, 6.0, 2.1, trim); archWin(e, sc, 1.6, 8.9, 11, trim, .05, 5); win(e, sc, 1.3, 12.35, 1.0, trim); }
  for (let i = 0; i < 6; i++) column(cx - 7.45 + i * 2.98, zN - 1.05, .52, 5.75, 13.7, trim, 10);
  slab(e, -.4, 16.6, 13.7, 14.95, 0, 1.75, trim); slab(e, -.8, 17, 14.95, 15.35, 0, 2.1, trim);
  gable(e, 8.1, 17.2, 15.35, 3.7, -1, 1.85, trim);
  poly([e.P(2.2, 15.65, 1.9), e.P(14, 15.65, 1.9), e.P(8.1, 18.2, 1.9)], N(e), rustic, T.plain); // tympanum
  for (let i = 0; i < 7; i++) { const s = 5 + i * 1.03, h = .9 - Math.abs(i - 3) * .17; slab(e, s - .3, s + .3, 15.7, 15.7 + h, 1.9, 2.05, trim); } // relief figures
  // stairs with cheek walls
  for (let i = 0; i < 8; i++) { const z0 = zN - (i + 1) * .68; box(cx - 7.6, z0, cx + 7.6, z0 + .68, 0, 2.4 - i * .3, step, T.plain, i ? step : SNOW, i ? T.plain : T.snow); }
  for (const s of [-1, 1]) { box(cx + s * 8.6 - .9, zN - 5.6, cx + s * 8.6 + .9, zN - .02, 0, 2.7, rustic, T.lime); cyl(cx + s * 8.6, zN - 4.8, .08, .06, 2.7, 4.3, domeC, 5); box(cx + s * 8.6 - .2, zN - 5, cx + s * 8.6 + .2, zN - 4.6, 4.3, 4.75, trim); }
  // raised attic over the pavilion with balustrade
  const pav = rectP(cx - 16.4, zN + 3.25, cx + 16.4, zN + 18);
  walls(pav, 14.6, 17.4, stone, T.lime); ring(pav, 17.0, 17.5, .4, trim); roof(pav, 17.5);
  for (const f of edges(pav)) { if (f.len > 25 && f.nz > 0) continue; bays(f, 3.3, sc => { if (!(f.nz < -.9 && Math.abs(sc - f.len / 2) < 9)) win(f, sc, 1.1, 15.2, 1.2, trim); for (const k of [-.7, .7]) box(...xz(f, sc + k, -.45), 17.5, 18.2, trim); slab(f, sc - 1.4, sc + 1.4, 18.2, 18.45, -.62, -.22, trim); }, .3); }
  // corner pavilion crests on the long wings
  for (const x of [bb.x0 + 16, bb.x1 - 16]) { const f = edge([x - 5, zC - 11.6], [x + 5, zC - 11.6]); slab(f, 0, 10, 15.7, 17, -.5, .2, trim); gable(f, 5, 9, 17, 1.9, -1.2, .2, trim); }

  // ---- tower, drum, dome and lantern
  const sq = r => rectP(cx - r, zC - r, cx + r, zC + r), base = sq(10.2);
  walls(base, 14.6, 21.4, stone, T.lime); ring(base, 20.7, 21.3, .45, trim, { soffit: false }); ring(base, 21.3, 21.8, .8, trim); roof(base, 21.82);
  for (const f of edges(base)) { bays(f, 3.4, sc => win(f, sc, 1.2, 17.6, 2.2, trim), 1.6); for (const s of [.1, 1.2, f.len - 1.9, f.len - .8]) slab(f, s, s + .7, 14.6, 20.7, 0, .28, trim); if (f.nz < -.9) continue; gable(f, f.len / 2, 9, 21.8, 2.2, -2, .5, trim); }
  cyl(cx, zC, 7.3, 7.3, 21.8, 31.2, stone, 16, T.lime);
  for (let k = 0; k < 4; k++) {
    const a = k * Math.PI / 2, nx = Math.sin(a), nz = -Math.cos(a), f = edge([cx + nx * 8 + nz * 4.4, zC + nz * 8 - nx * 4.4], [cx + nx * 8 - nz * 4.4, zC + nz * 8 + nx * 4.4]), F = f.nx * nx + f.nz * nz > 0 ? f : edge(f.c, f.a);
    slab(F, 0, 8.8, 22, 23.4, -1.5, .9, trim);
    for (let i = 0; i < 4; i++) { const p = F.P(1 + i * 2.27, 0, .25); column(p[0], p[2], .45, 23.4, 29.6, trim, 8); }
    for (let i = 0; i < 3; i++) archWin(F, 2.13 + i * 2.27, 1.1, 23.8, 27.6, null, -.55, 5);
    slab(F, -.1, 8.9, 29.6, 31.2, -1.5, .9, trim); gable(F, 4.4, 7.2, 31.2, 1.8, -1.6, .85, trim);
    // diagonal corner piers with urns
    const dx = Math.sin(a + Math.PI / 4), dz = -Math.cos(a + Math.PI / 4), px = cx + dx * 8.9, pz = zC + dz * 8.9;
    g.box(px, pz, 3.2, 3.2, 21.8, 30.2, Math.PI / 4, stone, T.plain, SNOW, T.snow); g.box(px, pz, 3.8, 3.8, 30.2, 30.9, Math.PI / 4, trim, T.plain, SNOW, T.snow);
    cyl(px, pz, .5, .9, 30.9, 32.1, trim, 8); cyl(px, pz, .9, .05, 32.1, 33.4, trim, 8);
    const w = edge([px + dx * 1.65 + dz * .5, pz + dz * 1.65 - dx * .5], [px + dx * 1.65 - dz * .5, pz + dz * 1.65 + dx * .5]); archWin(w.nx * dx + w.nz * dz > 0 ? w : edge(w.c, w.a), .5, .7, 24, 27.5, null, 0, 4);
  }
  cyl(cx, zC, 9, 9, 31, 31.8, trim, 24); disc(cx, zC, 9, 31.8, SNOW, 24, T.snow);
  cyl(cx, zC, 8.1, 8.1, 31.8, 34.6, stone, 16, T.lime);
  for (let i = 0; i < 16; i++) { const a = (i + .5) / 16 * 6.28319, f = tangent(cx, zC, a, 8.16, 1.3); archWin(f, .65, .8, 32.4, 33.6, null, 0, 4); }
  cyl(cx, zC, 8.7, 8.7, 34.6, 35.3, trim, 24); disc(cx, zC, 8.7, 35.3, SNOW, 24, T.snow);
  const R = 8.3, H = 12.6, Y = 35.3, rad = t => R * Math.pow(Math.max(0, Math.cos(t * 1.36)), .72), hy = t => Y + H * t;
  for (let i = 0; i < 8; i++) { const t = i / 8, u = (i + 1) / 8; cyl(cx, zC, rad(t), rad(u), hy(t), hy(u), domeC, 20); }
  for (let k = 0; k < 8; k++) { const a = (k + .5) / 8 * 6.28319, da = .022; for (let i = 0; i < 8; i++) { const t = i / 8, u = (i + 1) / 8, q = (t, s) => [cx + Math.cos(a + s * da) * (rad(t) + .13), hy(t), zC + Math.sin(a + s * da) * (rad(t) + .13)]; poly([q(t, -1), q(t, 1), q(u, 1), q(u, -1)], [Math.cos(a), .5, Math.sin(a)], domeHi, T.plain); } }
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 - Math.PI / 2, f = tangent(cx, zC, a, rad(.12) + .35, 2.2); slab(f, 0, 2.2, 36.4, 38.3, -1.4, 0, trim); gable(f, 1.1, 2.6, 38.3, 1, -1.8, .12, trim); archWin(f, 1.1, 1.1, 36.7, 37.5, null, .04, 4); }
  const yl = hy(1);
  cyl(cx, zC, 2.9, 2.9, yl - .5, yl + .4, domeHi, 20); disc(cx, zC, 2.9, yl + .4, SNOW, 20, T.snow);
  cyl(cx, zC, 1.25, 1.25, yl + .4, yl + 4, domeC, 12);
  for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * 6.28319; cyl(cx + Math.cos(a) * 2, zC + Math.sin(a) * 2, .24, .2, yl + .4, yl + 3.8, domeHi, 6); }
  cyl(cx, zC, 2.45, 2.45, yl + 3.8, yl + 4.4, domeHi, 20);
  for (let i = 0; i < 4; i++) { const t = i / 4 * 1.5708, u = (i + 1) / 4 * 1.5708; cyl(cx, zC, 2.2 * Math.cos(t), Math.max(.3, 2.2 * Math.cos(u)), yl + 4.4 + 1.9 * Math.sin(t), yl + 4.4 + 1.9 * Math.sin(u), domeC, 12); }
  cyl(cx, zC, .4, .5, yl + 6.3, yl + 7.3, domeHi, 8); cyl(cx, zC, .14, .03, yl + 7.3, yl + 10, domeHi, 6);
}
// the same building seen from half a kilometre and more: wings with their three rows of windows, portico, drum and dome
function legisFar(b) {
  if (b.h < 12) return;
  const P = pts(b.p), bb = bbox(P), cx = bb.cx, zN = bb.z0, zC = zN + 40.3, stone = C('#d8ccb0'), rustic = C('#c6b99c'), trim = C('#ece2ca'), domeC = C('#343a42'), domeHi = C('#4a515a');
  for (const e of edges(P)) { if (e.len < .3) continue; rect(e, 0, e.len, 0, 5, 0, rustic, T.lime); rect(e, 0, e.len, 5, 15.7, 0, stone, T.lime); if (e.len < 3) continue;
    bays(e, 3.9, sc => { for (const [y, h, w] of [[1.55, 2.05, 1.3], [6.25, 3.6, 1.6], [11.15, 1.85, 1.3]]) pane(e, sc - w / 2, sc + w / 2, y, y + h, .12); }, .5); }
  ring(clean(P, 1.2), 14.05, 14.8, .75, trim); roof(P, 15);
  const e = edge([cx - 8.1, zN], [cx + 8.1, zN]); for (let i = 0; i < 6; i++) cyl(cx - 7.45 + i * 2.98, zN - 1.05, .5, .45, 5.7, 13.7, trim, 5); slab(e, -.6, 16.8, 13.7, 15.35, 0, 1.9, trim); gable(e, 8.1, 17.2, 15.35, 3.7, -1, 1.85, trim);
  const sq = r => rectP(cx - r, zC - r, cx + r, zC + r); walls(rectP(cx - 16.4, zN + 3.25, cx + 16.4, zN + 18), 14.6, 18.2, stone, T.lime); roof(rectP(cx - 16.4, zN + 3.25, cx + 16.4, zN + 18), 18.2);
  walls(sq(10.2), 14.6, 21.4, stone, T.lime); ring(sq(10.2), 21, 21.8, .7, trim); roof(sq(10.2), 21.82); for (const f of edges(sq(10.2))) bays(f, 3.4, sc => pane(f, sc - .6, sc + .6, 17.6, 19.8, .1), 1.6);
  cyl(cx, zC, 8.3, 8.3, 21.8, 31, stone, 12, T.lime); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, f = tangent(cx, zC, a, 8.45, 4.2); for (const s of [.9, 2.1, 3.3]) pane(f, s - .4, s + .4, 23.8, 28.2, .02); g.box(cx + Math.sin(a + .39) * 8.7, zC - Math.cos(a + .39) * 8.7, 1.5, 1.5, 21.8, 31.6, a + .39, trim, T.plain, SNOW, T.snow); }
  cyl(cx, zC, 9.2, 9.2, 30.6, 31.8, trim, 14); disc(cx, zC, 9.2, 31.8, SNOW, 14, T.snow); cyl(cx, zC, 8.2, 8.5, 31.8, 35.3, stone, 14, T.lime);
  const rad = t => 8.3 * Math.pow(Math.max(0, Math.cos(t * 1.36)), .72); for (let i = 0; i < 6; i++) cyl(cx, zC, rad(i / 6), rad((i + 1) / 6), 35.3 + 12.6 * i / 6, 35.3 + 12.6 * (i + 1) / 6, domeC, 14);
  cyl(cx, zC, 2.6, 2.6, 47.6, 48.4, domeHi, 10); cyl(cx, zC, 1.8, 1.8, 48.4, 51.7, domeC, 8); cyl(cx, zC, 2.4, .4, 51.7, 54.3, domeHi, 8); cyl(cx, zC, .3, .05, 54.3, 58, domeHi, 4);
}
const xz = (f, s, d) => { const p = f.P(s, 0, d); return [p[0] - .12, p[2] - .12, p[0] + .12, p[2] + .12]; };
// short facade tangent to a circle at angle a
function tangent(cx, cz, a, r, w) { const nx = Math.cos(a), nz = Math.sin(a); const e = edge([cx + nx * r + nz * w / 2, cz + nz * r - nx * w / 2], [cx + nx * r - nz * w / 2, cz + nz * r + nx * w / 2]); return e.nx * nx + e.nz * nz > 0 ? e : edge(e.c, e.a); }

// ---------------------------------------------------------------- City Hall: white-finned tower on a flat-roofed podium
function cityhall(b) {
  const P = pts(b.p), bb = bbox(P), H = b.h, cream = C('#d0c9b9'), shade = C('#b9b1a0'), panel = C('#867f6e'), dk = C('#4b4a45');
  const I = offset(clean(P), -1.5);
  for (const e of edges(I)) tex(e, 0, e.len, 0, 4.4, 0, C('#aab4bc'), T.curtain, 2.2, 4.4);
  for (const e of edges(clean(P))) bays(e, 5.6, (sc, w, i) => { slab(e, sc - w / 2 + .05, sc - w / 2 + .75, 0, 4.4, -.75, -.05, shade); if (i === 0) slab(e, e.len - .75, e.len - .05, 0, 4.4, -.75, -.05, shade); });
  soffit(rectP(bb.x0 + .05, bb.z0 + 1.8, bb.x1 - .05, bb.z1 - .05), 4.38, shade);
  ring(P, 4.4, 5.5, .3, cream); roof(P, 5.5);
  const tx0 = bb.cx - 14, tx1 = bb.cx + 14, tz0 = bb.cz - 11, tz1 = bb.cz + 11, tw = rectP(tx0, tz0, tx1, tz1), yTop = H - 4.6;
  for (const e of edges(tw)) {
    tex(e, 0, e.len, 5.5, yTop, 0, C('#8e9aa4'), T.glass, 3.5, (yTop - 5.5) / 13 * 2);
    const n = Math.round(e.len / 2), w = e.len / n;
    const fh = (yTop - 5.5) / 13; for (let f = 1; f < 13; f++) rect(e, 1.1, e.len - 1.1, 5.5 + f * fh - 1.15, 5.5 + f * fh + 1, .06, panel, T.slab); // the pale panel between one storey's windows and the next
    for (let i = 1; i < n; i++) slab(e, i * w - .27, i * w + .27, 5.5, yTop, 0, .7, cream);
    slab(e, .02, 1.1, 5.5, H, 0, .65, cream); slab(e, e.len - 1.1, e.len - .02, 5.5, H, 0, .65, cream);
    rect(e, 1.1, e.len - 1.1, yTop, H, .02, cream); slab(e, 1.1, e.len - 1.1, yTop, yTop + .45, 0, .62, cream);
    for (let i = 1; i < n - 1; i++) poly(archPts(e, (i + .5) * w, w * .56, yTop + 1, H - 1.6, .07, 4), N(e), dk, T.plain);
  }
  ring(tw, H - .5, H + .35, .85, cream); roof(tw, H + .36); parapet(tw, H + .36, H + 1, shade);
  box(bb.cx - 6, bb.cz - 4, bb.cx + 6, bb.cz + 4, H + .36, H + 3, shade, T.metal);
  cyl(bb.cx, bb.cz, .14, .05, H + 3, H + 11, dk, 6); for (const y of [H + 6, H + 8]) box(bb.cx - .9, bb.cz - .05, bb.cx + .9, bb.cz + .05, y, y + .1, dk);
  const f = facing(clean(P), 1, 0); slab(f, f.len / 2 - 6, f.len / 2 + 6, 3.5, 3.9, -1.4, 1.2, shade);
  for (const s of [-2.4, 0, 2.4]) pane(f, f.len / 2 + s - 1, f.len / 2 + s + 1, .1, 3.2, -1.44);
}

// ---------------------------------------------------------------- McCallum Hill Centre: blue glass prisms with tapering cut corners
function mccallum(b, o, cuts) {
  const P = pts(b.p), H = b.h, y0 = 6.5, white = C('#dde6ee'), tint = [1.02, 1.6, 2.3], lob = C('#8fa4b6'), stone = C('#9a9ea3');
  const corner = (dx, dz) => P.reduce((m, p, i) => p[0] * dx + p[1] * dz > P[m][0] * dx + P[m][1] * dz ? i : m, 0);
  const cut = new Set(cuts.map(c => corner(...c))), A = 19; // counted in panes on the photograph: 14 of 25 along the south side
  const E = edges(P), n = P.length, cw = 1.42, fh = 1.95, grid = C('#cfd8de'), line = (a, c, nn) => bar3(a, c, .17, nn, grid);
  const uvw = e => p => [((p[0] - e.a[0]) * e.tx + (p[2] - e.a[1]) * e.tz) / cw, p[1] / fh / 1];
  for (let i = 0; i < n; i++) {
    const e = E[i], c0 = cut.has(i) ? Math.min(A, e.len - 1) : 0, c1 = cut.has((i + 1) % n) ? Math.min(A, e.len - 1) : 0;
    poly([e.P(0, y0, 0), e.P(e.len, y0, 0), e.P(e.len - c1, H, 0), e.P(c0, H, 0)], N(e), tint, T.blue, uvw(e));
    tex(e, 0, e.len, 0, y0, 0, lob, T.curtain, 3, 6.5);
    bays(e, 6, (sc, w, i) => { slab(e, sc - w / 2, sc - w / 2 + .5, 0, y0, 0, .22, stone); });
    slab(e, c0, e.len - c1, H - .5, H + .9, -.35, .12, white);
    if (!c0) slab(e, 0, .25, y0, H, 0, .12, white);
    if (!FAR) { // the grid of the glass, cut off along the slanting edges
      for (let x = cw; x < e.len - .3; x += cw) { const t = Math.min(1, c0 ? x / c0 : 1, c1 ? (e.len - x) / c1 : 1); line(e.P(x, y0, 0), e.P(x, y0 + (H - y0) * t, 0), N(e)); }
      for (let y = Math.ceil(y0 / fh) * fh; y < H - .5; y += fh) { const t = (y - y0) / (H - y0); line(e.P(c0 * t, y, 0), e.P(e.len - c1 * t, y, 0), N(e)); }
    }
  }
  for (const i of cut) {
    const e0 = E[(i + n - 1) % n], e1 = E[i], a0 = Math.min(A, e0.len - 1), a1 = Math.min(A, e1.len - 1);
    const apex = [P[i][0], y0, P[i][1]], p0 = e0.P(e0.len - a0, H, 0), p1 = e1.P(a1, H, 0);
    const nx = e0.nx + e1.nx, nz = e0.nz + e1.nz, l = Math.hypot(nx, nz), nn = [nx / l, Math.hypot(a0, a1) / 2 / (H - y0), nz / l];
    const hx = -nn[2], hz = nn[0];
    poly([apex, p1, p0], nn, tint, T.blue, p => [(p[0] * hx + p[2] * hz) / cw, p[1] / fh]);
    for (const q of [p0, p1]) strip(apex, q, .42, nn, white);
    if (!FAR) { const mix = (a, c, t) => a.map((v, k) => v + (c[k] - v) * t), W = Math.hypot(p1[0] - p0[0], p1[2] - p0[2]), ua = ((apex[0] - p0[0]) * (p1[0] - p0[0]) + (apex[2] - p0[2]) * (p1[2] - p0[2])) / W / W, foot = mix(p0, p1, ua);
      const at = (u, t) => { const q = mix(p0, p1, u); return [q[0] - (foot[0] - apex[0]) * (1 - t), y0 + (H - y0) * t, q[2] - (foot[2] - apex[2]) * (1 - t)]; }, m = Math.round(W / cw);
      for (let k = 1; k < m; k++) { const u = k / m; line(at(u, u < ua ? 1 - u / ua : (u - ua) / (1 - ua)), at(u, 1), nn); }
      for (let y = Math.ceil(y0 / fh) * fh; y < H - .5; y += fh) { const t = (y - y0) / (H - y0); line(mix(apex, p0, t), mix(apex, p1, t), nn); } }
    slab(edgeOut(p0, p1, nn), 0, Math.hypot(p1[0] - p0[0], p1[2] - p0[2]), H - .5, H + .9, -.35, .12, white);
  }
  const top = []; for (let i = 0; i < n; i++) { const e0 = E[(i + n - 1) % n], e1 = E[i]; if (cut.has(i)) { const p = e0.P(e0.len - Math.min(A, e0.len - 1), H, 0), q = e1.P(Math.min(A, e1.len - 1), H, 0); top.push([p[0], p[2]], [q[0], q[2]]); } else top.push(P[i]); }
  roof(top, H + .02);
  const bb = bbox(P); box(bb.cx - 7, bb.cz - 6, bb.cx + 7, bb.cz + 6, H, H + 3.6, C('#aeb8c2'), T.metal);
  cyl(bb.cx + 3, bb.cz, .12, .05, H + 3.6, H + 9, stone, 6);
  ring(P, y0 - .5, y0 + .15, .45, white);
  const f = facing(P, 0, 1); slab(f, f.len / 2 - 5, f.len / 2 + 5, 3.6, 4, 0, 2.6, stone);
  if (!FAR && bb.cx < 100) { // the glass bridge over the mall to Tower II, on the first floor; its place along the mall read from the photograph, a few metres either way
    const Q = rectP(bb.x1 - .5, -121, 110.8, -115); for (const e of edges(Q)) if (Math.abs(e.nz) > .7) { curtain(e, 0, e.len, 5.4, 9.2, 1.7, 3.8, { tint: C('#8fa4b6'), span: lob, bar: white, sh: .2 }); slab(e, 0, e.len, 5, 5.45, -.2, .25, white); slab(e, 0, e.len, 9.15, 9.6, -.2, .25, white); } soffit(Q, 5, stone); roof(Q, 9.6); }
}
// a flat bar along a 3D segment, lying on a surface with the normal n
function bar3(a, b, w, n, col, o = .13) { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], s = [d[1] * n[2] - d[2] * n[1], d[2] * n[0] - d[0] * n[2], d[0] * n[1] - d[1] * n[0]], l = Math.hypot(...s) || 1, k = o / Math.hypot(...n), q = (p, j) => [p[0] + s[0] / l * w / 2 * j + n[0] * k, p[1] + s[1] / l * w / 2 * j + n[1] * k, p[2] + s[2] / l * w / 2 * j + n[2] * k]; if (Math.hypot(...d) > .05) poly([q(a, -1), q(a, 1), q(b, 1), q(b, -1)], n, col, T.plain); }
const edgeOut = (p, q, n) => { const e = edge([p[0], p[2]], [q[0], q[2]]); return e.nx * n[0] + e.nz * n[2] > 0 ? e : edge([q[0], q[2]], [p[0], p[2]]); };
// thin bright strip along a 3D segment, floated off the surface
function strip(a, b, w, n, col) { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], s = [d[1] * n[2] - d[2] * n[1], d[2] * n[0] - d[0] * n[2], d[0] * n[1] - d[1] * n[0]], l = Math.hypot(...s) || 1, o = p => k => [p[0] + s[0] / l * w / 2 * k + n[0] * .1, p[1] + s[1] / l * w / 2 * k + n[1] * .1, p[2] + s[2] / l * w / 2 * k + n[2] * .1]; poly([o(a)(-1), o(a)(1), o(b)(1), o(b)(-1)], n, col, T.plain); }

// ---------------------------------------------------------------- Holy Rosary Cathedral: buff brick, twin silver spires
function rosary(b) {
  const P = pts(b.p), bb = bbox(P), cx = bb.cx, z0 = bb.z0, z1 = bb.z1;
  const brick = C('#cbb383'), brickD = C('#a88f60'), trim = C('#dbd6c8'), trimD = C('#bdb6a4'), silver = C('#b2bec8'), silverD = C('#84929e'), wood = C('#3a261a'), dk = C('#23201c'), step = C('#4a4946'), gold = C('#c9a24b'), lamp = C('#f0ede2');
  const north = e => e.nz < -.9 && e.a[1] < z0 + .5;
  for (const e of edges(P)) {
    if (e.len < .05 || north(e)) continue;
    rect(e, 0, e.len, 0, 1.5, 0, C('#9c9586'), T.lime); rect(e, 0, e.len, 1.5, 10.5, 0, brick, T.bare);
    bays(e, 4.2, (sc, w) => { archWin(e, sc, 1.3, 3.2, 7, trim); slab(e, sc - w / 2, sc - w / 2 + .6, 0, 9.6, 0, .35, brickD, T.bare); }, .2);
    slab(e, -.1, e.len + .1, 10.0, 10.6, 0, .35, trim);
  }
  // nave with clerestory and gable roof
  const nx0 = cx - 6.3, nx1 = cx + 6.3, nave = rectP(nx0, z0 + 6, nx1, z1 - 7);
  for (const [a, , o] of [[nx0, bb.cx - 10, -1], [nx1, bb.cx + 10, 1]]) { const xo = o < 0 ? -1009.8 - (-999.8) + cx : cx + 10; poly([[xo, 10.6, z0 + 6.4], [a, 13, z0 + 6.4], [a, 13, z1 - 9], [xo, 10.6, z1 - 9]], [o, 2, 0], SNOW, T.snow); }
  for (const e of edges(nave)) { if (e.len < 14) continue; rect(e, 0, e.len, 10.5, 16.4, 0, brick, T.bare); bays(e, 4.2, sc => archWin(e, sc, 1, 13.4, 14.9, trim), .4); slab(e, -.3, e.len + .3, 16, 16.5, 0, .4, trim); }
  const axis = edge([nx0, z0 + .3], [nx1, z0 + .3]); // front gable, s west->east
  gable(axis, 6.3, 13.4, 16.4, 5.4, -(z1 - z0 - 7.3), -5.7, brick, T.bare);
  // transept with gables east and west
  const tz = z0 + 31.8;
  for (const sx of [-1, 1]) { const xw = sx < 0 ? bb.x0 + .05 : bb.x0 + 25.3, f = sx < 0 ? edge([xw, tz - 5.4], [xw, tz + 5.4]) : edge([xw, tz + 5.4], [xw, tz - 5.4]), F = f.nx * sx > 0 ? f : edge(f.c, f.a);
    rect(F, 0, 10.8, 10.5, 14.5, 0, brick, T.bare); gable(F, 5.4, 11.4, 14.5, 4.2, -(Math.abs(xw - cx)), .15, brick, T.bare);
    roundel(F, 5.4, 12.8, 1.5, trim);
    for (const s of [tz - 5.4, tz + 5.4]) poly([[xw, 10.5, s], [sx < 0 ? nx0 : nx1, 10.5, s], [sx < 0 ? nx0 : nx1, 14.5, s], [xw, 14.5, s]], [0, 0, s < tz ? -1 : 1], brick, T.bare); }
  // apse roof
  hip(cx - 5.2, z1 - 10, cx + 5.2, z1 - .2, 10.6, 4);
  // ---- west front: gable wall, wide stone piers with cross panels, corbelled gable, statue, rose window, lattice panel, portal
  const f = edge([nx0, z0], [nx1, z0]);
  rect(f, 0, 12.6, 0, 1.7, 0, C('#9c9586'), T.lime); rect(f, 0, 12.6, 1.7, 16.4, 0, brick, T.bare);
  gable(f, 6.3, 13.4, 16.4, 5.4, -.9, .02, brick, T.bare);
  for (const s of [-1, 1]) strip(f.P(6.3 + s * 6.7, 16.5, .04), f.P(6.3, 22, .04), .52, N(f), trim);
  // wide flanking limestone piers topped with carved square cross panels
  for (const sx of [0, 11.2]) { slab(f, sx, sx + 1.4, 1.7, 16.4, 0, .38, trim, T.lime); slab(f, sx + .18, sx + 1.22, 14.8, 16.0, .38, .45, trimD); slab(f, sx + .56, sx + .84, 14.98, 15.82, .45, .52, trim); slab(f, sx + .3, sx + 1.1, 15.26, 15.54, .45, .52, trim); }
  // arched corbel table stepping diagonally along both gable slopes
  if (!LOW) for (const s of [-1, 1]) for (let i = 1; i <= 8; i++) { const sc = 6.3 + s * i * .68, yc = 21.35 - i * .58; slab(f, sc - .19, sc + .19, yc - .75, yc, .02, .22, brickD, T.bare); slab(f, sc - .23, sc + .23, yc - .05, yc + .12, .02, .24, trim); }
  // golden statue of Mary on plinth at gable peak
  box(cx - .38, z0 - .35, cx + .38, z0 + .35, 21.8, 22.35, trim); cyl(cx, z0 - .02, .24, .18, 22.35, 23.65, gold, 8); cyl(cx, z0 - .02, .14, .11, 23.65, 24.05, gold, 8); cyl(cx, z0 - .02, .16, .04, 24.05, 24.28, gold, 6);
  // rose window: thicker surround, 8 radial spokes meeting small central ring
  const rc = (rr, d, n = LOW ? 12 : 20) => Array.from({ length: n }, (_, i) => f.P(6.3 + Math.cos(i / n * 6.28319) * rr, 12.9 + Math.sin(i / n * 6.28319) * rr, d));
  poly(rc(2.65, .05), N(f), trim, T.plain); poly(rc(2.38, .08), N(f), trimD, T.plain); glass(rc(2.15, .12), N(f));
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; strip(f.P(6.3 + Math.cos(a) * .38, 12.9 + Math.sin(a) * .38, .15), f.P(6.3 + Math.cos(a) * 2.15, 12.9 + Math.sin(a) * 2.15, .15), .09, N(f), trim); }
  poly(rc(.46, .16, 12), N(f), trim, T.plain); glass(rc(.28, .18, 10), N(f));
  // diamond lattice terracotta panel under the rose window
  for (const sx of [4.15, 8.15]) slab(f, sx, sx + .3, 7.6, 10.65, .01, .2, trim);
  rect(f, 4.45, 8.15, 7.6, 10.5, .03, brickD, T.bare);
  if (!LOW) for (let row = 0; row < 4; row++) for (let col = 0; col < 5; col++) { const dx = 4.82 + col * .72, dy = 8.05 + row * .66; strip(f.P(dx - .3, dy, .07), f.P(dx, dy + .3, .07), .055, N(f), trimD); strip(f.P(dx, dy + .3, .07), f.P(dx + .3, dy, .07), .055, N(f), trimD); strip(f.P(dx + .3, dy, .07), f.P(dx, dy - .3, .07), .055, N(f), trimD); strip(f.P(dx, dy - .3, .07), f.P(dx - .3, dy, .07), .055, N(f), trimD); }
  // wide stone entrance entablature, central arched double door, flanking flat doors, globe lamps
  slab(f, 1.38, 11.22, 1.7, 5.95, 0, .42, trim, T.lime); slab(f, 1.25, 11.35, 5.95, 6.28, 0, .58, trim, T.lime);
  // center portal projecting gable
  slab(f, 3.85, 4.55, 1.7, 6.5, .42, .82, trim, T.lime); slab(f, 8.05, 8.75, 1.7, 6.5, .42, .82, trim, T.lime);
  gable(f, 6.3, 5.3, 6.5, 2.25, .02, .88, trim, T.lime);
  slab(f, 6.2, 6.4, 8.75, 9.45, .5, .7, trim); slab(f, 5.95, 6.65, 9.08, 9.24, .5, .7, trim); // small cross above entrance gable
  poly(archPts(f, 6.3, 3.8, 1.9, 4.4, .44, 10), N(f), trimD, T.plain); poly(archPts(f, 6.3, 2.9, 1.9, 4.3, .48, 10), N(f), dk, T.plain);
  rect(f, 4.95, 6.24, 1.9, 4.2, .52, wood); rect(f, 6.36, 7.65, 1.9, 4.2, .52, wood);
  // two flanking flat-headed side doors + decorative frieze panels above
  for (const s of [2.55, 10.05]) { slab(f, s - .8, s + .8, 1.9, 4.85, .42, .52, trimD); rect(f, s - .65, s + .65, 1.9, 4.6, .54, dk); rect(f, s - .58, s + .58, 2.0, 4.5, .56, wood); rect(f, s - .72, s + .72, 5.1, 5.75, .45, trimD); }
  // two white globe lamps flanking the center arch
  if (!LOW) for (const s of [4.18, 8.42]) { const p = f.P(s, 4.55, .95); cyl(p[0], p[2], .21, .21, 4.4, 4.78, lamp, 8); }
  // wide dark stone steps (10 treads) with flanking cheek walls
  for (let i = 0; i < (LOW ? 6 : 10); i++) { const nst = LOW ? 6 : 10, d = 3.8 / nst, z = z0 - (i + 1) * d, yh = 1.9 - i * (1.9 / nst); box(cx - 4.7, z, cx + 4.7, z + d + .02, 0, yh, step, T.plain, i ? step : SNOW, i ? T.plain : T.snow); }
  for (const s of [-1, 1]) box(cx + s * 5.05 - .35, z0 - 3.9, cx + s * 5.05 + .35, z0 - .02, 0, 2.1, trim);
  // ---- twin towers
  for (const sx of [-1, 1]) {
    const tcx = cx + sx * 6.75, tcz = z0 + 3.2, r = 3.2, sq = r2 => rectP(tcx - r2, tcz - r2, tcx + r2, tcz + r2);
    walls(sq(r), 0, 29.8, brick, T.bare); ring(sq(r), 0, 1.65, .1, C('#9c9586'));
    for (const y of [15.4, 16.5, 20.6, 29.1]) ring(sq(r), y, y + (y > 28 ? .75 : .42), y > 28 ? .42 : .28, trim);
    for (const e of edges(sq(r))) {
      for (const s of [0, e.len - .68]) slab(e, s, s + .68, 0, 29.1, 0, .2, brickD, T.bare);
      // ground level: pair of small narrow rectangular windows
      for (const s of [-.42, .42]) win(e, r + s, .46, 2.7, 1.25, trimD, .05);
      // three stacked tiny narrow slit windows up the lower-middle shaft
      for (const y of [6.5, 9.6, 12.7]) { win(e, r, .44, y, 1.15, trimD, .05); slab(e, r - .3, r + .3, y - .12, y, .04, .18, trim); }
      // upper-middle pair of small twin round-headed arched windows
      for (const s of [-.65, .65]) archWin(e, r + s, .68, 17.5, 19.0, trim, .05, 4);
      // belfry: pair of tall round-headed arched louver openings
      for (const s of [-.92, .92]) { poly(archPts(e, r + s, 1.5, 21.8, 26.8, .05, 6), N(e), trimD, T.plain); poly(archPts(e, r + s, 1.12, 22.1, 26.6, .09, 6), N(e), dk, T.plain); if (!LOW) for (let y = 22.6; y < 26.6; y += .72) slab(e, r + s - .56, r + s + .56, y, y + .13, .09, .24, C('#3a3630')); }
    }
    // octagonal silver drum, 4 corner pinnacle turrets, 4 gabled lucarnes, tall ribbed silver spire & cross
    cyl(tcx, tcz, 3.05, 2.95, 29.8, 33.1, silver, 8); cyl(tcx, tcz, 3.22, 3.22, 32.85, 33.25, silverD, 8);
    for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const px = tcx + a * 2.62, pz = tcz + c * 2.62; cyl(px, pz, .48, .44, 29.8, 33.0, silver, 6); cyl(px, pz, .58, .03, 33.0, 36.2, silverD, 6); }
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2, lf = tangent(tcx, tcz, a, 2.7, 1.25); slab(lf, 0, 1.25, 33.1, 35.4, -.55, .05, silverD, T.plain); gable(lf, .625, 1.45, 35.4, 1.25, -.7, .08, silver, T.plain, silver, T.plain); rect(lf, .34, .91, 33.5, 35.0, .08, dk); }
    cyl(tcx, tcz, 2.75, 1.95, 33.1, 35.5, silverD, 8); cyl(tcx, tcz, 1.95, .1, 35.5, 46.8, silver, 8);
    if (!LOW) for (const y of [38.5, 42.5]) cyl(tcx, tcz, 1.95 * (46.8 - y) / 11.3 + .12, 1.95 * (46.8 - y) / 11.3 + .12, y, y + .18, silverD, 8);
    cyl(tcx, tcz, .24, .24, 46.8, 47.2, silverD, 6);
    box(tcx - .07, tcz - .07, tcx + .07, tcz + .07, 47.2, 49.4, dk); box(tcx - .62, tcz - .06, tcx + .62, tcz + .06, 48.35, 48.55, dk);
    disc(tcx, tcz, 2.95, 33.12, SNOW, 8, T.snow);
  }
  const t = edges(P).filter(e => e.nz > .9); for (const e of t) if (e.len > 6) roundel(e, e.len / 2, 7.4, 1.2, trim);
}
function roundel(e, sc, y, r, trim) { const circ = (rr, d, n = 16) => Array.from({ length: n }, (_, i) => e.P(sc + Math.cos(i / n * 6.28319) * rr, y + Math.sin(i / n * 6.28319) * rr, d)); poly(circ(r + .35, .05), N(e), trim, T.plain); glass(circ(r, .1), N(e)); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4; strip(e.P(sc - Math.cos(a) * r, y - Math.sin(a) * r, .1), e.P(sc + Math.cos(a) * r, y + Math.sin(a) * r, .1), .1, N(e), trim); } }

// ---------------------------------------------------------------- Hotel Saskatchewan
function hotelsask(b) {
  const P = pts(b.p), bb = bbox(P), tan = C('#cdb78c'), lime = C('#e0d9ca'), trim = C('#ebe5d5'), navy = C('#1f2c4a'), gold = C('#c8a24a');
  for (const e of edges(P)) {
    if (e.len < .05) continue;
    rect(e, 0, e.len, 0, 11.6, 0, lime, T.slab); // two tall storeys of pale stone; round-headed windows through both in the middle of the front
    bays(e, 4, sc => { if (e.nz < -.7 && Math.abs(sc - e.len / 2) < 15) { if (Math.abs(sc - e.len / 2) > 2.4) archWin(e, sc, 1.8, 2.2, 8.2, trim, .05, 7); else archWin(e, sc, 1.5, 6.4, 8.4, trim, .05, 7); } else { win(e, sc, 1.8, 1.2, 2.9, trim); win(e, sc, 1.7, 6, 3.3, trim); } });
  }
  ring(P, 0, .7, .15, C('#8f8a80')); ring(P, 4.1, 4.5, .25, trim, { soffit: false }); ring(P, 11.2, 12, .55, trim);
  roof(P, 12); { const Q = offset(P, -.3); for (const e of edges(Q)) if (e.len > 3) { slab(e, 0, e.len, 12, 12.2, -.35, 0, lime); slab(e, 0, e.len, 12.85, 13.05, -.35, 0, lime); if (!LOW) for (let s = .2; s < e.len; s += .55) slab(e, s, s + .22, 12.2, 12.85, -.26, -.08, lime); } } // balustrade
  // tan brick shaft: two end pavilions and a recessed middle above the limestone base
  const x0 = bb.x0 + .5, x1 = bb.x1 - .5, za = bb.z0 + .4, zr = bb.z0 + 5.4, zb = bb.z1 - .4, W = 17;
  const U = [[x0, za], [x0 + W, za], [x0 + W, zr], [x1 - W, zr], [x1 - W, za], [x1, za], [x1, zb], [x0, zb]];
  for (const e of edges(U)) {
    rect(e, 0, e.len, 12, 45, 0, tan, T.bare);
    if (e.len > 2.5) bays(e, 3.6, sc => { for (let k = 0; k < 9; k++) win(e, sc, 1.25, 13.3 + k * 3.5, 1.8, trim, .05); }, .5);
    for (const s of [0, e.len - .55]) if (e.len > 3) rect(e, s, s + .55, 12, 43.6, .04, lime);
  }
  ring(U, 15.9, 16.3, .18, trim, { soffit: false }); ring(U, 45, 46, .7, trim); roof(U, 46.02); parapet(U, 46.02, 47, tan, T.bare);
  const att = rectP(x0 + W - 2, zr + 1.2, x1 - W + 2, zb - 1.2);
  walls(att, 46, 51.5, tan, T.bare); for (const e of edges(att)) bays(e, 4, sc => win(e, sc, 1.3, 47.4, 2, trim), .4); ring(att, 51, 51.8, .5, trim); roof(att, 51.8);
  { const Q = rectP(bb.cx - 9, zr + 5, bb.cx + 9, zb - 4); walls(Q, 51.8, 55, trim, T.slab); for (const e of edges(Q)) bays(e, 4, sc => pane(e, sc - .7, sc + .7, 52.8, 54.2, .05), .6); ring(Q, 54.8, 55.2, .3, trim); roof(Q, 55.1); }
  // entrance marquee on Victoria Avenue
  const f = facing(P, 0, -1), m = f.len / 2;
  poly(archPts(f, m, 3.4, .1, 4.6, .12, 8), N(f), trim, T.plain); glass(archPts(f, m, 2.4, .1, 4.4, .18, 8), N(f));
  slab(f, m - 5, m + 5, 3.5, 4.3, .1, 3.8, navy); rect(f, m - 4.9, m + 4.9, 3.62, 3.72, 3.84, gold); rect(f, m - 4.9, m + 4.9, 4.08, 4.18, 3.84, gold);
  for (const s of [-4.7, 4.7]) { const p = f.P(m + s, 0, 3.55); cyl(p[0], p[2], .09, .09, 0, 3.5, gold, 8); }
  for (const s of [-3, 0, 3]) { const p = f.P(m + s, 0, 2.5); cyl(p[0], p[2], .05, .03, 4.3, 7.4, gold, 5); rect(f, m + s + .05, m + s + 1.1, 6.6, 7.3, 2.5, s ? C('#d8b23a') : C('#b8332e')); }
}

// ---------------------------------------------------------------- Casino Regina (1912 Union Station) and its hall
function casino(b) {
  const P = pts(b.p), stone = C('#cfc6b4'), trim = C('#ded7c6'), shade = C('#b7ae9c'), green = C('#1b5b47'), dk = C('#3a3f43'), hall = C('#c7beac');
  // station front: the south facing edge of the head house
  const mids = edges(P).map((e, i) => ({ e, i, d: Math.hypot((e.a[0] + e.c[0]) / 2 - 309, (e.a[1] + e.c[1]) / 2 + 536) })).sort((a, b) => a.d - b.d);
  const fe = mids[0].e;
  const W = fe.len, D = 26, q = (s, d) => { const p = fe.P(s, 0, -d); return [p[0], p[2]]; };
  const head = [q(0, 0), q(W, 0), q(W, D), q(0, D)];
  for (const [i, e] of edges(P).entries()) {
    if (e.len < .05 || i === mids[0].i) continue;
    rect(e, 0, e.len, 0, 9.6, 0, hall, T.plain);
    if (e.len > 6) bays(e, 7, (sc, w) => { win(e, sc, 2, 1.4, 2.6, trim); win(e, sc, 2, 5.6, 1.8, trim); slab(e, sc - w / 2 - .3, sc - w / 2 + .3, 0, 9.6, 0, .25, trim); }, .5);
  }
  const S = clean(P, 2); ring(S, 8.9, 9.6, .35, trim); roof(P, 9.6); parapet(S, 9.6, 10.8, hall, T.plain);
  // head house: smooth warm buff limestone
  rect(fe, 0, W, 0, 15, .001, stone, T.plain);
  const H = edges(head);
  for (const e of H.slice(1)) { rect(e, 0, e.len, 9.6, 15, 0, stone, T.plain); bays(e, 4.4, sc => win(e, sc, 1.4, 11.2, 1.9, trim), .6); }
  ring(head, 13.2, 13.6, .25, trim); ring(head, 14.6, 15.4, .7, trim); roof(head, 15.42); parapet(head, 15.42, 16.6, stone, T.plain);
  const m = W / 2;
  const gWin = (s, w, y, h) => {
    win(fe, s, w, y, h, green, .06);
    if (!LOW && w > 1.8) rect(fe, s - .04, s + .04, y, y + h, .13, green);
  };
  for (const side of [-1, 1]) {
    // 1st bay beside central arch: narrow single window + green awning + flanking pilasters
    const s1 = m + side * 8.6;
    if (s1 > 1.4 && s1 < W - 1.4) {
      gWin(s1, 1.25, 1.0, 3.2); gWin(s1, 1.2, 6.9, 2.5); gWin(s1, 1.15, 10.9, 1.75);
      poly([fe.P(s1 - .85, 4.55, .12), fe.P(s1 + .85, 4.55, .12), fe.P(s1 + .85, 3.2, 1.02), fe.P(s1 - .85, 3.2, 1.02)], [fe.nx, .8, fe.nz], green, T.plain);
      slab(fe, s1 + side * 2.15 - .42, s1 + side * 2.15 + .42, 0, 14.3, 0, .3, trim, T.plain);
    }
    // outer bays: paired double windows with central green mullion and wider green awning
    for (let k = 0, s = m + side * 14.2; s > 1.8 && s < W - 1.8; s += side * 5.2, k++) {
      gWin(s, 2.25, 1.0, 3.2); gWin(s, 2.2, 6.9, 2.5); gWin(s, 2.1, 10.9, 1.75);
      poly([fe.P(s - 1.35, 4.55, .12), fe.P(s + 1.35, 4.55, .12), fe.P(s + 1.35, 3.2, 1.02), fe.P(s - 1.35, 3.2, 1.02)], [fe.nx, .8, fe.nz], green, T.plain);
      if (k === 0 && s + side * 2.6 > 1.2 && s + side * 2.6 < W - 1.2) slab(fe, s + side * 2.6 - .24, s + side * 2.6 + .24, 0, 13.2, 0, .24, trim, T.plain);
    }
  }
  slab(fe, 0, .9, 0, 14.6, 0, .38, trim, T.plain); slab(fe, W - .9, W, 0, 14.6, 0, .38, trim, T.plain);
  // horizontal string courses across front facade
  slab(fe, -.1, W + .1, 5.2, 5.5, 0, .2, shade, T.plain); slab(fe, -.1, W + .1, 9.8, 10.15, 0, .22, shade, T.plain);
  // central bay: great arched window over the doors
  slab(fe, m - 7, m - 5.4, 0, 15.4, 0, .7, stone, T.plain); slab(fe, m + 5.4, m + 7, 0, 15.4, 0, .7, stone, T.plain);
  slab(fe, m - 7.2, m + 7.2, 14.4, 16.2, 0, .85, trim, T.plain); slab(fe, m - 4.5, m + 4.5, 16.2, 17.9, 0, .5, trim, T.plain);
  // circular carved crest medallion on stepped parapet center (sign omitted)
  { const n = LOW ? 8 : 14, at = (r, a) => fe.P(m + Math.cos(a) * r, 16.65 + Math.sin(a) * r, .54); poly(Array.from({ length: n }, (_, i) => at(.82, i / n * 6.28319)), N(fe), shade, T.plain); poly(Array.from({ length: n }, (_, i) => at(.64, i / n * 6.28319)), N(fe), trim, T.plain); }
  poly(archPts(fe, m, 9.6, 5, 8.6, .08, 12), N(fe), trim, T.plain); glass(archPts(fe, m, 7.8, 5.4, 8.6, .16, 12), N(fe));
  for (const s of [-3.1, -1.1, -.37, .37, 1.1, 3.1]) rect(fe, m + s - .05, m + s + .05, 5.4, 8.6 + Math.sqrt(15.2 - s * s), .22, green);
  for (const y of [6.6, 7.8, 9, 10.2]) { const x = Math.sqrt(15.2 - Math.max(0, y - 8.6) ** 2); rect(fe, m - x, m + x, y, y + .1, .2, green); }
  for (const s of [-2.1, 2.1]) slab(fe, m + s - .3, m + s + .3, 5.4, 8.6 + Math.sqrt(15.2 - 2.4 ** 2), .1, .4, trim, T.plain); // two stone posts part the great window
  { const n = LOW ? 8 : 16, at = (r, a) => fe.P(m + Math.cos(a) * r, 8.6 + Math.sin(a) * r, .34); for (let i = 0; i < n; i++) { const a = i / n * Math.PI, c = (i + 1) / n * Math.PI; poly([at(3.9, a), at(4.9, a), at(4.9, c), at(3.9, c)], N(fe), trim, T.plain); } slab(fe, m - .4, m + .4, 12.3, 13.9, .3, .6, trim, T.plain); } // the moulding round the arch and its keystone
  if (!LOW) for (let s = .5; s < W; s += .8) slab(fe, s - .17, s + .17, 14.25, 14.6, 0, .55, trim, T.plain); // small blocks under the cornice
  for (let i = -2; i <= 2; i++) win(fe, m + i * 1.9, 1.4, .1, 3.1, C('#8a7440'));
  slab(fe, m - 6, m + 6, 3.6, 4.5, 0, 3.6, green); slab(fe, m - 3.2, m + 3.2, 4.5, 5.3, 3, 3.4, green);
  for (const s of [-5.7, -2, 2, 5.7]) { const p = fe.P(m + s, 0, 3.35); cyl(p[0], p[2], .11, .11, 0, 3.6, dk, 8); }
  box(...rc(q(3, D - 4), 2.2), 15.4, 21, C('#9a7a5e'));
}
const rc = (p, r) => [p[0] - r / 2, p[1] - r / 2, p[0] + r / 2, p[1] + r / 2];

// ---------------------------------------------------------------- SaskPower: curved mid century slab on columns
function saskpower(b) {
  const P = pts(b.p), S = clean(P, 2.2), H = b.h, cream = C('#e2d6b6'), dk = C('#6f7880'), white = C('#f6f4ee');
  const I = offset(clean(P, 6), -2.2);
  for (const e of edges(I)) if (e.len > .5) tex(e, 0, e.len, 0, 4.6, 0, dk, T.curtain, 3, 4.6);
  soffit_(S, 4.6, cream);
  for (const e of edges(S)) if (e.len > 1) bays(e, 5.2, sc => { const p = e.P(sc, 0, -.55); cyl(p[0], p[2], .42, .42, 0, 4.6, white, 8); });
  ring(S, 4.4, 5.5, .35, white);
  // the long wavy north front and the two slanting backs have a window in every bay between white piers over ochre panels;
  // the curved ends are blank cream walls with one column of windows at each edge, as in photograph A
  const floors = 12, fh = (H - 7.6) / 13, TY = H - 2 - fh, full = new Set(['117,139.6', '120.6,137.2', '126.6,134.2', '140.6,128.5', '153.9,127.1', '161,125.6', '167.6,122.9', '177.1,116.3', '194.3,119.2', '186,126.6', '141,142', '135.6,143.5', '131.2,145.3', '125.4,148.4']), key = q => q.map(v => Math.round(v * 10) / 10).join();
  const ochre = C('#e6d9b4'), gold = C('#bfa566'), E = edges(P); let any = false; for (const e of E) if (full.has(key(e.a)) && full.has(key(e.c))) any = true;
  const isFront = e => any && (full.has(key(e.a)) || full.has(key(e.c))) && e.len > 4;
  for (const e of E) {
    if (e.len < .05) continue; const front = isFront(e); rect(e, 0, e.len, front || e.nz < -.2 ? 4.6 : 0, TY, 0, front ? e.nz > .2 ? gold : ochre : cream, T.slab);
    if (!front) { if (e.len > 4.5) for (const s of e.len > 9 ? [1.4, e.len - 1.4] : [e.len / 2]) for (let k = 0; k < floors; k++) win(e, s, 1.1, 6.2 + k * fh, fh * .5, null, .03); continue; }
    bays(e, 2.9, (sc, w) => { for (let k = 0; k < floors; k++) { const y = 6 + k * fh; pane(e, sc - w / 2 + .42, sc + w / 2 - .42, y, y + fh * .5, .06); if (!LOW) for (const q of [-1, 1]) rect(e, sc + q * w / 7 - .04, sc + q * w / 7 + .04, y, y + fh * .5, .1, white); } slab(e, sc - w / 2 - (sc > w ? .4 : 0), sc - w / 2 + .4, 5.5, TY + .5, 0, .28, white); });
    slab(e, e.len - .36, e.len, 5.5, TY + .5, 0, .4, white);
  }
  ring(S, TY - .2, TY + .15, .42, white); roof(P, TY);
  // top storey all of glass, a step behind the front, with a white fin at every bay
  const top = offset(S, -1.3); for (const e of edges(top)) { if (e.len < .3) continue; rect(e, 0, e.len, TY, H - 2, 0, white, T.metal); const m = e.P(e.len / 2, 0, 1.3), near = E.reduce((a, q) => { const s = Math.max(0, Math.min(q.len, (m[0] - q.a[0]) * q.tx + (m[2] - q.a[1]) * q.tz)), d = Math.hypot(q.a[0] + q.tx * s - m[0], q.a[1] + q.tz * s - m[2]); return d < a[0] ? [d, q] : a; }, [1e9])[1]; // the blank ends stay blank up to the roof
    if (e.len > 1.5 && isFront(near)) bays(e, 2.9, (sc, w) => { pane(e, sc - w / 2 + .1, sc + w / 2 - .1, TY + .75, H - 2.35, .05); rect(e, sc - w / 2 + .1, sc + w / 2 - .1, TY + 1.5, TY + 1.58, .08, white); slab(e, sc - w / 2 - .1, sc - w / 2 + .1, TY, H - 1.9, 0, 1.1, white); }); }
  ring(top, H - 2.3, H - 1.95, .3, white); roof(top, H - 2);
  const ph = offset(clean(P, 6), -3); walls(ph, H - 2, H + 2.2, white, T.metal); roof(ph, H + 2.2);
  for (const e of edges(ph)) if (e.len > 5 && e.nz > -.3) bays(e, 3.4, sc => pane(e, sc - 1.2, sc + 1.2, H - 1.2, H + .7, .05));
  const bb = bbox(P); cyl(bb.cx, bb.cz - 3, .2, .06, H + 2.2, H + 14, dk, 6); for (const y of [H + 6, H + 10]) box(bb.cx - 1, bb.cz - 3.05, bb.cx + 1, bb.cz - 2.95, y, y + .12, dk);
}
function soffit_(P, y, col) { let t; const c = P.map(p => ({ x: p[0], y: p[1] })); const tri = earcut(c); for (const f of tri) poly(f.map(i => [P[i][0], y, P[i][1]]), [0, -1, 0], col, T.plain); }
function earcut(c) { const idx = c.map((_, i) => i), out = []; const cross = (a, b, d) => (b.x - a.x) * (d.y - a.y) - (b.y - a.y) * (d.x - a.x); let guard = 400; while (idx.length > 3 && guard--) { let found = false; for (let i = 0; i < idx.length; i++) { const a = idx[(i + idx.length - 1) % idx.length], b = idx[i], d = idx[(i + 1) % idx.length]; if (cross(c[a], c[b], c[d]) <= 0) continue; if (idx.some(k => k !== a && k !== b && k !== d && cross(c[a], c[b], c[k]) >= 0 && cross(c[b], c[d], c[k]) >= 0 && cross(c[d], c[a], c[k]) >= 0)) continue; out.push([a, b, d]); idx.splice(i, 1); found = true; break; } if (!found) break; } if (idx.length === 3) out.push(idx.slice()); return out; }

// ---------------------------------------------------------------- Royal Saskatchewan Museum: pale stone, gridded upper block, glazed entrance
function museum(b) {
  const P = pts(b.p), stone = C('#d9d0b8'), stoneD = C('#b3a98f'), trim = C('#e6dfcc'), blue = C('#8fb6d8'), dk = C('#4d5358');
  const f = edges(P).reduce((m, e) => e.nx + e.nz > .9 && e.len > m.len ? e : m, { len: 0 });
  for (const e of edges(P)) {
    rect(e, 0, e.len, 0, 9.6, 0, stone, T.slab);
    // carved wildlife frieze: low irregular relief
    if (e.len > 8) for (let s = 2, k = 0; s < e.len - 3; s += 2.2 + hash(e.a[0], k, 2) * 2.4, k++) { if (e === f && s > e.len * .12 && s < e.len * .92) continue; const h = .5 + hash(k, e.a[1]) * .9, y = 7 + hash(s, e.a[0]) * .6; poly([e.P(s, y, .06), e.P(s + 1.5, y + .15, .06), e.P(s + 1.9, y + h, .06), e.P(s + .5, y + h * .7, .06)], N(e), stoneD, T.plain); }
  }
  ring(P, 0, .8, .12, stoneD); ring(P, 9.1, 9.8, .3, trim); roof(P, 9.6); parapet(P, 9.6, 10.8, stone, T.slab);
  if (!f.len) return true;
  const a = f.len * .14, c = f.len * .9, q = (s, d) => { const p = f.P(s, 0, d); return [p[0], p[2]]; };
  rect(f, a, c, .1, 4.4, .06, dk); for (let s = a + .2; s < c - 1.6; s += 1.9) { pane(f, s, s + 1.75, .25, 4.1, .11); }
  slab(f, a - 1, c + 1, 4.4, 5, 0, 2.4, trim);
  const top = [q(a, -.02), q(c, -.02), q(c, -12), q(a, -12)];
  walls(top, 9.6, 14.2, stone, T.slab); ring(top, 13.8, 14.4, .35, trim); roof(top, 14.4);
  for (let s = a + 2.2; s < c - 4; s += 2.5) win(f, s + 1, 2.1, 5.8, 2.6, trim, .05, blue);
  for (let s = a; s <= c + .01; s += (c - a) / 14) slab(f, s - .09, s + .09, 8.8, 13.8, 0, .24, trim);
  for (const y of [8.8, 10.4, 12]) slab(f, a, c, y, y + .18, 0, .2, trim);
  slab(f, a - .5, a, 0, 9.2, 0, .5, stone, T.slab); slab(f, c, c + .5, 0, 9.2, 0, .5, stone, T.slab);
}

// ---------------------------------------------------------------- Science Centre: the old brick powerhouse
// The Northern Bank, 1906: stone portico, four storeys of red brick over it
function northernBank(P) {
  const brick = C('#94482f'), stone = C('#cbb795'), pale = C('#d8c6a5'), dk = C('#54402f'), frame = C('#a77a4d'), H = 19.4;
  for (const e of edges(P)) { rect(e, 0, e.len, 0, H - .9, 0, brick, T.bare); if (e.nx > -.7) { if (e.nx > .7) for (const y of [2, 7.3, 10.6, 13.6, 16.4]) bays(e, 3.4, sc => win(e, sc, 1.2, y, 1.7, null)); continue; }
    const at = u => e.tz > 0 ? u : e.len - u, S = (u0, u1, y0, y1, d0, d1, c, l = T.plain) => slab(e, Math.min(at(u0), at(u1)), Math.max(at(u0), at(u1)), y0, y1, d0, d1, c, l), G = (u, w, y, h, d = .06) => { pane(e, at(u) - w / 2, at(u) + w / 2, y, y + h, d); if (!LOW) { for (const k of [-.5, .5]) rect(e, at(u) + k * w - .05, at(u) + k * w + .05, y, y + h, d + .03, frame); for (const v of [0, h * .5, h]) rect(e, at(u) - w / 2, at(u) + w / 2, y + v - .05, y + v + .05, d + .03, frame); } };
    const W = e.len, c = W / 2;
    // ground: rusticated stone, windows between brackets, paired columns under the pediment
    rect(e, 0, W, 0, 5.4, .15, stone, T.slab); for (const y of [.7, 1.4, 2.1]) rect(e, 0, W, y, y + .07, .18, dk); S(0, W, 2.3, 2.5, .15, .4, pale);
    for (const u of [1.6, W - 1.6]) G(u, 1.5, 2.6, 2.4, .2); for (const k of [-1.5, -.5, .5, 1.5]) { G(c + k * 1.75, 1.35, 2.6, 2.4, .2); if (k !== 0) rect(e, at(c + k * 1.75) - .6, at(c + k * 1.75) + .6, .5, 1.9, .2, C('#2b3036')); } for (const k of [-1, 0, 1]) S(c + k * 1.75 - .14, c + k * 1.75 + .14, 3.6, 5.2, .15, .55, pale);
    for (const k of [-4.75, -3.95, 3.95, 4.75]) { const q = e.P(at(c + k), 0, .62); cyl(q[0], q[2], .36, .3, .5, 4.85, pale, LOW ? 7 : 12); S(c + k - .42, c + k + .42, 0, .5, .15, 1.02, stone, T.slab); S(c + k - .46, c + k + .46, 4.8, 5.2, .15, 1.08, pale); if (!LOW) for (const v of [-.4, .4]) { const w = e.P(at(c + k + v), 4.95, 0); poly(Array.from({ length: 8 }, (_, i) => e.P(at(c + k + v) + Math.cos(i * .785) * .2, 4.93 + Math.sin(i * .785) * .2, 1.12)), N(e), stone, T.plain); } }
    S(0, W, 5.2, 6.3, .1, .5, stone, T.slab); S(0, W, 6.3, 6.6, .1, .8, pale); S(c - 5.5, c + 5.5, 5.2, 6.35, .1, 1.05, stone, T.slab); S(c - 5.8, c + 5.8, 6.7, 7, .1, 1.45, pale);
    if (!LOW) for (let u = c - 5.6; u < c + 5.6; u += .5) S(u, u + .24, 6.42, 6.7, 1, 1.32, pale);
    { const w = 5.8, pk = 2.5, Q = (u, y, d) => e.P(at(u), y, d); poly([Q(c - w, 7, .9), Q(c + w, 7, .9), Q(c, 7 + pk, .9)], N(e), stone, T.lime); for (const k of [-1, 1]) { const a = [c + k * w, 7], z = [c, 7 + pk], up = .42; poly([Q(...a, 1.45), Q(...z, 1.45), Q(z[0], z[1] + up, 1.45), Q(a[0], a[1] + up, 1.45)], N(e), pale, T.plain); poly([Q(...a, .9), Q(...z, .9), Q(...z, 1.45), Q(...a, 1.45)], [0, -1, 0], dk, T.plain); poly([Q(a[0], a[1] + up, 0), Q(z[0], z[1] + up, 0), Q(z[0], z[1] + up, 1.45), Q(a[0], a[1] + up, 1.45)], [0, 1, 0], SNOW, T.snow); } }
    // brick storeys: a narrow bay on each side, two pairs of windows between
    const rows = [[7.6, 1.8], [10.8, 1.9], [13.7, 1.8], [16.2, 1.7]];
    rows.forEach(([y, h], f) => { for (const u of [1.45, W - 1.45]) { if (f < 2) { archWin(e, at(u), 1.3, y, y + 1.3, null, .04, 7); } else G(u, 1.3, y, h); S(u - .85, u + .85, y - .18, y, 0, .14, stone); }
      for (const k of [-1, 1]) { const m = c + k * 2.35; S(m - 1.9, m + 1.9, y - .2, y, 0, .2, stone); S(m - 1.9, m + 1.9, y + h, y + h + .28, 0, .16, stone); for (const v of [-.93, .93]) G(m + v, 1.5, y, h); for (const v of [-1.8, 0, 1.8]) S(m + v - .13, m + v + .13, y, y + h, 0, .18, pale); if (f) S(m - 1.6, m + 1.6, y - .95, y - .4, 0, .08, dk, T.bare); } });
    S(2.7, W - 2.7, 10.1, 10.35, 0, .3, pale); S(0, W, 15.7, 15.95, 0, .22, stone); }
  ring(P, H - 1.1, H - .75, .35, stone); ring(P, H - .75, H - .4, .7, pale); parapet(P, H - .4, H, brick, T.bare); roof(P, H - .6);
}
// the old power house: one long flat-roofed hall with tall round-headed windows, two-storey wing on the south, metal and glass entrance on the north
function science(b) {
  const P = pts(b.p), bb = bbox(P), brick = C('#5d4438'), brickD = C('#523b31'), trim = C('#cfc4b0'), metal = C('#a4abb0'), bar = C('#c9ccc8'), H = 15, x = v => bb.x0 + v, z = v => bb.z0 + v;
  const block = (e, s, w, y0, y1, d = .06) => slab(e, s - w / 2, s + w / 2, y0, y1, 0, d, trim);
  const grid = (e, sc, w, y0, y1, d) => { if (LOW) return; for (const k of [-.5, 0, .5]) rect(e, sc + k * w / 2 - .03, sc + k * w / 2 + .03, y0, y1, d, bar); for (let y = y0 + .8; y < y1 - .2; y += .8) rect(e, sc - w / 2, sc + w / 2, y - .03, y + .03, d, bar); };
  const pier = (e, s, y, w = 1.1) => { slab(e, s - w / 2, s + w / 2, 0, y, 0, .35, brickD, T.bare); poly(archPts(e, s, w * .9, y - .75, y - .5, .37, 6), N(e), trim, T.plain); };
  // hall
  const hall = rectP(x(0), z(21.2), x(79.5), z(44.1));
  for (const e of edges(hall)) { rect(e, 0, e.len, 0, H - .8, 0, brick, T.bare); const long = e.len > 40; if (e.nx > .7) continue;
    bays(e, 4.95, (sc, w, i) => { const wx = e.P(sc, 0)[0], open = !long || wx < x(25); if (open) { pier(e, sc - w / 2 + (i ? 0 : .55), 12.9); if (sc + w > e.len) pier(e, e.len - .55, 12.9); archWin(e, sc, 3, 1.1, 5.8, null, .03, 8); grid(e, sc, 3, 1.1, 6.6, .1); block(e, sc, .5, 7.4, 8.2, .12); for (const y of [9.2, 11.3]) for (const k of [-1.3, 1.3]) block(e, sc + k, .3, y, y + .3); }
      else { slab(e, sc - w / 2 - .5, sc - w / 2 + .5, 8, 12.9, 0, .35, brickD, T.bare); win(e, sc, 2.4, 9.3, 2.3, null); grid(e, sc, 2.4, 9.3, 11.6, .1); block(e, sc, 2.8, 9.1, 9.28, .16); }
      block(e, sc - w / 2 + (i ? 0 : .5), .9, H - .7, H + .1, .1); }); }
  ring(hall, 12.95, 13.45, .1, trim); parapet(hall, H - .8, H, brick, T.bare); roof(hall, H - .7); cyl(x(9), z(33), 1.6, 1.6, H - .7, H + 1, metal, 12);
  // two storeys along the south side
  const wing = [[x(25), z(44)], [x(79.3), z(44)], [x(79.3), z(52.7)], [x(65.1), z(52.7)], [x(65.1), z(58.2)], [x(38.9), z(58.2)], [x(38.9), z(52.7)], [x(25), z(52.7)]];
  const low = [...wing].reverse(), A = 8, turn = pts(low.flat());
  for (const e of edges(turn)) { if (e.nz < -.7) continue; rect(e, 0, e.len, 0, A, 0, brick, T.bare); if (e.len < 5) continue;
    if (e.nx < -.7 && e.len > 7) { archWin(e, e.len * .6, 3, .1, 1.7, trim, .03, 8); continue; }
    bays(e, 4.7, (sc, w, i) => { for (const s of i ? [sc - w / 2] : [.45, e.len - .45]) { slab(e, s - .45, s + .45, 0, 7.1, 0, .3, brickD, T.bare); block(e, s, .9, 7.1, 7.4, .32); } for (const [y, h] of [[.9, 2.1], [4.3, 2.3]]) { win(e, sc, 2.3, y, h, null); grid(e, sc, 2.3, y, y + h, .1); block(e, sc, 2.7, y - .2, y, .16); } for (const k of [-1.2, 1.2]) block(e, sc + k, .3, 7, 7.3); }); }
  parapet(turn, A - .5, A, brickD, T.bare); ring(turn, A - .02, A + .12, .08, trim); roof(turn, A - .4);
  // entrance: metal box over a glass wall, a round glass roof over the doors and one along the hall
  const nw = rectP(x(25.6), z(11.2), x(39.2), z(21.2)); walls(nw, 0, 7, brick, T.bare); ring(nw, 6.8, 7.1, .08, trim); roof(nw, 7);
  for (const e of edges(nw)) if (e.nz < -.7) bays(e, 4.5, sc => { win(e, sc, 2.3, 3.6, 2.2, null); block(e, sc, 2.7, 3.4, 3.6, .16); });
  const box = rectP(x(39.2), z(6), x(64.2), z(21.2)); for (const e of edges(box)) { if (e.nz < -.7) { rect(e, 0, e.len, 0, 3.3, -2, C('#22282c')); pane(e, .4, e.len - .4, .3, 3.2, -1.95); for (let s = 0; s < e.len; s += 3.1) slab(e, s, s + .14, 0, 3.3, -1.95, -1.8, metal, T.metal); } slab(e, 0, e.len, 3.3, 7, -2, 0, metal, T.metal); if (e.nz < -.7) for (let s = 1.6; s < e.len; s += 1.6) rect(e, s - .025, s + .025, 3.3, 7, .03, C('#7f868b')); } roof(box, 7);
  const vault = (x0, z0, x1, z1, y, r, alongX) => { const n = LOW ? 6 : 10, q = i => { const t = Math.PI * i / n; return [-Math.cos(t), Math.sin(t) * r]; }; for (let i = 0; i < n; i++) { const [c0, h0] = q(i), [c1, h1] = q(i + 1), m = (c0 + c1) / 2, up = Math.sin(Math.PI * (i + .5) / n); const at = (c, h, k) => alongX ? [k ? x1 : x0, y + h, (z0 + z1) / 2 + c * (z1 - z0) / 2] : [(x0 + x1) / 2 + c * (x1 - x0) / 2, y + h, k ? z1 : z0]; poly([at(c0, h0, 0), at(c1, h1, 0), at(c1, h1, 1), at(c0, h0, 1)], alongX ? [0, up, m] : [m, up, 0], C('#c4ced4'), T.metal); }
    for (const k of [0, 1]) poly(Array.from({ length: n + 1 }, (_, i) => { const [c, h] = q(i); return alongX ? [k ? x1 : x0, y + h, (z0 + z1) / 2 + c * (z1 - z0) / 2] : [(x0 + x1) / 2 + c * (x1 - x0) / 2, y + h, k ? z1 - .4 : z0 + .8]; }), alongX ? [k ? 1 : -1, 0, 0] : [0, 0, k ? 1 : -1], C('#d8dcdc'), T.plain); };
  const door = rectP(x(64.3), z(.8), x(79.3), z(21.2)); for (const e of edges(door)) { rect(e, 0, e.len, 0, 6.6, 0, metal, T.metal); if (e.nz < -.7) { const m = e.len / 2; pane(e, m - 4.6, m + 4.6, .1, 2.7, .04); pane(e, m - 4.2, m + 4.2, 3.4, 6.4, .04); for (const s of [-4.6, -2.7, -.9, 0, .9, 2.7, 4.6]) rect(e, m + s - .06, m + s + .06, 0, 2.8, .07, bar); for (const s of [-1.4, 1.4]) rect(e, m + s - .06, m + s + .06, 3.3, 6.4, .07, bar); } } roof(door, 6.6);
  vault(x(65.6), z(-.6), x(78), z(21.2), 6.6, 3.4, false); vault(x(40), z(12.5), x(65.5), z(18.5), 7.6, 2.6, true); walls(rectP(x(40), z(12.6), x(65.5), z(18.4)), 7, 7.65, C('#46525a'));
}
// 2206 Dewdney Avenue: warehouse of brown brick over a ground floor of yellow stone, seven bays to the street
function dewdney2206(b) {
  const P = pts(b.p), brick = C('#7a4f35'), dark = C('#61402c'), red = C('#834636'), stone = C('#c9b27e'), green = C('#2f5a55'), H = 19.4;
  for (const e of edges(P)) { const front = e.nz > .7, n = 7, w = e.len / n, side = front ? 1 : 0;
    rect(e, 0, e.len, 0, H - 1, 0, brick, T.bare); if (side) { slab(e, 0, e.len, 0, 1.7, 0, .14, stone, T.slab); rect(e, 0, e.len, 1.7, 4.7, .05, red, T.bare); slab(e, 0, e.len, 4.7, 5.5, 0, .16, stone, T.slab); }
    for (let i = 0; i < n; i++) { const c = (i + .5) * w, small = front && i === 5, ww = small ? 1.4 : 2.1, door = front && (i === 5 || i === 2);
      for (let f = 0; f < 4; f++) { const y = 5.7 + f * 3.05, h = 1.75; pane(e, c - ww / 2, c + ww / 2, y, y + h, .05); if (!LOW) { for (const s of small ? [-1, 1] : [-1, -.5, .5, 1]) rect(e, c + s * (ww / 2 - .05) - .05, c + s * (ww / 2 - .05) + .05, y, y + h, .08, green); for (const s of [0, h - .1]) rect(e, c - ww / 2, c + ww / 2, y + s, y + s + .1, .08, green); } slab(e, c - ww / 2 - .25, c + ww / 2 + .25, y - .2, y, 0, .14, stone); if (f && front) { rect(e, c - ww / 2 + .1, c + ww / 2 - .1, y - 1.1, y - .4, .03, dark, T.bare); } }
      if (!front) continue;
      for (const s of [-1, 1]) slab(e, c + s * (ww / 2 + .45) - .2, c + s * (ww / 2 + .45) + .2, 16.6, 17.3, 0, .12, stone); slab(e, c - ww / 2 - .3, c + ww / 2 + .3, 16.75, 17.2, 0, .08, dark, T.bare);
      if (door) { for (const s of [-1, 1]) slab(e, c + s * 1.75 - .55, c + s * 1.75 + .55, 0, 4.6, 0, .28, stone, T.slab); slab(e, c - 2.8, c + 2.8, 4.3, 4.85, 0, .75, stone); rect(e, c - 1.2, c + 1.2, 0, 4.3, .1, stone, T.slab); rect(e, c - 1, c + 1, .1, 2.4, .17, C('#5b2c22')); pane(e, c - 1, c + 1, 2.5, 4.1, .17); }
      else { pane(e, c - 1.5, c + 1.5, 1.85, 4, .1); if (!LOW) for (const s of [-1.45, 0, 1.45]) rect(e, c + s - .06, c + s + .06, 1.85, 4, .13, green); rect(e, c - 1.5, c + 1.5, 3.1, 3.2, .13, green); slab(e, c - .2, c + .2, 4.05, 4.6, 0, .16, stone); for (const s of [-1, 1]) rect(e, c + s * .8 - .5, c + s * .8 + .5, .35, 1.15, .17, green); } }
    if (front) for (let i = 0; i <= n; i++) { const s = Math.min(e.len - .7, Math.max(.7, i * w)); slab(e, s - .7, s + .7, H - .2, H + .3, -.4, .12, stone); slab(e, s - .2, s + .2, H - 2.3, H - .9, 0, .2, stone); } }
  ring(P, H - 1.4, H - 1.1, .14, dark); ring(P, H - .8, H - .5, .24, dark); parapet(P, H - 1, H, brick, T.bare); roof(P, H - .8);
}

// ---------------------------------------------------------------- Kramer IMAX: stepped silver panel volumes
function imax(b) {
  const P = pts(b.p), bb = bbox(P), panel = C('#b9c2cb'), panel2 = C('#cdd4da'), seam = C('#7b858e'), dk = C('#5a6872');
  for (const e of edges(P)) { rect(e, 0, e.len, 0, 6.5, 0, panel2); for (const y of [1.6, 3.2, 4.8]) rect(e, 0, e.len, y, y + .07, .04, seam); bays(e, 3, (sc, w, i) => { if (i) rect(e, sc - w / 2 - .03, sc - w / 2 + .03, 0, 6.5, .05, seam); }); }
  ring(P, 6.2, 6.8, .2, seam); roof(P, 6.8);
  const vol = (x0, z0, x1, z1, y, col) => { const R = rectP(x0, z0, x1, z1); walls(R, 6.8, y, col); for (const e of edges(R)) { for (let h = 8.4; h < y - .5; h += 1.6) rect(e, 0, e.len, h, h + .07, .04, seam); bays(e, 3, (sc, w, i) => { if (i) rect(e, sc - w / 2 - .03, sc - w / 2 + .03, 6.8, y, .05, seam); }); } ring(R, y - .3, y + .2, .15, seam); roof(R, y + .2); };
  vol(bb.x0 + 4, bb.z0 + 6, bb.x1 - 7, bb.z0 + 26, 17, panel);
  vol(bb.x0 + 4.4, bb.z0 + 26.1, bb.x1 - 7.4, bb.z0 + 37, 13, panel2);
  vol(bb.x0 + 4.8, bb.z0 + 37.1, bb.x1 - 8, bb.z0 + 45, 10, panel);
  const s = facing(P, 0, 1); const m = s.len / 2;
  const ent = P.reduce((z, p) => Math.max(z, p[1]), -1e9);
  const e = edge([s.c[0], ent], [s.a[0], ent]).nz > 0 ? edge([s.c[0], ent], [s.a[0], ent]) : s;
  archWin(e, e.len / 2, Math.min(3.6, e.len - .4), .2, 3.6, dk, .06, 10); for (const k of [-1, 0, 1]) rect(e, e.len / 2 + k - .05, e.len / 2 + k + .05, .2, 4.6, .16, seam);
  slab(e, -1, e.len + 1, 5.6, 6, -.2, 1.8, panel);
  const w = facing(P, -1, 0); if (w.len > 8) for (let s2 = 2; s2 < w.len - 3; s2 += 3.4) pane(w, s2, s2 + 2.6, .8, 4.6, .08);
}

// ---------------------------------------------------------------- Brandt Centre: arena with a long curved roof
function brandt(b) {
  const P = pts(b.p), bb = bbox(P), tan = C('#c8b89c'), brick = C('#a86f52'), white = C('#dfe3e6'), dk = C('#46525c'), red = C('#9c2f2c');
  for (const e of edges(P)) {
    rect(e, 0, e.len, 0, 4, 0, brick, T.lime); rect(e, 0, e.len, 4, 12, 0, tan, T.lime);
    rect(e, 0, e.len, 9.2, 9.9, .05, red);
    if (e.len > 5) bays(e, 7.5, (sc, w) => { slab(e, sc - w / 2 - .4, sc - w / 2 + .4, 0, 11.6, 0, .45, white); pane(e, sc - 2.2, sc + 2.2, 5, 8.4, .07); });
  }
  ring(P, 11.6, 12.4, .4, white);
  // barrel roof spanning north-south, with stepped end walls
  const n = 16, y = t => 12.4 + Math.sin(t * Math.PI) * 7.5, x0 = bb.x0 + 13, x1 = bb.x1 - 13, z0 = bb.z0 + .6, z1 = bb.z1 - .6;
  roof(P, 12.42);
  for (let i = 0; i < n; i++) { const t = i / n, u = (i + 1) / n, za = z0 + (z1 - z0) * t, zb = z0 + (z1 - z0) * u;
    poly([[x0, y(t), za], [x1, y(t), za], [x1, y(u), zb], [x0, y(u), zb]], [0, 1, (t + u) < 1 ? -.4 : .4], i % 4 === 0 ? white : SNOW, i % 4 === 0 ? T.metal : T.snow);
    for (const x of [x0, x1]) poly([[x, 12.4, za], [x, 12.4, zb], [x, y(u), zb], [x, y(t), za]], [x === x0 ? -1 : 1, 0, 0], tan, T.lime); }
  const s = facing(P, 0, 1), m = s.len / 2;
  for (let i = -4; i <= 4; i++) pane(s, m + i * 2.6 - 1.2, m + i * 2.6 + 1.2, .2, 3.6, .09);
  slab(s, m - 13, m + 13, 4, 4.7, 0, 3.5, white); for (const k of [-12, -4, 4, 12]) { const p = s.P(m + k, 0, 3.1); cyl(p[0], p[2], .16, .16, 0, 4, dk, 8); }
  slab(s, m - 10, m + 10, 9.5, 11.6, 0, .3, red);
}

// ---------------------------------------------------------------- Globe Theatre: the old post office and its clock tower
// the map gives one outline for two buildings: the Northern Bank takes its south end
const BANKZ = -212.4;
function globe(b) {
  northernBank(rectP(111.2, BANKZ, 148.7, -197.5));
  const P = pts(b.p).map(([x, z]) => [x, Math.min(z, BANKZ)]), bb = bbox(P), stone = C('#c9baa2'), rustic = C('#b7a78f'), trim = C('#d9ccb6'), copper = C('#5e9484'), copperD = C('#44756a'), slate = C('#34423d'), dk = C('#2b2a28'), face = C('#f6f3e8');
  for (const e of edges(P)) {
    rect(e, 0, e.len, 0, 5, 0, rustic, T.lime); rect(e, 0, e.len, 5, 13.6, 0, stone, T.lime);
    for (const y of [1, 1.9, 2.8, 3.7]) rect(e, 0, e.len, y, y + .1, .03, C('#877b63'));
    bays(e, 4.6, (sc, w, i, n) => {
      archWin(e, sc, 2.1, .9, 3.2, trim, .05, 7);
      win(e, sc, 1.6, 6, 2.5, trim); slab(e, sc - 1.15, sc + 1.15, 8.75, 9.05, 0, .26, trim);
      win(e, sc, 1.6, 10, 2.1, trim);
      for (const s of [sc - w / 2 + .42, sc + w / 2 - .42]) { if (LOW) { slab(e, s - .24, s + .24, 5.6, 12.6, 0, .28, trim); continue; } const q = e.P(s, 0, .06); cyl(q[0], q[2], .33, .28, 5.9, 12.25, trim, 10); slab(e, s - .4, s + .4, 5.6, 5.9, 0, .45, trim); slab(e, s - .42, s + .42, 12.25, 12.6, 0, .45, trim); } // half columns in pairs between the windows
    }, .3);
  }
  ring(P, 0, .5, .12, rustic); ring(P, 5, 5.55, .35, trim); ring(P, 12.7, 13.1, .28, trim, { soffit: false }); ring(P, 13.1, 13.8, .7, trim);
  // mansard with dormers
  const M = offset(P, -2.2);
  for (let i = 0; i < P.length; i++) { const j = (i + 1) % P.length, e = edge(P[i], P[j]); poly([[P[i][0], 13.8, P[i][1]], [P[j][0], 13.8, P[j][1]], [M[j][0], 17, M[j][1]], [M[i][0], 17, M[i][1]]], [e.nx, .7, e.nz], slate, T.plain);
    bays(e, 4.6, sc => { slab(e, sc - .9, sc + .9, 14, 15.8, -1.6, -.1, slate); gable(e, sc, 2.2, 15.8, .9, -2, -.04, slate, T.plain, slate, T.plain); win(e, sc, .9, 14.3, 1.2, null, -.09); }, 2.6); }
  ring(M, 16.8, 17.2, .25, trim); roof(M, 17.22);
  // gabled centre pieces
  for (const [e, d] of [[facing(P, 0, -1), 33.5], [facing(P, -1, 0), 18], [facing(P, -1, 0), 31.5]]) { const m = Math.hypot(e.a[0] - bb.x0, e.a[1] - bb.z0) < 2 ? d : e.len - d; slab(e, m - 3.6, m + 3.6, 13.8, 15.6, -1.5, .2, stone, T.lime); gable(e, m, 8, 15.6, 2.4, -2.2, .25, trim); win(e, m, 2.2, 13.95, 1.4, trim, .24); }
  // clock tower at the 11th Avenue / Scarth Street corner (north-west)
  const r = 3.8, tx = bb.x0 + r + .1, tz = bb.z0 + r + .1, sq = k => rectP(tx - k, tz - k, tx + k, tz + k);
  // levels read from Prince Edward Building.jpg against the known height of the cornice: clock 21.8 m, foot of the dome 24.2, its top 28.6
  for (const e of edges(sq(r))) { // the round pediment over the corner bay
    const R = 5, n = LOW ? 6 : 12, h = Math.asin(3.7 / R), at = (k, rr, d) => { const a = -h + 2 * h * k / n; return e.P(r + Math.sin(a) * rr, 13.8 - R * Math.cos(h) + rr * Math.cos(a), d); };
    const face_ = [e.P(r - 3.7, 13.8, .3), e.P(r + 3.7, 13.8, .3)]; for (let k = n; k >= 0; k--) face_.push(at(k, R, .3)); poly(face_, N(e), C('#a3947b'), T.plain);
    for (let k = 0; k < n; k++) { poly([at(k, R, .75), at(k + 1, R, .75), at(k + 1, R + .55, .75), at(k, R + .55, .75)], N(e), trim, T.plain); poly([at(k, R + .55, .75), at(k + 1, R + .55, .75), at(k + 1, R + .55, -.6), at(k, R + .55, -.6)], [0, 1, 0], SNOW, T.snow); poly([at(k, R, .3), at(k + 1, R, .3), at(k + 1, R, .75), at(k, R, .75)], [0, -1, 0], trim, T.plain); }
  }
  // stone balconies over the corner doors, on heavy brackets
  for (const e of edges(sq(r))) if (e.nx < -.7 || e.nz < -.7) { slab(e, r - 2.3, r + 2.3, 5.1, 5.45, 0, 1.45, trim, T.slab); for (const s of [-1.8, 1.45]) { slab(e, r + s, r + s + .35, 4.3, 5.1, 0, 1.1, trim, T.slab); slab(e, r + s, r + s + .35, 3.6, 4.3, 0, .6, trim, T.slab); }
    slab(e, r - 2.3, r + 2.3, 6.25, 6.45, 1.15, 1.45, trim); for (const s of [-2.3, 2]) slab(e, r + s, r + s + .3, 5.45, 6.3, 0, 1.45, trim); if (!LOW) for (let s = -1.85; s < 1.8; s += .34) slab(e, r + s, r + s + .16, 5.45, 6.25, 1.2, 1.36, trim); }
  walls(sq(3.2), 13.8, 24, stone, T.slab); ring(sq(3.2), 17.8, 18.15, .4, trim); ring(sq(3.2), 19.9, 20.25, .4, trim); ring(sq(3.2), 23.6, 24.25, .6, trim);
  for (const e of edges(sq(3.2))) { const m = 3.2;
    for (const c of [.02, 2 * m - 1.62]) { slab(e, c, c + 1.6, 13.8, 17.8, 0, .3, stone, T.slab); slab(e, c, c + 1.6, 18.15, 19.9, 0, .3, stone, T.slab); slab(e, c + .3, c + 1, 20.25, 23.6, 0, .2, trim); }
    for (const [x, y, w, k] of [[0, 16.5, 1, 1.2], [-.95, 16.3, .6, 1], [.95, 16.3, .6, 1], [0, 17.3, .5, .5]]) poly([e.P(m + x, y - k, .1), e.P(m + x + w / 2, y, .16), e.P(m + x, y + k * .6, .1), e.P(m + x - w / 2, y, .16)], N(e), C('#a3947b'), T.plain); // the carved arms, only hinted at
    rect(e, m - 1.4, m + 1.4, 18.25, 19.8, .05, dk); for (const x of [-1.2, -.4, .4, 1.2]) slab(e, m + x - .14, m + x + .14, 18.2, 19.9, 0, .28, trim);
    const y = 21.85, circ = (rr, d) => Array.from({ length: 16 }, (_, i) => e.P(m + Math.cos(i / 16 * 6.28319) * rr, y + Math.sin(i / 16 * 6.28319) * rr, d));
    poly(circ(1.62, .06), N(e), trim, T.plain); if (!LOW) poly(circ(1.32, .11), N(e), dk, T.plain); poly(circ(1.2, .13), N(e), face, T.clock);
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28319; strip(e.P(m + Math.cos(a) * .9, y + Math.sin(a) * .9, .14), e.P(m + Math.cos(a) * 1.12, y + Math.sin(a) * 1.12, .14), .09, N(e), dk); }
    strip(e.P(m, y, .18), e.P(m - .47, y + .3, .18), .12, N(e), dk); strip(e.P(m, y, .21), e.P(m + .13, y + .95, .21), .08, N(e), dk);
  }
  // copper roof, swelling out over the cornice, a round louvre in each side
  const prof = [[3.6, 24.25], [3.45, 25.6], [3, 26.9], [2.3, 27.9], [1.5, 28.5]];
  for (let i = 0; i + 1 < prof.length; i++) { const [a, ya] = prof[i], [c, yc] = prof[i + 1], A = sq(a), B = sq(c); for (let k = 0; k < 4; k++) { const j = (k + 1) % 4, e = edge(A[k], A[j]); poly([[A[k][0], ya, A[k][1]], [A[j][0], ya, A[j][1]], [B[j][0], yc, B[j][1]], [B[k][0], yc, B[k][1]]], [e.nx, .6, e.nz], copper, T.plain); strip([A[k][0], ya, A[k][1]], [B[k][0], yc, B[k][1]], .22, [(A[k][0] - tx) / a / 1.41, .5, (A[k][1] - tz) / a / 1.41], copperD);
    if (!LOW) for (let q = 1; q < 6; q++) { const t = (P, R) => [P[k][0] + (P[j][0] - P[k][0]) * q / 6, R, P[k][1] + (P[j][1] - P[k][1]) * q / 6]; strip(t(A, ya), t(B, yc), .07, [e.nx, .6, e.nz], copperD); } } }
  for (const e of edges(sq(3))) { slab(e, 2.1, 3.9, 25.6, 27.2, -1.2, .35, dk); if (!LOW) for (let y = 25.8; y < 27; y += .24) rect(e, 2.3, 3.7, y, y + .08, .37, copperD); gable(e, 3, 2.2, 27.2, .5, -1.4, .45, dk, T.plain, dk, T.plain); }
  { const top = sq(1.7); walls(top, 28.4, 28.8, dk); roof(top, 28.8); cyl(tx, tz, .07, .03, 28.8, 33, dk, 5); }
}

// ---------------------------------------------------------------- Cornwall Centre: downtown mall
function cornwall(b) {
  const P = pts(b.p), S = clean(P, 2.5), stone = C('#d2c6ae'), brick = C('#b9a88e'), trim = C('#e4dccb'), dk = C('#3d474f'), frame = C('#aeb6bc'), green = C('#2f6a55');
  for (const e of edges(P)) {
    rect(e, 0, e.len, 0, .7, 0, dk); rect(e, 0, e.len, .7, 8.2, 0, brick, T.lime); rect(e, 0, e.len, 8.2, 11, 0, stone, T.lime);
    if (e.len > 7 && e.nz < -.5) { slab(e, 0, e.len, 0, 11, 0, .12, brick, T.bare); for (let q = .3; q < e.len - 1; q += 6) rect(e, q, Math.min(e.len - .3, q + 5.6), 8.5, 9.9, .15, C('#33302b')); continue; }
    if (e.len > 7) bays(e, 6.4, (sc, w) => {
      pane(e, sc - 2.3, sc + 2.3, .8, 3.5, .06); for (const k of [-.8, .8]) rect(e, sc + k - .04, sc + k + .04, .8, 3.5, .1, frame);
      slab(e, sc - 2.5, sc + 2.5, 3.7, 3.95, 0, .7, green);
      for (const k of [-1.3, 1.3]) win(e, sc + k, 1.7, 5.3, 2.1, trim);
      slab(e, sc - w / 2 - .4, sc - w / 2 + .4, 0, 11, 0, .28, stone, T.lime);
    });
  }
  ring(S, 4.3, 4.7, .22, trim, { soffit: false }); ring(S, 8.1, 8.5, .18, trim, { soffit: false }); ring(S, 10.5, 11.2, .4, trim); roof(P, 11.2); parapet(S, 11.2, 12.2, stone, T.lime);
  // the three street entrances: 11th Avenue, the Scarth Street side and Saskatchewan Drive
  for (const [x, z, nx, nz] of CORNWALL_DOORS) {
    let best = null; for (const e of edges(P)) { if (e.nx * nx + e.nz * nz < .7) continue; const s = clamp((x - e.a[0]) * e.tx + (z - e.a[1]) * e.tz, 0, e.len), d = Math.hypot(e.a[0] + e.tx * s - x, e.a[1] + e.tz * s - z); if (!best || d < best[0]) best = [d, e, s]; }
    if (!best) continue; const [, e, at] = best, hw = Math.min(8, e.len / 2 - .2); if (hw < 3) continue; const m = clamp(at, hw + .1, e.len - hw - .1);
    for (const k of [-1, 1]) slab(e, m + k * hw - .6, m + k * hw + .6, 0, 12.8, -.1, 1, stone, T.lime);
    rect(e, m - hw + .6, m + hw - .6, .1, 12, .55, dk);
    const n = Math.max(2, Math.floor((hw - .6) / 1.1)), pw = (hw - .6) * 2 / n;
    for (let i = 0; i < n; i++) { const s0 = m - hw + .6 + i * pw; pane(e, s0 + .05, s0 + pw - .05, .15, 3.1, .6); for (const y of [4.9, 8.4]) pane(e, s0 + .05, s0 + pw - .05, y, y + 3.4, .6); }
    slab(e, m - hw, m + hw, 3.25, 3.6, .5, 3.2, frame); slab(e, m - hw, m + hw, 3.6, 4.75, .5, .85, green); slab(e, m - hw, m + hw, 12, 12.8, -.1, 1.05, stone, T.lime);
    gable(e, m, hw * 2, 12.8, 3.2, -6, 1, dk, T.plain, C('#a9c4d4'), T.glass);
    for (const k of [-1, -.33, .33, 1]) { const q = e.P(m + k * (hw - 1), 0, 2.9); cyl(q[0], q[2], .09, .09, 0, 3.3, frame, 8); }
  }
  flats();
  // glazed spine over the mall street, and roof plant
  const bb = bbox(P); for (let x = bb.x0 + 20; x < bb.x1 - 24; x += 8) if (pip(x, -345, b.p) && pip(x + 7, -345, b.p)) { const R = [[x, -348], [x + 7.6, -348], [x + 7.6, -342], [x, -342]]; walls(R, 11.2, 12.6, frame); glass(R.map((q, i) => [q[0], i < 2 ? 12.6 : 13.4, q[1]]), [0, 1, 0], C('#b9d6e6')); }
  for (let i = 0; i < 6; i++) { const x = bb.x0 + 22 + i * 27, z = bb.cz - 30 + (i % 3) * 18; if (pip(x, z, b.p)) box(x - 4, z - 3, x + 4, z + 3, 11.2, 13.4, C('#aeb4b8'), T.metal); }
  // bus shelters along 11th Avenue
  for (const x of [57, 86]) { const z = -266.6; box(x - 2.4, z - .1, x + 2.4, z, .5, 2.4, C('#7f98a8'), T.blue); box(x - 2.6, z - .2, x + 2.6, z + 1.3, 2.5, 2.65, C('#2d3a42')); for (const k of [-2.4, 2.4]) { cyl(x + k, z + 1.1, .05, .05, 0, 2.5, frame, 6); cyl(x + k, z, .05, .05, 0, 2.5, frame, 6); } box(x - 1.8, z + .15, x + 1.8, z + .55, .42, .52, C('#6d4a2c')); cyl(x + 3.2, z + 1.2, .05, .05, 0, 2.9, frame, 6); box(x + 2.95, z + 1.16, x + 3.45, z + 1.24, 2.4, 2.9, C('#1d5fa8')); }
}
// the flats that stand over the east side of the Cornwall Centre: fourteen storeys, place and height read from both aerials (the open map has no outline for them)
function flats() {
  const Q = rectP(167, -374, 187.5, -319), H = 46, y0 = 5, cream = C('#d6caa9'), tan = C('#b9ac94'), dk = C('#3b3e3a');
  for (const e of edges(Q)) { if (Math.abs(e.nx) > .7) { const n = 7, w = e.len / n; lattice(e, 0, e.len, y0, H, 14, w, w - 1.9, 1.75, cream, { d: .3, tint: C('#4f5a55'), back: dk, cut: 2 }); if (!LOW) for (let i = 1; i < n; i += 2) for (let f = 0; f < 14; f++) { const y = y0 + f * (H - y0) / 14; slab(e, i * w + 1, (i + 1) * w - 1, y + .1, y + 1.1, .3, 1.3, C('#75765f'), T.metal, tan, T.plain); } }
    else { rect(e, 0, e.len, y0, H, 0, tan, T.slab); for (let f = 0; f < 14; f++) for (const k of e.nz > 0 ? [.3, .7] : [.8]) pane(e, e.len * k - .7, e.len * k + .7, y0 + 1 + f * (H - y0) / 14, y0 + 2.5 + f * (H - y0) / 14, .05); } }
  ring(Q, H - .2, H + .8, .34, cream, { l: T.slab }); roof(Q, H); mast(171, -345, 183, -331, H, 5, C('#565a64')); mast(173, -324, 178, -321, H, 2.6, C('#9da2a2'));
}
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
// x, z and outward direction of each street door
export const CORNWALL_DOORS = [[72, -270, 0, 1], [142, -328, 1, 0], [165, -452.1, 0, -1]];

// ---------------------------------------------------------------- Conexus Arts Centre: warm cream precast, sloped fly tower, finned base, solid front piers
function conexus(b) {
  const P = pts(b.p), bb = bbox(P), cream = C('#e2d4b4'), creamD = C('#c9ba99'), seam = C('#b3a384'), brown = C('#534236'), bronze = C('#3a3129'), glassDk = C('#4e5862');
  const s = facing(P, 0, -1), frontE = s || edges(P)[0];
  for (const e of edges(P)) {
    const isFront = e === frontE;
    if (isFront) {
      tex(e, 0, e.len, 0, 10.6, -.001, glassDk, T.curtain, 2.8, 4.2);
      if (e.len > 6) bays(e, 5.2, (sc, w) => { slab(e, sc - w / 2 - .55, sc - w / 2 + .55, 0, 10.6, -.2, .75, cream, T.lime); if (!LOW) slab(e, sc - w / 2 - .38, sc - w / 2 + .38, 0, 10.6, .75, .95, creamD); });
      slab(e, 0, e.len, 9.6, 10.6, -.1, .85, cream, T.lime);
    } else {
      rect(e, 0, e.len, 0, 8.8, -.001, brown, T.bare);
      if (e.len > 3) bays(e, LOW ? 2.6 : 1.35, sc => slab(e, sc - .19, sc + .19, 1.4, 8.8, 0, .48, cream, T.lime));
      slab(e, 0, e.len, 0, 1.4, 0, .35, creamD, T.lime);
    }
  }
  ring(P, 8.6, 10.2, .72, cream, { l: T.lime }); roof(P, 10.2);
  const vol = (x0, z0, x1, z1, y0, y1, y2 = y1) => { const R = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], top = [y1, y1, y2, y2]; edges(R).forEach((e, i) => { const j = (i + 1) % 4; poly([[R[i][0], y0, R[i][1]], [R[j][0], y0, R[j][1]], [R[j][0], top[j], R[j][1]], [R[i][0], top[i], R[i][1]]], N(e), cream, T.lime); if (!LOW) { for (let h = y0 + 2.8; h < Math.min(y1, y2) - .3; h += 2.8) rect(e, 0, e.len, h, h + .08, .04, seam); bays(e, 4.0, (sc, w, k) => { if (k) rect(e, sc - w / 2 - .04, sc - w / 2 + .04, y0, Math.min(y1, y2), .05, seam); }); } }); poly(R.map((p, i) => [p[0], top[i], p[1]]), [0, 1, 0], SNOW, T.snow); };
  // stepped auditorium, side stair towers, and sloped fly tower matching The Conexus Arts Centre, Regina, SK.jpg
  vol(bb.cx - 25, bb.z0 + 10, bb.cx + 22, bb.z0 + 40, 10.2, 16.5);
  vol(bb.cx - 26, bb.z0 + 28, bb.cx - 17, bb.z0 + 41, 10.2, 22.8); // front-left square stair block
  vol(bb.cx - 20, bb.z0 + 40.1, bb.cx + 16, bb.z0 + 50, 10.2, 19.5, 25.5); // sloped hall roof rising to fly tower
  vol(bb.cx - 18, bb.z0 + 50.1, bb.cx + 16, bb.z0 + 70, 10.2, 29, 34.5); // main sloped fly tower
  vol(bb.cx - 25, bb.z0 + 70.1, bb.cx + 23, bb.z1 - 6, 10.2, 15.2);
  // louvered dark-brown strip on side of fly tower + pale diamond relief
  for (const x of [-18.06, 16.06]) { const sx = Math.sign(x), X = bb.cx + x, z = bb.z0 + 64; poly([[X + sx * .05, 30.2, z - 1.9], [X + sx * .05, 28.0, z], [X + sx * .05, 30.2, z + 1.9], [X + sx * .05, 32.4, z]], [sx, 0, 0], C('#f0ead8'), T.plain); }
  const flf = edge([bb.cx - 18, bb.z0 + 50.05], [bb.cx + 16, bb.z0 + 50.05]); rect(flf, 2, flf.len - 2, 22, 28.2, -.05, brown);
  const m = frontE.len / 2; slab(frontE, m - 10, m + 10, 3.8, 4.45, -.1, 4.2, cream, T.lime); for (const k of [-8.5, -3.2, 3.2, 8.5]) { const p = frontE.P(m + k, 0, 3.8); cyl(p[0], p[2], .26, .26, 0, 3.8, bronze, 8); }
}

// ---------------------------------------------------------------- generic helpers for office towers
function gridTower(e, y0, y1, fh, bay, wFrac, hFrac, d = .05, tint) { const nf = Math.max(1, Math.round((y1 - y0) / fh)), h = (y1 - y0) / nf; bays(e, bay, (sc, w) => { for (let k = 0; k < nf; k++) pane(e, sc - w * wFrac / 2, sc + w * wFrac / 2, y0 + k * h + h * (1 - hFrac) * .55, y0 + k * h + h * (1 - hFrac) * .55 + h * hFrac, d, tint); }); }

function fcc(b) { // black glass with thin pale lines: a tall slab from the south-west to the north-east corner under a flat blue roof, four steps down to the south-east corner
  const P = pts(b.p), bb = bbox(P), dk = C('#1d242b'), tint = C('#4a5963'), span = C('#2a333b'), bar = C('#56626a'), blue = C('#1f5f9e'), H = 58, fh = 3.9, hw = Math.min(bb.w, bb.d) / 2 - .2;
  // v runs to the south-east corner; what lies between two lines across it, inside the square of the plan
  const cut = (v0, v1) => { const o = [], sq = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(q => [q[0] * hw, q[1] * hw]); let Q = sq; for (const [k, lim] of [[1, v1], [-1, -v0]]) { const n = []; Q.forEach((p, i) => { const r = Q[(i + 1) % Q.length], f = q => (q[0] + q[1]) * k - lim * 2, a = f(p), c = f(r); if (a <= 0) n.push(p); if (a * c < 0) { const t = a / (a - c); n.push([p[0] + (r[0] - p[0]) * t, p[1] + (r[1] - p[1]) * t]); } }); Q = n; } for (const q of Q) o.push([bb.cx + q[0], bb.cz + q[1]]); return pts(o.flat()); };
  const tier = (v0, v1, top) => { const Q = clean(cut(v0 * hw, v1 * hw)), y0 = 6; for (const e of edges(Q)) { rect(e, 0, e.len, 0, y0, 0, dk); pane(e, .1, e.len - .1, .3, y0 - .8, .05, C('#7e8c94')); curtain(e, 0, e.len, y0, top, 1.6, fh, { tint, span, bar, sh: .3, bars: .015 }); } ring(Q, top - .2, top + .5, .08, bar, { l: T.metal }); return Q; };
  roof(tier(-1, -.3, 40), 40.3); roof(tier(.55, 1, 34), 34.3); roof(tier(.35, .56, 43), 43.3); roof(tier(.15, .36, 50), 50.3); g.flat(flatP(tier(-.35, .16, H)), H + .3, blue, T.metal);
}
// BMO building: a tan frame, blank with slots at the top, round green black glass
function bmo(b) {
  const F = pts(b.p), P = offset(F, -1.3), H = 41.4, tan = C('#c69a6c'), tint = C('#7f97a3'), dk = C('#232a2c'), silver = C('#8d979d'), span = C('#465a58'), bar = C('#2c3336'), B = 9.6;
  // the lowest storeys, as in the photograph down the mall: open arcade, a band of brick, a band of glass
  for (const e of edges(F)) { rect(e, 0, e.len, 0, 4.2, -1.5, C('#5d4231'), T.bare); bays(e, 5.2, (sc, w, i) => { pane(e, sc - 1.6, sc + 1.6, .4, 3.7, -1.44); slab(e, sc - w / 2 + (i ? -.35 : 0), sc - w / 2 + (i ? .35 : .7), 0, 4.2, -1.5, -.05, tan, T.bare); }, .1); slab(e, e.len - .7, e.len, 0, 4.2, -1.5, -.05, tan, T.bare); rect(e, 0, e.len, 4.2, 5.8, 0, tan, T.bare); curtain(e, 0, e.len, 5.8, B, 1.5, 1.9, { tint, span, bar, sh: 0, bars: .04 }); }
  soffit(F, 4.2, C('#4a3a2f')); ring(F, B - .1, B + .35, .06, silver); roof(F, B + .3);
  for (const e of edges(P)) { rect(e, 0, e.len, B, H - 6, 0, dk); if (e.len < 9) { slab(e, 0, e.len, B, H, 0, .3, tan, T.slab); continue; }
    curtain(e, 1.8, e.len - 1.8, B, H - 6, 1.6, 3.8, { tint: C('#6f8a86'), span, bar: C('#9aa5a3'), sh: .3, bars: .02 }); for (const q of [0, e.len * .3, e.len * .7 - 1, e.len - 1.8]) slab(e, q, q + (q === 0 || q === e.len - 1.8 ? 1.8 : 1), B, H - 6, 0, .7, tan, T.slab);
    slab(e, 0, e.len, H - 6, H, 0, .8, tan, T.slab); for (let i = 0; i < 11; i++) { const q = e.len * .5 + (i - 5) * 1.3; rect(e, q - .25, q + .25, H - 4.4, H - 1.4, .82, C('#3b2f24')); } }
  roof(P, H - .2); const bb = bbox(P); box(bb.cx - 5, bb.cz - 4, bb.cx + 5, bb.cz + 4, H - .2, H + 4, C('#b9bdba'), T.metal);
  // the glass bridge over 11th Avenue to the Cornwall Centre
  const Q = rectP(84.5, -269.8, 91.2, -250.6); for (const e of edges(Q)) if (Math.abs(e.nx) > .7) { rect(e, 0, e.len, 5, B, -.1, dk); curtain(e, 0, e.len, 6.2, B - .2, 1.5, 3.2, { tint, span, bar, sh: 0, bars: .04 }); slab(e, 0, e.len, 5, 6.2, -.2, .22, silver, T.metal); slab(e, 0, e.len, B - .2, B + .6, -.2, .22, silver, T.metal); } soffit(Q, 5, C('#3c4043')); roof(Q, B + .5);
}
// Agriculture Place, 1820 Hamilton Street: dark glass in bands, low at the south, a tower with a tilted lid, then two steps down towards FCC Tower
function agriculture(b) {
  const P = pts(b.p), bb = bbox(P), dk = C('#1c2328'), bar = C('#525d64'), grey = C('#8f979b'), x0 = bb.x0 + 4, x1 = bb.x1 - 2;
  const part = (X0, z0, X1, z1, top, tint, lid) => { const c = 2.5, Q = [[X0, z0], [X1 - c, z0], [X1, z0 + c], [X1, z1 - c], [X1 - c, z1], [X0, z1]]; for (const e of edges(Q)) { rect(e, 0, e.len, 0, 4, 0, dk); pane(e, .1, e.len - .1, .3, 3.7, .05); curtain(e, 0, e.len, 4, top, 1.6, 3.8, { tint, span: C('#29323a'), bar, sh: .4, bars: .015 }); }
    if (!lid) { ring(Q, top - .2, top + .6, .1, C('#4d555a'), { l: T.metal }); return roof(Q, top + .3); }
    const h = q => [q[0], top + (q[0] - X0) / (X1 - X0) * -4 + 5, q[1]]; for (let i = 0; i < Q.length; i++) { const a = Q[i], d = Q[(i + 1) % Q.length], e = edge(a, d); poly([[a[0], top, a[1]], [d[0], top, d[1]], h(d), h(a)], N(e), dk, T.metal); } poly(Q.map(h), [.1, 1, 0], SNOW, T.snow); };
  const glassy = C('#4c5a64'), olive = C('#75735a'); part(x0, bb.z1 - 17, x1 - 3, bb.z1, 24, glassy); part(x0, bb.z1 - 40, x1, bb.z1 - 17, 37, glassy, 1); part(x0, bb.z1 - 58, x1, bb.z1 - 40, 33, olive); part(x0, bb.z0, x1, bb.z1 - 58, 29, glassy);
}

// Delta: warm grey-taupe concrete bands and narrow ribbon windows, 24 floors, deep blue glass cut corner, ribbed convention centre podium
function delta(b) {
  const P = pts(b.p), bb = bbox(P), H = b.h - 5, conc = C('#a89e90'), concD = C('#8a8072'), dk = C('#272b30'), tint = C('#4c5968'), blue = mirror(.24, .42, .68), metal = C('#8f969a');
  const f = facing(P, 0, -1), m = f.len / 2;
  for (const e of edges(P)) {
    // recessed glass storefront behind round columns + wide concrete fascia + vertical ribbed upper band
    rect(e, 0, e.len, 0, 9.2, 0, dk);
    bays(e, 5.2, (sc, w) => { pane(e, sc - w / 2 + .1, sc + w / 2 - .1, .2, 4.6, .06, tint); slab(e, sc - w / 2 - .24, sc - w / 2 + .24, 0, 4.8, 0, .38, conc, T.slab); });
    slab(e, -.25, e.len + .25, 4.8, 8.6, 0, .62, conc, T.slab);
    slab(e, -.2, e.len + .2, 8.6, 9.2, 0, .72, concD, T.slab);
    if (!LOW) for (let q = .25; q < e.len; q += .55) rect(e, q, q + .18, 4.95, 5.95, .64, concD);
  }
  roof(P, 9.21);
  // sloped metal clerestory roof on convention centre side beside the tower
  { const cx0 = bb.x0 + 2, cx1 = bb.x1 - 12, cz0 = bb.z0 + 1, cz1 = bb.z0 + 14; const cw = edge([cx0, cz0], [cx1, cz0]); poly([[cx0, 9.22, cz0], [cx1, 9.22, cz0], [cx1, 12.2, cz1], [cx0, 12.2, cz1]], [0, 1, -.6], metal, T.metal); rect(cw, 0, cw.len, 9.22, 10.6, -13, conc, T.slab); }
  const x0 = bb.x0 + 8, z0 = bb.z0 + 6, x1 = bb.x1 - 6, z1 = bb.z1 - 8, k = 5, R = [[x0 + k, z0], [x1 - k, z0], [x1, z0 + k], [x1, z1 - k], [x1 - k, z1], [x0 + k, z1], [x0, z1 - k], [x0, z0 + k]], fl = 23, y0 = 9.2, fh = (H - 1.6 - y0) / fl;
  for (const e of edges(R)) {
    if (Math.abs(e.nx * e.nz) > .2) { rect(e, 0, e.len, y0, H, 0, conc, T.slab); const m2 = .9; for (let q = 0; q < fl * 2; q++) for (const [a, c] of [[m2, e.len / 2 - .1], [e.len / 2 + .1, e.len - m2]]) pane(e, a, c, y0 + .2 + q * fh / 2, y0 + .12 + (q + 1) * fh / 2, .06, blue); rect(e, m2 - .08, e.len - m2 + .08, y0, H - 1.5, .035, dk); continue; }
    rect(e, 0, e.len, y0, H, 0, dk);
    for (const s of [0, e.len - 1.1]) slab(e, s, s + 1.1, y0, H, 0, .3, conc, T.slab);
    for (let q = 0; q <= fl; q++) slab(e, 1.1, e.len - 1.1, y0 + q * fh - (q ? .72 : 0), q === fl ? H : y0 + q * fh + 1.02, 0, .25, conc, T.slab, conc, T.slab);
    const n = Math.max(2, Math.round((e.len - 2.2) / 4.2)), w = (e.len - 2.2) / n;
    for (let q = 0; q < fl; q++) for (let i = 0; i < n; i++) { const a = 1.1 + i * w; pane(e, a + .05, a + w * .32, y0 + q * fh + 1.02, y0 + (q + 1) * fh - .72, .05, tint); pane(e, a + w * .35, a + w - .12, y0 + q * fh + 1.02, y0 + (q + 1) * fh - .72, .05, tint); }
  }
  // crown leans inwards with concrete ribs at each corner
  { const I = offset(R, -4.5); for (let i = 0; i < R.length; i++) { const j = (i + 1) % R.length, e = edge(R[i], R[j]), n = [e.nx, .9, e.nz]; poly([[R[i][0], H, R[i][1]], [R[j][0], H, R[j][1]], [I[j][0], H + 5, I[j][1]], [I[i][0], H + 5, I[i][1]]], n, metal, T.metal); strip([R[i][0], H, R[i][1]], [I[i][0], H + 5, I[i][1]], 1.1, n, conc); } roof(I, H + 5); box(bb.cx - 5, bb.cz - 4, bb.cx + 5, bb.cz + 4, H + 5, H + 6.4, concD, T.metal); }
  slab(f, m - 7, m + 7, 4.2, 4.85, .3, 3.8, dk);
}

function avord(b) { // 13 storeys of narrow windows over an open floor and a car park above shops, counted in A and in Regina Avord Tower.jpg
  const P = pts(b.p), bb = bbox(P), H = b.h, white = C('#ebeae5'), shade = C('#cfcdc6'), dk = C('#26282a'), brown = C('#4a3f3a'), y0 = 9.2, t0 = 10.4, fh = (H - .5 - t0) / 13;
  for (const e of edges(P)) { rect(e, 0, e.len, 0, y0, 0, white, T.slab); pane(e, .8, e.len - .8, .4, 3.3, .05); bays(e, 5, (sc, w) => slab(e, sc - w / 2 - .12, sc - w / 2 + .12, 0, 3.4, 0, .25, shade)); slab(e, -.15, e.len + .15, 3.4, 3.8, 0, .35, white);
    for (const y of [4.5, 6.8]) if (e.len > 12) { rect(e, 1.5, e.len * .64, y, y + 1.15, .05, dk); for (let q = 1.5 + 6; q < e.len * .64 - 2; q += 6) rect(e, q - .2, q + .2, y, y + 1.15, .08, white); } }
  ring(P, y0 - .5, y0 + .5, .12, white); roof(P, y0 + .5);
  const R = rectP(bb.x0 + 6.5, bb.z0 + 5.5, bb.x1 - 6.5, bb.z1 - 5.5), I = offset(R, -2.6);
  walls(I, y0 + .5, t0, dk); for (const [x, z] of R) box(x - .5 - Math.sign(x - bb.cx) * .6, z - .5 - Math.sign(z - bb.cz) * .6, x + .5 - Math.sign(x - bb.cx) * .6, z + .5 - Math.sign(z - bb.cz) * .6, y0 + .5, t0, white); soffit(R, t0, shade);
  for (const e of edges(R)) {
    rect(e, 0, e.len, t0, H, 0, white, T.slab); const n = Math.round((e.len - 1) / 1.55), w = (e.len - 1) / n;
    for (let k = 0; k < 13; k++) { const y = t0 + k * fh + fh * .24; for (let i = 0; i < n; i++) pane(e, .5 + (i + .22) * w, .5 + (i + .78) * w, y, y + fh * .56, .03); }
    for (let i = 0; i <= n; i++) slab(e, .5 + i * w - .11, .5 + i * w + .11, t0, H - .5, 0, .16, white);
  }
  ring(R, H - .5, H + .3, .2, white); roof(R, H + .1, brown, T.plain); box(bb.cx - 9, bb.cz - 6, bb.cx + 5, bb.cz + 6, H + .1, H + 3.2, white, T.slab, brown, T.plain); box(bb.cx - 5, bb.cz - 3, bb.cx + 1, bb.cz + 3, H + 3.2, H + 5.4, white, T.slab, brown, T.plain);
}

function knox(b) {
  const P = pts(b.p), bb = bbox(P), brick = C('#9a4a36'), brickD = C('#7f3a2a'), trim = C('#d8cbae'), slate = C('#59565a'), wood = C('#3c281a');
  for (const e of edges(P)) {
    if (e.len < .05) continue;
    rect(e, 0, e.len, 0, 11, 0, brick, T.bare);
    for (const y of [2.6, 9.2]) rect(e, 0, e.len, y, y + .35, .05, trim);
    if (e.len > 6) bays(e, 5, sc => { win(e, sc, 1.2, .8, 1.4, trim); archWin(e, sc, 2, 3.8, 7.2, trim, .08, 7); rect(e, sc - .05, sc + .05, 3.8, 8.1, .17, trim); });
    slab(e, 0, .6, 0, 10, 0, .35, brickD, T.bare); slab(e, e.len - .6, e.len, 0, 10, 0, .35, brickD, T.bare);
  }
  ring(P, 10.6, 11.3, .3, trim); roof(P, 11.3); parapet(P, 11.3, 12.2, brick, T.bare);
  // cross gabled roofs with the great round-headed windows
  const nave = rectP(bb.x0 + 16, bb.z0 + 6, bb.x1 - 9, bb.z1 - 9);
  walls(nave, 11.3, 14, brick, T.bare); ring(nave, 13.6, 14.1, .25, trim);
  const E = edges(nave);
  for (const e of E) if (e.len < 24) { gable(e, e.len / 2, e.len + .6, 14.1, 5.2, -(bb.w - 25) / 2 - .5, .2, brick, T.bare); roundel(e, e.len / 2, 15.8, 1.1, trim); }
  for (const e of [facing(P, 0, -1), facing(P, 0, 1), facing(P, 1, 0)]) { if (e.len < 9) continue; const m = e.len / 2; slab(e, m - 4.5, m + 4.5, 0, 12.8, -.1, .5, brick, T.bare); gable(e, m, 10, 12.8, 3.6, -3, .55, brick, T.bare); strip(e.P(m - 5, 12.9, .58), e.P(m, 16.4, .58), .4, N(e), trim); strip(e.P(m + 5, 12.9, .58), e.P(m, 16.4, .58), .4, N(e), trim); archWin(e, m, 5.2, 4.2, 8.4, trim, .56, 12); for (const k of [-1.3, 0, 1.3]) rect(e, m + k - .09, m + k + .09, 4.2, 10.4, .66, trim); rect(e, m - 2.6, m + 2.6, 8.3, 8.5, .66, trim); poly(archPts(e, m, 2.6, 0, 2.4, .56), N(e), trim, T.plain); poly(archPts(e, m, 1.9, 0, 2.3, .62), N(e), wood, T.plain); }
  // square crenellated bell tower
  const x = bb.x1 - 4.2, z = bb.z1 - 4.2 - 7, r = 4.1, sq = k => rectP(x - k, z - k, x + k, z + k);
  walls(sq(r), 0, 26, brick, T.bare); for (const y of [12, 17.5, 23.6]) ring(sq(r), y, y + .5, .25, trim);
  for (const e of edges(sq(r))) { for (const s of [0, e.len - .9]) slab(e, s, s + .9, 0, 25, 0, .3, brickD, T.bare); for (const s of [-1.3, 0, 1.3]) { rect(e, r + s - .5, r + s + .5, 18.6, 22.8, .06, trim); rect(e, r + s - .3, r + s + .3, 18.8, 22.6, .11, C('#2a2422')); } win(e, r, .9, 13.4, 2.6, trim); }
  ring(sq(r), 25.4, 26.3, .5, trim); roof(sq(r), 26.32);
  for (const e of edges(sq(r + .2))) for (let s = 0; s < e.len - 1; s += (e.len - 1.3) / 4) slab(e, s, s + 1.3, 26.3, 27.8, -.6, 0, brick, T.bare);
}

function darke(b) {
  const P = pts(b.p), S = clean(P, 1), bb = bbox(P), brick = C('#a85b42'), trim = C('#ddd0b4'), slate = C('#5d5a5c'), wood = C('#432c1c');
  for (const e of edges(P)) { rect(e, 0, e.len, 0, 8, 0, brick, T.bare); if (e.len > 3.4) bays(e, 3.6, (sc, w) => { win(e, sc, 1.3, .7, 1.2, trim); archWin(e, sc, 1.5, 3.2, 5.8, trim, .05, 6); slab(e, sc - w / 2 - .25, sc - w / 2 + .25, 0, 6.6, 0, .35, brick, T.bare); }); }
  ring(S, 0, .6, .12, trim); ring(S, 7.4, 8.1, .3, trim); roof(P, 8.1);
  const R = rectP(-9.6, bb.z0 + 9, 5.8, bb.z1 - 10);
  walls(R, 8.1, 10.5, brick, T.bare);
  for (const e of edges(R)) if (e.len < 20) { gable(e, e.len / 2, e.len + .8, 10.5, 4.8, -(R[2][1] - R[0][1]) / 2 - .05, .3, brick, T.bare, SNOW, T.snow); roundel(e, e.len / 2, 12.2, 1, trim); }
  const f = facing(S, 0, -1), m = f.len / 2; slab(f, m - 4, m + 4, 0, 9.6, -.1, .6, brick, T.bare); gable(f, m, 8.8, 9.6, 3, -2.5, .65, brick, T.bare); poly(archPts(f, m, 4, 0, 3, .66, 10), N(f), trim, T.plain); poly(archPts(f, m, 3, 0, 2.9, .72, 10), N(f), wood, T.plain); rect(f, m - .05, m + .05, 0, 4.3, .77, trim); for (const k of [-1.6, 0, 1.6]) archWin(f, m + k, 1, 5.4, 7.6, trim, .66, 5);
}

function college(b) {
  const P = pts(b.p), bb = bbox(P), brick = C('#7d4133'), brickD = C('#633226'), trim = C('#d6cfbc'), trimD = C('#b8b09c'), dk = C('#2d221c');
  for (const e of edges(P)) {
    rect(e, 0, e.len, 0, 3.5, 0, brickD, T.bare); rect(e, 0, e.len, 3.5, 13.0, 0, brick, T.bare);
    if (e.len > 3) bays(e, 3.6, (sc, w, i) => {
      const tr = LOW && e.nz > .5 ? null : trim;
      win(e, sc, 1.5, .95, 1.75, tr);
      // tall stacked collegiate Gothic window bays (2nd + 3rd floor joined by pale stone mullions)
      win(e, sc, 1.55, 4.35, 2.25, tr);
      if (!LOW) { rect(e, sc - .035, sc + .035, 4.35, 6.6, .13, trim); slab(e, sc - .88, sc + .88, 6.62, 7.25, 0, .14, trimD); }
      win(e, sc, 1.55, 7.35, 2.2, tr);
      if (!LOW) rect(e, sc - .035, sc + .035, 7.35, 9.55, .13, trim);
      archWin(e, sc, 1.5, 10.35, 11.45, tr, .05, 5);
      if (i % 2 === 0) slab(e, sc - w / 2 - .28, sc - w / 2 + .28, 3.5, 12.6, 0, .28, brickD, T.bare);
    });
  }
  ring(P, 0, .75, .14, trim, { soffit: false, l: T.lime });
  ring(P, 3.3, 3.85, .28, trim, { soffit: false, l: T.lime }); ring(P, 12.6, 13.4, .52, trim, { l: T.lime }); roof(P, 13.4); parapet(P, 13.4, 14.35, brick, T.bare);
  const f = facing(P, 0, -1), m = f.len / 2;
  // projecting central entrance pavilion: stone Gothic arch + stacked limestone mullioned bay windows + small stepped gable
  slab(f, m - 4.8, m + 4.8, 0, 15.6, -.1, .82, brick, T.bare); gable(f, m, 10.4, 15.6, 2.2, -2.5, .86, brick, T.bare); slab(f, m - 5.1, m + 5.1, 15.2, 15.7, .1, 1.12, trim, T.lime);
  slab(f, m - 2.35, m + 2.35, 5.2, 13.4, .82, 1.48, trim, T.lime);
  for (const [y, h] of [[5.6, 2.1], [8.1, 2.1], [10.6, 2.1]]) { win(f, m, 3.4, y, h, trim, 1.46); if (!LOW) for (const q of [-.9, 0, .9]) rect(f, m + q - .04, m + q + .04, y, y + h, 1.56, trim); }
  for (const k of [-3.3, 3.3]) { win(f, m + k, 1.45, 4.35, 2.2, trim, .84); win(f, m + k, 1.45, 7.35, 2.2, trim, .84); archWin(f, m + k, 1.35, 10.45, 11.95, trim, .84, 5); }
  poly(archPts(f, m, 4.5, 0, 3.1, .86, 10), N(f), trim, T.lime); poly(archPts(f, m, 3.05, 0, 3.0, .92, 10), N(f), dk, T.plain); slab(f, m - 3.0, m + 3.0, 4.95, 5.45, .8, 1.85, trim, T.lime);
  // projecting limestone oriel bay window on the left wing (distinctive in Regina College Building.JPG)
  if (f.len > 30) { const ox = Math.max(7, m * .46); slab(f, ox - 2.0, ox + 2.0, 3.2, 8.2, 0, 1.5, trim, T.lime); slab(f, ox - 2.18, ox + 2.18, 8.2, 8.7, 0, 1.68, trimD, T.lime); win(f, ox, 2.8, 4.1, 3.1, trim, 1.48); if (!LOW) for (const q of [-.75, .75]) rect(f, ox + q - .04, ox + q + .04, 4.1, 7.2, 1.58, trim); }
  hip(bb.x0 + 4, bb.z0 + 3, bb.x1 - 4, bb.z1 - 7, 13.45, 3.6);
  const tx = bb.cx - 9, tz = bb.z0 + 5, sq = k => rectP(tx - k, tz - k, tx + k, tz + k);
  walls(sq(4.2), 13.4, 23, brick, T.bare); ring(sq(4.2), 18.6, 19.1, .28, trim, { l: T.lime }); ring(sq(4.2), 22.4, 23.3, .42, trim, { l: T.lime }); roof(sq(4.2), 23.32);
  for (const e of edges(sq(4.2))) { for (const s of [0, e.len - .9]) slab(e, s, s + .9, 13.4, 24, 0, .3, brickD, T.bare); for (const k of [-1.2, 0, 1.2]) win(e, 4.2 + k, .8, 19.7, 2, trim); win(e, 4.2, 2.4, 15.4, 2.2, trim); }
  for (const e of edges(sq(4.4))) for (let s = 0; s < e.len - 1; s += (e.len - 1.3) / 4) slab(e, s, s + 1.3, 23.3, 24.7, -.6, 0, brick, T.bare);
}

function library(b) {
  // 1962: dark brown stone, a thin flat roof standing out on all sides, two storeys of windows between piers towards Lorne Street, a tall glass hall beside the solid granite block at the corner of 12th Avenue, a pierced screen along the avenue
  const P = pts(b.p), bb = bbox(P), H = 9.6, stone = C('#5b4e46'), pier = C('#453c37'), span = C('#807a73'), gran = C('#3b3330'), slabC = C('#a09a8f'), dk = C('#25282a');
  for (const e of edges(P)) { rect(e, 0, e.len, 0, H, 0, stone, T.slab); if (e.len < 9) continue;
    const at = (s0, s1) => { const n = Math.max(1, Math.round((s1 - s0) / 4.4)), w = (s1 - s0) / n; for (let i = 0; i < n; i++) { const q = s0 + i * w; for (const y of [1.1, 5.3]) { rect(e, q + .3, q + w - .3, y + 1.9, y + 3.6, .06, span, T.slab); for (let k = 0; k < 3; k++) pane(e, q + .3 + k * (w - .6) / 3 + .04, q + .3 + (k + 1) * (w - .6) / 3 - .04, y, y + 1.85, .06); } slab(e, q - .3, q + .3, 0, H - .5, 0, .5, pier, T.slab); } };
    if (e.nx > .7) { // Lorne Street, s runs north to south
      at(e.len * .42, e.len); rect(e, 9, e.len * .42, .2, H - .6, .05, dk); curtain(e, 9, e.len * .42, .2, H - .8, 1.5, 4.4, { tint: C('#59656a'), span: C('#30383b'), bar: C('#1c1f20'), sh: .1 }); slab(e, 10, e.len * .4, 3, 3.3, .1, 2.2, slabC); }
    else if (e.nz < -.7) { const n = Math.round((e.len - 9) / 1.1); rect(e, 0, e.len - 9, 1, H - .8, .05, dk); for (let i = 0; i <= n; i++) slab(e, (e.len - 9) * i / n - .12, (e.len - 9) * i / n + .12, 1, H - .8, .05, .5, C('#59615f'), T.metal); if (!LOW) for (let y = 1; y < H; y += 1.1) rect(e, 0, e.len - 9, y, y + .16, .35, C('#59615f'), T.metal); }
    else at(0, e.len); }
  const Q = rectP(bb.x1 - 9, bb.z0 - 1.6, bb.x1 + 1.6, bb.z0 + 9); walls(Q, 0, 8, gran, T.slab); roof(Q, 8); { const e = facing(Q, 1, 0), n = 18; poly(Array.from({ length: n }, (_, i) => e.P(e.len / 2 + Math.cos(i / n * 6.28319) * 1.1, 4.6 + Math.sin(i / n * 6.28319) * 1.1, .06)), N(e), C('#6a5c50'), T.plain); }
  const O = offset(P, 1.7); for (const e of edges(O)) rect(e, 0, e.len, H, H + .5, 0, slabC); soffit(O, H, C('#7d766c')); roof(O, H + .5); mast(bb.cx - 12, bb.cz - 6, bb.cx + 8, bb.cz + 6, H + .5, 2.6, C('#b3b8b9'));
}
// Saskatchewan Government Telephones, 2340 Albert Street, 1924: red brown brick on a high stone base, seven bays, a stone doorway under a stepped parapet
function telephone(b) {
  const P = pts(b.p), brick = C('#8b5540'), stone = C('#c2b294'), H = 12.4;
  for (const e of edges(P)) { rect(e, 0, e.len, 0, 2.6, .12, stone, T.slab); rect(e, 0, e.len, 2.6, H, 0, brick, T.bare); if (e.len < 8) continue; const front = e.nx > .7 && e.len > 25, n = front ? 7 : Math.max(2, Math.round(e.len / 4.2)), w = e.len / n;
    for (let i = 0; i < n; i++) { const c = (i + .5) * w; if (front && i === 3) continue; pane(e, c - .85, c + .85, .5, 2.1, .16, C('#77736a')); slab(e, i * w - .35, i * w + .35, 2.6, 9.8, 0, .14, brick, T.bare); if (i % 2 === 0 && front) slab(e, i * w - .3, i * w + .3, 10, 10.5, 0, .2, stone);
      for (const y of [3.4, 7]) { slab(e, c - 1, c + 1, y - .18, y, 0, .16, stone); pane(e, c - .85, c + .85, y, y + 2.2, .04); if (!LOW) { for (const k of [-.28, .28]) rect(e, c + k - .03, c + k + .03, y, y + 2.2, .07, C('#d9d6cb')); for (const k of [.55, 1.1, 1.65]) rect(e, c - .85, c + .85, y + k - .03, y + k + .03, .07, C('#d9d6cb')); } } }
    if (front) { const m = e.len / 2; for (const k of [-1, 1]) slab(e, m + k * 1.75 - .55, m + k * 1.75 + .55, 0, 10, 0, .3, stone, T.slab); rect(e, m - 1.2, m + 1.2, 1, 10, .1, stone, T.slab); pane(e, m - 1, m + 1, 1.3, 4.2, .16); slab(e, m - 2.3, m + 2.3, 4.6, 5, 0, .6, stone); pane(e, m - .95, m + .95, 6.6, 9.4, .16); slab(e, m - 3.2, m + 3.2, H - .2, H + 1.2, -.5, .25, brick, T.bare); slab(e, m - 1, m + 1, H + .1, H + .8, .2, .32, stone); slab(e, m - 2.2, m + 2.2, H + 1.2, H + 1.7, -.5, .3, stone); for (let k = 0; k < 4; k++) slab(e, m - 1.7, m + 1.7, 0, 1.2 - k * .3, 0, .6 + k * .4, stone, T.slab, stone, T.slab); } }
  ring(P, 9.8, 10.1, .16, stone); ring(P, 10.7, 11.1, .5, stone); parapet(P, 11.1, H, brick, T.bare); ring(P, H - .15, H + .1, .12, stone); roof(P, 11.4);
}
// Cooper Place, 2350 Albert Street, 1963, eleven storeys: ribbed grey panels and ribbons of blue glass between close dark ribs, on a pale metal ground floor
function cooper(b) {
  const P = pts(b.p), bb = bbox(P), rib = C('#33373b'), panel = C('#77736b'), pale = C('#a9b0b5'), H = 40, y0 = 5.6, Q = rectP(-498, bb.z0, bb.x1, bb.z1), n = 10, h = (H - y0) / n;
  for (const e of edges(P)) { rect(e, 0, e.len, 0, 4.6, 0, pale, T.metal); bays(e, 8, (sc, w) => pane(e, sc - w / 2 + .5, sc + w / 2 - .5, .6, 2.8, .06)); } roof(P, 4.6);
  for (const e of edges(Q)) { rect(e, 0, e.len, 4.4, y0, .3, pale, T.metal); const wide = Math.abs(e.nx) > .7, m = Math.round(e.len / (wide ? 6.8 : 7.2)) * 7, w = e.len / m;
    for (let f = 0; f < n; f++) { const y = y0 + f * h; rect(e, 0, e.len, y, y + 1.75, .1, panel, T.slab); for (let i = 0; i < m; i++) pane(e, i * w, (i + 1) * w, y + 1.75, y + h, .06, C('#5f7f9d')); }
    for (let i = 0; i <= m; i++) { const q = e.len * i / m, d = i % 7 ? .07 : .3; slab(e, Math.max(0, q - d), Math.min(e.len, q + d), y0, H + .3, 0, i % 7 ? .3 : .42, rib, T.metal, rib, T.metal); } slab(e, 0, e.len, H - .3, H + .5, 0, .42, rib, T.metal); }
  roof(Q, H); mast(bb.cx - 9, bb.cz - 5, bb.cx + 6, bb.cz + 6, H, 4, rib);
}

// SaskTel head office, 2121 Saskatchewan Drive: 13 storeys of blue glass (the map has the footprint but not the height).
function sasktelHQ(b) {
  const F = clean(pts(b.p), 2.5), FH = 3.9, H = 13 * FH, frame = C('#b9c6d2'), band = C('#dfe7ee'), navy = C('#1d2f55'), dk = C('#39434c'), stone = C('#c9c7c0'), white = C('#f1f3f5'), blind = C('#d9d6cc');
  // stepped corners, following the footprint
  const P = []; F.forEach((v, i) => { const a = F[(i + F.length - 1) % F.length], c = F[(i + 1) % F.length], u = q => { const l = Math.hypot(q[0] - v[0], q[1] - v[1]) || 1, k = Math.min(2.6, l * .25) / l; return [v[0] + (q[0] - v[0]) * k, v[1] + (q[1] - v[1]) * k]; }; const p = u(a), q = u(c); P.push(p, [p[0] + q[0] - v[0], p[1] + q[1] - v[1]], q); });
  const cream = C('#ddd3bb'), gold = mirror(1, .56, .2).map((v, i) => i < 3 ? v * .85 : v), goldD = mirror(1, .5, .17).map((v, i) => i < 3 ? v * .6 : v), bronze = C('#4a3317');
  for (const e of edges(P)) {
    if (e.len < 4) { plain(e, 0, e.len, 2 * FH, H, cream); continue; }
    if (Math.abs(e.nx) > .7) { plain(e, 0, e.len, 2 * FH, H, cream); for (const k of [.2, .4, .6, .8]) for (let f = 2; f < 13; f++) pane(e, e.len * k - .35, e.len * k + .35, f * FH + .9, f * FH + 3, .37, C('#4b4438')); continue; }
    const n = Math.max(1, Math.round(e.len / 2)), w = e.len / n;
    for (let f = 2; f < 13; f++) { const y = f * FH; glass([e.P(0, y, .05), e.P(e.len, y, .05), e.P(e.len, y + 1.2, .05), e.P(0, y + 1.2, .05)], N(e), goldD); for (let i = 0; i < n; i++) pane(e, i * w + .03, (i + 1) * w - .03, y + 1.2, y + FH, .05, gold); rect(e, 0, e.len, y - .03, y + .03, .08, C('#8a5a26')); }
    for (let i = 0; i <= n; i += 4) slab(e, Math.max(0, i * w - .08), Math.min(e.len, i * w + .08), 2 * FH, H, .05, .2, C('#7a4f22'), T.metal);
  }
  // two-storey glazed lobby, set back behind columns
  const I = offset(F, -1.6);
  for (const e of edges(I)) { rect(e, 0, e.len, 0, 2 * FH, 0, dk); const n = Math.max(1, Math.round(e.len / 3)), w = e.len / n; for (let i = 0; i < n; i++) for (const [y0, y1] of [[.25, 3.7], [3.95, 7.5]]) pane(e, i * w + .06, (i + 1) * w - .06, y0, y1, .05, C('#bfd8ee')); }
  for (const e of edges(offset(F, -.45))) { const n = Math.max(1, Math.round(e.len / 8)); for (let i = 0; i <= n; i++) { const q = e.P(e.len * i / n, 0, 0); cyl(q[0], q[2], .34, .34, 0, 2 * FH, stone, 10); } }
  soffit_(P, 2 * FH, stone); ring(P, 2 * FH - .5, 2 * FH + .1, .35, band);
  ring(P, H - .2, H + 1.4, .3, navy); roof(P, H + 1.2);
  const R = offset(F, -6); walls(R, H + 1.2, H + 5.4, C('#8f979e'), T.metal); roof(R, H + 5.4); for (let y = H + 1.9; y < H + 5; y += .7) ring(R, y, y + .12, .08, dk, { soffit: false });
  const bb = bbox(R);
  for (const [x, z, h] of [[bb.cx - 9, bb.cz, 12], [bb.cx + 8, bb.cz + 3, 8], [bb.cx + 12, bb.cz - 5, 6]]) { cyl(x, z, .16, .05, H + 5.4, H + 5.4 + h, C('#c6ccd1'), 6); for (const y of [h * .55, h * .8]) box(x - .7, z - .06, x + .7, z + .06, H + 5.4 + y, H + 5.5 + y, white); cyl(x, z, .09, .09, H + 5.4 + h, H + 5.7 + h, C('#d22f24'), 6); }
  for (const [x, z, a] of [[bb.cx - 2, bb.cz + 4, 1.2], [bb.cx + 2, bb.cz - 6, -1.9], [bb.cx - 13, bb.cz + 5, 2.6]]) { cyl(x, z, .09, .09, H + 5.4, H + 6.4, dk, 6); const nx = Math.sin(a), nz = Math.cos(a), disc_ = Array.from({ length: 12 }, (_, i) => { const t = i / 12 * 6.28319; return [x + nz * Math.cos(t) * 1.1, H + 7 + Math.sin(t) * 1.1, z - nx * Math.cos(t) * 1.1]; }); poly(disc_, [nx, 0, nz], white, T.plain); poly(disc_.map(q => [q[0] - nx * .06, q[1], q[2] - nz * .06]), [-nx, 0, -nz], stone, T.plain); }
  // Saskatchewan Drive front: canopy, revolving door, paved forecourt, planters, flags and bike racks
  const f = facing(F, 0, -1), m = f.len / 2, at = (s, d) => { const q = f.P(s, 0, d); return [q[0], q[2]]; };
  slab(f, m - 7, m + 7, 3.7, 4.05, -1.6, 3.4, navy, T.plain, white, T.plain); for (const k of [-6.4, 6.4]) { const q = at(m + k, 3); cyl(q[0], q[1], .13, .13, 0, 3.7, band, 8); }
  { const q = at(m, -.55); cyl(q[0], q[1], 1.55, 1.55, 2.7, 3.1, dk, 16); disc(q[0], q[1], 1.55, .08, dk, 16); for (let i = 0; i < 4; i++) { const a = i * 1.5708 + .5, x = q[0] + Math.cos(a) * 1.4, z = q[1] + Math.sin(a) * 1.4; glass([[q[0], .1, q[1]], [x, .1, z], [x, 2.65, z], [q[0], 2.65, q[1]]], [-Math.sin(a), 0, Math.cos(a)], C('#d6ecfa')); cyl(x, z, .05, .05, 0, 2.7, band, 6); } }
  poly([f.P(2, .05, -1.6), f.P(f.len - 2, .05, -1.6), f.P(f.len - 2, .05, 6), f.P(2, .05, 6)], [0, 1, 0], stone, T.plain);
  for (const k of [-24, -16, -10, 10, 16, 24]) { if (Math.abs(k) > m - 3) continue; slab(f, m + k - 1.5, m + k + 1.5, 0, .6, 3.2, 4.6, C('#6f747a'), T.plain, C('#4a3a2a'), T.plain); for (const q of [-.9, 0, .9]) { const c = at(m + k + q, 3.9); cyl(c[0], c[1], .5, .1, .55, 1.6 + Math.abs(q) * .2, C('#3f7a45'), 7); } }
  for (let i = 0; i < 3; i++) { const q = at(m - 20 + i * 1.8, 5.4); cyl(q[0], q[1], .07, .05, 0, 9, band, 6); const e1 = f.P(m - 20 + i * 1.8, 7.6, 5.4), e2 = f.P(m - 20 + i * 1.8 + 1.5, 7.6, 5.4), col = [C('#c8102e'), C('#046a38'), C('#1f4fa0')][i]; for (const sd of [1, -1]) poly([e1, e2, [e2[0], 8.9, e2[2]], [e1[0], 8.9, e1[2]]], [f.nx * sd, 0, f.nz * sd], col, T.plain); }
  for (let i = 0; i < 6; i++) { const s0 = m + 18 + i * .8; if (s0 > f.len - 2) break; slab(f, s0, s0 + .07, .75, .82, 4.6, 5.8, dk, T.plain, dk, T.plain); for (const d of [4.6, 5.73]) slab(f, s0, s0 + .07, 0, .8, d, d + .07, dk, T.plain, dk, T.plain); }
}

function sasktel(b) {
  if (b.name === 'Sasktel' && Math.hypot(b.x - 46, b.z + 410) < 45) return sasktelHQ(b);
  const P = pts(b.p), H = b.h, tall = H > 15, brown = C(tall ? '#a89580' : '#b7ab97'), trim = C('#d9d2c2'), dk = C('#465058'), blue = C('#2f4f86');
  for (const e of edges(P)) {
    if (tall) { // cream panels with pairs of windows, charcoal at the corners
      const c = e.len * .17, coal = C('#4c4e52'), pale = C('#ddd6c6'); rect(e, 0, e.len, 0, H, 0, pale, T.slab); for (const [q, w] of [[0, c * .8], [e.len - c, c]]) slab(e, q, q + w, 0, H + 1.6, 0, .5, coal, T.metal, coal, T.metal);
      const wide = Math.abs(e.nz) > .7, n = wide ? 5 : 2, w = (e.len - 2 * c) / n; for (let f = 0; f < 7; f++) for (let i = 0; i < n; i++) { const m = c + (i + .5) * w, h = wide ? w * .4 : 1.3; pane(e, m - h, m + h, 1.3 + f * 3.95, 3.1 + f * 3.95, .05, C('#4a5358')); if (!LOW) for (const k of [-.33, .33]) rect(e, m + h * 2 * k - .05, m + h * 2 * k + .05, 1.3 + f * 3.95, 3.1 + f * 3.95, .08, pale); }
      continue; }
    rect(e, 0, e.len, 0, H, 0, brown, T.lime);
    tex(e, .8, e.len - .8, .3, 3.8, .05, C('#8fa0ac'), T.curtain, 2.6, 3.5);
    bays(e, 6, sc => pane(e, sc - 1.8, sc + 1.8, 4.9, 6.6, .05));
  }
  if (!tall) ring(P, 3.9, 4.6, .45, trim); ring(P, H - .5, H + .2, .2, trim); roof(P, H + .21);
  if (tall) { const R = offset(clean(P), -6); walls(R, H, H + 3.5, C('#aab0b4'), T.metal); roof(R, H + 3.5); const bb = bbox(P); cyl(bb.cx, bb.cz, .35, .12, H + 3.5, H + 17, C('#b0352c'), 8); for (const [y, r] of [[H + 9, 1], [H + 12, .8]]) for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) box(bb.cx + a * r - .35, bb.cz + c * r - .35, bb.cx + a * r + .35, bb.cz + c * r + .35, y, y + 1.2, trim); }
  const f = facing(P, tall ? -1 : 0, tall ? 0 : -1), m = f.len / 2; slab(f, m - 5, m + 5, 3.9, 4.5, 0, 2.2, blue);
}

// white glazed fronts on Cornwall Street and 11th Avenue, plain brick at the back with a ribbed metal stair shaft
function canadalife(b) {
  const P = pts(b.p), bb = bbox(P), H = 25, white = C('#e9e7df'), shade = C('#cfccc2'), brick = C('#b3946c'), pale = C('#d9d4c6'), dk = C('#20292a'), green = C('#1f4d3e'), metal = C('#b7a792');
  for (const e of edges(P)) {
    const mx = (e.a[0] + e.c[0]) / 2, mz = (e.a[1] + e.c[1]) / 2, front = (e.nx > .7 && mx > bb.x1 - 1) || (e.nz < -.7 && mz < bb.z0 + 3);
    if (!front) { rect(e, 0, e.len, 0, H - 1.6, 0, brick, T.bare); for (const [y, h] of [[5.4, .35], [6.9, .3], [20.4, .3]]) slab(e, 0, e.len, y, y + h, 0, .08, pale);
      if (e.len > 5) bays(e, 4.2, sc => { archWin({ ...e }, sc, 1.7, .5, 3.2, null, .03, 6); for (let k = 0; k < 6; k++) win(e, sc, 1.25, 7.6 + k * 2.6, 1.8, null, .04); }, 1.2); continue; }
    rect(e, 0, e.len, 0, H - 1.6, 0, white, T.slab); if (e.len < 3) continue;
    const m = 1.7, n = Math.max(2, Math.round((e.len - 2 * m) / 4.25)), w = (e.len - 2 * m) / n;
    for (let y = .8; y < 5; y += .55) if (!LOW) rect(e, 0, e.len, y, y + .05, .02, shade);
    for (let i = 0; i <= n; i++) { const s = m + i * w, h = i === 0 || i === n ? .55 : 1; slab(e, s - h, s + h, 6.9, 22.4, 0, .4, white, T.slab); slab(e, s - .3, s + .3, 20.9, 22.5, .4, .62, shade); }
    for (const s of [0, e.len - m]) slab(e, s, s + m, 0, 22.8, 0, .5, white, T.slab);
    for (let i = 0; i < n; i++) { const c = m + (i + .5) * w;
      rect(e, c - 1.25, c + 1.25, .1, 3.4, .05, dk); pane(e, c - 1.1, c + 1.1, .3, 3.2, .08); // door bay under a rounded green awning
      { const q = LOW ? 3 : 6, at = k => { const g2 = Math.PI / 2 * k / q; return [3 + Math.sin(g2) * 1.35, .1 + Math.cos(g2) * 1.15]; }; for (let k = 0; k < q; k++) { const [y0, d0] = at(k), [y1, d1] = at(k + 1), x0 = 1.35 * Math.cos(Math.PI / 2 * k / q * .9), x1 = 1.35 * Math.cos(Math.PI / 2 * (k + 1) / q * .9); poly([e.P(c - x0, y0, d0), e.P(c + x0, y0, d0), e.P(c + x1, y1, d1), e.P(c - x1, y1, d1)], [e.nx, .5, e.nz], green, T.plain); for (const j of [-1, 1]) poly([e.P(c + j * x0, y0, d0), e.P(c + j * x1, y1, d1), e.P(c + j * x1, y1, .04), e.P(c + j * x0, y0, .04)], [e.tx * j, .3, e.tz * j], green, T.plain); } rect(e, c - 1.35, c + 1.35, 2.75, 3.02, 1.26, green); }
      slab(e, c - .25, c + .25, 4.4, 5, 0, .22, shade); const o = w / 2 - 1; rect(e, c - o, c + o, 7.3, 19, .03, dk); pane(e, c - o + .05, c - .4, 7.4, 18.9, .07); pane(e, c + .4, c + o - .05, 7.4, 18.9, .07); slab(e, c - .38, c + .38, 7.3, 19, 0, .28, white, T.slab); for (let y = 9.9; y < 18; y += 2.6) for (const j of [-1, 1]) rect(e, c + j * (o / 2 + .2) - (o / 2 - .2), c + j * (o / 2 + .2) + (o / 2 - .2), y, y + .55, .1, C('#2e3b39'));
      slab(e, c - o - .15, c + o + .15, 6.95, 7.3, 0, .55, pale); slab(e, c - o, c + o, 19, 19.45, 0, .5, white); archWin(e, c, Math.min(2.1, o * 2), 19.6, 21.2, null, .06, 7); }
    if (!LOW) for (let s = 1.2; s < e.len; s += w / 2) { const q = e.P(s, 0, .12); poly(Array.from({ length: 10 }, (_, k) => e.P(s + Math.cos(k * .628) * .28, 24.3 + Math.sin(k * .628) * .42, .16)), N(e), shade, T.plain); } }
  ring(P, 5.5, 6, .3, white); ring(P, 6, 6.35, .55, white); ring(P, 22.8, 23.3, .4, white); ring(P, 23.3, 23.7, .8, white); parapet(P, 23.6, H, white, T.slab); roof(P, 23.8);
  // the stair shaft on the south side
  const Q = rectP(bb.x1 - 18.5, bb.z1 - 5.5, bb.x1 - 11.8, bb.z1 + .15); walls(Q, 0, 22.6, metal, T.plain); if (!LOW) for (const e of edges(Q)) for (let y = .5; y < 22.4; y += .55) rect(e, 0, e.len, y, y + .12, .03, C('#8f806d')); roof(Q, 22.6);
}

// a wall with one round headed opening clean through it, seen from both sides
function through(e, s0, s1, w, ys, top, d, col, l = T.lime, n = 8) {
  const m = (s0 + s1) / 2, r = w / 2;
  for (const [q, k] of [[d, 1], [d - .5, -1]]) { const nn = [e.nx * k, 0, e.nz * k]; for (const [a, c] of [[s0, m - r], [m + r, s1]]) poly([e.P(a, 0, q), e.P(c, 0, q), e.P(c, top, q), e.P(a, top, q)], nn, col, l);
    for (let i = 0; i < n; i++) { const a0 = i / n * Math.PI, a1 = (i + 1) / n * Math.PI, x0 = m + Math.cos(a0) * r, x1 = m + Math.cos(a1) * r; poly([e.P(x0, ys + Math.sin(a0) * r, q), e.P(x1, ys + Math.sin(a1) * r, q), e.P(x1, top, q), e.P(x0, top, q)], nn, col, l); } }
  for (let i = 0; i < n; i++) { const a0 = i / n * Math.PI, a1 = (i + 1) / n * Math.PI, p = (a, q) => e.P(m + Math.cos(a) * r, ys + Math.sin(a) * r, q), am = (a0 + a1) / 2; poly([p(a0, d), p(a1, d), p(a1, d - .5), p(a0, d - .5)], [-Math.cos(am) * e.tx, -Math.sin(am), -Math.cos(am) * e.tz], col, l); }
  for (const k of [-1, 1]) poly([e.P(m + k * r, 0, d), e.P(m + k * r, 0, d - .5), e.P(m + k * r, ys, d - .5), e.P(m + k * r, ys, d)], [-k * e.tx, 0, -k * e.tz], col, l);
}
// Government House, Dewdney Avenue: two storeys of buff brick, sash windows with white frames, low roofs of blue grey metal on
// dark brackets, a glazed lantern, and on the east front a porch open on three sides under a stone balcony
function govhouse(b) {
  const P = pts(b.p), S = clean(P, 1.5), brick = C('#c7b385'), brickD = C('#b09b6e'), base = C('#cdc5b2'), trim = C('#d4c8ab'), white = C('#f0eee6'), metal = C('#748692'), dark = C('#35302a'), wood = C('#3b271c');
  for (const e of edges(P)) { if (e.len < .05) continue; rect(e, 0, e.len, 0, 8.4, 0, brick, T.bare); if (e.len > 2.4) bays(e, 3.1, sc => { const front = e.nx > .7 && e.len > 25, back = e.nx < -.7; if (front && (Math.abs(sc - 10) < 2.6 || sc > 28)) { win(e, sc, 1.1, 5.1, 1.95, white); return; } const tr = LOW && back ? null : white; win(e, sc, 1.25, 1.35, 2.3, tr); win(e, sc, 1.1, 5.1, 1.95, tr); }, .2); }
  ring(P, 0, 1.05, .12, base, { l: T.lime }); ring(S, 4.18, 4.46, .12, trim, { soffit: false }); ring(S, 7.65, 8.05, .24, brickD); ring(S, 8.05, 8.55, .62, dark, { top: metal, tl: T.metal }); roof(P, 8.5);
  if (!LOW) for (const e of edges(S)) if (e.len > 4) for (let q = .5; q < e.len; q += 1.15) slab(e, q - .09, q + .09, 7.72, 8.08, .2, .56, dark, T.plain, dark, T.plain);
  for (const [x0, z0, x1, z1, h] of [[-2522.6, -683.4, -2503.2, -649, 2.7], [-2519, -643.6, -2461.4, -632.8, 2.1], [-2522.8, -702, -2504.5, -682.6, 2.2], [-2534, -662.2, -2517, -654.4, 1.6], [-2478.4, -650.4, -2461.4, -641, 1.7]]) hip(x0, z0, x1, z1, 8.56, h, metal, T.metal);
  // glazed lantern along the ridge with white-framed sash row
  const Q = rectP(-2515, -676.8, -2509.6, -668.2); for (const e of edges(Q)) { rect(e, 0, e.len, 9.4, 12.15, 0, dark); bays(e, 1.2, (sc, w) => { rect(e, sc - w / 2 + .08, sc + w / 2 - .08, 10.65, 11.75, .03, white); pane(e, sc - w / 2 + .18, sc + w / 2 - .18, 10.75, 11.65, .06); }, .15); } roof(Q, 12.15, metal, T.metal); ring(Q, 11.9, 12.22, .32, dark, { top: metal, tl: T.metal });
  for (const [x, z, y] of [[-2511.5, -663.2, 12.4], [-2510, -679, 12], [-2508.5, -681.4, 13.1], [-2512, -694, 11.6], [-2492, -638, 11.6]]) { box(x - .55, z - .45, x + .55, z + .45, 8.6, y - .55, brick, T.bare); box(x - .72, z - .62, x + .72, z + .62, y - .55, y, trim, T.lime); }
  // east front porch open on 3 sides, pale stone bases, arched openings, stone balcony with recessed panels, VR gable tablet above
  const f = edge([-2503.8, -682.5], [-2503.9, -649.7]), c = 10, D = 4.6, hw = 2.9, sideE = [edge([f.P(c + hw, 0, 0)[0], f.P(c + hw, 0, 0)[2]], [f.P(c + hw, 0, D)[0], f.P(c + hw, 0, D)[2]]), edge([f.P(c - hw, 0, D)[0], f.P(c - hw, 0, D)[2]], [f.P(c - hw, 0, 0)[0], f.P(c - hw, 0, 0)[2]])];
  through(f, c - hw, c + hw, 3.3, 2.2, 4.4, D, brick, T.bare); for (const e of sideE) through(e, 0, D, 3, 2.2, 4.4, 0, brick, T.bare);
  slab(f, c - hw - .08, c - hw + 1.05, 0, 1.0, D - 1.0, D + .08, base, T.lime); slab(f, c + hw - 1.05, c + hw + .08, 0, 1.0, D - 1.0, D + .08, base, T.lime);
  poly([f.P(c - hw, 4.2, 0), f.P(c + hw, 4.2, 0), f.P(c + hw, 4.2, D), f.P(c - hw, 4.2, D)], [0, -1, 0], trim, T.plain); slab(f, c - hw - .18, c + hw + .18, 4.4, 4.72, 0, D + .18, trim, T.lime);
  slab(f, c - hw, c + hw, 4.72, 5.72, D - .3, D, trim, T.lime); for (const k of [-hw, hw - .3]) slab(f, c + k, c + k + .3, 4.72, 5.72, 0, D, trim, T.lime); for (let k = -2; k <= 2; k++) rect(f, c + k - .32, c + k + .32, 4.95, 5.42, D + .03, C('#9b8d72'));
  poly(archPts(f, c, 2.1, 0, 2.35, .06, 8), N(f), wood, T.plain);
  // VR stone tablet gable on the roofline above the porch (lettering omitted)
  slab(f, c - 1.25, c + 1.25, 8.2, 9.55, .15, .65, trim, T.lime); gable(f, c, 2.7, 9.55, .75, .15, .68, trim, T.lime, trim, T.lime);
  // lesser arched entrance in the corner by the visitor wing
  slab(f, 28.2, 32.6, 0, 4.5, 0, 1.3, brick, T.bare); slab(f, 28, 32.8, 4.5, 5.35, 0, 1.4, trim, T.lime); poly(archPts(f, 30.4, 2.1, 0, 2.3, 1.34, 8), N(f), wood, T.plain);
  // visitor wing north face (seen left in photo): three arched double doors with white fanlights & stone surrounds
  const vw = edge([-2519, -643.6], [-2461.4, -643.6]);
  for (const s of [36, 42, 48]) { slab(vw, s - 1.8, s + 1.8, 0, 4.1, -.15, .3, base, T.lime); poly(archPts(vw, s, 2.5, .05, 2.35, .34, 8), N(vw), white, T.plain); poly(archPts(vw, s, 2.0, .05, 2.3, .38, 8), N(vw), C('#485866'), T.glass); rect(vw, s - .05, s + .05, .05, 3.25, .4, white); rect(vw, s - 1.0, s + 1.0, 2.3, 2.4, .4, white); }
}

function mackenzie(b) {
  const P = pts(b.p), S = clean(P, 3), H = 12, white = C('#e3ddcd'), band = C('#b9ad96'), dk = C('#4f5a60'), metal = C('#8d9498');
  // T.C. Douglas Building: long pale concrete floor bands over continuous ribbon windows
  const E = edges(P), entry = facing(P, -1, 0);
  for (const e of E) {
    rect(e, 0, e.len, 0, H, 0, band, T.lime);
    if (e.len > 4) for (const y of [1, 4.9, 8.8]) { pane(e, .6, e.len - .6, y, y + 2.1, .05, [1.2, 1.4, 1.6]); bays(e, 3.6, (sc, w, i) => { if (i) rect(e, sc - w / 2 - .07, sc - w / 2 + .07, y, y + 2.1, .1, white); }); }
  }
  for (const y of [3.4, 7.3]) ring(S, y, y + 1.2, .6, white); ring(S, 11.1, 12.5, .8, white); roof(P, 12.5);
  const R = offset(clean(P, 3), -14); walls(R, 12.5, 15.5, white, T.lime); ring(R, 15.1, 15.7, .3, metal); roof(R, 15.7);
  const m = entry.len / 2; if (entry.len > 8) { slab(entry, m - 6, m + 6, 0, 10.5, -.1, .9, white, T.lime); rect(entry, m - 4.6, m + 4.6, .2, 9.4, .94, dk); for (let k = -3; k < 3; k++) for (const y of [.3, 3.4, 6.5]) pane(entry, m + k * 1.5 + .08, m + k * 1.5 + 1.42, y, y + 2.8, .99, [1.2, 1.5, 1.6]); slab(entry, m - 5, m + 5, 3.2, 3.8, .9, 2.2, metal); for (const k of [-4.6, 4.6]) { const p = entry.P(m + k, 0, 1.95); cyl(p[0], p[2], .15, .15, 0, 3.2, metal, 8); } }
}

function fnuniv(b) {
  // the map has the building in steps: two storeys over the whole plan (9 m), a third set back (14.2 m), the curved front with four (17.6 m, unnamed); the named copy of 17.6 m repeats the lowest outline
  if (b.h > 15 && b.name) return true;
  const P = pts(b.p), V = clean(P, .25), F = 4.2, top = b.h < 12 ? 2 : b.h < 15 ? 3 : 4, from = top === 3 ? 2 : 0, H = top * F, stone = C('#cbb68c'), stoneD = C('#b9a47c'), glassC = mirror(.4, .66, 1), dark = mirror(.55, .85, 1);
  // Tyndall stone: unbroken bands of glass between deep bands of stone, tall glass below, all following the curves; the outer ends are blank stone
  const blank = e => { const x = (e.a[0] + e.c[0]) / 2, z = (e.a[1] + e.c[1]) / 2; return top === 4 ? (x < 2124 && e.nx < -.25 && z > 3203) || (x > 2148 && e.nx > .35 && z > 3206) : top === 2 && x < 2086; };
  for (const e of edges(P)) rect(e, 0, e.len, from * F, H, 0, stone, T.bare);
  for (const e of edges(V)) { if (e.len < .6 || blank(e)) continue; const n = Math.max(1, Math.round(e.len / 2.2)), w = e.len / n; for (let k = from; k < top; k++) { const y = k ? k * F + 1.35 : .4, h = k ? 1.85 : 3.3; for (let i = 0; i < n; i++) pane(e, i * w + (i ? .04 : 0), (i + 1) * w - (i < n - 1 ? .04 : 0), y, y + h, .22, dark); } }
  for (let k = from + 1; k <= top; k++) ring(V, k * F - .5, k === top ? H + .7 : k * F + 1.2, .75, stone, { l: T.bare, top: stoneD, tl: T.plain });
  roof(P, H);
  if (top === 4) for (const e of edges(V)) { if (!blank(e)) continue; const h = q => H + 1 + Math.max(0, Math.min(1, (3226 - q[1]) / 26)) * 3.2, a = e.a, c = e.c; for (const [d, s] of [[.8, 1], [.2, -1]]) poly([e.P(0, H, d), e.P(e.len, H, d), e.P(e.len, h(c), d), e.P(0, h(a), d)], [e.nx * s, 0, e.nz * s], stone, T.bare); poly([e.P(0, h(a), .2), e.P(e.len, h(c), .2), e.P(e.len, h(c), .8), e.P(0, h(a), .8)], [0, 1, 0], SNOW, T.snow); }
  if (top !== 4) return true;
  // glass tipi standing in the notch of the south front
  const tx = 2135.5, tz = 3211, R = 7.8, n = 12, tip = 16.6;
  for (let i = 0; i < n; i++) { const a = i / n * 6.28319, c = (i + 1) / n * 6.28319, m = (a + c) / 2, A = [tx + Math.cos(a) * R, 0, tz + Math.sin(a) * R], B = [tx + Math.cos(c) * R, 0, tz + Math.sin(c) * R], tipA = [tx + Math.cos(a) * .5, tip, tz + Math.sin(a) * .5], tipB = [tx + Math.cos(c) * .5, tip, tz + Math.sin(c) * .5], nn = [Math.cos(m), R / tip, Math.sin(m)];
    poly([A, B, tipB, tipA], nn, glassC, T.blue, p => [Math.hypot(p[0] - A[0], p[2] - A[2]) / 2, p[1] / 2]); strip(A, tipA, .5, nn, C('#45423d')); { const u = 1.9 + Math.abs(Math.sin(i * 12.9)) * .9, h = tip + 3.6 + Math.abs(Math.sin(i * 7.3)) * 1.6, z = [tx - Math.cos(a) * u, h, tz - Math.sin(a) * u], y = [tx + Math.cos(a) * .9, tip - 1, tz + Math.sin(a) * .9]; for (const [p, q] of [[Math.cos(a + 1.57), Math.sin(a + 1.57)], [Math.cos(a), Math.sin(a)]]) for (const k of [-1, 1]) { const o = [p * k * .13, 0, q * k * .13], c = [-q * .13, 0, p * .13]; poly([[y[0] + o[0] - c[0], y[1], y[2] + o[2] - c[2]], [y[0] + o[0] + c[0], y[1], y[2] + o[2] + c[2]], [z[0] + o[0] + c[0], z[1], z[2] + o[2] + c[2]], [z[0] + o[0] - c[0], z[1], z[2] + o[2] - c[2]]], [p * k, 0, q * k], C('#d8c9a8'), T.plain); } } }
}

function archer(b) {
  const P = pts(b.p), S = clean(P, 1.5), H = 7.6, conc = C('#eae6db'), concD = C('#c8c3b6');
  // low 1960s campus podium around the stack tower
  for (const e of edges(P)) { tex(e, 0, e.len, 0, 4, -.001, C('#4a5660'), T.curtain, 3, 4); if (e.len > 3) bays(e, 6, (sc, w) => slab(e, sc - w / 2, sc - w / 2 + .6, 0, 4, 0, .35, concD)); rect(e, 0, e.len, 4, H, 0, conc, T.plain); }
  ring(S, 3.7, 4.6, .65, conc); ring(S, H - .6, H + .3, .5, conc); roof(P, H + .31);
  for (const e of edges(P)) if (e.len > 3) bays(e, 3, sc => win(e, sc, 1, 5, 1.6, null, .03));
}
// the tower of the same library: smooth bright cream precast panels, tall narrow dark window slots, wide dark arches at base, ribbed penthouse
function archertower(b) {
  const P = pts(b.p), H = b.h + 4, conc = C('#f0eee4'), concD = C('#cfcbc0'), seam = C('#bab5a8'), dk = C('#232c30'), slot = C('#28383e');
  for (const e of edges(P)) {
    rect(e, 0, e.len, 0, H - 4, 0, conc, T.plain);
    bays(e, 7.6, (sc, w) => {
      // recessed tall narrow dark window slot with horizontal floor mullions
      rect(e, sc - .92, sc + .92, 11.2, H - 4.4, .03, slot);
      pane(e, sc - .78, sc + .78, 11.2, H - 4.4, .06, slot);
      if (!LOW) for (let y = 14.5; y < H - 4.8; y += 3.8) rect(e, sc - .86, sc + .86, y, y + .12, .09, dk);
      slab(e, sc - w / 2 - .35, sc - w / 2 + .35, 8, H - 4, 0, .35, conc, T.plain);
      if (!LOW) for (let y = 11.2; y < H - 4.5; y += 4.2) rect(e, sc - w / 2 + .35, sc + w / 2 - .35, y, y + .05, .04, seam);
      // wide dark recessed arch at the base of each bay
      poly(archPts(e, sc, Math.min(w - 1.1, 4.4), 7.6, 8.9, .06, 8), N(e), dk, T.plain);
    }, .5);
  }
  ring(P, H - 4.5, H - 3.6, .75, conc, { l: T.plain }); walls(offset(P, .45), H - 3.6, H - .2, C('#deddd6'), T.metal); ring(offset(P, .45), H - .35, H + .25, .35, concD); roof(offset(P, .45), H + .25);
  const bb = bbox(P); box(bb.cx - (bb.w * .42), bb.cz - 5.5, bb.cx + (bb.w * .42), bb.cz + 5.5, H + .25, H + 2.8, C('#dad9d2'), T.metal);
}

// ---------------------------------------------------------------- seven more of downtown, each after a photograph (studio/BUILDINGS.md)
// a curtain wall: one pane per bay and storey, a spandrel under it and thin upright bars
function curtain(e, s0, s1, y0, y1, bay, fh, { tint, span, bar, sh = .3, d = .12, bars = .035 }) {
  const n = Math.max(1, Math.round((s1 - s0) / bay)), w = (s1 - s0) / n, nf = Math.max(1, Math.round((y1 - y0) / fh)), h = (y1 - y0) / nf;
  for (let f = 0; f < nf; f++) { const y = y0 + f * h; if (sh) glass([e.P(s0, y, d), e.P(s1, y, d), e.P(s1, y + h * sh, d), e.P(s0, y + h * sh, d)], N(e), span);
    for (let i = 0; i < n; i++) pane(e, s0 + i * w, s0 + (i + 1) * w, y + h * sh, y + h, d, tint);
    rect(e, s0, s1, y - .03, y + .03, d + .03, bar); if (sh) rect(e, s0, s1, y + h * sh - .03, y + h * sh + .03, d + .03, bar); }
  for (let i = 0; i <= n; i++) rect(e, Math.max(s0, s0 + i * w - bars), Math.min(s1, s0 + i * w + bars), y0, y1, d + .06, bar);
}

// SGI (C.M. Fines) head office, 11th Avenue: gold glass round two corners, black walls round the other two; low part in white stone, gold and black
function sgi(b) {
  const P = pts(b.p), H = b.h, black = C('#24272b'), blackL = C('#33373c'), gold = mirror(1, .85, .56), goldS = mirror(1, .83, .54), bar = C('#4b4840'), stone = C('#dedcd5');
  if (H < 20) {
    for (const e of edges(P)) { rect(e, 0, e.len, 0, H, 0, stone, T.slab); if (e.len < 4) continue;
      if (e.nz > .7) { curtain(e, .3, e.len - .3, 4.5, 7.5, 1.5, 3, { tint: C('#d8b262'), span: goldS, bar, sh: 0 }); pane(e, 1.2, e.len * .45, .7, 3.2, .05, C('#8f989c')); pane(e, e.len * .72, e.len * .72 + 2.6, 1.1, 3.1, .05, C('#8f989c')); slab(e, 0, e.len * .5, 3.6, 4.5, 0, .5, blackL, T.metal); }
      else curtain(e, .3, e.len - .3, 4.5, 7.5, 1.5, 3, { tint: C('#d8b262'), span: goldS, bar, sh: 0 }); }
    ring(P, 7.5, H + .5, .7, black, { l: T.metal }); roof(P, H + .5); return;
  }
  for (const e of edges(P)) {
    const south = e.nz > .7, west = e.nx < -.7, cut = e.len * .27; // the north and east sides are black with one upright strip of gold; so is the east end of the south side
    const golds = west ? [[0, e.len - cut]] : south ? [[cut, e.len]] : [e.nx > .7 ? [e.len * .36, e.len * .63] : [e.len * .48, e.len * .7]];
    rect(e, 0, e.len, 0, H, 0, bar); let from = 0;
    const dark = (c0, c1) => { if (c1 - c0 < .2) return; rect(e, c0, c1, 0, H - .1, .12, black, T.metal); const k = Math.max(1, Math.round((c1 - c0) / 2.4)); for (let i = 0; i <= k; i++) { const q = c0 + (c1 - c0) * i / k; rect(e, Math.max(c0, q - .04), Math.min(c1, q + .04), 0, H - .1, .16, blackL); } for (let y = 3.6; y < H; y += 3.6) rect(e, c0, c1, y - .03, y + .03, .15, blackL); };
    for (const [a0, a1] of golds) { dark(from, a0); curtain(e, a0, a1, 7, H - .9, 1.5, 3.6, { tint: gold, span: goldS, bar, sh: .36 }); rect(e, a0, a1, 0, 7, .06, stone, T.slab); from = a1; } dark(from, e.len);
  }
  ring(P, H - .9, H + .2, .16, black, { l: T.metal }); roof(P, H + .2);
  const bb = bbox(P); box(bb.cx - 8, bb.cz - 6, bb.cx + 8, bb.cz + 6, H + .2, H + 3.4, blackL, T.metal);
}

// Hill Centre III, Hamilton Street and 12th Avenue: deep blue glass; the south wall is a sheet with a slanting edge, the corner beside it has dark bands
function hill3(b) {
  const P = pts(b.p), H = b.h, tint = mirror(.17, .46, .9).map((v, i) => i < 3 ? v * .68 : v), span = mirror(.13, .34, .72).map((v, i) => i < 3 ? v * .55 : v), bar = C('#2b4356'), dk = C('#1b2536'), lobby = C('#a9b6bf'), bb = bbox(P), fh = 4.05;
  const o = { tint, span, bar, sh: .3 };
  for (const e of edges(P)) {
    rect(e, 0, e.len, 0, e.len < 2 ? H : 8, 0, dk); if (e.len < 2) continue; rect(e, 0, e.len, H - 1, H, 0, dk);
    if (e.nz > .7 && e.len > 19 && Math.abs(e.a[1] - bb.z1) < .6 && e.a[0] < bb.x1 - 8) continue; // the sheet, below
    if (e.nz > .7) { // the banded corner bay
      curtain(e, 0, e.len, 8, H - 1, 1.5, fh, { ...o, sh: 0 }); const n = Math.round((H - 9) / fh), h = (H - 9) / n;
      for (let f = 0; f <= n; f++) for (const [k, t] of [[0, .34], [1.05, .12]]) slab(e, 0, e.len, 8 + f * h + k - .3, 8 + f * h + k - .3 + t, .05, .22, dk, T.metal, dk, T.metal);
      pane(e, .4, e.len - .4, .3, 7, .05, lobby); continue; }
    if (e.nx > .7) { // Hamilton Street: s runs north to south... the corner bay turns the corner for 5 m, then a dark upright fin
      const near = Math.abs(e.a[1] - bb.z1) < 3 ? 0 : 1, c0 = near ? e.len - 5 : 0, c1 = near ? e.len : 5, w0 = near ? 0 : 5.8, w1 = near ? e.len - 5.8 : e.len, n = Math.round((H - 9) / fh), h = (H - 9) / n;
      curtain(e, c0, c1, 8, H - 1, 1.5, fh, { ...o, sh: 0 }); for (let f = 0; f <= n; f++) for (const [k, t] of [[0, .34], [1.05, .12]]) slab(e, c0, c1, 8 + f * h + k - .3, 8 + f * h + k - .3 + t, .05, .22, dk, T.metal, dk, T.metal);
      slab(e, near ? e.len - 5.8 : 5, near ? e.len - 5 : 5.8, 4, H + 1.2, 0, .9, dk, T.metal);
      curtain(e, w0, w1, 8, H - 1, 1.5, fh, o); const m = Math.floor((w1 - w0) / 6); for (let i = 1; i < m; i++) { const q = w0 + (w1 - w0) * i / m; slab(e, q - .12, q + .12, H * .62, H + .6, 0, .5, dk, T.metal); }
      bays(e, 6, (sc, w) => { pane(e, sc - w / 2 + .3, sc + w / 2 - .3, .3, 4.2, .05, lobby); pane(e, sc - w / 2 + .3, sc + w / 2 - .3, 4.7, 7.4, .05, C('#d9d3a8')); }); slab(e, e.len * .35, e.len * .65, 4.2, 4.6, 0, 2.4, dk, T.metal); continue; }
    curtain(e, 0, e.len, 8, H - 1, 3, fh, o); bays(e, 6, (sc, w) => pane(e, sc - w / 2 + .3, sc + w / 2 - .3, .3, 7, .05, lobby));
  }
  // the sheet stands a metre in front of the wall and narrows by 9 m towards the top, across the corner bay
  { const e = edges(P).find(e => e.nz > .7 && e.len > 19), n = Math.round((H - 8) / fh), h = (H + 1 - 8) / n, L0 = e.len, right = y => -6.5 + 9 * (y - 8) / (H - 7); // s = 0 is its east (slanting) end
    if (e) { const D = 1; poly([e.P(right(8), 8, D - .5), e.P(L0, 8, D - .5), e.P(L0, H + 1, D - .5), e.P(right(H + 1), H + 1, D - .5)], N(e), C('#2f4f80'));
      for (let f = 0; f < n; f++) { const y = 8 + f * h, m = 13; for (let i = 0; i < m; i++) { const at = (k, yy) => { const r = right(yy); return r + (L0 - r) * k / m; }; for (const [u, v, t] of [[.03, h * .3, span], [h * .3 + .06, h - .03, tint]]) { const g0 = .03; glass([e.P(at(i, y + u) + g0, y + u, D + .04), e.P(at(i + 1, y + u) - g0, y + u, D + .04), e.P(at(i + 1, y + v) - g0, y + v, D + .04), e.P(at(i, y + v) + g0, y + v, D + .04)], N(e), t); } } }
      poly([e.P(right(8), 8, -1.4), e.P(right(8), 8, D), e.P(right(H + 1), H + 1, D), e.P(right(H + 1), H + 1, -1.4)], [-e.tx, 0, -e.tz], bar, T.metal);
      poly([e.P(L0, 8, 0), e.P(L0, 8, D), e.P(L0, H + 1, D), e.P(L0, H + 1, 0)], [e.tx, 0, e.tz], bar, T.metal); poly([e.P(right(H + 1), H + 1, D), e.P(L0, H + 1, D), e.P(L0, H + 1, -.5), e.P(right(H + 1), H + 1, -.5)], [0, 1, 0], SNOW, T.snow);
      poly([e.P(right(8), 8, D), e.P(L0, 8, D), e.P(L0, 8, -1.4), e.P(right(8), 8, -1.4)], [0, -1, 0], dk);
      bays(e, 5, (sc, w) => { pane(e, sc - w / 2 + .2, sc + w / 2 - .2, .3, 4.2, .05, lobby); pane(e, sc - w / 2 + .2, sc + w / 2 - .2, 4.7, 7.7, .05, C('#d9d3a8')); }); } }
  ring(P, H - 1, H + .2, .12, dk, { l: T.metal }); roof(P, H + .2); box(bb.cx - 10, bb.cz - 9, bb.cx + 8, bb.cz + 7, H + .2, H + 4, C('#58677d'), T.metal);
}

// Co-operators Place, 1900 Albert Street: a ten storey glass block at 12th Avenue, a lower part with sandstone bands beside it, and a low wing to the south
function cooperators(b) {
  const bb = bbox(pts(b.p)), H = b.h, tint = mirror(.32, .6, .98), span = mirror(.26, .52, .92), bar = C('#3a4a58'), tan = C('#cca87e'), dk = C('#1b2025'), lobby = C('#a8b7b4'), bandBlue = C('#0b64b2'), o = { tint, span, bar, sh: .28 };
  const north = [[bb.x0, bb.z0], [-436.9, bb.z0], [-433, -74.6], [-430.3, -71.6], [-429.5, -41.4], [-433.5, -38.6], [bb.x0, -38.6]], fh = H / 10;
  for (const e of edges(north)) {
    rect(e, 0, e.len, 0, H, 0, dk);
    if (e.len < 6) { curtain(e, 0, e.len, 2 * fh, H, 1.6, fh, o); pane(e, .1, e.len - .1, .3, 2 * fh - .5, .05, lobby); continue; }
    curtain(e, 0, e.len, 2 * fh, H, 1.6, fh, o); slab(e, 0, e.len, 8 * fh - .1, 8 * fh + 1.05, .1, .26, bandBlue, T.plain, bandBlue, T.plain); // saturated cobalt band proud of curtain wall
    curtain(e, 0, e.len, .4, fh - .3, 2.4, fh, { tint: lobby, span, bar, sh: 0 }); curtain(e, 0, e.len, fh + .3, 2 * fh - .2, 2.4, fh, { tint: C('#1a2026'), span, bar, sh: 0 });
  }
  ring(north, H - .15, H + .5, .1, bar, { l: T.metal }); roof(north, H + .5); box(bb.x0 + 8, bb.z0 + 9, bb.x0 + 24, bb.z0 + 25, H + .5, H + 3.6, C('#8d979e'), T.metal);
  const banded = (P, nf, top = 0) => { for (const e of edges(P)) { rect(e, 0, e.len, 0, nf * fh, 0, dk); for (let f = 0; f < nf; f++) { const y = f * fh; if (f > 0 || top) slab(e, 0, e.len, y - .1, y + 1.35, 0, .25, tan, T.slab, tan, T.slab); const n = Math.max(1, Math.round(e.len / 1.6)); for (let i = 0; i < n; i++) pane(e, i * e.len / n + .03, (i + 1) * e.len / n - .03, y + (f ? 1.4 : .3), y + fh - .12, .05, f ? tint : lobby); } } ring(P, nf * fh - .1, nf * fh + 1.1, .25, tan, { l: T.slab }); roof(P, nf * fh + .9); };
  const back = rectP(bb.x0, -38.6, -457, -20); for (const e of edges(back)) { rect(e, 0, e.len, 0, H, 0, dk); curtain(e, 0, e.len, .3, H, 1.6, fh, o); } roof(back, H); ring(back, H - .15, H + .5, .1, bar, { l: T.metal });
  banded(rectP(-457, -38.6, -447, -15), 8); banded(rectP(bb.x0, -20, -457, 24.6), 3); banded(rectP(-457, -15, -447, 24.6), 3); banded(rectP(-447, -2.6, -441, 24.6), 3); banded(rectP(-441, -2.4, bb.x1, 24.6), 2);
  const f = edge([-446.7, -36], [-446.7, -4]), m = 8; slab(f, m - 4.5, m + 4.5, 3, 3.6, 0, 5, dk, T.metal); for (const k of [-3.2, 0, 3.2]) pane(f, m + k - 1.4, m + k + 1.4, .1, 2.8, .3, lobby);
}

// Dominion Government Building, 1975 Scarth Street (1936): smooth stone below, buff brick above stepping back to a square bell tower
function dominion(b) {
  const P = pts(b.p), bb = bbox(P), stone = C('#cdbf9f'), stoneL = C('#d3c8b0'), brick = C('#b5a384'), brickD = C('#a08e70'), dk = C('#2e2a28'), wood = C('#4a3222'), H0 = 5.4;
  // rounded corners at the street
  const R = 2.2, round = []; for (const [cx, cz, a0] of [[bb.x0 + R, bb.z0 + R, Math.PI], [bb.x1 - R, bb.z0 + R, -Math.PI / 2], [bb.x1 - R, bb.z1 - R, 0], [bb.x0 + R, bb.z1 - R, Math.PI / 2]]) for (let i = 0; i <= 4; i++) round.push([cx + Math.cos(a0 + i * Math.PI / 8) * R, cz + Math.sin(a0 + i * Math.PI / 8) * R]);
  for (const e of edges(round)) { rect(e, 0, e.len, 0, H0, 0, stone, T.lime); if (e.len < 6) continue; const west = e.nx < -.7;
    bays(e, 4, (sc) => { if (west && Math.abs(sc - e.len / 2) < 5.4) return; slab(e, sc - 1.05, sc + 1.05, .9, 1.05, 0, .2, stoneL); rect(e, sc - .98, sc + .98, 1.05, 4.2, .03, wood); pane(e, sc - .86, sc + .86, 1.15, 4.1, .06); rect(e, sc - .03, sc + .03, 1.15, 4.1, .1, wood); for (const y of [2.1, 3.1]) rect(e, sc - .86, sc + .86, y - .03, y + .03, .1, wood); }, .6); }
  ring(round, 0, .55, .12, stoneL, { soffit: false }); ring(round, H0 - .75, H0 - .55, .06, stoneL, { soffit: false }); roof(round, H0); parapet(round, H0, H0 + .4, stoneL, T.lime);
  const body = (Q, y0, y1, fl) => { for (const e of edges(Q)) { rect(e, 0, e.len, y0, y1, 0, brick, T.lime); if (e.len < 5) continue;
      for (let y = y0; y < y1 - .5; y += .92) for (const s of [0, e.len - .75]) slab(e, s, s + .75 - (Math.round((y - y0) / .92) & 1) * .22, y, y + .8, 0, .06, stoneL); // corner stones, long and short
      bays(e, 3.3, sc => { if (e.nx < -.7 && Math.abs(e.P(sc, 0)[2] - bb.cz) < 2.6) return; for (let f = 0; f < fl; f++) { const y = y0 + .9 + f * 3.75; if (y + 2.2 > y1) break; win(e, sc, 1.25, y, 2.1, stoneL, .04); rect(e, sc - .62, sc + .62, y + 1.02, y + 1.09, .11, C('#e9e6dc')); } }, 1.4); }
    ring(Q, y1 - .5, y1 + .25, .1, stoneL, { soffit: false }); roof(Q, y1 + .1); };
  const x0 = bb.x0 + 3.2; body(rectP(x0, bb.z0 + 4, bb.x1 - 3, bb.z1 - 4), H0, 13.2, 2); body(rectP(x0 - .25, bb.cz - 10.5, bb.x1 - 9, bb.cz + 10.5), H0, 17, 3); body(rectP(x0 + 5, bb.cz - 8, bb.x1 - 14, bb.cz + 8), 17, 19, 0);
  // the way in: a tall stone frame, three doors, the carved arms and the long dark window above it
  const f = edge([bb.x0, bb.cz + 6], [bb.x0, bb.cz - 6]), m = 6; slab(f, m - 4.6, m + 4.6, 0, 6.6, 0, .35, stone, T.lime); rect(f, m - 3, m + 3, .3, 4, .4, wood); for (const k of [-1.9, 0, 1.9]) { rect(f, m + k - .8, m + k + .8, .1, 2.6, .43, dk); pane(f, m + k - .62, m + k + .62, .3, 2.45, .46); pane(f, m + k - .75, m + k + .75, 2.8, 3.85, .46); }
  slab(f, m - 3.3, m + 3.3, 0, .3, .35, 1.5, stoneL); slab(f, m - .8, m + .8, 4.5, 6.2, .35, .6, stoneL, T.lime);
  const u = edge([x0 - .25, bb.cz + 6], [x0 - .25, bb.cz - 6]); for (const k of [-1.75, 1.75]) slab(u, m + k - .45, m + k + .45, H0, 16.4, 0, .4, stoneL, T.lime); rect(u, m - 1.3, m + 1.3, 6.7, 15.4, .05, dk); for (let y = 6.8; y < 15; y += 1.06) for (const k of [-.8, 0, .8]) pane(u, m + k - .36, m + k + .36, y, y + .98, .09, C('#7e8488')); slab(u, m - 1.3, m + 1.3, 15.4, 16.6, 0, .3, stoneL, T.lime);
  // tower: plain shaft with two slits, open belfry between corner piers, stepped cap
  const tx = x0 + 11.5, tz = bb.cz, sq = r => rectP(tx - r, tz - r, tx + r, tz + r), r = 3.3;
  walls(sq(r), 17, 24.4, brick, T.lime); for (const e of edges(sq(r))) { for (const s of [0, e.len - 1]) slab(e, s, s + 1, 17, 24.4, 0, .16, stone, T.lime); for (const k of [-.75, .75]) rect(e, r + k - .13, r + k + .13, 19.2, 21, .03, dk); }
  ring(sq(r), 24, 24.7, .2, stoneL); for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) box(tx + a * 2.5 - .65, tz + c * 2.5 - .65, tx + a * 2.5 + .65, tz + c * 2.5 + .65, 24.7, 29.3, stone, T.lime);
  walls(sq(1.5), 24.7, 29.3, dk); for (const e of edges(sq(2.9))) for (const k of [-.7, .7]) slab(e, 2.9 + k - .14, 2.9 + k + .14, 24.7, 29.3, -.3, 0, stone, T.lime);
  soffit(sq(3.15), 29.3, brickD); walls(sq(3.15), 29.3, 30.5, stone, T.lime); ring(sq(3.15), 29.2, 29.5, .1, stoneL); roof(sq(3.15), 30.5); walls(sq(2.6), 30.5, 31.3, stone, T.lime); roof(sq(2.6), 31.3); walls(sq(1.9), 31.3, 32, stone, T.lime); roof(sq(1.9), 32);
}

// Leader Building, 1853 Hamilton Street (1912): warm ivory glazed terracotta (fine tile blocks, no coarse limestone), two end piers with ornate single windows, six bays of windows between them
function leader(b) {
  const P = pts(b.p), bb = bbox(P), H = b.h, terra = C('#f4f0e4'), terraD = C('#dfd9c6'), shade = C('#c7c0aa'), dk = C('#272b2e'), buff = C('#b89e7c'), frame = C('#ede9dc'), y1 = 5.2, fh = (H - 1.6 - y1) / 5;
  for (const e of edges(P)) { const west = e.nx < -.7; rect(e, 0, e.len, 0, H, 0, west ? terra : buff, west ? T.plain : T.brick); if (!west && e.len > 8) for (let f = 0; f < 5; f++) bays(e, 4.2, sc => win(e, sc, 1.1, y1 + f * fh + .8, 1.7, shade), 1); }
  const f = edge([bb.x0 - .05, bb.z1 - .3], [bb.x0 - .05, bb.z0]), Le = f.len, pier = 5.4;
  slab(f, 0, Le, 0, H - 1.4, -1.5, .15, terra, T.plain); for (const s of [0, Le - pier]) slab(f, s, s + pier, 0, H - 1.4, .15, .56, terra, T.plain);
  // fine glazed terracotta tile joints on piers and spandrels
  if (!LOW) for (let y = y1 + .55; y < H - 1.8; y += .58) for (const s of [.02, Le - pier + .02]) rect(f, s, s + pier - .04, y, y + .03, .572, shade);
  // street: shop glass between piers, and the frieze belt that carries the carved name (omitted)
  const n = 6, w = (Le - 2 * pier) / n; for (let i = 0; i < 2; i++) { const a = pier + i * 3 * w + .4, z = a + 3 * w - .8; rect(f, a, z, .2, 3.9, .17, dk); for (let k = 0; k < 4; k++) pane(f, a + (z - a) * k / 4 + .05, a + (z - a) * (k + 1) / 4 - .05, .5, 3, .2); rect(f, a, z, 3.05, 3.2, .22, frame); pane(f, a + .05, z - .05, 3.25, 3.85, .2); }
  for (const s of [pier / 2, Le - pier / 2]) { rect(f, s - 1.2, s + 1.2, .15, 3.4, .57, dk); pane(f, s - 1.05, s + 1.05, .3, 3.3, .6); }
  slab(f, -.1, Le + .1, 4.2, 4.45, 0, .82, shade); slab(f, 0, Le, 4.45, 5.05, 0, .68, terra, T.plain); slab(f, -.1, Le + .1, 5.05, y1, 0, .86, terra, T.plain);
  for (let k = 0; k < 5; k++) { const y = y1 + k * fh + .75;
    for (let g3 = 0; g3 < 2; g3++) { const c = pier + (g3 + .5) * 3 * w; for (const q of [-1, 0, 1]) { const ww = q ? 1.15 : 1.75, sc = c + q * 1.95; rect(f, sc - ww / 2 - .14, sc + ww / 2 + .14, y - .12, y + 2.05, .18, shade); pane(f, sc - ww / 2, sc + ww / 2, y, y + 1.9, .22); rect(f, sc - ww / 2, sc + ww / 2, y + .92, y + 1.0, .26, frame); if (!q) rect(f, sc - .04, sc + .04, y, y + 1.9, .26, frame); }
      // raised diamond-and-ring terracotta medallions in every spandrel band (use projecting slabs so normals stay bright)
      if (k) for (const q of [-1.95, 0, 1.95]) { slab(f, c + q - .66, c + q + .66, y - .76, y - .26, .15, .28, terraD, T.plain); slab(f, c + q - .42, c + q + .42, y - .66, y - .36, .28, .34, shade, T.plain); slab(f, c + q - .24, c + q + .24, y - .6, y - .42, .34, .39, terra, T.plain); }
      // ornate cartouche crest centered over each 3-window group at the 4th-floor cornice
      if (k === 3 && !LOW) { slab(f, c - .55, c + .55, y + 2.08, y + 2.75, .16, .46, terraD, T.plain); slab(f, c - .32, c + .32, y + 2.18, y + 2.65, .46, .58, terra, T.plain); } }
    for (const s of [pier / 2, Le - pier / 2]) { slab(f, s - 1.08, s + 1.08, y - .14, y + .03, .55, .8, terra, T.plain); for (const q of [-.94, .94]) slab(f, s + q - .1, s + q + .1, y, y + 1.95, .55, .72, terra, T.plain); slab(f, s - 1.18, s + 1.18, y + 1.95, y + 2.18, .55, .82, terra, T.plain); rect(f, s - .82, s + .82, y, y + 1.95, .57, dk); pane(f, s - .76, s + .76, y + .05, y + 1.28, .6); pane(f, s - .76, s + .76, y + 1.4, y + 1.9, .6); rect(f, s - .03, s + .03, y, y + 1.9, .63, frame); slab(f, s - .52, s + .52, y + 2.2, y + 2.62, .56, .74, terraD, T.plain); slab(f, s - .28, s + .28, y + 2.26, y + 2.56, .74, .82, terra, T.plain); } }
  // strong projecting cornice below top floor + modillion main cornice
  slab(f, -.12, Le + .12, y1 + 4 * fh + .02, y1 + 4 * fh + .34, 0, .92, shade);
  if (!LOW) for (let s = .3; s < Le; s += .7) slab(f, s, s + .28, H - 1.75, H - 1.4, .5, .95, shade);
  slab(f, -.22, Le + .22, H - 1.4, H - .82, -.2, 1.3, terra, T.plain); slab(f, 0, Le, H - .82, H + .5, -.4, .32, terra, T.plain);
  roof(P, H); const bk = offset(P, -5); walls(bk, H, H + 2.6, C('#a5a49e'), T.metal); roof(bk, H + 2.6);
}
const roundel_ = (e, s, y, r, col) => poly(Array.from({ length: 10 }, (_, i) => e.P(s + Math.cos(i * .62832) * r * 1.7, y + Math.sin(i * .62832) * r, .72)), N(e), col);

// Willoughby & Duncan Building, Scarth Street Mall: arches with dark red awnings, two floors of small-paned windows, a green metal mansard with dormers
function willoughby(b) {
  const P = pts(b.p), bb = bbox(P), cream = C('#c9bda7'), trim = C('#e2d8c4'), base = C('#e6dfd0'), green = C('#3f7f73'), greenD = C('#2f6259'), wine = C('#471a29'), dk = C('#2b2a2c'), frame = C('#eee9dc'), E = 11.4, R = 14.2;
  for (const e of edges(P)) rect(e, 0, e.len, 0, E, 0, e.nx < -.7 ? cream : C('#b5a78f'), T.bare);
  const f = edge([bb.x0, bb.z1], [bb.x0, bb.z0]), Le = f.len, n = 11, w = Le / n;
  slab(f, 0, Le, 0, 5, -.4, .12, base, T.lime);
  for (let i = 0; i < n; i++) { const c = (i + .5) * w, a = 4.1; // arch, its stone ring, the glass and the round awning
    poly(archPts(f, c, a + .8, 0, 2.3, .14, 12), N(f), trim, T.plain); poly(archPts(f, c, a, 0, 2.3, .17, 12), N(f), dk, T.plain);
    for (const [q0, q1] of [[-1.9, -.75], [-.65, .65], [.75, 1.9]]) pane(f, c + q0, c + q1, q0 === -.65 ? .15 : .6, 2.45, .2);
    const m = 7, arc = (t, d, k) => f.P(c + Math.cos(t) * a / 2 * k, 2.5 + Math.sin(t) * 1.95 * k, d); for (let k = 0; k < m; k++) { const t0 = k / m * Math.PI, t1 = (k + 1) / m * Math.PI, mid = (t0 + t1) / 2, col = wine.map(v => v * (.86 + .22 * Math.sin(mid))); for (const s of [1, -1]) poly([arc(t0, .2, 1), arc(t1, .2, 1), f.P(c + Math.cos(t1) * a / 2, 2.35 + Math.sin(t1) * .8, 1.15), f.P(c + Math.cos(t0) * a / 2, 2.35 + Math.sin(t0) * .8, 1.15)], [f.nx * s + f.tx * Math.cos(mid) * s, .7 * s, f.nz * s + f.tz * Math.cos(mid) * s], s > 0 ? col : col.map(v => v * .5), T.plain); }
    slab(f, c - a / 2, c + a / 2, 2.12, 2.4, 1.1, 1.15, wine);
    slab(f, i * w + .3, i * w + .75, 4.3, 5.05, .12, .3, trim); 
    for (const q of [-w / 4, w / 4]) { for (const [y, h] of [[5.9, 1.6], [8.7, 1.75]]) { win(f, c + q, 1.15, y, h, y > 8 ? trim : null, .04); for (const v of [.36, .7]) rect(f, c + q - .57, c + q + .57, y + h * v - .025, y + h * v + .025, .12, frame); rect(f, c + q - .025, c + q + .025, y, y + h, .12, frame); if (y < 8) { rect(f, c + q - .7, c + q + .7, y - .14, y, .1, trim); } }
      if ((i & 1) ^ (q > 0)) { slab(f, c + q - .72, c + q + .72, 8.2, 8.34, 0, .42, greenD); slab(f, c + q - .72, c + q + .72, 8.34, 8.62, .36, .42, green); } } }
  slab(f, 0, Le, 4.95, 5.35, 0, .24, trim); slab(f, -.1, Le + .1, E - .45, E, 0, .55, trim);
  // mansard on the street side, flat behind
  const back = 3.2; poly([f.P(0, E, .3), f.P(Le, E, .3), f.P(Le, R, -back), f.P(0, R, -back)], [f.nx, 1.2, f.nz], green, T.metal); for (let s = .3; s < Le; s += .6) poly([f.P(s, E, .36), f.P(s + .07, E, .36), f.P(s + .07, R, -back + .06), f.P(s, R, -back + .06)], [f.nx, 1.2, f.nz], greenD);
  for (const s of [0, Le]) poly([f.P(s, E, .3), f.P(s, E, -back), f.P(s, R, -back)], [f.tx * (s ? 1 : -1), 0, f.tz * (s ? 1 : -1)], green, T.metal);
  const F = pts(b.p).map(q => q[0] < bb.x0 + 1.5 ? [bb.x0 + back, q[1]] : q); walls(F, E, R, greenD, T.metal); roof(F, R);
  for (let i = 0; i < n; i++) { const c = (i + .5) * w; slab(f, c - 1.6, c + 1.6, E + .35, E + 1.95, -3, .1, trim); slab(f, c - 1.85, c + 1.85, E + 1.95, E + 2.1, -3.2, .35, frame); for (const q of [-1, 0, 1]) { pane(f, c + q * .98 - .42, c + q * .98 + .42, E + .6, E + 1.75, .14); rect(f, c + q * .98 - .02, c + q * .98 + .02, E + .6, E + 1.75, .17, frame); } }
}

// Trust & Loan Company Building, 1965 Hamilton Street: a small bank of brown brick with two stone columns under a heavy cornice
function trustloan(b) {
  const P = pts(b.p), bb = bbox(P), brick = C('#a0523d'), stone = C('#c3b8a2'), stoneD = C('#a89c84'), wood = C('#4a2a1e'), dk = C('#2a2422'), H = 8.6;
  for (const e of edges(P)) { rect(e, 0, e.len, 0, H, 0, brick, T.bare); if (e.nx > -.7) { if (e.len > 4) bays(e, 4.2, sc => { win(e, sc, 1.1, 4.9, 1.6, stone); win(e, sc, 1.1, 1.3, 1.7, stone); }, 1.2); slab(e, 0, e.len, 0, .8, 0, .12, stoneD); } }
  const f = edge([bb.x0, bb.z1], [bb.x0, bb.z0]), Le = f.len, c = Le / 2;
  slab(f, 0, Le, 0, .75, -.1, .7, stone, T.lime); slab(f, 0, Le, 6.05, 6.4, 0, .45, stone, T.lime); slab(f, -.25, Le + .25, 7.15, 7.45, 0, .75, stoneD); for (const s of [.2, .9, Le - 1.2, Le - .5]) slab(f, s, s + .3, 6.85, 7.15, 0, .65, stoneD);
  for (const s of [0, Le - 1.9]) slab(f, s, s + 1.9, 6.4, H + .1, 0, .3, brick, T.bare); slab(f, 1.9, Le - 1.9, 7.45, H + .55, -.4, .14, brick, T.bare); slab(f, 1.8, Le - 1.8, H + .55, H + .8, -.45, .28, stoneD); for (const s of [0, Le - 1.9]) slab(f, s - .08, s + 1.98, H + .1, H + .32, -.4, .4, stoneD);
  for (const s of [1.75, Le - 1.75]) { const q = f.P(s, 0, .34); cyl(q[0], q[2], .46, .46, .75, .95, stone, 12); cyl(q[0], q[2], .37, .31, .95, 5.55, stone, 14); cyl(q[0], q[2], .33, .46, 5.55, 5.8, stone, 12); slab(f, s - .5, s + .5, 5.8, 6.05, -.1, .84, stone); }
  slab(f, c - 2.55, c + 2.55, .75, 3.95, 0, .16, stone, T.lime); slab(f, c - 2.7, c + 2.7, 3.95, 4.55, 0, .26, stone, T.lime);
  rect(f, c + .35, c + 2.15, 1, 3.65, .18, dk); pane(f, c + .42, c + 2.08, 2.75, 3.55, .21); for (const q of [.42, .98, 1.54]) pane(f, c + q, c + q + .5, 1.75, 2.65, .21); rect(f, c + .42, c + 2.08, 1.05, 1.65, .21, wood); // the window is on the left, the door on the right as you face it
  rect(f, c - 1.95, c - .25, .75, 3.65, .18, wood); pane(f, c - 1.85, c - .35, 3, 3.55, .21); rect(f, c - 1.55, c - .65, .8, 2.85, .21, dk); pane(f, c - 1.42, c - .78, 1.35, 2.65, .24);
  slab(f, c - 2.4, c + .1, 0, .5, .7, 1.5, stoneD); slab(f, c - 2.4, c + .1, 0, .25, 1.5, 1.9, stoneD);
  for (const q of [-1.75, 0, 1.75]) win(f, c + q, 1.15, 4.75, 1.25, null, .04); slab(f, c - 2.6, c + 2.6, 4.58, 4.72, 0, .2, stone); roof(P, H); parapet(P, H, H + .35, brick, T.bare);
}

// ---------------------------------------------------------------- towers measured from the aerial photograph of 22 August 2026 (studio/BUILDINGS.md)
// a flat wall of dark glass behind slabs and piers that stand out of it: windows with real depth for two boxes a line
function lattice(e, s0, s1, y0, y1, nf, bay, ww, wh, col, { d = .32, tint = C('#59636b'), back = C('#23282c'), l = T.slab, sill = .5, cut = 1 } = {}) {
  const n = Math.max(1, Math.round((s1 - s0) / bay)), w = (s1 - s0) / n, h = (y1 - y0) / nf, p = (w - ww) / 2, g0 = (h - wh) * sill; rect(e, s0, s1, y0, y1, 0, back);
  for (let f = 0; f < nf; f++) for (let i = 0; i < n * cut; i++) { const q = w / cut, m = i % cut; pane(e, s0 + i * q + (m ? 0 : p), s0 + (i + 1) * q - (m === cut - 1 ? p : 0), y0 + f * h + g0, y0 + f * h + g0 + wh, .04, tint); }
  for (let f = 0; f <= nf; f++) { const a = f ? y0 + (f - 1) * h + g0 + wh : y0, c = f < nf ? y0 + f * h + g0 : y1; slab(e, s0, s1, a, c, 0, d, col, l, col, l); }
  if (ww < w - .05) for (let i = 0; i <= n; i++) slab(e, i ? s0 + i * w - p : s0, i < n ? s0 + i * w + p : s1, y0, y1, 0, d + .02, col, l, col, l);
}
// storeys as bands: a parapet of concrete, a ribbon of glass, thin bars in the glass
function ribbons(e, s0, s1, y0, y1, nf, wh, col, { d = .3, bay = 1.6, tint = C('#59636b'), bar = C('#2c3135') } = {}) {
  lattice(e, s0, s1, y0, y1, nf, 1e3, s1 - s0, wh, col, { d, tint, sill: .72, cut: Math.max(1, Math.round((s1 - s0) / 3.2)) }); const h = (y1 - y0) / nf, g0 = (h - wh) * .72, n = Math.round((s1 - s0) / bay);
  if (!LOW) for (let f = 0; f < nf; f++) for (let i = 1; i < n; i++) { const q = s0 + (s1 - s0) * i / n; rect(e, q - .04, q + .04, y0 + f * h + g0, y0 + f * h + g0 + wh, .07, bar); }
}
const plain = (e, s0, s1, y0, y1, col) => slab(e, s0, s1, y0, y1, 0, .34, col, T.slab, col, T.slab);
const mast = (x0, z0, x1, z1, y, h, col) => box(x0, z0, x1, z1, y, y + h, col, T.metal);

// Victoria Tower, 1855 Victoria Avenue: twelve storeys, each a band of ribbed beige concrete over a brown ribbon of glass
function victower(b) {
  const P = pts(b.p), bb = bbox(P), beige = C('#c9bfa6'), H = 42;
  for (const e of edges(P)) { rect(e, 0, e.len, 0, 4.2, 0, C('#a89f8b'), T.slab); bays(e, 4, (sc, w) => pane(e, sc - w / 2 + .5, sc + w / 2 - .5, .5, 3.3, .05), 2); ribbons(e, 0, e.len, 4.2, H, 12, 1.25, beige, { tint: C('#6f665a'), bar: C('#3b352e') }); }
  roof(P, H); mast(bb.x0 + 3, bb.z0 + 3, bb.x1 - 4, bb.z1 - 6, H, 3.6, C('#d9d9d2')); mast(bb.cx - 2, bb.cz - 3, bb.cx + 2, bb.cz + 1, H + 3.6, 2.2, C('#7e868a'));
}
// Chateau Tower, 1920 Broad Street: a car park in stripes, over it cream bands and black ribbons between blank corner strips
function chateau(b) {
  const P = pts(b.p), bb = bbox(P), cream = C('#e2dccb'), sand = C('#b8ab90'), black = C('#2b2b2b'), H = 50, Q = rectP(bb.x0 + 2.5, bb.z0 + 1, bb.x1 - 1, bb.z1 - 4);
  for (const e of edges(P)) { rect(e, 0, e.len, 0, 11.5, 0, sand, T.slab); if (e.len < 9) continue; if (e.nx > .7) ribbons(e, 0, e.len, 0, 11.5, 4, 1.15, cream, { tint: C('#33383b'), bay: 6 }); else for (const y of [2.9, 5.8, 8.7]) rect(e, 0, e.len, y, y + .08, .03, C('#8a7f6a')); }
  ring(P, 11.2, 12.3, .15, sand, { l: T.slab }); roof(P, 11.5);
  for (const e of edges(Q)) { rect(e, 0, e.len, 11.5, 14, -.8, black); const c = e.len * .13; ribbons(e, c, e.len - (Math.abs(e.nz) > .7 ? c : 0), 14, H, 13, 1.35, cream, { tint: C('#41464a') }); plain(e, 0, c, 11.5, H, sand); if (Math.abs(e.nz) > .7) plain(e, e.len - c, e.len, 11.5, H, sand); }
  ring(Q, H - .3, H + .9, .36, sand, { l: T.slab }); roof(Q, H); mast(bb.x0 + 9, bb.z0 + 8, bb.x0 + 24, bb.z0 + 20, H, 3, C('#9b978c')); for (const [x, z] of [[27, 12], [30, 18], [25, 24]]) { cyl(bb.x0 + x, bb.z0 + z, .12, .12, H, H + 2.2, black, 6); cyl(bb.x0 + x, bb.z0 + z, 1.3, .3, H + 2.2, H + 2.7, cream, 10); }
}
// Grenfell Tower, 1945 Hamilton Street: nine storeys of square windows in beige concrete, on legs over a car park
function grenfell(b) {
  const P = pts(b.p), bb = bbox(P), beige = C('#d2cabb'), pale = C('#d6ccb6'), dk = C('#2c2d2c'), H = 46.5, Q = rectP(bb.x0 + 1.5, bb.z0 + 9.5, bb.x1 - 2, bb.z1 - 3.5);
  for (const e of edges(P)) { if (e.nx > .7) lattice(e, 0, e.len, 0, 12.4, 4, e.len / 11, 1.35, .95, beige, { d: .15, tint: dk, back: dk }); else if (e.nz > .7 || e.nx < -.7) ribbons(e, 0, e.len, 0, 12.4, 4, 1.2, beige, { tint: dk, bay: 7, bar: beige }); else rect(e, 0, e.len, 0, 12.4, 0, beige, T.slab); }
  ring(P, 12.1, 13.2, .12, beige, { l: T.slab }); roof(P, 12.4);
  soffit(Q, 16, beige); walls(rectP(bb.cx - 6, bb.cz - 5, bb.cx + 6, bb.cz + 8), 12.4, 16, beige, T.slab); for (const e of edges(Q)) { const n = 4; for (let i = 0; i < n; i++) { const q = e.P(.7 + (e.len - 1.4) * i / (n - 1), 0, -.7); box(q[0] - .6, q[2] - .6, q[0] + .6, q[2] + .6, 12.4, 16, pale, T.slab); }
    lattice(e, 0, e.len, 16, H, 9, 2.75, 1.95, 1.85, beige, { tint: C('#4c5459') }); }
  ring(Q, H - .2, H + .5, .34, beige, { l: T.slab }); roof(Q, H); mast(bb.cx - 8, bb.cz - 3, bb.cx + 8, bb.cz + 6, H, 3.4, beige);
}
// TD Building, 1914 Hamilton Street: brown black metal, ribbons with pale blinds, two blank storeys at the top. Its sign is not shown: no free picture of it
function tdtower(b) {
  const P = pts(b.p), bb = bbox(P), brown = C('#1f1b19'), H = 55;
  for (const e of edges(P)) { rect(e, 0, e.len, 0, 8, 0, C('#1f1e1d')); bays(e, 4.6, (sc, w) => { pane(e, sc - w / 2 + .3, sc + w / 2 - .3, .4, 7.2, .05); slab(e, sc - w / 2 - .3, sc - w / 2 + .3, 0, 8, 0, .5, brown, T.metal); });
    ribbons(e, 0, e.len, 8, H - 1.6, 12, 1.5, brown, { tint: C('#2e2a25'), d: .18, bay: 1.5, bar: C('#1f1c1a') }); slab(e, 0, e.len, H - 1.6, H, 0, .2, C('#241f1c'), T.metal); }
  roof(P, H); ring(P, H - .3, H + .4, .2, C('#241f1c'), { l: T.metal }); mast(bb.cx - 8, bb.cz - 6, bb.cx + 8, bb.cz + 6, H, 2.4, C('#6d675e'));
}
// The Hamilton, 1867 Hamilton Street: a ribbed three storey base, ten white bands, a white strip in the middle of the east side
function thehamilton(b) {
  const P = pts(b.p), bb = bbox(P), white = C('#f1f0ec'), rib = C('#655c50'), dk = C('#2a2a2a'), H = 43.5;
  for (const e of edges(P)) { rect(e, 0, e.len, 0, 3.6, 0, dk); bays(e, 4.3, (sc, w) => { pane(e, sc - w / 2 + .3, sc + w / 2 - .3, .3, 3.2, .05); }); slab(e, 0, e.len, 3.6, 12, 0, .1, rib, T.slab); for (let q = .4; q < e.len; q += LOW ? 1.6 : .8) slab(e, q - .12, q + .12, 3.6, 12, .1, .32, C('#837869'), T.plain, rib, T.plain);
    const m = e.len / 2; if (Math.abs(e.nx) > .7) { ribbons(e, 0, m - 2, 12, H, 10, 1.45, white); ribbons(e, m + 2, e.len, 12, H, 10, 1.45, white); plain(e, m - 2, m + 2, 12, H, white); for (let f = 0; f < 10; f++) pane(e, m - .3, m + .3, 13.3 + f * 3.15, 14.3 + f * 3.15, .37); } else ribbons(e, 0, e.len, 12, H, 10, 1.45, white); }
  roof(P, H); ring(P, H - .2, H + .4, .34, white, { l: T.slab }); mast(bb.x0 + 14, bb.z0 + 3, bb.x0 + 32, bb.z0 + 13, H, 6, C('#dcd8cd'));
}
// 1901 Victoria Avenue: a cream slab of flats, pairs of windows between flat piers, a dark ground floor
function vic1901(b) {
  const P = pts(b.p), bb = bbox(P), cream = C('#d9d1bd'), H = 38;
  for (const e of edges(P)) { rect(e, 0, e.len, 0, 4.4, 0, C('#3a3733')); bays(e, 4, (sc, w) => pane(e, sc - w / 2 + .4, sc + w / 2 - .4, .5, 3.7, .05)); slab(e, 0, e.len, 4.4, 5.2, 0, .4, cream, T.slab); const c = Math.abs(e.nz) > .7 ? 3.4 : 1; plain(e, 0, c, 5.2, H, cream); plain(e, e.len - c, e.len, 5.2, H, cream); lattice(e, c, e.len - c, 5.2, H, 10, 3.4, 2.1, 1.75, cream, { d: .3 }); }
  roof(P, H); ring(P, H - .2, H + .7, .34, cream, { l: T.slab }); mast(bb.cx - 3, bb.cz + 6, bb.cx + 3, bb.cz + 12, H, 3.6, C('#e4e0d4'));
}
// Conexus Plaza, 1801 Hamilton Street: a cut-cornered tower in a grid of red granite, its top storey all glass; a low red wing beside it
function conexusplaza(b) {
  const F = pts(b.p), red = C('#a35645'), dk = C('#1f2528'), H = 41.4, Q = clean([[214, -206], [213, -236.1], [226.1, -248.6], [238.9, -249.9], [250.7, -249.9], [251.2, -208.7], [244.7, -202.1]]), A = pts(Q.flat());
  for (const e of edges(F)) { rect(e, 0, e.len, 0, 8, 0, red, T.slab); if (e.len > 6) bays(e, 4, (sc, w) => pane(e, sc - w / 2 + .5, sc + w / 2 - .5, .6, 3.6, .05), 1); } roof(F, 8); ring(F, 7.6, 8.6, .12, red, { l: T.slab });
  for (const e of edges(A)) { const n = Math.max(1, Math.round(e.len / 6.2)); lattice(e, 0, e.len, .4, H - 7.4, 9, e.len / n, e.len / n - .6, 2.75, red, { d: .35, tint: C('#4d5a62'), back: dk, cut: 3 }); curtain(e, 0, e.len, H - 7.4, H - .2, 1.8, 3.6, { tint: C('#4d5a62'), span: dk, bar: dk, sh: .2, d: -.3 }); }
  roof(A, H - 7.4, C('#6d3d32'), T.slab); ring(A, H - .3, H + .3, .05, C('#8b9296'), { l: T.metal }); roof(A, H); const bb = bbox(A); mast(bb.cx - 7, bb.cz - 5, bb.cx + 7, bb.cz + 5, H, 3, C('#aab4bc'));
}
// Alvin Hamilton Building, Hamilton Street: a square tower of green glass in bands with a grey crown, in the south-west of a long two storey block
function alvin(b) {
  const P = pts(b.p), bb = bbox(P), grey = C('#a7abab'), dk = C('#20302e'), H = 43, Q = rectP(bb.x0 + 11, bb.z1 - 33.5, bb.x0 + 43, bb.z1 - 2.5);
  for (const e of edges(P)) { rect(e, 0, e.len, 0, 9, 0, C('#8f9494'), T.slab); if (e.len > 5) for (const y of [.8, 5.2]) { rect(e, .6, e.len - .6, y, y + 2.6, .02, dk); bays(e, 3, (sc, w) => pane(e, sc - w / 2 + .06, sc + w / 2 - .06, y + .05, y + 2.55, .05, C('#7fa39a')), .6); } } ring(P, 8.4, 9.5, .15, grey, { l: T.slab }); roof(P, 9);
  for (const e of edges(Q)) { ribbons(e, 0, e.len, 9, H - 7, 8, 1.95, C('#7fa598'), { tint: C('#2f5f58'), d: .12, bay: 1.6, bar: dk }); slab(e, 0, e.len, H - 7, H, 0, .2, grey, T.metal); }
  roof(Q, H); mast(bb.x0 + 20, bb.z1 - 26, bb.x0 + 34, bb.z1 - 14, H, 3, C('#8e9495'));
}
// Ramada Plaza, 1818 Victoria Avenue: a thin slab between white end walls, brown bays between white fins, a blank lift shaft; red sloped canopies on the street
function ramada(b) {
  const P = pts(b.p), bb = bbox(P), white = C('#e3e0d6'), brown = C('#8f7a5d'), grey = C('#55565a'), red = C('#a8201f'), H = 38, Q = rectP(339, 53, 383, 70), y0 = 7;
  for (const e of edges(P)) { rect(e, 0, e.len, 0, y0 - 1, 0, e.nx > .7 ? grey : C('#cdc4b1'), T.slab); if (e.nz > .7) { bays(e, 4.4, (sc, w, i, n) => { if (i > n - 5) return; pane(e, sc - w / 2 + .4, sc + w / 2 - .4, .4, 2.9, .05); }); bays(e, 5.2, (sc, w, i, n) => { if (i > n - 5) return; poly([e.P(sc - w / 2 + .5, 3.1, 1.9), e.P(sc + w / 2 - .5, 3.1, 1.9), e.P(sc + w / 2 - .5, 6.6, .1), e.P(sc - w / 2 + .5, 6.6, .1)], [e.nx, .5, e.nz], red, T.metal); for (const k of [-1, 1]) { const s = sc + k * (w / 2 - .5); poly([e.P(s, 3.1, 0), e.P(s, 3.1, 1.9), e.P(s, 6.6, .1)], [e.tx * k, 0, e.tz * k], red, T.metal); } }); } }
  roof(P, y0 - 1); ring(P, y0 - 1.4, y0 - .5, .1, C('#8d877b'), { l: T.slab });
  for (const e of edges(Q)) { if (Math.abs(e.nx) > .7) { plain(e, 0, e.len, y0 - 1, H, white); if (e.nx > 0) slab(e, e.len * .36, e.len * .64, y0 - 1, H - 4, .3, .4, grey, T.metal); continue; }
    lattice(e, 0, e.len, y0, H, 11, e.len / 10, 2.6, 1.35, brown, { d: .16, tint: C('#5b6064') }); for (let i = 0; i <= 10; i++) { const q = e.len * i / 10; slab(e, Math.max(0, q - .2), Math.min(e.len, q + .2), y0 - 1, H - 7, 0, 1, white, T.slab); slab(e, Math.max(0, q - .25), Math.min(e.len, q + .25), H - 7, H, 0, 1.5, white, T.slab); }
    for (let i = 0; i < 10; i++) for (const y of [H - 6.2, H - 3.2]) slab(e, e.len * i / 10 + .3, e.len * (i + 1) / 10 - .3, y, y + 1, .2, 1.2, brown, T.slab);
    if (e.nz > .7) slab(e, e.len * .5 - 2.6, e.len * .5 + 2.6, y0 - 1, H + 3, -1, 2, white, T.slab); }
  roof(Q, H); ring(Q, H - .2, H + .4, .34, white, { l: T.slab }); mast(358.4, 62, 363.6, 69, H, 3, white);
}
// DoubleTree, 1975 Broad Street: a slab whose rooms look out sideways like the teeth of a saw, a mauve and cream stair tower at its east end, low wings
function doubletree(b) {
  const P = pts(b.p), mauve = C('#93808f'), cream = C('#d5ccb8'), dk = C('#3a3836'), H = 38, y0 = 8, low = C('#6d6668');
  for (const e of edges(P)) { rect(e, 0, e.len, 0, 6.4, 0, low, T.slab); if (e.len > 6) { bays(e, 3.4, (sc, w) => pane(e, sc - w / 2 + .5, sc + w / 2 - .5, .7, 3, .05), 1); slab(e, 0, e.len, 3.6, 4.2, 0, .25, mauve, T.plain); } } roof(P, 6.4); ring(P, 5.9, 7, .12, mauve);
  const Q = rectP(428, 51.5, 458, 70), n = 11, nf = 11, fh = (H - y0) / nf;
  for (const e of edges(Q)) { rect(e, 0, e.len, 6.4, H, 0, dk); if (Math.abs(e.nz) < .7) { plain(e, 0, e.len, 6.4, H, cream); continue; }
    const w = e.len / n; for (let i = 0; i < n; i++) { const a = i * w, c = a + w, q = a + w * .3; for (let f = 0; f < nf; f++) { const y = y0 + f * fh, A = e.P(a, y, .1), B = e.P(q, y, 1.7), D = e.P(c, y, .1), up = (p, h) => [p[0], p[1] + h, p[2]], nn = (p, r) => { const x = r[0] - p[0], z = r[2] - p[2], k = e.nx * z - e.nz * x > 0 ? 1 : -1; const m = [z, 0, -x]; return m[0] * e.nx + m[2] * e.nz > 0 ? m : [-z, 0, x]; };
        poly([A, B, up(B, .95), up(A, .95)], nn(A, B), cream, T.slab); poly([up(A, .95), up(B, .95), up(B, fh), up(A, fh)], nn(A, B), C('#6a6262'), T.plain); poly([B, D, up(D, .95), up(B, .95)], nn(B, D), f & 1 ? cream : cream.map(v => v * .93), T.slab); glass([up(B, .95), up(D, .95), up(D, fh - .3), up(B, fh - .3)], nn(B, D), C('#5b6064')); poly([up(B, fh - .3), up(D, fh - .3), up(D, fh), up(B, fh)], nn(B, D), dk, T.plain); } } 
    slab(e, 0, e.len, H - .1, H + 1.1, 0, 1.5, mauve); slab(e, 0, e.len, 6.4, y0, 0, 1.2, dk); }
  roof(Q, H); const K = rectP(456, 50, 468.5, 71.5), KH = H + 5; for (const e of edges(K)) { rect(e, 0, e.len, 0, KH, 0, cream, T.slab); const m = 5; for (let i = 0; i < m; i++) if (i % 2 === 0) slab(e, e.len * (i + .1) / m, e.len * (i + .9) / m, 0, KH - (i === 4 ? 3.9 : 10), 0, .25, mauve, T.slab); slab(e, 0, e.len, KH - 4, KH, 0, .26, mauve, T.slab); } roof(K, KH); mast(459, 54, 465, 60, KH, 1.8, C('#c9ccce')); mast(436, 55, 444, 60, H, 2, C('#b9bdc0'));
}

// Canada Life building on Scarth Street, across from Victoria Park: pale granite piers over dark green glass, stepping up from the south in three levels
function canlifetower(b) {
  const P = pts(b.p), gran = C('#cbc8c3'), dk = C('#1b2322'), tint = C('#456a88'), span = C('#2b4256'), bar = C('#46524f'), X1 = 143.9, Z0 = -76.2, F = 3.75;
  const part = (Q, y0, top, head_) => { for (const e of edges(Q)) { if (e.nz < -.7 && e.a[1] < Z0 + 1) continue; const head = head_; // glass between piers, near the top a belt of granite, over it square windows or blank panels
      const n = Math.max(1, Math.round(e.len / 5.6)), w = e.len / n, g1 = top - head; if (g1 > y0 + .5) curtain(e, 0, e.len, y0, g1, 1.4, F, { tint, span, bar, sh: .22, bars: .02 });
      slab(e, 0, e.len, g1, g1 + .9, 0, .3, gran, T.slab); if (head > 6) slab(e, 0, e.len, g1 + .9, top, 0, .3, gran, T.slab); else { pane(e, 0, e.len, g1 + .9, top - .9, .04, tint); slab(e, 0, e.len, top - .9, top, 0, .3, gran, T.slab); }
      for (let i = 0; i <= n; i++) slab(e, Math.max(0, i * w - .55), Math.min(e.len, i * w + .55), y0, top, 0, .34, gran, T.slab); }
    ring(Q, top - .25, top + .35, .4, C('#6d6f6e'), { l: T.metal }); roof(Q, top); };
  for (const e of edges(P)) { if (e.nz < -.7) continue; rect(e, 0, e.len, 0, 5, 0, dk); bays(e, 4.2, (sc, w) => { pane(e, sc - w / 2 + .4, sc + w / 2 - .4, .3, 3.7, .05); slab(e, sc - w / 2 - .4, sc - w / 2 + .4, 0, 5, 0, .25, gran, T.slab); }); slab(e, 0, e.len, 4, 5, 0, .3, gran, T.slab); } roof(P, 5);
  part([[116, Z0], [X1, Z0], [X1, -20], [116, -20]], 5, 22.2, 1.4);
  part([[116.1, Z0], [X1 - .1, Z0], [X1 - .1, -29.5], [139.4, -29.5], [139.4, -24], [116.1, -24]], 22.2, 26.6, 4.3);
  // to 12th Avenue the two outer bays stop lower than the three in the middle (Openverse: Regina Saskatchewan, kevinmklerks)
  for (const x of [116.2, X1 - 5.8]) part([[x, Z0], [x + 5.6, Z0], [x + 5.6, Z0 + 9], [x, Z0 + 9]], 26.6, 29.8, 1.4);
  part([[121.8, Z0], [X1 - 5.8, Z0], [X1 - 5.8, Z0 + 9], [X1 - .2, Z0 + 9], [X1 - .2, -40], [139.6, -40], [139.6, -35.8], [134.6, -35.8], [134.6, -31.5], [121, -31.5], [121, -36], [116.2, -36], [116.2, Z0 + 9], [121.8, Z0 + 9]], 26.6, 35, 8.1);
  { const e = edge([116, Z0 - .5], [X1, Z0 - .5]), w = e.len / 5, S = (a, c, y0, y1) => slab(e, a, c, y0, y1, -.6, .34, gran, T.slab); // five unbroken columns of glass
    for (let i = 0; i < 5; i++) { const out = i === 0 || i === 4, top = out ? 29.8 : 35.3, a = i * w, c = a + w; if (out || i === 2) curtain(e, a, c, 9, top - 1.2, 1.4, F, { tint, span, bar, sh: .22, bars: .02 }); else { curtain(e, a, c, 9, 29.6, 1.4, F, { tint, span, bar, sh: .22, bars: .02 }); S(a, c, 29.6, 30.6); pane(e, a, c, 30.6, top - 1.2, .04, tint); } S(a, c, top - 1.2, top); }
    for (let i = 0; i <= 5; i++) S(Math.max(0, i * w - .55), Math.min(e.len, i * w + .55), 9, i % 5 ? 35.3 : 29.8); }
  { const gr = C('#3c3f42'), e = edge([112, -77.4], [X1, -77.4]), n = 5, w = e.len / n, teal = C('#5d8f8c'); rect(e, 0, e.len, 0, 9, 0, gr, T.slab);
    for (let i = 0; i < n; i++) { const m = (i + .5) * w; pane(e, m - 2.2, m + 2.2, .4, 3.4, .05); pane(e, m - 2.2, m + 2.2, 4.9, 7.5, .05, teal); for (const k of [-.75, .75]) rect(e, m + k - .04, m + k + .04, 4.9, 7.5, .08, dk); rect(e, m - 2.2, m + 2.2, 6.2, 6.28, .08, dk); const G = [e.P(m - 2.4, 3.3, 2), e.P(m + 2.4, 3.3, 2), e.P(m + 2.4, 4.4, .1), e.P(m - 2.4, 4.4, .1)]; glass(G, [0, .85, -.5], teal); poly(G.map(q => [q[0], q[1] - .04, q[2]]), [0, -.85, .5], teal, T.plain); }
    for (let i = 0; i <= n; i++) slab(e, Math.max(0, i * w - .7), Math.min(e.len, i * w + .7), 0, 8.4, 0, .25, gr, T.slab); slab(e, 0, e.len, 8.4, 9, -1.2, .6, gr, T.slab);
    for (const x of [112, X1]) { const s = edge(x > 120 ? [x + .02, -76.2] : [x - .02, -77.4], x > 120 ? [x + .02, -77.4] : [x - .02, -76.2]); rect(s, 0, s.len, 0, 9, 0, gr, T.slab); }
    // glazed footbridge over the avenue to Hill Centre III
    const A = [141.6, -77.2], B = [157.6, -102.6], u = edge(A, B), q = edge([B[0] + u.nx * -3.4, B[1] + u.nz * -3.4], [A[0] + u.nx * -3.4, A[1] + u.nz * -3.4]), pale = C('#a9a9a4'), y = 5.6; for (const s of [u, q]) { rect(s, 0, s.len, y, y + 1, 0, pale, T.metal); rect(s, 0, s.len, y + 3.2, y + 3.9, 0, pale, T.metal); bays(s, 5, (sc, w) => { for (const k of [-1, 1]) pane(s, sc + k * w / 4 - w / 4 + .06, sc + k * w / 4 + w / 4 - .06, y + 1, y + 3.2, 0, C('#76909c')); rect(s, sc - w / 2 - .14, sc - w / 2 + .14, y, y + 3.9, .06, pale); }); }
    const K = [A, B, q.a, q.c]; soffit_(K, y, pale); roof(K, y + 3.9); }
  mast(122, -66, 136, -52, 35, 2.6, C('#a9aaa7'));
}
// RBC, 11th Avenue and Hamilton Street: eight storeys of pale grey metal bands and dark ribbons. Its signs are not shown: no free picture of them
function rbc(b) {
  const P = clean(pts(b.p), 3.5), bb = bbox(P), grey = C('#b9bec1'), dk = C('#23282c'), H = 35;
  for (const e of edges(P)) { rect(e, 0, e.len, 0, 4.4, 0, dk); bays(e, 5, (sc, w) => { pane(e, sc - w / 2 + .3, sc + w / 2 - .3, .3, 3.9, .05); slab(e, sc - w / 2 - .35, sc - w / 2 + .35, 0, 4.4, 0, .3, grey, T.metal); }); ribbons(e, 0, e.len, 4.4, H, 8, 1.7, grey, { tint: C('#39434a'), d: .2, bay: 1.7 }); }
  ring(P, H - .3, H + .5, .22, grey, { l: T.metal }); roof(P, H); mast(bb.cx - 12, bb.cz - 6, bb.cx + 1, bb.cz + 6, H, 4.2, C('#e2e4e3'));
}
// Canada Post, Saskatchewan Drive: a cream block with bands of green sheet metal towards the railway, a set back top storey, a stair tower at the back, and a long low wing
function canadapost(b) {
  const P = pts(b.p), cream = C('#d6cdb8'), green = C('#1f9a68'), greenD = C('#1a8459'), strip_ = C('#a9aaa0'), dk = C('#2d3230'), H = 20.5, Q = pts([-39.7, -493, 12.6, -500.5, 25.3, -454.6, -32, -438.8, -43.4, -472.3]);
  for (const e of edges(P)) { rect(e, 0, e.len, 0, 5, 0, cream, T.bare); if (e.nz > .5) bays(e, 7, (sc, w) => { pane(e, sc - 1.4, sc + 1.4, 1.2, 3, .05); }); } ring(P, 4.7, 5.3, .12, cream); roof(P, 5);
  for (const e of edges(Q)) { rect(e, 0, e.len, 0, H, 0, cream, T.slab); if (e.len < 30) continue; const a = 1, c = e.len - (Math.abs(e.nz) > .7 ? 3.5 : 6), n = 4, y0 = 2.6, h = (H - 1.8 - y0) / n;
    for (let f = 0; f < n; f++) { const y = y0 + f * h; rect(e, a, c, y, y + h * .56, .34, f & 1 ? greenD : green, T.plain); rect(e, a, c, y + h * .56, y + h, .3, strip_, T.metal); const m = Math.round((c - a) / 6.5), w = (c - a) / m; for (let i = 0; i < m; i++) for (const k of [-1, 1]) pane(e, a + (i + .5) * w + k * .7 - .5, a + (i + .5) * w + k * .7 + .5, y + h * .68, y + h * .9, .36, dk); }
    bays(e, 8, sc => pane(e, sc - .9, sc + .9, .5, 1.7, .05)); }
  ring(Q, H - .4, H + .3, .3, cream); roof(Q, H);
  const U = offset(Q, -3.5); for (const e of edges(U)) { rect(e, 0, e.len, H, H + 4, 0, cream, T.slab); bays(e, 4, sc => pane(e, sc - 1, sc + 1, H + 1.2, H + 2.6, .05)); } ring(U, H + 3.7, H + 4.2, .7, cream); roof(U, H + 4.1);
  const S = pts([-32, -438.8, -22, -441.6, -24.5, -451, -34.8, -447.6]); for (const e of edges(S)) { rect(e, 0, e.len, 0, H + 8.5, .15, cream, T.slab); } roof(offset(S, .15), H + 8.5);
  { const e = edge([12.6, -500.5], [25.3, -454.6]), q = e.P(6, 0, -6); mast(q[0] - 5, q[2] - 4, q[0] + 5, q[2] + 4, H + 4, 3.6, cream); }
}
// car parks: open decks, concrete parapets over dark gaps, a glass stair in the longest side
function parkade(b) {
  const P = pts(b.p), V = clean(P, 2), n = Math.max(2, Math.round((b.i === 13291 ? 12.9 : b.h) / 3.1)), h = 3.1, H = n * h, conc = C('#c3bcad'), dk = C('#1e2021'), top = edges(V).reduce((m, e) => e.len > m.len ? e : m);
  for (const e of edges(V)) { rect(e, 0, e.len, 0, H, -.5, dk); for (let k = 1; k <= n; k++) slab(e, 0, e.len, k * h - .35, k * h + (k === n ? 1 : .85), -.5, .12, conc, T.slab, conc, T.slab); if (e.len > 8) bays(e, 8, (sc, w) => slab(e, sc - w / 2 - .3, sc - w / 2 + .3, 0, H, -.5, .05, conc, T.slab), .4); slab(e, e.len - .5, e.len, 0, H, -.5, .1, conc, T.slab); }
  roof(V, H);
  if (top.len > 40) for (const k of [.2, .82]) { const s = top.len * k; for (const q of [-1, 1]) slab(top, s + q * 2.4 - .2, s + q * 2.4 + .2, 0, H + 3.4, 0, 1.6, conc, T.slab); curtain(top, s - 2.2, s + 2.2, 0, H + 3, 1.5, h, { tint: C('#8fb0a4'), span: C('#7a9990'), bar: C('#4d6b60'), sh: .12, d: 1.4 }); poly([top.P(s - 2.6, H + 3.4, 1.6), top.P(s + 2.6, H + 3.4, 1.6), top.P(s + 2.6, H + 3.4, -3), top.P(s - 2.6, H + 3.4, -3)], [0, 1, 0], C('#3f8f6c'), T.metal); }
}
// NCO building, Albert Street and Victoria Avenue: black glass between pale ribs, standing on a screen of close concrete fins over an open ground floor
function nco(b) {
  const P = pts(b.p), bb = bbox(P), pale = C('#d9cfb8'), dk = C('#17191b'), H = 46, y0 = 11.5;
  for (const e of edges(P)) { rect(e, 0, e.len, 0, y0, -.9, dk); pane(e, .5, e.len - .5, .3, 3.8, -.8); slab(e, 0, e.len, 4.2, 4.9, -.9, .5, pale, T.slab); slab(e, 0, e.len, y0 - 1.1, y0, -.9, .5, pale, T.slab); const n = Math.round(e.len / 1.5); for (let i = 0; i <= n; i++) { const q = e.len * i / n; slab(e, Math.max(0, q - .35), Math.min(e.len, q + .35), i % 4 ? 4.9 : 0, y0 - 1.1, -.4, .45, pale, T.slab); }
    curtain(e, 0, e.len, y0, H - 1.4, 1.55, 3.7, { tint: C('#5c6b67'), span: C('#46534f'), bar: C('#39423f'), sh: .32, bars: .03 }); const m = Math.round(e.len / 6.2); for (let i = 0; i <= m; i++) { const q = e.len * i / m; slab(e, Math.max(0, q - .24), Math.min(e.len, q + .24), y0, H, 0, .5, pale, T.slab); } slab(e, 0, e.len, H - 1.4, H + .3, 0, .5, pale, T.slab); }
  roof(P, H); mast(bb.cx - 5, bb.cz - 9, bb.cx + 5, bb.cz + 5, H, 4, dk);
}
// the white block on Smith Street behind City Hall: three storeys of white panels with ribbon windows over a dark ground floor
function smithwhite(b) {
  const P = pts(b.p), bb = bbox(P), white = C('#e6e9ea'), dk = C('#2a2f33'), H = 17;
  for (const e of edges(P)) { rect(e, 0, e.len, 0, 4, -.8, dk); pane(e, .5, e.len - .5, .4, 3.4, -.7); bays(e, 7, (sc, w) => slab(e, sc - w / 2 - .3, sc - w / 2 + .3, 0, 4, -.8, 0, white, T.metal)); slab(e, 0, e.len, 4, H, -.8, 0, white, T.metal);
    const seg = e.len > 30 ? [[.05, .3], [.34, .44], [.56, .74], [.78, .95]] : [[.08, .46], [.54, .92]]; for (let f = 0; f < 3; f++) for (const [a, c] of seg) { const y = 5.4 + f * 3.9; rect(e, e.len * a, e.len * c, y, y + 1.5, .03, dk); const m = Math.round(e.len * (c - a) / 1.8); for (let i = 0; i < m; i++) pane(e, e.len * (a + (c - a) * i / m) + .05, e.len * (a + (c - a) * (i + 1) / m) - .05, y + .05, y + 1.45, .06, C('#46525a')); } if (e.len > 30) slab(e, e.len * .46, e.len * .54, 0, H + .4, 0, .5, C('#b9bdc0'), T.metal); }
  ring(P, H - .1, H + .6, .05, white); roof(P, H); mast(bb.x0 + 3, bb.z1 - 22, bb.x1 - 6, bb.z1 - 9, H, 4, C('#b8c6cf'));
}
// Albert Street beside City Hall: upright cream ribs with narrow glass between them, red brick at the corners
function ribbed(b) {
  const P = pts(b.p), bb = bbox(P), cream = C('#ddd5c1'), brick = C('#7a4338'), dk = C('#3a3d3e'), H = 20;
  for (const e of edges(P)) { rect(e, 0, e.len, 0, H, 0, brick, T.bare); if (e.len < 14) continue; const c = 3, L = e.len - 2 * c, n = Math.round(L / 2.4), w = L / n; rect(e, c, e.len - c, 3.6, H - 1.2, .04, dk); rect(e, c, e.len - c, 0, 3.6, .04, cream, T.slab);
    for (let i = 0; i < n; i++) { const q = c + i * w; for (let f = 0; f < 4; f++) pane(e, q + w * .3, q + w * .7, 4.2 + f * 3.8, 6.8 + f * 3.8, .09); for (const k of [.15, .85]) slab(e, q + w * k - w * .15, q + w * k + w * .15, 3.6, H - 1.2, .04, .4, cream, T.slab); if (i % 2) pane(e, q + .3, q + w - .3, .8, 2.8, .08); } slab(e, c, e.len - c, H - 1.2, H, 0, .42, cream, T.slab); }
  ring(P, H - .1, H + .5, .1, cream); roof(P, H); mast(bb.x0 + 9, bb.z0 + 12, bb.x1 - 9, bb.z0 + 22, H, 3, C('#a9adae'));
}
// Court House, Victoria Avenue: a low hall of pale stone, tall narrow openings between flat piers under a deep blank band
function court(b) {
  const P = pts(b.p), bb = bbox(P), stone = C('#ddd6c6'), dk = C('#33373a'), H = 12.5;
  for (const e of edges(P)) { rect(e, 0, e.len, 0, H, 0, stone, T.slab); const n = Math.round((e.len - 5) / 3), w = (e.len - 5) / n; for (let i = 0; i < n; i++) { const a = 2.5 + i * w; if (e.nz > .7 && i % 5 !== 2) { pane(e, a + w * .3, a + w * .7, 6, 8.4, .05); continue; } rect(e, a + w * .22, a + w * .78, 1, 8.8, .03, dk); for (const [y, h] of [[1.1, 3.4], [4.9, 3.8]]) pane(e, a + w * .25, a + w * .75, y, y + h, .07); slab(e, a - w * .12, a + w * .12, 0, 9, 0, .45, stone, T.slab); } slab(e, 0, e.len, 9, H + .5, 0, .6, stone, T.slab); slab(e, 0, e.len, 0, .8, 0, .5, stone, T.slab); }
  roof(P, H); mast(bb.cx - 20, bb.cz - 7, bb.cx + 20, bb.cz + 7, H, 2.2, C('#c9ccca')); const f = facing(P, 0, -1); slab(f, f.len / 2 - 6, f.len / 2 + 6, 4.2, 4.8, .5, 3.4, stone);
}
// Land Titles Building, Victoria Avenue and Cornwall Street: dark red brick under a heavy white entablature, round headed windows above, square ones below, a white doorway with a balcony, a green lantern on the roof
function landtitles(b) {
  const P = pts(b.p), bb = bbox(P), brick = C('#7b4439'), white = C('#e4e0d6'), H = 13;
  for (const e of edges(P)) { rect(e, 0, e.len, 0, 1.7, 0, C('#cfcac0'), T.slab); rect(e, 0, e.len, 1.7, 10, 0, brick, T.bare); slab(e, 0, e.len, 1.6, 1.9, 0, .2, white); const front = e.nz < -.7;
    bays(e, front ? 6.4 : 5.6, (sc, w, i, n) => { const mid = front && i === (n - 1) / 2; if (!mid) win(e, sc, 1.9, 2.7, 2.7, white, .05); archWin(e, sc, 2.5, 6.5, 8, null, .05); slab(e, sc - 1.5, sc + 1.5, 6.2, 6.5, 0, .25, white); slab(e, sc - w / 2 - .7, sc - w / 2 + .7, 1.9, 9.4, 0, .5, brick, T.bare); slab(e, sc - w / 2 - .85, sc - w / 2 + .85, 9.4, 10, 0, .62, white); }, 1);
    if (front) { const m = e.len / 2; for (const k of [-1, 1]) slab(e, m + k * 1.7 - .4, m + k * 1.7 + .4, 1.7, 5.6, 0, .7, white); pane(e, m - 1.2, m + 1.2, 1.8, 4.9, .1); slab(e, m - 2.3, m + 2.3, 5.1, 5.7, 0, 1.2, white); slab(e, m - 2.1, m + 2.1, 5.7, 6.6, .9, 1.1, white); for (let k = 0; k < 6; k++) slab(e, m - 2.6, m + 2.6, 0, 1.7 - k * .28, 0, .8 + k * .45, C('#cfcac0'), T.slab, C('#cfcac0'), T.slab); for (const k of [-3.3, 3.3]) { const p = e.P(m + k, 0, 2.6); cyl(p[0], p[2], .09, .07, 0, 2.7, C('#3a3f42'), 6); cyl(p[0], p[2], .14, .27, 2.7, 2.95, C('#f4f1e6'), 8); cyl(p[0], p[2], .27, .1, 2.95, 3.22, C('#f4f1e6'), 8); } } }
  slabRing(P, 10, 11.5, .5, white); ring(P, 11.5, 11.8, .5, white); if (!LOW) for (const e of edges(P)) bays(e, .8, sc => slab(e, sc - .17, sc + .17, 11.45, 11.8, .5, .85, white)); ring(P, 11.8, 12.3, 1.1, white); parapet(P, 11.8, H + .4, brick, T.bare); roof(P, H - .4);
  box(bb.cx - 3, bb.cz - 1, bb.cx + 4, bb.cz + 7, H - .4, H + .5, C('#3a3f42'), T.metal, C('#59646a'), T.plain); // flat roof with one dark skylight, as in photograph A
}
const slabRing = (P, y0, y1, d, col) => ring(P, y0, y1, d, col, { top: col, tl: T.plain });
// Municipal Hail Building, 2100 Cornwall Street: orange brick, the entrance side in yellow stone with two columns. Its boards are not shown
function hail(b) {
  const bb = bbox(pts(b.p)), brick = C('#8f5636'), stone = C('#d6c39a'), H = 8.4, W = 9.6, Z = bb.z0 + W;
  const P = rectP(bb.x0, bb.z0, bb.x1, Z), R = rectP(bb.x0, Z, bb.x1 - 1.2, bb.z1); // the front stands at the corner, on the north end
  for (const e of edges(P)) { rect(e, 0, e.len, 0, 1, 0, stone, T.slab); rect(e, 0, e.len, 1, H, 0, brick, T.bare);
    if (e.nx > .7) { slab(e, 0, W, 0, .9, 0, .5, stone, T.slab); for (const q of [.9, W - .9]) { const p = e.P(q, 0, .35); column(p[0], p[2], .42, .9, 7.2, stone, 10); } rect(e, 2, W - 2, .9, 4.6, .06, stone, T.slab);
      const at = u => e.tz < 0 ? u : W - u, G = (u0, u1, y0, y1) => pane(e, Math.min(at(u0), at(u1)), Math.max(at(u0), at(u1)), y0, y1, .1); G(2.4, 5, 1.6, 4.1); G(5.4, 7, 1, 4.1); slab(e, 2, W - 2, 4.6, 5, 0, .3, stone); slab(e, 2.3, W - 2.3, 5, 5.25, 0, .15, stone); for (let k = 0; k < 3; k++) win(e, W / 2 + (k - 1) * 1.8, 1.2, 5.4, 1.8, null, .05); } }
  ring(P, 7.2, 7.7, .3, stone); ring(P, 7.7, 8, .7, stone); parapet(P, 8, H + .6, brick, T.bare); roof(P, H - .2);
  for (const e of edges(R)) { if (e.nz < -.7) continue; rect(e, 0, e.len, 0, 4.6, 0, brick, T.bare); rect(e, 0, e.len, 0, .5, .05, stone, T.slab); if (e.nx > .7) bays(e, 4.4, sc => win(e, sc, 2.4, 1, 2.3, stone, .05), .6); } ring(R, 4.4, 4.75, .12, stone); roof(R, 4.6);
}
// St. Paul's Cathedral, McIntyre Street and 12th Avenue: buff brick on fieldstone, steep brown roofs, a square tower with louvred lancets and a tapering shingled spire at the street corner
function stpaul(b) {
  const brick = C('#c9ae7c'), field = C('#9a9080'), brown = C('#7f786b'), trim = C('#ddd0b0'), wood = C('#5b3f2c');
  const hall = (x0, z0, x1, z1, eave, rise) => { const R = rectP(x0, z0, x1, z1), long = x1 - x0 > z1 - z0; POINTED = true; for (const e of edges(R)) { rect(e, 0, e.len, 0, 1.2, .1, field, T.lime); rect(e, 0, e.len, 0, eave, 0, brick, T.bare); const end = long === Math.abs(e.nx) > .7;
      if (end) { const m = e.len / 2; poly([e.P(0, eave, 0), e.P(e.len, eave, 0), e.P(m, eave + rise, 0)], N(e), brick, T.bare); archWin(e, m, 3.4, 2.4, eave + .3, trim, .05, 8); for (const k of [-1, 1]) archWin(e, m + k * e.len * .33, 1, 1.8, 3.6, trim); }
      else { bays(e, 4, (sc, w) => { archWin(e, sc, 1.2, 1.7, 3.7, trim); slab(e, sc - w / 2 - .3, sc - w / 2 + .3, 0, eave - .6, 0, .7, brick, T.bare); }); poly([e.P(-.4, eave - .15, .7), e.P(e.len + .4, eave - .15, .7), e.P(e.len + .4, eave + rise, -(long ? z1 - z0 : x1 - x0) / 2), e.P(-.4, eave + rise, -(long ? z1 - z0 : x1 - x0) / 2)], [e.nx * rise, (long ? z1 - z0 : x1 - x0) / 2, e.nz * rise], brown, L.shingle ?? T.plain); } } POINTED = false; };
  hall(-274.2, -155, -259.2, -99.6, 5.2, 7.6); hall(-292.4, -122.4, -266, -107, 5, 7.2);
  const cx = -289.6, cz = -105, r = 2.9; for (const e of edges(rectP(cx - r, cz - r, cx + r, cz + r))) { rect(e, 0, e.len, 0, 1.7, .25, field, T.lime); rect(e, 0, e.len, 0, 11.6, 0, brick, T.bare); for (const q of [0, e.len - .9]) slab(e, q, q + .9, 0, 6.5, 0, .5, brick, T.bare); POINTED = true; archWin(e, r, 1.3, 1.8, 3.4, trim); for (const q of [-1.6, -.55, .55, 1.6]) { poly(archPts(e, r + q, .8, 8.3, 10, .08, 6), N(e), wood, T.plain); if (!LOW) for (let y = 8.5; y < 10.2; y += .35) slab(e, r + q - .36, r + q + .36, y, y + .08, .08, .2, wood); } POINTED = false; slab(e, 0, e.len, 7.7, 8, 0, .2, trim); slab(e, -.2, e.len + .2, 11.4, 11.8, 0, .45, trim);
    poly([e.P(-.5, 11.7, .5), e.P(e.len + .5, 11.7, .5), e.P(r + .12, 23, -r + .1), e.P(r - .12, 23, -r + .1)], [e.nx, .27, e.nz], brown, L.shingle ?? T.plain); slab(e, r - .5, r + .5, 13.3, 15.4, -1.6, -.15, wood); gable(e, r, 1.4, 15.4, 1.2, -1.8, -.05, brown, T.plain, brown, T.plain); }
  cyl(cx, cz, .09, .05, 22.9, 26, C('#2b2b2b'), 6); cyl(cx, cz, .3, .05, 23.6, 24.1, C('#2b2b2b'), 6);
}
// The Trianon, McIntyre Street and 12th Avenue: a tower of ribbed tan concrete set at an angle, small paired windows, brown bands and a stepped top with blue glass
function trianon(b) {
  const P = pts(b.p), tan = C('#c49c64'), brown = C('#6d5344'), blue = C('#5f8fae'), H = 46.5, n = 14, y0 = 3.5, h = (H - y0) / n;
  for (const e of edges(P)) { rect(e, 0, e.len, 0, H, 0, tan, T.slab); if (e.len < 9) continue; const m = Math.max(2, Math.round((e.len - 3) / 3.9)), w = (e.len - 3) / m; pane(e, 1.5, e.len - 1.5, .4, 2.9, .05);
    for (let f = 0; f < n; f++) { const y = y0 + f * h; if (f > n - 4 && f < n - 1) rect(e, 0, e.len, y - .2, y + .7, .04, brown); for (let i = 0; i < m; i++) { const q = 1.5 + (i + .5) * w; pane(e, q - .85, q + .85, y + 1, y + 2.35, .06, f === n - 1 ? blue : undefined); rect(e, q + .3, q + .38, y + 1, y + 2.35, .09, C('#e8e4da')); } } for (let i = 0; i <= m; i++) { const q = 1.5 + i * w; slab(e, q - .3, q + .3, 0, H + (i && i < m ? 2.5 : 0), 0, .3, tan, T.slab, tan, T.slab); } }
  roof(P, H); const I = offset(clean(P, 9), -3); for (const e of edges(I)) { rect(e, 0, e.len, H, 51.6, 0, tan, T.slab); if (e.len > 7) pane(e, 1, e.len - 1, H + .6, H + 2.6, .05, blue); } ring(I, 51.2, 52, .2, brown); roof(I, 51.6);
}
// Yellow brick flats behind the Hotel Saskatchewan, round a court open to the south, stone belts, brown roof edge
function yellowflats(b) { brickflats(b, C('#c29a5e'), C('#e0d6bd'), C('#6a4a3c'), b.h, 7); }
// Smaller flats beside them: yellow walls under a skirt of red tiles
function redroof(b) {
  const wall = C('#d6c08a'), trim = C('#e6dcc4'), red = C('#b8402a').map(v => v * 2.2), tile = L.shingle ?? T.plain, H = 11.5, y = H + .45; brickflats(b, wall, trim, trim, H, 3);
  // red tiles only over the street front: hipped ends, a lower ridge between them with one white gable; the wings behind are flat, each with a small tiled turret
  hip(-135, 152.9, -121, 166.6, y, 2.8, red, tile); hip(-135, 181.9, -121, 197.6, y, 2.8, red, tile); hip(-135, 163, -127.4, 188, y, 2.3, red, tile);
  const e = edge([-128, 166], [-128, 184.9]); gable(e, e.len / 2, 5.2, H - .4, 3, -3.4, .25, trim, T.slab, red, tile); { const q = e.P(e.len / 2, H + 1, .3); cylX(q[0], q[1], q[2], .42, C('#5a4a38')); }
  for (const z of [160, 189.6]) { box(-141.4, z - 1.3, -138.8, z + 1.3, H, H + 2.2, wall, T.bare); hip(-141.9, z - 1.8, -138.3, z + 1.8, H + 2.2, 1.1, red, tile); }
}
const cylX = (x, y, z, r, col) => poly(Array.from({ length: 10 }, (_, i) => { const a = -i / 10 * 6.28319; return [x, y + Math.sin(a) * r, z + Math.cos(a) * r]; }).reverse(), [1, 0, 0], col, T.plain);
// "Cornwall", flats south of the hotel: open car floor, six floors behind long concrete balconies to the east, a set back orange top floor (photograph A); west side guessed
function cornwallflats(b) {
  const P = pts(b.p), conc = C('#a8957f'), brown = C('#75503a'), end = C('#8b7f76'), orange = C('#bd7c3c'), white = C('#e9e6df'), rail = C('#4b433c'), F = 2.6, y0 = 3, H = 21.3, yT = y0 + 6 * F;
  for (const e of edges(P)) { if (e.len < .1) continue; const long = Math.abs(e.nx) > .7 && e.len > 12;
    if (!long) { rect(e, 0, e.len, 0, H, 0, end, T.bare); if (e.len > 9) for (let f = 0; f < 7; f++) for (const s of [.3, .7]) win(e, e.len * s, 1, y0 + .8 + f * F, 1.2, null, .04); continue; }
    const east = e.nx > 0, D = east ? 1.7 : 0; rect(e, 0, e.len, 0, 2.7, east ? -4 : 0, C('#4c4640'), T.slab); rect(e, 0, e.len, y0, yT, 0, brown, T.bare); rect(e, 0, e.len, yT, H, 0, orange, T.render);
    if (east) for (let f = 0; f <= 6; f++) { const y = y0 + f * F; slab(e, 0, e.len, y - .3, y, -.2, D, conc, T.slab, conc, T.slab); slab(e, 0, e.len, y, y + .42, D - .14, D, conc, T.slab, conc, T.slab); if (!LOW) { slab(e, 0, e.len, y + .92, y + .98, D - .1, D - .04, rail); slab(e, 0, e.len, y + .64, y + .68, D - .09, D - .05, rail); } }
    bays(e, 6.4, (sc, w, i, n) => { for (let f = 0; f < 7; f++) { const y = y0 + f * F; if (east) { rect(e, sc - 2.4, sc - .5, y, y + 2.1, .03, white); pane(e, sc - 2.3, sc - 1.5, y + .1, y + 2, .06); pane(e, sc - 1.4, sc - .6, y + .1, y + 2, .06); } win(e, sc + (east ? 1.4 : -1.5), 1.2, y + .8, 1.2, white, .05); if (!east) win(e, sc + 1.5, 1.2, y + .8, 1.2, white, .05); }
      if (east) for (const s of i === n - 1 ? [sc - w / 2, sc + w / 2] : [sc - w / 2]) { const a = Math.max(0, s - .14), c = Math.min(e.len, s + .14); slab(e, a, c, y0 - .3, yT + 1, 0, D + .06, conc, T.slab, conc, T.slab); slab(e, a, c + .2 > e.len ? c : c + .2, 0, y0 - .3, .9, D, conc, T.slab); } });
  }
  soffit_(P, 2.7, conc); ring(P, H - .25, H + .15, .15, conc); roof(P, H); box(11, 176, 19, 188, H, H + 4.2, C('#5d3a33'), T.bare); if (!LOW) for (const x of [13, 15, 17]) cyl(x, 187, .25, .25, H + 4.2, H + 5.4, C('#8b9093'), 8, T.metal);
}
// Copper Kettle row, Scarth Street across from Victoria Park: two storeys of mottled buff brick, stone sign band and piers, dark awnings, stone finials on the parapet (Regina Sask 2016 downtown.jpg)
function kettle(b) {
  const P = pts(b.p), brick = C('#a5764a'), stone = C('#d3c7a8'), dark = C('#2c2d30'), white = C('#e9e7e0'), red = C('#8f2a22'), gold = C('#d7b25a'), H = 8.4;
  const upper = (e, s) => { rect(e, s - .62, s + .62, 4.95, 6.95, .03, white); pane(e, s - .52, s + .52, 5.05, 5.92, .06); pane(e, s - .52, s + .52, 6, 6.85, .06); slab(e, s - .72, s + .72, 4.8, 4.95, 0, .12, stone); };
  for (const e of edges(P)) { if (e.len < .1) continue; const west = e.nx < -.7 && e.len > 20, south = e.nz > .7 && e.len > 12; rect(e, 0, e.len, 0, H, 0, west || south ? brick : C('#8f5a3f'), T.bare);
    if (!west && !south) { bays(e, 5, sc => win(e, sc, 1.1, 5, 1.7, stone), 1); continue; }
    const G = west ? [2, 3, 2, 1, 3, 2, 2] : Array(Math.max(1, Math.round(e.len / 6.2))).fill(2), n = G.length, w = e.len / n;
    rect(e, 0, e.len, 3.4, 4.4, .06, stone, T.lime); rect(e, 0, e.len, 0, .45, .05, dark); slab(e, 0, e.len, 4.4, 4.52, 0, .16, stone);
    for (let i = 0; i <= n; i++) { const a = Math.max(0, i * w - .4), c = Math.min(e.len, i * w + .4); slab(e, a, c, 0, 4.7, 0, .2, stone, T.lime); slab(e, a + .08, c - .08, 4.7, H + .1, 0, .16, brick, T.bare); const q = e.P((a + c) / 2, 0, -.12); cyl(q[0], q[2], .42, .42, H + .3, H + .5, stone, 4); cyl(q[0], q[2], .42, .03, H + .5, H + 1.25, stone, 4); }
    G.forEach((k, i) => { const m = (i + .5) * w, u = w / 2 - .5, door = i % 3 === 2 ? red : dark; rect(e, m - u, m + u, .45, 3.4, .04, door); const v = 2 * u / 4; for (let j = 0; j < 4; j++) { pane(e, m - u + j * v + .08, m - u + (j + 1) * v - .08, .75, 2.4, .08); pane(e, m - u + j * v + .08, m - u + (j + 1) * v - .08, 2.52, 3.2, .08); }
      for (let j = 0; j < k; j++) { const s = m + (j - (k - 1) / 2) * 1.75; upper(e, s); if (west) { poly([e.P(s - .78, 6.2, .75), e.P(s + .78, 6.2, .75), e.P(s + .78, 7.05, .08), e.P(s - .78, 7.05, .08)], [e.nx, .8, e.nz], dark, T.plain); for (const z of [-1, 1]) { const x = [e.P(s + z * .78, 6.2, .06), e.P(s + z * .78, 6.2, .75), e.P(s + z * .78, 7.05, .08)]; poly(x, [e.tx * z, 0, e.tz * z], dark, T.plain); } }
        if (!LOW) { const y = 7.62; poly([e.P(s, y - .3, .04), e.P(s + .24, y, .04), e.P(s, y + .3, .04), e.P(s - .24, y, .04)], N(e), gold, T.plain); poly([e.P(s, y - .11, .06), e.P(s + .09, y, .06), e.P(s, y + .11, .06), e.P(s - .09, y, .06)], N(e), dark, T.plain); } }
      if (west) { poly([e.P(m - u - .3, 2.95, 2), e.P(m + u + .3, 2.95, 2), e.P(m + u + .3, 3.55, .1), e.P(m - u - .3, 3.55, .1)], [e.nx * .4, 1, e.nz * .4], dark, T.plain); poly([e.P(m - u - .3, 2.93, 2), e.P(m + u + .3, 2.93, 2), e.P(m + u + .3, 3.53, .1), e.P(m - u - .3, 3.53, .1)], [-e.nx * .4, -1, -e.nz * .4], C('#b9b3a4'), T.plain); slab(e, m - u - .3, m + u + .3, 2.8, 2.97, 1.96, 2.02, dark); } });
    slab(e, 0, e.len, H - .1, H + .25, 0, .22, dark, T.metal); }
  parapet(P, H - .05, H + .3, brick, T.bare); roof(P, H - .1); mast(136, 2, 139, 5, H, 1.3, C('#a9adae')); mast(129, 18, 132, 21, H, 1.1, C('#a9adae'));
}
// Century Plaza, 12th Avenue and Hamilton Street: two low storeys under one yellow canopy, a glass corner a storey higher with a leaning pane beside it (Openverse: Regina Saskatchewan, kevinmklerks; photograph A)
function century(b) {
  const P = pts(b.p), brown = C('#5b443a'), taupe = C('#a39a8a'), yellow = C('#e0a01e'), dk = C('#1f2325'), brickR = C('#7d5046'), tint = C('#6c8a92'), H = 8.2;
  for (const e of edges(P)) { const front = e.nz < -.7 || (e.nx < -.7 && e.a[0] < 220); if (!front) { rect(e, 0, e.len, 0, H, 0, brickR, T.bare); if (e.nx > .7) bays(e, 7, (sc, w) => pane(e, sc - w / 2 + .5, sc + w / 2 - .5, 5, 6.8, .05, tint), 1); continue; }
    const n = Math.round(e.len / 10.4), w = e.len / n; rect(e, 0, e.len, 0, 3.6, 0, dk); bays(e, 2.6, (sc, k) => pane(e, sc - k / 2 + .08, sc + k / 2 - .08, .35, 3.2, .05));
    for (let i = 0; i < n; i++) { rect(e, i * w, (i + 1) * w, 3.6, H, 0, i & 1 ? brown : taupe, i & 1 ? T.bare : T.metal); for (let k = 0; k < 4; k++) pane(e, i * w + .5 + k * (w - 1) / 4 + .05, i * w + .5 + (k + 1) * (w - 1) / 4 - .05, 4.9, 6.6, .05, tint); }
    slab(e, 0, e.len, 3.25, 3.85, 0, 1.7, yellow, T.plain); }
  roof(P, H); parapet(P, H - .1, H + .4, brown, T.metal); mast(262, -66, 278, -59, H, 3, C('#c3cdd2')); if (!LOW) for (const [x, z] of [[232, -62], [240, -54], [250, -48], [268, -45], [280, -40], [286, -70]]) mast(x, z, x + 3.6, z + 1.6, H, .7, C('#7f8c90'));
  const Q = rectP(213.3, -79.4, 226, -66); for (const e of edges(Q)) { const out = e.nz < -.7 || e.nx < -.7; rect(e, 0, e.len, out ? 0 : H, 12.4, 0, dk); if (!out) continue; const n = Math.round(e.len / 1.55), w = e.len / n; for (let k = 0; k < 9; k++) for (let i = 0; i < n; i++) if (k === 5 || k === 7) rect(e, i * w, (i + 1) * w, .3 + k * 1.33, 1.55 + k * 1.33, .05, taupe, T.metal); else pane(e, i * w + .04, (i + 1) * w - .04, .3 + k * 1.33, 1.58 + k * 1.33, .05, C('#8c989c')); slab(e, -.3, e.len + .3, 3.25, 3.85, 0, 1.9, yellow, T.plain); } roof(Q, 12.4); ring(Q, 12.1, 12.6, .15, taupe);
  { const z = -79.75, G = [[226, 0, z], [229.5, 0, z], [235.5, 11.2, z], [226, 12.1, z]]; glass(G, [0, 0, -1], mirror(.36, .6, .9)); glass([G[1], [229.5, 0, -78], [235.5, 11.2, -78], G[2]], [1, -.3, 0], tint); poly([G[3], G[2], [235.5, 11.2, -72], [226, 12.1, -72]], [0, 1, 0], dk, T.metal); poly([[226, 8, -72], [235.5, 8, -72], [235.5, 11.2, -72], [226, 12.1, -72]], [0, 0, 1], taupe, T.metal); poly([[235.5, 8, z], [235.5, 8, -72], [235.5, 11.2, -72], [235.5, 11.2, z]], [1, 0, 0], taupe, T.metal); }
}
// Dunning Place, 1871 Smith Street: grey brown brick, tall green windows in threes between pale stone, an arched door under a stone panel (Saskatchewan Revenue Building.jpg)
function dunning(b) {
  const P = pts(b.p), brick = C('#8d7862'), stone = C('#dcd6c6'), green = C('#27503f'), door = C('#6b2f1e'), dk = C('#22201e'), H = 10.2;
  for (const e of edges(P)) { const front = e.nx < -.7; rect(e, 0, e.len, 0, H, 0, brick, T.bare); slab(e, 0, e.len, 1.85, 2.15, 0, .14, stone, T.lime); slab(e, 0, e.len, 8.35, 8.75, 0, .22, stone, T.lime); slab(e, 0, e.len, H - .2, H + .1, -.4, .12, stone, T.lime);
    const n = Math.max(1, Math.round(e.len / 6.2)), w = e.len / n, mid = (n - 1) / 2;
    for (let i = 0; i < n; i++) { const m = (i + .5) * w; if (front && i === mid) continue; slab(e, m - 2.35, m + 2.35, 7.45, 7.75, 0, .12, stone, T.lime); for (const s of [-2.35, -.86, .62, 2.1]) slab(e, m + s, m + s + .25, 2.15, 7.45, 0, .1, stone, T.lime);
      for (const s of [-1.36, .125, 1.61]) { rect(e, m + s - .6, m + s + .6, 2.15, 7.45, .03, green); pane(e, m + s - .5, m + s + .5, 2.3, 4.7, .06); pane(e, m + s - .5, m + s + .5, 5.75, 7.3, .06); rect(e, m + s - .5, m + s + .5, .45, 1.5, .03, green); pane(e, m + s - .42, m + s + .42, .52, 1.42, .06); } }
    for (let i = 0; i <= n; i++) slab(e, Math.max(0, i * w - .45), Math.min(e.len, i * w + .45), 8.75, H + .45, -.4, .16, i % 2 ? brick : stone, T.lime);
    if (!front) continue; const m = e.len / 2; slab(e, m - 2.7, m + 2.7, 0, 7.75, 0, .3, stone, T.lime); poly(archPts(e, m, 3.3, .1, 2.6, .33, 8), N(e), C('#bdb5a2'), T.plain); poly(archPts(e, m, 2.8, .1, 2.5, .36, 8), N(e), door, T.plain); for (const k of [-.62, .62]) { pane(e, m + k - .42, m + k + .42, .9, 2.2, .39); } pane(e, m - 1.1, m + 1.1, 2.55, 3.05, .39); rect(e, m - .02, m + .02, .1, 2.4, .4, dk);
    slab(e, m - 2.2, m + 2.2, 4.6, 5.75, .3, .36, C('#cdc6b4'), T.lime); for (const k of [-1.5, 0, 1.5]) { rect(e, m + k - .6, m + k + .6, 6.05, 7.5, .32, green); pane(e, m + k - .5, m + k + .5, 6.15, 7.4, .35); }
    slab(e, m - 1.1, m + 1.1, H, H + .7, -.3, .2, stone, T.lime); slab(e, m - .6, m + .6, H + .7, H + 1.15, -.3, .2, stone, T.lime);
    for (const s of [-1, 1]) for (const q of LOW ? [0] : [-.45, 0, .45]) { const c = e.P(m + s * 3.3 + q, 0, .55), y = 3.2 + (q ? 0 : .25); cyl(c[0], c[2], .06, .18, y - .2, y, C('#f1ece0'), 8); cyl(c[0], c[2], .18, .18, y, y + .12, C('#f1ece0'), 8); cyl(c[0], c[2], .18, .06, y + .12, y + .32, C('#f1ece0'), 8); } }
  roof(P, H - .15); mast(-182, -120, -174, -112, H - .15, 1.8, C('#a8aba9'));
}
// White gridded block on 12th Avenue, north side of Victoria Park: five floors of narrow round-headed windows over tall columns, a set back dark top floor with white fins (photograph A)
function whitegrid(b) {
  const P = pts(b.p), white = C('#dcdbd4'), pier = C('#e6e5df'), dk = C('#23282b'), tan = C('#a59c86'), H = 17.6, y0 = 5, fh = (H - 1.3 - y0) / 5, I = offset(P, -2.4);
  for (const e of edges(I)) { rect(e, 0, e.len, 0, y0, 0, dk); bays(e, 1.9, (sc, w) => pane(e, sc - w / 2 + .06, sc + w / 2 - .06, .3, y0 - .5, .06)); } soffit_(P, y0 - .1, white);
  for (const e of edges(P)) { const n = Math.max(1, Math.round(e.len / 5.5)), w = e.len / n; rect(e, 0, e.len, y0 - .1, H, 0, white, T.slab);
    for (let i = 0; i <= n; i++) slab(e, Math.max(0, i * w - .5), Math.min(e.len, i * w + .5), 0, y0, -1, .22, pier, T.slab);
    slab(e, 0, e.len, y0 - .35, y0 + .25, 0, .28, pier, T.slab); slab(e, 0, e.len, H - 1.1, H + .1, 0, .4, pier, T.slab);
    for (let i = 0; i < n * 3; i++) { const s = (i + .5) * w / 3; for (let k = 0; k < 5; k++) { const y = y0 + .55 + k * fh; if (LOW) pane(e, s - .42, s + .42, y, y + 1.65, .04); else poly(archPts(e, s, .86, y, y + 1.3, .04, 4), N(e), [.62, .68, .74], T.glass); } slab(e, s - w / 6 - .16, s - w / 6 + .16, y0 + .2, H - 1, 0, .24, pier); }
    for (let k = 1; k < 5; k++) rect(e, 0, e.len, y0 + k * fh + .02, y0 + k * fh + .3, .1, white); }
  roof(P, H); const Q = offset(P, -3); for (const e of edges(Q)) { rect(e, 0, e.len, H, H + 3.4, 0, dk); bays(e, 1.8, (sc, w) => { pane(e, sc - w / 2 + .2, sc + w / 2 - .2, H + .3, H + 3, .05); slab(e, sc - w / 2 - .2, sc - w / 2 + .2, H, H + 3.4, 0, .25, pier); }); slab(e, 0, e.len, H + 3.1, H + 3.7, 0, .3, tan, T.slab); } roof(Q, H + 3.5);
  const c = bbox(P); mast(c.cx - 8, c.cz - 6, c.cx + 11, c.cz + 1, H + 3.5, 2.6, C('#e4e5e2'));
}
// Black glass front on 12th Avenue with the old brick telephone building behind it: roof plant, dish and the red and white radio mast (photograph A; mast also in B)
function blackglass(b) {
  const P = pts(b.p), c = bbox(P), zc = -116.5, blk = C('#14181b'), tint = [.34, .4, .46], brick = C('#96613f'), red = C('#c03a30'), white = C('#e8e6e1'), grey = C('#8e9599'), orange = C('#c96f42'), H = 10.8;
  const front = rectP(c.x0, zc, c.x1, c.z1), back = rectP(c.x0, c.z0, c.x1, zc);
  for (const e of edges(front)) { if (e.nz < -.5) continue; rect(e, 0, e.len, 0, H, 0, blk); bays(e, 1.6, (sc, w) => { for (let k = 0; k < 6; k++) pane(e, sc - w / 2 + .03, sc + w / 2 - .03, .25 + k * 1.72, 1.9 + k * 1.72, .05, tint); }); slab(e, 0, e.len, H - .25, H + .1, 0, .12, blk, T.metal); if (e.nz > .5) { const m = e.len * .55; slab(e, m - 3, m + 3, 2.9, 3.15, 0, 1.6, blk, T.metal); } } roof(front, H);
  for (const e of edges(back)) { if (e.nz > .5) continue; rect(e, 0, e.len, 0, H + 1.4, 0, brick, T.bare); bays(e, 5, sc => { for (const y of [1.6, 6.6]) win(e, sc, 1.7, y, 1.7, C('#cfc6b4')); }, 1); slab(e, 0, e.len, H + 1.1, H + 1.55, 0, .15, C('#c5bba8')); } { const e = edges(back).find(e => e.nz > .5); rect(e, 0, e.len, H - .1, H + 1.4, 0, brick, T.bare); } roof(back, H + 1.4);
  box(c.x0 + 3, zc - 9, c.x0 + 12, zc - 2, H + 1.4, H + 4.6, C('#7b5138'), T.bare); mast(c.x1 - 12, zc - 9, c.x1 - 7, zc - 5, H + 1.4, 3.6, orange); for (const k of LOW ? [] : [0, 1, 2, 3]) mast(c.x1 - 11 + (k & 1) * 5, c.z0 + 6 + (k >> 1) * 9, c.x1 - 7.5 + (k & 1) * 5, c.z0 + 12 + (k >> 1) * 9, H + 1.4, 1.5, grey);
  // dish on its frame, turned to the south and up
  { const x = -78, y = H + 6, z = -141, d = [.1, .5, .86], u = [.9933, 0, -.1155], v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]], at = (r, a, k) => [0, 1, 2].map(i => [x, y, z][i] + (u[i] * Math.cos(a) + v[i] * Math.sin(a)) * r + d[i] * k), n = 14; for (let i = 0; i < n; i++) { const a = i / n * 6.28319, e = (i + 1) / n * 6.28319, m = (a + e) / 2, q = at(1, m, 0), s = [q[0] - x, q[1] - y, q[2] - z]; const F = [at(.3, a, 0), at(.3, e, 0), at(2.8, e, .75), at(2.8, a, .75)]; poly(F, d.map((w, j) => w - s[j] * .3), white, T.plain); poly(F.map(p => p.map((w, j) => w - d[j] * .06)), d.map((w, j) => -w + s[j] * .3), grey, T.plain); } for (const [a, e] of [[-1.4, -1.2], [1.4, -1.2], [0, 1.4]]) beam([x + a, H + 1.4, z + e], [x - d[0] * .3, y - .2, z - d[2] * .3], .1, grey); beam([x, y, z], at(0, 0, 1.9), .07, grey); }
  // lattice mast: four legs, struts in red and white, three platforms with white aerials
  const mx = -66, mz = -152, y0 = H + 1.4, top = 38, R = y => 2.75 - Math.min(1, Math.max(0, (y - y0) / (top - y0))) * .95, n = LOW ? 5 : 9, h = (top - y0) / n, K = [[-1, -1], [1, -1], [1, 1], [-1, 1]], q = (k, y) => [mx + K[k & 3][0] * R(y), y, mz + K[k & 3][1] * R(y)];
  for (let i = 0; i < n; i++) { const y = y0 + i * h, col = i & 1 ? white : red; for (let k = 0; k < 4; k++) { beam(q(k, y), q(k, y + h), .16, col); beam(q(k, y + h), q(k + 1, y + h), .1, col); beam(q(k, y), q(k + 1, y + h), .08, col); if (!LOW) beam(q(k + 1, y), q(k, y + h), .08, col); } }
  for (const [y, w, col] of [[top - 9.5, 2.9, white], [top - 4.2, 3.7, white], [top - .3, 3.5, red]]) { box(mx - w, mz - w, mx + w, mz + w, y, y + .25, col, T.metal, col, T.metal); poly([[mx - w, y, mz - w], [mx + w, y, mz - w], [mx + w, y, mz + w], [mx - w, y, mz + w]], [0, -1, 0], col, T.plain); for (let k = 0; k < 4; k++) { const a = [mx + K[k][0] * w, y + 1.1, mz + K[k][1] * w], j = K[(k + 1) & 3]; beam(a, [mx + j[0] * w, y + 1.1, mz + j[1] * w], .05, col); } if (!LOW) for (let k = 0; k < 8; k++) { const a = k * .7854; cyl(mx + Math.cos(a) * w, mz + Math.sin(a) * w, .14, .14, y + .4, y + 2.4, white, 6); } }
  for (const [x, z, l] of [[-1.4, 0, 3.2], [1.2, .8, 4], [.2, -1.5, 2.6]]) cyl(mx + x, mz + z, .13, .09, top, top + l, white, 6);
}
function beam(a, b, r, col) { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, u = Math.abs(d[1]) > l * .9 ? [1, 0, 0] : [d[2] / l, 0, -d[0] / l], ul = Math.hypot(...u) || 1, U = u.map(v => v / ul), V = [(d[1] * U[2] - d[2] * U[1]) / l, (d[2] * U[0] - d[0] * U[2]) / l, (d[0] * U[1] - d[1] * U[0]) / l], o = (p, k) => p.map((v, i) => v + (U[i] * Math.cos(k * 2.0944) + V[i] * Math.sin(k * 2.0944)) * r); for (let k = 0; k < 3; k++) poly([o(a, k), o(a, k + 1), o(b, k + 1), o(b, k)], U.map((v, i) => v * Math.cos((k + .5) * 2.0944) + V[i] * Math.sin((k + .5) * 2.0944)), col, T.plain); }
// Sport, Culture and Recreation, annex on 12th Avenue: ochre brick, arched windows to the avenue, a wide dark cornice, a lower wing to the west (photograph A)
function sportannex(b) {
  const P = pts(b.p), c = bbox(P), ochre = C('#bd9450'), cream = C('#d9cba6'), dark = C('#4b4039'), base = C('#a7987c'), H = 10.8, xw = -138.35, back = -121.8;
  const main = rectP(xw, back, c.x1, c.z1), wing = rectP(c.x0, -111.7, xw, c.z1);
  for (const [Q, h] of [[main, H], [wing, 8.2]]) { for (const e of edges(Q)) { if (h < H && e.nx > .5) continue; rect(e, 0, e.len, 0, .9, 0, base, T.slab); rect(e, 0, e.len, .9, h, 0, ochre, T.bare); const ave = e.nz > .5;
      if (ave) bays(e, 2.9, sc => { archWin(e, sc, 1.35, h - 4.7, h - 2.9, cream); rect(e, sc - .85, sc + .85, 1.2, 3.75, .04, cream); pane(e, sc - .7, sc + .7, 1.35, 3.6, .08); }, .7);
      else if (e.len > 6) bays(e, 2.6, sc => { win(e, sc, 1.15, h - 4.5, 1.7, cream); win(e, sc, 1.05, 1.9, 1.5, cream); }, 1);
      slab(e, 0, e.len, h - 5.3, h - 5.05, 0, .12, cream); }
    ring(Q, h - 1.7, h - .75, .12, cream); ring(Q, h - .75, h - .35, .55, cream); ring(Q, h - .35, h + .1, .95, dark, { top: dark, tl: T.metal }); roof(Q, h + .1, C('#4d4a47'), T.plain); }
  { const e = facing(main, 0, 1), m = e.len / 2; rect(e, m - .9, m + .9, .3, 3.2, .1, C('#3a2c22')); pane(e, m - .75, m + .75, .5, 2.9, .13); slab(e, m - 2, m + 2, 3.5, 3.8, 0, 1.5, C('#a9502f'), T.plain); for (const k of [-1.7, 1.7]) { const q = e.P(m + k, 0, 1.3); cyl(q[0], q[2], .16, .14, 0, 3.5, cream, 8); } }
  mast(-129, -114, -126.5, -112, H + .1, 1.2, C('#c9cccb')); mast(-121, -110, -119, -108, H + .1, 1, C('#c9cccb'));
}
// First Baptist Church, Victoria Avenue: red brick, two Ionic columns between brick piers under a pediment, three orange doors, side gables and a copper dome on a white drum (photographs in studio/BUILDINGS.md)
function baptist(b) {
  const P = pts(b.p), brick = C('#96483c'), stone = C('#d3c092'), base = C('#b0a48e'), white = C('#e3e4e0'), slate = C('#8d9597').map(v => v * 2.2), door = C('#c4621d'), dk = C('#2b2826'), copper = C('#93b8aa'), W = [-89, 109.8, -76], tile = L.shingle ?? T.plain;
  const light = (e, s, w, y, h) => { slab(e, s - w / 2 - .12, s + w / 2 + .12, y + h, y + h + .38, 0, .06, stone); slab(e, s - w / 2 - .12, s + w / 2 + .12, y - .2, y, 0, .1, stone); rect(e, s - w / 2, s + w / 2, y, y + h, .03, white); pane(e, s - w / 2 + .09, s + w / 2 - .09, y + .08, y + h * .5 - .04, .06); pane(e, s - w / 2 + .09, s + w / 2 - .09, y + h * .5 + .04, y + h - .08, .06); };
  for (const e of edges(P)) { const front = e.nz < -.7 && Math.abs(e.a[1] - 109.8) < .3; if (front) continue;
    rect(e, 0, e.len, 0, 1.6, 0, base, T.slab); rect(e, 0, e.len, 1.6, 2.3, .03, stone, T.lime); rect(e, 0, e.len, 2.3, 9.1, 0, brick, T.bare); if (e.len < 2.5) continue;
    bays(e, e.len > 8 ? 2.7 : e.len < 4.5 ? e.len - 1 : 3, sc => { light(e, sc, 1.05, 3.4, 1.8); light(e, sc, 1.05, 6.4, 1.5); if (e.nz > -.7) win(e, sc, .9, .5, .8, null, .05); }, .5); }
  // portico
  const f = edge([W[0], W[1]], [W[2], W[1]]), n = f.len, m = n / 2, back = -3;
  for (const s of [0, n - 2.75]) { slab(f, s, s + 2.75, 0, 1.5, back, .15, stone, T.lime, stone, T.lime); slab(f, s, s + 2.75, 1.5, 9.1, back, 0, brick, T.bare); slab(f, s - .08, s + 2.83, 1.5, 2, back, .12, stone, T.lime, stone, T.lime); slab(f, s - .1, s + 2.85, 8.95, 9.5, back, .18, stone, T.lime); }
  rect(f, 2.7, n - 2.7, 1.5, 9.5, back, brick, T.bare); slab(f, 2.7, n - 2.7, 0, 1.5, back, .2, base, T.slab, base, T.slab);
  for (let k = 0; k < 5; k++) slab(f, .3, n - .3, 0, 1.25 - k * .25, .2 + k * .36, .56 + k * .36, base, T.slab, base, T.slab);
  for (const [s, w, h] of [[m - 3.25, 1.15, 2.2], [m, 1.6, 2.95], [m + 3.25, 1.15, 2.2]]) { slab(f, s - w / 2 - .25, s + w / 2 + .25, 1.5, 1.5 + h + .55, back, back + .1, stone, T.lime); slab(f, s - w / 2 - .45, s + w / 2 + .45, 1.5 + h + .55, 1.5 + h + .8, back, back + .35, stone, T.lime); rect(f, s - w / 2, s + w / 2, 1.5, 3.65, back + .13, door, T.wood ?? T.plain); if (h > 2.5) pane(f, s - w / 2, s + w / 2, 3.72, 1.5 + h, back + .13); if (w > 1.3) rect(f, s - .03, s + .03, 1.5, 3.65, back + .15, dk); if (!LOW) for (const q of w > 1.3 ? [-.4, .4] : [0]) for (const [a, c] of [[.25, .95], [1.15, 1.95]]) rect(f, s + q - (w > 1.3 ? .26 : .38), s + q + (w > 1.3 ? .26 : .38), 1.5 + a, 1.5 + c, back + .15, C('#a94f15')); }
  slab(f, m - .75, m + .75, 5.35, 6.05, back, back + .06, stone, T.lime);
  for (const k of [-3.25, 0, 3.25]) { rect(f, m + k - .6, m + k + .6, 6.45, 8.2, back + .04, white); pane(f, m + k - .5, m + k + .5, 6.55, 8.1, back + .07, C('#7f9aa0')); slab(f, m + k - .7, m + k + .7, 6.3, 6.45, back, back + .12, white); }
  for (const s of [m - 1.85, m + 1.85]) { const q = f.P(s, 0, -.55); cyl(q[0], q[2], .72, .72, 1.5, 1.8, stone, 14); cyl(q[0], q[2], .6, .56, 1.8, 2.15, stone, 14); cyl(q[0], q[2], .5, .42, 2.15, 9, stone, LOW ? 10 : 18, T.lime); slab(f, s - .62, s + .62, 9.25, 9.5, -1.15, .05, stone, T.lime); if (!LOW) for (const d of [-1.05, -.05]) for (const x of [-.55, .55]) { const c = f.P(s + x, 9.05, d); for (const [r, z] of [[.24, 0]]) poly(Array.from({ length: 10 }, (_, i) => { const a = -i / 10 * 6.28319; return [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r, c[2] + z]; }), [0, 0, -1], stone, T.plain); } }
  slab(f, 0, n, 9.5, 10.6, back - 2, .1, stone, T.lime); slab(f, -.15, n + .15, 10.6, 11, back - 2, .3, white); slab(f, -.45, n + .45, 11, 11.3, back - 2, .7, white); if (!LOW) for (let s = .1; s < n; s += .42) slab(f, s, s + .22, 10.72, 11, .3, .5, white);
  gable(f, m, n + 1.1, 11.3, 3.4, -15, .15, brick, T.bare, slate, tile); { const w = n + 1.1, h = 3.4, l = Math.hypot(w / 2, h); for (const k of [-1, 1]) poly([[m + k * w / 2, 11.3], [m, 11.3 + h], [m, 11.3 + h - .75], [m + k * (w / 2 - 1.6), 11.3]].map(q => f.P(q[0], q[1], .32)), [0, 0, -1], white, T.plain); for (const k of [-1, 1]) poly([f.P(m + k * (w / 2 + .25), 11.25, .7), f.P(m, 11.45 + h, .7), f.P(m, 11.05 + h, .7), f.P(m + k * (w / 2 - .5), 11.25, .7)], [0, 0, -1], white, T.plain); const c = f.P(m, 12.75, .24); poly(Array.from({ length: 12 }, (_, i) => { const a = -i / 12 * 6.28319; return [c[0] + Math.cos(a) * .45, c[1] + Math.sin(a) * .5, c[2]]; }), [0, 0, -1], white, T.plain); }
  // cornice and roofs: a low hipped roof, a gable to each side, the drum with its dome in the middle, two chimneys behind
  ring(P, 9, 9.35, .42, white); for (const e of edges(P)) if (e.nz < -.7 && Math.abs(e.a[1] - 109.8) > .3 && e.len > 2) slab(e, 0, e.len, 9.35, 10.1, -.4, 0, brick, T.bare, white, T.plain);
  hip(-92.4, 111.6, -71.4, 147.7, 9.35, 4.3, slate, tile);
  for (const e of edges(P)) if (Math.abs(e.nx) > .7 && e.len > 14) { gable(e, e.len / 2, e.len + .5, 9.35, 3.6, -11, .2, brick, T.bare, slate, tile); const w = e.len + .5; for (const k of [-1, 1]) poly([e.P(e.len / 2 + k * (w / 2 + .2), 9.3, .5), e.P(e.len / 2, 13.1, .5), e.P(e.len / 2, 12.45, .5), e.P(e.len / 2 + k * (w / 2 - 1.8), 9.3, .5)], [e.nx, 0, 0], white, T.plain); }
  const x = -82.3, z = 127; cyl(x, z, 4.6, 4.6, 11, 14.9, white, LOW ? 12 : 24); cyl(x, z, 4.95, 4.95, 14.7, 15, white, LOW ? 12 : 24); let r0 = 4.75, h0 = 15; for (const [r, h] of [[4.2, 15.75], [3.1, 16.45], [1.6, 16.95], [.7, 17.1]]) { cyl(x, z, r0, r, h0, h, copper, LOW ? 12 : 24, T.metal); r0 = r; h0 = h; } disc(x, z, .7, 17.1, copper, 12, T.metal); for (let k = 0; k < 12; k++) pane(tangent(x, z, k * Math.PI / 6, 4.6, 1.5), .2, 1.3, 13.2, 14.3, .08);
  for (const x1 of [-74.4, -90.2]) { box(x1 - .65, 136.4, x1 + .65, 137.7, 9.5, 15.6, brick, T.bare, stone, T.slab); }
}
function brickflats(b, wall, trim, edgeC, H, n, skirt = 0) {
  const P = pts(b.p), h = (H - 1.6) / n;
  for (const e of edges(P)) { rect(e, 0, e.len, 0, 1.1, 0, trim, T.slab); rect(e, 0, e.len, 1.1, H, 0, wall, T.bare); if (e.len > 5) bays(e, 3.1, sc => { for (let f = 0; f < n; f++) { const y = 1.7 + f * h; rect(e, sc - .75, sc + .75, y - .14, y + h * .56 + .14, .03, trim); pane(e, sc - .62, sc + .62, y, y + h * .56, .06); if (!LOW) rect(e, sc - .62, sc + .62, y + h * .27, y + h * .27 + .07, .08, trim); } }, .6);
    if (skirt) poly([e.P(-.8, H - 1, .9), e.P(e.len + .8, H - 1, .9), ...(k => [k(e.c), k(e.a)])(v => { const n = offset(P, -2.2)[P.indexOf(v)]; return [n[0], H + skirt, n[1]]; })], [e.nx, .7, e.nz], edgeC, L.shingle ?? T.plain); }
  ring(P, 1.1 + h, 1.4 + h, .14, trim); if (!skirt) { ring(P, H - 1.4, H - 1.1, .2, trim); ring(P, H - .5, H, .45, edgeC); } if (skirt) roof(offset(P, -2.2), H + skirt); else { parapet(P, H - .1, H + .5, wall, T.bare); roof(P, H); }
}
// The Gardens on Rose, 2055 Rose Street: lilac grey flats, nine storeys over a blank car park, a dark upright band in the east side, balconies to the south, a set back top storey
function gardens(b) {
  const P = pts(b.p), lilac = C('#b3a8aa'), dark = C('#7d7377'), white = C('#eceaea'), rail = C('#3c3a3c'), y0 = 12.5, H = 38, fh = (H - y0) / 9, Q = clean(offset(clean(P, 2), -1.2), 3);
  for (const e of edges(P)) { rect(e, 0, e.len, 0, y0, 0, lilac, T.render); if (e.len > 8) { const n = Math.round(e.len / 6); for (let i = 1; i < n; i++) slab(e, e.len * i / n - .3, e.len * i / n + .3, 0, y0, 0, .12, dark); slab(e, 0, e.len, 9.2, 9.4, 0, .08, dark); } } ring(P, y0 - .3, y0 + 1, .1, lilac); roof(P, y0);
  const light = (e, s, y) => { slab(e, s - .85, s + .85, y - .12, y + 1.52, 0, .05, white); for (const q of [-.4, .4]) pane(e, s + q - .34, s + q + .34, y, y + 1.4, .1); };
  for (const e of edges(Q)) { rect(e, 0, e.len, y0, H, 0, lilac, T.render); if (e.len < 8) continue; const south = e.nz > .7;
    if (south || e.nz < -.7) { // balconies: a slab and a dark rail on every storey, dark doors behind
      for (let k = 0; k < 9; k++) { const y = y0 + k * fh; bays(e, e.len / 3, (sc, w) => { slab(e, sc - w * .42, sc + w * .42, y - .1, y + .12, 0, 1.7, white); slab(e, sc - w * .42, sc + w * .42, y + .12, y + 1.05, 1.6, 1.66, rail, T.metal, rail, T.metal); for (const q of [-.3, .02, .3]) pane(e, sc + w * q - 1, sc + w * q + 1, y + .15, y + 2.25, .06, C('#8a9196')); }); }
    } else for (let k = 0; k < 9; k++) for (const t of [.07, .25, .35, .63, .73, .9]) light(e, e.nx > 0 ? e.len * (1 - t) : e.len * t, y0 + k * fh + .95);
    if (e.nx > .7) slab(e, e.len * .43, e.len * .6, 3, H + 1.8, 0, .3, dark, T.render); }
  ring(Q, H - .1, H + 1, .1, C('#8d8387')); roof(Q, H);
  const R = rectP(318, 186, 340, 202); for (const e of edges(R)) { rect(e, 0, e.len, H, H + 3.7, 0, lilac, T.render); bays(e, 5, sc => pane(e, sc - 1.2, sc + 1.2, H + .3, H + 2.4, .05)); } ring(R, H + 3.5, H + 4, .25, dark); roof(R, H + 3.8); mast(326, 191, 331, 195, H + 3.8, 1, C('#8b9298'));
}

// Blessed Sacrament church, Scarth Street: tan brick under steep green roofs in a cross, a silver spire at the west front, rectory and garage behind
function blessed(b) {
  POINTED = true; const tan = C('#b8a076'), trim = C('#cdc4b0'), green = C('#0f6450'), silver = C('#b4babd'), dk = C('#2a2622'), white = C('#e6e4dc');
  const gab = (e, y, h, back, l = T.metal) => gable(e, e.len / 2, e.len + .7, y, h, -back, .35, tan, T.bare, green, l);
  const nave = rectP(117.2, 172.2, 156, 187.8), east = rectP(150, 171.2, 164.3, 190.3), arm = rectP(140.2, 168, 156, 191.4);
  for (const [R, y] of [[nave, 6.5], [east, 5.5], [arm, 6]]) for (const e of edges(R)) { rect(e, 0, e.len, 0, y, 0, tan, T.bare); rect(e, 0, e.len, 0, .9, .06, C('#8f8674'), T.lime); }
  for (const e of edges(nave)) if (Math.abs(e.nz) > .7) bays(e, 4, sc => { const x = e.P(sc, 0)[0]; if (x < 139) { archWin(e, sc, 1.2, 2, 4.2, trim); slab(e, sc - 2.2, sc - 1.7, 0, 4.8, 0, .5, tan, T.bare); } });
  const w = facing(nave, -1, 0), ea = facing(east, 1, 0); gab(w, 6.5, 7.5, 39); gab(ea, 5.5, 8.5, 20); for (const z of [-1, 1]) { const e = facing(arm, 0, z), m = e.len / 2; gab(e, 6, 7.6, 12); roundel(e, m, 9.2, 1, trim); for (const k of [-4, 0, 4]) archWin(e, m + k, 1.3, 2.2, 4.8, trim); }
  roundel(ea, ea.len / 2, 9, 1.2, trim); for (const k of [-6, 6]) archWin(ea, ea.len / 2 + k, 1, 2.4, 4, trim);
  for (const k of [-5.3, 5.3]) archWin(w, w.len / 2 + k, 1.3, 2.4, 5.2, trim);
  // tower and spire
  const x = 119, z = 180, r = 2.6, Y = 19.4, sq = k => rectP(x - k, z - k, x + k, z + k); walls(sq(r), 0, Y, tan, T.bare); for (const y of [6.4, 13.6]) ring(sq(r), y, y + .3, .12, trim);
  for (const e of edges(sq(r))) { for (const s of [0, e.len - .7]) { slab(e, s, s + .7, 0, Y - 4, 0, .5, tan, T.bare); slab(e, s, s + .7, Y - 4, Y, 0, .28, tan, T.bare); }
    const lou = (k, w, y0, ys) => { poly(archPts(e, r + k, w + .3, y0 - .12, ys, .05, 8), N(e), tan.map(v => v * .7), T.plain); poly(archPts(e, r + k, w, y0, ys, .09, 8), N(e), dk, T.plain); if (!LOW) for (let y = y0 + .25; y < ys; y += .3) rect(e, r + k - w / 2, r + k + w / 2, y, y + .06, .11, C('#5b4a3a')); };
    lou(0, 1.35, 14.3, 17.4); for (const k of [-1.35, 1.35]) lou(k, .45, 14.4, 15.8); archWin(e, r, .75, 10.6, 12.2, null); for (const k of [-.7, .7]) archWin(e, r + k, .75, 7, 9.2, trim); // louvres, one narrow window, then two, as in the photograph
    gable(e, r, 3.6, Y, 2.4, -r, .3, tan, T.bare, silver, T.metal); if (e.nx < -.7) { poly(archPts(e, r, 2, .9, 3, .1, 8), N(e), C('#4a2f20'), T.plain); for (let i = 0; i < 5; i++) slab(e, r - 2.6, r + 2.6, 0, .9 - i * .18, .5 + i * .34, .5 + (i + 1) * .34, C('#a9a69e')); } else archWin(e, r, .9, 2.6, 4.8, trim); }
  for (const a of [-1, 1]) for (const c of [-1, 1]) { const px = x + a * r, pz = z + c * r; cyl(px, pz, .45, .45, Y - .4, Y + .9, silver, 6, T.metal); cyl(px, pz, .5, .04, Y + .9, Y + 2.6, silver, 6, T.metal); }
  roof(sq(r), Y); cyl(x, z, 2.2, .06, Y, 31, silver, 8, T.metal); box(x - .06, z - .06, x + .06, z + .06, 30.9, 32.4, dk); box(x - .06, z - .42, x + .06, z + .42, 31.7, 31.82, dk);
  box(153.6, 184.4, 154.6, 185.4, 9, 14.4, tan, T.bare);
  // rectory with a hipped roof, garage in front of it
  const house = rectP(155.8, 192.2, 168, 200.8), gar = rectP(168, 193, 177.4, 200.8); walls(rectP(155.8, 190, 162, 192.4), 0, 4, tan, T.bare); roof(rectP(155.8, 190, 162, 192.4), 4);
  walls(house, 0, 6.3, tan, T.bare); hip(155.4, 191.8, 168.4, 201.2, 6.3, 2.4, green, T.metal); for (const e of edges(house)) bays(e, 3.4, sc => { for (const y of [1.1, 4]) if (e.nx < .7 || y > 3) win(e, sc, 1.1, y, 1.4, trim); }, .4);
  walls(gar, 0, 3.2, tan, T.bare); const ge = facing(gar, 1, 0); gab(ge, 3.2, 3.4, 9.4); for (const s of [.8, 4.3]) rect(ge, s, s + 2.8, .05, 2.4, .04, white, T.siding ?? T.plain);
  POINTED = false;
}
// Broad Street Crossing, 11th Avenue and Broad Street: three storeys of cream panels between grey piers, shops below, a white entrance tower with one tall slot
function broadcross(b) {
  const P = pts(b.p), cream = C('#e2dac8'), pier = C('#a29a8a'), white = C('#eceae2'), brown = C('#5d4334'), dk = C('#2b3034'), H = 11, tower = e => e.a[0] > 369.8 && e.a[0] < 378.4 && e.c[0] > 369.8 && e.c[0] < 378.4 && Math.max(e.a[1], e.c[1]) > -300;
  for (const e of edges(P)) { if (e.len < .3) continue;
    if (tower(e)) { rect(e, 0, e.len, 0, H - .3, 0, white, T.slab); rect(e, 0, e.len, 3.3, 3.5, .06, pier); if (e.nz > .7) { const m = e.len / 2; rect(e, m - .8, m + .8, 4.4, 9, .03, dk); for (let y = 4.5; y < 8.9; y += 1.12) pane(e, m - .65, m + .65, y, y + 1, .07); rect(e, m - 1, m + 1, 0, 2.7, .03, dk); pane(e, m - .85, m + .85, .1, 2.2, .07); slab(e, m - 1.5, m + 1.5, 2.8, 3, 0, 1, pier); } continue; }
    rect(e, 0, e.len, 0, H, 0, cream, T.slab); const n = Math.max(1, Math.round(e.len / 6.2)), w = e.len / n, street = e.nz > .7 || e.nx > .7;
    for (let i = 0; i <= n; i++) slab(e, Math.max(0, i * w - .35), Math.min(e.len, i * w + .35), 0, H, 0, .2, pier, T.slab);
    for (let i = 0; i < n; i++) for (const [y, h] of [[4.3, 1.3], [7.9, 1.3]]) for (const k of [-1, 0, 1]) { const m = (i + .5) * w + k * w * .27; if (w > 3) win(e, m, 1.15, y, h, dk); }
    if (street) { rect(e, .35, e.len - .35, 0, 3.7, .05, brown, T.slab); for (let i = 0; i < n; i++) pane(e, i * w + .6, (i + 1) * w - .6, .6, 2.8, .1); } else for (let i = 0; i < n; i++) if (w > 3) win(e, (i + .5) * w, w * .5, 1, 1.5, dk);
  }
  roof(P, H); ring(P, H - .25, H + .5, .12, pier, { l: T.slab }); mast(374, -317, 388, -312, H, 1.6, C('#a7adb0'));
}
const BUILD = {
  hidden: () => true, baptist, cornwallflats, whitegrid, blackglass, sportannex, kettle, century, dunning, archertower, legis, cityhall, rosary, hotelsask, casino, saskpower, museum, science, imax, brandt, globe, cornwall, conexus, fcc, delta, knox, darke, college, library, sasktel, avord, canadalife, govhouse, mackenzie, fnuniv, archer, sgi, hill3, cooperators, dominion, leader, willoughby, trustloan, victower, chateau, grenfell, tdtower, thehamilton, vic1901, conexusplaza, alvin, ramada, doubletree, bmo, agriculture, canlifetower, gardens, rbc, canadapost, parkade, nco, telephone, cooper, smithwhite, ribbed, court, landtitles, hail, stpaul, trianon, yellowflats, redroof, dewdney2206, blessed, broadcross,
  mc1: (b, o) => mccallum(b, o, [[1, 1]]), mc2: (b, o) => mccallum(b, o, [[-1, 1]]),
};
