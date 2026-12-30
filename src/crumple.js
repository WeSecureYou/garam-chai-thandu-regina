// Stiff sheet-metal deformation driven by Physika 0.4.2 crease patterns (flat planar slabs between 2-4 hard creases,
// real panel separation with dark gaps between bonnet/fenders/bumper/grille, zero noise, zero rubber pillows).
// Preserves 2af3b7a crush depth (~0.52 m nose crush at 100 km/h head-on/wall, ~half at 60, ~5 cm bumper knock at 30)
// and keeps crush(), add(), squash, physics, health, damage and scars() network sync completely unchanged.
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// Smooth hinge max(0, x) with crisp crease half-width s: dead-flat slopes on both sides, sharp specular fold at x=0.
const hng = (x, s) => .5 * (x + Math.sqrt(x * x + s * s));
// Piecewise-linear flat-sloped tent/bevel between 0 and 1 with crisp crease at f (half-width s).
const ridge = (u, f, s) => {
  if (u <= 0 || u >= 1) return 0;
  const p = u / f, q = (1 - u) / (1 - f), d = p - q;
  return clamp(((p + q - Math.sqrt(d * d + s * s)) * .5) / (1 - s * .5), 0, 1);
};
// Flat-bottomed trapezoidal ramp (Physika door_wall profile): 1 on |x| <= flat, linear drop to 0 at edge, hard bevel radius s.
const trap = (x, flat, edge, s) => {
  const w = edge - flat;
  return clamp((hng(edge - x, s) - hng(flat - x, s)) / w, 0, 1);
};
// Sharp V-tent centered at 0: 1 at x=0, dead-flat linear flanks dropping to 0 at span, crisp apex radius s.
const vee = (x, span, s) => clamp(1 - (Math.sqrt(x * x + s * s) - s) / span, 0, 1);
// Physika hood_wall 3-crease piecewise-linear profile (4 flat slabs, creases at v=0.38, 0.64, 0.80; pinned at front & cowl).
// Gentle front-lip lead-in keeps the painted top visible from the player camera and avoids exposing a tall black underside cavern.
const hoodFold = (v, s) => {
  if (v <= .02 || v >= 1) return 0;
  const w = (v - .02) / .98;
  // Slopes: [0..0.36]: +2.78, [0.36..0.62]: -2.42, [0.62..0.78]: +1.25, [0.78..1.00]: -2.59
  const y = 2.78 * w - 5.20 * hng(w - .36, s) + 3.67 * hng(w - .62, s) - 3.84 * hng(w - .78, s);
  const y1 = 2.78 - 5.20 * hng(.64, s) + 3.67 * hng(.38, s) - 3.84 * hng(.22, s);
  const y0 = -5.20 * hng(-.36, s) + 3.67 * hng(-.62, s) - 3.84 * hng(-.78, s);
  return clamp((y - y0 - (y1 - y0) * w) * 1.02, 0, 1.05);
};
// Physika hood_wall longitudinal crush curve: steep flat crush in front slab [0..0.28], stiffer flat mid [0.28..0.62], rigid rear.
const hoodCrushZ = (u, s) => {
  if (u <= 0) return 1;
  if (u >= .96) return 0;
  // Matches Physika dz (-22.1 -> -7.4 -> -3.1 -> 0 cm) while avoiding over-crushing right behind the front grille.
  const z = 1 - 2.35 * u + 1.52 * hng(u - .28, s) + .46 * hng(u - .62, s);
  const z1 = 1 - 2.35 * .96 + 1.52 * hng(.68, s) + .46 * hng(.34, s);
  return clamp(z - z1 * u / .96, 0, 1);
};
// Rear trunk 2-crease piecewise-linear profile: peak at v=0.26, secondary kink at v=0.66, flat slabs between.
const trunkFold = (v, s) => {
  if (v <= 0 || v >= 1) return 0;
  const y = 3.85 * v - 5.45 * hng(v - .26, s) + 2.25 * hng(v - .66, s) - 1.55 * hng(v - .78, s);
  const y1 = 3.85 - 5.45 * hng(.74, s) + 2.25 * hng(.34, s) - 1.55 * hng(.22, s);
  const y0 = -5.45 * hng(-.26, s) + 2.25 * hng(-.66, s) - 1.55 * hng(-.78, s);
  return clamp(y - y0 - (y1 - y0) * v, 0, 1.05);
};
// Metres pushed in, from the speed (m/s) at which a solid wall would have done the same: energy, so the square of the speed.
// 20 km/h 2 cm, 40 km/h 6 cm, 60 km/h 14 cm, 80 km/h 25 cm, 100 km/h 39 cm. Something narrow goes in deeper, a side is stiffer.
// Physics, health, damage and network sync read this directly — do not change its scale.
export const crush = (v, end, thin) => v < 4.2 ? 0 : Math.min(end ? thin ? .55 : .48 : .17, v * v * (end ? thin ? 6e-4 : 5.07e-4 : 2.6e-4));
// a second blow on the same spot: the energies add up, but metal that has already been folded is hard, and small knocks hardly add
export const add = (a, b) => Math.max(a, b) + Math.min(a, b) * (Math.min(a, b) < .04 ? .12 : .6);
// spec: the car's size; cowl: [height, z] of the foot of the windscreen; D: the dents. Gives push(X, Y, Z, out, lid) and near(box)
// lid: 1 on the bonnet, 2 on the front bumper, 3 and 4 on a grille, 0 beside them; left out if not known.
export function metal(spec, cowl, D) {
  const L = spec.length / 2, W = spec.width / 2, H = spec.height;
  const cy = cowl?.[0] ?? H * .66, C = clamp(L - (cowl?.[1] ?? spec.length * .22), .45, 1.7);
  const Q = D.map(q => {
    const end = Math.abs(q.nz) > Math.abs(q.nx), front = end && q.z > 0;
    const zone = end ? front ? C * .95 : Math.min(.88, L * .4) : .46;
    const thin = q.w < W * .45;
    // Visual crush depth matching 2af3b7a (keeps physics squash & network scars unchanged):
    // Wall 100 km/h ~0.52 m, head-on 100 ~0.55 m, 60 ~half of that, 30 ~5 cm bumper knock.
    // Pole 60 ~0.20-0.27 m deep V, pole 100 ~0.52-0.58 m deep V. Side capped below seat line to avoid interior poke-through.
    const vk = end
      ? clamp(thin ? q.k * 1.82 : q.k * 1.24 + .045 * smooth(.08, .25, q.k), 0, Math.min(zone * (thin ? .60 : .55), thin ? .62 : .55))
      : clamp(q.k * 1.65, 0, Math.min(.20, W * .23));
    // Bonnet fold height: subtle at 30 km/h, crisp moderate accordion at 60 km/h, bold 3-crease fold at 100 km/h.
    const h = end ? Math.min(front ? .215 : .125, Math.max(0, vk - (front ? .055 : .065)) * (front ? .48 : .32)) : 0;
    // Outward fender buckle along hard creases beside the bonnet (keeps bonnet visually separate with dark gap).
    const bow = end && front ? Math.min(.14, Math.max(0, vk - .055) * (thin ? .16 : .32)) : 0;
    // Front lip latch pop & bumper clip sag: crisp dark gaps (2-5 cm) without opening a giant cave above the grille.
    const up = front ? .018 * smooth(.05, .16, vk) : 0;
    const sag = front ? .026 * smooth(.06, .22, vk) : 0;
    // Small lateral offset separates bonnet edges from outward-buckled fenders on hard hits.
    const gapOut = end && front ? .028 * smooth(.06, .26, vk) : 0;
    const izone = 1 / zone, iz96 = 1 / (zone * .96);
    const pinchK = front && thin ? Math.min(.09, vk * .16) : 0;
    const lipK = !end ? .075 * smooth(.035, .11, vk) : 0;
    const hw = Math.max(.32, q.w), shoulder = .22;
    const wide = q.w > W * .85;
    const corner = end && !thin && !wide && Math.abs(q.x) > W * .18;
    // Hard crease sharpness (in normalized panel coordinates): ~2-3.5 cm physical fold radius.
    const cr = .028, crW = .042;
    return { ...q, end, front, sd: Math.sign(end ? q.z : q.x) || 1, zone, izone, iz96, vk, thin, wide, corner, h, bow, up, sag, gapOut, pinchK, lipK, hw, shoulder, cr, crW, at: q.x < 0 ? -1 : 1 };
  });
  const push = (X, Y, Z, out, lid) => {
    let mx = 0, my = 0, mz = 0;
    for (let qi = 0; qi < Q.length; qi++) {
      const q = Q[qi];
      if (!q.w) {
        const a = (X - q.x) / q.r, b = (Y - q.y) / q.r, c = (Z - q.z) / q.r, l = a * a + b * b + c * c;
        if (l < 1) { const f = q.k * (1 - l) * (1 - l); mx += q.nx * f; mz += q.nz * f; }
        continue;
      }
      const e = (q.end ? L : W) - q.sd * (q.end ? Z : X);
      if (e >= q.zone) continue;
      const u = e <= 0 ? 0 : e * q.izone;
      if (q.end) {
        // Keep the cabin, windscreen frame and roof strictly rigid.
        const cabin = q.front ? (1 - smooth(cy * 1.0, cy * 1.12, Y)) : (1 - smooth(cy * 1.04, cy * 1.20, Y));
        if (cabin <= 0) continue;
        // Longitudinal crush: Physika hinged-slab profile (steep front wedge fold, stiffer flat mid, rigid rear).
        const t = hoodCrushZ(u, q.crW);
        // True X for every part including grille so a pole carves a sharp flat-flanked V straight through bumper, grille & bonnet.
        const dx = Math.abs(X - q.x);
        let lat;
        if (q.thin) {
          // Sharp linear V-channel centered at q.x, flat angled wings pulling the nose inward around a 14 cm steel pole.
          const vWing = vee(dx, W * .88, .038);
          const vCore = vee(dx, .34, .030);
          lat = .05 + .58 * vWing + .37 * vCore;
        } else if (q.wide) {
          // Full wall or square head-on: whole nose pushed back together as a stiff slab.
          lat = 1;
        } else {
          // Corner / offset hit: flat struck plateau with crisp bevel drop across the nose to the far corner.
          lat = .36 + .64 * trap(dx, q.w * .55, q.w + .48, .055);
        }
        // Protect front wheel arches from clipping tyres; fenders buckle outward along crisp creases instead.
        const sideArch = q.front && lid !== 1 ? smooth(W * .56, W * .84, Math.abs(X)) * trap(u, .08, .48, .06) * (1 - smooth(cy * .66, cy * .88, Y)) : 0;
        const bonnetShift = lid === 1 && q.front ? .008 * (1 - u) * smooth(.06, .24, q.vk) : 0;
        mz -= q.sd * (q.vk * t * lat * cabin * (1 - (q.thin ? .34 : .52) * sideArch) + bonnetShift);

        // Lateral motion: pole pinches flanks sharply straight toward pole; front hits buckle fenders outward along 2 hard creases.
        if (q.pinchK > 0 && lid !== 1) {
          const pWing = ridge(clamp(dx / (W * .82), 0, 1), .48, .08);
          const pinch = pWing * (1 - clamp(u / .52, 0, 1)) * (1 - smooth(.42, .68, Math.abs(Y - .48)));
          mx -= Math.sign(X - q.x) * q.pinchK * pinch * cabin;
        }
        if (q.bow > 0 && lid !== 1) {
          // 2-crease outward fender accordion fold right ahead of & over the front arch (flat faces between creases).
          const fU = Math.max(0, .65 * ridge(u, .26, .045) + .55 * ridge(clamp((u - .22) / .68, 0, 1), .48, .045) - .16 * ridge(clamp((u - .18) / .38, 0, 1), .5, .045));
          const fX = smooth(W * .52, W * .78, Math.abs(X));
          const fY = smooth(.16, .34, Y) * (1 - smooth(cy * .88, cy * 1.03, Y));
          const poleSide = q.thin ? (.28 + .72 * (1 - smooth(.20, .85, dx))) : 1;
          mx += Math.sign(X) * (q.bow * fU * fX * fY * poleSide + q.gapOut * (1 - u) * fX * fY) * cabin;
          if (sideArch > 0) mx += Math.sign(X) * Math.min(.095, q.vk * .17) * sideArch * cabin;
        }

        // Panel-separated stiff sheet-metal folds (bonnet stands apart from fenders with dark gaps!).
        if (q.h > .002 || q.up > .002) {
          if (lid === 1 && q.front) {
            // Bonnet (independent hinged lid): full Physika 3-crease fold (4 flat planar slabs) + latch pop!
            let lift;
            if (q.thin) {
              // Pole: two dead-flat triangular flanks tilting cleanly up from the pinned pole V-line along straight diagonal creases.
              const vFlank = clamp((dx - .08) / (W * .52), 0, 1) * (1 - .18 * clamp((dx - W * .55) / (W * .5), 0, 1));
              const vPin = vee(dx, .19, .028);
              const uRamp = ridge(clamp((u - .06) / .94, 0, 1), .24, .034);
              const diagLine = Math.abs(dx - (u * W * .82 + .06));
              const diagCrease = .18 * vee(diagLine, .20, .032) * (1 - smooth(.68, .98, u));
              lift = q.h * (uRamp * (.12 + .92 * vFlank - .12 * vPin) + diagCrease * (1 - .6 * vPin))
                   + q.up * (1 - u) * (1 - vPin);
            } else if (q.corner) {
              // Offset/corner hit: Physika hood_corner diagonal hinge cutting straight across the bonnet!
              const sideX = q.x > 0 ? X / W : -X / W;
              const dCoord = clamp((u - .04) / .96 + .44 * (1 - sideX), 0, 1.4);
              const diagFold = ridge(clamp(dCoord / 1.05, 0, 1), .30, .032) * (.32 + .68 * clamp((sideX + .65) / 1.65, 0, 1));
              const mainFold = hoodFold(u, q.cr);
              lift = q.h * (.42 * mainFold * (.30 + .70 * lat) + .72 * diagFold) + q.up * (1 - u) * (.30 + .70 * lat);
            } else {
              // Wall / square head-on: pure Physika 3-crease accordion fold (flat faces, razor fold lines at v=.30, .62, .78)!
              lift = q.h * (.78 + .22 * lat) * hoodFold(u, q.cr) + q.up * (1 - u) * (.70 + .30 * lat);
            }
            my += lift * cabin;
          } else if (lid === 0 && q.front) {
            // Fenders / outer body: stay stiff & MUCH lower than the bonnet so crisp dark panel gaps open along both seams!
            const fTop = smooth(cy * .70, cy * .90, Y) * (1 - smooth(cy * 1.04, cy * 1.20, Y));
            if (fTop > 0) {
              const fLift = q.h * .18 * ridge(clamp((u - .04) / .96, 0, 1), .28, .036) * (.45 + .55 * lat);
              my += fLift * fTop * cabin;
            }
          } else if (lid === undefined && q.front) {
            // Models without lids.json (e.g. classic sedans): clean stiff 2-crease fold without ugly boxy edges.
            const on = smooth(-.05, .02, Y - cy * (.78 + .18 * u)) * (1 - smooth(W * .66, W * .94, Math.abs(X)));
            if (on > 0 && u < 1) {
              const fProf = q.thin ? ridge(clamp((u - .06) / .94, 0, 1), .24, .035) : hoodFold(u, .035);
              my += (q.h * .85 * fProf * (.55 + .45 * lat) + q.up * .7 * (1 - u)) * on * cabin;
            }
          } else if (!q.front) {
            // Rear trunk lid: Physika 2-crease stiff fold, separated gently from stiffer rear quarters.
            const isTop = smooth(cy * .76, cy * .94, Y) * (1 - smooth(cy * 1.06, cy * 1.22, Y));
            const trunkZone = 1 - smooth(W * .62, W * .88, Math.abs(X));
            if (isTop > 0 && trunkZone > 0) {
              my += q.h * trunkFold(u, .032) * (.65 + .35 * lat) * isTop * trunkZone * cabin;
            }
          }
        }
        // Front bumper & lower grille clips: crisp knock-down sag on the struck side so a clear dark gap shows under lamps/grille.
        if (q.front && q.sag > 0 && (lid === 2 || lid === 4)) {
          const s = clamp(X * q.at / W, -1, 1);
          my -= q.sag * (.32 + .68 * Math.max(0, s)) * (.40 + .60 * t);
          mx += q.at * q.sag * .35 * smooth(.28, 1, s) * t;
        }
      } else {
        // Side hit: Physika door_wall flat-bottomed tray (4 hard bevel creases) or door_pole sharp vertical V-channel!
        const dz = Math.abs(Z - q.z);
        let lat, lip = 0;
        if (q.thin) {
          // Physika door_pole: razor-sharp vertical crease, dead-flat angled slabs on both sides.
          lat = vee(dz, q.hw + q.shoulder * .9, .022);
        } else {
          // Physika door_wall: 55% dead-flat pushed-in slab, crisp linear bevel creases at both ends!
          lat = trap(dz, q.hw * .60, q.hw + q.shoulder * .95, .032);
          if (q.lipK > 0) {
            // Crisp narrow ridge right outside the bevel crease so reflections catch the folded sheet-metal lip.
            lip = ridge(clamp((dz - (q.hw + q.shoulder * .72)) / .19, 0, 1), .35, .08) * q.lipK;
          }
        }
        // Crisp horizontal bevel creases at rocker sill (0.11..0.24) and beltline (cy*0.72..cy*0.94), flat between!
        const up = trap(Math.abs(Y - (cy * .48 + .07)), Math.max(.14, cy * .25), Math.max(.34, cy * .43), .030)
                 * smooth(.09, .18, Y) * (1 - smooth(cy * .86, cy * .97, Y));
        const r = e <= 0 ? 1 : e < q.zone * .96 ? 1 - e * q.iz96 : 0;
        const t = r * Math.sqrt(r);
        mx -= q.sd * q.vk * t * up * (lat - lip);
      }
    }
    out[0] = mx; out[1] = my; out[2] = mz;
    return mx !== 0 || my !== 0 || mz !== 0;
  };
  // Paint scuffing tightly around the actual contact zone (not a wide grey smear over whole panels).
  const scar = (X, Y, Z) => {
    let s = 0;
    for (let qi = 0; qi < Q.length; qi++) {
      const q = Q[qi];
      if (!q.w) continue;
      const e = (q.end ? L : W) - q.sd * (q.end ? Z : X);
      const reach = q.end ? .12 + q.vk * .28 : .07 + q.vk * .26;
      if (e > reach) continue;
      const d = Math.abs(q.end ? X - q.x : Z - q.z);
      const y = q.end
        ? smooth(.14, .28, Y) * (1 - smooth(q.thin ? cy * .82 : cy * .62, q.thin ? cy * 1.04 : cy * .84, Y))
        : smooth(.16, .30, Y) * (1 - smooth(cy * .55, cy * .78, Y));
      const str = q.end
        ? .30 + .34 * smooth(.015, .28, q.vk)
        : .26 + .44 * smooth(.02, .18, q.vk);
      s = Math.max(s, (1 - smooth(reach * .32, reach, e)) * (1 - smooth(q.w * .75, q.w + .16, d)) * y * str);
    }
    return s;
  };
  const near = (x0, x1, z0, z1) => Q.some(q => !q.w
    ? x1 > q.x - q.r && x0 < q.x + q.r && z1 > q.z - q.r && z0 < q.z + q.r
    : (q.end ? L : W) - (q.sd > 0 ? q.end ? z1 : x1 : q.end ? -z0 : -x0) < q.zone);
  return { push, near, scar };
}
// Moves one corner and turns its normal with the metal (exact Jacobian turn, slightly tighter E=0.010 so hard creases
// show crisp specular breaks while flat slabs keep clean mirror reflections).
const a = [0, 0, 0], b = [0, 0, 0], J = new Float64Array(9), E = .010;
export function bendOne(M, i, p, n, ox, oy, oz, lid) {
  const x = p.getX(i), y = p.getY(i), z = p.getZ(i), X = x + ox, Y = y + oy, Z = z + oz;
  if (!M.push(X, Y, Z, a, lid)) return;
  const mx = a[0], my = a[1], mz = a[2];
  p.setXYZ(i, x + mx, y + my, z + mz);
  if (!n) return;
  for (let k = 0; k < 3; k++) {
    M.push(X + (k === 0 ? E : 0), Y + (k === 1 ? E : 0), Z + (k === 2 ? E : 0), a, lid);
    M.push(X - (k === 0 ? E : 0), Y - (k === 1 ? E : 0), Z - (k === 2 ? E : 0), b, lid);
    for (let r = 0; r < 3; r++) J[r * 3 + k] = (a[r] - b[r]) / (2 * E) + (r === k ? 1 : 0);
  }
  const u = n.getX(i), v = n.getY(i), w = n.getZ(i);
  const A = (J[4] * J[8] - J[5] * J[7]) * u + (J[5] * J[6] - J[3] * J[8]) * v + (J[3] * J[7] - J[4] * J[6]) * w;
  const B = (J[2] * J[7] - J[1] * J[8]) * u + (J[0] * J[8] - J[2] * J[6]) * v + (J[1] * J[6] - J[0] * J[7]) * w;
  const G = (J[1] * J[5] - J[2] * J[4]) * u + (J[2] * J[3] - J[0] * J[5]) * v + (J[0] * J[4] - J[1] * J[3]) * w;
  const l = Math.hypot(A, B, G);
  if (l > 1e-6) n.setXYZ(i, A / l, B / l, G / l);
}
// The panels of a model as tools/lids.mjs found them, each as runs of corners, not on it and on it in turn: 1 bonnet, 2 front bumper;
// and by where they are: 3 grille, 4 grille on the bumper. P: the corners, kind: what they are made of. null: nothing of it is a panel
export function lidOf(known, part, P, kind) {
  const runs = known[part], n = P.length / 3; let m = null;
  for (let w = 0; w < 2; w++) if (runs?.[w]) { m ||= new Uint8Array(n); let i = 0; for (let k = 0; k < runs[w].length; k++) { if (k & 1) m.fill(w + 1, i, i + runs[w][k]); i += runs[w][k]; } if (i !== n) return null; }
  const g = known.g; if (g && !/paint|glass|head/.test(kind)) for (let i = 0; i < n; i++) if (P[i * 3 + 2] > g[1] && Math.abs(P[i * 3]) < g[0] && m?.[i] !== 1) for (let k = 2; k < g.length; k += 2) if (P[i * 3 + 1] > g[k] && P[i * 3 + 1] < g[k + 1]) { m ||= new Uint8Array(n); m[i] = m[i] === 2 ? 4 : 3; break; }
  return m;
}
