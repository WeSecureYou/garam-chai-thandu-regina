// What a passenger sees of a real cabin. The cabin files were cut to what the driver's eye can see, so from another seat they show
// torn edges, loose splinters and holes. For a passenger those parts go, and a whole lining takes their place: roof, rails, pillars,
// back doors, floor, back seat, and a solid core inside the front seats. Sizes and colours are read from the cabin itself, and
// the surfaces use its own leather, so no new shader is made. The driver's view keeps the file as it is.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const clamp = (v, a, b) => v < a ? a : v > b ? b : v, abs = Math.abs;
const at = (L, k, d) => L.length ? L.sort((a, b) => a - b)[Math.min(L.length - 1, L.length * k | 0)] : d;

// Runs over every triangle once: f(mesh, first index, middle x, y, z, lowest y, normal, area, highest y), in the cabin's space round the driver's eye.
function each(m, f) {
  const P = m.geometry.attributes.position, I = m.geometry.index, e = m.matrix.elements, n = P.count, X = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); X[i * 3] = e[0] * x + e[4] * y + e[8] * z + e[12]; X[i * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; X[i * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; }
  for (let i = 0; i < I.count; i += 3) {
    const a = I.getX(i) * 3, b = I.getX(i + 1) * 3, c = I.getX(i + 2) * 3, ux = X[b] - X[a], uy = X[b + 1] - X[a + 1], uz = X[b + 2] - X[a + 2], vx = X[c] - X[a], vy = X[c + 1] - X[a + 1], vz = X[c + 2] - X[a + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz) || 1e-9;
    f(i, (X[a] + X[b] + X[c]) / 3, (X[a + 1] + X[b + 1] + X[c + 1]) / 3, (X[a + 2] + X[b + 2] + X[c + 2]) / 3, Math.min(X[a + 1], X[b + 1], X[c + 1]), abs(ny) / l, abs(nz) / l, l / 2, Math.max(X[a + 1], X[b + 1], X[c + 1]));
  }
}
export const parts = F => { const L = []; F.traverse(o => { if (o.isMesh && o.userData.keep && !o.userData.pane && o.parent === F && o.geometry.index) L.push(o); }); return L; };

// badges stay as they are, a mirrored letter reads wrong
const whole = m => !m.material.map || /carb/.test(m.material.name);
// the upright part of a front seat
const seatPart = (side, y, z) => side < .3 && y > -.6 && y < .16 && z < -.03 && z > -.62;
// the windscreen pillar with the corner piece at the door mirror, not the mirror itself
const post = y => Math.max(.48, .57 - 1.3 * Math.max(0, y)); // it leans in towards the roof
const pillarPart = (ax, y, z, hz, hi = y) => ax < .87 && z > hz - .1 && z < 1.1 && (y > -.12 ? ax > post(y) : hi > -.12 && y > -.4 && ax > .6); // hi: its highest corner; a long piece belongs to the pillar with its foot

