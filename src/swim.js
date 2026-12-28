// How a body moves in water: front crawl, breaststroke (on top and below), treading water, tired and coughing, arms
// held up while wading, and hugging itself from the cold. Every stroke is a path of the hand round the shoulder and an
// angle for each leg joint; elbow and shoulder follow from it. The pose is written over the standing clip, whole.
// No scene, no DOM: studio/motion/swim-strip.mjs draws the same poses as stick figures. Also wet clothes.
import * as THREE from 'three';

const { sin, cos, PI, max, min, exp, abs, sqrt } = Math, TAU = PI * 2;
const sat = v => v < 0 ? 0 : v > 1 ? 1 : v, sm = (a, b, v) => { const t = sat((v - a) / (b - a)); return t * t * (3 - 2 * t); };

// ---------- strokes ----------
// Hand keys of the left arm, body frame: x out to the side, y towards the head, z to the front of the chest, in arm
// lengths from the shoulder. [when, hand xyz, where the elbow points xyz, where the palm faces xyz]
const CRAWL = [
  [.00, .05, .86, .06, .5, -.1, -.8, 0, .2, 1], [.12, .03, .985, .10, .7, 0, -.6, 0, 0, 1], [.28, .12, .74, .52, .9, .3, -.2, 0, -.8, .6],
  [.42, -.02, .22, .74, 1, .25, -.1, 0, -1, .1], [.54, 0, -.42, .56, 1, -.1, -.3, 0, -1, 0], [.64, .12, -.92, .08, .6, 0, -.8, -.5, -.3, -.6],
  [.75, .36, -.46, -.10, .3, .15, -1, -.3, -.8, .3], [.83, .44, .04, -.02, .2, .1, -1, -.1, -.7, .6], [.91, .30, .52, -.02, .3, 0, -1, 0, -.2, .9]];
const BREAST = [
  [.00, .02, .985, .06, .8, 0, -.6, 0, 0, 1], [.24, .03, .985, .06, .8, 0, -.6, .2, 0, 1], [.40, .64, .68, .16, .5, .4, -.7, .5, -.6, .5],
  [.54, .56, .06, .58, 1, .5, -.2, -.3, -.9, .2], [.66, -.20, .04, .56, 1, -.5, 0, -.7, .1, .6], [.80, -.24, .52, .32, .9, -.5, 0, -.3, 0, 1], [.92, -.06, .90, .12, .8, -.2, -.4, 0, 0, 1]];
// legs of the breaststroke: [when, thigh forward, thigh out, knee bent, toes pointed]
const FROG = [[.00, .04, .04, .06, 1.1], [.50, .04, .04, .10, 1.1], [.62, .45, .32, 1.55, .5], [.72, .80, .52, 2.1, -.3], [.81, .42, .66, 1.0, -.35], [.90, .10, .30, .22, .4], [.96, .03, .06, .05, 1.0]];

// a closed curve through the keys (Catmull-Rom on uneven times)
function along(K, t, out, o, n) {
  t -= Math.floor(t); const L = K.length; let i = 0; while (i < L - 1 && K[i + 1][0] <= t) i++;
  const a = K[(i + L - 1) % L], b = K[i], c = K[(i + 1) % L], d = K[(i + 2) % L];
  const tb = b[0], tc = i + 1 < L ? c[0] : 1 + c[0], ta = i ? a[0] : a[0] - 1, td = i + 2 < L ? d[0] : 1 + d[0], h = tc - tb, u = (t - tb) / h, u2 = u * u, u3 = u2 * u;
  for (let k = 1; k <= n; k++) { const mb = (c[k] - a[k]) / (tc - ta) * h, mc = (d[k] - b[k]) / (td - tb) * h; out[o + k - 1] = (2 * u3 - 3 * u2 + 1) * b[k] + (u3 - 2 * u2 + u) * mb + (3 * u2 - 2 * u3) * c[k] + (u3 - u2) * mc; }
}

// one pose as numbers. body: 0 lean, 1 roll, 2 back bent, 3 chest turned, 4 head down, 5 head turned, 6 hips below the
// surface, 7 shoulders raised; arms at 8 (left) and 17 (right): hand, elbow, palm; legs at 26 and 30
const N = 34, LA = 8, RA = 17, LL = 26, RL = 30;
const arm = (q, o, ...v) => { for (let i = 0; i < 9; i++) q[o + i] = v[i]; }, leg = (q, o, a, ab, b, f) => { q[o] = a; q[o + 1] = ab; q[o + 2] = b; q[o + 3] = f; };
const bump = (t, at, w) => { let d = abs(t - Math.floor(t) - at); if (d > .5) d = 1 - d; return d < w ? .5 + .5 * cos(d / w * PI) : 0; };

