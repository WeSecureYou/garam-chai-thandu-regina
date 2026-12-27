// Feet that stay where they are put. Laid over the clips for people near the camera: a foot on the ground is held
// to its spot in the world (the ball of the foot is the pivot, so heel and toe still roll), a foot in the air eases
// back to the clip, someone standing steps round when the body turns, and a foot that crosses a kerb lifts over it.
import * as THREE from 'three';

const { min, max, abs, sin, atan2, hypot, exp, sqrt, PI } = Math;
const wrap = a => atan2(sin(a), Math.cos(a));
const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);
const P0 = V(), FW = V(), HIP = V(), KNEE = V(), POLE = V(), B = V(), q1 = Q(), q2 = Q();
const LEG = [0, 1].map(() => ({ toe: V(), ank: V(), aim: V(), rot: Q(), yaw: 0, dy: 0, lift: 0 }));
let kerb = null; // signed distance in metres from the kerb (or ploughed bank) line at a spot, or null
export function setKerb(f) { kerb = f; }

const foot = () => ({ on: false, x: 0, z: 0, yaw: 0, ox: 0, oz: 0, oy: 0, al: 0, step: 0, sx: 0, sz: 0, syaw: 0, hop: 0, hopH: 0 });

export function plant(av, dt, group) {
  const bones = av.bones, R = av.root;
  const bip = bones.get('Bip01');
  const legs = av.legs ||= ['L', 'R'].map(s => ({ s, hip: bones.get(`Bip01_${s}_Thigh`), knee: bones.get(`Bip01_${s}_Calf`), foot: bones.get(`Bip01_${s}_Foot`), toe: bones.get(`Bip01_${s}_Toe0`) }));
  if (!bip || !legs[0].toe || !legs[1].toe || dt <= 0) return;
  R.updateWorldMatrix(true, true);
  group.getWorldPosition(P0); group.getWorldQuaternion(q1); FW.set(0, 0, 1).applyQuaternion(q1);
  let S = av.feet;
  const jump = S ? hypot(P0.x - S.px, P0.z - S.pz) : 1e9;
  if (!S || jump > 1.2) S = av.feet = { px: P0.x, pz: P0.z, v: 0, dx: FW.x, dz: FW.z, drop: 0, start: 0, slow: 0, swing: 0, going: false, f: [foot(), foot()], fresh: true };
  const vx = (P0.x - S.px) / dt, vz = (P0.z - S.pz) / dt, raw = hypot(vx, vz); S.px = P0.x; S.pz = P0.z;
  S.v += (raw - S.v) * min(1, dt * 20);
  if (raw > .15) { S.dx += (vx / raw - S.dx) * min(1, dt * 20); S.dz += (vz / raw - S.dz) * min(1, dt * 20); }
  const moving = S.v > .22, k = av.scale;
  // setting off: the foot behind goes first, lifted clear, while the other holds. Pulling up: whatever is down stays down.
  if (moving && !S.going && !S.fresh) { S.start = .4; S.swing = S.f[0].al < S.f[1].al ? 0 : 1; const f = S.f[S.swing]; if (!f.hop && S.v < 3) { f.hop = .001; f.hopH = .055; } }
  S.going = moving; S.start = max(0, S.start - dt); S.slow = raw < S.v - .2 ? .3 : max(0, S.slow - dt);

  for (let i = 0; i < 2; i++) {
    const L = legs[i], W = LEG[i], f = S.f[i];
    L.toe.getWorldPosition(W.toe); L.foot.getWorldPosition(W.ank); L.foot.getWorldQuaternion(W.rot);
    W.yaw = atan2(W.toe.x - W.ank.x, W.toe.z - W.ank.z);
    // how far along the direction of travel the clip holds this foot, and how fast it is passing back under the body
    const al = (W.toe.x - P0.x) * S.dx + (W.toe.z - P0.z) * S.dz, back = S.fresh ? 0 : (f.al - al) / dt; f.al = al;
    const h = W.toe.y - P0.y;
    const hold = S.start > 0 && i !== S.swing || S.slow > 0 && S.v < 3.2 || S.v < .45;
    const want = !moving || (S.start > .2 && i === S.swing ? false : hold ? h < (f.on ? .13 : .085) * k : f.on ? h < .12 * k && back > S.v * .1 : h < .085 * k && back > S.v * .45);
    if (f.on && (!want || f.far || hypot(f.x - W.toe.x, f.z - W.toe.z) > (moving ? .42 : .6))) { // let go: ease from here back to the clip
      f.ox = f.x - W.toe.x; f.oz = f.z - W.toe.z; f.oy = wrap(f.yaw - W.yaw); f.on = false; f.step = 0;
      if (moving && kerb && !f.hop) { // a swing that will land across the kerb goes up and over it
        const reach = min(1.3, .35 + S.v * .25), a = kerb(W.toe.x, W.toe.z), b = kerb(W.toe.x + S.dx * reach, W.toe.z + S.dz * reach);
        if (a !== null && b !== null && a * b < 0 && abs(a - b) < reach * 1.6) { f.hop = .001; f.hopH = a > 0 ? .13 : .11; }
      }
    } else if (!f.on && want && !f.far) { // touch down where the foot is now drawn, so nothing pops
      f.x = W.toe.x + f.ox; f.z = W.toe.z + f.oz; f.yaw = W.yaw + f.oy; f.ox = f.oz = f.oy = 0; f.on = true;
    }
  }
  S.fresh = false;

  // standing: a foot left too far behind, or turned too far from the body, takes a step; one at a time
  if (!moving) {
    let worst = -1, we = 1;
    if (!S.f[0].step && !S.f[1].step) for (let i = 0; i < 2; i++) { const f = S.f[i]; if (!f.on) continue; const e = max(hypot(f.x - LEG[i].toe.x, f.z - LEG[i].toe.z) / .085, abs(wrap(f.yaw - LEG[i].yaw)) / .6); if (e > we) { we = e; worst = i; } }
    if (worst >= 0) { const f = S.f[worst]; f.step = .001; f.sx = f.x; f.sz = f.z; f.syaw = f.yaw; }
  }

  let drop = 0, rise = 0;
  const cap = (.11 - .07 * max(0, min(1, (S.v - 2.5) / 3))) * k; // a runner's hips do not sit down to keep a foot back
  for (let i = 0; i < 2; i++) {
    const f = S.f[i], W = LEG[i]; let tx, tz; W.lift = 0;
    if (f.on && f.step) { // the arc of one small step
      f.step = min(1, f.step + dt / .27); const c = max(0, min(1, (f.step - .15) / .7)), u = c * c * (3 - 2 * c);
      f.x = f.sx + (W.toe.x - f.sx) * u; f.z = f.sz + (W.toe.z - f.sz) * u; f.yaw = f.syaw + wrap(W.yaw - f.syaw) * u; W.lift = Math.sqrt(sin(PI * f.step)) * .065 * k;
      if (f.step >= 1) f.step = 0;
    }
    if (f.on) { tx = f.x; tz = f.z; W.dy = wrap(f.yaw - W.yaw); }
    else { // a foot still on the floor is picked up while it makes its way back, never dragged
      const e = exp(-dt * (7 + S.v * 3)); f.ox *= e; f.oz *= e; f.oy *= e; tx = W.toe.x + f.ox; tz = W.toe.z + f.oz; W.dy = f.oy;
      W.lift = max(0, min(.05, hypot(f.ox, f.oz) * .35) - max(0, W.toe.y - P0.y - .025)) * k;
    }
    if (f.hop) {
      f.hop += dt * min(4.5, 2.2 + S.v * .4); if (f.hop >= 1) f.hop = 0; else { W.lift += sin(PI * f.hop) * f.hopH; rise = max(rise, sin(PI * f.hop)); }
    }
    // the ankle keeps its offset from the ball of the foot, turned with the foot
    W.aim.copy(W.ank).sub(W.toe).applyAxisAngle(UP, W.dy); W.aim.x += tx; W.aim.y += W.toe.y + W.lift; W.aim.z += tz;
    const L = legs[i]; L.hip.getWorldPosition(HIP); L.knee.getWorldPosition(KNEE);
    const len = (HIP.distanceTo(KNEE) + KNEE.distanceTo(W.ank)) * .994, flat = hypot(W.aim.x - HIP.x, W.aim.z - HIP.z), tall = sqrt(max(0, len * len - flat * flat));
    const need = HIP.y - W.aim.y - tall; f.far = moving && f.on && need > cap + .012; drop = max(drop, need);
  }
  S.drop += (min(drop, cap) - S.drop) * min(1, dt * (drop > S.drop ? 28 : 7));
  const sink = S.drop - rise * .022;

  if (abs(sink) > .002) {
    if (!av.shifted) { (av.hip ||= V()).copy(bip.position); av.shifted = true; }
    bip.getWorldPosition(B); B.y -= sink; bip.parent.worldToLocal(B); bip.position.copy(B); bip.updateWorldMatrix(false, true);
  }
  for (let i = 0; i < 2; i++) {
    const L = legs[i], W = LEG[i];
    L.foot.getWorldPosition(B);
    if (B.distanceToSquared(W.aim) < 4e-6 && abs(W.dy) < .01) continue;
    // the knee keeps pointing where the clip had it, with a little forward bias so it never folds backwards
    L.hip.getWorldPosition(HIP); L.knee.getWorldPosition(KNEE); POLE.copy(HIP).add(B).multiplyScalar(-.5).add(KNEE).addScaledVector(FW, .12);
    av.ik(L.s, W.aim, POLE, 1);
    L.foot.parent.getWorldQuaternion(q1).invert(); q2.setFromAxisAngle(UP, W.dy).multiply(W.rot); L.foot.quaternion.copy(q1.multiply(q2)); L.foot.updateWorldMatrix(false, true);
  }
}