// Sizes and colours of this cabin: how deep the floor is, where the doors stand, where the front seats' cushions and backs are.
// measuring goes part by part, so that it can be spread over several frames: a new state, one call for each part, then sizes()
export const gauge = () => ({ S: { low: [], door: [], cush: [], back: [[], [], []], own: 0, other: 0, pOwn: 0, pOther: 0, head: [] }, C: { roof: [], door: [], seat: [], floor: [] } });
export function measure({ S, C }, m, ex, soft, hz) {
  const sx = abs(ex); {
    const col = m.material === soft ? m.geometry.attributes.color : null, I = m.geometry.index, flat = whole(m);
    each(m, (i, x, y, z, lo, ny, nz, A, hi) => {
      const ax = abs(x + ex), side = abs(ax - sx);
      if (flat && seatPart(side, y, z)) S[(x + ex) * ex > 0 ? 'own' : 'other'] += A; if (pillarPart(ax, y, z, hz, hi)) S[(x + ex) * ex > 0 ? 'pOwn' : 'pOther'] += A;
      if (ny > .3 && y > .07 && ax < .45 && ax > .15 && z > 0 && z < hz + .3) S.head.push([z, y]);
      if (y < -.7 && ny > .8 && A > 2e-4) S.low.push(y); if (ax > .55 && y < -.2 && y > -.36 && z > -.3 && z < .15) S.door.push(ax);
      if (side < .12) { if (ny > .75 && z > -.2 && z < .15 && y > -.8 && y < -.42) S.cush.push(y); if (nz > .5 && z > -.62 && z < -.08) for (const [k, h] of [[0, -.48], [1, -.32], [2, -.17]]) if (abs(y - h) < .07) S.back[k].push(z); }
      const w = !col ? 0 : y > .12 && z < .3 ? 'roof' : y < -.8 ? 'floor' : side < .2 && z < -.05 && y > -.6 && y < -.1 ? 'seat' : ax > .55 && y < -.15 && z > -.4 && z < .4 ? 'door' : 0;
      if (w) { const j = I.getX(i); C[w].push([col.getX(j), col.getY(j), col.getZ(j), A]); }
    });
  }
}
export function sizes({ S, C }, F, hz) {
  const tone = (L, k, lo) => { let c = [k, k, k]; if (L.length > 8) { const q = L.map(c => [c[0] * .3 + c[1] * .59 + c[2] * .11, c]).sort((a, b) => a[0] - b[0]); let s = 0, all = 0; for (const [, c] of q) all += c[3]; for (const [, v] of q) if ((s += v[3]) > all / 2) { c = v.slice(0, 3); break; } } const y = c[0] * .3 + c[1] * .59 + c[2] * .11; return y < lo ? c.map(v => v + lo - y) : c; };
  const z = [at(S.back[0], .85, -.27), at(S.back[1], .85, -.31), at(S.back[2], .85, -.35)];
  const pane = F.children.find(o => o.userData.mirror), M = pane && new THREE.Box3().setFromBufferAttribute(pane.geometry.attributes.position).applyMatrix4(pane.matrix).getCenter(new THREE.Vector3()).toArray();
  S.head.sort((a, b) => a[0] - b[0]); const hd = S.head[S.head.length * .95 | 0]; // where the file's own roof ends over the windscreen
  return { mirror: M, head: hd && hd[0] > hz + .12 ? hd : null, twin: { seat: S.own > S.other * 1.04, pillar: S.pOwn > .01 && S.pOwn > S.pOther * .6 }, low: clamp(at(S.low, .1, -.95), -1.1, -.82), door: clamp(at(S.door, .85, .8), .66, .98), cush: clamp(at(S.cush, .8, -.6), -.72, -.45), back: z.map((q, i) => clamp(q, -.42 - i * .03, -.16 - i * .03)), tone: { roof: tone(C.roof, .03, .02), door: tone(C.door, .02, .014), seat: tone(C.seat, .02, .018), floor: tone(C.floor, .012, .01) } };
}

// The same part without what is torn from another seat. hz: the top of the windscreen; back: how far behind the eye the front seats reach.
export function trimmed(m, key, ex, hz, back, twin, mir) {
  const g = m.geometry, had = g.userData._pass; if (had?.key === key) return had;
  const sx = abs(ex), keep = [], copy = []; const flat = whole(m), seat2 = twin.seat && flat, post2 = twin.pillar /* no badges on a pillar */; let n = 0; const I = g.index;
  each(m, (i, x, y, z, lo, ny, nz, A, hi) => {
    const ax = abs(x + ex), side = abs(ax - sx); let go = z < -back;
    const glass = mir ? abs(x - mir[0]) < .15 && abs(y - mir[1]) < .045 && abs(z - mir[2]) < .05 : ax < .13 && z > hz - .08; // the mirror stays
    if (!go && y > .085 && z < hz + (ax > post(y) ? -.1 : .03)) go = !glass && !(side < .125 && z < -.1 && y < .13); // roof, visors, rails; not a headrest
    if (!go && y > .055 && ax < post(y) && z > -.06 && z < hz + .4) go = !glass; // the same over the windscreen, and the mirror's torn foot
    if (!go && z < -.06) go = y > (ax > sx ? -.21 : -.13) ? side > (y > -.06 ? .18 : y > -.13 ? .22 : .29) : side > .3 && ax > .22 && (ax < sx || z < -.36 || y < -.62); // window frames, belts, what hangs between the seats and the doors
    if (!go && (z < -.35 && y > .06 && side > .11 || z < -.3 && ax > sx + .25 && hi > -.36)) go = true; // a splinter over the headrest, bits of belt between the seat and the door post
    const far = (x + ex) * ex < 0; // the passenger's side, which the driver's eye hardly saw
    if (!go && far && y > -.13 && ax > sx + (z < -.06 ? .17 : .1) && (ax < .9 || y > .05) && z < hz + .16) go = true; // what hangs from its roof and pillar; the pillar's foot is whole
    if (post2 && pillarPart(ax, y, z, hz, hi)) { if (far) go = true; else if (!go) copy.push(I.getX(i), I.getX(i + 1), I.getX(i + 2)); }
    if (seat2 && seatPart(side, y, z)) { if (far) go = true; else if (!go) copy.push(I.getX(i), I.getX(i + 1), I.getX(i + 2)); }
    if (go) n++; else keep.push(I.getX(i), I.getX(i + 1), I.getX(i + 2));
  });
  const some = L => { const o = new THREE.BufferGeometry(); for (const k in g.attributes) o.setAttribute(k, g.attributes[k]); o.setIndex(L); g.boundingSphere || g.computeBoundingSphere(); o.boundingSphere = g.boundingSphere.clone(); return o; };
  return g.userData._pass = { key, g: n ? some(keep) : g, twin: copy.length ? some(copy) : null };
}
// on: a passenger looks; off: the file as it was
export function dressFor(F, on, key, ex, hz, back, S, list = parts(F)) {
  const flip = new THREE.Matrix4().makeScale(-1, 1, 1).setPosition(-2 * ex, 0, 0); // about the middle of the car
  for (const m of list) { if (!on) { if (m.userData.twin) m.userData.twin.visible = false; if (m.userData._origGeo) m.geometry = m.userData._origGeo; continue; } m.userData._origGeo ||= m.geometry; m.geometry = m.userData._origGeo; const q = trimmed(m, key, ex, hz, back, S.twin, S.mirror); m.geometry = q.g;
    if (q.twin && !m.userData.twin) { const o = m.userData.twin = new THREE.Mesh(q.twin, m.material); o.matrixAutoUpdate = false; o.matrix.multiplyMatrices(flip, m.matrix); o.userData.shared = o.userData.keep = o.userData.pane = 1; o.receiveShadow = true; F.add(o); } // the passenger's seat and pillar: the driver's whole ones, mirrored
    if (m.userData.twin) m.userData.twin.visible = true;
  }
}

