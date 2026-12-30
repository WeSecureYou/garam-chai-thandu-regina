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

// Only the drawn feet know where a remote stride lands after interpolation.
// Consume contacts even outside the snow so they cannot print later.
export function friendSteps(G, o) {
  const av = o.c._avatar, touch = av?.touch;
  if (!touch) return;
  av.touch = 0;
  if (!(touch & 3) || o.dist >= 20 || !G.snowTracks?.active || G.inside || o.d.wm || o.y > .06 ||
      o.v || o.in || o.d.o || o.rag || G.entry.has(o.c)) return;
  for (let i = 0; i < 2; i++) {
    const foot = av.feet?.f[i];
    if (touch & (1 << i) && foot?.on) {
      G.snowTracks.footprint(foot.x - sin(foot.yaw) * .08, foot.z - cos(foot.yaw) * .08, foot.yaw, i, .85);
    }
  }
}

// ----- into the driver's seat. What we draw is a moment old, so the place still slides from beside the car into it while the
// message already says they drive: a car that stands is put where it stands, not on top of the person beside it.
export function inPlace(o) {
  const d = o.d; if (!d.v || !o.c || hypot(d.vx, d.vz) > 3 || hypot(d.x - o.x, d.z - o.z) > 6) return o.snap = 0; if (!o.v && !d.i) o.snap = 1; if (!o.snap) return;
  if (hypot(d.x - o.x, d.z - o.z) < .12 && abs(atan2(sin(d.a - o.yaw), cos(d.a - o.yaw))) < .06) return o.snap = 0; o.x = d.x; o.z = d.z; o.yaw = d.a; o.vx = o.vz = 0;
}

// ----- out of the driver's seat. The car a friend has left comes back a moment later as a parked car: until the driver
// stands beside it, the one they sat in stays, with its door, and the parked one waits unseen in the same place.
export function climbsOut(M, id, o) {
  const G = M.G, { c, v, f, d } = o; if (o.left) drop(M, o.left);
  if (!c || !v || !f || !(o.dist < 30) || d.i || d.o || d.wm || d.wy !== undefined || d.rg || abs(d.y) > .5 || c.group.parent !== v.group || hypot(f.vx, f.vz) > 3) return false;
  const x = d.x - f.x, z = d.z - f.z; if (hypot(x, z) > f.r + 2.2 || (x * cos(f.yaw) - z * sin(f.yaw)) * (Math.sign(f.spec.driver.x) || 1) <= 0) return false; // put somewhere else, or out on the far side: no way through the door
  if (G.player.ride === f) M.getOff(0, 1);
  o.eng?.stop(); o.eng = null; v.setLights?.({ head: 0, brake: 0, indicator: 0, beacon: 0 }); f.vx = f.vz = 0;
  G.entry.start(f, c, true).to = o; o.left = { id, o, c, v, f, x: d.x, z: d.z, t: 0, park: null }; (M.lefts ||= new Set()).add(o.left); o.v = o.f = null; return true;
}
export function drop(M, L) {
  const E = M.G.entry; for (const a of E.list.filter(a => a.group === L.v.group)) { E.list.splice(E.list.indexOf(a), 1); if (a.g.parent === L.v.group) E.end(a); else E.restore(a); }
  if (L.c.group.parent === L.v.group) L.v.group.remove(L.c.group);
  if (L.park && !L.park.gone) L.park.v.group.visible = true;
  M.scrap(L.v, L.f.spec); M.lefts.delete(L); if (L.o.left === L) L.o.left = null;
}
// after the parked cars of friends have been put in their places
export function leaving(M, dt) {
  if (!M.lefts?.size) return;
  for (const L of M.lefts) {
    const { o, f, v, c } = L, E = M.G.entry; L.t += dt; const all = E.list.filter(a => a.group === v.group), out = all.find(a => a.person === c);
    if (!L.park || L.park.gone) { L.park = null; for (const e of M.pkCars.values()) if (e.owner === L.id && e.c.id === f.id && !e.c.gone && hypot(e.c.x - f.x, e.c.z - f.z) < 4) L.park = e.c; }
    if (M.others.get(L.id) !== o || o.c !== c || o.v || !all.length && (L.park || L.t > 5)) { drop(M, L); continue; }
    const off = hypot(o.x - L.x, o.z - L.z); if (off < .2) L.there = 1; else if (out && L.there && off > .5) out.rush = true; // they are walking off already
    const p = L.park; if (p) { const k = 1 - exp(-dt * 8); p.v.group.visible = false; f.x += (p.x - f.x) * k; f.z += (p.z - f.z) * k; f.yaw += atan2(sin(p.yaw - f.yaw), cos(p.yaw - f.yaw)) * k; v.group.position.x = f.x; v.group.position.z = f.z; v.group.rotation.y = f.yaw; }
  }
}

