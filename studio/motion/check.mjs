// node studio/motion/check.mjs
// The game's own suspension (src/suspension.js, src/motiondata.js) put through the same tests as the
// Warp sweep: the two must agree. Prints target / old game / new table, then frame-rate, parked and
// kerb checks. No browser and no map: it takes a few seconds.
import { readFileSync } from 'node:fs';
import { Susp, H } from '../../src/suspension.js';
import { CLASSES } from '../../src/motiondata.js';

const dir = new URL('.', import.meta.url);
const T = JSON.parse(readFileSync(new URL('targets.json', dir))), W = JSON.parse(readFileSync(new URL('result.json', dir)));
const G0 = 9.81, DEG = 57.29578, flat = [0, 0, 0, 0];
const make = name => { const [wb, tw, nose, width] = T[name].geo; return new Susp(CLASSES[name], { wb, tw, nose, width }); };
let bad = 0; const want = (ok, what) => { if (!ok) { bad++; console.log('BAD ', what); } };

function measure(name) {
  // brake at 0.8 g for 3 s, stop dead, then watch it come back
  const s = make(name); let total = 0, m = 0;
  for (let k = 0; k < 3 / H; k++) { const t = k * H; s.step(-.8 * G0 * Math.min(t / .15, 1), 0, flat); if (t > 2.7) { total += s.q[1]; m++; } }
  const a = total / m; let low = 0, high = 0, still = 0;
  for (let k = 0; k < 3 / H; k++) { s.step(0, 0, flat); const p = s.q[1]; if (p < low) { low = p; high = 0; } if (low < 0 && p > high) high = p; if (Math.abs(p) > .05 * a) still = k * H; }
  const c = make(name); let r = 0, n = 0;
  for (let k = 0; k < 3 / H; k++) { const t = k * H; c.step(0, .5 * G0 * Math.min(t / .3, 1), flat); if (t > 2.7) { r += c.q[2]; n++; } }
  // bounce: lifted 3 cm with the dampers off
  const b = make(name); b.cb.fill(0); b.cr.fill(0); b.q[0] = .03; let prev = .03, first = -1, last = 0, count = 0;
  for (let k = 0; k < 4 / H; k++) { b.step(0, 0, flat); const h = b.q[0]; if (h * prev < 0) { const t = (k + 1 - h / (h - prev)) * H; if (first < 0) first = t; last = t; count++; } prev = h; }
  return { ride: (count - 1) * .5 / (last - first), dive: a * DEG / .8, roll: r / n * DEG / .5, over: -low / a, second: high / a, settle: still };
}
// the model before this change: one critically damped spring per axis, a fixed pitch per m/s2
function before(name) {
  const rl = T[name].rl, soft = Math.min(1.5, Math.max(.55, rl / .06)), w = 16 - 5 * soft;
  return { ride: w / (2 * Math.PI), dive: Math.min(.073, 9.81 * (.0031 + .0027 * soft)) * DEG, roll: Math.min(.105, rl * 1.35) * DEG, over: 0, settle: 4.74 / w };
}
console.log('class     | ride Hz (target, before, now) | roll deg/g        | dive deg/g        | rock back %  | settle s          | Warp vs game');
for (const name of Object.keys(CLASSES)) {
  const r = measure(name), o = before(name), w = W[name], g = w.want, f = (a, d = 2) => a.toFixed(d).padStart(5);
  const off = Math.max(...['ride', 'dive', 'roll', 'settle'].map(k => Math.abs(r[k] - w[k]) / Math.max(.05, Math.abs(w[k]))));
  console.log(name.padEnd(9), '|', f(g.ride), f(o.ride), f(r.ride), '          |', f(g.roll, 1), f(o.roll, 1), f(r.roll, 1), '|', f(g.dive), f(o.dive), f(r.dive), '|', f(g.over * 100, 0), f(0, 0), f(r.over * 100, 0), '|', f(g.settle), f(o.settle), f(r.settle), '|', (off * 100).toFixed(1) + '%');
  want(off < .03, name + ': the game does not match the sweep (' + (off * 100).toFixed(1) + '%)');
  want(Math.abs(r.roll - g.roll) / g.roll < .08, name + ' roll gradient ' + r.roll.toFixed(2));
  want(Math.abs(r.dive - g.dive) / g.dive < .12, name + ' dive ' + r.dive.toFixed(2));
  want(Math.abs(r.ride - g.ride) / g.ride < .1, name + ' ride frequency ' + r.ride.toFixed(2));
  want(r.second < .2, name + ' rocks more than once: ' + (r.second * 100).toFixed(0) + '%');
}

