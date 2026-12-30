// A car in deep water: it floats, fills, goes down engine first and lands on the bed.
// Six columns of the body push up where they are under the surface drawn by the lake, so waves rock it. Water runs
// into the engine bay, the cabin and the boot through whatever is open, by the head of water above each opening, and
// what has filled no longer holds the car up. studio/motion/water/sink.py (NVIDIA Warp, offline) runs the same sum
// to choose the openings. Impulse-limited quadratic drag and sphereBuoyancy ported from three-waterworks
// (src/buoyancy.ts, MIT License). No three.js here: plain numbers in, plain numbers out.
import { FLOAT } from './floatdata.js';

const G = 9.81, RHO = 1000, STEP = 1 / 120;
export const BED = d => .02 - d * .82; // the bed as the lake draws it, under water this deep

// Pre-allocated scratch buffers so floatStep allocates zero garbage per frame
const _at = Array.from({ length: 6 }, () => [0, 0]);
const _head = [0, 0, 0];
const _ev = [];

export function floatSpec(spec) {
  const L = spec.length, W = spec.width, H = Math.max(1.1, spec.height || 1.45), two = !!spec.twoWheeler;
  const m = two ? 180 + L * 30 : Math.min(14000, L * W * H * 112);
  const cls = two ? 'bike' : L > 7 ? 'bus' : H > 1.7 ? 'suv' : L < 3.2 ? 'small' : 'car';
  return { L, W, H, m, two, cls, k: FLOAT[cls] };
}

// state of one car afloat. y: the car's origin above the flat ground, pitch: nose down is plus, roll: left side up is plus
export function floatStart(S, speed, y = 0) {
  return { y, vy: -Math.min(2.2, .5 + speed * .075), pitch: .05, pv: two(S) ? 0 : Math.min(1.1, .2 + speed * .035), roll: 0, rv: (Math.random() - .5) * .25,
    engine: 0, cabin: 0, boot: 0, t: 0, bed: 0, under: 0, flags: 0, acc: 0 };
}
const two = S => S.two;

// the six columns: across (-1, 1), along (nose 1, middle 0, tail -1)
export const COLUMNS = [[-1, 1], [1, 1], [-1, 0], [1, 0], [-1, -1], [1, -1]];