// ----- beside the driver: the same way in and out as the driver's, on the other side
const beside = (G, car) => { // and onto the very place the game seats them, which a real cabin moves a little
  const s = car.spec, at = { position: { set(x, y, z) { at.x = x; at.y = y; at.z = z; } }, rotation: { set() {} } }; G.multi?.seat?.(at, s, 0, car.v); return { __proto__: car, spec: { ...s, driver: { ...s.driver, x: -s.driver.x } }, place: at.y === undefined || at.x * s.driver.x > 0 ? null : at };
};
const can = (G, o, car) => car && o.d.os === 0 && o.dist < 30 && abs(car.spec.driver.x) > .2 && hypot(car.vx || 0, car.vz || 0) < 1.5 && !(G.fp && G.entry.cabin(car.v.group) === false) && o.d.wm === 0; // from a cabin whose door cannot be cut they are simply there
export function sitsDown(G, o, car) { // called on the frame a friend turns up in a seat, before they are put in it
  const g = o.c.group; if (g.parent !== G.scene || !can(G, o, car) || hypot(g.position.x - car.x, g.position.z - car.z) > 6) return;
  const from = { x: g.position.x, z: g.position.z }, yaw = g.rotation.y; car.v.group.add(g); G.entry.start(beside(G, car), o.c, false, from, yaw).rider = true; o.seat = car;
}
export function standsUp(G, o) { // and on the frame they are no longer in it; true while they are on the way
  const car = o.seat, g = o.c.group; if (o.up && G.entry.has(o.c) && g.parent?.parent) return true; o.up = 0; o.seat = null;
  if (!car || g.parent !== car.v?.group || !g.parent.parent || !can(G, o, car) || o.d.rg || abs(o.d.y) > .5) return false; const S = Math.sign(car.spec.driver.x), x = o.d.x - car.x, z = o.d.z - car.z;
  if (hypot(x, z) > car.r + 2.2 || (x * cos(car.yaw) - z * sin(car.yaw)) * S >= 0) return false; const a = G.entry.start(beside(G, car), o.c, true); a.to = o; a.rider = true; o.up = 1; return true;
}
// the same on the passenger's own screen: the game has them in the seat, or on their feet at `to`, at once; this is what they see
export function boards(G, car) {
  const P = G.player, g = G.me.group, S = car.spec.driver.x; if (P.seat || g.parent !== G.scene || !(abs(S) > .2) || hypot(car.vx || 0, car.vz || 0) > 1.5 || P.y > .5 || P.rag || G.water?.swimming || hypot(P.x - car.x, P.z - car.z) > 6) return false;
  car.v.group.add(g); const a = G.entry.start(beside(G, car), G.me, false, { x: P.x, z: P.z }, P.yaw); a.rider = true; a.ride = car; return true;
}
export function alights(G, car, seat, to) {
  const S = car.spec.driver.x, x = to.x - car.x, z = to.z - car.z; if (seat || G.me.group.parent !== car.v?.group || !car.v.group.parent || !(abs(S) > .2) || hypot(car.vx || 0, car.vz || 0) > 1.5 || (x * cos(car.yaw) - z * sin(car.yaw)) * S >= 0) return false;
  const a = G.entry.start(beside(G, car), G.me, true); a.px = to.x; a.pz = to.z; a.rider = true; return true;
}
