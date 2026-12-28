// A car in deep water: it floats, fills, goes down engine first and lands on the bed.
// Six columns of the body push up where they are under the surface drawn by the lake, so waves rock it. Water runs
// into the engine bay, the cabin and the boot through whatever is open, by the head of water above each opening, and
// what has filled no longer holds the car up. studio/motion/water/sink.py (NVIDIA Warp, offline) runs the same sum
// to choose the openings. No three.js here: plain numbers in, plain numbers out.
import { FLOAT } from './floatdata.js';

const G = 9.81, RHO = 1000, STEP = 1 / 120;
export const BED = d => .02 - d * .82; // the bed as the lake draws it, under water this deep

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

// water(i) gives [surface height, depth to the bed] under column i. open: 0 shut, 1 windows down, 2 door open.
export function floatStep(S, s, dt, open, water) {
  const { L, W, H, m, k } = S, low = .2, A = L * W / 6 * .92, zc = L * .055, Ip = m * (L * L + H * H) / 12, Ir = m * (W * W + H * H) / 8;
  const at = COLUMNS.map((c, i) => water(i));
  s.acc = Math.min(s.acc + dt, .1);
  const events = [];
  while (s.acc >= STEP) {
    s.acc -= STEP; s.t += STEP;
    let F = -m * G, Tp = 0, Tr = 0, wet = 0, grounded = 0;
    const sp = Math.sin(s.pitch), sr = Math.sin(s.roll), up = Math.cos(s.pitch) * Math.cos(s.roll), head = [0, 0, 0];
    for (let i = 0; i < 6; i++) {
      const [a, b] = COLUMNS[i], x = a * W * .36, z = b * L * .33, surf = at[i][0];
      const yb = s.y + low * up - z * sp + x * sr, tall = (H - low) * Math.max(.3, up), h = Math.max(0, Math.min(tall, surf - yb));
      const comp = b > 0 ? 0 : b === 0 ? 1 : 2, fill = comp === 0 ? s.engine : comp === 1 ? s.cabin : s.boot;
      // the lower body displaces more than the glass above it; a full compartment holds only a little trapped air
      const sill = tall * .5, V = A * (Math.min(h, sill) * k.hull + Math.max(0, h - sill) * k.roof) * (1 - .965 * fill);
      const push = RHO * G * V;
      const v = s.vy - (z - zc) * s.pv + x * s.rv, wetA = A * Math.min(1, h / .25);
      const drag = -(v * 260 + v * Math.abs(v) * 520) * wetA;
      F += push + drag; Tp -= (push + drag) * (z - zc); Tr += (push + drag) * x;
      wet += h / tall / 6;
      // the wheels and sills on the bed
      const bed = BED(at[i][1]), yc = s.y - z * sp + x * sr;
      if (yc < bed) { const q = Math.min(.5, bed - yc), f = m * (q * 55 - Math.min(0, v) * 7); F += f; Tp -= f * (z - zc); Tr += f * x; grounded++; }
      // how high the water stands above each opening of this compartment
      head[comp] += Math.max(0, surf - (s.y - z * sp + x * sr)) / 2;
    }
    s.vy += F / m * STEP; s.pv += Tp / Ip * STEP; s.rv += Tr / Ir * STEP;
    const air = Math.exp(-STEP * (.5 + wet * 1.6)); s.pv *= air; s.rv *= air;
    if (grounded) { s.pv *= Math.exp(-STEP * 6); s.rv *= Math.exp(-STEP * 6); s.vy *= Math.exp(-STEP * 4); }
    s.y += s.vy * STEP; s.pitch = Math.max(-.5, Math.min(1.0, s.pitch + s.pv * STEP)); s.roll = Math.max(-.6, Math.min(.6, s.roll + s.rv * STEP));
    // water running in: rate by the head over each opening. Cabin: door seals, then an open window or door.
    const flow = (h, area) => area * Math.sqrt(2 * G * Math.max(0, h));
    s.engine = Math.min(1, s.engine + flow(head[0] - .28, k.engine) * STEP);
    s.boot = Math.min(1, s.boot + flow(head[2] - .42, k.boot) * STEP);
    let c = flow(head[1] - .36, k.seal);
    if (open === 1) c += flow(head[1] - H * .66, k.window);
    if (open === 2) c += flow(head[1] - .4, k.door);
    c += flow(head[1] - H * .97, k.window); // over the roof everything leaks
    s.cabin = Math.min(1, s.cabin + c * STEP);
    // once the cabin is full the last trapped air finds its way out, or the tail would stand out of the water for good
    if (s.cabin > .8) { s.boot = Math.min(1, s.boot + .09 * STEP); s.engine = Math.min(1, s.engine + .09 * STEP); }
    const roofUnder = (at[2][0] + at[3][0]) / 2 > s.y + H * .93;
    if (roofUnder && !s.under) { s.under = 1; events.push('gulp'); }
    if (s.cabin > .45 && !(s.flags & 1)) { s.flags |= 1; events.push('sill'); }
    if (s.cabin > .85 && !(s.flags & 2)) { s.flags |= 2; events.push('full'); }
    if (grounded >= 2 && s.under && !s.bed) { s.bed = 1; events.push('bed'); }
    s.wet = wet;
  }
  return events;
}
