// Volumetric architectural detail builder for Regina buildings and houses.
// All geometry writes directly into world.js's GB buffer builder (zero extra draw calls per building!)
// and registers deterministic steam/smoke plume + festive string-light anchors for clutter.js.
import { L } from './citytex.js';

const lin = h => {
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

// Add projecting window sills, lintels & vertical frame depth along a building facade edge
export function addWindowRelief(g, a, le, nx, nz, { y0, y1, cw, fh, k, col, r }) {
  if (le < 4.5 || y1 - y0 < 2.2) return;
  const ry = Math.atan2(nx, nz);
  const tx = (a[2] - a[0]) / le, tz = (a[3] - a[1]) / le;
  const at = (s, d) => [a[0] + tx * s + nx * d, a[1] + tz * s + nz * d];
  const floors = Math.max(1, Math.round((y1 - y0) / fh));
  const fStep = (y1 - y0) / floors;
  const bays = Math.max(1, Math.round(le / cw));
  const bStep = le / bays;
  // Cap per edge to keep triangle budget well under 2.0M on high / 1.1M on med
  if (floors > 3 || floors * bays > 18) {
    // Mid/tall buildings get crisp continuous horizontal spandrel/sill ledges (huge tri savings, sharp light/shadow lines!)
    const step = k === 4 ? fStep * 2 : fStep;
    const mid = at(le / 2, .12);
    for (let y = y0 + step; y < y1 - .5; y += step) {
      g.box(mid[0], mid[1], le + .12, .24, y - .10, y + .10, ry, k === 4 ? DARK : STONE, L.plain, SNOW, L.snow);
    }
    return;
  }
  const sillC = k === 6 ? STONE : (r < .5 ? TRIM : STONE);
  const lintelC = k === 6 ? STONE : col.map(v => v * .72);
  const ww = Math.min(bStep * .58, k === 4 ? 2.1 : 1.75);
  for (let fl = 0; fl < floors; fl++) {
    const fy = y0 + fl * fStep;
    const sillY = fy + fStep * .22;
    const headY = fy + fStep * .78;
    // Continuous thin belt course every 2nd/3rd floor on masonry blocks
    if (fl > 0 && ((k === 2 && fl === 1) || (k === 6 && fl % 2 === 0) || (k === 3 && fl % 3 === 0))) {
      const mid = at(le / 2, .11);
      g.box(mid[0], mid[1], le + .16, .24, fy - .12, fy + .08, ry, sillC, L.plain, SNOW, L.snow);
    }
    for (let bi = 0; bi < bays; bi++) {
      const sc = bStep * (bi + .5);
      const pS = at(sc, .12);
      // Projecting snow-capped sill
      g.box(pS[0], pS[1], ww + .16, .22, sillY - .09, sillY + .03, ry, sillC, L.plain, SNOW, L.snow);
      // Projecting lintel hood on brick & stone buildings
      if (k === 2 || k === 6 || k === 3) {
        const pL = at(sc, .10);
        g.box(pL[0], pL[1], ww + .24, .18, headY, headY + .16, ry, lintelC, L.plain, SNOW, L.snow);
      }
    }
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

// Vertical rain downpipe/gutter on building corners
export function addDownpipe(g, x, z, nx, nz, y0, y1) {
  const px = x + nx * .14, pz = z + nz * .14;
  g.cyl(px, pz, .055, .055, y0, y1, PIPE, L.plain, 6);
  // Small curved kickout near ground
  g.box(px + nx * .14, pz + nz * .14, .11, .26, y0 + .02, y0 + .12, Math.atan2(nx, nz), PIPE, L.plain);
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

// Add enhanced residential house details: downpipes, gable vent, garage trim, icicles, porch light & optional festive string lights
export function addHouseDetails(g, { x0, z0, dx, dz, le, nx, nz, ry, y, r, r2, dt, col, y1, bm, o, bulbs, plumes }) {
  const at = (s, d) => [x0 + dx * s + nx * d, z0 + dz * s + nz * d];
  // Downpipes at both front corners
  addDownpipe(g, x0, z0, nx, nz, 0, y);
  addDownpipe(g, x0 + dx * le, z0 + dz * le, nx, nz, 0, y);

  // Subtle icicles along front eave
  if (r2 > .32 && le > 4.5) {
    addIcicleRow(g, x0 + nx * .42, z0 + nz * .42, x0 + dx * le + nx * .42, z0 + dz * le + nz * .42, y - .12, nx, nz, r * 91 + r2 * 13, .42, .95);
  }

  // Warm porch sconce beside front door
  if (le > 3) {
    const lp = at(dt + .88, .18);
    g.box(lp[0], lp[1], .1, .1, 1.92, 2.1, ry, BULB_WARM, L.plain); g.box(lp[0], lp[1], .15, .16, 2.1, 2.15, ry, DARK, L.plain); g.box(lp[0], lp[1], .13, .14, 1.88, 1.92, ry, DARK, L.plain);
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