// The lining, in the car's space, made a few pieces at a time: the last value is the group. K: measured shape of the car (carmodels.js), E: the driver's eye, S: measure(), roof: the file's roof above the eye.
export function* liner({ K, E, S, roof, rows, length, soft, metal, lean }) {
  const [ex, ey, ez] = E, sx = abs(ex), T = S.tone, RY = Math.max(K.top[0] + .02, ey + roof + .015, ey + .2), H0 = K.top[1] + .02, HZ = S.head ? ez + S.head[0] : H0, FY = S.head ? clamp(ey + S.head[1] + .02, ey + .1, RY - .03) : RY - .03, RW = K.rw + .02, DX = Math.max(S.door, RW + .06) + .012, fl = ey + S.low - .006, belt = clamp(K.cowl[0] + .02, ey - .25, ey - .14), ze = ez - .88, zr = ez - 1.3, zend = Math.max(ez - 1.9, Math.min(-length / 2 + .2, zr - .25));
  const lists = new Map(), q = new THREE.Quaternion(), eu = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), seg = lean ? 1 : 2;
  const put = (mat, g, c, shade) => { // colours in four parts, as the cabin has them, darker towards the floor and the corners
    if (g.index) g = g.toNonIndexed(); g.deleteAttribute('uv'); const P = g.attributes.position, n = P.count, a = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { const k = shade ? shade(P.getX(i), P.getY(i), P.getZ(i)) : .62 + .38 * clamp((P.getY(i) - fl) / .6, 0, 1); a[i * 4] = c[0] * k; a[i * 4 + 1] = c[1] * k; a[i * 4 + 2] = c[2] * k; a[i * 4 + 3] = 1; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 4)); (lists.get(mat) || lists.set(mat, []).get(mat)).push(g);
  };
  const box = (c, w, h, l, x, y, z, rx = 0, ry = 0, rz = 0, r = .02, mat = soft, bend) => { const g = new RoundedBoxGeometry(w, h, l, r < .013 ? 1 : seg, Math.min(r, w / 2.05, h / 2.05, l / 2.05)); if (bend) { const P = g.attributes.position; for (let i = 0; i < P.count; i++) bend(P, i); g.computeVertexNormals(); } g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q.setFromEuler(eu.set(rx, ry, rz)), one)); put(mat, g, c); };
  const beam = (c, w, t, a, b) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), up = B.clone().sub(A), L = up.length(); up.divideScalar(L); const rt = new THREE.Vector3(1, 0, 0).addScaledVector(up, -up.x).normalize(), fw = new THREE.Vector3().crossVectors(rt, up), g = new RoundedBoxGeometry(t, L + t, w, seg, Math.min(t, w) * .3); g.applyMatrix4(new THREE.Matrix4().makeBasis(rt, up, fw).setPosition(A.add(B).multiplyScalar(.5))); put(soft, g, c, () => .9); };
  // a sheet from rows of points, smooth across
  const sheet = (c, R, shade) => { const w = R[0].length, pos = R.flat(2), idx = []; for (let j = 0; j + 1 < R.length; j++) for (let i = 0; i + 1 < w; i++) { const k = j * w + i; idx.push(k, k + 1, k + w, k + 1, k + w + 1, k + w); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); put(soft, g, c, shade); };
  // roof: one arched piece from the windscreen to the back window, lower at its edges
  const nu = lean ? 10 : 18, nv = lean ? 8 : 14, ry = (u, v) => RY - .05 * abs(u) ** 5 - (RY - FY) * clamp(1 - v * (HZ - zr) / (HZ - H0 + .16), 0, 1) ** 2 - .06 * clamp(v * 3 - 2, 0, 1) ** 2;
  sheet(T.roof, Array.from({ length: nv + 1 }, (_, j) => Array.from({ length: nu + 1 }, (_, i) => { const u = i / nu * 2 - 1, v = j / nv; return [u * (RW + .035), ry(u, v), HZ + .02 + (zr - HZ - .02) * v]; })), x => 1 - .35 * (abs(x) / RW) ** 6);
  yield;
  box(T.roof, RW * 2, .045, .07, 0, FY - .01, HZ, .5, 0, 0, .02); box(T.roof, RW * 2, .05, .09, 0, RY - .075, zr, -.4, 0, 0, .022);
  for (const s of [1, -1]) { box(T.roof, .37, .018, .15, s * sx, FY - .025, HZ - .09, .16 + (RY - FY - .03) * 1.5, 0, 0, .009); box(T.roof, .022, .02, .03, s * (sx - .17), FY - .012, HZ - .035, 0, 0, 0, .008); }
  box(T.roof, .15, .028, .15, 0, RY - .016, H0 - .14, .04, 0, 0, .012); box([.12, .12, .12], .1, .006, .05, 0, RY - .032, H0 - .14, .04, 0, 0, .003, metal);
  if (S.mirror) { const [x, y, z] = S.mirror; beam(T.roof, .035, .02, [ex + x, ey + y + .02, ez + z + .03], [ex + x, FY - .02, Math.min(HZ, ez + z + .03)]); } // the mirror's foot
  yield;
  // floor with the tunnel in the middle
  sheet(T.floor, [ez + .75, ez, ez - .5, ze + .1, zr, zend].map(z => [-1, -.5, 0, .5, 1].map(u => [u * (DX + .02), fl, z])), () => 1);
  box(T.floor, .25, .2, ez - .42 - ze, 0, fl + .08, (ez - .42 + ze) / 2, 0, 0, 0, .05);
  const H = belt - fl, prof = [[0, 0], [.02, .03], [.13, .045], [.17, .02], [H - .33, .02], [H - .3, .075], [H - .24, .08], [H - .215, .026], [H - .07, .034], [H - .015, .05], [H, .03], [H + .006, -.03]];
  for (const s of [1, -1]) {
    // behind the file's own front door, on to the back door and the side of the back seat
    sheet(T.door, prof.map(([y, i]) => [ez + .12, ez - .12, ez - .4, ez - .8, ez - 1.1, zr, zend].map(z => [s * (DX - i * (z < ez - .3 && z > ez - 1.2 ? 1 : .35)), fl + y, z])), (x, y) => .6 + .4 * clamp((y - fl) / .5, 0, 1));
    box([.5, .5, .52], .014, .02, .12, s * (DX - .045), belt - .11, ez - .62, 0, 0, 0, .006, metal); box(T.floor, .012, .05, .15, s * (DX - .031), belt - .11, ez - .62, 0, 0, 0, .006);
    for (const [a, b] of [[[FY - .01, HZ], [RY - .045, H0 - .1]], [[RY - .045, H0 - .1], [RY - .05, zr]]]) beam(T.roof, .05, .05, [s * (RW + .01), ...a], [s * (RW + .01), ...b]); // rail over the side windows
    beam(T.roof, .15, .05, [s * (RW + .045), FY - .005, HZ + .01], [s * (K.hw + .05), K.cowl[0] - .02, K.cowl[1]]); // behind the windscreen pillar
    yield;
    beam(T.roof, .1, .07, [s * (RW * .5), FY - .005, HZ], [s * (RW - .07), FY - .035, HZ + .02]); beam(T.roof, .1, .08, [s * (RW - .07), FY - .035, HZ + .02], [s * (RW + .03), FY - .09, HZ + .09]); // rounds the corner from the roof into the pillar
    { const k = .28, A = [RW + .045, FY - .005, HZ + .01], B = [K.hw + .05, K.cowl[0] - .02, K.cowl[1]]; beam(T.roof, .1, .05, [s * (RW + .02), FY - .012, HZ - .07], A.map((v, i) => (v + (B[i] - v) * k) * (i ? 1 : s))); } // closes the corner between rail and pillar
    beam(T.roof, .13, .055, [s * (DX - .01), belt - .03, ez - .4], [s * (RW + .01), RY - .05, ez - .45]);
    box(T.door, .07, H + .02, .2, s * (DX - .015), fl + H / 2, ez - .39, 0, 0, 0, .025); // the post under it, over the end of the file's door
    if (rows) beam(T.roof, .17, .06, [s * (DX - .01), belt - .03, zr - .14], [s * (RW + .005), RY - .06, zr + .05]);
    beam(T.roof, .11, .06, [s * (DX - .06), belt - .03, zend + .03], [s * (RW - .01), RY - .075, zr]);
    yield;
    // front seat: a solid core just inside the leather, so that a torn edge shows seat and not road
    const lean3 = (S.back[2] - S.back[0]) / .31, zm = S.back[1] - .055, slant = (P, i) => P.setZ(i, P.getZ(i) + P.getY(i) * lean3 + .03 * clamp(abs(P.getX(i)) / .2, 0, 1) ** 3);
    box(T.seat, .32, .5, .04, s * sx, ey - .36, ez + zm - .04 * lean3, 0, 0, 0, .035, soft, slant); box(T.seat, .4, .13, .4, s * sx, ey + S.cush - .105, ez - .06, -.05, 0, 0, .04); box(T.floor, .4, S.cush - .16 - S.low, .4, s * sx, (ey + S.cush - .16 + fl) / 2, ez - .08, 0, 0, 0, .02);
    yield; if (!rows) continue;
    // back seat, one side: cushion, back, side roll, headrest
    const x = s * DX * .5; box(T.seat, DX * .74, .16, .5, x, ey - .63, ze + .04, -.1, 0, 0, .06); box(T.seat, DX * .74, .58, .14, x, ey - .4, ze - .27, -.24, 0, 0, .06); box(T.seat, .1, .5, .16, s * (DX - .1), ey - .41, ze - .22, -.24, 0, 0, .045);
    yield;
    for (const k of [-1, 0, 1]) box(T.seat, .115, .4, .03, x + k * .125 - s * .02, ey - .42, ze - .195, -.24, 0, 0, .014); box(T.seat, .27, .17, .1, x, ey - .04, ze - .39, -.16, 0, 0, .045);
    for (const k of [-.05, .05]) box([.5, .5, .5], .012, .09, .012, x + k, ey - .14, ze - .37, -.16, 0, 0, .005, metal);
  }
  if (rows) { box(T.seat, DX * .4, .15, .48, 0, ey - .625, ze + .03, -.1, 0, 0, .05); box(T.seat, DX * .4, .56, .13, 0, ey - .41, ze - .275, -.24, 0, 0, .05); }
  else { box(T.floor, DX * 2, belt + .1 - fl, .08, 0, (belt + .1 + fl) / 2, ez - .74, -.06, 0, 0, .03); } // two seats: a wall behind them
  sheet(T.door, [[zr + .14, 0], [zr + .1, .012], [zend + .03, .012], [zend, .05], [zend - .02, 0], [zend - .02, -.5]].map(([z, y]) => [-1, -.6, 0, .6, 1].map(u => [u * DX, belt - .02 + y, z]))); // shelf under the back window
  const g = new THREE.Group(); g.name = 'liner'; for (const [m, L] of lists) { yield; for (const b of L) for (const k in b.attributes) if (!/^(position|normal|color)$/.test(k)) b.deleteAttribute(k); const o = new THREE.Mesh(mergeGeometries(L), m); o.receiveShadow = true; o.userData.shared = 1; g.add(o); for (const b of L) b.dispose(); } return g;
}
