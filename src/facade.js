// Volumetric architectural detail builder for Regina buildings and houses.
// All geometry writes directly into world.js's GB buffer builder (zero extra draw calls per building!)
// and registers deterministic steam/smoke plume + festive string-light anchors for clutter.js.
import { L } from './citytex.js';
import { keyOf } from './landmarks.js';

export const lin = h => {
  // Fast hex -> linear RGB without allocating THREE.Color inside hot loops
  const n = parseInt(h.slice(1), 16);
  const s = v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; };
  return [s((n >> 16) & 255), s((n >> 8) & 255), s(n & 255)];
};

const SNOW = lin('#f5f9ff');
const SNOW_DIRT = lin('#cbd2da');
const ICE = lin('#c6dceb');
const TRIM = lin('#efede7');
const DARK = lin('#44484d');
const IRON = lin('#2d3136');
const METAL = lin('#aeb5bb');
const METAL_D = lin('#7a8187');
const WOOD = lin('#7a5b40');
const BRICK_C = lin('#8a5a48');
const STONE = lin('#dfd5be');
const PIPE = lin('#5a6066');
const BULB_WARM = lin('#ffd58a');
const RAIL = lin('#343940');
const METER = lin('#949ba1');
const LOUVER = lin('#2e3338');
const CONDUIT = lin('#6d7379');
const SOFFIT = lin('#383c42');
const GARAGE_DARK = lin('#2a2e33');

// Every ordinary shop building of one or two storeys gets kit fronts (facadekit.js) instead of the flat walls here:
// here they keep only their roof. Landmarks draw themselves, and very large boxes stay as they are.
export const inKit = b => {
  if (b.k !== 2 || b.h < 3.8 || b.h >= 9 || keyOf(b)) return false;
  const p = b.p; let round = 0; for (let i = 0; i < p.length; i += 2) round += Math.hypot(p[(i + 2) % p.length] - p[i], p[(i + 3) % p.length] - p[i + 1]);
  return round < 220;
};

// Helper: hang a crisp row of low-poly icicles (2-triangle tapered shards) along segment p0 -> p1 at height y
export function addIcicleRow(g, x0, z0, x1, z1, y, nx, nz, seed, maxLen = .46, spacing = .85) {
  const len = Math.hypot(x1 - x0, z1 - z0);
  if (len < spacing) return;
  const count = Math.min(18, Math.max(2, Math.floor(len / spacing)));
  const tx = (x1 - x0) / len, tz = (z1 - z0) / len;
  for (let i = 0; i < count; i++) {
    const h = Math.sin(seed * 91.7 + i * 17.3) * 43758.5453;
    const f = h - Math.floor(h);
    if (f < .22) continue;
    const t = (i + .25 + f * .5) / count;
    const cx = x0 + (x1 - x0) * t + nx * .03;
    const cz = z0 + (z1 - z0) * t + nz * .03;
    const il = maxLen * (.42 + f * .75);
    const rw = .032 + f * .028;
    // Two crossed 1-triangle shards (4 verts? 6 verts total, ultra cheap!)
    const a = g.v(cx - tx * rw, y, cz - tz * rw, nx, .15, nz, ICE, 0, 0, L.snow + .3);
    const b = g.v(cx + tx * rw, y, cz + tz * rw, nx, .15, nz, ICE, 0, 0, L.snow + .3);
    const c = g.v(cx, y - il, cz, nx, -.2, nz, SNOW, 0, 0, L.snow + .3);
    g.i.push(a, c, b);
    const d = g.v(cx - nx * rw, y, cz - nz * rw, tx, .15, tz, ICE, 0, 0, L.snow + .3);
    const e = g.v(cx + nx * rw, y, cz + nz * rw, tx, .15, tz, ICE, 0, 0, L.snow + .3);
    const p = g.v(cx, y - il, cz, tx, -.2, tz, SNOW, 0, 0, L.snow + .3);
    g.i.push(d, p, e);
  }
}

