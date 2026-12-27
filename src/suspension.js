// A car on four springs: the body (heave, pitch, roll) and each wheel on its own spring, damper,
// anti-roll bar and tyre. The same equations are swept offline in studio/motion/sweep.py, which
// chooses the numbers in motiondata.js; studio/motion/check.mjs proves the two agree.
// Fixed step, so 30, 60 and 120 frames a second give the same ride. No imports: it runs in node.
//
// Wheels: 0 front left, 1 front right, 2 rear left, 3 rear right. +x is left, +z forward.
// pitch > 0 is nose down, roll > 0 lifts the left side (three.js rotation.x and .z).
export const H = 1 / 240;
const G0 = 9.81, ZERO = [0, 0, 0, 0];

export class Susp {
  // P: ff, fr ride frequency (Hz); z damping ratio; arb anti-roll share; hr, hp roll and pitch arm (m);
  // fw wheel hop (Hz); mu unsprung share of the whole car; travel to the bump stop (m).
  // geo: wb wheelbase, tw half track, nose front weight share, width.
  constructor(P, geo) {
    this.q = new Float64Array(7); this.v = new Float64Array(7); this.out = new Float64Array(7);
    this.gp = new Float64Array(4); this.gn = new Float64Array(4); this.acc = 0; this.force = 0; this.asleep = false;
    this.tune(P, geo);
  }
  tune(P, geo) {
    this.P = P; this.geo = geo;
    const a = geo.wb * (1 - geo.nose), b = geo.wb * geo.nose;
    this.kp2 = a * b; this.kr2 = (.36 * geo.width) ** 2;
    this.x = [geo.tw, -geo.tw, geo.tw, -geo.tw]; this.z = [a, a, -b, -b];
    this.mu = P.mu / 4; this.kt = this.mu * (2 * Math.PI * P.fw) ** 2; this.ct = 2 * .08 * this.mu * 2 * Math.PI * P.fw;
    this.k = []; this.cb = []; this.cr = []; this.W = [];
    for (let i = 0; i < 4; i++) {
      const share = (i < 2 ? geo.nose : 1 - geo.nose) / 2, w = 2 * Math.PI * (i < 2 ? P.ff : P.fr), c = 2 * P.z * share * w;
      this.k.push(share * w * w); this.cb.push(.7 * c); this.cr.push(1.3 * c); this.W.push((share + this.mu) * G0);
    }
    // the bars add this share of the springs' own roll stiffness, split between the axles
    this.bar = [P.arb * this.k[0] / 2, P.arb * this.k[2] / 2];
  }
  // one step of H seconds. ax forward, ay to the left (m/s2); g: ground height under each wheel
  step(ax, ay, g) {
    const q = this.q, v = this.v, P = this.P, x = this.x, z = this.z, h = q[0], th = q[1], ph = q[2];
    const s0 = h - th * z[0] + ph * x[0] - q[3], s1 = h - th * z[1] + ph * x[1] - q[4], s2 = h - th * z[2] + ph * x[2] - q[5], s3 = h - th * z[3] + ph * x[3] - q[6];
    let Fh = 0, Mp = 0, Mr = 0;
    for (let i = 0; i < 4; i++) {
      const s = i === 0 ? s0 : i === 1 ? s1 : i === 2 ? s2 : s3, ds = v[0] - v[1] * z[i] + v[2] * x[i] - v[3 + i];
      let fs = -this.k[i] * s;
      fs -= this.bar[i >> 1] * (i === 0 ? s0 - s1 : i === 1 ? s1 - s0 : i === 2 ? s2 - s3 : s3 - s2);
      const over = Math.abs(s) - P.travel; if (over > 0) fs -= this.k[i] * 6 * over * Math.sign(s);
      // the tyre pushes but never pulls
      const ft = Math.max(-this.W[i], this.kt * (g[i] - q[3 + i]) - this.ct * v[3 + i]), c = ds < 0 ? this.cb[i] : this.cr[i];
      // the damper is solved for the wheel's new speed: a stiff one on a light wheel stays stable
      v[3 + i] = (v[3 + i] + (ft - fs + c * (v[3 + i] + ds)) / this.mu * H) / (1 + c / this.mu * H);
      const f = fs - c * (v[0] - v[1] * z[i] + v[2] * x[i] - v[3 + i]);
      Fh += f; Mp -= f * z[i]; Mr += f * x[i];
    }
    const ah = Fh, ap = (Mp - ax * P.hp) / this.kp2, ar = (Mr + ay * P.hr) / this.kr2;
    this.force = Math.max(Math.abs(ah), Math.abs(ap), Math.abs(ar));
    v[0] += ah * H; v[1] += ap * H; v[2] += ar * H;
    for (let i = 0; i < 7; i++) q[i] += v[i] * H;
  }
  // start at rest on this ground, so a car that comes into range does not drop onto it
  rest(g) {
    const q = this.q, z = this.z; this.v.fill(0);
    const f = (g[0] + g[1]) / 2, r = (g[2] + g[3]) / 2;
    q[1] = (r - f) / (z[0] - z[2]); q[0] = f + q[1] * z[0]; q[2] = (g[0] - g[1] + g[2] - g[3]) / (4 * this.x[0]);
    for (let i = 0; i < 4; i++) { q[3 + i] = g[i]; this.gp[i] = this.gn[i] = g[i]; }
    this.out.set(q); this.acc = 0; this.asleep = true;
  }
  // Advance a whole frame. ground(i, t) gives the height under wheel i at the fraction t of this
  // frame's travel. The result is in out[]: heave, pitch, roll, then the four wheels.
  frame(dt, ax, ay, ground) {
    if (!(dt > 0)) return this.out;
    const g = this.gn;
    if (this.asleep && !ax && !ay) {
      let same = true; for (let i = 0; i < 4; i++) if (Math.abs(ground(i, 1) - this.gp[i]) > 2e-4) same = false;
      if (same) return this.out;
    }
    this.asleep = false; this.acc += Math.min(dt, .1);
    const n = Math.floor(this.acc / H + 1e-6), used = this.acc - Math.min(dt, .1);
    for (let k = 1; k <= n; k++) {
      // where in this frame the step falls, for the ground under a moving car
      const t = Math.min(1, Math.max(0, (k * H - used) / Math.min(dt, .1)));
      for (let i = 0; i < 4; i++) g[i] = ground(i, t);
      this.step(ax, ay, g);
    }
    this.acc = Math.max(0, this.acc - n * H);
    this.out.set(this.q);
    for (let i = 0; i < 4; i++) this.gp[i] = g[i];
    // parked means still: no creeping, no shiver
    if (!ax && !ay) {
      let m = 0; for (let i = 0; i < 7; i++) m = Math.max(m, Math.abs(this.v[i]));
      if (m < .004 && this.force < .04) { let flat = true; for (let i = 0; i < 4; i++) if (Math.abs(this.q[3 + i] - g[i]) > .004) flat = false; if (flat) { this.v.fill(0); this.out.set(this.q); this.acc = 0; this.asleep = true; } }
    }
    return this.out;
  }
  // a shove (a crash, a landing): pitch and roll speed in rad/s, heave in m/s
  kick(heave = 0, pitch = 0, roll = 0) { this.v[0] += heave; this.v[1] += pitch; this.v[2] += roll; this.asleep = false; }
}
export const FLAT = () => 0, STILL = ZERO;
