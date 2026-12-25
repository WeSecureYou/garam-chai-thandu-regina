// The tuning bench: what each setting on the player's own car does in the driving model, and the page that changes it.
import { driveProfile, driveIndex } from './cabinfx.js';
import { VEHICLES } from './vehicles.js';
import { Car, clamp } from './actors.js';

import { X } from './lifeui.js';
import { money } from './life.js';
import './setup.css';

const GEARS = { c7: 7, gtr: 6, r8: 7, urus: 8, ghost: 8, f1: 8, m5: 8, m3c: 7, m2c: 7, m4c: 8, x5m: 8, gt63: 9, g63: 9, rs6: 8, p911: 8, huracan: 7, m3: 6 };
const REDLINE = { c7: 6600, gtr: 7000, r8: 8500, urus: 6800, ghost: 6500, m5: 7200, m3: 7600, m3c: 7600, m4c: 7500, m2c: 7600, x5m: 7200, gt63: 7000, g63: 7000, rs6: 6800, p911: 7500, huracan: 8500, f1: 12000, sedan: 6800, hatch: 6200, suv: 6500, pickup: 6000, bike: 6500, scooter: 8500, rickshaw: 5500, chakdo: 4000, tempo: 4500, truck: 2600, bus: 2600, citybus: 2600, plow: 2600 };
const NA = new Set(['huracan', 'f1', 'm3', 'bike', 'scooter']);
// share of peak power against rpm / stock redline
const PT = [[0, 0], [.15, .14], [.32, .45], [.5, .7], [.68, .93], [.85, 1], [.93, 1], [1, .96], [1.1, .86], [1.3, .6]];
const PN = [[0, 0], [.15, .1], [.32, .29], [.5, .5], [.68, .74], [.85, .95], [.93, 1], [1, .97], [1.1, .86], [1.3, .6]];
const curve = (id, x) => { const T = NA.has(id) ? PN : PT; let i = 1; while (i < T.length - 1 && x > T[i][0]) i++; const [a, p] = T[i - 1], [b, q] = T[i]; return p + (q - p) * clamp((x - a) / (b - a), 0, 1); };
const stockGears = id => { const s = VEHICLES[id], n = GEARS[id] || (s.twoWheeler || id === 'rickshaw' || id === 'chakdo' ? 4 : 5), a = n > 6 ? .17 : .24; return Array.from({ length: n }, (_, i) => a * Math.pow(1.04 / a, i / (n - 1))); };
const gearFor = (y, vi, m, up) => { let g = 0; while (g < vi.length - 1 && y / vi[g] * m[g] > up) g++; return g; };
const FINAL = 3.15, TALL = .65;