// Office blocks: a band at every floor, upright fins, corner piers, a stone base and a deep cornice, so the glass reads as floors
const ALU = lin('#a3a9ae'), BRONZE = lin('#8a7660');
export function addOfficeFrame(g, a, le, nx, nz, { H, sh, fh, r }) {
  if (le < 4 || H < 7) return;
  const ry = Math.atan2(nx, nz), tx = (a[2] - a[0]) / le, tz = (a[3] - a[1]) / le, at = (s, d) => [a[0] + tx * s + nx * d, a[1] + tz * s + nz * d];
  const band = r < .34 ? STONE : r < .7 ? ALU : BRONZE, y0 = sh || 0, n = Math.max(1, Math.round((H - y0) / fh)), step = (H - y0) / n, skip = n > 16 ? 2 : 1;
  const run = (lo, hi, d, col, top = col, tl = L.plain) => { const m = at(le / 2, d / 2 - .03); g.box(m[0], m[1], le + d, d + .06, lo, hi, ry, col, L.plain, top, tl); };
  for (let i = skip; i < n; i += skip) run(y0 + i * step - .24, y0 + i * step + .14, .14, band);
  const bays = Math.max(1, Math.round(le / 6.4));
  for (let i = 0; i <= bays; i++) { const end = i === 0 || i === bays, q = at(Math.min(le - .2, Math.max(.2, le * i / bays)), end ? .10 : .12); g.box(q[0], q[1], end ? .55 : .16, end ? .24 : .26, y0, H - .5, ry, end ? STONE : band, L.plain); }
  if (sh) run(sh + .26, sh + .72, .22, STONE, SNOW, L.snow); else { run(0, 1.05, .22, STONE.map(v => v * .55)); run(1.05, 1.22, .30, STONE, SNOW, L.snow); }
  run(H - .78, H - .46, .26, STONE); run(H - .46, H - .04, .48, STONE, SNOW, L.snow);
}

// Add projecting window sills, lintels & jamb reveals along a building facade edge
export function addWindowRelief(g, a, le, nx, nz, { y0, y1, cw, fh, k, col, r }) {
  if (le < 4.5 || y1 - y0 < 2.2) return;
  const ry = Math.atan2(nx, nz);
  const tx = (a[2] - a[0]) / le, tz = (a[3] - a[1]) / le;
  const at = (s, d) => [a[0] + tx * s + nx * d, a[1] + tz * s + nz * d];
  const floors = Math.max(1, Math.round((y1 - y0) / fh));
  const fStep = (y1 - y0) / floors;
  const bays = Math.max(1, Math.round(le / cw));
  const bStep = le / bays;
  const sillC = k === 6 ? STONE : (r < .5 ? TRIM : STONE);
  const lintelC = k === 6 ? STONE : col.map(v => v * .70);
  // Keep triangle budget tight on mid/tall buildings with crisp string courses & vertical pier fins
  if (floors > 6 || floors * bays > 32) {
    const step = k === 4 ? fStep * 2 : fStep;
    const mid = at(le / 2, .13);
    for (let y = y0 + step; y < y1 - .45; y += step) {
      g.box(mid[0], mid[1], le + .16, .26, y - .10, y + .09, ry, k === 4 ? DARK : sillC, L.plain, SNOW, L.snow);
    }
    // Subtle vertical pilaster fins every 2-3 bays on tall blocks to catch raking sun
    const pStep = bays >= 6 ? Math.max(2, Math.round(bays / 3)) : 2;
    for (let bi = pStep; bi < bays; bi += pStep) {
      const pf = at(bStep * bi, .10);
      g.box(pf[0], pf[1], .24, .20, y0, y1, ry, k === 4 ? DARK : col.map(v => v * .80), L.plain);
    }
    return;
  }
  const ww = Math.min(bStep * .58, k === 4 ? 2.1 : 1.75);
  for (let fl = 0; fl < floors; fl++) {
    const fy = y0 + fl * fStep;
    const sillY = fy + fStep * .22;
    const headY = fy + fStep * .78;
    // Continuous thin string/belt course on masonry blocks
    if (fl > 0 && ((k === 2 && (fl === 1 || fl === floors - 1)) || (k === 6 && fl % 2 === 0) || (k === 3 && fl % 2 === 0))) {
      const mid = at(le / 2, .12);
      g.box(mid[0], mid[1], le + .20, .24, fy - .11, fy + .09, ry, sillC, L.plain, SNOW, L.snow);
    }
    for (let bi = 0; bi < bays; bi++) {
      const sc = bStep * (bi + .5);
      const pS = at(sc, .13);
      // Projecting snow-capped sill (15-16 cm reveal depth)
      g.box(pS[0], pS[1], ww + .22, .26, sillY - .10, sillY + .03, ry, sillC, L.plain, SNOW, L.snow);
      // Projecting lintel hood + left/right jamb reveals on brick, stone & apt buildings
      if (k === 2 || k === 6 || k === 3) {
        const pL = at(sc, .11);
        g.box(pL[0], pL[1], ww + .28, .22, headY, headY + .18, ry, lintelC, L.plain, SNOW, L.snow);
        if (floors <= 3 && bi < 5) {
          for (const side of [-1, 1]) {
            const pJ = at(sc + side * (ww * .5 + .05), .075);
            g.box(pJ[0], pJ[1], .10, .15, sillY + .02, headY, ry, col.map(v => v * .76), L.plain);
          }
        }
      }
    }
  }
}

