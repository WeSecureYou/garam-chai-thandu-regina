// Cars, traffic, pedestrians and police.
import { cellKey } from './streetgrid.js';
import { LEAN } from './lean.js'; import { LITE } from './power.js';
import * as THREE from 'three';
import { VEHICLES, createVehicle } from './vehicles.js';
import { createCharacter, randomPedLook } from './characters.js';
import { SZ } from './season.js';
import { sampleEdge, insideBend, hash, pip, TILE } from './world.js';
import { knock, tumble } from './ragdoll.js';
import { limpOf } from './limp.js';
import { Ride } from './ride.js';
import { Walkers } from './walkers.js';
export const rnd = (a = 1, b = 0) => b + Math.random() * (a - b), pick = a => a[Math.floor(Math.random() * a.length)], clamp = (x, a, b) => x < a ? a : x > b ? b : x;
export const angd = (a, b) => { let d = (b - a) % 6.283185; if (d > Math.PI) d -= 6.283185; if (d < -Math.PI) d += 6.283185; return d; };
export const COLORS = ['#e8e6e0', '#b8bcc0', '#7c1f28', '#22456b', '#2b2e33', '#c8a24a', '#50705c', '#d9682c', '#f3f1ea', '#8b8f95'];
const FEW = [COLORS[0], COLORS[2], COLORS[3], COLORS[4]];
let uid = 1;
// Two cars are boxes, shorter by whatever is crushed. Where they overlap: how deep, which way is out (from a to b), the
// point they touch at and how wide the touch is.
const frame = c => { const sn = Math.sin(c.yaw), cs = Math.cos(c.yaw), q = c.v?.squash, L = c.spec.length / 2, W = c.spec.width * .48, u = q ? (q[1] - q[0]) / 2 : 0, v = q ? (q[3] - q[2]) / 2 : 0; return { x: c.x + sn * u + cs * v, z: c.z + cs * u - sn * v, f: [sn, cs], r: [cs, -sn], hl: L - (q ? (q[0] + q[1]) / 2 : 0), hw: W - (q ? (q[2] + q[3]) / 2 : 0) }; };
export function box(a, b) {
  const A = frame(a), B = frame(b), dx = B.x - A.x, dz = B.z - A.z; let o = 1e9, nx = 0, nz = 0;
  for (const [x, z] of [A.f, A.r, B.f, B.r]) { const half = q => q.hl * Math.abs(q.f[0] * x + q.f[1] * z) + q.hw * Math.abs(q.r[0] * x + q.r[1] * z), d = dx * x + dz * z, over = half(A) + half(B) - Math.abs(d); if (over <= 0) return null; if (over < o) { o = over; const s = d < 0 ? -1 : 1; nx = x * s; nz = z * s; } }
  let px = 0, pz = 0, n = 0, lo = 1e9, hi = -1e9; for (const [P, Q] of [[A, B], [B, A]]) for (const i of [-1, 1]) for (const j of [-1, 1]) { const x = P.x + P.f[0] * P.hl * i + P.r[0] * P.hw * j, z = P.z + P.f[1] * P.hl * i + P.r[1] * P.hw * j, X = x - Q.x, Z = z - Q.z; if (Math.abs(X * Q.f[0] + Z * Q.f[1]) < Q.hl + .03 && Math.abs(X * Q.r[0] + Z * Q.r[1]) < Q.hw + .03) { px += x; pz += z; n++; const t = z * nx - x * nz; lo = Math.min(lo, t); hi = Math.max(hi, t); } }
  return { o, nx, nz, x: n ? px / n : (A.x + B.x) / 2, z: n ? pz / n : (A.z + B.z) / 2, w: n > 1 ? Math.max(.36, (hi - lo) / 2) : .4 };
}
// The blow at that point (b left out: a wall). It stops the two surfaces closing, keeps a little bounce, drags along the
// panels, and is felt by each body as a shove and a spin by where it landed. Returns the impulse, kg m/s.
export function impulse(a, b, nx, nz, px, pz, mu = .45) {
  const I = c => c.inertia ?? c.spec.mass * (c.spec.length ** 2 + c.spec.width ** 2) / 12, ia = I(a), ib = b ? I(b) : 1, rax = px - a.x, raz = pz - a.z, rbx = b ? px - b.x : 0, rbz = b ? pz - b.z : 0, cross = (rx, rz, x, z) => rz * x - rx * z;
  const vx = (b ? b.vx + b.yr * rbz : 0) - a.vx - a.yr * raz, vz = (b ? b.vz - b.yr * rbx : 0) - a.vz + a.yr * rax, vn = vx * nx + vz * nz; if (vn >= 0) return 0;
  const give = (x, z) => 1 / a.spec.mass + cross(rax, raz, x, z) ** 2 / ia + (b ? 1 / b.spec.mass + cross(rbx, rbz, x, z) ** 2 / ib : 0);
  const j = -(1 + (vn < -4 ? Math.max(.05, .55 / -vn) : .25)) * vn / give(nx, nz), tx = -nz, tz = nx, jt = clamp(-(vx * tx + vz * tz) / give(tx, tz), -mu * j, mu * j), X = nx * j + tx * jt, Z = nz * j + tz * jt;
  a.vx -= X / a.spec.mass; a.vz -= Z / a.spec.mass; a.yr -= cross(rax, raz, X, Z) / ia;
  if (b) { b.vx += X / b.spec.mass; b.vz += Z / b.spec.mass; b.yr += cross(rbx, rbz, X, Z) / ib; }
  return Math.hypot(X, Z);
}
export class Car {
  constructor(id, x, z, yaw, mode, G, look) {
    this.G = G; this.uid = uid++; this.id = id; this.spec = VEHICLES[id]; const pool = G.pool[id]; if (!look && pool?.length) this.v = pool.pop(); else { const col = look ? undefined : id === 'police' || id === 'citybus' || id === 'rickshaw' ? undefined : pick(LEAN ? FEW : COLORS); this.v = createVehicle(id, look || { color: col, seed: Math.floor(rnd(1e6)), quick: G.live }); this.v.col = COLORS.indexOf(look ? look.color : this.v.color ?? col); } this.v.spin(0); this.v.setDamage(0);
    this.x = x; this.z = z; this.yaw = yaw; this.vx = this.vz = 0; this.yr = 0; this.steer = 0; this.mode = mode; this.dmg = 0; this.lean = 0; this.pitch = 0; this.y = 0; this.honkT = rnd(14, 3); this.blocked = 0; this.t = 0; this.crashT = 0; this.driver = null; const BR = { scooter: [.3, 1.02, .387], bike: [.335, 1.048, .314] }[this.id]; if (BR) this.v.group.userData.bars = [...BR, this.spec.driver.z]; this.acc = 0; this.ds = this.burn = this.slip = 0; this.lat = this.latV = this.latT = 0; this.bp = this.bpv = this.bl = this.blv = 0;
    const w = this.spec.width / 2, n = Math.max(1, Math.ceil(this.spec.length / this.spec.width)); this.r = w; this.cs = []; for (let i = 0; i < n; i++) this.cs.push(n === 1 ? 0 : -this.spec.length / 2 + w + (this.spec.length - 2 * w) * i / (n - 1)); this.rad = this.spec.length / 2 + .3;
    G.scene.add(this.v.group); this.sync(0);
  }
  get speed() { return this.vx * Math.sin(this.yaw) + this.vz * Math.cos(this.yaw); }
  get inertia() { return this.spec.mass * (this.spec.length ** 2 + this.spec.width ** 2) / 12; }
  get hurt() { return this.v.hurt; }
  addDriver(who, seed) { if (this.driver) return; const c = this.G.takeChar(who, seed); this.driver = c; const d = this.spec.driver; c.group.position.set(d.x, d.y, d.z); c.group.rotation.set(0, 0, 0); this.v.group.add(c.group); c.update(.05, { speed: 0, state: this.spec.twoWheeler || this.id === 'chakdo' ? 'ride' : 'drive', talking: false }); return c; }
  dropDriver() { if (!this.driver) return; this.v.group.remove(this.driver.group); this.G.giveChar(this.driver); this.driver = null; }
  // Realistic-but-forgiving road model: power curve with a grip-limited launch, brakes that ease over the last
  // metre, grip-limited cornering with a speed-limited steering lock, slide on handbrake or (sports cars) excess
  // throttle. Engine power is independent of the traction limit, including on modified cars.
  drive(dt, th, st, hb, boost = 1) {
    if (!(dt > 0)) return;
    const s = this.spec, G = this.G, surf = G.surface(this.x, this.z), kit = this.kit, sk = surf.k || '', g0 = 9.81;
    const sn = Math.sin(this.yaw), cs = Math.cos(this.yaw), l0 = this.vx * cs - this.vz * sn;
    let f = this.vx * sn + this.vz * cs; const v = Math.abs(f);
    const own = this === G.player?.car ? G.dial?.car || 1 : 1, b = Math.max(1, boost / own);
    const su = kit?.su, mode = su?.mode;
    const pm = clamp((kit?.power || 1) * b, .6, 2.4);
    const tm = (kit?.top || 1) * (1 + Math.min(.03, (b - 1) * .1));
    const L = this.L = su ? su.live(this, dt, th, st, hb, v, surf, kit) : null;
    if (L && f >= -.4) th = L.throttle;
    // trouble from the server owner (src/trouble.js): a dead engine or empty tank only rolls and brakes; a flat pulls and crawls
    const ail = this.mode === 'player' && G.life?.s.ail?.car === this.id ? G.life.s.ail : null;
    if (ail) { if ((ail.broke || ail.dry) && (th > 0 && f > -.3 || th < 0 && f < .3)) th = 0; if (ail.flat && v > .5) { st = clamp(st + .3, -1, 1); if (v > 8) { if (th * f > 0) th = 0; const k = Math.exp(-dt * .6); this.vx *= k; this.vz *= k; } } }
    const cg = kit?.grip || 1, kb = kit?.brake || 1, rk = clamp(kit?.roll || 1, .35, 1.4);
    const snowy = kit?.t?.tyr === 1 && (sk === 'snow' || sk === 'ice') ? 1 : 0; // winter compound really bites here
    const H = this.v.hurt; if (H) { st = clamp(st + H.pull * clamp(v / 6, 0, 1), -1, 1); }
    if (this.dead) th = f > .4 ? Math.min(th, 0) : 0; // a dead engine only rolls and brakes
    if (this.knock > 0 && !s.twoWheeler) { this.slide(dt, th, st, hb, surf, kit); return; }
    const top = Math.max(4, s.topSpeed * surf.speed * tm * own * (1 - .4 * (H?.eng || 0))), pw = (s.pw ?? s.accel * 9) * own * own * (1 - .6 * (H?.eng || 0)), tl = s.tl ?? .85, brk = s.brk ?? .95;
    // grip on offer (dry road, stock = s.grip in g); surface, weather and tyres scale it
    const cover = G.sky.w.cover || 0, rain = G.sky.w.rain || 0, mu = s.grip * surf.grip * cg * (1 + .1 * snowy) * (1 - cover * .24) * (1 - rain * .2), hold = mu * g0 * (L ? L.gl : 1), aT = L ? Math.min(L.cap, mu * g0 * tl * L.tr) * own : hold * tl * own;
    // steering: full lock asks for what the tyres can hold at this speed; eased in slowly when fast, snaps back quickly
    const wb = s.wheelbase;
    // real tyres make fast bends very wide, which feels stiff on keys and a thumb pad: cornering gets extra bite with speed (braking and launch do not)
    const aid = 1 + (s.twoWheeler ? .3 : wb > 3.5 ? .25 : .7) * clamp((v - 11) / 24, 0, 1);
    const sf = s.sf ?? 1, lock = Math.min(wb > 3.5 ? .68 : .62, Math.atan(wb * hold * aid * sf / Math.max(4, v * v))), want = clamp(st, -1, 1) * lock;
    const quick = Math.abs(want) < Math.abs(this.steer) || want * this.steer < 0;
    this.steer += (want - this.steer) * (1 - Math.exp(-dt * (quick ? 13 : 10 * (L?.steering || 1) / (1 + v * v / 2600))));
    // throttle power fades as it nears top speed; launch is capped by what the tyres can put down
    let a = 0, driveA = 0, brakeOn = false; const f0 = f;
    if (th > 0) {
      if (f < -.4) { a = hold * .95; brakeOn = true; }
      else { const q = Math.min(1, v / top); driveA = pw * pm * (L ? L.p : 1) * th / Math.max(v, 2.5) * Math.max(0, 1 - q * q * q * q); a = Math.min(aT * (L ? Math.sqrt(th) : 1), driveA); }
    } else if (th < 0) {
      if (f > 0) {
        brakeOn = true; this.revT = f > 1.2 ? .07 : 0;
        const surfB = sk === 'snow' ? .4545 : sk === 'ice' ? .17 : sk === 'water' ? .3 : sk === 'grass' ? .62 : 1;
        a = -brk * g0 * Math.min(1.15, kb * (.55 + .45 * cg)) * surfB * (1 + .25 * snowy) * (1 - rain * .2) * (1 - cover * .26) * (-th) * (.35 + .65 * Math.min(1, v / 2.5)) * (L ? L.br : 1);
      } else if ((this.revT = (this.revT || 0) - dt) < 0) a = -Math.min(aT * .85, s.accel * .8 * (-th) * Math.max(0, 1 - v / 9));
    }
    if (hb) a -= Math.sign(f) * Math.min(hold * .85, v * 5);
    // hard on the brakes where the tyres cannot take it all: the ABS lets go and grabs, many times a second
    this.abs = brakeOn && !hb && !s.twoWheeler && th < -.6 && v > 3.5 && (sk === 'snow' || sk === 'ice' || rain > .3 || cover > .2 || v > 17);
    // off the throttle the weight goes forward and the nose tucks into the bend
    const lifting = this.mode === 'player' && th === 0 && !hb && f > 0 ? clamp((v - 8) / 14, 0, 1) : 0; this.lift = (this.lift || 0) + (lifting - (this.lift || 0)) * (1 - Math.exp(-dt * 4));
    let f1 = f + a * dt;
    if (th < 0 ? f > 0 && f1 < 0 : th > 0 && f < -.4 && f1 > 0) f1 = 0;
    if (th || v < .3) this.shock = 0;
    if (th === 0) { const roll = (this.shock ? hold * .45 : 0) * dt + ((s.eb ?? .6) * Math.min(1, v / 2.5) + .3 + v * .012 + surf.drag * 2.2) * dt; f1 = Math.abs(f1) <= roll ? 0 : f1 - Math.sign(f1) * roll; }
    else if (th > 0) f1 -= f1 * surf.drag * .4 * dt;
    if (Math.abs(f1) > top) f1 -= Math.sign(f1) * (Math.abs(f1) - top) * 1.5 * dt;
    const aReal = clamp((f1 - f0) / dt, -16, 16); f = f1;
    // driven tyres: handbrake, or more power than they can take while already cornering, lets the tail step out (sports cars only)
    const hbK = hb ? clamp((v - 2.5) / 4, 0, 1) : 0, sport = s.dr || 0; let over = 0;
    if (sport && th > 0 && f > 1) {
      const env = clamp((1 - surf.grip) / .28 + rain * .8 * (surf.grip > .95 ? 1 : 0) + surf.drag * 1.2, 0, 1);
      over = clamp((driveA / Math.max(aT, .01) - .3) / .5, 0, 1) * clamp((Math.abs(this.steer) / lock - .15) / .5, 0, 1) * (.3 + .7 * env) * (sport === 1 ? 1 : .72);
      if (L) over = clamp(over * mode.slip * (1 + L.bal * 1.2), 0, 1);
    }
    if (!s.twoWheeler && this.skidding(dt, th, st, hb, { v, hold, aT, driveA, sport, wb, top })) return;
    const slide = clamp(Math.max(hbK, over), 0, 1);
    // yaw follows the steering through the bicycle model, lagged; understeer slip trims the request so heavy cars push gently
    const tb = brakeOn && th < 0 && f > 2 && !hb ? clamp(-th, 0, 1) * clamp(f / 8, 0, 1) : 0;
    let yrT = f / wb * Math.tan(this.steer) * (1 + .42 * hbK + .34 * over + .05 * tb + .09 * this.lift); if (l0 * yrT < 0) yrT += .35 * l0 / Math.max(6, v);
    if (L) { const lim = hold * aid * (1 - .12 * Math.abs(L.bal)) / Math.max(1, Math.abs(f)), turn = f / wb * Math.tan(this.steer), k = L.yaw * (1 + L.bal * (L.bal < 0 ? .3 : .24)); yrT += clamp(turn * k, -lim, lim) - turn; } // a setup changes how eagerly it turns, never how much the tyres hold
    this.yr += (yrT - this.yr) * (1 - Math.exp(-dt * (s.twoWheeler ? 12 : wb > 4 ? 8 : 11) * (1 - .55 * slide))); this.yaw += this.yr * dt;
    // the body has turned; the tyres now pull the velocity round to match, up to the grip left on the driven axle
    const gx = sn * f + cs * l0, gz = cs * f - sn * l0, s2 = Math.sin(this.yaw), c2 = Math.cos(this.yaw); let f2 = gx * s2 + gz * c2, l2 = gx * c2 - gz * s2;
    const cap = hold * aid * (1 + .09 * tb + .07 * this.lift) * (1 - .5 * hbK) * (1 - .4 * over) * (L && L.bal > 0 ? 1 - .18 * L.bal : 1), pull = Math.min(Math.abs(l2) * (1 - Math.exp(-dt * (14 - 8 * slide))), Math.max(0, cap) * dt), l3 = l2 - Math.sign(l2) * pull, keep = Math.sqrt(Math.max(0, f2 * f2 + (l2 * l2 - l3 * l3) * .8));
    f2 = f2 < 0 ? -keep : keep; if (!f && Math.abs(f2) < .3) f2 = 0; l2 = l3;
    this.vx = s2 * f2 + c2 * l2; this.vz = c2 * f2 - s2 * l2; this.slip = Math.abs(l2); this.fwd = f2;
    this.x += this.vx * dt; this.z += this.vz * dt; this.collide(dt);
    const lateral = clamp(this.yr * f2, -hold * aid, hold * aid); if (hb) this.abs = false;
    if (s.twoWheeler) {
      this.lean += (clamp(-Math.atan2(lateral, g0) * rk, -.6, .6) - this.lean) * (1 - Math.exp(-8.5 * dt));
      this.load(aReal, 0);
    } else {
      this.load(aReal, lateral);
    }
    // Surplus torque spins the driven axle until road speed catches up.
    const demand = !hb && !s.twoWheeler && th > .5 && f0 >= 0 ? clamp(driveA / Math.max(.1, aT) - 1, 0, 2) : 0;
    const excess = demand * (sport ? 4.6 : 2) * clamp(1 - v / 10, 0, 1);
    this.wheelspin = (this.wheelspin || 0) + (excess - (this.wheelspin || 0)) * (1 - Math.exp(-dt * 12));
    const rear = L?.rear ?? this.dk?.rear ?? 1, spin = hb || brakeOn ? 0 : this.wheelspin;
    this.slip = Math.max(this.slip, spin * .55);
    this.brake = brakeOn || hb;
    this.v.spin((f2 + spin * (1 - rear)) * dt, dt, hb ? 0 : (f2 + spin * rear) * dt);
  }
  // After a blow the car is a body sliding on four tyres: it keeps the spin it was given and only the rubber takes it back.
  slide(dt, th, st, hb, surf, kit) {
    const s = this.spec, G = this.G, a = s.wheelbase / 2, k2 = (s.length ** 2 + s.width ** 2) / 12, mu = 9.81 * s.grip * surf.grip * (kit?.grip || 1) * (1 - (G.sky.w.cover || 0) * .24) * (1 - (G.sky.w.rain || 0) * .2), q = this.v.squash, rub = .6 + (q ? mu * .55 * Math.min(1, Math.max(q[0], q[1]) * 1.6) : 0); // crushed metal rubs on the wheels
    const stop = this.shock && !th ? Math.max(rub, mu * .45) : rub;
    this.knock -= dt; this.ds = this.burn = 0; if (th) this.shock = 0; this.steer += (clamp(st, -1, 1) * .5 - this.steer) * (1 - Math.exp(-dt * 8));
    const n = Math.max(1, Math.ceil(dt / .006)), h = dt / n, d = this.steer, cd = Math.cos(d), sd = Math.sin(d); let y = this.yaw, r = this.yr, sn = Math.sin(y), cs = Math.cos(y), f = this.vx * sn + this.vz * cs, l = this.vx * cs - this.vz * sn, ax = 0, ay = 0;
    for (let i = 0; i < n; i++) {
      const F = -clamp(((l + a * r) * cd - f * sd) * 7, -mu * .5, mu * .5), R = -clamp((l - a * r) * 7, -mu * (hb ? .28 : .5), mu * (hb ? .28 : .5));
      const X = hb ? -clamp(f * 6, -mu * .45, mu * .45) : th > 0 && f > -1 ? th * 2.2 : th ? -clamp(f * 6, -mu * .7, mu * .7) * Math.abs(th) : -clamp(f * 4, -stop, stop);
      ax = X - F * sd; ay = F * cd + R; f += (ax + l * r) * h; l += (ay - f * r) * h; r += a * (F * cd - R) / k2 * h; r *= 1 - h * .25; y += r * h;
      sn = Math.sin(y); cs = Math.cos(y); this.x += (sn * f + cs * l) * h; this.z += (cs * f - sn * l) * h;
    }
    if (Math.abs(f) < .15 && Math.abs(l) < .15 && Math.abs(r) < .1) f = l = r = 0;
    // caught, or come to rest: back to ordinary driving
    if (this.knock <= 0 && (Math.abs(l) < 1.2 && Math.abs(r) < .7 || this.knock < -2)) this.knock = 0; else if (this.knock <= 0) this.knock = 1e-3 + Math.max(-2, this.knock);
    this.yaw = y; this.yr = r; this.vx = sn * f + cs * l; this.vz = cs * f - sn * l; this.fwd = f; this.slip = Math.abs(l); this.collide(dt);
    this.load(ax, ay); this.brake = hb || th < 0; this.v.spin(f * dt, dt, hb ? 0 : f * dt);
  }
  // Drifts, burnouts and donuts. Returns true while the tyres are the ones deciding where the car goes.
  // ds is the angle between the nose and the way the car really travels: a tug on the handbrake in a bend starts it, the
  // throttle keeps it, steering in deepens it, steering out straightens it or flicks the car over to the other side.
  skidding(dt, th, st, hb, { v, hold, aT, driveA, sport, wb, top }) {
    const V0 = Math.hypot(this.vx, this.vz), fwd = this.speed; this.burn = 0;
    if (hb && th > .55 && V0 < 7.5 && !this.ds) { // rear wheels spinning on the spot; with the wheel turned the tail swings round the nose
      const k = this.spinUp = Math.min(1, (this.spinUp || 0) + dt * 1.8);
      const pivot = wb * .46, rate = st * Math.min(2.45, Math.sqrt(hold * .82 / pivot)) * k;
      this.yr += (rate - this.yr) * (1 - Math.exp(-dt * 5));
      // Integrate around the planted front axle. The chord closes exactly
      // after a revolution, even at low frame rates or as lock changes.
      const old = this.yaw;
      this.yaw += this.yr * dt;
      const dx = pivot * (Math.sin(old) - Math.sin(this.yaw));
      const dz = pivot * (Math.cos(old) - Math.cos(this.yaw));
      this.x += dx; this.z += dz; this.vx = dx / dt; this.vz = dz / dt;
      this.burn = k; this.slip = 6 * k; this.fwd = this.speed; this.collide(dt);
      this.load(3 * k, this.yr * Math.abs(this.yr) * pivot * .45);
      this.brake = false; this.v.spin(0, dt, 18 * k * dt); return true;
    }
    this.spinUp = 0; this.abs = false; const s = this.spec, g = 9.81, heavy = wb > 3.9;
    // what kind of car it is: share of the engine at the rear wheels, how far it can be held sideways, how tall and nose-heavy it is
    const D = this.dk ||= (() => { const rear = s.dr === 1 ? 1 : s.dr === 2 ? .84 : { suv: .5, police: .55, sedan: 0, g63: .55 }[this.id] ?? 1; return { rear, nose: s.dr === 1 ? .51 : this.id === 'p911' ? .41 : this.id === 'huracan' ? .43 : this.id === 'hatch' || this.id === 'rickshaw' ? .44 : rear ? .54 : .6, h: clamp(s.height * .37, .42, 1.25), max: heavy ? .2 : this.id === 'rickshaw' || this.id === 'chakdo' ? .3 : s.dr === 1 ? .8 : s.dr === 2 ? .68 : rear === 1 ? .55 : rear ? .48 : .42, lock: s.dr ? .7 : heavy ? .5 : .58 }; })();
    if (!this.ds) { // a tug on the handbrake in a bend breaks the back loose
      if (!hb || fwd < 6.5 || Math.abs(st) < .22 || th < 0) return false; this.ds = Math.sign(st) * .01; this.dsT = 0; this.w0 = this.steer;
    }
    if (V0 < 3.4 || fwd < .8) { this.ds = 0; return false; }
    this.dsT += dt; const a = wb * (1 - D.nose), b = wb * D.nose, mu = hold * (1 + .3 * clamp((V0 - 11) / 24, 0, 1)), I = a * b * (heavy ? 1.2 : 1.02), n = Math.max(1, Math.ceil(dt / .005)), h = dt / n, tyre = (x, B) => Math.sin(1.42 * Math.atan(B * x));
    let sn = Math.sin(this.yaw), cs = Math.cos(this.yaw), f = this.vx * sn + this.vz * cs, l = this.vx * cs - this.vz * sn, r = clamp(this.yr, -2.6, 2.6), y = this.yaw, d = this.w0 ?? this.steer, ax = this.axS || 0, ay = 0, spin = 0, rs = 0;
    // setup: balance shifts grip between the axles, a locked diff holds a slide on power and steadies the car off it
    const L = this.L, kf = L ? 1 + .05 * L.bal : 1, kr = L ? 1 - .14 * L.bal : 1, rear = L?.rear ?? D.rear, hold_ = L ? 1 + .12 * L.lock : 1, damp = L && th <= 0 ? .35 + .5 * Math.max(0, L.lift) : .35;
    // the faster it goes the smaller the angle a driver can hold: big and lazy at town speed, a few degrees on the highway
    const go = th > .1 || hb, V = Math.max(4, V0), room = D.max * hold_ * (L ? .82 + .22 * this.kit.su.mode.slip : 1) * clamp(1.12 - (V - 9) / 44, .3, 1.05) * (.72 + .28 * clamp(mu / 9, .6, 1.2)), aim = go && th > -.2 ? st * room : 0, grab = hb ? clamp(1.1 - V / 75, .55, 1) : 0;
    for (let i = 0; i < n; i++) {
      const ds = -Math.atan2(l, Math.max(f, .5)), nr = clamp(D.nose < 1 ? (a / wb) + ax * D.h / (g * wb) : .5, .22, .78), nf = 1 - nr, Nr = mu * nr * kr, Nf = mu * nf * kf; // weight moves back on the gas and forward off it
      // hands: the wheel follows the slide by itself (opposite lock), then works towards the angle asked for
      const cr = Math.atan2(l + a * r, Math.max(f, 1.5)), path = ay / V, over = clamp((Math.abs(ds) - room) / .2, 0, 1), help = clamp(.95 * (aim - ds) - .3 * (r - path) + .05 * st, -.24 - .1 * over, .24 + .1 * over); d += (clamp(cr + help, -D.lock, D.lock) - d) * (1 - Math.exp(-h * 16));
      const sf = cr - d, sr = Math.atan2(l - b * r, Math.max(f, 1.5));
      // rear tyres share one grip budget between pushing and holding the line, so throttle opens the slide and lifting closes it
      const dem = hb ? 0 : th > 0 ? driveA * th * (1 - .55 * over) : th < 0 ? -.62 * mu : -(s.eb ?? .6), wr = dem * (dem > 0 ? rear : .4), wf = dem - wr, u = clamp(wr / Nr, -1.6, 1.6), U = Math.min(1, Math.abs(u)); spin = Math.max(0, u - .8);
      let Xr = Math.sign(u) * U * Nr * (.88 - .1 * Math.min(1, spin)), Yr = -Nr * tyre(sr, 9.5) * Math.sqrt(1 - Math.pow(.88 * U, 2));
      // a good driver feeds in just enough wheelspin to stay at the angle asked for; harder to do the faster it goes
      if (!hb && th > .3 && aim * ds > 0) Yr *= 1 - .5 * th * rear * (heavy ? 0 : 1) * clamp((Math.abs(aim) - Math.abs(ds)) / (.45 * Math.abs(aim) + .02), 0, 1) * clamp(1.25 - V / 60, .35, 1);
      if (grab) { Xr = Xr * (1 - grab) - grab * .84 * Nr * Math.cos(sr); Yr = Yr * (1 - grab) - grab * .84 * Nr * Math.sin(sr); }
      const Xf = clamp(wf, -.8 * Nf, .7 * Nf), Yf = -Nf * tyre(sf, 8.5) * Math.sqrt(1 - Math.pow(Math.min(.8, Math.abs(Xf) / Nf), 2)), cd = Math.cos(d), sd = Math.sin(d);
      const X = Xr + Xf * cd - Yf * sd - .012 * g - .0006 * V * f, Y = Yr + Yf * cd + Xf * sd, M = a * (Yf * cd + Xf * sd) - b * Yr;
      f += (X + l * r) * h; l += (Y - f * r) * h; r += (M / I - r * damp) * h; if ((r - path) * ds > 0) r -= (r - path) * over * Math.min(.5, h * 9); y += r * h; ax += (X - ax) * (1 - Math.exp(-h * 9)); ay = Y; this.x += (Math.sin(y) * f + Math.cos(y) * l) * h; this.z += (Math.cos(y) * f - Math.sin(y) * l) * h; rs = l - b * r;
    }
    f = Math.min(f, top); sn = Math.sin(y); cs = Math.cos(y); this.yaw = y; this.yr = r; this.steer = this.w0 = d; this.axS = ax; this.vx = sn * f + cs * l; this.vz = cs * f - sn * l; this.fwd = f; const ds = -Math.atan2(l, Math.max(f, .5));
    this.slip = Math.max(Math.abs(rs), spin * 3); this.ds = ds || 1e-4;
    const hx = this.vx, hz = this.vz; this.collide(dt); const bump = Math.hypot(this.vx - hx, this.vz - hz) > 3;
    // the tyres have caught again: hand back to normal driving
    this.calm = !hb && Math.abs(ds) < .075 && Math.abs(r - f / wb * Math.tan(d)) < .5 && (Math.abs(st) < .3 || Math.abs(ds) < .045) ? (this.calm || 0) + dt : 0; if (bump || this.calm > .16) { this.ds = this.calm = this.axS = 0; this.w0 = undefined; }
    // the body only rolls as much as this car's springs allow for the cornering force that is really there
    this.load(ax, ay); this.brake = !!hb || th < 0; this.v.spin(f * dt, dt, hb ? 0 : (f + spin * 9) * dt); return true;
  }
  collide() {
    const W = this.G.walls, sn = Math.sin(this.yaw), cs = Math.cos(this.yaw), S = this.v?.squash, m = this.cs.length - 1;
    for (let k = 0; k <= m; k++) for (const post of [0, 1]) {
      const o = this.cs[k] - (S && m ? k === m ? S[post ? 4 : 0] : k === 0 ? -S[post ? 5 : 1] : 0 : 0), p = { x: this.x + sn * o, z: this.z + cs * o }, ox = p.x, oz = p.z, n = post ? this.G.hitPost(p, this.r) : W.push(p, this.r); if (!n) continue; this.x += p.x - ox; this.z += p.z - oz;
      const vn = this.vx * n.x + this.vz * n.z; if (vn >= 0) continue; const px = p.x - n.x * this.r, pz = p.z - n.z * this.r;
      if (vn < -6) {
        // the nose is flat, not round like the circle that finds the post: up to half a metre off the middle the engine takes the whole speed
        const side = Math.abs((px - this.x + p.x - ox) * cs - (pz - this.z + p.z - oz) * sn) / this.spec.width * 2, ahead = this.vx * sn + this.vz * cs, engine = post && k === m ? Math.max(-vn, ahead * clamp((.85 - side) / .3, 0, 1)) : -vn;
        impulse(this, null, -n.x, -n.z, px, pz, .35); const d = this.hit(-vn, px, pz, n.x, n.z, post ? .16 : Math.abs(n.x * sn + n.z * cs) > .82 ? this.spec.width / 2 : .45, engine); this.x -= n.x * d; this.z -= n.z * d; }
      else { const b = 1.15; this.vx -= n.x * vn * b; this.vz -= n.z * vn * b; const tx = -n.z, tz = n.x, vt = this.vx * tx + this.vz * tz, mu = Math.min(.14, .025 + -vn * .014); this.vx -= tx * vt * mu; this.vz -= tz * vt * mu; this.yr += clamp((cs * n.x - sn * n.z) * o * -vn * .05, -1.6, 1.6); this.hit(-vn, px, pz, n.x, n.z); }
    }
  }
  // the body rocks on its springs away from the blow, bits fall off, and the metal stays bent
  // v is the speed at which hitting a solid wall would have done the same (engine: the same for the engine alone), w half the width of the contact. Returns the metres crushed
  hit(v, x = this.x, z = this.z, nx = 0, nz = 0, w = .4, engine = v) {
    if (v < 1.2) return 0; const G = this.G, sn = Math.sin(this.yaw), cs = Math.cos(this.yaw), soft = clamp(9 / Math.sqrt(this.spec.mass || 1200) * 4, .5, 1.6), k = Math.min(v, 14) * .055 * soft; this.bpv += (nx * sn + nz * cs) * -k; this.blv += (nx * cs - nz * sn) * k; if (v < 2.5) return 0;
    if (v >= 3.5) this.shock = 1; // whoever is at the wheel stands on the brake until it is over or a pedal is pressed
    if (v >= 4.5 && !this.spec.twoWheeler) this.knock = Math.max(this.knock > 0 ? this.knock : 0, clamp(v * .13, .5, 2.2));
    let d = 0; if (nx || nz) { this.wound(v, x, z, engine); const X = x - this.x, Z = z - this.z; d = this.v.dent?.(X * cs - Z * sn, X * sn + Z * cs, nx * cs - nz * sn, nx * sn + nz * cs, v, w) || 0; }
    this.dmg = v < 7 ? Math.max(this.dmg, Math.min(.3, this.dmg + v * v * 6e-4)) : clamp(this.dmg + v * v * .0011, 0, 1); // energy: 30 km/h 8 %, 60 km/h 30 %, 100 km/h 85 %; knocks alone never wreck a car
    if (this.hurt?.eng >= 1 && !G.race?.on && this.mode !== 'race') this.dmg = 1;
    if (G.time - this.crashT > .25) { this.crashT = G.time; G.sfx('crash', this, clamp(v / 14, .2, 1)); G.wreck.crash(x, .55, z, v, nx, nz, this.vx, this.vz); if (this.mode === 'player') { G.jolt(v, nx, nz); G.onCrash?.(v); } } this.v.setDamage(this.dmg); return d;
  }
  // what a hard blow does that stays: by where on the car it landed. A repair (setDamage(0)) takes it all away.
  wound(v, x, z, engine = v) {
    if (v < 8.5) return; const sn = Math.sin(this.yaw), cs = Math.cos(this.yaw), X = x - this.x, Z = z - this.z, along = X * sn + Z * cs, side = X * cs - Z * sn, sp = this.spec, H = this.v.hurt ||= { eng: 0, pull: 0, lamps: 0, glass: 0, bonnet: 0, wheel: [0, 0, 0, 0] };
    if (along > sp.length * .24) { if (v > 9.2) H.lamps |= v > 17 ? 5 : side < 0 ? 4 : 1; if (engine > 12.5) H.eng = Math.min(this.G.race?.on ? .4 : 1, Math.max(H.eng, .12) + (engine - 12.5) ** 2 * .0045); if (v > 10) H.bonnet = Math.min(1, H.bonnet + (v - 10) * .07); } else if (along < -sp.length * .24 && v > 9.2) H.lamps |= v > 17 ? 10 : side < 0 ? 8 : 2;
    { const end = Math.abs(along) / sp.length > Math.abs(side) / sp.width; if (v > (end ? along > 0 ? 20 : 17 : 13)) H.glass |= end ? along > 0 ? 1 : 2 : side > 0 ? 4 : 8; } // a windscreen holds in most hits
    if (!sp.twoWheeler && Math.abs(Math.abs(along) - sp.wheelbase / 2) < .95 && Math.abs(side) > sp.width * .2) { const i = (along < 0 ? 2 : 0) + (side < 0 ? 1 : 0); const u = v - 13; if (u > 0) { H.wheel[i] = Math.min(.2, H.wheel[i] + u * .013); H.pull = clamp(H.pull + (side > 0 ? 1 : -1) * u * .01 * (i < 2 ? 1 : .5), -.12, .12); } }
    this._sy = null; this.v.mark = null;
  }
  // what the tyres are doing to the body this frame (m/s2, ahead and to the left); sync() spends it
  load(ax, ay) { this.gx = this.ax = clamp(ax, -14, 14); this.gy = this.ay = clamp(ay, -16, 16); }
  // the four wheels, only for cars near enough to see them move
  wheels(dt) {
    const far = this.mode !== 'player' && (this.dist || 0) > (LITE || LEAN ? 30 : 60), air = this.hopHeight > .05, off = far || air || this.wet || !this.G.roads;
    if (air) this.flew = true;
    if (off) { if (this.live) { this.live = false; this.ride.forget(); this.heave = 0; if (!this.wet) { this.pitch = 0; if (!this.spec.twoWheeler) this.lean = 0; } } this.ax = this.ay = 0; return; }
    const R = this.ride ||= new Ride(this.id, this.spec);
    R.setup(this.kit);
    // a friend's or a driver's car that only reports where it is: feel the forces from how its speed changes
    if (this.mode === 'net') { R.feel(this.speed, this.yaw, dt); this.load(R.ax, R.ay); }
    const o = R.update(this.G, this.x, this.z, this.yaw, dt, this.ax || 0, this.spec.twoWheeler ? 0 : this.ay || 0);
    if (this.flew) { this.flew = false; R.s.kick(-1.1, .25, 0); } // lands on its springs
    this.ax = this.ay = 0; this.live = true; this.heave = o[0]; this.pitch = o[1]; if (!this.spec.twoWheeler) this.lean = o[2];
  }
  sync(dt) {
    if (dt) this.wheels(dt);
    if (dt && (this.bp || this.bpv || this.bl || this.blv)) { this.bpv += (-this.bp * 95 - this.bpv * 9) * dt; this.bp += this.bpv * dt; this.blv += (-this.bl * 80 - this.blv * 8) * dt; this.bl += this.blv * dt; if (Math.abs(this.bp) + Math.abs(this.bpv) < 1e-4) this.bp = this.bpv = 0; if (Math.abs(this.bl) + Math.abs(this.blv) < 1e-4) this.bl = this.blv = 0; }
    // the nose nods with the ABS
    const judder = dt && this.abs && this.brake ? Math.sin(this.G.time * 82) * .0032 : 0;
    // a car on four wheels never leans or dips more than 3.5 degrees; in the lake and on two wheels it may
    const most = this.wet || this.spec.twoWheeler ? .6 : .061;
    const g = this.v.group, py = this.y + (this.heave || 0) + (this.hopHeight || 0) - (this.kit?.low || 0), rx = clamp(this.pitch + judder + clamp(this.bp, -.12, .12), -most, most), rz = clamp(this.lean + clamp(this.bl, -.14, .14), -most, most);
    const sy = this._sy, up = this.live ? this.ride.up : null; this.v.real?.knead();
    if (sy && (!up || this.ride.s.asleep) && sy.x === this.x && sy.y === py && sy.z === this.z && sy.rx === rx && sy.ry === this.yaw && sy.rz === rz && sy.st === this.steer) return;
    if (!sy) this._sy = { x: this.x, y: py, z: this.z, rx, ry: this.yaw, rz, st: this.steer };
    else { sy.x = this.x; sy.y = py; sy.z = this.z; sy.rx = rx; sy.ry = this.yaw; sy.rz = rz; sy.st = this.steer; }
    g.position.set(this.x, py, this.z); g.rotation.set(rx, this.yaw, rz, 'YXZ'); this.v.setSteer(this.steer, rx, rz, (this.kit?.low || 0) - (this.heave || 0), up, this.kit?.low || 0);
  }
  lights(night) { const sig = this.ind || 0, k = (night > .25 ? 1 : 0) | (this.brake ? 2 : 0) | ((sig + 2) << 2) | (this.siren ? 16 : 0); if (k !== this.lk || this.siren || sig) { this.lk = k; this.v.setLights({ head: night > .25 ? 1 : 0, brake: this.brake ? 1 : 0, indicator: sig, beacon: this.siren ? 1 : 0 }); } }
  remove() { if (this.mine && this.dmg > .05 && this.v.hurt) (this.G.scars ||= {})[this.id] = [this.v.scars(), this.dmg]; this.dropDriver(); this.G.scene.remove(this.v.group); !this.v.solo && !this.v.glow && (this.G.pool[this.id] ||= []).length < (LITE ? 0 : LEAN ? 1 : 5) ? this.G.pool[this.id].push(this.v) : this.v.dispose(); this.gone = true; }
}
// ---------- where the tarmac is: metres from the nearest kerb, negative on the road
const HIT = { x: 0, z: 0, dx: 1, dz: 0, w: 0 };
export function kerbDist(R, x, z, cmax = 4) {
  let best = 99; const C = R.C, ci = Math.floor(x / C), cj = Math.floor(z / C);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const L = R.g.get((ci + i) + ',' + (cj + j)); if (!L) continue; for (let n = 0; n < L.length; n++) { const e = L[n][0], k = L[n][1]; if (e.c > cmax) continue; const p = e.p, x0 = p[k * 2 - 2], z0 = p[k * 2 - 1], dx = p[k * 2] - x0, dz = p[k * 2 + 1] - z0; let t = ((x - x0) * dx + (z - z0) * dz) / (dx * dx + dz * dz || 1); t = t < 0 ? 0 : t > 1 ? 1 : t; const d = Math.hypot(x - x0 - dx * t, z - z0 - dz * t) - e.w / 2; if (d < best) { best = d; HIT.x = x0 + dx * t; HIT.z = z0 + dz * t; HIT.dx = dx; HIT.dz = dz; HIT.w = e.w; } } }
  return best;
}
// ---------- road classification (cached per edge so lookups stay O(1))
const HWY_RE = /ring\s*road|regina\s*bypass|trans-canada|canam|louis\s*riel/i;
export const isExpressway = (M, e) => e._xpw ??= e.c === 0 && e.n >= 0 && HWY_RE.test(M.names[e.n]) ? 1 : 0;
const EX = {};
// ---------- signals: tagged nodes closer than 45 m are one intersection with one cycle
const armYaw = (e, n) => { const q = sampleEdge(e, e.a === n ? Math.min(7, e.len) : Math.max(0, e.len - 7), AY), d = e.a === n ? 1 : -1; return Math.atan2(q.dz * d, q.dx * d); }, AY = {};
export function signalMap(M) {
  if (M.sm) return M.sm; const at = new Map(), raw = [], N = M.nodes;
  for (const n of M.signals) { if (!M.adj[n].some(e => e.c <= 2)) continue; const x = N[n * 2], z = N[n * 2 + 1]; let c = raw.find(c => Math.hypot(c.x0 - x, c.z0 - z) < 45); if (!c) raw.push(c = { x0: x, z0: z, x, z, nodes: [], off: (Math.floor(x / 45) * 7 + Math.floor(z / 45) * 7) % 39 }); c.nodes.push(n); }
  const list = [];
  for (const c of raw) {
    // drop mid-block crossings: a real junction has degree >= 3 somewhere in the cluster
    if (!c.nodes.some(n => M.adj[n].length >= 3)) continue;
    let best = null, bn = 0; c.x = c.z = 0;
    for (const n of c.nodes) { c.x += N[n * 2] / c.nodes.length; c.z += N[n * 2 + 1] / c.nodes.length; for (const e of M.adj[n]) if (!best || e.c < best.c) { best = e; bn = n; } }
    c.axis = armYaw(best, bn);
    let p0 = 0, p1 = 0; for (const n of c.nodes) for (const e of M.adj[n]) { if (phaseOf(c, armYaw(e, n))) p1 = 1; else p0 = 1; }
    if (!p0 || !p1) continue;
    list.push(c); for (const n of c.nodes) at.set(n, c);
  }
  return M.sm = { at, list };
}
// which of the two phases a road belongs to, from the way it leaves the node
export const phaseOf = (c, yaw) => c && Math.abs(Math.cos(yaw - c.axis)) < .707 ? 1 : 0;
// 15 s green, 3 s yellow, 1.5 s all red, then the other road. `left` is what remains of the red.
const CYCLE = 39, clockOf = (time, c, ph) => ((time + c.off - ph * 19.5) % CYCLE + CYCLE) % CYCLE;
export function sigState(G, node, ph) { const c = signalMap(G.M).at.get(node); if (!c) return 'g'; const t = clockOf(G.time + (G.sigT || 0), c, ph); return t < 15 ? 'g' : t < 18 ? 'y' : 'r'; }
export const redLeft = (G, node, ph) => { const c = signalMap(G.M).at.get(node), t = clockOf(G.time + (G.sigT || 0), c, ph); return t < 18 ? 0 : CYCLE - t; };
export const green = (G, st) => sigState(G, st.node, st.ph ?? (st.ns ? 0 : 1)) === 'g';
// poles go on the far right corner behind the kerb; stop signs on the side streets
export function mastPlan(M, R, cl) {
  if (cl.plan) return cl.plan; const masts = [], app = [], q = {};
  for (const n of cl.nodes) for (const e of M.adj[n]) { const into = e.b === n; if (e.one && !into || e.c > 2 || e.len < 8 || cl.nodes.includes(into ? e.a : e.b)) continue; sampleEdge(e, into ? Math.max(0, e.len - 8) : Math.min(8, e.len), q); const s = into ? 1 : -1; app.push({ n, e, dx: q.dx * s, dz: q.dz * s }); }
  app.sort((a, b) => a.e.c - b.e.c || b.e.w - a.e.w);
  const used = [];
  for (const a of app) {
    const { n, e, dx, dz } = a, nx = M.nodes[n * 2], nz = M.nodes[n * 2 + 1], rx = -dz, rz = dx; if (used.some(u => u.dx * dx + u.dz * dz > .82)) continue;
    let kerb = 0; for (const m of cl.nodes) for (const f of M.adj[m]) { const y = armYaw(f, m); if (Math.abs(Math.cos(y) * dx + Math.sin(y) * dz) < .6) kerb = Math.max(kerb, (M.nodes[m * 2] - nx) * dx + (M.nodes[m * 2 + 1] - nz) * dz + f.w / 2); } kerb ||= e.w / 2;
    let best = null, bd = 6.01; for (const i of [.95, 2.4, 3.6, 5, 6.5]) for (const j of [.95, 2.4, 3.6, 5, 6.5]) { const d = Math.hypot(i - .95, j - .95); if (d >= bd) continue; const x = nx + dx * (kerb + i) + rx * (e.w / 2 + j), z = nz + dz * (kerb + i) + rz * (e.w / 2 + j), k = kerbDist(R, x, z); if (k <= .82 || Math.abs(k - 1.55) < .4) continue; best = { x, z, j }; bd = d; }
    if (!best) continue; used.push(a);
    const lanes = Math.max(1, e.one ? e.lanes : Math.floor(e.lanes / 2)), mid = e.one ? 0 : e.w / 4, lw = (e.one ? e.w : e.w / 2) / lanes, arm = e.w / 2 + best.j - mid;
    masts.push({ x: best.x, z: best.z, yaw: Math.atan2(-dx, -dz), arm, heads: lanes > 1 && arm > 3 ? [arm, arm - Math.min(3.4, lw)] : [arm], node: n, ph: phaseOf(cl, Math.atan2(dz, dx)) });
  }
  return cl.plan = masts;
}
export function stopSpot(M, R, e, n) {
  if (M.adj[n].length < 3 || !signalMap(M).at.has(n)) return null;
  const into = e.b === n; if (e.one && !into || e.len < 14) return null; const s = into ? 1 : -1, d = Math.min(M.nr[n] + 5.6, e.len * .6), q = sampleEdge(e, into ? e.len - d : d, EX), dx = q.dx * s, dz = q.dz * s;
  for (const o of [.95, 2.2, 3.2]) { const x = q.x - dz * (e.w / 2 + o), z = q.z + dx * (e.w / 2 + o); if (kerbDist(R, x, z) > .85) return { x, z, yaw: Math.atan2(-dx, -dz) }; }
  return null;
}
// ---------- cows graze on grass, one small group at most in each 600 m square
export function cowSpots(M, R, ci, cj) {
  const C = 600, cache = M.cows ||= new Map(), key = ci + ',' + cj; let out = cache.get(key); if (out) return out; cache.set(key, out = []);
  M.green ||= M.areas.filter(a => a.k !== 'p' && a.p.length > 5);
  const box = a => a.bb ||= a.p.reduce((b, v, n) => (n % 2 ? (b[1] = Math.min(b[1], v), b[3] = Math.max(b[3], v)) : (b[0] = Math.min(b[0], v), b[2] = Math.max(b[2], v)), b), [1e9, 1e9, -1e9, -1e9]);
  const within = (a, x, z) => { const b = box(a); return x >= b[0] && x <= b[2] && z >= b[1] && z <= b[3] && pip(x, z, a.p); };
  const rail = (x, z) => M.rails.some(r => { for (let i = 2; i < r.length; i += 2) { const dx = r[i] - r[i - 2], dz = r[i + 1] - r[i - 1]; let t = ((x - r[i - 2]) * dx + (z - r[i - 1]) * dz) / (dx * dx + dz * dz || 1); t = t < 0 ? 0 : t > 1 ? 1 : t; if (Math.hypot(x - r[i - 2] - dx * t, z - r[i - 1] - dz * t) < 6) return true; } return false; });
  const grass = (x, z, min) => kerbDist(R, x, z) >= min && !M.green.some(a => within(a, x, z)) && !rail(x, z);
  const b = M.bounds;
  for (let k = 0; k < (hash(ci, cj, 5) < .55 ? 90 : 0) && !out.length; k++) {
    const x = (ci + hash(ci, cj, k + 1)) * C, z = (cj + hash(cj, ci, k + 101)) * C; if (b && (x < b[0] || x > b[2] || z < b[1] || z > b[3])) continue;
    const park = M.areas.some(a => a.k === 'p' && within(a, x, z)), side = !park && Math.hypot(x, z) > 1200 && R.near(x, z, e => e.c === 2 || e.c === 3, 1); if (!park && !(side && side.d - side.e.w / 2 < 18) || !grass(x, z, 6)) continue;
    const n = 2 + (hash(x, z, 8) > .5);
    for (let i = 0; i < 8 && out.length < n; i++) { const a = i * 2.4 + hash(x, z) * 6, r = i ? 2.2 + (i % 3) * .7 : 0, X = x + Math.sin(a) * r, Z = z + Math.cos(a) * r; if (grass(X, Z, 3.2)) out.push({ x: X, z: Z, ry: hash(X, Z, 3) * 6.28 }); }
    // rarely one wanders up to the kerb, standing along the road and never on it
    const nb = out.length && hash(ci, cj, 77) < .06 && R.near(x, z, e => e.c === 2 || e.c === 3, 1);
    if (nb && nb.d > 1 && nb.d < 40) { const o = nb.e.w / 2 + 1.15, X = nb.x + (x - nb.x) / nb.d * o, Z = nb.z + (z - nb.z) / nb.d * o, t = sampleEdge(nb.e, nb.s, EX); if (grass(X, Z, .95)) out[0] = { x: X, z: Z, ry: Math.atan2(t.dx, t.dz), kerb: nb.e }; }
  }
  return out;
}
// ---------- road following path made of offset edges joined by curves
// one-way roads that lead only to where the map stops: nobody turns into them, so nobody ends up standing there
// (slow: what may not use an expressway stays off the ramps that lead only to one)
const noWay = (M, slow) => M[slow ? 'noWayS' : 'noWay'] ||= (() => {
  const S = new Set(), out = (e, n) => M.adj[n].filter(f => f.main && !(slow && isExpressway(M, f)) && !(f.one && f.a !== n) && !(f === e && M.adj[n].length > 1)), L = M.edges.filter(e => e.main && e.one && e.c < 4 && e.b >= 0);
  for (let more = 1; more;) { more = 0; for (const e of L) if (!S.has(e) && out(e, e.b).every(f => S.has(f))) { S.add(e); more = 1; } } return S;
})();
export class RoadPath {
  constructor(M, e, dir, s, off) { this.M = M; this.p = []; this.stops = []; this.segs = []; this.len = 0; this.offF = off; this.e = e; this.dir = dir; this.addEdge(e, dir, s); this.i = 1; }
  push(x, z) { const n = this.p.length; if (n) { const q = this.p[n - 1], d = Math.hypot(x - q[0], z - q[1]); if (d < .15) return; this.len += d; } this.p.push([x, z, this.len]); }
  // lane 0 is the one on the left, the last lane runs along the kerb: on one-way streets too
  off(e, dir) { const n = Math.max(1, e.one ? e.lanes : Math.floor(e.lanes / 2)), k = Math.min(n - 1, Math.floor(this.offF * n)), lw = e.one ? e.w / Math.max(1, e.lanes) : e.w / Math.max(2, e.lanes); return e.one ? -e.w / 2 + lw * (k + .5) : lw * (k + .5) - (k === n - 1 && lw > 3.3 ? .25 : 0); }
  addEdge(e, dir, s0) { const M = this.M, o = this.off(e, dir), a = dir > 0 ? e.a : e.b, b = dir > 0 ? e.b : e.a, cut = i => M.adj[i].length >= 3 ? Math.min(M.nr[i] + 2.6, e.len * .42) : Math.min(5, e.len * .3); const S = dir > 0 ? s0 ?? cut(a) : s0 ?? e.len - cut(a), E = dir > 0 ? e.len - cut(b) : cut(b), n = Math.max(1, Math.ceil(Math.abs(E - S) / 7)), q = {}; const pts = []; for (let i = 0; i <= n; i++) { sampleEdge(e, S + (E - S) * i / n, q); const dx = q.dx * dir, dz = q.dz * dir; pts.push([q.x - dz * o, q.z + dx * o, dx, dz]); }
    if (this.last) { const [ax, az, adx, adz] = this.last, [bx, bz, bdx, bdz] = pts[0], d = Math.hypot(bx - ax, bz - az), dot = adx * bdx + adz * bdz, k = dot < -.5 ? Math.min(8, Math.max(4, d * .5)) : Math.min(14, d * (dot < .3 ? .48 : .38)); for (let i = 1; i < 12; i++) { const t = i / 12, u = 1 - t, c0 = u * u * u, c1 = 3 * u * u * t, c2 = 3 * u * t * t, c3 = t * t * t; this.push(c0 * ax + c1 * (ax + adx * k) + c2 * (bx - bdx * k) + c3 * bx, c0 * az + c1 * (az + adz * k) + c2 * (bz - bdz * k) + c3 * bz); } }
    const d0 = this.len, prev = this.stops.at(-1); if (prev && this.last && prev.node === a) { const turn = this.last[2] * pts.at(-1)[3] - this.last[3] * pts.at(-1)[2]; prev.left = turn < -.6; prev.right = turn > .6; } for (const p of pts) this.push(p[0], p[1]); this.segs.push({ e, dir, S, d0: this.last ? d0 + .01 : 0, d1: this.len }); this.last = pts.at(-1); this.e = e; this.dir = dir; this.node = b; const cl = signalMap(M).at.get(b); if (cl ? !cl.nodes.includes(a) || a === b : M.adj[b].length >= 3 && !isExpressway(M, e)) this.stops.push({ d: this.len - (cl ? clamp(M.nr[b] + 4.9 - cut(b), 1.2, Math.max(1.2, this.len - d0 - .5)) : 1.2), node: b, ph: phaseOf(cl, Math.atan2(-this.last[3], -this.last[2])) }); }
  // a car with somewhere to be follows its planned streets, then stops at the spot on the last one
  aim() { if (!this.plan || this.plan.length) return; const s = this.segs.at(-1); this.goal = s.d0 + clamp((this.sB - s.S) * s.dir, 1, Math.max(1.5, s.d1 - s.d0 - .5)); this.plan = null; }
  carry(old, S) { if (old.sB === undefined) return this; this.sB = old.sB; this.plan = [...old.segs.slice(old.segs.indexOf(S) + 1).map(q => [q.e, q.dir]), ...(old.plan || [])]; this.aim(); return this; }
  extend(goal) { const M = this.M, b = this.node, from = this.e, L = this.last; if (this.plan?.length) { const q = this.plan.shift(); if ((q[1] > 0 ? q[0].a : q[0].b) === b) { this.addEdge(...q); return this.aim(); } this.plan = null; } let best = null, bs = -1e9; for (const e of M.adj[b]) { if (!e.main) continue; if (this.slow && isExpressway(M, e)) continue; const dir = e.a === b ? 1 : -1; if (e.one && dir < 0) continue; if (e === from && M.adj[b].length > 1) continue; const q = sampleEdge(e, dir > 0 ? 3 : e.len - 3, EX), dot = q.dx * dir * L[2] + q.dz * dir * L[3]; let sc = Math.random() * 1.5 + dot * .9 + (3 - e.c) * .22; if (dot < -.75) sc -= 8; { const turn = L[2] * q.dz * dir - L[3] * q.dx * dir, n = Math.max(1, from.one ? from.lanes : Math.floor(from.lanes / 2)), k = Math.min(n - 1, Math.floor(this.offF * n)); if (n > 1 && (turn > .5 && k < n - 1 || turn < -.5 && k > 0)) sc -= 3; } if (M.smoke) { const o = dir > 0 ? e.b : e.a; if (M.smoke.some(z => Math.hypot(M.nodes[o * 2] - z.x, M.nodes[o * 2 + 1] - z.z) < z.r + 4)) sc -= 10; } if (noWay(M, this.slow).has(e)) sc -= 30; if (sc > bs) { bs = sc; best = [e, dir]; } } if (!best) { if (from.one) { this.dead = 1; return; } best = [from, from.a === b ? 1 : -1]; } else if (!from.one && noWay(M, this.slow).has(best[0])) best = [from, from.a === b ? 1 : -1]; this.addEdge(...best); }
  seg(d) { for (const s of this.segs) if (d >= s.d0 && d <= s.d1) return s; }
  at(d, o) { const p = this.p; while (this.i < p.length - 1 && p[this.i][2] < d) this.i++; let i = this.i; while (i > 1 && p[i - 1][2] > d) i--; const a = p[i - 1], b = p[i] || a, t = clamp((d - a[2]) / ((b[2] - a[2]) || 1), 0, 1); o.x = a[0] + (b[0] - a[0]) * t; o.z = a[1] + (b[1] - a[1]) * t; return o; }
  trim(d) { let k = 0; while (k < this.p.length - 2 && this.p[k + 1][2] < d - 14) k++; if (k > 30) { this.p.splice(0, k); this.i = Math.max(1, this.i - k); } while (this.stops.length && this.stops[0].d < d - 3) this.stops.shift(); while (this.segs.length > 1 && this.segs[0].d1 < d - 20) this.segs.shift(); }
}
const A = {}, B = {}; const SPD = [16.4, 15.3, 13.6, 10.0], LOOK_DISTS = [5, 12, 20, 30, 42];
const edgeSpeed = (M, e) => isExpressway(M, e) ? 26.8 : SPD[e.c] ?? 10;
const PARK = [], RM = { s: 0, c: 1 };
const NO_HWY = /rickshaw|chakdo|plow|citybus/;
export class Traffic {
  constructor(G) { this.G = G; this.cars = []; const bag = []; for (const [k, v] of Object.entries(VEHICLES)) if (k !== 'police') for (let i = 0; i < v.weight; i++) bag.push(k); this.bag = bag; this.t = 0; }
  // building a new body takes 10 to 25 ms: at speed, use one that is waiting
  kind() { const G = this.G, P = G.player; let k = pick(this.bag); if (P.car && Math.hypot(P.vx, P.vz) > 22) for (let i = 0; i < 24 && !G.pool[k]?.length; i++) k = pick(this.bag); return k; }
  spawnAI(near, far, id, front, back) { const G = this.G, P = G.focus, R = id === 'police' ? 2 : 1; for (let k = 0; k < 14; k++) { const a = back ? G.cy + Math.PI + rnd(.7, -.7) : !front && !id && Math.random() < .55 ? G.cy + rnd(.4, -.4) : rnd(6.28), d = rnd(far, near), q = G.roads.near(P.x + Math.sin(a) * d, P.z + Math.cos(a) * d, e => e.main, R); if (!q || q.e.len < 24) continue; if (!front && Math.hypot(q.x - P.x, q.z - P.z) < near) continue; const kind = id || this.kind(), hwy = isExpressway(G.M, q.e); if (!id && ((kind === 'truck' || kind === 'bus' || kind === 'plow' || kind === 'citybus') && q.e.c > 2 || hwy && NO_HWY.test(kind))) continue; if (noWay(G.M, !id && NO_HWY.test(kind)).has(q.e)) continue; const dir = q.e.one || Math.random() < .5 ? 1 : -1, path = new RoadPath(G.M, q.e, dir, clamp(q.s, 8, q.e.len - 8), Math.random()); path.slow = !id && NO_HWY.test(kind); path.at(1, A); if (!front && Math.hypot(A.x - P.x, A.z - P.z) < near || G.smoke?.some(z => Math.hypot(A.x - z.x, A.z - z.z) < z.r + 25)) continue; if (this.cars.some(c => Math.hypot(c.x - A.x, c.z - A.z) < 15 + Math.hypot(c.vx, c.vz) * 2.2)) continue; path.at(3, B); const c = new Car(kind, A.x, A.z, Math.atan2(B.x - A.x, B.z - A.z), 'ai', G); c.path = path; c.d = c.spec.length / 2 + .5; c.sp = hwy ? Math.min(22, c.spec.topSpeed * .72) : 6; path.at(c.d + c.spec.wheelbase / 2, B); path.at(c.d - c.spec.wheelbase / 2, A); c.x = (A.x + B.x) / 2; c.z = (A.z + B.z) / 2; c.yaw = Math.atan2(B.x - A.x, B.z - A.z); c.nud = c.lat = c.latT = this.room(c, path.segs[0]); c.x -= Math.cos(c.yaw) * c.lat; c.z += Math.sin(c.yaw) * c.lat; c.vx = Math.sin(c.yaw) * c.sp; c.vz = Math.cos(c.yaw) * c.sp; if (c.spec.open) c.addDriver(null, Math.floor(rnd(1e5))); this.cars.push(c); return c; } }
  add(c) { this.cars.push(c); return c; }
  park(G) { const F = G.focus, a = rnd(6.28), d = rnd(150, 45), q = G.roads.near(F.x + Math.sin(a) * d, F.z + Math.cos(a) * d, e => e.main && e.c >= 2 && e.w > 8); if (!q || isExpressway(G.M, q.e) || q.s < 16 || q.s > q.e.len - 16) return; const kind = this.kind(); if (/bus|plow|truck/.test(kind)) return; const p = sampleEdge(q.e, q.s, EX), sd = q.e.one && Math.random() < .5 ? -1 : 1, o = Math.max(1.2, q.e.w / 2 - VEHICLES[kind].width / 2 - .2) * sd, x = p.x - p.dz * o, z = p.z + p.dx * o; if (Math.hypot(x - F.x, z - F.z) < 40 || insideBend(q.e, q.s, p, sd) || G.occupied(x, z, 3) || this.cars.some(c => Math.hypot(c.x - x, c.z - z) < c.rad + 3.4)) return; this.add(new Car(kind, x, z, Math.atan2(p.dx * (q.e.one ? 1 : sd), p.dz * (q.e.one ? 1 : sd)), 'parked', G)); }
  count(m) { let n = 0; for (const c of this.cars) if (c.mode === m) n++; return n; }
  // where every other road user is, measured along this car's own path: distance ahead and how far off it
  scan(c, len) { const p = c.path, step = Math.max(3, len / 17), n = Math.min(18, Math.ceil(len / step) + 1), P = c.pts ||= []; for (let i = 0; i < n; i++) { const q = P[i] ||= { x: 0, z: 0, d: 0 }; q.d = i * step; p.at(c.d + q.d, q); } if (c.lat) { const sn = Math.sin(c.yaw), cs = Math.cos(c.yaw); for (let i = 0; i < n; i++) { const k = c.latT === undefined ? c.lat : c.lat + (c.latT - c.lat) * Math.min(1, i / 5); P[i].x -= cs * k; P[i].z += sn * k; } } return n; }
  ahead(c, n, x, z, r) { const P = c.pts, R = c.r + r + .22; let g = 1e9; for (let i = 0; i < n; i++) { const dx = x - P[i].x, dz = z - P[i].z; if (dx * dx + dz * dz < Math.max(R * R, 1)) { g = P[i].d - Math.sqrt(Math.max(0, R * R - 1)) * .5; break; } } return g - c.spec.length / 2 - r * .5; }
  lanes(e) { return Math.max(1, e.one ? e.lanes : Math.floor(e.lanes / 2)); }
  // the indicator blinks for a moment before the car starts to move over
  want(c, to) { const side = this.change(c, to, true); if (!side) return false; c.lcP = { to, t: 1.2 }; c.sig = side; c.sigT = 1.6; return true; }
  // a left turn waits for whoever is coming the other way
  oncoming(c, s) { const N = this.G.M.nodes, x = N[s.node * 2], z = N[s.node * 2 + 1]; for (const o of this.cars) { if (o === c || o.mode === 'parked') continue; const dx = x - o.x, dz = z - o.z, v = Math.hypot(o.vx, o.vz); if (v < 2 || Math.abs(dx) > 34 || Math.abs(dz) > 34 || dx * o.vx + dz * o.vz < 0 || Math.abs(angd(c.yaw, o.yaw)) < 2.5 || o.path?.stops[0]?.left) continue; return true; } return false; }
  // where my street and someone else's cross in the next few seconds: whoever would get there second stops short of it
  conflict(c, n) {
    const P = c.pts, me = Math.max(2.5, c.sp), mine = c.path.seg(c.d)?.e.c ?? 1, L = c.spec.length / 2; let g = 1e9;
    for (const o of this.cars) {
      if (o === c || o.mode !== 'ai' || o.join || !o.np || !(o.sp > .8) || o.by === c) continue; const dx = o.x - c.x, dz = o.z - c.z; if (dx * dx + dz * dz > (12 + 3 * (c.sp + o.sp)) ** 2 || Math.abs(angd(c.yaw, o.yaw)) < .5) continue;
      const R = c.r + o.r + .5, Q = o.pts, rank = ((o.path?.seg(o.d)?.e.c ?? 1) - mine) * .5; // above zero: theirs is the smaller road
      scan: for (let i = 1; i < n; i++) { const d = P[i].d - L - 1; if (d >= g) break; for (let j = 0; j < o.np; j++) { const x = Q[j].x - P[i].x, z = Q[j].z - P[i].z; if (x * x + z * z > R * R) continue;
          const tm = P[i].d / me, to = Q[j].d / o.sp + rank; if (d > 0 && c.sp * c.sp < 11 * d + 1 && Math.abs(tm - to) < 2.2 && (to < tm - .25 || to < tm + .25 && o.uid < c.uid)) g = d; break scan; } }
    }
    return g;
  }
  // moves into the next lane when it is clear: the path switches lanes at once, the car drifts across over a few seconds
  change(c, to, dry) {
    const S = c.path.seg(c.d); if (!S) return false; const e = S.e, n = this.lanes(e); if (to < 0 || to >= n || S.d1 - c.d < 34 || c.d - S.d0 < 6) return false; const was = c.path.off(e, S.dir), f = c.path.offF; c.path.offF = (to + .5) / n; const now = c.path.off(e, S.dir), dl = now - was, sn = Math.sin(c.yaw), cs = Math.cos(c.yaw), cx = c.x - cs * dl, cz = c.z + sn * dl;
    for (const o of this.cars) { if (o === c) continue; const dx = o.x - cx, dz = o.z - cz, a = dx * sn + dz * cs, l = dx * cs - dz * sn; if (Math.abs(l) > 1.7 + o.r * .4) continue; const v = o.vx * sn + o.vz * cs, back = 7 + Math.max(0, v - c.sp) * 3, front = 8 + Math.max(0, c.sp - v) * 2.4; if (a > -back - o.rad && a < front + o.rad) { c.path.offF = f; return false; } }
    if (dry) { c.path.offF = f; return dl > 0 ? 1 : -1; }
    const s = S.S + S.dir * (c.d - S.d0), s0 = clamp(s - S.dir * 5, .5, e.len - .5), P = new RoadPath(this.G.M, e, S.dir, s0, c.path.offF).carry(c.path, S); c.path = P; c.d = Math.abs(s - s0); c.lat -= dl; c.latT = 0; c.latV = 0; c.sig = dl > 0 ? 1 : -1; c.sigT = 3.4; c.wait = 0; return true;
  }
  // how far off the middle of the lane to drive so that what stands along the kerb is passed with room to spare: parked
  // scenery and parked cars. Right is positive. What cannot be passed inside the lane is left to the overtaking below.
  room(c, seg) {
    const K = this.G.props?.clutter?.cars, p = c.path, o0 = p.off(seg.e, seg.dir), n = this.lanes(seg.e), k = Math.min(n - 1, Math.floor(p.offF * n)), lw = seg.e.w / (seg.e.one ? n : 2 * n), meets = !k && !seg.e.one && this.cars.some(o => o !== c && o.mode !== 'parked' && Math.abs(o.x - c.x) < 75 && Math.abs(o.z - c.z) < 75 && o.vx * c.vx + o.vz * c.vz < 0 && (o.x - c.x) * c.vx + (o.z - c.z) * c.vz > 0), left = Math.max(0, k ? lw - 2.2 : seg.e.one ? 1.2 : meets ? Math.min(.7, o0 - c.r - .3) : 2 * o0 - c.r - 1.35), // over the middle only while nobody comes
      right = Math.max(0, k < n - 1 ? lw - 2.2 : .6); const half = Math.max(1.2, c.spec.length / 2 - .5), wb = Math.max(.6, c.spec.wheelbase / 2), room = meets ? .14 : .32; let hi = 9, lo = -9, first = 1e9;
    const P = PARK; P.length = 0; for (const o of this.cars) if (o !== c && (o.mode === 'parked' || o.mode === 'loose') && Math.abs(o.x - c.x) < 45 && Math.abs(o.z - c.z) < 45 && Math.abs(o.vx) + Math.abs(o.vz) < .6) P.push(o);
    const see = (x, z, w, l, soft) => { const dx = x - A.x, dz = z - A.z, f = dx * RM.s + dz * RM.c, a = dz * RM.s - dx * RM.c, need = c.r + w + room; if (Math.abs(f) > half + l || Math.abs(a) > need + left + 1) return; if (a > 0) { let h = a - need; if (h < -left) { if (soft) h = -left; else return; } if (h < hi) hi = h; } else { let h = a + need; if (h > right) { if (soft) h = right; else return; } if (h > lo) lo = h; } };
    for (let d = -c.spec.length / 2, end = 13 + c.sp * 1.7; d < end; d += 2.4) {
      const h0 = hi, l0 = lo;
      p.at(Math.max(0, c.d + d - wb), A); p.at(Math.max(0, c.d + d - wb) + 2 * wb, B); const l = Math.hypot(B.x - A.x, B.z - A.z); if (l < wb) break; RM.s = (B.x - A.x) / l; RM.c = (B.z - A.z) / l; A.x = (A.x + B.x) / 2; A.z = (A.z + B.z) / 2;
      for (const o of P) see(o.x, o.z, o.r, o.spec.length / 2 - .6, 0);
      if (K) { const i = Math.floor(A.x / 8), j = Math.floor(A.z / 8); for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) { const L = K.get(cellKey(i + u, j + v)); if (L) for (const o of L) { const sn = Math.sin(o.ry), cs = Math.cos(o.ry), t = Math.abs(sn * RM.c - cs * RM.s); if (t < .12) see(o.x, o.z, .95, 1.6, 1); else if (t < .62) for (let q = -1.5; q < 2; q += 1.5) see(o.x + sn * q, o.z + cs * q, .95, .3, 1); } } }
      if (first > 1e8 && (hi < 9 || lo > -9)) first = d; if (lo > hi && d > first + 5) { hi = h0; lo = l0; break; }
    }
    if (meets) c.nuT = 0; return lo > hi ? (lo + hi) / 2 : hi < 0 ? hi : lo > 0 ? lo : 0;
  }
  // where along its path this car is out of the junction again
  exit(c, s) { const L = c.path.segs, cl = signalMap(this.G.M).at.get(s.node); let j = L.findIndex(q => q.d1 >= s.d - .5) + 1; while (cl && j < L.length - 1 && cl.nodes.includes(L[j].e.a) && cl.nodes.includes(L[j].e.b)) j++; return j > 0 && L[j] ? L[j].d0 : s.d; }
  observe(c, dt, sense) {
    const G = this.G, P = G.player, sp = c.spec;
    const need = Math.max(70, c.sp * 4.5 + 32); while (!c.path.dead && c.path.len - c.d < need) c.path.extend(); if (c.path.dead && c.path.len - c.d < 6) { c.sp = c.vx = c.vz = 0; if (c.trip) { c.brake = true; if (c.dist > 120) c.quit = 1; return; } c.brake = false; c.ind = 2; c.mode = 'parked'; c.path = null; c.t = 0; return; } const seg = c.path.seg(c.d) || c.path.segs[0], own = c.tem ??= rnd(1.05, .9), cruise = Math.min(edgeSpeed(G.M, seg ? seg.e : c.path.e) * own * (1 - G.sky.w.cover * .24), sp.topSpeed * .88) * (1 - .5 * (c.hurt?.eng || 0)), heavy = clamp(1500 / (sp.mass || 1500), .45, 1.15), A0 = 2.0 * heavy, B0 = 2.6; let want = cruise;
    // slow for the bend ahead, as early as a driver would
    const y0 = c.yaw; let pa = 0; const sc = c.sp > 17 ? 1.5 : 1; for (let li = 0; li < 5; li++) { const a = LOOK_DISTS[li] * sc; c.path.at(c.d + a, A); c.path.at(c.d + a + 4, B); const y1 = Math.atan2(B.x - A.x, B.z - A.z), k = Math.abs(angd(pa ? c._py : y0, y1)) / (pa ? a - pa : a + 2); c._py = y1; pa = a; if (k > .012) want = Math.min(want, Math.sqrt(Math.pow(Math.max(2.3, Math.sqrt(2.4 / k)), 2) + 2 * 1.8 * Math.max(0, a - 3))); }
    if ((c.nt = (c.nt ?? rnd(.25)) - dt) < 0) { c.nt = .22; const q = seg ? this.room(c, seg) : 0; if (Math.abs(q) >= Math.abs(c.nud || 0) || q * c.nud < 0) { c.nud = q; c.nuT = G.time + 1.3; } else if (G.time > c.nuT) c.nud = q; } if (!c.dodge) c.latT = c.path.dead && seg && c.path.len - c.d < 50 ? Math.max(0, seg.e.w / 2 - c.path.off(seg.e, seg.dir) - c.r - .15) : c.nud || 0;
    const look = 11 + c.sp * 3.1, box = Math.max(52, look + 12), n = this.scan(c, look + sp.length / 2), sn = Math.sin(c.yaw), cs = Math.cos(c.yaw); let gap = 1e9, lv = 0, by = null, why = ''; const see = (g, v, o, w) => { if (g < gap) { gap = g; lv = v; by = o; why = w; } };
    for (const o of this.cars) { if (o === c || c.ghost > 0 || c.skipT > 0 && o === c.skip) continue; const dx = o.x - c.x, dz = o.z - c.z; if (Math.abs(dx) > box || Math.abs(dz) > box || dx * sn + dz * cs < -2) continue; if (o.by === c && o.mode === 'ai' && c.uid < o.uid && c.sp < 2.5 && Math.abs(angd(c.yaw, o.yaw)) < 2.4 && (Math.abs(angd(c.yaw, o.yaw)) > .6 || dx * sn + dz * cs < sp.length * .5)) continue; const os = Math.sin(o.yaw), oc = Math.cos(o.yaw), v = Math.max(0, o.vx * sn + o.vz * cs); for (const k of o.cs) { const g = this.ahead(c, n, o.x + os * k, o.z + oc * k, o.r); if (g < gap) see(g, v, o, 'car'); } }
    c.ghost = Math.max(0, (c.ghost || 0) - dt); c.skipT = Math.max(0, (c.skipT || 0) - dt); c.np = n; if (!P.car && !P.ride) see(this.ahead(c, n, P.x, P.z, .55), 0, P, 'player'); for (const o of G.multi.others.values()) if (!o.d.i && !o.d.o && Math.abs(o.x - c.x) < 45 && Math.abs(o.z - c.z) < 45) see(this.ahead(c, n, o.x, o.z, o.d.v ? 1.2 : .55), Math.max(0, o.d.vx * sn + o.d.vz * cs), o, 'friend'); for (const p of G.peds.list) if (p.near || p.cross) { see(this.ahead(c, n, p.x, p.z, p.cross ? 1.1 : .5), 0, p, 'walker'); if (p.cross) see(this.ahead(c, n, p.x + Math.sin(p.yaw) * p.sp * 1.3, p.z + Math.cos(p.yaw) * p.sp * 1.3, .6), 0, p, 'walker'); } // and where a walker is about to be
    { const g = this.conflict(c, n); if (g < 1e8) see(g + 2, 0, null, 'crossing car'); }
    let red = 0, go = 0; const SG = signalMap(G.M).at; for (const s of c.path.stops) { const g = s.d - c.d - sp.length / 2; if (g < -1.2) continue; if (g > look + 14) break;
      if (SG.has(s.node)) {
        const st = sigState(G, s.node, s.ph);
        if (st === 'g') { s.halt = 0; go = g < 30; if (s.left && g > -.5 && g < 9 && (c.yield || 0) < 6 && this.oncoming(c, s)) { see(Math.max(.6, g + 1.6), 0, null, 'left turn'); red = 1; if (c.sp < .5) c.yield = (c.yield || 0) + dt; } }
        else { // stop or go is decided once, when the light is first seen against this car: braking never talks itself out of it
          if (!s.halt || s.halt < 0 && (c.sp < 3 || c.sp * c.sp < 5 * g)) s.halt = c.sp * c.sp < (st === 'y' ? 6 : 12) * Math.max(.2, g + .8) ? 1 : -1; if (s.halt > 0 && g > -1) { see(g + 1.6, 0, null, 'red'); red = 1; } }
      } else {
        const mine = (c.path.seg(c.d) || c.path.segs[0]).e.c, adj = G.M.adj[s.node];
        if (s.rank === undefined) s.rank = adj.some(e => e.c < mine) ? -1 : adj.some(e => e.c > mine) ? 1 : 0;
        if (s.rank < 0) { // a side street: come to a full stop, look, then go
          if (!s.done && g > -1) { see(g + 1.6, 0, null, 'stop sign'); red = 1; if (g < 2.5 && c.sp < .3) { s.wait = (s.wait || 0) + dt; if (s.wait > .6 && (!this.crossing(c, s) || s.wait > 7)) s.done = 1; } } }
        else if (!s.rank) { want = Math.min(want, Math.sqrt(30 + 3.2 * Math.max(0, g))); if (g < 12 && (c.yield || 0) < 5 && this.crossing(c, s)) { see(Math.max(.6, g + 1.4), 0, null, 'right of way'); red = 1; if (c.sp < .5) c.yield = (c.yield || 0) + dt; } }
      }
      // never into a junction that cannot be left again: wait at the line until there is room on the far side
      if (lv < 2 && gap < 60 && g > -.6 && c.sp * c.sp < 12 * (g + .8)) { const nose = c.d + sp.length / 2 + gap - 2.1; if (nose > s.d + .8 && nose - sp.length < this.exit(c, s) + .4) { see(g + 1.6, 0, by, 'no room beyond'); red = 1; } }
      break; }
    // smoking tyres ahead: slow down and wait at a distance (a taxi with a fare creeps through after a while, and they stop for it)
    if (G.smoke && !(c.trip && c.showT > 9)) { let held = 0; for (const z of G.smoke) { const dx = z.x - c.x, dz = z.z - c.z; if (dx * dx + dz * dz > 4900 || dx * dx + dz * dz < z.r * z.r) continue; for (let i = 1; i < n; i++) if (Math.hypot(c.pts[i].x - z.x, c.pts[i].z - z.z) < z.r + c.r + 2) { see(Math.max(.05, c.pts[i].d - sp.length / 2 - 1.5) + 2, 0, null, 'burnout'); red = held = 1; want = Math.min(want, 7); break; } } c.showT = held && c.sp < .5 ? (c.showT || 0) + dt : held ? c.showT || 0 : 0; if (c.showT > (c.bored ??= rnd(22, 7)) && this.turn(c)) { c.bored = undefined; return; } }
    // a closed crossing: stop short of it, unless it is too late to; and never come to rest on the rails behind a queue or a light
    const RL = G.rail; if (RL && !RL.blocked(c.x, c.z, -3, RL.crossings)) {
      const hl = sp.length / 2, road = d => (c.path.at(c.d + d, A), A), hold = e => { see(Math.max(.05, e - hl) + .6, 0, null, 'train'); red = 1; }, stop = (list, len) => { const e = RL.edge(road, len, list); if (e !== null && c.sp * c.sp <= 14 * Math.max(.3, e - hl)) hold(e); };
      // whether it is too late is judged once, when the closed crossing first comes into view
      const e = RL.shut.length ? RL.edge(road, look + hl) : null; if (e === null) c.over = undefined; else if (!(c.over ??= c.sp * c.sp > 14 * Math.max(.3, e - hl))) hold(e);
      if (gap < 60 && lv < 1) { const rest = Math.max(0, gap - 2.1); if (RL.blocked(road(rest + hl).x, A.z, 0, RL.crossings) || RL.blocked(road(rest - hl).x, A.z, 0, RL.crossings)) stop(RL.crossings, rest + hl); }
    }
    if (c.path.goal !== undefined) { const g = c.path.goal - c.d; see(Math.max(.05, g + 2), 0, null, 'arrived'); if (g < 45 && !c.dodge && seg) { red = 1; c.latT = this.kerb(c, seg); if (g > 4) { c.sig = 1; c.sigT = 1; } } }
    if (!red && c.sp > 3) c.yield = 0; c.by = by; c.wy = why;
    // intelligent-driver model: smooth gaps, no jerks, brakes harder only when it has to
    const v = c.sp, gs = 2.1 + v * 1.4 + v * (v - lv) / (2 * Math.sqrt(A0 * B0)), free = 1 - Math.pow(v / Math.max(.5, want), 4); let a = v > want ? Math.max(-3.2, (want - v) * 1.3) : A0 * free; if (gap < 1e8) a = Math.min(a, A0 * (free - Math.pow(Math.max(0, gs) / Math.max(.35, gap), 2))); a = clamp(a, gap < 3 ? -9 : -5.5, A0);
    sense.path = c.path; sense.a = a; sense.gap = gap; sense.red = red;
    sense.go = go; sense.lv = lv; sense.cruise = cruise;
    return true;
  }
  // Only the driver's observations are staggered. Integrate acceleration, lane
  // changes, steering, wheel travel and all contacts at the actual frame rate.
  aiStep(c, dt) {
    const G = this.G, P = G.player, sp = c.spec;
    if (!c.path) return;
    if (c.halt) {
      c.sense = null;
      c.sp = c.acc = c.vx = c.vz = 0; c.brake = true; c.ind = Math.floor(G.time * 2.6) % 2 ? 1 : -1;
      return;
    }
    const s = c.sense ||= { elapsed: 0 };
    s.elapsed += dt;
    // Four frames at most, two on a slower device or within a block. Recheck
    // sooner on a long frame, after a hit, or when the route changes.
    const mask = c.dist < 95 || dt > .02 ? 1 : 3;
    if (s.path !== c.path || !(c.dist >= 45) || G.multi.on || c.trip || c.knock > 0 || G.time - c.crashT < 1 ||
        c.back > 0 || c.hold > 0 || c.dodge || s.elapsed >= .06 || !(((this._df || 0) + c.uid) & mask)) {
      const elapsed = s.elapsed;
      s.elapsed = 0;
      if (!this.observe(c, elapsed, s)) return;
    }
    const { a, gap, red, go, lv, cruise } = s, by = c.by, seg = c.path.seg(c.d) || c.path.segs[0];
    const sn = Math.sin(c.yaw), cs = Math.cos(c.yaw);
    c.acc += (a - c.acc) * (1 - Math.exp(-dt * (a < -4 ? 16 : 5))); c.sp = Math.max(0, c.sp + c.acc * dt); if (c.sp < .06 && a <= 0 || gap < .25) c.sp = 0; c.brake = c.acc < -.7 || c.sp < .1 && red > 0; c.d += c.sp * dt;
    // two cars waiting on each other: one backs off a few metres, if there is room behind, and lets the other through
    if (c.lat < -1.4 && c.blocked > 1.5 && gap < 7 && by && by.mode && !(c.back > 0 || c.hold > 0) && Math.abs(angd(c.yaw, by.yaw)) > 2.4 && !(by.lat < -1.4 && by.uid < c.uid)) { c.back = 6 - c.lat; c.blocked = 0; c.dodge = 0; c.latT = c.nud || 0; }
    if (c.back > 0) { let room = 1; for (const o of this.cars) if (o !== c) { const dx = o.x - c.x, dz = o.z - c.z, f = dx * sn + dz * cs; if (f < 0 && f > -(sp.length / 2 + o.rad + 1.6) && Math.abs(dx * cs - dz * sn) < c.r + o.r + .3) room = 0; }
      if (room) { c.sp = c.acc = 0; c.brake = false; c.d -= 1.4 * dt; c.back -= 1.4 * dt; if (!c.dodge) c.lat += clamp(c.latT - c.lat, -.8 * dt, .8 * dt); c.v.spin(-1.4 * dt, dt); } else c.back = 0; if (c.back <= 0) c.hold = c.by?.mode === 'ai' ? 3.5 : .3; }
    else if (c.hold > 0) { c.hold -= dt; c.sp = c.acc = 0; c.brake = true; }
    // overtake a slow car, or go round something that is not moving
    if (c.lcP) { c.sig = c.sig || 1; if ((c.lcP.t -= dt) <= 0) { this.change(c, c.lcP.to); c.lcP = null; } } c.lcT = (c.lcT ?? rnd(14, 4)) - dt; const stuck = by && !red && gap < 14 && lv < .5 && (by.mode !== 'ai' || by.blocked > 14) ? c.wait = (c.wait || 0) + dt : c.wait = Math.max(0, (c.wait || 0) - dt), nL = seg ? this.lanes(seg.e) : 1, lane = Math.min(nL - 1, Math.floor(c.path.offF * nL));
    if (c.lcT < 0 && !c.lcP && Math.abs(c.lat) < 1 && c.sp > 2 && !(c.path.goal - c.d < 90)) { c.lcT = 2.5; if (nL > 1 && (by && gap < 26 && lv < cruise - 2.5 && !red || Math.random() < .07)) { if (this.want(c, lane - 1) || this.want(c, lane + 1)) c.lcT = rnd(26, 12); } }
    if ((c.path.plan?.length || c.path.goal !== undefined) && nL > 1 && !c.lcP && !c.dodge && Math.abs(c.lat) < 1 && c.sp > 1.5 && (c.lnT = (c.lnT || 0) - dt) < 0) { c.lnT = .7; const q = c.path.stops[0], to = c.path.goal !== undefined && c.path.goal - c.d < 160 ? nL - 1 : q && q.d - c.d < 130 ? q.left ? 0 : q.right ? nL - 1 : lane : lane; if (to !== lane) this.want(c, lane + Math.sign(to - lane)); }
    if (stuck > 1.6 && !c.dodge) { if (c.lcP) ; else if (nL > 1 && Math.abs(c.lat) < 1 && (this.want(c, lane - 1) || this.want(c, lane + 1))) c.lcT = 10; else if (by && by !== P && seg) { // round it on the side that has the room: the left when nobody comes there, the right when that is the shorter way
        const w = c.r + (by.r || .5) + .5, at = c.lat - ((by.x - c.x) * cs - (by.z - c.z) * sn), off0 = c.path.off(seg.e, seg.dir), H = seg.e.w / 2 - c.r - .15, open = side => { for (const o of this.cars) if (o !== c && o !== by) { const dx = o.x - c.x, dz = o.z - c.z, f = dx * sn + dz * cs, q = (dx * cs - dz * sn) * side; if (f > -3 - (Math.cos(o.yaw - c.yaw) > .3 ? 2.5 * Math.hypot(o.vx, o.vz) : 0) && f < (Math.cos(o.yaw - c.yaw) < -.3 ? 26 + 6 * Math.hypot(o.vx, o.vz) : 30) && q > .4 && q < w + 2.2 + (by.r || 0)) return false; } return true; };
        const L = at - w, R = at + w, okR = R <= H - off0 + .1 && open(-1), okL = L >= -H - off0 - .1 && open(1), to = okL && (!okR || Math.abs(L - c.lat) <= Math.abs(R - c.lat) + .6) ? L : okR ? R : null; if (to !== null) { c.dodge = 5 + (by.rad || 1) * 2 + sp.length; c.latT = to; if (gap < 2.6) c.back = 3; c.skip = by; c.skipT = 1.4; c.sig = to < c.lat ? -1 : 1; c.sigT = 3; c.wait = 0; } } }
    if (c.dodge) { c.dodge -= c.sp * dt; if (c.dodge < 0) { let free = 1; for (const o of this.cars) { if (o === c) continue; const dx = o.x - c.x - cs * c.lat, dz = o.z - c.z + sn * c.lat; if (Math.abs(dx * sn + dz * cs) < sp.length / 2 + o.rad + 1.5 && Math.abs(dx * cs - dz * sn) < c.r + o.r + .2) free = 0; } if (free) { c.dodge = 0; c.latT = c.nud || 0; c.sig = 1; c.sigT = 2; } else c.dodge = 1.5; } }
    // sideways motion is a critically damped glide, and the nose points the way the car really moves
    const lp = c.lat; if (c.lat !== c.latT) { const w = .55 + c.sp * .085; c.latV += ((c.latT - c.lat) * w * w - 2 * w * c.latV) * dt * Math.min(1, c.sp / 2); c.lat += c.latV * dt * Math.min(1, c.sp / 2); if (Math.abs(c.lat - c.latT) < .02 && Math.abs(c.latV) < .05) { c.lat = c.latT; c.latV = 0; } }
    const wb = sp.wheelbase / 2; c.path.at(c.d + wb, A); c.path.at(c.d - wb, B); const y = Math.atan2(A.x - B.x, A.z - B.z), sl = dt > 0 ? (c.lat - lp) / dt : 0, ys = y - (c.sp > .4 ? Math.atan2(sl, Math.max(2.5, c.sp)) : 0), dy = angd(c.yaw, ys), ky = 1 - Math.exp(-dt * 10); c.yaw += dy * ky; const s2 = Math.sin(y), c2 = Math.cos(y), nx = (A.x + B.x) / 2 - c2 * c.lat, nz = (A.z + B.z) / 2 + s2 * c.lat, kp = 1 - Math.exp(-dt * 14); c.x += (nx - c.x) * kp; c.z += (nz - c.z) * kp; c.vx = Math.sin(c.yaw) * c.sp; c.vz = Math.cos(c.yaw) * c.sp; c.v.spin(c.sp * dt, dt);
    c.path.at(c.d + wb + 3.2, A); const cur = angd(c.yaw, Math.atan2(A.x - c.x - s2 * wb, A.z - c.z - c2 * wb)); c.steer += (clamp(cur * 1.1, -.55, .55) - c.steer) * (1 - Math.exp(-dt * 7)); const tl = c.sp > .3 ? dy * ky / Math.max(dt, .001) * c.sp : 0;
    if (sp.twoWheeler) c.lean += (clamp(-tl * .055, -.4, .4) - c.lean) * (1 - Math.exp(-dt * 4));
    else c.load(c.sp ? c.acc : 0, tl);
    // signal before the turn, not during it
    c.sigT = Math.max(0, (c.sigT || 0) - dt); if (!c.sigT) { const nx2 = c.path.stops[0]; let q = 0; if (nx2 && nx2.d - c.d < 36 && nx2.d - c.d > -4) { c.path.at(nx2.d - 1, A); c.path.at(nx2.d + 16, B); q = angd(y, Math.atan2(B.x - A.x, B.z - A.z)); } c.sig = Math.abs(q) > .45 ? (q > 0 ? -1 : 1) : Math.abs(cur) > .3 ? c.sig : 0; } c.ind = c.sig || 0; if (c.path.p.length > 60) c.path.trim(c.d);
    if (c.sp < .4 && by) { c.blocked += dt; if (c.blocked > (c.trip ? 1.5 : 5) && by.st === 'walk' && by.path && (!by.cross || c.blocked > 7)) { by.st = 'flee'; by.t = 2.4; } } else if (!(c.back > 0 || c.hold > 0)) c.blocked = Math.max(0, c.blocked - dt * 2); if (c.blocked > 6 && by?.mode === 'ai' && by.blocked > 4 && !(c.back > 0 || c.hold > 0) && (c.uid < by.uid || c.blocked > 11)) { if (c.blocked > 9 && this.turn(c)) return; c.back = 4.5; c.blocked = 3; } if (c.blocked > 7 && by && by.mode !== 'ai' && by.mode && gap < 1.2 && !(c.back > 0 || c.hold > 0)) { c.back = 3.5; c.blocked = 2; c.dodge = 0; } if (c.blocked > 16 && by && by.mode && c.dist > 120) c.quit = 1;
    // horns only for a reason: held up, cut up, or a driver asleep at a green light
    c.green = go && c.sp < .4 && by?.mode === 'ai' && lv < .3 ? (c.green || 0) + dt : 0; const near = c.sp > 5 && by && gap < 4 && c.sp - lv > 4, held = c.blocked > 4 && !red; c.honkT -= dt; if (near && c.honkT < 5) c.honkT = 0; if (c.honkT <= 0 && (near || held || c.green > 2)) { c.honkT = rnd(18, 7); if (Math.hypot(c.x - G.focus.x, c.z - G.focus.z) < 90) { G.horn(c, near ? .8 : held ? .6 : .25); if ((held || c.green > 2) && (by === P || by === P.car) && Math.random() < .4) G.bark(c, G.lines.pick(held ? 'held' : 'green')); } }
  }
  // the way ahead stays shut: turn round and take another street, when the other side of the road is empty
  turn(c) {
    const S = c.path.seg(c.d); if (!S || S.e.one || S.e.len < 30 || c.spec.length > 7 || c.trip || isExpressway(this.G.M, S.e)) return false; const sn = Math.sin(c.yaw), cs = Math.cos(c.yaw), w = S.e.w;
    for (const o of this.cars) { if (o === c) continue; const dx = o.x - c.x, dz = o.z - c.z, f = dx * sn + dz * cs, l = dx * cs - dz * sn, far = Math.hypot(o.vx, o.vz) * 5; if (l > c.r + .3 && l < w && f > -9 - (Math.cos(o.yaw - c.yaw) > 0 ? far : 0) && f < 9 + (Math.cos(o.yaw - c.yaw) < 0 ? far : 0)) return false; }
    const at = S.S + S.dir * (c.d - S.d0), P = new RoadPath(this.G.M, S.e, -S.dir, clamp(at - S.dir * 2, 1, S.e.len - 1), Math.random()); P.slow = c.path.slow; c.path = P; c.d = 0; c.sp = c.acc = 0; c.lat = c.latT = c.latV = c.nud = 0; c.dodge = c.wait = c.blocked = c.showT = c.yield = c.back = c.hold = 0; c.lcP = null; c.join = 12; c.sig = -1; c.sigT = 5; return true;
  }
  // room at the kerb to pull in, or stop in the lane when cars are parked there
  kerb(c, seg) { const p = c.path; if (p.kerb === undefined) { const o = Math.max(0, seg.e.w / 2 - c.r - .4 - p.off(seg.e, seg.dir)); p.kerb = o; for (const k of [-9, -4.5, 0, 4.5]) { p.at(p.goal + k - .5, A); p.at(p.goal + k + .5, B); const l = Math.hypot(B.x - A.x, B.z - A.z) || 1, x = A.x - (B.z - A.z) / l * o, z = A.z + (B.x - A.x) / l * o; if (this.G.occupied(x, z, 1.6) || this.cars.some(q => q !== c && Math.abs(q.speed) < 1 && Math.hypot(q.x - x, q.z - z) < q.rad + 1.4)) p.kerb = 0; } } return p.kerb; }
  // someone on the other road is closer to a junction without lights
  crossing(c, s) { const N = this.G.M.nodes, x = N[s.node * 2], z = N[s.node * 2 + 1], me = Math.hypot(c.x - x, c.z - z), minor = (c.path.seg(c.d) || c.path.segs[0]).e.c; for (const o of this.cars) { if (o === c || o.mode === 'parked') continue; const dx = x - o.x, dz = z - o.z, d = Math.hypot(dx, dz), v = Math.hypot(o.vx, o.vz); if (d > 26 || v < 1.5 || (o.vx * dx + o.vz * dz) / v < d * .5) continue; if (Math.abs(Math.sin(angd(c.yaw, o.yaw))) < .5) continue; const oc = o.path?.seg(o.d)?.e.c ?? 1; if (oc < minor || oc === minor && d / v < me / Math.max(1.5, c.sp) - .2) return true; } return false; }
  // after a knock the driver steers back to the lane under the car's own power
  joinStep(c, dt) { c.sense = null; c.join -= dt; c.ghost = Math.max(0, (c.ghost || 0) - dt); const p = c.path; while (!p.dead && p.len - c.d < 40) p.extend(); let b = 1e9, bd = c.d; for (let i = 0; i < 12; i++) { p.at(c.d + i, A); const q = Math.hypot(A.x - c.x, A.z - c.z); if (q < b) { b = q; bd = c.d + i; } } c.d = bd; p.at(bd, A); p.at(bd + 1.5, B); const y = Math.atan2(B.x - A.x, B.z - A.z), sn = Math.sin(y), cs = Math.cos(y), l = -((c.x - A.x) * cs - (c.z - A.z) * sn); if (Math.abs(l) < 1.1 && Math.abs(angd(c.yaw, y)) < .28 || c.join <= 0 && c.dist > 60) { c.join = c.tries = 0; c.lat = l; c.latT = 0; c.latV = 0; c.sp = Math.max(0, c.speed); return; } if (c.join <= -14 && c.trip) { c.join = 0; c.ghost = 3; c.sp = 0; return; } if (c.join <= -14) { if ((c.tries = (c.tries || 0) + 1) < 3) { c.join = 9; c.ghost = 0; } else { c.join = c.tries = 0; c.path = null; c.mode = 'parked'; c.ind = 2; return; } } p.at(bd + 7, A); let clear = 1; const fs = Math.sin(c.yaw), fc = Math.cos(c.yaw); for (const o of this.cars) if (o !== c) { const dx = o.x - c.x, dz = o.z - c.z, f = dx * fs + dz * fc; if (f > 0 && f < 6 + c.rad + o.rad && Math.abs(dx * fc - dz * fs) < c.r + o.r + .4) clear = 0; } // a knocked car finding its lane again waits at a closed barrier too
    const RL = this.G.rail; if (RL?.shut.length && !RL.blocked(c.x, c.z, -3, RL.crossings) && RL.edge(d => ({ x: c.x + fs * d, z: c.z + fc * d }), c.rad + 6) !== null) { c.join += dt; c.drive(dt, c.speed > .5 ? -1 : 0, 0, c.speed <= .5); return; }
    if (!clear && c.join > -6) c.drive(dt, c.speed > .5 ? -1 : 0, 0, false); else steerTo(c, dt, A.x, A.z, 4.5); }
  update(dt) {
    const G = this.G, F = G.focus, night = G.sky.U.night.value; this.t -= dt;
    // just arrived somewhere (start, taxi, flight): the street is already busy
    if (!G.race?.on && !this.led && !(Math.hypot(F.x - this.lx, F.z - this.lz) < 150)) for (let k = this.cars.filter(c => c.mode === 'ai' && Math.hypot(c.x - F.x, c.z - F.z) < 260).length; k < G.q.traffic * .6; k++) this.spawnAI(30, 190);
    this.lx = F.x; this.lz = F.z; if (this.t < 0 && !this.led) { let nAi = 0, nPark = 0; for (let i = 0; i < this.cars.length; i++) { const m = this.cars[i].mode; if (m === 'ai') nAi++; else if (m === 'parked') nPark++; } const n = nAi + (G.race?.on ? 99 : 0); this.t = n < G.q.traffic * .6 ? .1 : .3; const spNear = Math.max(120, G.q.near + 25), spFar = Math.max(220, G.q.near + 135); if (n < G.q.traffic) { const back = Math.random() < .3; this.spawnAI(back ? 70 : spNear, back ? 150 : spFar, null, 0, back); } if (!G.race?.on && nPark < G.q.parked) this.park(G); }
    for (let i = this.cars.length - 1; i >= 0; i--) { const c = this.cars[i], d = Math.hypot(c.x - F.x, c.z - F.z); c.dist = d; const keep = c.keep || c === G.homeCar || c === G.tune?.last; if (!keep && c.mode !== 'player' && (c.quit && c.mode === 'ai' && d > 120 || d > G.q.near + 170 || (c.mode === 'parked' && d > 190))) { this.cars.splice(i, 1); c.remove(); continue; }
      if (c.mode === 'ai') c.join ? this.joinStep(c, dt) : this.aiStep(c, dt); else if (c.mode === 'loose' || c.mode === 'parked') { if (Math.abs(c.vx) + Math.abs(c.vz) > .05 || Math.abs(c.yr) > .02) { c.drive(dt, 0, 0, c.mode === 'parked' || this.rolling(c)); } c.t += dt; if (c.mode === 'loose' && c.t > (c.trip ? 1.4 : 3.2) && c.path && !(c.knock > 0)) this.rejoin(c); } else if (c.mode === 'police' || c.mode === 'flee' || c.mode === 'race') c.brain?.(dt); }
    // vehicle against vehicle (keep AI cars from ever sitting inside each other)
    const L = this.cars; for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j]; if (a.mode === 'net' && b.mode === 'net' || Math.abs(a.x - b.x) > 12 || Math.abs(a.z - b.z) > 12) continue; if (Math.hypot(a.x - b.x, a.z - b.z) > a.rad + b.rad) continue; if (a.mode === 'ai' && b.mode === 'ai') { this.separateAI(a, b); continue; } this.pair(a, b); }
    this._df = ((this._df || 0) + 1) & 3;
    for (const c of L) { c.sync(dt); c.v.group.visible = c.dist < 420; if (c.dist < 45 && (c.mode === 'ai' || c.mode === 'player') && SZ.sno.value > .4 && !LEAN) this.vapour(c, dt); if (c.hurt?.eng > .12 && c.dist < 70) this.steam(c, dt); if (c.dist < 260) c.lights(night); if (c.driver && c.dist < 90) { const av = c.driver._avatar, lv = c.dist < 14 ? 0 : c.dist < 32 ? 1 : 2; if (av && av.lodLevel !== lv) av.applyLod(lv); if (c.dist < 14 || (c.dist < 32 ? (this._df & 1) === 0 : this._df === 0)) { c.driver.update((c.driver._acc || 0) + dt, { speed: Math.abs(c.sp ?? c.speed), state: c.spec.twoWheeler || c.id === 'chakdo' ? 'ride' : 'drive', talking: c.driver.talk > 0 }); c.driver._acc = 0; if (av) av.root.userData.skipBones = 0; } else { c.driver._acc = (c.driver._acc || 0) + dt; if (av) av.root.userData.skipBones = 1; } } }
  }
  // a holed radiator: steam from under the bonnet, more of it the worse the engine is; a dead one smokes dark for a long time
  steam(c, dt) {
    const e = c.v.hurt.eng; if ((c.puff2 = (c.puff2 || 0) - dt) > 0) return; c.puff2 = .17 - .1 * e; const s = Math.sin(c.yaw), k = Math.cos(c.yaw), f = c.spec.length / 2 - .5, q = (Math.random() - .5) * c.spec.width * .55, dark = e >= .95 && Math.random() < .55;
    this.G.fx.emit(c.x + s * f + k * q, c.spec.height * .55, c.z + k * f - s * q, (c.vx || 0) * .4 + (Math.random() - .5) * .4, .8 + Math.random() * .6, (c.vz || 0) * .4 + (Math.random() - .5) * .4, dark ? .3 : .2, dark ? 2.4 : 1.5, dark ? .3 : .2 + .16 * e, dark ? 3 : 5, -.25);
  }
  // warm exhaust turning to fog behind a running engine: thick while it waits, torn thin once it moves
  vapour(c, dt) { if (c.spec.twoWheeler || this.G.inside || (c.puff = (c.puff || 0) - dt) > 0) return; const v = Math.hypot(c.vx || 0, c.vz || 0); if (v > 14) return; c.puff = v < 2 ? .11 : .07; const s = Math.sin(c.yaw), k = Math.cos(c.yaw), b = c.spec.length / 2 + .08, side = c.spec.width * .28, r = Math.random() - .5; this.G.fx.emit(c.x - s * b - k * side, .34, c.z - k * b + s * side, -s * .7 + r * .25, .18 + Math.random() * .2, -k * .7 + r * .25, .13, v < 2 ? 1.5 : .9, v < 2 ? .16 : .09, 5, -.12); }
  // a shunted car rolling at a closed barrier: whoever is in it stands on the brake
  rolling(c) { const RL = this.G.rail, v = Math.hypot(c.vx, c.vz); return !!(RL?.shut.length && v > .3 && !RL.blocked(c.x, c.z, -3, RL.crossings) && RL.edge(d => ({ x: c.x + c.vx / v * d, z: c.z + c.vz / v * d }), c.rad + v * v / 6 + 2) !== null); }
  separateAI(a, b) {
    const as = Math.sin(a.yaw), ac = Math.cos(a.yaw), bs = Math.sin(b.yaw), bc = Math.cos(b.yaw), R = a.r + b.r;
    for (const i of a.cs) for (const j of b.cs) {
      const dx = b.x + bs * j - a.x - as * i, dz = b.z + bc * j - a.z - ac * i, d = Math.hypot(dx, dz);
      if (d >= R || d < 1e-4) continue;
      const nx = dx / d, nz = dz / d, o = (R - d) * .52;
      a.x -= nx * o; a.z -= nz * o; b.x += nx * o; b.z += nz * o;
      if (a.sense) a.sense.path = null;
      if (b.sense) b.sense.path = null;
      // slow whichever car is behind so it opens a clean gap instead of pushing through
      const fwd = dx * as + dz * ac;
      if (fwd > 0) { if (a.sp > b.sp) a.sp = Math.max(0, b.sp - .5); a.d = Math.max(0, a.d - o * .8); }
      else if (fwd < 0) { if (b.sp > a.sp) b.sp = Math.max(0, a.sp - .5); b.d = Math.max(0, b.d - o * .8); }
      return;
    }
  }
  rejoin(c) { if (c.hurt?.eng > .55 && !c.trip) { c.mode = 'parked'; c.path = null; c.ind = 2; c.t = 0; return; } if (c.trip && c.trip.replan(c)) { c.ghost = 5; return; } const q = this.G.roads.near(c.x, c.z, e => e.main); if (!q || q.d > 14) { c.t = 0; c.mode = 'parked'; return; } const dir = q.e.one || Math.sin(c.yaw) * sampleEdge(q.e, q.s, A).dx + Math.cos(c.yaw) * A.dz > 0 ? 1 : -1; c.path = new RoadPath(this.G.M, q.e, dir, clamp(q.s, 4, q.e.len - 4), Math.random()); c.d = 0; c.sp = 0; c.acc = 0; c.lat = c.latV = c.latT = 0; c.join = 12; c.mode = 'ai'; c.t = 0; }
  pair(a, b) { if (a.trip && a.ghost > 0 || b.trip && b.ghost > 0) return; const t = box(a, b); if (!t) return;
    if (a.sense) a.sense.path = null;
    if (b.sense) b.sense.path = null;
    const { nx, nz } = t, ma = a.spec.mass, mb = b.spec.mass, M = ma + mb; if ((a.vx - b.vx) * nx + (a.vz - b.vz) * nz > 1.2) for (const q of [a, b]) if (q.mode === 'ai') { q.mode = 'loose'; q.t = 0; q.join = 0; } // merely touching knocks nobody off the road
    a.x -= nx * t.o * mb / M; a.z -= nz * t.o * mb / M; b.x += nx * t.o * ma / M; b.z += nz * t.o * ma / M; const rv = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz, own = a.mode === 'player' ? a.vx * nx + a.vz * nz : -(b.vx * nx + b.vz * nz);
    const J = impulse(a, b, nx, nz, t.x, t.z); if (!J) return; const v = J / M * (ma + mb) * (1 / ma + 1 / mb) / 1.1, fault = own > 2.5 && own > v * .5;
    const K = 1.3 + .35 * clamp(1 - t.w / .8, 0, 1); // only part of each front takes the blow, so it gives way deeper there than against a wall
    const crush = (a.hit(J / ma * K, t.x, t.z, -nx, -nz, t.w) || 0) + (b.hit(J / mb * K, t.x, t.z, nx, nz, t.w) || 0); a.x += nx * crush * mb / M; a.z += nz * crush * mb / M; b.x -= nx * crush * ma / M; b.z -= nz * crush * ma / M; if (v > 3 && (a.mode === 'player' || b.mode === 'player')) { const o2 = a.mode === 'player' ? b : a; if (o2.mode !== 'parked' && !o2.raged) { o2.raged = 1; setTimeout(() => o2.raged = 0, 5000); setTimeout(() => this.G.bark(o2, this.G.lines.pick('crash')), 300 + Math.random() * 1100); this.G.horn(o2); if (v > 5) this.G.brain.did(`the player crashed the ${this.G.player.car?.spec.en || 'car'} into another car`); } if (fault && !this.G.race?.on && !o2.net) { if (o2.id === 'police') this.G.crime(1.2); else if (v > 7) this.G.crime(.5); } } }
}
// ---------- pedestrians
const HURT = [{ gu: 'ઓય મારી કમર! જોઈને ચલાવ ને ભઈ!', en: 'Oi, my back! Watch where you drive, man!' }, { gu: 'અરે મારી નાખ્યો! આંખો ક્યાં છે તારી?', en: 'You nearly killed me! Where are your eyes?' }, { gu: 'ઓ બાપ રે, મારો પગ! કોઈ એમ્બ્યુલન્સ બોલાવો!', en: 'My leg! Somebody call an ambulance!' }, { gu: 'ફૂટપાથ પર પણ શાંતિ નથી! લાઇસન્સ કોણે આપ્યું તને?', en: 'No peace even on the sidewalk! Who gave you a licence?' }];
// Walkers keep to the pavement beside the kerb and only leave it at a junction, straight across.
const ROAD = e => e.c <= 3, WALK = 1.55, FP = {};
export class FootPath {
  constructor(M, R, e, dir, s, side) { this.M = M; this.R = R; this.e = e; this.dir = dir; this.s = s; this.side = side; this.p = []; this.cross = []; this.len = 0; this.i = 1; this.push(...this.spot(e, dir, s, side)); this.ok = kerbDist(R, this.p[0][0], this.p[0][1], 3) > .3; }
  // s metres along the edge in the direction of travel, side +1 is the walker's right
  spot(e, dir, s, side) { const q = sampleEdge(e, dir > 0 ? s : e.len - s, FP), o = (e.w / 2 + WALK) * side; this.ux = q.dx * dir; this.uz = q.dz * dir; return [q.x - this.uz * o, q.z + this.ux * o]; }
  clearOf(a, b) { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1])); for (let i = 1; i <= n; i++) if (kerbDist(this.R, a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, 3) < .3) return false; return true; }
  cw(e, n) { return Math.min(this.M.adj[n].length >= 3 ? this.M.nr[n] + 2.3 : 3, e.len * .45); }
  // round the pavement from one road to the next, through the corner where the two kerb lines meet
  corner(A, B, k, n, pts) {
    const a = this.spot(A, A.a === n ? 1 : -1, this.cw(A, n), k), ax = this.ux, az = this.uz, b = this.spot(B, B.a === n ? 1 : -1, this.cw(B, n), -k), bx = this.ux, bz = this.uz, cr = ax * bz - az * bx;
    if (Math.abs(cr) > .25) { const t = ((b[0] - a[0]) * bz - (b[1] - a[1]) * bx) / cr, u = ((b[0] - a[0]) * az - (b[1] - a[1]) * ax) / cr; if (Math.abs(t) < 25 && Math.abs(u) < 25) pts.push([a[0] + ax * t, a[1] + az * t]); }
    pts.push(b);
  }
  junction(n) {
    const M = this.M, from = this.e, arms = (M.arms ||= new Map()); let L = arms.get(n); if (!L) arms.set(n, L = [...M.adj[n]].map(e => [e, armYaw(e, n)]).sort((a, b) => a[1] - b[1]).map(a => a[0]));
    const N = L.length, i0 = L.indexOf(from), k0 = -this.side; if (N < 2 || i0 < 0) return false;
    const r = Math.random(), first = N < 3 ? 0 : r < .45 ? 0 : r < .6 ? 1 : r < .8 ? 2 : 3, plans = N < 3 ? ['C'] : ['C', 'XC', 'CX', 'CXC'];
    for (let t = 0; t < plans.length; t++) {
      let i = i0, k = k0; const legs = [], a = this.spot(from, from.a === n ? 1 : -1, this.cw(from, n), k); let at = a, good = this.clearOf(this.p.at(-1), a);
      for (const m of plans[(first + t) % plans.length]) {
        const pts = []; if (m === 'C') { const j = (i + k + N) % N; if (isExpressway(M, L[j])) { good = false; break; } this.corner(L[i], L[j], k, n, pts); for (const q of pts) { if (!this.clearOf(at, q)) good = false; at = q; } i = j; k = -k; }
        else { const e = L[i]; if (e.len < 9 || isExpressway(M, e)) good = false; const b = this.spot(e, e.a === n ? 1 : -1, this.cw(e, n), -k); if (kerbDist(this.R, b[0], b[1], 3) < .3 || Math.hypot(b[0] - at[0], b[1] - at[1]) > 32) good = false; pts.push(b); at = b; k = -k; }
        if (!good) break; legs.push({ pts, arm: m === 'X' ? L[i] : null });
      }
      if (!good || L[i] === from || isExpressway(M, L[i])) continue;
      this.push(a[0], a[1]);
      for (const leg of legs) { const d0 = this.len, q = this.p.at(-1); for (const p of leg.pts) this.push(p[0], p[1]); if (leg.arm) { const b = leg.pts[0], cl = signalMap(M).at.get(n); this.cross.push({ d0, d1: this.len, node: n, ph: phaseOf(cl, armYaw(leg.arm, n)), x: (q[0] + b[0]) / 2, z: (q[1] + b[1]) / 2 }); } }
      this.e = L[i]; this.dir = L[i].a === n ? 1 : -1; this.side = k; this.s = this.cw(L[i], n); return true;
    }
    return false;
  }
  // one more stretch of pavement; where it cannot go on safely the walker turns back
  extend() {
    const e = this.e, n = this.dir > 0 ? e.b : e.a, end = e.len - this.cw(e, n), s0 = this.s; let blocked = false;
    for (let s = s0 + 4; s0 < end; s += 4) { const t = Math.min(s, end), b = this.spot(e, this.dir, t, this.side); if (!this.clearOf(this.p.at(-1), b)) { blocked = true; break; } this.push(b[0], b[1]); this.s = t; if (t >= end) break; }
    if (blocked || !this.junction(n)) { this.s = e.len - this.s; this.dir = -this.dir; this.side = -this.side; }
  }
  trim(d) { let k = 0; while (k < this.p.length - 2 && this.p[k + 1][2] < d - 14) k++; if (k > 30) { this.p.splice(0, k); this.i = Math.max(1, this.i - k); } while (this.cross.length && this.cross[0].d1 < d - 14) this.cross.shift(); }
}
FootPath.prototype.push = RoadPath.prototype.push; FootPath.prototype.at = RoadPath.prototype.at;
export class Peds {
  walkers = new Walkers();
  constructor(G) { this.G = G; this.list = []; this.t = 0; this._walk = e => e.c <= 3 && !isExpressway(G.M, e); this._cap = 0; }
  // more people on shopping streets and near bus stops, few on urban highways, none on expressways/Ring Road
  localCap(x, z) {
    const G = this.G, q = G.roads.near(x, z, e => e.c <= 3, 2);
    if (!q) return 0;
    if (isExpressway(G.M, q.e)) {
      const alt = G.roads.near(x, z, this._walk, 1);
      if (!alt || alt.d > 65) return 0;
    }
    let signs = 0, stops = 0;
    const tx = Math.floor(x / TILE), tz = Math.floor(z / TILE);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const t = G.city?.T?.get((tx + i) + ',' + (tz + j));
      if (t?.s) signs += t.s.length;
    }
    for (const t of G.props?.tiles.values() || []) for (const p of t) if (p.id === 'busstop' && Math.hypot(p.x - x, p.z - z) < 120) stops++;
    const base = G.sky.w.wind > .8 ? G.q.peds * .5 : G.q.peds;
    if (signs >= 4 || stops >= 2) return Math.round(base);
    if (q.e.c === 0) return Math.max(2, Math.round(base * .35));
    return Math.round(base * (signs > 0 || stops > 0 ? .85 : .65));
  }
  footPath(x, z, dir) { const G = this.G, q = G.roads.near(x, z, this._walk); if (!q || q.e.len < 6) return null; const t = sampleEdge(q.e, q.s, A), right = (x - q.x) * -t.dz + (z - q.z) * t.dx > 0 ? 1 : -1; return new FootPath(G.M, G.roads, q.e, dir, clamp(dir > 0 ? q.s : q.e.len - q.s, 1, q.e.len - 1), right * dir); }
  // people who are not going anywhere yet: at a bus stop or looking in a shop window
  stander(near, far, want) {
    const G = this.G, F = G.focus, stop = Math.random() < .5; let x, z, yaw;
    if (stop) { const all = []; for (const t of G.props?.tiles.values() || []) for (const p of t) if (p.id === 'busstop') { const d = Math.hypot(p.x - F.x, p.z - F.z); if (d > near && d < far) all.push(p); } if (!all.length) return null; const b = pick(all); x = b.x + Math.sin(b.ry) * 1.1 + rnd(.9, -.9); z = b.z + Math.cos(b.ry) * 1.1 + rnd(.9, -.9); yaw = b.ry; }
    else {
      // search signs in local tiles rather than sampling the whole city
      const local = [], tx = Math.floor(F.x / TILE), tz = Math.floor(F.z / TILE);
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const t = G.city?.T?.get((tx + i) + ',' + (tz + j)); if (t?.s?.length) for (const s of t.s) local.push(s); }
      if (!local.length) return null;
      for (let k = 0; k < 12 && x === undefined; k++) { const s = pick(local), sx = s[0] / 10, sz = s[1] / 10, d = Math.hypot(sx - F.x, sz - F.z); if (d < near || d > far) continue; const q = G.roads.near(sx, sz, this._walk); if (!q || q.d < 1 || q.d > 30) continue; const o = q.e.w / 2 + 2.35; x = q.x + (sx - q.x) / q.d * o; z = q.z + (sz - q.z) / q.d * o; yaw = Math.atan2(sx - q.x, sz - q.z); }
    }
    if (x === undefined || kerbDist(G.roads, x, z, 3) < .5 || G.walls.inside(G.M, x, z) || this.list.some(p => Math.hypot(p.x - x, p.z - z) < .8)) return null;
    const p = this.make(null, x, z, yaw, want); p.st = 'wait'; p.wait = rnd(90, 25); return p;
  }
  spawn(near, far, want) {
    const G = this.G, F = G.focus; if (!want && near > 10 && Math.random() < .32) { const p = this.stander(near, far); if (p) return p; }
    for (let k = 0; k < 10; k++) { const a = rnd(6.28), d = rnd(far, near), q = G.roads.near(F.x + Math.sin(a) * d, F.z + Math.cos(a) * d, this._walk); if (!q || q.e.len < 14) continue; if (q.e.c === 0 && Math.random() < .65) continue; const path = new FootPath(G.M, G.roads, q.e, Math.random() < .5 ? 1 : -1, clamp(q.s, 5, q.e.len - 5), Math.random() < .5 ? 1 : -1); if (!path.ok) continue; path.extend(); path.at(.5, A); path.at(1.5, B); if (G.walls.inside(G.M, A.x, A.z)) continue; const p = this.make(path, A.x, A.z, Math.atan2(B.x - A.x, B.z - A.z), want);
      if (!want && near > 10) {
        const tk = Math.floor(A.x / TILE) + ',' + Math.floor(A.z / TILE), areas = G.M.areasIn ? G.M.areasIn(tk) : [];
        if (Math.random() < .16 && areas.some(q => q.k === 'p' && pip(A.x, A.z, q.p))) { p.sp = rnd(3.2, 2.7); p.phone = false; }
        else if (this.list.length < (this._cap || G.q.peds) && Math.random() < .28) {
          const sx = Math.sin(p.yaw), cz = Math.cos(p.yaw), mx = A.x - cz * .65 - sx * .4, mz = A.z + sx * .65 - cz * .4;
          if (kerbDist(G.roads, mx, mz, 3) > .35 && !G.walls.inside(G.M, mx, mz)) { const m = this.make(path, mx, mz, p.yaw); m.lead = p; m.sp = p.sp; m.d = p.d - .1; p.off = -.35; m.off = .4; p.mate = m; }
        }
      }
      return p; }
  }
  make(path, x, z, yaw, want) { const G = this.G, seed = Math.floor(rnd(1e6)), c = G.takeChar(null, seed, want), old = (c.look?.age || 30) > 58; const k = c.walk, p = { c, path, d: .5, x, z, yaw, sp: k ? k.sp * rnd(1.08, .92) : old ? rnd(1.05, .75) : rnd(1.55, 1.1), off: rnd(.35, -.35), st: 'walk', t: 0, y: 0, vy: 0, vx: 0, vz: 0, seed, idle: rnd(60, 12), phone: k ? k.arms === 'phone' : Math.random() < .14, eye: new THREE.Vector3() }; G.scene.add(c.group); this.list.push(p); return p; }
  // warm breath hangs in front of a face for a moment on a cold day; it borrows the shared puffs, so it costs nothing extra
  breathe(o, c, x, y, z, yaw, vx, vz, dt) {
    if (SZ.sno.value < .5 || x > 8000 && z > 8000 || (o.br = (o.br ?? rnd(3)) - dt) > 0) return; o.br = rnd(3.8, 2.8);
    const h = y + (c._avatar?.headY || 1.62) - .2, s = Math.sin(yaw), k = Math.cos(yaw);
    for (let i = 0; i < 3; i++) this.G.fx.emit(x + s * (.17 + i * .03), h - i * .006, z + k * (.17 + i * .03), vx + s * rnd(.3, .14) + rnd(.04, -.04), rnd(.1, .03), vz + k * rnd(.3, .14) + rnd(.04, -.04), rnd(.09, .06), rnd(1.3, .8), .16);
  }
  // vx, vz: how the vehicle was moving when it hit
  hurt(p, vx, vz, hard, car) { if (p.st === 'fall') return; p.st = 'fall'; p.cross = false; knock(p, vx, vz, car); if (hard) p.rag.lie += 1.5; this.G.sfx('punch', p); }
  remove(i) { const p = this.list[i]; this.list.splice(i, 1); p.gone = 1; this.G.scene.remove(p.c.group); this.G.giveChar(p.c); }
  // may this walker step off the kerb now: walk signal, or nothing coming within 35 m
  mayCross(X) {
    const G = this.G, lit = signalMap(G.M).at.has(X.node); if (G.smoke?.some(z => Math.hypot(z.x - X.x, z.z - X.z) < z.r + 5)) return false; if (lit && redLeft(G, X.node, X.ph) < (X.d1 - X.d0) / 1.7 + 1.5) return false; const R = lit ? 9 : 35;
    for (const c of G.traffic.cars) { const dx = X.x - c.x, dz = X.z - c.z; if (Math.abs(dx) > R || Math.abs(dz) > R) continue; const v = Math.hypot(c.vx, c.vz), d = Math.hypot(dx, dz); if (v > 1 && d < R && dx * c.vx + dz * c.vz > v * d * .5) return false; }
    return true;
  }
  // a cheap look, four times a second: on the road without a crossing means get to the nearest kerb
  watch(p) {
    const G = this.G; if (p.cross || kerbDist(G.roads, p.x, p.z, 3) > -.15) { p.wd = 0; p.out = false; return; }
    let nx = p.x - HIT.x, nz = p.z - HIT.z, l = Math.hypot(nx, nz); if (l < .2) { nx = -HIT.dz; nz = HIT.dx; l = Math.hypot(nx, nz) || 1; } p.wd = (p.wd || 0) + .25; p.out = true; p.kx = HIT.x + nx / l * (HIT.w / 2 + 1.2); p.kz = HIT.z + nz / l * (HIT.w / 2 + 1.2); p.path = null; p.lead = null; p.xc = null;
  }
  update(dt) {
    const G = this.G, F = G.focus, P = G.player; this.t -= dt; if (!P.car && !P.ride && G.me) this.breathe(P, G.me, P.x, P.y, P.z, P.yaw, P.vx || 0, P.vz || 0, dt); if (this.t < 0) { this.t = .35; if (Math.hypot(F.x - (this._cx ?? 1e9), F.z - (this._cz ?? 1e9)) > 20) { this._cx = F.x; this._cz = F.z; this._cap = this.localCap(F.x, F.z); } if (this.list.length < this._cap) this.spawn(45, 110); }
    for (let i = this.list.length - 1; i >= 0; i--) { const p = this.list[i], d = Math.hypot(p.x - F.x, p.z - F.z); p.near = d < 60; p.dist = d; if (d > 140 || p.wd > 2 && d > 80) { this.remove(i); continue; }
      if (G.entry?.has(p.c)) continue; p.t -= dt; let st = 'idle', sp = 0, rag = null, look = d < 5 ? G.headPos : undefined; if (p.st === 'fall') { const was = p.rag; rag = was && tumble(p, dt, G.walls, G.surface(p.x, p.z).grip); if (p.rag?.thud) { p.rag.thud = 0; if (d < 40) G.sfx('step_snow', p); for (let k = 0; k < 5; k++) G.fx.emit(p.x + rnd(.6, -.6), .06, p.z + rnd(.6, -.6), rnd(.7, -.7), rnd(.6, .1), rnd(.7, -.7), .4, .8, .2, G.fx.dirt, 1.4); } st = rag ? 'tumble' : 'idle'; look = undefined; if (!rag) { p.st = 'flee'; p.t = rnd(6, 3); p.vx = p.vz = 0; p.path = null; p.kT = 0; if (was && !was.soft) p.limp = clamp(was.v * 3, 9, 30); G.fight.risen(p); } }
      else if (p.st === 'fight') { sp = G.fight.mind(p, dt); st = 'fight'; }
      else {
        let ax = 0, az = 0, run = 0; if (p.near) for (const c of G.traffic.cars) { const cd = Math.abs(c.x - p.x) + Math.abs(c.z - p.z); if (cd > 30) continue; const v = Math.hypot(c.vx, c.vz), sn = Math.sin(c.yaw), cs = Math.cos(c.yaw), dx = p.x - c.x, dz = p.z - c.z, f = dx * sn + dz * cs, l = dx * cs - dz * sn; if (Math.abs(f) < c.spec.length / 2 + .22 && Math.abs(l) < c.r + .24) { if (v > 1.6 && c.mode !== 'ai') { this.hurt(p, c.vx, c.vz, v > 9, c); const k = 1 - Math.min(.12, 75 / (c.spec.mass || 1200)); c.vx *= k; c.vz *= k; if (c.mode === 'player') { G.jolt(v * .35, -Math.sign(f) * sn, -Math.sign(f) * cs); G.crime(v > 7 ? 1 : .6); G.brain.did('the player hit someone on foot with the car'); setTimeout(() => G.bark(p, G.lines.pick(HURT)), 700 + Math.random() * 600); } break; } const s = Math.sign(l) || 1; p.x += cs * s * dt * 2; p.z -= sn * s * dt * 2; } else if (v > 5 && c.mode !== 'ai' && f * Math.sign(c.fwd ?? c.sp ?? 1) > 0 && Math.abs(f) < v * 1.25 + 3 && Math.abs(l) < c.r + .95) { const s = Math.sign(l) || 1; ax = cs * s; az = -sn * s; run = 1; } }
        if (p.st !== 'fall') {
          p.kT = (p.kT || 0) - dt; const tick = p.kT < 0; if (tick) { p.kT = .25; this.watch(p); }
          const Z = G.smoke && p.seed % 3 === 0 && !p.cross && !run && p.st !== 'flee' && G.smoke.find(z => { const q = Math.hypot(z.x - p.x, z.z - p.z); return q < z.r + 24 && q > z.r - 2; });
          if (Z) { p.yaw += angd(p.yaw, Math.atan2(Z.x - p.x, Z.z - p.z)) * Math.min(1, dt * 4); st = 'film'; p.vx = p.vz = 0; } else if (p.st === 'talk' && p.t > 0 && !run) { p.yaw += angd(p.yaw, Math.atan2(P.x - p.x, P.z - p.z)) * Math.min(1, dt * 5); st = 'talk'; p.vx = p.vz = 0; p.cross = false; } else {
            if (p.st === 'talk') { p.st = 'walk'; } const flee = p.st === 'flee' && p.t > 0; if (p.st === 'flee' && !flee) p.st = 'walk'; if (p.st === 'wait' && ((p.wait -= dt) < 0 || p.out)) p.st = 'walk';
            if (p.st === 'garba') { st = 'garba'; p.vx = p.vz = 0; } else if (p.st === 'wait' && !run) { p.vx = p.vz = 0; } else {
              let tx = p.x, tz = p.z, pace = flee ? 4.2 : p.phone && !p.c.walk ? p.sp * .8 : p.sp; let L = p.lead; if (L && (L.gone || L.st !== 'walk' || L.path !== p.path)) { L = p.lead = null; p.path = null; }
              if (p.out) { tx = p.kx; tz = p.kz; pace = Math.max(pace, 2); p.cross = false; }
              else {
                if (!p.path) { p.path = this.footPath(p.x, p.z, Math.random() < .5 ? 1 : -1); p.d = .5; p.xc = null; p.hold = 0; if (!p.path) { if (p.dist > 50) this.remove(i); continue; } }
                const path = p.path; for (let k = 0; k < 4 && path.len - p.d < 10; k++) path.extend();
                if (L) pace = clamp((L.v || 0) + (L.d - p.d) * .8, 0, 2.6);
                let X = null; for (let k = 0; k < path.cross.length; k++) { const c = path.cross[k]; if (p.d < c.d1 - .2) { if (p.d + 2 > c.d0) X = c; break; } }
                p.cross = false; let limit = 1e9;
                if (!X) { p.xc = null; p.hold = 0; }
                else if (p.xc !== X) { if (L && L.xc === X) p.xc = X; else if (p.d > X.d0 - .4 && tick && this.mayCross(X)) p.xc = X; else { limit = X.d0 + .5; if (p.d > limit - .3) { pace = 0; if ((p.hold += dt) > 30) { p.path = null; p.hold = 0; continue; } } } }
                const crossing = X && p.xc === X && p.d > X.d0 - .3; if (crossing) { p.cross = true; if (!flee) pace = Math.max(p.sp * 1.35, 1.9); }
                path.at(Math.min(p.d, limit), A); path.at(Math.min(p.d + 1.4, limit), B); let dx = B.x - A.x, dz = B.z - A.z, l = Math.hypot(dx, dz);
                if (l < .25) { if (limit > 1e8) p.d += .6; path.at(p.d + 1.4, B); dx = B.x - A.x; dz = B.z - A.z; l = Math.hypot(dx, dz); }
                const ux = l > 1e-3 ? dx / l : Math.sin(p.yaw), uz = l > 1e-3 ? dz / l : Math.cos(p.yaw); tx = B.x - uz * p.off; tz = B.z + ux * p.off; const e = (p.x - A.x) * ux + (p.z - A.z) * uz; p.d += clamp(e, 0, pace * 1.5 * dt); if (Math.hypot(A.x - p.x, A.z - p.z) > 4) { p.path = null; p.lead = null; tx = p.x; tz = p.z; }
                // now and then someone stops to look at a phone or just stand, never in the road
                p.idle -= dt; if (p.idle < 0) { p.idle = rnd(80, 25); p.pz = rnd(7, 2.5); } if (p.pz > 0) p.pz -= dt; if (p.pz > 0 && !flee && !X && !L) pace = 0;
                if (p.path && !L && p.path.p.length > 60) p.path.trim(p.d);
              }
              let wx = tx - p.x, wz = tz - p.z; const wl = Math.hypot(wx, wz) || 1; wx /= wl; wz /= wl;
              // step around people and posts, always passing on the right
              if (p.near && pace > .2 && !p.cross && !p.out) { const av = (ox, oz, R) => { const dx = ox - p.x, dz = oz - p.z, f = dx * wx + dz * wz; if (f < 0 || f > R) return; const s = dx * -wz + dz * wx; if (Math.abs(s) > .75) return; const k = (1 - f / R) * (s > .12 ? -1 : 1) * .7; ax += -wz * k; az += wx * k; if (f < .7) pace *= .55; }; for (const o of this.list) if (o !== p && o.lead !== p && p.lead !== o && Math.abs(o.x - p.x) < 2.6 && Math.abs(o.z - p.z) < 2.6) av(o.x, o.z, 2.4); const pi = Math.floor(p.x / 8), pj = Math.floor(p.z / 8), posts = G.props?.posts; if (posts) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const arr = posts.get(cellKey(pi + a, pj + b)); if (arr) for (const q of arr) av(q[0], q[1], 1.8 + q[2]); } if (!P.car) av(P.x, P.z, 2.2); }
              if (run) { wx = ax; wz = az; pace = 3.9; } else { wx += ax; wz += az; const q = Math.hypot(wx, wz) || 1; wx /= q; wz /= q; } if (p.limp > 0) { p.limp -= dt; pace = Math.min(pace, 1 + Math.max(0, pace - 1) * (1 - limpOf(p))); } const k = 1 - Math.exp(-dt * (run ? 9 : 4.5)); p.vx += (wx * pace - p.vx) * k; p.vz += (wz * pace - p.vz) * k; const bx = p.x, bz = p.z; p.x += p.vx * dt; p.z += p.vz * dt; G.walls.push(p, .3); G.hitPost(p, .28); sp = dt > 0 ? Math.min(pace + .6, Math.hypot(p.x - bx, p.z - bz) / dt) : 0; p.v = sp; if (pace > .5 && !p.cross && !p.out) { if (p.stkT === undefined) { p.stkT = 0; p.ax = p.x; p.az = p.z; } if ((p.stkT += dt) > 2.4) { if (Math.hypot(p.x - p.ax, p.z - p.az) < .45) { p.path = null; p.lead = null; p.hold = 0; } p.stkT = 0; p.ax = p.x; p.az = p.z; } } else p.stkT = undefined; if (sp > .25) { const dy = angd(p.yaw, Math.atan2(p.vx, p.vz)); p.yaw += clamp(dy * (1 - Math.exp(-dt * 6)), -(run ? 9 : 3.4) * dt, (run ? 9 : 3.4) * dt); } st = sp > 2.6 ? 'run' : sp > .12 ? 'walk' : 'idle'; } } } }
      // phone users keep their eyes on the screen
      if (p.phone && p.st !== 'fall' && p.st !== 'fight' && p.st !== 'talk' && !p.cross && d < 45) look = p.eye.set(p.x + Math.sin(p.yaw) * .45, .85, p.z + Math.cos(p.yaw) * .45);
      if (d < 30 && p.st !== 'fall') this.breathe(p, p.c, p.x, p.y, p.z, p.yaw, p.vx, p.vz, dt);
      const g = p.c.group; g.visible = d < 120; g.position.set(p.x, p.y, p.z); g.rotation.y = p.yaw; p.skip = (p.skip || 0) + dt; if (d < 45 || (p.f = !p.f)) { p.c.update(p.skip, { speed: sp, state: st, talking: p.st === 'talk' && G.talk?.who === 'npc', look, rag, fight: p.fi, hurt: st === 'fight' ? 0 : limpOf(p) }); this.walkers.update(p, G); p.skip = 0; } else if (p.c._avatar) { p.c._avatar.root.userData.skipBones = 1; }
      if (d < 7 && st === 'walk' && !P.car && !p.said && Math.random() < dt * .045) { p.said = 1; setTimeout(() => p.said = 0, 40000 + Math.random() * 60000); G.bark(p, G.lines.pick('street', { f: p.c?.look?.gender === 'f' })); }
    }
  }
}
// ---------- police
export class Police {
  constructor(G) { this.G = G; this.heat = 0; this.stars = 0; this.t = 0; this.hide = 0; this.bust = 0; this.sayT = 0; this._cars = []; }
  crime(v) { this.heat = Math.min(5, this.heat + v); const s = Math.min(5, Math.floor(this.heat + .001)); if (s > this.stars) { this.stars = s; this.G.hud.stars(s); if (s === 1) { this.G.brain.did('the police started looking for the player'); setTimeout(() => this.stars && this.G.bark(null, this.G.lines.pick('wanted', {}), 'constable'), 600 + Math.random() * 1800); } } this.hide = 0; }
  set(n) { this.heat = Math.max(this.heat, n); this.stars = Math.max(this.stars, n); this.hide = 0; this.G.hud.stars(this.stars); }
  clear() { this.heat = this.stars = 0; this.hide = 0; this.bust = 0; this.G.hud.stars(0); for (const c of this.cars()) { c.siren = false; this.G.traffic.rejoin(c); } this.G.siren(false); }
  cars() { const o = this._cars; o.length = 0; for (const c of this.G.traffic.cars) if (c.mode === 'police') o.push(c); return o; }
  update(dt) {
    const G = this.G; if (!this.stars) { this.seen = 0; this.age = 0; this.heat = Math.max(0, this.heat - dt * .06); return; } const L = this.cars(), P = G.focus; let near = 1e9; this.t -= dt; if (L.length < Math.min(1 + Math.floor(this.stars * .6), 4) && this.t < 0) { this.t = 5.5 - this.stars * .4; const c = G.traffic.spawnAI(100, 155, 'police'); if (c) { c.mode = 'police'; c.siren = true; c.keep = false; c.stuck = 0; c.rt = 0; c.brain = dt => this.chase(c, dt); } }
    for (const c of L) near = Math.min(near, c.dist); G.siren(near < 170, L.reduce((a, c) => !a || c.dist < a.dist ? c : a, null));
    const v = G.player.car ? Math.abs(G.player.car.speed) : Math.hypot(G.player.vx || 0, G.player.vz || 0); if (near < (G.player.car ? 7.5 : 6.5) && v < 1.8) { this.bust += dt; if (this.bust > 4.6) { this.bust = 0; G.busted(); return; } } else this.bust = Math.max(0, this.bust - dt * 2); this.sayT -= dt; if (near < 26 && this.sayT < 0) { this.sayT = rnd(24, 9); G.bark(L[0], G.lines.pick('chase', {}), 'constable'); }
    this.age = (this.age || 0) + dt; if (near < 60) this.seen = 1; if (near > 48 && (this.seen || this.age > 25)) this.hide += dt * (near > 120 ? 1.8 : 1); else this.hide = Math.max(0, this.hide - dt * .35); G.hud.cool(this.hide > 1.5); if (this.hide > 2.6 + this.stars * .5) { this.hide = 0; this.stars--; this.heat = this.stars; G.hud.stars(this.stars); if (!this.stars) { this.clear(); G.brain.did('the player got away from the police'); if (Math.random() < .6) G.bark(null, G.lines.pick('lost'), 'constable'); } }
  }
  chase(c, dt) { const G = this.G, T = G.player.car || G.player; let tx = T.x + (T.vx || 0) * .5, tz = T.z + (T.vz || 0) * .5; const d = Math.hypot(tx - c.x, tz - c.z); c.rt -= dt; if (d > 32) { if (c.rt < 0) { c.rt = 1.6 + Math.random(); c.route = G.router?.route(c.x, c.z, tx, tz, true)?.pts || null; c.ri = 1; } const r = c.route; if (r) { while (c.ri < r.length / 2 - 1 && Math.hypot(r[c.ri * 2] - c.x, r[c.ri * 2 + 1] - c.z) < 11) c.ri++; tx = r[c.ri * 2]; tz = r[c.ri * 2 + 1]; } } steerTo(c, dt, tx, tz, d < 9 && Math.hypot(T.vx || 0, T.vz || 0) < 2 ? 0 : d < 14 ? Math.max(5, Math.hypot(T.vx || 0, T.vz || 0) + 5) : 13.5 + this.G.police.stars * 2.3); }
}
export function steerTo(c, dt, tx, tz, want) { const dy = angd(c.yaw, Math.atan2(tx - c.x, tz - c.z)), f = c.speed; if (c.rev > 0) { c.rev -= dt; c.drive(dt, -1, -Math.sign(dy), false); return; } if (Math.abs(f) < .7 && want > 2) { c.stuck = (c.stuck || 0) + dt; if (c.stuck > 1.3) { c.stuck = 0; c.rev = 1.1; } } else c.stuck = 0; const w = want * (Math.abs(dy) > .9 ? .32 : Math.abs(dy) > .4 ? .6 : 1); c.drive(dt, f < w ? 1 : f > w + 3 ? -1 : 0, clamp(dy * 2.4, -1, 1), Math.abs(dy) > 1.2 && f > 9, 1.12); }
