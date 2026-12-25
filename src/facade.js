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

// Street-level base for mid-rise and tall buildings (stone/apt/office): darker plinth, ground-floor shop/lobby bays,
// recessed entrance canopy, sign band, piers, doors, vents, downpipe and wall lamps using merged tile geometry only.
export function addStreetBase(g, a, le, nx, nz, { k, H, sh, col, r, r2, i, front }) {
  if (le < 5.5 || H < 4.5) return;
  const ry = Math.atan2(nx, nz);
  const tx = (a[2] - a[0]) / le, tz = (a[3] - a[1]) / le;
  const at = (s, d) => [a[0] + tx * s + nx * d, a[1] + tz * s + nz * d];
  const baseH = sh || Math.min(3.8, H * .34);
  const plinthH = .72;
  const plinthC = k === 6 ? STONE.map(v => v * .46) : col.map(v => v * .38);
  const pierC = k === 6 ? STONE.map(v => v * .76) : col.map(v => v * .70);
  const bandC = r < .35 ? lin('#2a3036') : r < .68 ? lin('#3a2f28') : lin('#242d36');
  const capC = k === 6 ? STONE.map(v => v * .88) : TRIM;

  // Darker stone plinth + thin drip ledge along the pavement edge
  const mid = at(le * .5, .07);
  g.box(mid[0], mid[1], le + .16, .16, 0, plinthH, ry, plinthC, L.slab);
  g.box(mid[0] + nx * .03, mid[1] + nz * .03, le + .22, .20, plinthH, plinthH + .07, ry, capC, L.plain, SNOW, L.snow);

  // Projecting sign band / fascia + thin snow-capped cornice separating ground floor from upper stories
  const signLo = Math.max(plinthH + 2.15, baseH - .56);
  const mBand = at(le * .5, .09);
  g.box(mBand[0], mBand[1], le + .18, .20, signLo, baseH, ry, bandC, L.plain);
  g.box(mBand[0] + nx * .07, mBand[1] + nz * .07, le + .28, .32, baseH, baseH + .14, ry, capC, L.plain, SNOW, L.snow);

  // Bays: shop windows / dark lobby glazing between solid masonry piers
  const bays = Math.max(1, Math.min(8, Math.round(le / 4.2)));
  const bStep = le / bays;
  const hasShop = front || (k === 6 && le >= 7) || (k === 3 && le >= 9) || (k === 4 && le >= 7);
  const entBay = hasShop && bays >= 2 ? Math.floor(bays / 2) : (hasShop && le >= 7.5 ? 0 : -1);

  for (let bi = 0; bi < bays; bi++) {
    const s0 = bi * bStep, s1 = (bi + 1) * bStep, sc = (s0 + s1) * .5;
    const isEnt = bi === entBay && !(front && (k === 3 || k === 4 || k === 6));
    if (isEnt) {
      // Recessed entrance with dark frame, stepped canopy and warm soffit light
      const eW = Math.min(3.1, bStep - .7);
      const p0 = at(sc - eW * .5, .05), p1 = at(sc + eW * .5, .05);
      g.wall(p0[0], p0[1], p1[0], p1[1], .05, signLo - .08, [1, 1, 1], L.shop, Math.max(2.6, eW), signLo - .12, bi + i, 0, 1);
      const pCan = at(sc, .92);
      g.box(pCan[0], pCan[1], eW + .65, 1.84, signLo - .10, signLo + .14, ry, bandC, L.plain, SNOW, L.snow);
      g.box(pCan[0], pCan[1], eW + .45, 1.66, signLo - .15, signLo - .10, ry, SOFFIT, L.plain);
      g.box(pCan[0], pCan[1], eW * .6, .14, signLo - .18, signLo - .14, ry, BULB_WARM, L.plain);
      for (const sd of [-1, 1]) {
        const pPost = at(sc + sd * (eW * .5 + .06), 1.66);
        g.box(pPost[0], pPost[1], .13, .13, 0, signLo - .10, ry, DARK, L.plain);
      }
    } else if (hasShop && !(bi === bays - 1 && bays >= 4 && !front && r2 > .35)) {
      // Shop window bay reusing existing lit shop room / lobby glazing
      const pad = .38;
      const p0 = at(s0 + pad, .048), p1 = at(s1 - pad, .048);
      const wWin = bStep - pad * 2;
      if (wWin > 1.4) {
        g.wall(p0[0], p0[1], p1[0], p1[1], plinthH + .07, signLo - .04, [1, 1, 1], L.shop, Math.max(2.8, wWin), signLo - plinthH - .10, bi * 2 + i, Math.floor(r * 13), 1);
        // Thin dark mullion framing top transom
        const pTr = at(sc, .07);
        g.box(pTr[0], pTr[1], wWin + .08, .08, signLo - .55, signLo - .49, ry, DARK, L.plain);
      }
    } else {
      // Secondary solid bay: steel service door + exhaust louver vent
      const pDoor = at(sc - .45, .06);
      g.box(pDoor[0], pDoor[1], 1.18, .12, 0, 2.28, ry, DARK, L.plain);
      g.box(pDoor[0] + nx * .03, pDoor[1] + nz * .03, .98, .08, .04, 2.16, ry, lin('#3f464d'), L.plain);
      const pV = at(sc + .85, .07);
      g.box(pV[0], pV[1], .86, .12, plinthH + 1.05, plinthH + 1.65, ry, METAL_D, L.plain);
      g.box(pV[0] + nx * .04, pV[1] + nz * .04, .74, .06, plinthH + 1.12, plinthH + 1.58, ry, LOUVER, L.plain);
    }
  }

  // Masonry piers dividing bays + warm wall sconces at eye height
  for (let bi = 0; bi <= bays; bi++) {
    const s = Math.min(le - .26, Math.max(.26, bi * bStep));
    const end = bi === 0 || bi === bays;
    const pP = at(s, .10);
    g.box(pP[0], pP[1], end ? .56 : .48, .22, plinthH, baseH, ry, pierC, L.plain);
    if (!end && (bi % 2 === 1 || bays <= 3)) {
      const pL = at(s, .24);
      g.box(pL[0], pL[1], .14, .16, 2.12, 2.38, ry, DARK, L.plain);
      g.box(pL[0] + nx * .05, pL[1] + nz * .05, .09, .08, 2.16, 2.32, ry, BULB_WARM, L.plain);
    }
  }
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
  if (r2 > .22 && le > 4.2) {
    addIcicleRow(g, x0 + nx * .44, z0 + nz * .44, x0 + dx * le + nx * .44, z0 + dz * le + nz * .44, y - .12, nx, nz, r * 91 + r2 * 13, .52, .82);
  }

  // Front step handrails for narrow houses (porch() only handles le >= 7)
  if (fine && le > 3 && le <= 7) {
    for (const s of [-1, 1]) {
      const rp = at(dt + s * .88, .66);
      g.box(rp[0], rp[1], .06, 1.18, .92, .99, ry, IRON, L.plain);
      for (const d of [.22, 1.18]) {
        const pp = at(dt + s * .88, d);
        g.box(pp[0], pp[1], .055, .055, .36, .96, ry, IRON, L.plain);
      }
    }
  }

  // Rounded uneven roof snow lip at both eaves & bare shingle melt patch around chimney (fine only, low vertex count)
  if (fine && o && y1 > y + .35) {
    const e = .45, H = y1 - y, half = (o.b1 - o.b0) / 2 + e, hip = r < .35 ? (o.b1 - o.b0) * .35 : 0;
    const Pr = (a, h, q) => [a * o.ux - q * o.uz, h, a * o.uz + q * o.ux];
    const roofY = q => y + .06 + (H + .1) * Math.max(0, Math.min(1, 1 - Math.abs(q - bm) / half));
    const aL = o.a0 - e + hip * .35, aR = o.a1 + e - hip * .35;
    if (aR - aL > 2.2) {
      const N = 5;
      for (const side of [-1, 1]) {
        const qE = side < 0 ? o.b0 - e : o.b1 + e;
        const rBack = [], rTop = [], rLip = [], rBot = [];
        for (let i = 0; i <= N; i++) {
          const t = i / N, a = aL + (aR - aL) * t;
          const fn = Math.sin((r * 41.7 + r2 * 19.3 + i * 2.13 + side * 7.1) * 12.9898) * 43758.5453;
          const fv = fn - Math.floor(fn);
          const endT = Math.sin(t * Math.PI);
          const thick = (.11 + fv * .24) * (.55 + .45 * endT);
          const drop = .05 + fv * .11;
          const qIn = qE - side * .46;
          rBack.push(Pr(a, roofY(qIn) + .02, qIn));
          rTop.push(Pr(a, roofY(qE) + thick, qE - side * .06));
          rLip.push(Pr(a, roofY(qE) + thick * .35, qE + side * (.08 + fv * .08)));
          rBot.push(Pr(a, roofY(qE) - drop, qE + side * .02));
        }
        band(g, rBack, rTop, SNOW, L.snow + .3);
        band(g, rTop, rLip, SNOW, L.snow + .3);
        band(g, rLip, rBot, SNOW_DIRT, L.snow + .3);
      }
    }
    // Bare shingle melt patch + raised flue cap on houses that have a chimney (matches world.js r > .28)
    if (r > .28) {
      const ca = o.a0 + (o.a1 - o.a0) * (.3 + r2 * .4);
      const cq = bm + (o.b1 - o.b0) * .12;
      const side = cq >= bm ? 1 : -1;
      const mw = 1.15 + r2 * .48, mq0 = Math.max(bm + side * .08, cq - .82), mq1 = Math.min(o.b1 + e - .26, Math.max(bm + side * .40, cq + .78));
      if (mq1 - mq0 > .25) {
        const SHINGLE_DARK = lin('#2e2a28');
        const lift = .035;
        const p0 = Pr(ca - mw, roofY(mq0) + lift, mq0);
        const p1 = Pr(ca + mw, roofY(mq0) + lift, mq0);
        const p2 = Pr(ca + mw * .82, roofY(mq1) + lift, mq1);
        const p3 = Pr(ca - mw * .78, roofY(mq1) + lift, mq1);
        const sN = side < 0 ? [o.uz, .85, -o.ux] : [-o.uz, .85, o.ux];
        const nl = Math.hypot(sN[0], sN[1], sN[2]) || 1;
        const i0 = g.v(p0[0], p0[1], p0[2], sN[0] / nl, sN[1] / nl, sN[2] / nl, SHINGLE_DARK, 0, 0, L.shingle);
        const i1 = g.v(p1[0], p1[1], p1[2], sN[0] / nl, sN[1] / nl, sN[2] / nl, SHINGLE_DARK, 1, 0, L.shingle);
        const i2 = g.v(p2[0], p2[1], p2[2], sN[0] / nl, sN[1] / nl, sN[2] / nl, SHINGLE_DARK, 1, 1, L.shingle);
        const i3 = g.v(p3[0], p3[1], p3[2], sN[0] / nl, sN[1] / nl, sN[2] / nl, SHINGLE_DARK, 0, 1, L.shingle);
        g.i.push(i0, i1, i2, i0, i2, i3);
      }
      const ch = Pr(ca, 0, cq);
      g.cyl(ch[0], ch[2], .11, .11, y1 + .80, y1 + 1.04, DARK, L.plain, 6);
      g.cyl(ch[0], ch[2], .22, .06, y1 + 1.06, y1 + 1.13, IRON, L.plain, 6);
    }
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

// ----- flat roofs as they look in a Regina winter. The prairie wind scours some strips down to membrane or gravel and
// banks the snow behind parapets and equipment. All plain geometry in the facade material: no new draws or shaders.
const WIND = [.8, .6];
const MEMBRANE = lin('#55575d'), GRAVEL = lin('#8a7f6f'), TAR = lin('#383b40'), THIN = lin('#b4bac2'), DRIFT = lin('#fbfdff'), GALV = lin('#9aa1a6'), GLASS = lin('#27333d'), CAPS = ['#4d5156', '#8e959b', '#6b5d4e', '#c9c2b2', '#343a40'].map(lin);
export const capColour = (r2, i) => CAPS[Math.floor(r2 * 97) % CAPS.length];

function seeded(hashFn, b) { let n = 0; const s = hashFn(b.x, b.z, 131); return () => { const v = Math.sin((s + ++n * .7371) * 917.13) * 43758.5453; return v - Math.floor(v); }; }
// an up-facing patch: points [x, y, z] and triangles between them, sharing corners so it costs few vertices
function skin(g, pts, faces, col, l) {
  const N = pts.map(() => [0, .001, 0]), F = [];
  for (const [i, j, k] of faces) {
    const A = pts[i], B = pts[j], C = pts[k], ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = C[0] - A[0], vy = C[1] - A[1], vz = C[2] - A[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const up = ny < 0 ? -1 : 1; if (Math.hypot(nx, ny, nz) < 1e-5) continue;
    F.push(up > 0 ? [i, j, k] : [i, k, j]);
    for (const q of [i, j, k]) { N[q][0] += nx * up; N[q][1] += ny * up; N[q][2] += nz * up; }
  }
  const id = pts.map((p, i) => { const [x, y, z] = N[i], q = Math.hypot(x, y, z) || 1; return g.v(p[0], p[1], p[2], x / q, y / q, z / q, col, p[0] / 4, p[2] / 4, l); });
  for (const [i, j, k] of F) g.i.push(id[i], id[j], id[k]);
}
// a strip between two rows of points
const band = (g, u, v, col, l) => { const n = u.length, faces = []; for (let k = 0; k < n - 1; k++) faces.push([k, k + 1, n + k + 1], [k, n + k + 1, n + k]); skin(g, u.concat(v), faces, col, l); };

export function roofDeck(g, b, o, par, r, r2, hashFn, pipFn, near, rim = true) {
  const p = b.p, n = p.length / 2, y = b.h - par, R = seeded(hashFn, b);
  // what kind of roof: deep snow, windswept gravel, seamed membrane, or old and patchy
  const kind = Math.floor(hashFn(b.z, b.x, 137) * 4), tone = [1, .78, .66, .88][kind] * (.93 + R() * .1);
  const snow = [SNOW[0] * tone, SNOW[1] * tone, SNOW[2] * tone * (kind === 3 ? .95 : 1.01)];
  const bare = kind === 1 || kind === 3 ? GRAVEL : MEMBRANE, bareL = bare === GRAVEL ? L.slab : L.plain, scour = [.55, 1.25, 1, .9][kind];
  // a swept roof is bare gravel with snow lying on it in patches, the others are snow with bare places
  const swept = kind === 1 && o && o.A > 120 && R() < .7;
  g.flat(p, y, swept ? GRAVEL : snow, swept ? L.slab : L.snow);
  if (!o || o.A < 40) return;
  const W = o.a1 - o.a0, D = o.b1 - o.b0, toXZ = (a, c) => [a * o.ux - c * o.uz, a * o.uz + c * o.ux];
  const inside = (x, z) => pipFn(x, z, p);
  // a ragged patch stretched along the wind, pulled in where it would pass the roof edge
  const blob = (cx, cz, rad, col, l, h, stretch = 1.5, sides = 7) => {
    const ring = [];
    for (let i = 0; i < sides; i++) {
      const t = i / sides * 6.28319, q = rad * (.55 + R() * .8), al = Math.cos(t) * q * stretch, ac = Math.sin(t) * q;
      let x = cx + WIND[0] * al - WIND[1] * ac, z = cz + WIND[1] * al + WIND[0] * ac;
      for (let k = 0; k < 4 && !inside(x, z); k++) { x = (x + cx) / 2; z = (z + cz) / 2; }
      ring.push([x, y + h, z]);
    }
    skin(g, [[cx, y + h, cz], ...ring], ring.map((_, i) => [0, 1 + i, 1 + (i + 1) % sides]), col, l);
  };
  const patch = (x, z, rad, stretch) => { if (swept) { blob(x, z, rad * 1.9, snow, L.snow, .035, stretch); return; } blob(x, z, rad * 1.35, THIN, L.snow, .03, stretch); blob(x, z, rad, bare, bareL, .06, stretch); };
  // a random point well inside the roof
  const spot = (m = .12) => { for (let k = 0; k < 6; k++) { const q = toXZ(o.a0 + W * (m + R() * (1 - 2 * m)), o.b0 + D * (m + R() * (1 - 2 * m))); if (inside(q[0], q[1])) return q; } return null; };

  // the parapet: its inside face, then drifts on the sheltered side and a scoured strip on the other, and lumpy snow on the cap
  const small = Math.min(W, D);
  for (let i = 0; i < (rim ? n : 0); i++) {
    const j = (i + 1) % n, ax = p[i * 2], az = p[i * 2 + 1], bx = p[j * 2], bz = p[j * 2 + 1], le = Math.hypot(bx - ax, bz - az);
    if (le < 2) continue;
    const tx = (bx - ax) / le, tz = (bz - az) / le, nx = tz, nz = -tx, at = (s, d, h) => [ax + tx * s - nx * d, y + h, az + tz * s - nz * d];
    const A = at(0, .2, 0), B = at(le, .2, 0);
    g.wall(B[0], B[2], A[0], A[2], y, b.h, CONC_IN, L.slab, 3, 3);
    if (le < 3.5 || small < 5) continue;
    const lee = nx * WIND[0] + nz * WIND[1], m = Math.min(8, Math.max(2, Math.round(le / 4.5))), step = (le - .4) / m;
    const rows = [];
    for (let k = 0; k <= m; k++) {
      const s = .2 + step * k;
      if (lee < .2) { const w = Math.min(small * .3, .6 + R() * R() * 2.8 * (.5 - lee * .6)), h = Math.min(par - .02, .16 + R() * .34); rows.push([at(s, .2, h), at(s, .2 + w * .45, h * .42 + .03), at(s, .2 + w, .012)]); }
      else { const w = Math.min(small * .34, Math.max(0, R() * 5 - .8) * scour); rows.push([at(s, .2, .065), at(s, .2 + w, .065), at(s, .2 + w + (w ? .25 + R() * .7 : 0), .035)]); }
    }
    const col3 = q => rows.map(v => v[q]);
    band(g, col3(0), col3(1), lee < .2 ? DRIFT : bare, lee < .2 ? L.snow : bareL); band(g, col3(1), col3(2), lee < .2 ? snow : THIN, L.snow);
    for (let s = R() * 1.2; s < le - .4;) {
      const len = Math.min(le - s, .6 + R() * 2.6), h = .06 + R() * .12, c = (q, d, hh) => at(s + len * q, d, par + .22 + hh);
      skin(g, [c(0, -.2, 0), c(1, -.2, 0), c(.12, 0, h), c(.88, 0, h * .7), c(0, .2, 0), c(1, .2, 0)], [[0, 1, 3], [0, 3, 2], [2, 3, 5], [2, 5, 4]], DRIFT, L.snow);
      s += len + (R() < .6 ? 1 + R() * 3 : 0);
    }
  }

  // open patches and, on membrane roofs, the welded seams showing through thin snow
  const nPatch = Math.min(9, Math.round(o.A / 170 * (swept ? 1.6 : scour)));
  for (let q = 0; q < nPatch; q++) { const s = spot(.16); if (s) patch(s[0], s[1], Math.min(small * .16, .8 + R() * R() * 3.6), 1.2 + R() * 1.4); }
  if (kind === 2 || (kind === 1 && R() < .5)) {
    const step = Math.max(3.6 + R() * 3, W / 16), long = D;
    for (let a = o.a0 + step * (.4 + R() * .5); a < o.a1 - 1; a += step) for (let c = o.b0 + .4; c < o.b0 + long - 1; c += 4.4) {
      if (R() < .3) continue;
      const P = [[a, c], [a + .22, c], [a + .22, c + 4], [a, c + 4]].map(([u, v]) => toXZ(u, v));
      if (!P.every(q => inside(q[0], q[1]))) continue;
      skin(g, P.map(q => [q[0], y + .075, q[1]]), [[0, 1, 2], [0, 2, 3]], TAR, L.plain);
    }
  }
  // long low drifts the wind has shaped, each with a soft crest that catches the sun on one side
  const nRidge = Math.min(8, Math.round(o.A / 180 * (kind === 0 || swept ? 1.3 : .6)));
  for (let q = 0; q < nRidge; q++) {
    const s = spot(.14); if (!s) continue;
    const len = Math.min(small * .22, 1 + R() * 2.8), wid = len * (.22 + R() * .2), h = .09 + R() * .2;
    const at = (al, ac, hh) => [s[0] + WIND[0] * al - WIND[1] * ac, y + hh, s[1] + WIND[1] * al + WIND[0] * ac];
    const head = at(-len * .55, 0, .012), tail = at(len * 1.2, (R() - .5) * wid, .012), lf = at(0, wid, .012), rt = at(0, -wid, .012), top = at(-len * .1, 0, h);
    skin(g, [head, lf, tail, rt, top], [[0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]], snow, L.snow);
  }

  // the small plant: vents with melted rings, pipe clusters, turbine vents, skylights, a pipe run, a stair head
  const ry = Math.atan2(-o.uz, o.ux);
  // a tail of snow in the shelter of something standing at x,z
  const tail = (x, z, half, h) => {
    const at = (al, ac, hh) => [x + WIND[0] * al - WIND[1] * ac, y + hh, z + WIND[1] * al + WIND[0] * ac];
    const L0 = at(half * .7, half, .015), R0 = at(half * .7, -half, .015), top = at(half * .9, 0, h), end = at(half * 2.6 + h * 2.5, 0, .015);
    if (!inside(end[0], end[2])) return;
    skin(g, [L0, end, R0, top], [[0, 1, 3], [1, 2, 3]], DRIFT, L.snow);
  };
  const nSmall = Math.min(near ? 9 : 4, Math.floor(o.A / 150));
  for (let q = 0; q < nSmall; q++) {
    const s = spot(.1); if (!s) continue;
    const [x, z] = s, pick = R();
    if (pick < .34) { const rad = .14 + R() * .2, h = .35 + R() * .55; patch(x, z, rad * 2.6, 1.15); g.cyl(x, z, rad, rad, y, y + h, GALV, L.plain, 4); g.cyl(x, z, rad * 1.7, .04, y + h, y + h + .26, R() < .5 ? GALV : IRON, L.plain, 5); }
    else if (pick < .52) { patch(x, z, .7, 1.2); for (let k = 0; k < 2; k++) g.cyl(x + (k - .5) * .42 * o.ux, z + (k - .5) * .42 * o.uz, .07, .07, y, y + .35 + R() * .5, IRON, L.plain, 3); }
    else if (pick < .66) { const w = .9 + R() * 1.2; g.box(x, z, w + .22, w * .8 + .22, y, y + .26, ry, GALV, L.plain); g.box(x, z, w, w * .8, y + .26, y + .4, ry, GLASS, L.plain); tail(x, z, w * .5, .2); }
    else if (pick < .84) { const w = .7 + R() * 1.1, h = .45 + R() * .7; patch(x, z, w * .8, 1.3); g.box(x, z, w, w * (.6 + R() * .5), y, y + h, ry + (R() < .3 ? 1.5708 : 0), R() < .5 ? GALV : METAL_D, L.metal, SNOW, L.snow); g.box(x, z, w * .5, .06, y + h * .25, y + h * .75, ry, LOUVER, L.plain); tail(x, z, w * .55, h * .5); }
    else { const len = 2.5 + R() * 5, x1 = x + o.ux * len, z1 = z + o.uz * len; if (!inside(x1, z1)) continue; g.box((x + x1) / 2, (z + z1) / 2, len, .16, y + .26, y + .42, ry, R() < .5 ? PIPE : GALV, L.plain); for (let k = 0; k <= len; k += 1.6) g.box(x + o.ux * k, z + o.uz * k, .16, .5, y, y + .26, ry, IRON, L.plain); }
  }
  if (small > 9 && o.A > 180 && R() < .7) {
    const s = spot(.24); if (!s) return;
    const [x, z] = s, w = 2.6 + R() * 1.4, d = 2.4 + R(), h = 2.2 + R() * .5, wall = R() < .5 ? CONC_IN : METAL_D;
    g.box(x, z, w, d, y, y + h, ry, wall, wall === METAL_D ? L.metal : L.slab, SNOW, L.snow);
    g.box(x, z, w + .24, d + .24, y + h, y + h + .14, ry, IRON, L.plain, SNOW, L.snow);
    g.box(x + o.ux * (w / 2 + .03), z + o.uz * (w / 2 + .03), .08, .95, y, y + 2.02, ry, IRON, L.plain);
    tail(x, z, Math.min(w, d) * .55, .7);
  }
}
const CONC_IN = lin('#77756f');

// ----- the blank walls of sheds, warehouses and low plain shops: a block or brick foot, joints, runs of dirty
// meltwater under the cap, a steel door, a pipe or two and the snow banked against the bottom
export function dressWall(g, b, a, le, nx, nz, { H, col, r, r2, i, front, hashFn, doors = [] }) {
  if (le < 3 || H < 2.6) return;
  const tx = (a[2] - a[0]) / le, tz = (a[3] - a[1]) / le, ry = Math.atan2(nx, nz), R = seeded(hashFn, { x: b.x + i * 3.7, z: b.z - i });
  const at = (s, d) => [a[0] + tx * s + nx * d, a[1] + tz * s + nz * d];
  const run = (s0, s1, d, y0, y1, c, l, c1) => { const p = at(s0, d), q = at(s1, d); g.wall(p[0], p[1], q[0], q[1], y0, y1, c, l, 3.3, 2.9, 0, 0, (y1 - y0) / 2.9, c1); };
  const own = !doors.length && !front && le > 9 && R() < .75 ? le * (.2 + R() * .6) : null, shutAt = own == null ? doors : [[own, 1.1]];
  const foot = Math.min(1.35, H * .3) * (.8 + .4 * r2), block = r < .55, fc = block ? CONC_IN : [col[0] * .5, col[1] * .42, col[2] * .4];
  if (!front) {
    run(0, le, .035, 0, foot, fc, block ? L.slab : L.bare);
    run(0, le, .1, foot, foot + .07, GALV, L.plain);
  }
  const bay = 5.5 + r2 * 3;
  for (let s = bay; s < le - 1; s += bay) { run(s - .04, s + .04, .03, front ? 0 : foot, H - .1, col.map(v => v * .42), L.plain); }
  // stains: dark at the cap or sill and fading back into the wall
  const nRun = Math.min(7, Math.floor(le / 4));
  for (let q = 0; q < nRun; q++) {
    const s = .2 + R() * (le - 1), w = .1 + R() * R() * .7, len = Math.min(H - foot - .1, .4 + R() * R() * 2.6), d = .042 + q * .0006, k = .34 + R() * .3;
    run(s, Math.min(le - .1, s + w), d, H - .06 - len, H - .06, col, L.plain, [col[0] * k, col[1] * k, col[2] * k]);
  }
  // a dark metal fascia under the cap, and on long walls a few small high windows
  if (!front && H > 3) {
    run(0, le, .05, H - .34, H - .04, IRON, L.plain);
    if (le > 12 && H > 4.2 && r2 > .35) for (let s = 2.5 + r * 2; s < le - 2; s += 5 + r2 * 4) { run(s - .62, s + .62, .052, H - 1.42, H - .68, GALV, L.plain); run(s - .53, s + .53, .056, H - 1.35, H - .75, GLASS, L.plain); }
  }
  if (own != null) {
    const q = at(own, .05); g.box(q[0], q[1], 1.2, .1, 0, 2.3, ry, IRON, L.plain);
    const d = at(own, .09); g.box(d[0], d[1], 1, .08, .1, 2.18, ry, lin(['#5b6470', '#6e3b32', '#4f5d4a', '#8d8f8c'][Math.floor(R() * 4)]), L.plain);
    const h = at(own, .55); g.box(h[0], h[1], 1.5, 1, 2.42, 2.52, ry, IRON, L.plain, SNOW, L.snow);
    g.box(d[0] + tx * .34 + nx * .05, d[1] + tz * .34 + nz * .05, .05, .05, 1.02, 1.16, ry, GALV, L.plain);
  }
  if (le > 6 && !front) {
    const s = le * (.1 + R() * .15), y1 = Math.min(H - .5, 2.4 + R() * 2);
    for (let k = 0; k < 2; k++) { const q = at(s + k * .18, .07); g.cyl(q[0], q[1], .035, .035, .2, y1 - k * .5, CONDUIT, L.plain, 3); }
    const q = at(s + .5, .1); g.box(q[0], q[1], .5, .18, 1.1, 1.75, ry, METER, L.plain, SNOW, L.snow);
    if (H > 3.4) { const v = at(le * (.6 + R() * .3), .2); g.box(v[0], v[1], .55, .42, H - 1.5, H - 1.05, ry, GALV, L.plain, SNOW, L.snow); run(le * .9 - .2, le * .9 + .15, .048, foot, H - 1.55, col, L.plain, col.map(v => v * .66)); }
  }
  // the snow banked along the foot, never across a door
  const m = Math.max(1, Math.round(le / 2.2)), rows = [];
  for (let k = 0; k <= m; k++) {
    const s = le * k / m, shut = shutAt.some(([c, half]) => Math.abs(s - c) < half), h = shut || front ? .02 + (shut ? 0 : R() * .12) : .1 + R() * .34, w = shut ? .05 : (front ? .12 : .3) + R() * (front ? .25 : .8);
    const p0 = at(s, .05), p1 = at(s, .05 + w * .45), p2 = at(s, .05 + w);
    rows.push([[p0[0], h, p0[1]], [p1[0], h * .55, p1[1]], [p2[0], .005, p2[1]]]);
  }
  const col3 = q => rows.map(v => v[q]);
  band(g, col3(0), col3(1), DRIFT, L.snow); band(g, col3(1), col3(2), SNOW_DIRT, L.snow);
}
