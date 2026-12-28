// What a body does when a vehicle hits it: a stumble when slow, a knock-down at town speed, a roll over the
// bonnet when fast. Weight, friction and time on the ground do the work; nobody is launched into the air.
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, ease = x => x * x * (3 - 2 * x);
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
// b: { x, z, y, yaw }; vx, vz: the vehicle's velocity. Adds b.rag.
export function knock(b, vx, vz, car) {
  const height = car?.spec?.height ?? (car ? 2 : 1.4);
  const v = Math.hypot(vx, vz), dir = Math.atan2(vx, vz), away = Math.cos(b.yaw - dir) >= 0, over = v > 7 && height < 1.75;
  const share = clamp(.5 + v * .02, .5, .8); // a bumper passes on only part of its speed to a soft body
  b.rag = { car: car?.spec ? car : null, t: 0, v, over, a: 0, yaw: away ? dir : dir + Math.PI,
    s: (away ? 1 : -1) * (over ? -1 : 1), // +1 falls on the face, -1 on the back
    w: over ? 2.6 + v * .13 : 1.1 + v * .16, e: clamp(v / 13, .15, 1), down: 0, up: 0, lie: v < 4 ? 1.1 : v < 8 ? 2.6 : 4.6, seed: Math.random() * 9, soft: v < 3 };
  b.vx = vx * share; b.vz = vz * share; b.vy = over ? Math.min(2.3, .7 + v * .1) : 0; b.y = b.y || 0;
}
// Steps the body and returns the pose for the avatar, or null once it is standing again.
export function tumble(b, dt, walls, grip = .5) {
  const r = b.rag; r.t += dt; b.yaw += wrap(r.yaw - b.yaw) * (1 - Math.exp(-dt * 12)); b.x += b.vx * dt; b.z += b.vz * dt; walls?.push(b, .35);
  // the car is solid: a low bonnet scoops the body up and carries it over, a tall front pushes it along
  let floor = 0; const c = r.car; if (c && (c.gone || r.t > 4)) r.car = null; else if (c) {
    const sn = Math.sin(c.yaw), cs = Math.cos(c.yaw), dx = b.x - c.x, dz = b.z - c.z, f = dx * sn + dz * cs, l = dx * cs - dz * sn, L = c.spec.length / 2 + .25, W = c.r + .2; if (Math.abs(f) < L && Math.abs(l) < W) {
      if (r.over && f < L * .97) { const h = c.spec.height; floor = f > L * .3 ? h * .5 + .12 : f > -L * .55 ? h * .98 : h * .62; if (b.y < floor) { b.y += Math.min(floor - b.y, dt * (2.2 + r.v * .32)); b.vy = Math.max(b.vy, .4); } else if (b.y < floor + .12) { b.y = floor; b.vy = Math.max(0, b.vy); } const k = 1 - Math.exp(-dt * 1.6), s = (Math.sign(l) || 1) * 1.7; b.vx += (c.vx + cs * s - b.vx) * k; b.vz += (c.vz - sn * s - b.vz) * k; }
      else if (f > 0 && !(b.y > .7)) { const p = L - f; b.x += sn * p; b.z += cs * p; const v = Math.max(0, c.vx * sn + c.vz * cs), u = b.vx * sn + b.vz * cs; if (u < v) { b.vx += sn * (v - u); b.vz += cs * (v - u); } }
    } }
  if (r.soft) { const k = Math.exp(-dt * 3.2); b.vx *= k; b.vz *= k; if (r.t > 1) { b.rag = null; return null; } return r.pose = { soft: 1, t: r.t, s: r.s, e: r.e }; }
  if (b.y > floor + .01 || b.vy > 0) { b.vy -= 9.8 * dt; b.y += b.vy * dt; if (b.y <= floor) { b.y = floor; if (b.vy < -1.6) { r.thud = 1; r.e = Math.max(r.e, .5); } b.vy = b.vy < -2.4 ? -b.vy * .12 : 0; } }
  const T = Math.PI / 2; if (r.a < T) { r.w += (b.y > 0 ? 0 : 7.5 * Math.sin(Math.min(1.3, r.a) + .15)) * dt; r.a += r.w * dt; if (r.a >= T) { r.a = T; if (!r.hit) { r.hit = 1; r.thud = 1; } } }
  if (b.y <= 0 && !floor) { const v = Math.hypot(b.vx, b.vz), f = (r.a > 1 ? 3.6 + grip * 4 : 2.2) * dt, k = v > f ? (v - f) / v : 0; b.vx *= k; b.vz *= k; if (r.a >= T && v < .3) r.down += dt; }
  const slide = Math.hypot(b.vx, b.vz); r.e = Math.max(r.a >= T ? Math.min(.5, slide * .09) : .2, r.e - dt * .55); r.roll = (r.roll || 0) + (r.a >= T ? slide * dt * .55 * (r.over ? 1 : .25) : 0);
  if (r.down > r.lie) { r.up += dt / 2.3; if (r.up >= 1) { b.rag = null; b.y = 0; return null; } }
  return r.pose = { a: r.a * r.s, e: r.e, up: ease(clamp(r.up, 0, 1)), t: r.t + r.seed, roll: Math.sin(Math.min(Math.PI, r.roll)) * .7, limp: r.a >= T && slide < .6 };
}