function crawl(q, s) {
  const p = s.ph, k = s.ph * 3, odd = Math.floor(p) & 1; // six kicks to a full turn of both arms
  along(CRAWL, p, q, LA, 9); along(CRAWL, p + .5, q, RA, 9);
  q[0] = 1.44; q[1] = .55 * cos((p - .76) * TAU); q[2] = -.06; q[3] = .16 * cos((p - .80) * TAU);
  const br = odd ? bump(p, .74, .24) : 0; q[4] = -.42 + br * .22; q[5] = br * .95 - q[1] * .55 * (1 - br); q[6] = .15; q[7] = .25;
  for (const [o, h] of [[LL, 0], [RL, .5]]) { const f = sin((k + h) * TAU), up = max(0, sin((k + h) * TAU + 1.1)); leg(q, o, f * .24 + .04, .05, .12 + up * .42, 1.05); }
}
function breast(q, s) {
  const p = s.ph; along(BREAST, p, q, LA, 9); along(BREAST, p, q, RA, 9); along(FROG, p, q, LL, 4); for (let i = 0; i < 4; i++) q[RL + i] = q[LL + i];
  const rise = bump(p, .62, .26); q[0] = 1.38 - rise * .20; q[1] = 0; q[2] = -.08 - rise * .12; q[3] = 0; q[4] = -.50 - rise * .22; q[5] = 0; q[6] = .20 + rise * .05; q[7] = .2;
}
// below the surface: the same stroke with a long glide, the body along the way it goes
function under(q, s) { breast(q, s); const r = bump(s.ph, .62, .26); q[0] = s.pitch + .04 - r * .08; q[2] = -.05 - r * .06; q[4] = -.30; q[6] = 0; }
function tread(q, s) {
  const p = s.ph * TAU, a = sin(p), b = cos(p);
  arm(q, LA, .50 + a * .24, -.34 + b * .05, .52 + b * .12, .8, -.8, -.5, b * .4, -1, .05); arm(q, RA, .50 + sin(p + .5) * .24, -.34 + cos(p + .5) * .05, .52 + cos(p + .5) * .12, .8, -.8, -.5, cos(p + .5) * .4, -1, .05);
  for (const [o, h] of [[LL, 0], [RL, PI]]) { const f = sin(p + h), g = cos(p + h); leg(q, o, .88 + f * .24, .40 + g * .12, 1.18 + g * .50, .35 - f * .3); } // egg beater: one leg, then the other
  q[0] = .16; q[1] = a * .05; q[2] = .04; q[3] = a * .07; q[4] = -.04; q[5] = sin(s.t * .5) * .35; q[6] = .62; q[7] = .12;
}
// out of air and just come up: head thrown back, hands slapping the water, each cough folds the chest
function gasp(q, s) {
  const p = s.ph * TAU, c = s.t % 1.15, k = c < .5 ? sin(c / .5 * PI) * (c < .17 ? 1 : .7) : 0; tread(q, s);
  arm(q, LA, .66, -.16 + sin(p * 1.6) * .16, .60, .8, -.7, -.5, 0, -1, .2); arm(q, RA, .60, -.16 + sin(p * 1.6 + 2.2) * .18, .62, .8, -.7, -.5, 0, -1, .2);
  q[0] = -.02 + k * .22; q[2] = -.10 + k * .42; q[4] = -.52 + k * .55; q[5] = .1 * sin(s.t * 1.3); q[6] = .60 + k * .03; q[7] = .3 + k * .3;
}
// tired: half a breaststroke, low in the water, the head held up
function weary(q, s) { breast(q, s); const t = T1; tread(t, s); for (let i = 0; i < N; i++) q[i] = q[i] * .62 + t[i] * .38; q[0] = .98 + .08 * sin(s.ph * TAU); q[2] = -.12; q[4] = -.66; q[5] = .12 * sin(s.t * .9); q[6] = .36; }
const T0 = new Float32Array(N), T1 = new Float32Array(N), STROKES = { tread, breast, crawl, under, gasp, weary };
export const MODES = ['', 'wade', 'tread', 'breast', 'crawl', 'under', 'gasp', 'weary'];
const RATE = { tread: v => .62, breast: v => .30 + .26 * v, crawl: v => .34 + .26 * v, under: v => .30 + .24 * v, gasp: v => 1.05, weary: v => .42 };

