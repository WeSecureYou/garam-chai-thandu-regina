// One car's four wheels on the ground: picks the class numbers (motiondata.js), applies what has been
// done to the car in the garage, and runs the model (suspension.js) under wherever the car is now.
import { Susp } from './suspension.js';
import { CLASSES } from './motiondata.js';
import { Near } from './wheelground.js';

const OF = { m5: 'gt', m3c: 'gt', m4c: 'gt', rs6: 'gt', gt63: 'gt', x5m: 'gt', urus: 'gt', m3: 'sports', m2c: 'sports', p911: 'sports', huracan: 'sports', c7: 'sports', gtr: 'sports', r8: 'sports', sedan: 'sedan', hatch: 'sedan', ghost: 'sedan', suv: 'suv', police: 'suv', g63: 'suv', pickup: 'truck', tempo: 'van', chakdo: 'van', rickshaw: 'rickshaw', bus: 'bus', citybus: 'bus', truck: 'lorry', plow: 'lorry', f1: 'f1', scooter: 'bike', bike: 'bike' };
export const classOf = id => OF[id] || 'sedan';
// The game's bends are taken far harder than a real driver would, so the body's answer levels off:
// real figures up to there, never enough to lift a body off its wheels (about 3 degrees, rad).
const LEAN_MAX = .05, DIVE_MAX = .044;
const knee = (a, max) => { const x = Math.abs(a), k = .7 * max; return x <= k ? a : Math.sign(a) * (k + (max - k) * Math.tanh((x - k) / (max - k))); };
export const noseOf = (id, s) => s.dr === 1 ? .51 : id === 'p911' ? .41 : id === 'huracan' || id === 'r8' || id === 'f1' ? .43 : id === 'hatch' || id === 'rickshaw' ? .44 : id === 'bus' || id === 'citybus' || id === 'truck' || id === 'lorry' ? .45 : s.dr === 2 || id === 'suv' || id === 'police' || id === 'g63' || id === 'tempo' ? .55 : .59;

export class Ride {
  constructor(id, spec) {
    this.id = id; this.spec = spec;
    const tw = spec.twoWheeler ? .2 : spec.width * .41;
    this.geo = { wb: spec.wheelbase, tw, nose: noseOf(id, spec), width: spec.width };
    this.s = new Susp(CLASSES[classOf(id)], this.geo); this.near = new Near(); this.key = '';
    this.lx = [tw, -tw, tw, -tw]; const a = spec.wheelbase * (1 - this.geo.nose); this.lz = [a, a, a - spec.wheelbase, a - spec.wheelbase];
    // the model's centre of mass, in the car's own length (wheels are drawn about the middle)
    this.mid = spec.wheelbase / 2 - a;
    this.up = [0, 0, 0, 0]; this.body = [0, 0, 0]; this.x = this.z = 1e9; this.yaw = 0;
  }
  // garage work: springs, bars and damper clicks
  setup(kit) {
    const sus = kit?.t?.sus || 0, roll = Math.min(1.4, Math.max(.35, kit?.roll || 1)), clicks = kit?.su?.v?.dmp ?? 5, key = sus + ' ' + roll + ' ' + clicks;
    if (key === this.key) return; this.key = key;
    const P = CLASSES[classOf(this.id)];
    this.s.tune({ ...P, ff: P.ff * (1 + .08 * sus), fr: P.fr * (1 + .08 * sus), hr: P.hr * roll, z: P.z * (.55 + .09 * clicks) }, this.geo);
  }
  // x, z, yaw: where the car is at the end of this frame; ax ahead and ay left, m/s2
  update(G, x, z, yaw, dt, ax, ay) {
    const S = this.s, near = this.near, jump = Math.abs(x - this.x) + Math.abs(z - this.z) > 6 + 130 * dt;
    near.look(G, x, z);
    const x0 = jump ? x : this.x, z0 = jump ? z : this.z, turn = jump ? 0 : Math.atan2(Math.sin(yaw - this.yaw), Math.cos(yaw - this.yaw)), y0 = yaw - turn;
    let at = -1, sn = 0, cs = 1, px = x, pz = z;
    const ground = (i, t) => {
      if (t !== at) { at = t; const y = y0 + turn * t; sn = Math.sin(y); cs = Math.cos(y); px = x0 + (x - x0) * t; pz = z0 + (z - z0) * t; }
      const lx = this.lx[i], lz = this.lz[i] + this.mid;
      return near.height(G, px + lx * cs + lz * sn, pz - lx * sn + lz * cs);
    };
    this.x = x; this.z = z; this.yaw = yaw;
    if (jump) { const g = this.g ||= [0, 0, 0, 0]; for (let i = 0; i < 4; i++) g[i] = ground(i, 1); S.rest(g); }
    // the force at which this car's lean and dive would reach the limit
    const P = S.P, g = this.grad ||= { roll: 0, dive: 0 }; if (g.P !== P) { g.P = P; g.roll = this.gradient(P, 'roll'); g.dive = this.gradient(P, 'dive'); }
    const o = S.frame(dt, knee(ax, DIVE_MAX / g.dive), knee(ay, LEAN_MAX / g.roll), ground), travel = P.travel;
    // where each wheel is drawn: on its own height, but never further from the body than the spring can go
    for (let i = 0; i < 4; i++) {
      const body = o[0] - o[1] * S.z[i] + o[2] * S.x[i], d = o[3 + i] - body;
      this.up[i] = d > travel ? body + travel : d < -travel ? body - travel : o[3 + i];
    }
    // the car is drawn about its own middle, not about its centre of mass
    const b = this.body; b[0] = o[0] + o[1] * this.mid; b[1] = o[1]; b[2] = o[2]; return b;
  }
  // rad of roll or pitch for each m/s2, from a short settle of a copy of this car
  gradient(P, which) {
    const s = new Susp({ ...P, z: .7 }, this.geo), flat = [0, 0, 0, 0];
    for (let i = 0; i < 480; i++) s.step(which === 'dive' ? -2 : 0, which === 'roll' ? 2 : 0, flat);
    return Math.max(1e-4, Math.abs(s.q[which === 'dive' ? 1 : 2]) / 2);
  }
  // for a car that only reports where it is (a friend's): the forces, from how its speed and heading change
  feel(v, yaw, dt) {
    const f = this.felt ||= { v, yaw, ax: 0, ay: 0 }, k = 1 - Math.exp(-dt * 8), cap = (a, m) => a > m ? m : a < -m ? -m : a;
    f.ax += (cap((v - f.v) / dt, 9) - f.ax) * k; f.ay += (cap(Math.atan2(Math.sin(yaw - f.yaw), Math.cos(yaw - f.yaw)) / dt * v, 9) - f.ay) * k; f.v = v; f.yaw = yaw;
    this.ax = Math.abs(f.ax) < .25 ? 0 : f.ax; this.ay = Math.abs(f.ay) < .25 ? 0 : f.ay;
  }
  // next time starts at rest (the car was out of range, in water or in the air)
  forget() { this.x = this.z = 1e9; }
}