// Add recessed entrance surround, canopy soffit, lighting strip and flanking sconces
export function addEntranceRecess(g, a, le, nx, nz, { k, H, front, col, sh, r }) {
  if (!front || le < 7 || H < 4) return;
  const ry = Math.atan2(nx, nz);
  const tx = (a[2] - a[0]) / le, tz = (a[3] - a[1]) / le;
  const at = (s, d) => [a[0] + tx * s + nx * d, a[1] + tz * s + nz * d];
  const sc = le * .5;
  const W = Math.min(5.6, le * .46);
  const ch = Math.min(3.35, H - .8);
  const frameC = k === 6 ? STONE : DARK;
  const pierC = k === 6 ? STONE : col.map(v => v * .72);
  // Deeper side piers & lintel to create a real recessed lobby threshold
  for (const s of [-1, 1]) {
    const pP = at(sc + s * (W * .5 - .22), .22);
    g.box(pP[0], pP[1], .44, .44, 0, ch, ry, pierC, L.plain);
    // Flanking wall lamp / sconce on outer face of pier
    const pL = at(sc + s * (W * .5 + .22), .16);
    g.box(pL[0], pL[1], .14, .18, 2.05, 2.34, ry, DARK, L.plain);
    g.box(pL[0] + nx * .06, pL[1] + nz * .06, .09, .08, 2.10, 2.28, ry, BULB_WARM, L.plain);
  }
  // Stepped canopy with underside soffit + warm entrance trim bar
  const pC = at(sc, 1.15);
  g.box(pC[0], pC[1], W + .4, 2.3, ch, ch + .28, ry, frameC, L.plain, SNOW, L.snow);
  g.box(pC[0], pC[1], W + .2, 2.1, ch - .06, ch, ry, SOFFIT, L.plain);
  // Warm soffit light bar tucked beneath canopy
  const pS = at(sc, .95);
  g.box(pS[0], pS[1], W * .55, .14, ch - .09, ch - .05, ry, BULB_WARM, L.plain);
  // Support columns pulled slightly back from edge for clean modern silhouette
  for (const s of [-1, 1]) {
    const q = at(sc + s * (W * .5 - .28), 2.02);
    g.box(q[0], q[1], .18, .18, 0, ch, ry, frameC, L.plain);
  }
  // Recessed threshold frame
  const pD = at(sc, .07);
  g.wall(pD[0] - tx * (W * .5 - .44), pD[1] - tz * (W * .5 - .44), pD[0] + tx * (W * .5 - .44), pD[1] + tz * (W * .5 - .44), 0, Math.min(2.9, ch - .15), [1, 1, 1], L.shop, Math.max(2.6, W - .88), Math.min(2.9, ch - .15), 2, 0, 1);
}

