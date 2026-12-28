// Feet that stay where they are put. Laid over the clips for people near the camera: a foot on the ground is held
// to its spot in the world (the ball of the foot is the pivot, so heel and toe still roll), a foot in the air eases
// back to the clip, someone standing steps round when the body turns, and a foot that crosses a kerb lifts over it.
import * as THREE from 'three';

const { min, max, abs, sin, atan2, hypot, exp, sqrt, PI } = Math;
const wrap = a => atan2(sin(a), Math.cos(a));
const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);
const P0 = V(), FW = V(), HIP = V(), KNEE = V(), POLE = V(), B = V(), q1 = Q(), q2 = Q(), q3 = Q();
const PEL = V(), SIDE = V(), REL = V();
const LEG = [0, 1].map(() => ({ toe: V(), ank: V(), aim: V(), rot: Q(), yaw: 0, dy: 0, lift: 0, al: 0, swing: 0, th: 0 }));
const clamp = (v, a, b) => max(a, min(b, v)), sm = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
let kerb = null; // signed distance in metres from the kerb (or ploughed bank) line at a spot, or null
export function setKerb(f) { kerb = f; }

const foot = () => ({ on: false, x: 0, z: 0, yaw: 0, ox: 0, oz: 0, oy: 0, al: 0, th: 0, step: 0, pin: 0, lx: 0, lz: 0, px: null, pz: 0, up: 0, sx: 0, sz: 0, syaw: 0, hop: 0, hopH: 0 });

