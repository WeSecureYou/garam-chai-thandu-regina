// How the player's body moves on foot: weight, turning, the jump and its landing. No allocation per frame.
import * as THREE from 'three';
import { applyCharEuler } from './avatars.js';

const { min, max, abs, sin, cos, atan2, hypot, exp, PI } = Math;
const clamp = (v, a, b) => max(a, min(b, v)), sm = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const angd = (a, b) => atan2(sin(b - a), cos(b - a));
export const RUN = 7.35, RUN_IN = 4.6, CROUCH = .095;

const M = { crouch: 0, air: 0, vy: 0, run: 0, lead: 1, head: 0, ice: 0, sprint: 0 };

export function jump(P, k) {
  if (P.car || P.y > (P.fy || 0) || P.punch || P.jumpT > 0 || P.landT > .16) return;
  P.jumpT = CROUCH; P.jumpK = k;
}

// velocity and heading: the body picks up speed and sheds it like something with weight, and turns before it goes back
export function steer(P, dt, a, l, sp, ice) {
  const air = P.y > (P.fy || 0), v = hypot(P.vx, P.vz);
  if (l > .05) {
    const err = angd(P.yaw, a); M.head = clamp(err, -1, 1);
    const rate = air ? 3 : ice ? 5 : v > 4 ? 9 : 12; P.yaw += err * (1 - exp(-dt * rate));
    sp *= air ? 1 : clamp(cos(err) * .85 + .35, .08, 1) * (P.landT > 0 ? 1 - P.landK * sm(0, .2, P.landT) : 1);
  } else { sp = 0; M.head = 0; }
  const h = l > .05 ? a + angd(a, P.yaw) * .5 : P.yaw, tx = sin(h) * sp, tz = cos(h) * sp, dx = tx - P.vx, dz = tz - P.vz, d = hypot(dx, dz);
  const acc = (air ? 3 : ice ? (sp > v ? 3.2 : 2.4) : sp >= v ? (v < 3 ? 9.5 : 7) : 12) * dt, s = d > acc ? acc / d : 1;
  if (!air || l > .05) { P.vx += dx * s; P.vz += dz * s; }
}

// seen through the player's own eyes the body keeps facing the way they look: legs and hips turn to the side being
// walked, and backwards is walked, not run
export function steerEyes(P, dt, look, x, y, l, sp, ice) {
  const air = P.y > (P.fy || 0), v = hypot(P.vx, P.vz), go = l > .05, rel = go ? Math.atan2(x, y) : 0, back = Math.abs(rel) > 1.75, side = Math.abs(rel) > 1.1;
  const face = look + clamp(back ? rel - Math.PI * Math.sign(rel) : rel, -1.6, 1.6) * .45, err = angd(P.yaw, face); M.head = 0;
  if (go) { P.yaw += err * (1 - exp(-dt * (air ? 4 : 11))); sp = min(sp, back ? 1.8 : side ? 3.6 : 99) * (P.landT > 0 ? 1 - P.landK * sm(0, .2, P.landT) : 1); } else sp = 0;
  const dx = sin(look + rel) * sp - P.vx, dz = cos(look + rel) * sp - P.vz, d = hypot(dx, dz), acc = (air ? 3 : ice ? (sp > v ? 3.2 : 2.4) : sp >= v ? (v < 3 ? 9.5 : 7) : 12) * dt, s = d > acc ? acc / d : 1;
  if (!air || go) { P.vx += dx * s; P.vz += dz * s; }
}

// the leap itself, after a short crouch; returns the fall speed on the frame the feet touch down
export function hop(P, dt, dialJump) {
  const fy = P.fy || 0; // the floor under the feet: 0 outside, the storey or the escalator step in the mall
  if (P.jumpT > 0 && (P.jumpT -= dt) <= 0) { P.vy = 4.3 * Math.sqrt(dialJump); P.y = fy + .01; M.lead = -M.lead; }
  if (P.landT > 0) P.landT -= dt;
  if (!(P.y > fy || P.vy)) return 0;
  P.vy -= 12 * dt; P.y += P.vy * dt;
  if (P.y > fy) return 0;
  const v = P.vy; P.y = fy; P.vy = 0;
  const hard = v < -5.5, moving = hypot(P.vx, P.vz) > 2;
  P.landT = hard ? .55 : .3; P.landK = hard ? .8 : moving ? .15 : .45; P.landD = hard ? .34 : moving ? .13 : .19;
  return v;
}

export function motion(P, ice) {
  const v = hypot(P.vx, P.vz);
  let c = 0;
  if (P.jumpT > 0) c = .17 * sm(0, 1, 1 - P.jumpT / CROUCH + .25);
  else if (P.landT > 0) { const T = P.landK > .6 ? .55 : .3, u = 1 - P.landT / T; c = P.landD * sm(0, .22, u) * (1 - sm(.28, 1, u)); }
  M.crouch = c; M.air = P.y - (P.fy || 0) > .02 ? 1 : 0; M.vy = P.vy; M.run = sm(1.5, 4.5, v); M.ice = ice ? sm(.2, 1.5, v) : 0; M.sprint = sm(5, 7.2, v);
  return M;
}