// the state of one swimmer: which stroke, how far along it, and how much of each while one turns into another
export class Swimmer {
  constructor() { this.q = new Float32Array(N); this.w = { tread: 0, breast: 0, crawl: 0, under: 0, gasp: 0, weary: 0 }; this.ph = Math.random(); this.t = Math.random() * 9; this.on = 0; this.wade = 0; this.cold = 0; this.pitch = 1.5; this.mode = ''; this.beat = 0; }
  // mode: one of MODES. v: speed. pitch: where the body points under water, 0 straight up, half pi level, more is down
  step(dt, mode, v = 0, pitch = 1.5) {
    this.t += dt; const S = STROKES[mode], W = this.w, was = this.ph; this.mode = mode;
    this.on += ((S ? 1 : 0) - this.on) * (1 - exp(-dt * (S ? 5 : 4.2))); if (!S && this.on < .01) this.on = 0;
    this.pitch += (pitch - this.pitch) * (1 - exp(-dt * 3.6));
    if (S) { const e = this.on < .1 ? 1 : 1 - exp(-dt * 4.5); let sum = 0; for (const k in W) sum += W[k] += ((k === mode ? 1 : 0) - W[k]) * e; for (const k in W) W[k] /= sum; }
    let r = 0; for (const k in W) r += W[k] * RATE[k](v); this.ph += dt * r;
    this.beat = Math.floor(this.ph * 2) !== Math.floor(was * 2) ? 1 : 0; // a hand goes in
    const q = this.q; q.fill(0); for (const k in W) { if (W[k] < .004) continue; STROKES[k](T0, this); for (let i = 0; i < N; i++) q[i] += T0[i] * W[k]; }
    return this;
  }
  // the push of the stroke: about 1, more on the pull and the kick
  get surge() { const W = this.w; return 1 + (W.breast + W.under + W.weary) * (bump(this.ph, .90, .22) * .55 - .22) + W.crawl * .08 * cos(this.ph * 2 * TAU); }
  // hips below the surface in this stroke
  get off() { return this.q[6]; }
  // Puts the body in the water. hipY: height of the hips; footY: where the feet stand when it is not swimming.
  pose(c, x, hipY, z, yaw, footY) {
    const g = c.group, av = c._avatar, w = this.on * this.on * (3 - 2 * this.on), lean = this.q[0] * w, bip = av?.bones.get('Bip01'), k = av?.scale || 1;
    const by = (bip ? bip.position.y : .9) * k, bz = (bip ? bip.position.z : 0) * k, y = footY + by + (hipY - footY - by) * w, s = sin(lean), n = cos(lean), up = by * n - bz * s, fw = by * s + bz * n;
    g.rotation.set(lean, yaw, 0, 'YXZ'); g.position.set(x - sin(yaw) * fw * w, y - up, z - cos(yaw) * fw * w);
    if (av && w > .001 && !av.root.userData.skipBones) write(av, this.q, w, w, w);
  }
  // Standing in it: arms lifted clear, elbows out, more the deeper it is
  stand(c, dt, d, v) {
    this.wade += (sm(.5, 1.05, d) - this.wade) * (1 - exp(-dt * 4)); if (!c._avatar || this.wade < .01 || c._avatar.root.userData.skipBones) return;
    const p = this.t * (1.6 + v * 2.4), a = sin(p) * min(1, v), h = .12 + sat(d - .8) * .5, q = T0; q.fill(0);
    arm(q, LA, .66, -.46 + h + a * .05, .34 + a * .20, .8, -.5, -.6, 0, -1, .1); arm(q, RA, .66, -.46 + h - a * .05, .34 - a * .20, .8, -.5, -.6, 0, -1, .1);
    q[2] = .10 * min(1, v) + .03; q[3] = a * .14; q[4] = -.06; q[7] = .15; write(c._avatar, q, this.wade * .8, this.wade, 0);
  }
  // on land after too long in the water: bent over, arms wrapped round, shaking. k: 0..1
  shiver(c, k) {
    if (!c._avatar || k < .02 || c._avatar.root.userData.skipBones) return; const t = this.t, n = sin(t * 47) * .5 + sin(t * 71 + 1) * .5, q = T0; q.fill(0);
    const hold = sm(0, .5, k), j = n * .012 * (.5 + .5 * sin(t * 2.1));
    arm(q, LA, -.46 + j, -.52, .46, .5, -.9, .3, 0, .1, -1); arm(q, RA, -.44 + j, -.40, .52, .5, -.9, .3, 0, .1, -1);
    q[2] = .34 + n * .008; q[3] = n * .02; q[4] = .14 + n * .012; q[7] = .55; write(c._avatar, q, hold, hold, 0);
  }
}