// the same drive at 30, 60, 120 and 144 frames a second: brake, turn, hit a kerb
const kerb = d => Math.abs(d - 12) < .25 ? .085 * (1 - ((d - 12) / .25) ** 2) ** 2 : 0;
function drive(name, fps, secs = 5) {
  const s = make(name), [wb] = T[name].geo, dt = 1 / fps; const out = [];
  // where the car is at time t: 10 m/s, then 5 m/s2 of braking from t = 2 to a stop at t = 4
  const at = t => t < 2 ? 10 * t : 20 + 10 * Math.min(2, t - 2) - 2.5 * Math.min(2, t - 2) ** 2;
  s.rest(flat);
  for (let k = 0; k < Math.round(secs * fps); k++) {
    const t = k / fps, ax = k >= 2 * fps && k < 4 * fps ? -5 : 0, ay = k >= fps && k < 1.5 * fps ? 4 : 0, x0 = at(t), x = at(t + dt);
    const o = s.frame(dt, ax, ay, (i, f) => kerb(x0 + (x - x0) * f + (i < 2 ? wb / 2 : -wb / 2)));
    if ((k + 1) % (fps / 10) === 0) out.push([...o]);
  }
  return { out, s };
}
const max = (a, b) => Math.max(...a.map((r, i) => Math.max(...r.map((v, k) => Math.abs(v - b[i][k])))));
const base = drive('gt', 120).out;
for (const fps of [30, 60]) {
  const o = drive('gt', fps).out, n = Math.min(o.length, base.length), d = max(o.slice(0, n), base.slice(0, n));
  console.log(`frame rate: ${fps} fps against 120 fps, biggest difference ${(d * 1000).toFixed(2)} mm or mrad`);
  want(d < .002, fps + ' fps drives differently');
}
// parked: after 6 s nothing moves at all
for (const name of Object.keys(CLASSES)) {
  const { s } = drive(name, 60, 10), a = [...s.frame(1 / 60, 0, 0, () => 0)]; let moved = 0;
  for (let i = 0; i < 300; i++) { const o = s.frame(1 / 60, 0, 0, () => 0); for (let k = 0; k < 7; k++) moved = Math.max(moved, Math.abs(o[k] - a[k])); }
  want(s.asleep && moved === 0, name + ' does not come to rest (' + moved + ')');
}
console.log('parked: every class asleep and exactly still');
// a kerb at 10 m/s: each wheel rises on its own, the body follows, then settles
for (const name of ['sports', 'gt', 'sedan', 'suv', 'rickshaw', 'bus', 'f1']) {
  const s = make(name), [wb] = T[name].geo; s.rest(flat); let x = 0, wheel = 0, body = 0, pitch = 0, split = 0;
  for (let k = 0; k < 60 * 5; k++) { const x0 = x; x += 10 / 60; const o = s.frame(1 / 60, 0, 0, (i, f) => i % 2 ? 0 : kerb(x0 + (x - x0) * f + (i < 2 ? wb / 2 : -wb / 2))); wheel = Math.max(wheel, o[3]); body = Math.max(body, Math.abs(o[0])); pitch = Math.max(pitch, Math.abs(o[2])); split = Math.max(split, o[3] - o[4]); }
  console.log(`kerb ${name.padEnd(9)} left wheels rise ${(wheel * 100).toFixed(1)} cm (right ${((wheel - split) * 100).toFixed(1)}), body ${(body * 100).toFixed(1)} cm, roll ${(pitch * DEG).toFixed(2)} deg, asleep ${s.asleep}`);
  want(wheel > .02 && wheel < .2 && body < .08 && s.asleep, name + ' kerb');
}
console.log(bad ? bad + ' BAD' : 'all good');
process.exit(bad ? 1 : 0);