// `stance`: fists up or striking. The body may be moved as fast as it likes, the feet follow in quick steps, a foot the
// clip lifts is let go, and one that turns on its ball may turn.
export function plant(av, dt, group, crouch = 0, stance = false) {
  const bones = av.bones, R = av.root;
  const bip = bones.get('Bip01'), pelvis = bones.get('Bip01_Pelvis');
  const legs = av.legs ||= ['L', 'R'].map(s => ({ s, hip: bones.get(`Bip01_${s}_Thigh`), knee: bones.get(`Bip01_${s}_Calf`), foot: bones.get(`Bip01_${s}_Foot`), toe: bones.get(`Bip01_${s}_Toe0`) }));
  if (!bip || !pelvis || !legs[0].toe || !legs[1].toe || dt <= 0) return;
  R.updateWorldMatrix(true, true);
  group.getWorldPosition(P0); group.getWorldQuaternion(q1); FW.set(0, 0, 1).applyQuaternion(q1);
  pelvis.getWorldPosition(PEL); const high = PEL.y - P0.y;
  let S = av.feet;
  const jump = S ? hypot(P0.x - S.px, P0.z - S.pz) : 1e9;
  if (!S || jump > 1.2) S = av.feet = { px: P0.x, pz: P0.z, v: 0, dx: FW.x, dz: FW.z, drop: 0, slow: 0, gone: 0, still: 9, tall: av.tall || high, going: false, f: [foot(), foot()], fresh: true };
  const vx = (P0.x - S.px) / dt, vz = (P0.z - S.pz) / dt, raw = hypot(vx, vz); S.px = P0.x; S.pz = P0.z;
  S.v += (raw - S.v) * min(1, dt * 20);
  if (raw > .15) { S.dx += (vx / raw - S.dx) * min(1, dt * 20); S.dz += (vz / raw - S.dz) * min(1, dt * 20); }
  const moving = !stance && S.v > .22, k = av.scale;
  // setting off and pulling up take short quick steps: the clip's reach is drawn in, and the clock runs faster for it
  S.slow = raw < S.v - .06 ? .25 : max(0, S.slow - dt);
  S.gone = moving ? S.gone + raw * dt : 0; S.still = moving ? 0 : S.still + dt;
  if (!moving) { // standing: remember how high the hips and the balls of the feet are
    if (!stance) S.tall += (high - S.tall) * min(1, dt * 3); av.tall = S.tall;
    if (S.still > .5 && !stance) { legs[0].toe.getWorldPosition(B); let y = B.y; legs[1].toe.getWorldPosition(B); av.ball = clamp(min(y, B.y) - P0.y, 0, .06); }
  }
  const least = .68 - .14 * sm(1.4, 2.4, S.v);
  const reach = stance || S.still > .7 ? 1 : !moving || S.slow > 0 && S.v < 3.2 ? least : least + (1 - least) * sm(.5, 1.6, S.gone);
  av.short = reach;
  if (moving && !S.going && !S.fresh) { const f = S.f[S.f[0].al < S.f[1].al ? 0 : 1]; if (!f.hop && S.v < 3) { f.hop = .001; f.hopH = .045; } }
  S.going = moving;
  // the furthest apart the two feet may be, front to back
  const apart = (reach < .97 ? .42 : S.v < 1.8 ? .72 : S.v < 3.4 ? 1.02 : 2.2) * k;

  for (let i = 0; i < 2; i++) {
    const L = legs[i], W = LEG[i];
    L.toe.getWorldPosition(W.toe); L.foot.getWorldPosition(W.ank); L.foot.getWorldQuaternion(W.rot);
    W.yaw = atan2(W.toe.x - W.ank.x, W.toe.z - W.ank.z);
    // how far along the direction of travel the clip holds this foot
    const al = (W.toe.x - P0.x) * S.dx + (W.toe.z - P0.z) * S.dz, sh = (reach - 1) * al;
    W.toe.x += S.dx * sh; W.toe.z += S.dz * sh; W.ank.x += S.dx * sh; W.ank.z += S.dz * sh; W.al = al * reach;
  }
  const along = (x, z) => (x - P0.x) * S.dx + (z - P0.z) * S.dz;
  for (let i = 0; i < 2; i++) {
    const L = legs[i], W = LEG[i], f = S.f[i], o = S.f[1 - i], O = LEG[1 - i];
    // and how fast it is passing back under the body
    const back = S.fresh ? 0 : (f.al - W.al) / dt; f.al = W.al;
    const h = W.toe.y - P0.y;
    // how much it is still on its way forward, over the ground
    W.swing = moving && S.v > .45 ? clamp((S.v * .85 - back) / (S.v * .25), 0, 1) : 0;
    const held = f.on ? along(f.x, f.z) : along(W.toe.x + f.ox, W.toe.z + f.oz), front = o.on ? along(o.x, o.z) : along(O.toe.x + o.ox, O.toe.z + o.oz);
    // left behind: the clip has swung this foot on, or the other one has gone too far ahead of it
    const trail = moving && front > held && (front - held > apart || f.on && W.al - held > .14 * k);
    const hold = S.v < .45;
    const want = stance ? h < (f.on ? .13 : .09) * k && (f.on || hypot(f.ox, f.oz) < .06) : !moving ? f.on || hypot(f.ox, f.oz) < .03 : !trail && (hold ? h < (f.on ? .13 : .085) * k : f.on ? h < .12 * k && back > S.v * .1 : h < .085 * k && back > S.v * .45);
    if (f.on && (!want || hypot(f.x - W.toe.x, f.z - W.toe.z) > (moving ? .42 : .9))) { // let go: ease from here back to the clip
      f.ox = f.x - W.toe.x; f.oz = f.z - W.toe.z; f.oy = wrap(f.yaw - W.yaw); f.on = false; if (moving && !f.step) { f.pin = .001; f.lx = f.x; f.lz = f.z; } f.step = 0;
      if (moving && kerb && !f.hop) { // a swing that will land across the kerb goes up and over it
        const ahead = min(1.3, .35 + S.v * .25), a = kerb(W.toe.x, W.toe.z), b = kerb(W.toe.x + S.dx * ahead, W.toe.z + S.dz * ahead);
        if (a !== null && b !== null && a * b < 0 && abs(a - b) < ahead * 1.6) { f.hop = .001; f.hopH = a > 0 ? .13 : .11; }
      }
    } else if (!f.on && want) { // touch down where the foot is now drawn, so nothing pops
      f.x = W.toe.x + f.ox; f.z = W.toe.z + f.oz; f.yaw = W.yaw + f.oy; f.ox = f.oz = f.oy = 0; f.pin = 0; f.on = true; if (moving || stance) av.touch = (av.touch || 0) | 1 << i;
    }
  }
  S.fresh = false;

  // standing: a foot left too far behind, or turned too far from the body, takes a step; one at a time, the rear one first
  if (!moving) {
    let worst = -1, we = 1; if (stance) for (let i = 0; i < 2; i++) { const f = S.f[i]; if (f.on && !f.step) f.yaw = LEG[i].yaw; }
    if (!S.f[0].step && !S.f[1].step) for (let i = 0; i < 2; i++) { const f = S.f[i]; if (!f.on) continue; let e = max(hypot(f.x - LEG[i].toe.x, f.z - LEG[i].toe.z) / (stance ? .1 : .055), abs(wrap(f.yaw - LEG[i].yaw)) / .6); if (e > 1 && along(f.x, f.z) < along(S.f[1 - i].x, S.f[1 - i].z) - .1) e += 100; if (e > we) { we = e; worst = i; } }
    if (worst >= 0) { const f = S.f[worst]; f.step = .001; f.sx = f.x; f.sz = f.z; f.syaw = f.yaw; }
  }

  // how far the hips may sit below standing height, and how much of that the clip has used already
  const low = (stance ? .13 : crouch > .01 ? .3 : .034 + .018 * sm(1.6, 2.4, S.v) + .06 * sm(4, 6, S.v)) * k, used = S.tall - high, room = low - used;
  let drop = 0, rise = 0;
  SIDE.set(S.dz, 0, -S.dx).normalize(); // turning about this lifts whatever lies behind
  for (let i = 0; i < 2; i++) {
    const f = S.f[i], W = LEG[i]; let tx, tz; W.lift = 0;
    W.lift = max(0, (moving ? .002 : av.ball || .025) - (W.toe.y - P0.y)); // the ball of the foot never goes into the ground
    if (f.on && f.step) { // the arc of one small step
      f.step = min(1, f.step + dt / (stance ? .17 : .25)); const c = max(0, min(1, (f.step - .2) / .66)), u = c * c * (3 - 2 * c);
      let nx = f.sx + (W.toe.x - f.sx) * u, nz = f.sz + (W.toe.z - f.sz) * u; const far = hypot(nx - f.x, nz - f.z), most = 5 * dt; // the pose may change at once, a foot may not
      if (far > most) { nx = f.x + (nx - f.x) * most / far; nz = f.z + (nz - f.z) * most / far; } f.x = nx; f.z = nz; f.yaw = f.syaw + wrap(W.yaw - f.syaw) * u; W.lift += Math.sqrt(sin(PI * f.step)) * .078 * k;
      if (f.step >= 1) { f.step = 0; av.touch = (av.touch || 0) | 4 << i; } // a small step on the spot, softer
    }
    if (f.on) { tx = f.x; tz = f.z; W.dy = wrap(f.yaw - W.yaw); }
    else if (f.pin) { // lift-off: the ball of the foot comes straight up off its spot before it goes anywhere
      f.pin = min(1, f.pin + dt / .09); const up = (av.ball || .025) + .033 * k - (W.toe.y - P0.y);
      tx = f.lx; tz = f.lz; W.dy = f.oy; W.lift = max(W.lift, max(0, up) * min(1, f.pin * 1.6));
      f.ox = f.lx - W.toe.x; f.oz = f.lz - W.toe.z; if (f.pin >= 1 || up <= 0 && f.pin > .3 || !moving) f.pin = 0;
    } else { // a foot still on the floor is picked up while it makes its way back, never dragged
      const e = exp(-dt * (moving ? 7 + S.v * 3 : 11)); f.ox *= e; f.oz *= e; f.oy *= e; tx = W.toe.x + f.ox; tz = W.toe.z + f.oz; W.dy = f.oy;
      W.lift = max(W.lift, max(0, min(.06, hypot(f.ox, f.oz) * .4) - max(0, W.toe.y - P0.y - .025)) * k);
    }
    // a foot on its way forward clears the floor; it never scuffs along it
    if (!f.on && !f.pin) W.lift = max(W.lift, max(0, (av.ball || .025) + .034 * k - (W.toe.y - P0.y)) * W.swing);
    // pulling up, a foot that is still travelling stays clear of the floor until it has arrived
    const gliding = !f.on && !f.pin && (!moving || S.slow > 0) && f.px !== null ? clamp((hypot(tx - f.px, tz - f.pz) / dt - .08) / .25, 0, 1) : 0;
    f.px = tx; f.pz = tz; f.up += ((gliding ? max(0, (av.ball || .025) + .034 * k - (W.toe.y - P0.y)) * gliding : 0) - f.up) * min(1, dt * (gliding ? 40 : 14));
    if (!f.on) W.lift = max(W.lift, f.up);
    if (f.hop) {
      f.hop += dt * min(4.5, 2.2 + S.v * .4); if (f.hop >= 1) f.hop = 0; else { W.lift += sin(PI * f.hop) * f.hopH; rise = max(rise, sin(PI * f.hop)); }
    }
    // the ankle keeps its offset from the ball of the foot, turned with the foot; a foot left behind lifts its heel
    const L = legs[i]; L.hip.getWorldPosition(HIP); L.knee.getWorldPosition(KNEE);
    const len = (HIP.distanceTo(KNEE) + KNEE.distanceTo(W.ank)) * .999;
    REL.copy(W.ank).sub(W.toe).applyAxisAngle(UP, W.dy);
    const place = th => { W.aim.copy(REL).applyAxisAngle(SIDE, th); W.aim.x += tx; W.aim.y += W.toe.y + W.lift; W.aim.z += tz; const flat = hypot(W.aim.x - HIP.x, W.aim.z - HIP.z); return HIP.y - W.aim.y - sqrt(max(0, len * len - flat * flat)); };
    const behind = av.backing ? 0 : -along(tx + REL.x, tz + REL.z), th0 = moving && (f.on || f.pin) ? clamp((behind - .07 * k) * 2.8, 0, .6) : 0;
    f.th += (th0 - f.th) * min(1, dt * (th0 > f.th ? 24 : 14));
    let th = f.th, need = place(th);
    if ((f.on || f.pin) && behind > 0) while (need > room && th < 1.05) need = place(th += .07);
    W.th = th; drop = max(drop, need);
    if ((f.on || f.pin) && (moving || stance) && need > room + .03) { f.pin = 0; f.ox = f.x - W.toe.x; f.oz = f.z - W.toe.z; f.oy = wrap(f.yaw - W.yaw); f.on = false; } // out of reach
  }
  const top = max(0, room);
  S.drop += (min(drop, top) - S.drop) * min(1, dt * (drop > S.drop ? 28 : 9));
  // a clip that squats further than a person would is lifted back up
  const sink = min(S.drop, top) - (stance ? max(0, -room - .05 * k) : S.v > .5 ? max(0, -room) : 0) - rise * .022;

  if (abs(sink) > .002) {
    if (!av.shifted) { (av.hip ||= V()).copy(bip.position); av.shifted = true; }
    bip.getWorldPosition(B); B.y -= sink; bip.parent.worldToLocal(B); bip.position.copy(B); bip.updateWorldMatrix(false, true);
  }
  for (let i = 0; i < 2; i++) {
    const L = legs[i], W = LEG[i];
    L.foot.getWorldPosition(B);
    if (B.distanceToSquared(W.aim) < 4e-6 && abs(W.dy) < .01 && W.th < .01) continue;
    // the knee keeps pointing where the clip had it, with a little forward bias so it never folds backwards
    L.hip.getWorldPosition(HIP); L.knee.getWorldPosition(KNEE); POLE.copy(HIP).add(B).multiplyScalar(-.5).add(KNEE).addScaledVector(FW, .12);
    av.ik(L.s, W.aim, POLE, 1);
    L.foot.parent.getWorldQuaternion(q1).invert(); q2.setFromAxisAngle(UP, W.dy).multiply(W.rot); if (W.th > .01) q2.premultiply(q3.setFromAxisAngle(SIDE, W.th)); L.foot.quaternion.copy(q1.multiply(q2)); L.foot.updateWorldMatrix(false, true);
    if (W.th > .01) { // the toes stay down while the heel comes up
      L.toe.getWorldQuaternion(q2); q2.premultiply(q3.setFromAxisAngle(SIDE, -W.th)); L.toe.parent.getWorldQuaternion(q1).invert(); L.toe.quaternion.copy(q1.multiply(q2)); L.toe.updateWorldMatrix(false, true);
    }
  }
}
