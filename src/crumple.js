// How sheet metal gives way. Real panels are stiff: they stay smooth, the end that was hit goes in as one piece, the metal behind
// it is pushed together evenly up to the windscreen, and the bonnet folds once, along a straight line. The cabin keeps its shape.
// Everything here is a smooth function of the place on the car, so no two corners that belong together ever come apart.
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// Metres pushed in, from the speed (m/s) at which a solid wall would have done the same: energy, so the square of the speed.
// 20 km/h 2 cm, 40 km/h 6 cm, 60 km/h 14 cm, 80 km/h 25 cm, 100 km/h 39 cm. Something narrow goes in deeper, a side is stiffer.
export const crush = (v, end, thin) => v < 4.2 ? 0 : Math.min(end ? thin ? .55 : .48 : .17, v * v * (end ? thin ? 6e-4 : 5.07e-4 : 2.6e-4));
// a second blow on the same spot: the energies add up, but metal that has already been folded is hard, and small knocks hardly add
export const add = (a, b) => Math.max(a, b) + Math.min(a, b) * (Math.min(a, b) < .04 ? .12 : .6);
// spec: the car's size; cowl: [height, z] of the foot of the windscreen; D: the dents. Gives push(X, Y, Z, out, lid) and near(box)
// lid: 1 on the bonnet, 2 on the front bumper, 3 and 4 on a grille, which goes back in one piece, 0 beside them (each moves as a panel of its own and a gap opens around it), left out if not known
export function metal(spec, cowl, D) {
  const L = spec.length / 2, W = spec.width / 2, H = spec.height, cy = cowl?.[0] ?? H * .66, C = clamp(L - (cowl?.[1] ?? spec.length * .22), .45, 1.7);
  const Q = D.map(q => {
    const end = Math.abs(q.nz) > Math.abs(q.nx), front = end && q.z > 0, zone = end ? front ? C * .96 : Math.min(.85, L * .4) : .42;
    return { ...q, end, front, sd: Math.sign(end ? q.z : q.x) || 1, zone, k: Math.min(q.k, zone * .42), thin: q.w < W * .45, h: Math.min(.17, (front ? .62 : .25) * q.k * smooth(.03, .12, q.k)) * +end, up: front ? .032 * smooth(.02, .06, q.k) : 0, sag: front ? .04 * smooth(.03, .13, q.k) : 0, at: q.x < 0 ? -1 : 1 };
  });
  const push = (X, Y, Z, out, lid) => {
    let mx = 0, my = 0, mz = 0;
    for (const q of Q) {
      if (!q.w) { const a = (X - q.x) / q.r, b = (Y - q.y) / q.r, c = (Z - q.z) / q.r, l = a * a + b * b + c * c; if (l < 1) { const f = q.k * (1 - l) * (1 - l); mx += q.nx * f; mz += q.nz * f; } continue; }
      const e = (q.end ? L : W) - q.sd * (q.end ? Z : X); if (e >= q.zone) continue; const t = 1 - clamp((e - .1) / (q.zone - .1), 0, 1);
      if (q.end) {
        // the whole nose goes back; a narrow thing (a pole, another car's corner) pulls its own part of it in further
        const d = Math.abs((lid > 2 ? 0 : X) - q.x), lat = q.thin ? .34 + .66 * (1 - smooth(q.w * .7, q.w + .75, d)) : q.w > W * .9 ? 1 : .3 + .7 * (1 - smooth(q.w, q.w + .8, d)), m = q.k * t * lat; mz -= q.sd * m;
        // one fold, straight across the lid, half way along; its front edge stands a little open
        if (lid !== undefined && q.front) { if (lid === 1) { const u = Math.max(0, e / q.zone), f = .5; my += (.55 + .45 * lat) * (q.up * (1 - u) + q.h * (u < f ? u / f : (1 - u) / (1 - f))); }
          else if ((lid === 2 || lid === 4) && q.sag) { const s = X * q.at / W; my -= q.sag * (.45 + .55 * s); mx += q.at * q.sag * .5 * smooth(.3, 1, s); } } // torn off its clips on the side that was hit
        else if (q.h > .002) { const u = e / q.zone, on = smooth(-.075, .015, Y - (q.front ? cy * (.79 + .19 * clamp(u, 0, 1)) : cy * .9)) * (1 - smooth(W * .6, W * .9, Math.abs(X))), f = .5; if (on > 0 && u < 1) my += q.h * on * (.55 + .45 * lat) * (u < f ? .3 + .7 * Math.max(0, u) / f : (1 - u) / (1 - f)); }
      } else { // a door is pushed in between the sill and the window line, deepest at bumper height
        const d = Math.abs(Z - q.z), lat = 1 - smooth(q.w, q.w + .6, d), up = smooth(.12, .42, Y) * (1 - smooth(cy * .62, cy * .98, Y)); mx -= q.sd * q.k * t * lat * up;
      }
    }
    out[0] = mx; out[1] = my; out[2] = mz; return mx !== 0 || my !== 0 || mz !== 0;
  };
  // how badly the paint has suffered there, 0 to 1: only where something touched it, in its original place
  const scar = (X, Y, Z) => {
    let s = 0; for (const q of Q) { if (!q.w) continue; const e = (q.end ? L : W) - q.sd * (q.end ? Z : X), reach = q.end ? .16 + q.k * .5 : .1 + q.k * .4; if (e > reach) continue;
      const d = Math.abs(q.end ? X - q.x : Z - q.z), y = q.end ? smooth(.1, .3, Y) * (1 - smooth(q.thin ? cy : cy * .7, q.thin ? cy * 1.3 : cy * .95, Y)) : smooth(.18, .34, Y) * (1 - smooth(cy * .62, cy * .86, Y)); s = Math.max(s, (1 - smooth(reach * .4, reach, e)) * (1 - smooth(q.w * .8, q.w + .22, d)) * y * (q.end ? .36 + .34 * smooth(.012, .2, q.k) : .42 + .58 * smooth(.012, .14, q.k))); }
    return s;
  };
  const near = (x0, x1, z0, z1) => Q.some(q => !q.w ? x1 > q.x - q.r && x0 < q.x + q.r && z1 > q.z - q.r && z0 < q.z + q.r : (q.end ? L : W) - (q.sd > 0 ? q.end ? z1 : x1 : q.end ? -z0 : -x0) < q.zone);
  return { push, near, scar };
}
// moves one corner and turns its normal with the metal (the exact turn, from how the push changes around it), so light runs over
// a dent as it does over a real one
const a = [0, 0, 0], b = [0, 0, 0], J = new Float64Array(9), E = .012;
export function bendOne(M, i, p, n, ox, oy, oz, lid) {
  const x = p.getX(i), y = p.getY(i), z = p.getZ(i), X = x + ox, Y = y + oy, Z = z + oz; if (!M.push(X, Y, Z, a, lid)) return; const mx = a[0], my = a[1], mz = a[2];
  p.setXYZ(i, x + mx, y + my, z + mz); if (!n) return;
  for (let k = 0; k < 3; k++) { M.push(X + (k === 0 ? E : 0), Y + (k === 1 ? E : 0), Z + (k === 2 ? E : 0), a, lid); M.push(X - (k === 0 ? E : 0), Y - (k === 1 ? E : 0), Z - (k === 2 ? E : 0), b, lid); for (let r = 0; r < 3; r++) J[r * 3 + k] = (a[r] - b[r]) / (2 * E) + (r === k ? 1 : 0); }
  const u = n.getX(i), v = n.getY(i), w = n.getZ(i), A = (J[4] * J[8] - J[5] * J[7]) * u + (J[5] * J[6] - J[3] * J[8]) * v + (J[3] * J[7] - J[4] * J[6]) * w, B = (J[2] * J[7] - J[1] * J[8]) * u + (J[0] * J[8] - J[2] * J[6]) * v + (J[1] * J[6] - J[0] * J[7]) * w, G = (J[1] * J[5] - J[2] * J[4]) * u + (J[2] * J[3] - J[0] * J[5]) * v + (J[0] * J[4] - J[1] * J[3]) * w, l = Math.hypot(A, B, G);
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
