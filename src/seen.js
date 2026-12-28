// What a friend sees of a player beyond where they stand: a fall and getting up again, climbing out of a car with its
// door, and getting in and out beside the driver. The moves are the game's own; here is what is sent and when they start.

const { abs, sin, cos, hypot, exp, max, min, atan2 } = Math;
const lim = (v, a, b) => Number.isFinite(v) ? max(a, min(b, v)) : 0, r2 = v => Math.round(v * 100) / 100;

// ----- a fall: the pose the body has on its owner's screen, in six numbers
export const packFall = p => !p ? {} : { rg: p.soft ? [1, r2(p.t), p.s, r2(p.e)] : [0, r2(p.a), r2(p.e), r2(p.up), r2(p.roll), p.limp ? 1 : 0] };
export function checkFall(v) {
  if (!Array.isArray(v)) return {};
  return { rg: v[0] === 1 ? [1, lim(v[1], 0, 2), v[2] < 0 ? -1 : 1, lim(v[3], 0, 1.5)] : [0, lim(v[1], -1.6, 1.6), lim(v[2], 0, 1.5), lim(v[3], 0, 1), lim(v[4], -.8, .8), v[5] === 1 ? 1 : 0] };
}
// between two messages the body goes on smoothly to the newest pose
export function fallOf(o, dt) {
  const q = o.d.rg; if (!q) return o.rag = null; const soft = q[0]; let r = o.rag;
  if (!r || !r.soft !== !soft) { r = o.rag = soft ? { soft: 1, t: 0, s: q[2], e: q[3] } : { a: 0, e: q[2], up: 0, t: (o.d.l || 0) % 9, roll: 0, limp: false }; if (o.fi) { o.fi.clip = null; o.fi.over = 0; } }
  if (soft) { r.t = max(r.t + dt, q[1]); r.s = q[2]; r.e = q[3]; return r; }
  const k = 1 - exp(-dt * 20); r.t += dt; r.a += (q[1] - r.a) * k; r.e += (q[2] - r.e) * k; r.up += (q[3] - r.up) * k; r.roll += (q[4] - r.roll) * k; r.limp = !!q[5]; if (r.up < .004) r.up = 0; return r;
}