// ---------- the settings. need: [part, stage]; a locked setting always reads its default
const F = (g, k, gu, en, unit, min, max, step, def, need) => ({ g, k, gu, en, unit, min, max, step, def, need });
export const GROUPS = [['eng', X('એન્જિન', 'Engine')], ['gear', X('ગિયરબોક્સ', 'Gearbox')], ['chas', X('ચેસિસ', 'Chassis')], ['tyre', X('ટાયર અને બ્રેક', 'Tyres and brakes')], ['aero', X('એરો', 'Aero')]];
export const open_ = (t, f) => { if (!f.need) return true; const [p, n] = f.need; if (p === 'wing') return t.sus >= 2 || t.wing > 0 || t.rwing > 0; if (p === 'split') return t.sus >= 2 || t.front > 0; return t[p] >= n; };
export function fields(id, t) {
  const s = VEHICLES[id], R = REDLINE[id] || 6500, kf = Math.max(5, Math.round(s.mass * .045)), kr = Math.max(5, Math.round(s.mass * .05)), bar = t.tur > 1 ? 1.3 : 1, n = stockGears(id).length;
  const L = [
    F('eng', 'bar', 'બૂસ્ટ પ્રેશર', 'Boost pressure', 'bar', .6, +(bar + .2).toFixed(1), .05, bar, ['tur', 1]),
    F('eng', 'ign', 'ઇગ્નિશન (૦ સેફ · ૧ ફાસ્ટ · ૨ આક્રમક)', 'Ignition (0 safe · 1 fast · 2 aggressive)', '', 0, 2, 1, 1, ['eng', 1]),
    F('eng', 'rl', 'રેવ લિમિટર', 'Rev limiter', 'rpm', R - 1000, R + 500, 100, R, ['eng', 2]),
    F('eng', 'lc', 'લોન્ચ કંટ્રોલ (૦ = બંધ)', 'Launch control (0 = off)', 'rpm', 0, Math.round(R * .8 / 250) * 250, 250, 0, ['eng', 1]),
    F('eng', 'thr', 'થ્રોટલ રિસ્પોન્સ', 'Throttle response', '%', 30, 100, 5, 100, ['eng', 1]),
    F('eng', 'bur', 'એન્ટી-લેગ / બર્બલ મેપ', 'Anti-lag / burble map', '', 0, 3, 1, t.exh || 0, ['exh', 1]),
    F('gear', 'fin', 'ફાઇનલ ડ્રાઇવ', 'Final drive', ':1', +(FINAL * .85).toFixed(2), +(FINAL * 1.15).toFixed(2), .05, FINAL, ['eng', 1]),
    ...stockGears(id).map((v, i, a) => { const d = +(TALL * a[n - 1] / v).toFixed(2); return F('gear', 'g' + i, `ગિયર ${i + 1}`, `Gear ${i + 1}`, ':1', +(d * .85).toFixed(2), +(d * 1.15).toFixed(2), .01, d, ['eng', 2]); }),
    F('gear', 'st', 'શિફ્ટ ટાઇમ', 'Shift time', 's', .05, .4, .01, n > 6 ? .11 : .3, ['eng', 1]),
    F('gear', 'own', 'શિફ્ટ પોઇન્ટ (૦ ઓટો · ૧ પોતાના)', 'Shift points (0 auto · 1 your own)', '', 0, 1, 1, 0, ['eng', 1]),
    F('gear', 'up', 'ઉપર શિફ્ટ', 'Up-shift at', 'rpm', Math.round(R * .65 / 100) * 100, R + 500, 100, Math.round(R * .96 / 100) * 100, ['eng', 1]),
    F('gear', 'dn', 'નીચે શિફ્ટ', 'Down-shift at', 'rpm', Math.round(R * .25 / 100) * 100, Math.round(R * .6 / 100) * 100, 100, Math.round(R * .4 / 100) * 100, ['eng', 1]),
    F('chas', 'kf', 'આગળની સ્પ્રિંગ', 'Front springs', 'N/mm', Math.round(kf * .6), Math.round(kf * 1.6), 1, kf, ['sus', 1]),
    F('chas', 'kr', 'પાછળની સ્પ્રિંગ', 'Rear springs', 'N/mm', Math.round(kr * .6), Math.round(kr * 1.6), 1, kr, ['sus', 1]),
    F('chas', 'dmp', 'ડેમ્પર (ક્લિક)', 'Dampers (clicks)', '', 1, 10, 1, 5, ['sus', 2]),
    F('chas', 'hf', 'આગળની ઊંચાઈ', 'Front ride height', 'mm', 130 - 30 - [0, 35, 55][t.sus], 130 + 30 - [0, 35, 55][t.sus], 5, 130 - [0, 35, 55][t.sus], ['sus', 1]),
    F('chas', 'hr', 'પાછળની ઊંચાઈ', 'Rear ride height', 'mm', 130 - 30 - [0, 35, 55][t.sus], 130 + 30 - [0, 35, 55][t.sus], 5, 130 - [0, 35, 55][t.sus], ['sus', 1]),
    F('chas', 'af', 'આગળનો એન્ટી-રોલ બાર', 'Front anti-roll bar', 'N/mm', 10, 60, 2, 30, ['sus', 2]),
    F('chas', 'ar', 'પાછળનો એન્ટી-રોલ બાર', 'Rear anti-roll bar', 'N/mm', 10, 60, 2, 30, ['sus', 2]),
    F('chas', 'cf', 'આગળનો કેમ્બર', 'Front camber', '°', -4, 0, .1, -1, ['sus', 2]),
    F('chas', 'cr', 'પાછળનો કેમ્બર', 'Rear camber', '°', -4, 0, .1, -1.2, ['sus', 2]),
    F('chas', 'tf', 'આગળનો ટો (− બહાર)', 'Front toe (− is out)', '°', -.5, .5, .05, 0, ['sus', 2]),
    F('chas', 'tr', 'પાછળનો ટો (+ અંદર)', 'Rear toe (+ is in)', '°', -.5, .5, .05, .15, ['sus', 2]),
    F('chas', 'lp', 'ડિફ લૉક · પાવર પર', 'Diff lock on power', '%', 0, 100, 5, 30, ['sus', 2]),
    F('chas', 'll', 'ડિફ લૉક · લિફ્ટ પર', 'Diff lock on lift', '%', 0, 100, 5, 15, ['sus', 2]),
    ...(s.dr === 2 ? [F('chas', 'sp', 'પાછળનાં પૈડાંમાં પાવર', 'Drive to the rear wheels', '%', 40, 100, 2, 84, ['eng', 1])] : []),
    F('chas', 'wt', 'વજન ઘટાડો (સ્ટેજ)', 'Weight reduction (stage)', '', 0, 2, 1, 0, ['sus', 1]),
    F('tyre', 'pf', 'આગળના ટાયરનું પ્રેશર', 'Front tyre pressure', 'psi', 22, 44, 1, 33),
    F('tyre', 'pr', 'પાછળના ટાયરનું પ્રેશર', 'Rear tyre pressure', 'psi', 22, 44, 1, 33),
    F('tyre', 'bb', 'બ્રેક બાયસ (આગળ)', 'Brake bias (to the front)', '%', 50, 75, 1, 62, ['brk', 1]),
    F('tyre', 'bp', 'બ્રેક પ્રેશર', 'Brake pressure', '%', 70, 120, 5, 100, ['brk', 1]),
    F('aero', 'df', 'આગળ ડાઉનફોર્સ (સ્પ્લિટર)', 'Front downforce (splitter)', '%', 0, 100, 5, 0, ['split', 1]),
    F('aero', 'dr', 'પાછળ ડાઉનફોર્સ (વિંગ)', 'Rear downforce (wing)', '%', 0, 100, 5, 0, ['wing', 1])];
  if (t.sus < 2) L.find(f => f.k === 'wt').max = 1;
  return L;
}
// saved numbers are never trusted: anything locked, missing or odd reads as the default, the rest is clamped
export function values(id, t) { const v = {}; for (const f of fields(id, t)) { const n = t.su?.[f.k]; v[f.k] = typeof n === 'number' && Number.isFinite(n) && open_(t, f) ? clamp(n, f.min, f.max) : f.def; } return v; }