// Add downpipe mounting straps, vents, electric meters, and alley wall lamps
export function addWallDetails(g, a, le, nx, nz, { k, H, r, r2, i, front }) {
  if (front || le < 6 || H < 3.6) return;
  const ry = Math.atan2(nx, nz);
  const tx = (a[2] - a[0]) / le, tz = (a[3] - a[1]) / le;
  const at = (s, d) => [a[0] + tx * s + nx * d, a[1] + tz * s + nz * d];
  // Electric meter box + vertical conduit on alley/side wall
  if (i % 2 === 1 || k === 5) {
    const ms = le * (.16 + (r * .22));
    const mp = at(ms, .13);
    g.box(mp[0], mp[1], .48, .22, 1.22, 1.84, ry, METER, L.plain);
    g.box(mp[0] + nx * .10, mp[1] + nz * .10, .20, .06, 1.48, 1.68, ry, DARK, L.plain);
    // Vertical conduit run up the wall
    g.cyl(mp[0] - tx * .14, mp[1] - tz * .14, .025, .025, 1.84, Math.min(H - .8, 4.6), CONDUIT, L.plain, 5);
    g.cyl(mp[0] - tx * .14, mp[1] - tz * .14, .025, .025, .1, 1.22, CONDUIT, L.plain, 5);
  }
  // Recessed louver / exhaust vent grille on commercial, apartment & warehouse side walls
  if (le > 8) {
    const vs = le * (.68 + (r2 - .5) * .18);
    const vy = Math.min(H - 1.8, k === 5 ? H - 2.2 : 2.8 + (r * 1.4));
    const vp = at(vs, .08);
    const vw = k === 5 ? 1.55 : .95, vh = k === 5 ? .95 : .68;
    g.box(vp[0], vp[1], vw + .14, .14, vy - .06, vy + vh + .06, ry, METAL_D, L.plain);
    g.box(vp[0] + nx * .03, vp[1] + nz * .03, vw, .10, vy, vy + vh, ry, LOUVER, L.plain);
    // Horizontal louver blades
    const nb = k === 5 ? 4 : 3;
    for (let b = 0; b < nb; b++) {
      const ly = vy + (b + .5) * (vh / nb);
      g.box(vp[0] + nx * .07, vp[1] + nz * .07, vw - .04, .05, ly - .02, ly + .03, ry, METAL, L.plain);
    }
  }
  // Security bulkhead wall lamp on brick/apt/warehouse side walls
  if (le > 9 && (k === 2 || k === 3 || k === 5) && r > .22) {
    const ls = le * (.42 + (r2 - .5) * .12);
    const lp = at(ls, .15);
    g.box(lp[0], lp[1], .24, .22, 2.75, 2.98, ry, DARK, L.plain);
    g.box(lp[0] + nx * .08, lp[1] + nz * .08, .18, .08, 2.78, 2.92, ry, BULB_WARM, L.plain);
  }
}

// Add iron fire escape (landings + angled zig-zag stairs + railings) on older brick buildings
export function addFireEscape(g, a, le, nx, nz, H, sPos) {
  if (H < 6.8 || le < 5) return;
  const ry = Math.atan2(nx, nz);
  const tx = (a[2] - a[0]) / le, tz = (a[3] - a[1]) / le;
  const at = (s, d) => [a[0] + tx * s + nx * d, a[1] + tz * s + nz * d];
  const fl = Math.min(5, Math.floor((H - 1.5) / 3.2));
  const fH = 3.2;
  const W = 2.6, D = 1.05;
  for (let f = 1; f <= fl; f++) {
    const y = f * fH;
    const p = at(sPos, D * .5);
    const o = at(sPos, D);
    // Landing grate slab
    g.box(p[0], p[1], W, D, y - .08, y + .03, ry, IRON, L.plain, SNOW_DIRT, L.snow);
    // Front railing top bar + corner posts
    g.box(o[0], o[1], W, .06, y + .88, y + .95, ry, IRON, L.plain);
    for (const s of [-W * .48, 0, W * .48]) {
      const rp = at(sPos + s, D);
      g.box(rp[0], rp[1], .05, .05, y, y + .95, ry, IRON, L.plain);
    }
    // Diagonal stair stringer to floor below (alternating side)
    if (f > 1) {
      const s0 = sPos + (f % 2 ? -W * .35 : W * .35);
      const s1 = sPos - (f % 2 ? -W * .35 : W * .35);
      const q0 = at(s0, D * .55), q1 = at(s1, D * .55);
      const yLow = (f - 1) * fH + .05;
      g.quad([[q0[0], y, q0[1]], [q1[0], yLow, q1[1]], [q1[0], yLow + .16, q1[1]], [q0[0], y + .16, q0[1]]], IRON, L.plain);
    } else {
      // Retractable lower ladder rail hanging down toward alley
      const lp = at(sPos + W * .25, D * .85);
      g.box(lp[0], lp[1], .05, .05, 1.8, y + .05, ry, IRON, L.plain);
      const lp2 = at(sPos - W * .05, D * .85);
      g.box(lp2[0], lp2[1], .05, .05, 1.8, y + .05, ry, IRON, L.plain);
    }
  }
}

