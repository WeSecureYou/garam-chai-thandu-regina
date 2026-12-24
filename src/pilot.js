// How a racer drives: keeps right, brakes in time for bends, trains and slower cars, overtakes only into a gap, gives way
// to anything about to cross its path, and backs out when it gets stuck. All of it through the same pedals and wheel as the player.
import { angd, clamp } from './actors.js';
const S = Math.sin, C = Math.cos, B0 = 5.6;
export function pilot(G, L, r, dt, base) {
  const c = r.c, v = Math.max(0, c.speed), sn = S(c.yaw), cs = C(c.yaw), O = L.o, half = c.spec.length / 2; let want = base, wait = 0;
  // which side of this street is ours
  if ((r.rt = (r.rt || 0) - dt) < 0) { r.rt = .3; const p = O[Math.min(O.length - 1, r.i + 2 + Math.round(v * .1))], q = L.free ? null : G.roads.near(p[0], p[1], null), w = q ? q.e.w : 13; r.one = L.free || !!q?.e.one; r.keep = L.free ? clamp(r.lane * 1.6, -4.4, 4.4) : r.one ? Math.sign(r.lane || 1) * w * .22 : clamp(w * .25, 1.5, w / 2 - c.r - .4); r.side = r.one ? -r.keep : -clamp(w * .2, 1.3, w / 2 - c.r - .4); }
  const reach = v * v / (2 * B0) + v * .5 + 12;
  // a closed level crossing: stop at the line and wait for the train
  if (!L.free && G.rail?.shut.length && !G.rail.blocked(c.x, c.z)) for (let i = r.i, a = 0; i < O.length - 1 && a < reach + 14; i++) { a = L.s[i] - r.d; if (a > 0 && G.rail.blocked(O[i][0], O[i][1])) { want = Math.min(want, Math.sqrt(2 * B0 * Math.max(0, a - half - 4))); wait = a < 30; break; } }
  // everyone else on the road
  let lead = null, gap = 1e9, lv = 0, facing = 0; const wide = c.r + .55;
  const cars = G.traffic.cars; for (const o of cars) {
    if (o === c) continue; const dx = o.x - c.x, dz = o.z - c.z; if (Math.abs(dx) > 95 || Math.abs(dz) > 95) continue; const f = dx * sn + dz * cs, l = dx * cs - dz * sn, ov = o.vx * sn + o.vz * cs, ol = o.vx * cs - o.vz * sn; if (f < -half - 3) continue;
    if (ov < -2 && f > 0 && f < (v - ov) * 2.7 + 14 && l > -2) facing = 1; // someone coming the other way: no room to pass
    if (Math.abs(ol) > 2.2 && Math.abs(ol) > Math.abs(ov)) { const rx = ol, rv = ov - v, t = clamp(-(l * rx + f * rv) / (rx * rx + rv * rv || 1), 0, 2.6); if (t > .05 && f > 0 && Math.hypot(l + rx * t, f + rv * t) < c.r + o.rad * .8 + 1) want = Math.min(want, Math.max(0, Math.sqrt(2 * B0 * Math.max(0, f - half - o.rad - 2)))); continue; }
    if (f > 0 && Math.abs(l) < wide + o.r && ov > -2) { const g = f - half - o.spec.length / 2; if (g < gap) { gap = g; lead = o; lv = Math.max(0, ov); } } else if (f > 0 && ov <= -2 && Math.abs(l) < wide + o.r && f < (v - ov) * 1.6) { r.pass = 0; want = Math.min(want, v * .7); r.dodge = .7; }
  }
  if (lead) { const slow = lv < v - 1.5 || lv < base * .75; if (slow && gap < v * 1.7 + 14 && (r.one || !facing) && !wait) r.pass = 1.5; if (!(r.pass > 0) || gap < 3 + (v - lv) * .45) want = Math.min(want, Math.sqrt(lv * lv + 2 * B0 * Math.max(0, gap - 2.6))); }
  if (r.pass > 0 && facing && !r.one) r.pass = Math.min(r.pass, .25);
  const see = (x, z, w) => { const dx = x - c.x, dz = z - c.z, f = dx * sn + dz * cs, l = dx * cs - dz * sn; if (f > 0 && f < reach && Math.abs(l) < c.r + w) want = Math.min(want, Math.sqrt(2 * B0 * Math.max(0, f - half - 2))); };
  if (!L.free) for (const p of G.peds.list) if ((p.near || p.cross) && Math.abs(p.x - c.x) < 60 && Math.abs(p.z - c.z) < 60) see(p.x, p.z, 1); if (!G.player.car && !G.player.ride) see(G.player.x, G.player.z, 1.1);
  r.pass = Math.max(0, (r.pass || 0) - dt); r.dodge = Math.max(0, (r.dodge || 0) - dt); const to = r.pass > 0 ? r.side : r.keep + (r.dodge > 0 && !r.one ? .7 : 0); r.off = (r.off ?? to) + clamp(to - (r.off ?? to), -dt * (1 + v * .16), dt * (1 + v * .16));
  // stuck: back up with the wheel turned the other way, then try again
  if (r.back > 0) { r.back -= dt; c.drive(dt, -1, -(r.bs || 1), false); if (r.back <= 0) r.jam = 0; return; }
  if (v < .8 && want > 3) { r.jam = (r.jam || 0) + dt; if (r.jam > 1.4) { r.back = 1.5; r.tries = (r.tries || 0) + 1; } } else if (v > 6) { r.jam = 0; r.tries = 0; }
  const at = d => { let i = r.i; while (i < O.length - 2 && L.s[i + 1] < d) i++; const a = O[i], b = O[i + 1], t = clamp((d - L.s[i]) / (L.s[i + 1] - L.s[i] || 1), 0, 1), x = b[0] - a[0], z = b[1] - a[1], l = Math.hypot(x, z) || 1; return { x: a[0] + x * t - z / l * r.off, z: a[1] + z * t + x / l * r.off, yaw: Math.atan2(x, z) }; };
  if (r.tries > 2) { r.tries = 0; const p = at(r.d + 9); if (!cars.some(o => o !== c && Math.hypot(o.x - p.x, o.z - p.z) < 6) && !G.rail?.blocked(p.x, p.z)) { c.x = p.x; c.z = p.z; c.yaw = p.yaw; c.vx = S(p.yaw) * 4; c.vz = C(p.yaw) * 4; c.yr = 0; } return; }
  const q = at(Math.min(L.len, r.d + 6 + v * .48)), dy = angd(c.yaw, Math.atan2(q.x - c.x, q.z - c.z)), st = clamp(dy * 2.7 - (c.yr || 0) * .16, -1, 1); r.bs = Math.sign(st) || 1; if (Math.abs(dy) > 1.1) want = Math.min(want, 5);
  const e = want - v; let th = want < .4 && v < 1.2 ? -.4 : e > 1.2 ? 1 : e > -.5 ? clamp(.3 + e * .55, 0, 1) : clamp(e / 3.5, -1, -.2); if (th > 0 && v > 9) th *= 1 - .55 * Math.abs(st); if (want < .4 && v < .3) { c.vx = c.vz = 0; c.brake = true; c.yr = 0; return; }
  c.drive(dt, th, st, false);
}