// ---------- settings -> numbers the driving model uses
export function derive(id, t) {
  const L = fields(id, t), v = values(id, t), D = {}; for (const f of L) D[f.k] = f.def;
  const mode = driveProfile(id, t.dm);
  const R = REDLINE[id] || 6500, vi = stockGears(id), n = vi.length, m = vi.map((_, i) => v.fin / FINAL * v['g' + i] / D['g' + i]), lim = v.rl / R;
  const up = v.own ? Math.min(v.up / R, lim * .995) : mode.up * lim;
  const dn = v.own ? Math.min(v.dn / R, up - .08) : up * .72;
  const soft = ((v.kf / D.kf) + (v.kr / D.kr)) / 2, low = (v.hf - D.hf + v.hr - D.hr) / 2;
  const rf = v.kf / D.kf * .6 + v.af / 30 * .4, rr = v.kr / D.kr * .6 + v.ar / 30 * .4, camG = (c, d) => clamp(.03 * (((d + 2.5) / 1.5) ** 2 - ((c + 2.5) / 1.5) ** 2), -.06, .035);
  const gF = camG(v.cf, D.cf), gR = camG(v.cr, D.cr), dmp = .0015 - (v.dmp - 6) ** 2 * .0015;
  const split = v.sp === undefined ? null : v.sp / 100, dSp = split === null ? 0 : split - .84, lp = (v.lp - 30) / 70, ll = (v.ll - 15) / 85;
  const bal = (rr - rf) * .9 + (v.hr - D.hr - v.hf + D.hf) / 60 * .12 - (v.tr - .15) * .3 + dSp * .5;
  const drag = v.df * .0004 + v.dr * .0009 + (Math.abs(v.tf) + Math.abs(v.tr - .15)) * .006 - (v.pf + v.pr - 66) * .00035;
  const eng = mode.power * (1 + (v.bar - D.bar) * .29) * [.925, 1, 1.055][Math.round(v.ign)];
  const su = {
    id, mode, v, vi, m, lim, up, dn, bal, low: -low / 1000, roll: clamp(2 / (rf + rr), .7, 1.4), eng,
    gl: 1 + dmp + v.wt * .006 - low / 30 * .01, soft, gF, gR, yaw: 1 + (v.dmp - 5) * .01 - v.tf * .12,
    br: (1 - ((v.bb - 62) / 13) ** 2 * .09) * (1 + v.wt * .012) * (1 - (Math.abs(v.cf) - Math.abs(D.cf)) * .012), bbal: (62 - v.bb) / 16,
    knock: Math.max(0, v.bar - D.bar) * 2 + (v.ign === 2 ? .5 : 0) + (v.ign === 0 ? -.2 : 0) + (v.bur === 3 && D.bur < 3 ? .15 : 0),
    lag: (mode.lag + (100 - v.thr) * .006) * (1 - .1 * v.bur), lp, ll, split, drag, wt: v.wt,
    st: t.su?.st != null && t.eng ? v.st : v.st * mode.shift, lc: v.lc, R, own: v.own, aero: (v.df + v.dr) / 200 * .09, aeroBal: (v.df - v.dr) / 100 * .35,
  };
  // top speed follows from power, drag and gearing: in the tallest useful gear, find where the engine can no longer push harder
  const ref = curve(id, 1 / 1.04); let best = 0;
  for (let g = Math.max(0, n - 3); g < n; g++) { let y = 1; for (let i = 0; i < 40; i++) { const x = y * m[g] / vi[g], w = Math.cbrt(eng * curve(id, x) / ref / (1 + drag)); y += (Math.min(w, lim * vi[g] / m[g]) - y) * .4; } best = Math.max(best, y); }
  su.top = best; su.live = live;
  return su;
}
const SMOOTH = new Set(['road', '']);
// called by Car.drive every step for a car with a setup; returns the multipliers for this step
function live(c, dt, th, st, hb, v, surf, kit) {
  const su = this, S = c.sx ||= { th: 0, g: -1, cut: 0, heat: 0, o: {} }, o = S.o, G = c.G;
  const smooth = SMOOTH.has(surf.k || ''), y = v / (c.spec.topSpeed * kit.gearTop), id = su.id, p = su.v, mode = su.mode;
  // One shift decision drives wheel torque, the cluster and the sound. A different
  // release point on the way back down keeps it out of a shift loop at part throttle.
  const pedal = Math.max(0, th) ** mode.pedal;
  S.th = th > 0 ? S.th + (pedal - S.th) * (1 - Math.exp(-dt / su.lag)) : 0;
  o.throttle = th > 0 ? S.th : th;
  const up = su.up * (su.own ? 1 : .58 + .42 * pedal);
  const dn = su.dn * (su.own ? 1 : .48 + .52 * pedal);
  S.cut = Math.max(0, S.cut - dt); S.shift = 0;
  if (S.g < 0 || v < 1) S.g = gearFor(y, su.vi, su.m, up);
  else if (!S.cut) {
    if (S.g < su.vi.length - 1 && y * su.m[S.g] / su.vi[S.g] > up) S.shift = 1;
    else if (S.g && y * su.m[S.g - 1] / su.vi[S.g - 1] < dn) S.shift = -1;
    if (S.shift) { S.g += S.shift; S.cut = su.st * (S.shift > 0 ? 1 : .72); }
  }
  const g = S.g, g0 = gearFor(y, su.vi, ONE, .96), rpm = y * su.m[g] / su.vi[g];
  const ref = curve(id, Math.max(.32, y / su.vi[g0]));
  let e = su.eng * clamp(curve(id, Math.max(.32, rpm)) / ref, .64, 1.24)
    * su.m[g] ** .52 * (1 - su.drag * Math.min(1, y * y)) * (1 + su.wt * .048);
  if (S.cut) e *= .06;
  S.rpm = Math.max(rpm / su.lim, Math.max(0, 1 - v / 7) * pedal * (hb ? .85 : su.lc / p.rl || .32));
  // air: more grip the faster it goes
  const q = Math.min(1.3, v / 70) ** 2;
  // tyres: the right pressure is lower on snow and grass; hard springs hate rough ground
  const best = smooth ? 32 : 27, press = x => clamp(((33 - best) ** 2 - (x - best) ** 2) * .00045, -.08, .04), gF = su.gF + press(p.pf), gR = su.gR + press(p.pr), k = su.soft;
  const spring = smooth ? (Math.min(k, 1.3) - 1) * .04 - Math.max(0, k - 1.3) * .1 - Math.max(0, 1 - k) * .05 : -(k - 1) * .1;
  o.gl = mode.grip * clamp((su.gl + (gF + gR) / 2 + spring + su.aero * q) * (smooth ? 1 : 1 + clamp(-su.low, -.03, .03) * -1), .85, 1.1);
  const corner = Math.min(1, Math.abs(st)) * Math.min(1, v / 8);
  o.bal = clamp(su.bal + (gF - gR) * 4 + su.aeroBal * q + (th > 0 ? su.lp * .25 * th : -su.ll * .25) * corner + (th < 0 ? su.bbal * .5 : 0), -.7, .7);
  o.yaw = su.yaw; o.steering = mode.steering; o.rear = su.split; o.lock = su.lp; o.lift = su.ll;
  // launch: the right revs for the ground under the tyres helps, too many spin them, too few bog down
  let lc = 0; if (su.lc && v < 14) { const opt = su.R * (smooth ? .52 : .36); lc = clamp(.12 * (1 - ((su.lc - opt) / 1600) ** 2), -.16, .12); }
  o.tr = mode.grip * (1 + lc + su.lp * .025 - (su.split === null ? 0 : (su.split - .84) * .12)) * (1 + (gR) * .6) * (1 + su.wt * .012) * (1 + su.aero * q);
  o.cap = 16;
  const wet = surf.grip < 1 || (G.sky.w.rain || 0) > .2, pr = p.bp / 100;
  o.br = clamp(su.br * (wet ? 1.04 - Math.abs(pr - .9) * .55 : pr < 1 ? pr : 1 + (pr - 1) * .35) * (1 + (gF + gR) * .4 + su.aero * q), .6, 1.2);
  // too much boost or timing: heat builds on a long hard pull, then the engine pulls power and wears
  if (c === G.player?.car) {
    S.heat = clamp(S.heat + dt * (th > .8 && v > 12 && su.knock > 0 ? su.knock / 30 : -.06), 0, 1.2);
    if (S.heat >= 1) { e *= .88; c.dmg = Math.min(Math.max(c.dmg, .5), c.dmg + dt * .004); if (!S.hot) { S.hot = 1; G.hud?.note?.(X('એન્જિન ગરમ થઈ ગયું! નૉક થાય છે, પેડલ છોડ.', 'Engine overheating and knocking! Ease off.'), 'warn'); } } else if (S.heat < .6) S.hot = 0;
    if (G.box && G.box.su !== su) dress(G.box, su, S);
  }
  o.p = clamp(e, 0, 2.3);
  return o;
}
const ONE = Array(12).fill(1);
// the gearbox you hear and see on the dash gets the same ratios, shift points and shift time
function dress(B, su, S) {
  B.su = su; B.n = su.vi.length; B.v = su.vi.map((x, i) => x * su.lim / su.m[i]);
  const base = Object.getPrototypeOf(B).update;
  B.update = function (dt, speed, th, top, hb) {
    if (this.neutral) return base.call(this, dt, speed, th, top, hb);
    this.g = speed < 0 ? 0 : S.g; this.shift = S.shift; this.cut = S.cut;
    this.limiter = !S.cut && S.rpm > 1 && th > .5;
    const target = speed < -.5 ? Math.min(.6, -speed / 9) : S.rpm;
    this.r += (target - this.r) * (1 - Math.exp(-dt * (this.quick ? 22 : 12)));
    return clamp(this.r, 0, 1.02);
  };
}
// The same immutable inputs feed the workshop preview, test runs and the driven car.
export function apply(c, G) {
  const k = c.kit, t = k?.t; if (!t || !VEHICLES[c.id]) return;
  const su = k.su = derive(c.id, t);
  c.dm = driveIndex(c.id, t.dm);
  k.burble = t.su?.bur != null && t.exh ? su.v.bur : Math.max(t.exh, su.mode.pop);
  k.roll = clamp(k.roll * su.roll * su.mode.roll, .35, 1.4);
  k.low += su.low;
  k.gearTop = k.top; k.top *= su.top;
  const key = JSON.stringify([c.dm, su.v, k.gearTop]);
  if (c.suKey !== key) {
    if (c.sx) { c.sx.g = -1; c.sx.cut = 0; }
    c.suKey = key;
  }
}