// Vertical rain downpipe/gutter on building corners with mounting straps & bottom kickout
export function addDownpipe(g, x, z, nx, nz, y0, y1) {
  const px = x + nx * .14, pz = z + nz * .14;
  g.cyl(px, pz, .055, .055, y0, y1, PIPE, L.plain, 6);
  // Hopper head at roofline
  if (y1 - y0 > 2.2) g.box(px, pz, .22, .18, y1 - .28, y1, Math.atan2(nx, nz), DARK, L.plain);
  // Small curved kickout near ground
  g.box(px + nx * .14, pz + nz * .14, .11, .26, y0 + .02, y0 + .12, Math.atan2(nx, nz), PIPE, L.plain);
}

// Ultra-lightweight rooftop silhouette plant for distant/tall skyline towers (stair hut + cooling unit + mast)
export function addSkylinePlant(g, b, o, par, r, r2, pipFn) {
  if (!o || o.A < 80 || b.k === 6) return;
  const yR = b.h - par, ry = Math.atan2(-o.uz, o.ux), ux = o.ux, uz = o.uz;
  const W = o.a1 - o.a0, D = o.b1 - o.b0;
  const toXZ = (a, c) => [a * ux - c * uz, a * uz + c * ux];
  if (W > 9 && D > 9) {
    const ph = b.k === 4 ? 3.8 : 2.6, pw = Math.min(8.5, W * .30), pd = Math.min(6.5, D * .30);
    const [px, pz] = toXZ(o.a0 + W * (.3 + r * .4), o.b0 + D * (.3 + r2 * .4));
    if (pipFn(px, pz, b.p)) {
      g.box(px, pz, pw, pd, yR, yR + ph, ry, METAL_D, L.metal, SNOW, L.snow);
      g.box(px + ux * (pw * .51), pz + uz * (pw * .51), .22, pd * .42, yR + ph * .4, yR + ph * .82, ry, DARK, L.plain);
      if (r > .28) g.cyl(px, pz, .09, .03, yR + ph, yR + ph + 8.5, METAL_D, L.plain, 6);
    }
  }
  const [hx, hz] = toXZ(o.a0 + W * (.72 - r * .25), o.b0 + D * (.28 + r2 * .25));
  if (pipFn(hx, hz, b.p)) {
    g.box(hx, hz, Math.min(4.2, W * .22), Math.min(3.0, D * .22), yR, yR + 1.8, ry, METAL, L.metal, SNOW, L.snow);
  }
}