// ---------- the skeleton ----------
const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), DOWN = new THREE.Vector3(0, -1, 0), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0);
const m4 = new THREE.Matrix4(), e1 = new THREE.Euler(), a1 = V(), a2 = V(), a3 = V(), u = V(), u2 = V(), h = V(), pole = V(), palm = V(), T = V(), qB = Q(), qH = Q(), qI = Q(), qR = Q(), chest = Q(), hips = Q();
// how each bone lies at rest, and the turn that would hang it straight down
function rigOf(av) {
  if (av.swimRig) return av.swimRig; const R = { b: {}, len: {} };
  const kid = { L_UpperArm: 'L_Forearm', L_Forearm: 'L_Hand', R_UpperArm: 'R_Forearm', R_Forearm: 'R_Hand', L_Thigh: 'L_Calf', L_Calf: 'L_Foot', R_Thigh: 'R_Calf', R_Calf: 'R_Foot' };
  for (const n of ['', 'Pelvis', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head', 'L_Clavicle', 'L_UpperArm', 'L_Forearm', 'L_Hand', 'R_Clavicle', 'R_UpperArm', 'R_Forearm', 'R_Hand', 'L_Thigh', 'L_Calf', 'L_Foot', 'R_Thigh', 'R_Calf', 'R_Foot']) {
    const id = n ? 'Bip01_' + n : 'Bip01', bone = av.bones.get(id), rest = av.restWorldQ.get(id); if (!bone || !rest) return av.swimRig = { none: 1 };
    const o = R.b[n || 'Bip01'] = { bone, rest, now: Q(), hang: null, up: null };
    if (kid[n]) { const p = av.bones.get('Bip01_' + kid[n])?.position; if (!p) return av.swimRig = { none: 1 }; R.len[n] = p.length(); o.hang = Q().setFromUnitVectors(a1.copy(p).normalize().applyQuaternion(rest), DOWN).multiply(rest); }
    if (/Hand/.test(n)) o.hang = R.b[n.replace('Hand', 'Forearm')].hang.clone().multiply(qB.copy(R.b[n.replace('Hand', 'Forearm')].rest).invert()).multiply(rest);
  }
  for (const n in R.b) { const p = R.b[n].bone.parent; for (const m in R.b) if (R.b[m].bone === p) R.b[n].up = R.b[m]; }
  return av.swimRig = R;
}
// turns a bone so that it stands at `want` as seen from the body; w: how much of it
function put(o, want, w) {
  o.now.copy(want); const L = qI; if (o.up) L.copy(o.up.now).invert().multiply(want); else L.copy(want);
  if (w >= .999) o.bone.quaternion.copy(L); else { o.bone.quaternion.slerp(L, w); if (o.up) o.now.copy(o.up.now).multiply(o.bone.quaternion); else o.now.copy(o.bone.quaternion); }
}
// the frame of a limb: it hangs along dir and folds round the hinge
const frame = (out, dir, hinge) => out.setFromRotationMatrix(m4.makeBasis(a1.copy(hinge), a2.copy(dir).negate(), a3.crossVectors(a1, a2)));
const turned = (o, x, y, z, base, w) => put(o, qB.setFromEuler(e1.set(x, y, z, 'YXZ')).premultiply(base).multiply(o.rest), w);

// wT, wA, wL: how much of the pose the trunk, the arms and the legs take. root and parents of Bip01 stand still.
export function write(av, q, wT, wA, wL) {
  const R = rigOf(av); if (R.none) return; const B = R.b, I = qR.identity();
  if (wL > 0) { turned(B.Bip01, 0, q[1], 0, I, wT); hips.setFromAxisAngle(Y, q[1]); turned(B.Pelvis, 0, 0, 0, hips, wT); } else { B.Bip01.now.copy(B.Bip01.bone.quaternion); B.Pelvis.now.copy(B.Bip01.now).multiply(B.Pelvis.bone.quaternion); hips.identity(); }
  const bend = q[2], tw = q[3];
  turned(B.Spine, bend * .25, tw * .2, 0, hips, wT); turned(B.Spine1, bend * .6, tw * .6, 0, hips, wT); turned(B.Spine2, bend, tw, 0, hips, wT);
  chest.setFromEuler(e1.set(bend, tw, 0, 'YXZ')).premultiply(hips);
  turned(B.Neck, bend + q[4] * .45, tw + q[5] * .4, 0, hips, wT); turned(B.Head, bend + q[4], tw + q[5], 0, hips, wT);
  for (const [s, k, o] of [['L', 1, LA], ['R', -1, RA]]) {
    const U = B[s + '_UpperArm'], F = B[s + '_Forearm'], H = B[s + '_Hand'], a = R.len[s + '_UpperArm'], b = R.len[s + '_Forearm'];
    // the shoulder blade goes up and round with a raised arm
    turned(B[s + '_Clavicle'], 0, 0, k * (q[7] * .22 + sat(q[o + 1]) * .30), chest, wA);
    T.set(q[o] * k, q[o + 1], q[o + 2]).multiplyScalar(a + b); const d = min(max(T.length(), abs(a - b) + .03), (a + b) * .996); T.normalize();
    pole.set(q[o + 3] * k, q[o + 4], q[o + 5]); pole.addScaledVector(T, -pole.dot(T)).normalize();
    const ca = min(1, max(-1, (a * a + d * d - b * b) / (2 * a * d))), sa = sqrt(1 - ca * ca);
    u.copy(T).multiplyScalar(ca).addScaledVector(pole, sa); u2.copy(T).multiplyScalar(d).addScaledVector(u, -a).normalize(); h.crossVectors(T, pole).normalize();
    put(U, frame(qB, u, h).premultiply(chest).multiply(U.hang), wA);
    // half of the hand's turn is made in the forearm
    palm.set(q[o + 6] * k, q[o + 7], q[o + 8]); palm.addScaledVector(u2, -palm.dot(u2)); if (palm.lengthSq() < 1e-4) palm.copy(h); palm.normalize().multiplyScalar(-k);
    frame(qH, u2, palm); frame(qB, u2, h).slerp(qH, .5); put(F, qB.premultiply(chest).multiply(F.hang), wA); put(H, qH.premultiply(chest).multiply(H.hang), wA);
  }
  if (!(wL > 0)) return;
  for (const [s, k, o] of [['L', 1, LL], ['R', -1, RL]]) {
    const A = q[o], ab = q[o + 1], kn = q[o + 2], c = cos(ab), U = B[s + '_Thigh'], F = B[s + '_Calf'], f = B[s + '_Foot'];
    u.set(k * sin(ab), -cos(A) * c, sin(A) * c); pole.set(k * ab * .9, sin(A), cos(A)); pole.addScaledVector(u, -pole.dot(u)).normalize(); h.crossVectors(pole, u).normalize();
    u2.copy(u).applyAxisAngle(h, kn);
    put(U, frame(qB, u, h).premultiply(hips).multiply(U.hang), wL); frame(qB, u2, h).premultiply(hips); qH.copy(qB); put(F, qB.multiply(F.hang), wL);
    put(f, qH.multiply(qB.setFromAxisAngle(X, q[o + 3])).multiply(f.rest), wL);
  }
}

// k: 0 dry .. 1 soaked. The person's own materials are copied once, so nobody else in the same coat gets wet.
export function soak(c, k) {
  if ((c.soak || 0) === k) return;
  if (!c._avatar) return;
  c.soak = k;
  c.group.traverse(o => {
    if (!o.isMesh) return;
    if (!o.userData.dry) {
      const own = m => { const n = m.clone(); n.onBeforeCompile = m.onBeforeCompile; n.customProgramCacheKey = m.customProgramCacheKey; return n; };
      o.material = Array.isArray(o.material) ? o.material.map(own) : own(o.material);
      o.userData.dry = [].concat(o.material).map(m => [m.color?.clone(), m.roughness]);
    }
    [].concat(o.material).forEach((m, i) => { const [col, r] = o.userData.dry[i]; if (col) m.color.copy(col).multiplyScalar(1 - .42 * k); if (r !== undefined) m.roughness = r * (1 - .55 * k); });
  });
}