// ---------- predictions: the game's own driving model, run on a car that has no body
export function predict(G, id, t, snow = false) {
  const surf = snow ? { grip: .72, speed: 1, drag: 0, k: 'snow' } : { grip: 1, speed: 1, drag: 0, k: 'road' };
  const g = { surface: () => surf, sky: { w: {} }, dial: { car: 1 }, player: {}, walls: { push: () => 0 }, hitPost: () => null, time: 0 };
  const car = () => {
    const c = Object.create(Car.prototype); Object.assign(c, { G: g, id, spec: VEHICLES[id], x: 0, z: 0, yaw: 0, vx: 0, vz: 0, yr: 0, steer: 0, lean: 0, pitch: 0, ds: 0, slip: 0, burn: 0, dmg: 0, cs: [], r: 1, v: { spin() {} }, mine: 1, painted: t.col, lit: t.glow });
    g.player.car = c;
    G.tune.configure(c, t, snow ? 1 : 0); return c;
  };
  const dt = 1 / 60, r = {}; let c = car(), tm = 0, last = 0;
  while (tm < 80) { c.drive(dt, 1, 0, false); c.x = c.z = 0; tm += dt; const k = c.speed * 3.6; if (!r.a && k >= 100) r.a = tm; if (!r.b && k >= 200) r.b = tm; if (!((tm * 60 | 0) % 120)) { if (k - last < .15 && tm > 20) break; last = k; } }
  r.top = c.speed * 3.6;
  c = car(); c.vz = 100 / 3.6; let d = 0; for (let i = 0; i < 1200 && c.speed > .3; i++) { c.drive(dt, -1, 0, false); d += c.speed * dt; } r.br = d;
  for (const [n, V, aid] of [['g40', 11, 1], ['g150', 41.7, 1 + (VEHICLES[id].wheelbase > 3.5 ? .25 : .7)]]) {
    if (r.top / 3.6 < V + 3) continue; c = car(); c.vz = V; let s = 0, k = 0, was = 0;
    for (let i = 0; i < 480; i++) { const v = Math.hypot(c.vx, c.vz); c.drive(dt, v < V ? .6 : 0, 1, false); c.x = c.z = 0; const a = Math.atan2(c.vx, c.vz), d = Math.atan2(Math.sin(a - was), Math.cos(a - was)); if (i > 360) { s += Math.abs(d) / dt * v / 9.81; k++; } was = a; } // how fast the path itself turns
    r[n] = s / k / aid;
  }
  const su = derive(id, t); r.bal = su ? clamp(su.bal + (su.gF - su.gR) * 4, -.7, .7) : 0; r.balF = su ? clamp(r.bal + su.aeroBal * .36, -.7, .7) : 0;
  return r;
}