// water(i, out) fills [surface height, depth to the bed] (or returns it) under column i.
// open: 0 shut, 1 windows down, 2 door open.
export function floatStep(S, s, dt, open, water) {
  const { L, W, H, m, k } = S, low = .2, A = L * W / 6 * .92, zc = L * .055, Ip = m * (L * L + H * H) / 12, Ir = m * (W * W + H * H) / 8;
  const colMass = m / 6;
  for (let i = 0; i < 6; i++) {
    const res = water(i, _at[i]);
    if (res && res !== _at[i]) { _at[i][0] = res[0]; _at[i][1] = res[1]; }
  }
  s.acc = Math.min(s.acc + dt, .1);
  _ev.length = 0;
  let wl = 0, noseSub = 0, tailSub = 0;
  while (s.acc >= STEP) {
    s.acc -= STEP; s.t += STEP;
    let F = -m * G, Tp = 0, Tr = 0, wet = 0, grounded = 0;
    const sp = Math.sin(s.pitch), sr = Math.sin(s.roll), up = Math.cos(s.pitch) * Math.cos(s.roll);
    _head[0] = _head[1] = _head[2] = 0;
    wl = noseSub = tailSub = 0;
    for (let i = 0; i < 6; i++) {
      const [a, b] = COLUMNS[i], x = a * W * .36, z = b * L * .33, surf = _at[i][0];
      const yb = s.y + low * up - z * sp + x * sr, tall = (H - low) * Math.max(.3, up), h = Math.max(0, Math.min(tall, surf - yb));
      const comp = b > 0 ? 0 : b === 0 ? 1 : 2, fill = comp === 0 ? s.engine : comp === 1 ? s.cabin : s.boot;
      // the lower body displaces more than the glass above it; a full compartment holds only a little trapped air
      const sill = tall * .5, V = A * (Math.min(h, sill) * k.hull + Math.max(0, h - sill) * k.roof) * (1 - .965 * fill);
      const push = RHO * G * V;
      const v = s.vy - (z - zc) * s.pv + x * s.rv, wetA = A * Math.min(1, h / .25);
      // Exact impulse-limited quadratic drag average over STEP (ported from three-waterworks buoyancy.ts, MIT)
      const rate = (260 + 520 * Math.abs(v)) * wetA;
      const drag = rate > 0 ? -v / (1 / rate + STEP / colMass) : 0;
      F += push + drag; Tp -= (push + drag) * (z - zc); Tr += (push + drag) * x;
      wet += h / tall / 6;
      wl += surf / 6;
      if (b > 0) noseSub += h / tall * .5;
      else if (b < 0) tailSub += h / tall * .5;
      // the wheels and sills on the bed
      const bed = BED(_at[i][1]), yc = s.y - z * sp + x * sr;
      if (yc < bed) { const q = Math.min(.5, bed - yc), f = m * (q * 55 - Math.min(0, v) * 7); F += f; Tp -= f * (z - zc); Tr += f * x; grounded++; }
      // how high the water stands above each opening of this compartment
      _head[comp] += Math.max(0, surf - (s.y - z * sp + x * sr)) / 2;
    }
    s.vy += F / m * STEP; s.pv += Tp / Ip * STEP; s.rv += Tr / Ir * STEP;
    const air = Math.exp(-STEP * (.5 + wet * 1.6)); s.pv *= air; s.rv *= air;
    if (grounded) { s.pv *= Math.exp(-STEP * 6); s.rv *= Math.exp(-STEP * 6); s.vy *= Math.exp(-STEP * 4); }
    s.y += s.vy * STEP; s.pitch = Math.max(-.5, Math.min(1.0, s.pitch + s.pv * STEP)); s.roll = Math.max(-.6, Math.min(.6, s.roll + s.rv * STEP));
    // water running in: rate by the head over each opening. Cabin: door seals, then an open window or door.
    const flow = (h, area) => area * Math.sqrt(2 * G * Math.max(0, h));
    s.engine = Math.min(1, s.engine + flow(_head[0] - .28, k.engine) * STEP);
    s.boot = Math.min(1, s.boot + flow(_head[2] - .42, k.boot) * STEP);
    let c = flow(_head[1] - .36, k.seal);
    if (open === 1) c += flow(_head[1] - H * .66, k.window);
    if (open === 2) c += flow(_head[1] - .4, k.door);
    c += flow(_head[1] - H * .97, k.window); // over the roof everything leaks
    s.cabin = Math.min(1, s.cabin + c * STEP);
    // once the cabin is full the last trapped air finds its way out, or the tail would stand out of the water for good
    if (s.cabin > .8) { s.boot = Math.min(1, s.boot + .09 * STEP); s.engine = Math.min(1, s.engine + .09 * STEP); }
    const roofUnder = (_at[2][0] + _at[3][0]) / 2 > s.y + H * .93;
    if (roofUnder && !s.under) { s.under = 1; _ev.push('gulp'); }
    if (s.cabin > .45 && !(s.flags & 1)) { s.flags |= 1; _ev.push('sill'); }
    if (s.cabin > .85 && !(s.flags & 2)) { s.flags |= 2; _ev.push('full'); }
    if (grounded >= 2 && s.under && !s.bed) { s.bed = 1; _ev.push('bed'); }
    s.wet = wet;
  }
  s.waterline = wl; s.noseSub = noseSub; s.tailSub = tailSub;
  return _ev;
}

// Zero-alloc sphere buoyancy for loose bobbing props (ported from three-waterworks src/buoyancy.ts, MIT).
// out = [fx, fy, fz, fraction]
export function sphereBuoyancy(r, cy, vx, vy, vz, surfY, fwX, fwZ, effMass, dt, out) {
  const a = Math.max(0, Math.min(2, 1 + (surfY - cy) / r));
  const frac = .25 * a * a * (3 - a);
  const vol = (4 / 3) * Math.PI * r * r * r * frac;
  const lift = RHO * G * vol;
  const dvx = fwX - vx, dvy = -vy, dvz = fwZ - vz;
  const spd = Math.hypot(dvx, dvy, dvz);
  const rate = .5 * RHO * .52 * Math.PI * r * r * frac * spd;
  const gain = rate > 0 ? 1 / (1 / rate + (dt > 0 && effMass > 0 ? dt / effMass : 0)) : 0;
  out[0] = gain * dvx;
  out[1] = gain * dvy + lift;
  out[2] = gain * dvz;
  out[3] = frac;
  return out;
}