// Rooftop clutter: HVAC units, ducts, exhaust vents, chimneys, satellite dishes, water tank
export function addRoofClutter(g, b, o, par, r, r2, hashFn, pipFn, plumes) {
  if (!o || o.A < 65 || b.k === 6) return;
  const H = b.h;
  const yR = H - par;
  const ry = Math.atan2(-o.uz, o.ux);
  const ux = o.ux, uz = o.uz;
  const W = o.a1 - o.a0, D = o.b1 - o.b0;
  const toXZ = (a, c) => [a * ux - c * uz, a * uz + c * ux];

  // Elevator/stair penthouse on taller or wide blocks
  if ((b.k === 4 || b.k === 3 || (b.k === 2 && o.A > 420)) && W > 10 && D > 10) {
    const ph = b.k === 4 ? 3.4 : 2.3;
    const pw = Math.min(7.5, W * .28), pd = Math.min(6.0, D * .28);
    const pa = o.a0 + W * (.28 + r * .44), pc = o.b0 + D * (.28 + r2 * .44);
    const [px, pz] = toXZ(pa, pc);
    if (pipFn(px, pz, b.p)) {
      g.box(px, pz, pw, pd, yR, yR + ph, ry, lin('#aeb4b8'), L.metal, SNOW, L.snow);
      // Louvered exhaust hood on side
      g.box(px + ux * (pw * .52), pz + uz * (pw * .52), .22, pd * .45, yR + ph * .4, yR + ph * .82, ry, DARK, L.plain);
      // Thin antenna/mast on penthouse
      if (b.k === 4 && r > .35) {
        g.cyl(px, pz, .08, .03, yR + ph, yR + ph + 7.5, METAL_D, L.plain, 6);
      }
    }
  }

  // Water tank on legs on older mid-rise brick buildings
  if (b.k === 2 && H > 9 && H < 28 && o.A > 200 && r2 > .72) {
    const [wx, wz] = toXZ(o.a0 + W * .3, o.b0 + D * .3);
    if (pipFn(wx, wz, b.p)) {
      const ty = yR + 2.6;
      for (const sx of [-.9, .9]) for (const sz of [-.9, .9]) {
        const lx = wx + sx * ux - sz * uz, lz = wz + sx * uz + sz * ux;
        g.cyl(lx, lz, .09, .09, yR, ty, IRON, L.plain, 6);
      }
      g.cyl(wx, wz, 1.55, 1.55, ty, ty + 3.0, WOOD, L.plain, 10);
      g.cyl(wx, wz, 1.62, 1.62, ty + .6, ty + .72, IRON, L.plain, 10);
      g.cyl(wx, wz, 1.62, 1.62, ty + 2.0, ty + 2.12, IRON, L.plain, 10);
      g.cyl(wx, wz, 1.7, .08, ty + 3.0, ty + 4.1, SNOW, L.snow, 10);
    }
  }

  // HVAC units with sheet-metal ducts
  const nHvac = Math.min(7, Math.max(1, Math.floor(o.A / 160)));
  for (let q = 0; q < nHvac; q++) {
    const ha = o.a0 + W * (.16 + hashFn(b.x, b.z, q + 11) * .68);
    const hc = o.b0 + D * (.16 + hashFn(b.z, b.x, q + 23) * .68);
    const [x, z] = toXZ(ha, hc);
    if (!pipFn(x, z, b.p)) continue;
    const uw = 1.8 + hashFn(q, b.x, 3) * 1.4, ud = 1.4 + hashFn(b.z, q, 5) * 1.0, uh = .95 + hashFn(b.x, q, 7) * .65;
    g.box(x, z, uw, ud, yR, yR + uh, ry, METAL, L.metal, SNOW, L.snow);
    // Dark fan/louver ring on top
    g.cyl(x, z, Math.min(uw, ud) * .3, Math.min(uw, ud) * .3, yR + uh, yR + uh + .09, IRON, L.plain, 8);
    // Galvanized duct run adjacent to unit
    if (q % 2 === 0 && W > 8) {
      const dx = x + ux * (uw * .5 + 1.1), dz = z + uz * (uw * .5 + 1.1);
      if (pipFn(dx, dz, b.p)) g.box(dx, dz, 2.2, .45, yR + .2, yR + .62, ry, METAL_D, L.metal, SNOW, L.snow);
    }
    // Register steam/heat plume from rooftop HVAC vents
    if (plumes && q < 2 && hashFn(b.x, b.z, q + 41) < .65) {
      plumes.push({ x, y: yR + uh + .25, z, k: 'vent' });
    }
  }

  // Rooftop exhaust stacks / chimneys
  const nVent = Math.min(5, Math.max(1, Math.floor(o.A / 240)));
  for (let v = 0; v < nVent; v++) {
    const va = o.a0 + W * (.14 + hashFn(b.x, v, 51) * .72);
    const vc = o.b0 + D * (.14 + hashFn(v, b.z, 61) * .72);
    const [vx, vz] = toXZ(va, vc);
    if (!pipFn(vx, vz, b.p)) continue;
    const vh = 1.1 + hashFn(vx, vz, 71) * 1.4;
    if (v === 0 && b.k === 2) {
      g.box(vx, vz, .85, .85, yR, yR + vh + .5, ry, BRICK_C, L.brick, DARK, L.plain);
      if (plumes) plumes.push({ x: vx, y: yR + vh + .6, z: vz, k: 'chimney' });
    } else {
      g.cyl(vx, vz, .22, .18, yR, yR + vh, METAL_D, L.plain, 7);
      g.cyl(vx, vz, .32, .32, yR + vh, yR + vh + .1, DARK, L.plain, 7);
    }
  }

  // Small rooftop satellite dish on ~35% of commercial/apartments
  if (o.A > 140 && r < .38) {
    const [sx, sz] = toXZ(o.a0 + W * .75, o.b0 + D * .25);
    if (pipFn(sx, sz, b.p)) {
      g.cyl(sx, sz, .08, .08, yR, yR + .8, IRON, L.plain, 6);
      g.cyl(sx + ux * .15, sz + uz * .15, .62, .12, yR + .9, yR + 1.35, TRIM, L.plain, 10);
    }
  }
}