const V = [0, 1, 2, 3, 4, 5].map(() => new THREE.Vector3()), Q = [0, 1, 2].map(() => new THREE.Quaternion());

// laid over the clips: hips that sink over planted feet, legs that drive and tuck, arms that swing
export function motionPose(av, dt, m) {
  const B = av.bones, R = av.root, e = 1 - exp(-dt * 18);
  av.mAir = (av.mAir || 0) + (m.air - (av.mAir || 0)) * (m.air ? e : 1 - exp(-dt * 14));
  av.mHead = (av.mHead || 0) + (m.head - (av.mHead || 0)) * (1 - exp(-dt * 9));
  const a = av.mAir, run = m.run;
  if (abs(av.mHead) > .02) { applyCharEuler(B.get('Bip01_Neck'), R, 0, av.mHead * .25, 0); applyCharEuler(B.get('Bip01_Head'), R, 0, av.mHead * .3, 0); }
  if (m.sprint > .01) { applyCharEuler(B.get('Bip01_Spine1'), R, .14 * m.sprint, 0, 0); applyCharEuler(B.get('Bip01_Head'), R, -.1 * m.sprint, 0, 0); for (const s of ['L', 'R']) applyCharEuler(B.get(`Bip01_${s}_Forearm`), R, -.25 * m.sprint, 0, 0); }
  if (m.ice > .01) { applyCharEuler(B.get('Bip01_L_UpperArm'), R, 0, 0, .3 * m.ice); applyCharEuler(B.get('Bip01_R_UpperArm'), R, 0, 0, -.3 * m.ice); applyCharEuler(B.get('Bip01_Spine1'), R, .08 * m.ice, 0, 0); }
  if (a > .01) {
    const up = sm(-1.5, 3, m.vy), lead = m.lead > 0 ? 'L' : 'R';
    for (const s of ['L', 'R']) {
      const first = s === lead, k = s === 'L' ? 1 : -1;
      // running: one knee drives up while the other trails; standing: both tuck, then both reach down
      const thigh = run * (first ? -1.15 * up - .55 * (1 - up) : .5 * up - .3 * (1 - up)) + (1 - run) * (-.85 * up - .35 * (1 - up));
      const calf = run * (first ? 1.3 * up + .45 * (1 - up) : .9 * up + .4 * (1 - up)) + (1 - run) * (1.45 * up + .4 * (1 - up));
      applyCharEuler(B.get(`Bip01_${s}_Thigh`), R, thigh * a, 0, 0); applyCharEuler(B.get(`Bip01_${s}_Calf`), R, calf * a, 0, 0);
      const arm = run * (first ? .7 : -1.3) * (.5 + .5 * up) + (1 - run) * (-1.5 * up - .45 * (1 - up));
      applyCharEuler(B.get(`Bip01_${s}_UpperArm`), R, arm * a, 0, k * (.15 + .4 * (1 - up)) * a); applyCharEuler(B.get(`Bip01_${s}_Forearm`), R, (-.55 - .3 * up) * a, 0, 0);
    }
    applyCharEuler(B.get('Bip01_Spine1'), R, (.18 * run + .1 * (1 - up)) * a, 0, 0);
  }
  if (m.crouch > .005) sink(av, m.crouch * av.scale);
}

// hips down and back, feet stay where they are; the back folds and the arms go behind for the spring
function sink(av, d) {
  const B = av.bones, R = av.root, bip = B.get('Bip01'), lf = B.get('Bip01_L_Foot'), rf = B.get('Bip01_R_Foot'); if (!bip || !lf || !rf) return;
  R.updateWorldMatrix(true, true); R.getWorldQuaternion(Q[2]);
  lf.getWorldPosition(V[0]); rf.getWorldPosition(V[1]); lf.getWorldQuaternion(Q[0]); rf.getWorldQuaternion(Q[1]);
  if (!av.shifted) { (av.hip ||= new THREE.Vector3()).copy(bip.position); av.shifted = true; }
  bip.getWorldPosition(V[2]); V[2].add(V[3].set(0, -d, -d * .35).applyQuaternion(Q[2])); bip.parent.worldToLocal(V[2]); bip.position.copy(V[2]);
  const k = d / av.scale;
  applyCharEuler(B.get('Bip01_Spine1'), R, k * 1.5, 0, 0); applyCharEuler(B.get('Bip01_Head'), R, -k * .8, 0, 0);
  for (const [s, i] of [['L', 0], ['R', 1]]) {
    applyCharEuler(B.get(`Bip01_${s}_UpperArm`), R, k * 2, 0, (i ? -1 : 1) * k * .5); applyCharEuler(B.get(`Bip01_${s}_Forearm`), R, -k * 1.6, 0, 0);
    av.ik(s, V[i], V[5].set(0, 0, 1).applyQuaternion(Q[2]), 1);
    const f = i ? rf : lf; f.parent.getWorldQuaternion(Q[2]).invert(); f.quaternion.copy(Q[2].multiply(Q[i])); R.getWorldQuaternion(Q[2]);
  }
}