// ---------- the page
const PRESETS = [
  ['street', X('સ્ટ્રીટ', 'Street'), () => ({})],
  ['drift', X('ડ્રિફ્ટ', 'Drift'), (D) => ({ kf: D.kf * 1.3, kr: D.kr * 1.45, af: 26, ar: 46, cf: -3, cr: -.6, tf: -.15, tr: 0, pf: 30, pr: 40, lp: 85, ll: 45, sp: 100, bb: 57, thr: 100, bur: 3 })],
  ['track', X('ટ્રેક', 'Track'), (D) => ({ kf: D.kf * 1.3, kr: D.kr * 1.28, dmp: 6, hf: D.hf - 15, hr: D.hr - 10, af: 34, ar: 32, cf: -2.5, cr: -1.8, pf: 32, pr: 32, lp: 50, ll: 30, bb: 63, bp: 105, df: 60, dr: 70, wt: 2, st: .08 })],
  ['winter', X('શિયાળો', 'Winter'), (D) => ({ kf: D.kf * .8, kr: D.kr * .8, dmp: 4, hf: D.hf + 20, hr: D.hr + 20, af: 22, ar: 20, cf: -.8, cr: -1, pf: 28, pr: 28, lp: 40, ll: 20, sp: 70, thr: 60, lc: 2500, bp: 90, bur: 0 })],
  ['drag', X('ડ્રેગ', 'Drag'), (D, R) => ({ kr: D.kr * .7, hr: D.hr - 10, pr: 26, pf: 40, lp: 100, lc: Math.round(R * .52 / 250) * 250, st: .06, fin: FINAL * 1.06, wt: 2, ign: 2, sp: 70 })],
];
const CARD = [['a', X('૦–૧૦૦', '0–100'), 's', 2, -1], ['b', X('૦–૨૦૦', '0–200'), 's', 1, -1], ['top', X('ટોપ સ્પીડ', 'Top speed'), 'km/h', 0, 1], ['br', X('બ્રેક ૧૦૦–૦', 'Braking 100–0'), 'm', 1, -1], ['g40', X('પકડ ૪૦ પર', 'Grip at 40'), 'g', 2, 1], ['g150', X('પકડ ૧૫૦ પર', 'Grip at 150'), 'g', 2, 1]];
// What each setting actually alters in derive() / live() above (no invented numbers).
const EFFECT = {
  bar: X('વધુ બૂસ્ટ = વધુ પાવર અને ગરમી', 'More boost raises power and engine heat'),
  ign: X('પાવર અને નૉક ગરમી બદલે છે', 'Shifts power and knock heat build-up'),
  rl: X('ઉપરની rpm મર્યાદા બદલે છે', 'Sets the upper rpm rev limit'),
  lc: X('ઊભેલી શરૂઆતમાં ટાયર પકડ', 'Sets launch rpm off the line'),
  thr: X('પેડલનો પ્રતિભાવ ઝડપી કે ધીમો', 'Adjusts pedal lag and response'),
  bur: X('લેગ ઘટાડે, એક્ઝોસ્ટ ફટાકા વધારે', 'Cuts lag and adds exhaust pops'),
  fin: X('બધા ગિયર ટૂંકા કે લાંબા કરે', 'Scales every gear shorter or taller'),
  st: X('ગિયર બદલવાનો પાવર કટ સમય', 'Length of power cut during shifts'),
  own: X('ઓટો અથવા તમારા rpm પર શિફ્ટ', 'Switches between auto and custom shift rpm'),
  up: X('આ rpm પર આગળનો ગિયર લે', 'Rpm where gearbox shifts up'),
  dn: X('આ rpm પર નીચો ગિયર લે', 'Rpm where gearbox shifts down'),
  kf: X('આગળની સસ્પેન્શન કઠોરતા અને રોલ', 'Front stiffness, body roll and balance'),
  kr: X('પાછળની સસ્પેન્શન કઠોરતા અને રોલ', 'Rear stiffness, body roll and balance'),
  dmp: X('ટર્ન-ઇન પ્રતિભાવ અને બમ્પ પકડ', 'Tunes turn-in response and bump grip'),
  hf: X('આગળની ઊંચાઈ અને ગ્રાઉન્ડ ક્લિયરન્સ', 'Changes front height and clearance'),
  hr: X('પાછળની ઊંચાઈ અને રેક બેલેન્સ', 'Changes rear height and rake balance'),
  af: X('આગળના વળાંકમાં ઝોલ નિયંત્રણ', 'Controls front roll stiffness in corners'),
  ar: X('પાછળના વળાંકમાં ઝોલ નિયંત્રણ', 'Controls rear roll stiffness in corners'),
  cf: X('આગળના ટાયરની કોર્નર પકડ અને બ્રેકિંગ', 'Front corner grip vs straight braking'),
  cr: X('પાછળના ટાયરની કોર્નર પકડ અને બેલેન્સ', 'Rear corner grip and turn balance'),
  tf: X('સીધી લાઇન સ્થિરતા અને ટર્ન-ઇન', 'Affects turn-in sharpness and drag'),
  tr: X('પાછળની સ્થિરતા અને ઓવરસ્ટીયર', 'Affects rear stability and drag'),
  lp: X('એક્સિલરેશન વખતે ડિફ લૉક', 'Diff lock under throttle in corners'),
  ll: X('પેડલ છોડતાં ડિફ લૉક', 'Diff lock off throttle in corners'),
  sp: X('આગળ-પાછળ ટોર્ક વહેંચણી', 'Shifts torque split toward rear wheels'),
  wt: X('વધુ ઝડપી પ્રવેગ, બ્રેક અને પકડ', 'Improves acceleration, braking and grip'),
  pf: X('આગળના ટાયરની પકડ (બરફમાં ઓછું સારું)', 'Front grip and drag; lower helps on snow'),
  pr: X('પાછળના ટાયરની પકડ (બરફમાં ઓછું સારું)', 'Rear grip and drag; lower helps on snow'),
  bb: X('આગળ-પાછળ બ્રેક દબાણનું સંતુલન', 'Shifts braking balance front to rear'),
  bp: X('કુલ બ્રેકિંગ શક્તિ', 'Scales braking force in dry and wet'),
  df: X('ઝડપે આગળની પકડ, થોડો ડ્રેગ', 'Adds front grip at speed, adds drag'),
  dr: X('ઝડપે પાછળની પકડ, વધુ ડ્રેગ', 'Adds rear grip at speed, adds drag'),
};
const effectOf = k => EFFECT[k] || (k[0] === 'g' && !Number.isNaN(+k.slice(1)) ? X('આ ગિયરની ઝડપ અને પ્રવેગ', 'Tunes this gear ratio and top speed') : null);
const PARTIAL = { wing: ['wing', 1], split: ['front', 1] };
// The setup page lives inside the workshop. io: rec() the car as it stands now, write(patch), choose([[key, value], ...]) puts parts in the order, price(key, value).
export function bench(box, G, id, io) {
  const tn = G.tune, en = G.hud.lang() === 'en', b = o => en ? o.en : o.gu, T = (gu, e) => en ? e : gu;
  let tab = 'eng', snow = false, hover = null, pred = null, raf = 0, wait = 0, stock = {}, short = null;
  box.className = 'tbench'; const rec = io.rec, set = su => io.write({ su: Object.keys(su).length ? su : undefined });
  // what a locked setting still needs: the cheapest part that opens it
  const lack = L => { const t = rec(), m = {}; for (const f of L) if (!open_(t, f)) { const [k, n] = PARTIAL[f.need[0]] || f.need; m[k] = Math.max(m[k] || 0, n); } return Object.entries(m); };
  const partName = io.name;
  const addBtn = (list, a, txt) => { const p = list.reduce((n, [k, v]) => n + io.price(k, v), 0); return `<button class="tb-add" data-a="${a}">${txt}${p ? ` · ${money(p)}` : ''}</button>`; };
  const draw = () => {
    const t = rec(), L = fields(id, t), v = values(id, t), mine = L.filter(f => f.g === tab), slots = t.slots || [], shut = mine.filter(f => !open_(t, f)), ok = mine.filter(f => open_(t, f)), y = box.parentElement?.scrollTop || 0;
    const groups = {}; for (const f of shut) { const [k, n] = PARTIAL[f.need[0]] || f.need; (groups[k + ':' + n] ||= []).push(f); }
    box.innerHTML = `<div class="tb-cards"></div><div class="tb-bal"><span>${T('અંડરસ્ટીયર', 'Understeer')}</span><i><u></u></i><span>${T('ઓવરસ્ટીયર', 'Oversteer')}</span></div>
    <div class="tb-row tb-road"><button data-a="snow:0" class="${snow ? '' : 'on'}">${T('સૂકો રસ્તો', 'Dry road')}</button><button data-a="snow:1" class="${snow ? 'on' : ''}">${T('બરફ', 'Snow')}</button></div>
    <h4>${T('તૈયાર સેટિંગ', 'Ready-made setups')}</h4><div class="tb-row">${PRESETS.map(p => `<button data-a="pre:${p[0]}">${b(p[1])}</button>`).join('')}<button data-a="reset">${T('રીસેટ', 'Reset')}</button></div>
    ${short ? `<div class="tb-short"><p>${T(`${b(short.p[1])}: આખું સેટિંગ ચલાવવા આ પાર્ટ્સ જોઈએ:`, `${b(short.p[1])}: the full setup also needs`)} ${short.need.map(([k, n]) => partName(k, n)).join(', ')}</p>${addBtn(short.need, 'full', T('ઉમેરો અને લગાવો', 'Add and use it'))}</div>` : ''}
    <h4>${T('મારાં સેટિંગ', 'My setups')}</h4><div class="tb-row">${[0, 1, 2].map(i => `<span class="tb-slot"><button data-a="save:${i}">${T('સાચવો', 'Save')} ${i + 1}</button>${slots[i] ? `<button data-a="load:${i}">${T('લોડ', 'Load')} ${i + 1}</button>` : ''}</span>`).join('')}</div>
    <h4>${T('બારીક સેટિંગ', 'Fine setup')}</h4><nav class="tb-row">${GROUPS.map(([k, n]) => `<button data-a="tab:${k}" class="${k === tab ? 'on' : ''}">${b(n)}</button>`).join('')}</nav>
    ${tab === 'eng' ? `<canvas class="tb-cv" data-c="p"></canvas><canvas class="tb-cv" data-c="t"></canvas>` : ''}${tab === 'gear' ? `<canvas class="tb-cv tb-gear" data-c="g"></canvas>` : ''}
    ${tab === 'tyre' ? `<div class="tb-row">${[0, 1, 2, 3].map(i => { const p = io.price('tyr', i); return `<button data-a="tyr:${i}" class="${t.tyr === i ? 'on' : ''}">${b([X('સ્ટ્રીટ', 'Street'), X('શિયાળુ', 'Winter'), X('સ્પોર્ટ', 'Sport'), X('સેમી-સ્લિક', 'Semi-slick')][i])}${p && t.tyr !== i ? ` · ${money(p)}` : ''}</button>`; }).join('')}</div>` : ''}
    ${ok.map(f => { const ef = effectOf(f.k); return `<label class="tb-set"><span class="tb-lbl">${en ? f.en : f.gu}${ef ? `<small class="tb-ef">${b(ef)}</small>` : ''}</span><b>${fmt(f, v[f.k])}</b><input type="range" data-k="${f.k}" min="${f.min}" max="${f.max}" step="${f.step}" value="${v[f.k]}"></label>`; }).join('')}
    ${Object.entries(groups).map(([g, l]) => { const [k, n] = g.split(':'); return `<div class="tb-short"><p>${l.map(f => en ? f.en.replace(/ \(.*/, '') : f.gu.replace(/ \(.*/, '')).join(', ')}</p>${addBtn([[k, +n]], `part:${k}:${n}`, T(`${partName(k, n)} ઉમેરો`, `Add ${partName(k, n)}`))}</div>`; }).join('')}
    ${tab === 'aero' ? `<p class="tb-note">${T('ડાઉનફોર્સ ઝડપે પકડ આપે છે, પણ ટોપ સ્પીડ ઘટાડે છે.', 'Downforce adds grip at speed and costs top speed.')}</p>` : ''}`;
    for (const el of box.querySelectorAll('input[data-k]')) el.value = v[el.dataset.k];
    if (pred) cards(); if (box.parentElement) box.parentElement.scrollTop = y; later(0);
  };
  const fmt = (f, x) => `${+(+x).toFixed(f.step < .1 ? 2 : f.step < 1 ? 1 : 0)}${f.unit ? ' ' + f.unit : ''}`;
  // the sums behind the figures take a moment: they wait until the slider rests, the graphs follow at once
  const later = (ms = 140) => { cancelAnimationFrame(raf); raf = requestAnimationFrame(charts); clearTimeout(wait); wait = setTimeout(update, ms); };
  const update = () => {
    if (!box.isConnected) return; const t = rec(), key = snow + '|' + [t.eng, t.tur, t.exh, t.brk, t.tyr, t.sus];
    stock[key] ||= predict(G, id, { ...t, su: undefined }, snow); pred = predict(G, id, t, snow); pred.ref = stock[key]; cards();
  };
  const cards = () => {
    const el = box.querySelector('.tb-cards'), ref = pred.ref; if (!el) return;
    el.innerHTML = CARD.map(([k, n, u, d, dir]) => { const x = pred[k], diff = x && ref[k] ? x - ref[k] : 0, same = Math.abs(diff) < .5 * 10 ** -d; return `<div><small>${b(n)}</small><b>${x ? x.toFixed(d) : '—'} <i>${u}</i></b><span class="${same ? '' : diff * dir > 0 ? 'tb-good' : 'tb-bad'}">${same ? T('ફેરફાર નથી', 'no change') : (diff > 0 ? '+' : '') + diff.toFixed(d)}</span></div>`; }).join('');
    box.querySelector('.tb-bal u').style.left = `${(50 + pred.bal * 70).toFixed(1)}%`;
  };
  const charts = () => {
    if (!box.isConnected) return; const t = rec(), v = values(id, t), su = derive(id, t), R = REDLINE[id] || 6500;
    const cs = getComputedStyle(box), tk = (k, d) => cs.getPropertyValue('--' + k).trim() || d;
    const ink = tk('t0', '#f1f5f5'), muted = tk('t1', '#b4bebf'), dim = tk('t2', '#7f8a8c'), grid = tk('veil-2', 'rgba(236,243,244,.15)'), flare = tk('flare', '#ff5a26'), cold = tk('cold', '#9fd6e8'), good = tk('good', '#6fdc9c'), warn = tk('warn', '#ffc94a'), font = tk('f', '"Anek",system-ui,sans-serif');
    const paint = (cv, fn) => { const w = cv.clientWidth, h = cv.clientHeight, d = Math.min(2, devicePixelRatio || 1); if (!w) return; cv.width = w * d; cv.height = h * d; const x = cv.getContext('2d'); x.scale(d, d); x.font = '600 11px ' + font; fn(x, w, h); };
    const axes = (x, w, h, xs, ys, mx, my, title, unit) => { x.strokeStyle = grid; x.fillStyle = muted; x.lineWidth = 1; x.textAlign = 'right'; for (let y = 0; y <= my; y += ys) { x.beginPath(); x.moveTo(42, Y(y)); x.lineTo(w - 8, Y(y)); x.stroke(); x.fillText(y, 38, Y(y) + 4); } x.textAlign = 'center'; for (let q = xs; q <= mx; q += xs) x.fillText(q, 42 + (w - 50) * q / mx, h - 5); x.textAlign = 'left'; x.fillStyle = ink; x.fillText(title, 42, 13); x.textAlign = 'right'; x.fillStyle = muted; x.fillText(unit, w - 8, h - 22); function Y(y) { return h - 20 - (h - 46) * y / my; } };
    const nice = m => { const p = 10 ** Math.floor(Math.log10(m / 4)); return [1, 2, 2.5, 5, 10].map(k => k * p).find(k => m / k <= 4); };
    const hp = tn.hp(id, t) * (su ? su.eng : 1), hp0 = tn.hp(id, { eng: 0, tur: 0, exh: 0 }), lim = v.rl, end = Math.max(R, lim) + 200;
    for (const [c, title, unit, f] of [['p', T('પાવર', 'Power'), 'rpm', (h, rpm) => h * curve(id, rpm / R)], ['t', T('ટોર્ક (Nm)', 'Torque (Nm)'), 'rpm', (h, rpm) => h * curve(id, rpm / R) * 7121 / rpm]]) {
      const cv = box.querySelector(`[data-c="${c}"]`); if (!cv) continue;
      paint(cv, (x, w, h) => {
        let m = 0; for (let r = 1000; r <= end; r += 100) m = Math.max(m, f(hp, r), f(hp0, r)); const step = nice(m), my = Math.ceil(m / step) * step, px = r => 42 + (w - 50) * r / end, py = y => h - 20 - (h - 46) * y / my;
        axes(x, w, h, 2000, step, end, my, c === 'p' ? T('પાવર (hp)', 'Power (hp)') : title, unit);
        for (const [H, stop, col, wd] of [[hp0, R, dim, 1.5], [hp, lim, c === 'p' ? flare : cold, 2.5]]) { x.strokeStyle = col; x.lineWidth = wd; x.beginPath(); for (let r = 1000; r <= stop; r += 100) x[r > 1000 ? 'lineTo' : 'moveTo'](px(r), py(f(H, r))); x.stroke(); }
        const r = hover && hover.c === c ? clamp(Math.round((hover.x - 42) / (w - 50) * end / 100) * 100, 1000, lim) : null;
        x.fillStyle = ink; x.textAlign = 'right';
        if (r) { x.beginPath(); x.arc(px(r), py(f(hp, r)), 4, 0, 6.3); x.fill(); x.fillText(`${r} rpm / ${Math.round(f(hp, r))} ${c === 'p' ? 'hp' : 'Nm'} (${T('સ્ટોક', 'stock')} ${r <= R ? Math.round(f(hp0, r)) : '—'})`, w - 8, 13); }
        else x.fillText(T('ગ્રે = સ્ટોક', 'grey = stock'), w - 8, 13);
      });
    }
    const cv = box.querySelector('[data-c="g"]'); if (cv) paint(cv, (x, w, h) => {
      const vi = stockGears(id), m = su ? su.m : ONE, l = su ? su.lim : 1, kit = { p: (1 + [0, .1, .2, .34][t.eng]) * (1 + [0, .12, .25][t.tur]) * (1 + t.exh * .015) }, top0 = VEHICLES[id].topSpeed * clamp(1 + (kit.p - 1) * .095, 1, 1.08) * 3.6;
      const spd = i => top0 * vi[i] * l / m[i], end = Math.ceil((spd(vi.length - 1) + 10) / 50) * 50, px = k => 42 + (w - 50) * k / end, rm = Math.ceil(v.rl / 2000) * 2000, py = r => h - 20 - (h - 46) * r / rm;
      axes(x, w, h, end > 250 ? 100 : 50, 2000, end, rm, T('ગિયર પ્રમાણે ઝડપ (rpm)', 'Speed in each gear (rpm)'), 'km/h');
      const gearCols = [flare, warn, good, cold, ink, muted];
      vi.forEach((_, i) => { x.strokeStyle = gearCols[i % gearCols.length]; x.lineWidth = 2; x.beginPath(); x.moveTo(px(0), py(0)); x.lineTo(px(spd(i)), py(v.rl)); x.stroke(); x.fillStyle = x.strokeStyle; x.textAlign = 'center'; x.fillText(i + 1, px(spd(i)), py(v.rl) - 5); });
      x.fillStyle = ink; x.textAlign = 'right';
      if (hover && hover.c === 'g') { const k = clamp((hover.x - 42) / (w - 50) * end, 0, spd(vi.length - 1)), i = vi.findIndex((_, j) => k <= spd(j)); x.fillText(`${Math.round(k)} km/h / ${T('ગિયર', 'gear')} ${i + 1} / ${Math.round(k / spd(i) * v.rl / 100) * 100} rpm`, w - 8, 13); }
    });
  };
  box.addEventListener('input', e => {
    const k = e.target.dataset.k; if (!k) return; const t = rec(), f = fields(id, t).find(f => f.k === k), su = { ...t.su }, x = +e.target.value;
    if (Math.abs(x - f.def) < f.step / 2) delete su[k]; else su[k] = x; set(su); e.target.previousElementSibling.textContent = fmt(f, x); later();
  });
  const point = e => { const c = e.target.dataset?.c; if (c) { hover = { c, x: e.offsetX }; charts(); } else if (hover) { hover = null; charts(); } };
  box.addEventListener('pointermove', point); box.addEventListener('pointerdown', point);
  const preset = p => {
    const t = rec(), L = fields(id, t), D = {}; for (const f of L) D[f.k] = f.def; const want = p[2](D, REDLINE[id] || 6500), su = {};
    for (const f of L) if (want[f.k] !== undefined && open_(t, f)) { const x = +(Math.round(clamp(want[f.k], f.min, f.max) / f.step) * f.step).toFixed(2); if (Math.abs(x - f.def) >= f.step / 2) su[f.k] = x; }
    set(su); const need = lack(L.filter(f => want[f.k] !== undefined && Math.abs(want[f.k] - f.def) >= f.step / 2)); if (p[0] === 'winter' && t.tyr !== 1) need.push(['tyr', 1]); short = need.length ? { p, need } : null;
  };
  box.addEventListener('click', e => {
    const el = e.target.closest('[data-a]'); if (!el) return; const [a, i, n] = el.dataset.a.split(':'), t = rec();
    if (a === 'tab') tab = i; else if (a === 'snow') snow = i === '1'; else if (a === 'reset') { short = null; set({}); }
    else if (a === 'pre') preset(PRESETS.find(p => p[0] === i));
    else if (a === 'full') { const p = short.p; io.choose(short.need); preset(p); }
    else if (a === 'part') io.choose([[i, +n]]);
    else if (a === 'save') { const slots = [0, 1, 2].map(n => t.slots?.[n] || null); slots[i] = { ...t.su }; io.write({ slots }); G.sfx('mission_pass'); }
    else if (a === 'load') { const p = t.slots?.[i]; if (p) set({ ...p }); short = null; }
    else if (a === 'tyr') io.choose([['tyr', +i]]);
    draw();
  });
  draw();
  return { draw, stop: () => { cancelAnimationFrame(raf); clearTimeout(wait); } };
}