// Add enhanced residential house details: downpipes on front & side eaves, side electric/gas meter, side brick chimney, vents, icicles, porch light & string lights
export function addHouseDetails(g, { x0, z0, dx, dz, le, nx, nz, ry, y, r, r2, dt, col, y1, bm, o, bulbs, plumes, b, fine }) {
  const at = (s, d) => [x0 + dx * s + nx * d, z0 + dz * s + nz * d];
  // Downpipes at front corners
  addDownpipe(g, x0, z0, nx, nz, 0, y);
  addDownpipe(g, x0 + dx * le, z0 + dz * le, nx, nz, 0, y);

  // Side-wall details (eave downspouts, meter boxes, exterior brick chimney stack, dryer/furnace vents)
  if (fine && b && b.p) {
    const p = b.p, n = p.length / 2;
    let meterDone = false, chimDone = false, ventDone = false, sidePipeCount = 0;
    for (let i = 0; i < n; i++) {
      if (i === b.f) continue;
      const j = (i + 1) % n;
      const ax = p[i * 2], az = p[i * 2 + 1], bx = p[j * 2], bz = p[j * 2 + 1];
      const sle = Math.hypot(bx - ax, bz - az);
      if (sle < 3.6) continue;
      const stx = (bx - ax) / sle, stz = (bz - az) / sle;
      const snx = stz, snz = -stx, sry = Math.atan2(snx, snz);
      const sat = (s, d) => [ax + stx * s + snx * d, az + stz * s + snz * d];
      const isEaveSide = o && Math.abs(snx * (-o.uz) + snz * o.ux) > .65;

      // Downspout tucked at corner of eave-bearing side/rear walls
      if (sidePipeCount < 2 && (isEaveSide || i === (b.f + 2) % n)) {
        const corner = (i + Math.floor(r * 2)) % 2 ? .22 : sle - .22;
        const cp = sat(corner, 0);
        addDownpipe(g, cp[0], cp[1], snx, snz, 0, y);
        sidePipeCount++;
      }

      // Electric meter box + vertical conduit + gas meter riser on a side wall (~62% of houses)
      if (!meterDone && sle >= 4.4 && r > .20) {
        meterDone = true;
        const ms = sle * (.22 + r2 * .28);
        const mp = sat(ms, .10);
        g.box(mp[0], mp[1], .36, .16, 1.18, 1.62, sry, METER, L.plain);
        g.box(mp[0] + snx * .07, mp[1] + snz * .07, .15, .05, 1.34, 1.50, sry, DARK, L.plain);
        g.cyl(mp[0] - stx * .10, mp[1] - stz * .10, .022, .022, 1.62, Math.min(y - .35, 3.2), CONDUIT, L.plain, 5);
        g.cyl(mp[0] - stx * .10, mp[1] - stz * .10, .022, .022, .05, 1.18, CONDUIT, L.plain, 5);
        // Small side gas meter box beside electric meter on half of those
        if (r2 > .45) {
          const gp = sat(ms + .55, .10);
          g.box(gp[0], gp[1], .26, .18, .48, .78, sry, PIPE, L.plain);
          g.cyl(gp[0] + stx * .06, gp[1] + stz * .06, .02, .02, 0, .48, PIPE, L.plain, 5);
        }
      }

      // Exterior side-wall brick chimney stack on ~25% of houses
      if (!chimDone && sle >= 5.2 && r > .72 && r2 > .32) {
        chimDone = true;
        const cs = sle * (.46 + (r - .72) * .8);
        const cp = sat(cs, .18);
        const topY = y1 + .55;
        g.box(cp[0], cp[1], .82, .42, 0, y + .2, sry, BRICK_C, L.brick);
        g.box(cp[0], cp[1], .72, .38, y + .2, topY, sry, BRICK_C, L.brick, SNOW, L.snow);
        g.box(cp[0], cp[1], .84, .48, topY - .12, topY + .04, sry, STONE, L.plain, SNOW, L.snow);
        g.cyl(cp[0], cp[1], .12, .12, topY + .04, topY + .24, DARK, L.plain, 6);
        if (plumes) plumes.push({ x: cp[0], y: topY + .3, z: cp[1], k: 'chimney' });
      }

      // Small galvanized furnace / dryer exhaust hood on lower side wall
      if (!ventDone && sle >= 4.2 && r2 < .65) {
        ventDone = true;
        const vs = sle * (.72 - r * .2);
        const vp = sat(vs, .06);
        g.box(vp[0], vp[1], .26, .10, .62, .86, sry, METAL, L.plain);
        g.box(vp[0] + snx * .04, vp[1] + snz * .04, .18, .05, .64, .74, sry, DARK, L.plain);
      }
    }
  } else if (le > 4.2 && r > .18) {
    // Fallback meter placement when side footprint isn't passed
    const mp = at(Math.max(.55, Math.min(le - .55, r > .58 ? .62 : le - .62)), .08);
    g.box(mp[0], mp[1], .34, .16, 1.15, 1.56, ry, METER, L.plain);
    g.box(mp[0] + nx * .06, mp[1] + nz * .06, .14, .05, 1.32, 1.46, ry, DARK, L.plain);
  }

  // Subtle icicles along front eave
  if (r2 > .32 && le > 4.5) {
    addIcicleRow(g, x0 + nx * .42, z0 + nz * .42, x0 + dx * le + nx * .42, z0 + dz * le + nz * .42, y - .12, nx, nz, r * 91 + r2 * 13, .42, .95);
  }

  // Warm porch sconce beside front door
  if (le > 3) {
    const lp = at(dt + .88, .18);
    g.box(lp[0], lp[1], .11, .11, 1.92, 2.12, ry, BULB_WARM, L.plain); g.box(lp[0], lp[1], .16, .17, 2.12, 2.17, ry, DARK, L.plain); g.box(lp[0], lp[1], .14, .15, 1.88, 1.92, ry, DARK, L.plain);
  }

  // Register chimney plume anchor on ~58% of houses that have chimneys
  if (plumes && r > .3 && o && r2 > .38) {
    const cx = (o.a0 + (o.a1 - o.a0) * (.3 + r2 * .4)) * o.ux - (bm + (o.b1 - o.b0) * .12) * o.uz;
    const cz = (o.a0 + (o.a1 - o.a0) * (.3 + r2 * .4)) * o.uz + (bm + (o.b1 - o.b0) * .12) * o.ux;
    plumes.push({ x: cx, y: y1 + .85, z: cz, k: 'chimney' });
  }

  // Festive winter / Diwali / Christmas string lights along front eave on ~38% of houses
  if (bulbs && le > 5 && r < .40) {
    const n = Math.min(10, Math.max(4, Math.floor(le / 1.15)));
    const palette = r < .18 ? 0 : r < .30 ? 1 : 2; // 0: warm white, 1: gold/amber Diwali, 2: muted festive multi
    for (let i = 0; i < n; i++) {
      const s = (i + .5) / n * le;
      const bp = at(s, .46);
      const sag = Math.sin((i % 5) / 4 * Math.PI) * .14;
      bulbs.push({ x: bp[0], y: y - .12 - sag, z: bp[1], p: palette, i });
    }
  }

  // Optional crisp second-storey balcony/planter rail on taller houses
  if (y > 5.2 && le > 7.5 && r2 > .68) {
    const bp = at(dt, .68);
    g.box(bp[0], bp[1], 2.8, 1.0, 2.95, 3.08, ry, TRIM, L.plain, SNOW, L.snow);
    const bo = at(dt, 1.14);
    g.box(bo[0], bo[1], 2.8, .06, 3.86, 3.93, ry, TRIM, L.plain); g.box(bo[0], bo[1], 2.8, .05, 3.16, 3.21, ry, TRIM, L.plain);
    for (let i = 0; i <= 14; i++) { const q = at(dt - 1.38 + i * .197, 1.14), e = i % 14 ? .035 : .09; g.box(q[0], q[1], e, e, 3.06, i % 14 ? 3.88 : 4, ry, TRIM, L.plain); }
    for (const s of [-1, 1]) { const q = at(dt + s * 1.37, .6); g.box(q[0], q[1], .05, 1.06, 3.86, 3.93, ry, TRIM, L.plain); for (let i = 0; i < 5; i++) { const e = at(dt + s * 1.37, .15 + i * .2); g.box(e[0], e[1], .035, .035, 3.06, 3.88, ry, TRIM, L.plain); } }
  }
}

// Keep unused reference check happy while exporting clean helpers
export { SNOW, SNOW_DIRT, TRIM, DARK, STONE, RAIL, BRICK_C };
