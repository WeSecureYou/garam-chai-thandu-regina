// What a friend sees, in plain node: the real src/seen.js, CarEntry, ragdoll and bodies, with messages 20 times a second.
// A driver climbs out and the parked car takes over; a passenger gets in and out; a knocked-down player falls, lies and gets up.
// usage: node studio/motion/people/seen-test.mjs [out.png]
import fs from 'node:fs';
import { registerHooks } from 'node:module';
registerHooks({ load(url, cx, next) { return url.endsWith('.json') ? { format: 'module', shortCircuit: true, source: 'export default ' + fs.readFileSync(new URL(url), 'utf8') } : next(url, cx); } }); // as vite does
const { THREE, person, Still } = await import('./still.mjs');
const { CarEntry } = await import('../../../src/carentry.js'), { VEHICLES, createVehicle } = await import('../../../src/vehicles.js'), S = await import('../../../src/seen.js'), { knock, tumble } = await import('../../../src/ragdoll.js');
const DT = 1 / 60, F = (x, n = 2) => x.toFixed(n), out = process.argv[2]; let bad = 0; const say = (ok, t) => { if (!ok) bad++; console.log(ok ? 'ok ' : 'BAD', t); };
const wrap = q => ({ group: q.group, _avatar: q.av, update: (dt, o) => q.av.update(dt, o, q.group) }), hip = q => q.av.bones.get('Bip01_Pelvis').getWorldPosition(new THREE.Vector3());
async function world(seed) {
  const scene = new THREE.Group(), q = await person('m_dhruvil', { height: 1.78 }, seed), c = wrap(q), spec = VEHICLES.sedan, car = (x, z, yaw) => { const v = createVehicle('sedan', { seed: 1 }); v.group.position.set(x, 0, z); v.group.rotation.y = yaw; scene.add(v.group); return { id: 'sedan', spec, v, x, z, yaw, vx: 0, vz: 0, r: spec.width / 2, speed: 0 }; };
  const G = { scene, me: {}, player: { vx: 0, vz: 0 }, keys: {}, axes: () => [0, 0], sfx() {}, nearCar: () => null }; G.entry = new CarEntry(G); const M = { G, pkCars: new Map(), others: new Map(), getOff() {}, scrap(v) { scene.remove(v.group); } };
  const o = { c, dist: 6, d: { v: 0, o: 0, os: 0, i: 0, wm: 0, y: 0 }, x: 0, z: 0, y: 0, yaw: 0, vx: 0, vz: 0 }; M.others.set('a', o); return { scene, q, c, car, G, M, o, spec };
}
const toe = q => ['L', 'R'].map(s => q.av.bones.get(`Bip01_${s}_Foot`).getWorldPosition(new THREE.Vector3()));
const step = (W, r) => { W.scene.updateMatrixWorld(true); const h = hip(W.q); if (r.h) { const d = h.distanceTo(r.h); if (d > r.max) { r.max = d; r.at = r.t; } } r.h = h; r.t += DT; };
{ // ----- nearby friends leave prints where their own feet touched the street
  const { G, o, q } = await world(2), marks = [];
  G.snowTracks = { active: true, footprint: (...a) => marks.push(a) };
  o.dist = 19;
  for (let i = 0; i < 120; i++) {
    o.c.group.position.z += 1.6 * DT;
    o.c.update(DT, { state: 'walk', speed: 1.6 });
    S.friendSteps(G, o);
    S.friendSteps(G, o);
  }
  say(marks.length >= 3 && marks.some(m => m[3] === 0) && marks.some(m => m[3] === 1), 'both feet print on the street within 20 m');
  const av = q.av, feet = av.feet.f;
  Object.assign(feet[0], { x: 5, z: 3, yaw: Math.PI / 2, on: true });
  feet[1].on = false; av.touch = 3; marks.length = 0;
  S.friendSteps(G, o); S.friendSteps(G, o);
  say(marks.length === 1 && marks[0][0] === 4.92 && marks[0][1] === 3 && marks[0][3] === 0, 'one print behind the planted toe, none for the raised foot');
  marks.length = 0;
  for (const [obj, key, value] of [[o, 'dist', 20], [G, 'inside', {}], [G.snowTracks, 'active', false],
    [o, 'v', {}], [o, 'in', {}], [o.d, 'o', 'host'], [o.d, 'wm', 1], [o, 'rag', {}], [o, 'y', .5], [G.entry, 'has', () => true]]) {
    const old = obj[key]; obj[key] = value; av.touch = 1;
    S.friendSteps(G, o); obj[key] = old; S.friendSteps(G, o);
  }
  say(!marks.length, 'no delayed prints after distance, water, a jump, a fall, a ride or a door animation');
}
{ // ----- the driver climbs out
  const W = await world(1), { G, M, o, c, spec } = W, f = W.car(3, 5, .7), sd = Math.sign(spec.driver.x), n = f.r + .55; f.v.group.add(c.group); c.group.position.set(spec.driver.x, spec.driver.y, spec.driver.z); for (let i = 0; i < 20; i++) c.update(DT, { state: 'drive', speed: 0 });
  o.v = f.v; o.f = f; const r = { max: 0, t: 0 }; step(W, r); Object.assign(o.d, { x: f.x + Math.cos(f.yaw) * n * sd, z: f.z - Math.sin(f.yaw) * n * sd }); say(S.climbsOut(M, 'a', o), 'the driver climbs out'); let pk = null, shown = 9, two = 0, end = 0;
  for (let i = 0; i < 60 * 6; i++) {
    const k = Math.min(1, i / 9); o.x = f.x + (o.d.x - f.x) * k; o.z = f.z + (o.d.z - f.z) * k; o.yaw = f.yaw; if (i === 5) { pk = W.car(3.1, 5.05, .7); M.pkCars.set('a:1', { c: pk, owner: 'a' }); }
    if (!(o.left && G.entry.has(c))) { if (c.group.parent !== W.scene) W.scene.add(c.group); c.group.position.set(o.x, 0, o.z); c.group.rotation.set(0, o.yaw, 0); c.update(DT, { state: 'idle', speed: 0 }); end ||= i * DT; }
    S.leaving(M, DT); G.entry.update(DT); const cars = [f.v.group.parent && f.v.group.visible, pk && pk.v.group.visible].filter(Boolean).length; shown = Math.min(shown, cars); two = Math.max(two, cars); step(W, r);
  }
  say(r.max < .09, `hips move at most ${F(r.max * 100, 1)} cm a frame (at ${F(r.at)} s); without this they jump ${F(n - Math.abs(spec.driver.x))} m at once`); say(shown === 1 && two === 1, `cars in sight: never fewer than ${shown}, never more than ${two}`); say(end > 2.4 && end < 3.6 && !M.lefts.size && !o.left && !W.scene.getObjectByName('door'), `on their feet after ${F(end)} s, the door is shut, nothing is left behind`);
}
{ // ----- the driver gets in: they stand by their own door, and the drawn place is still sliding from there into the car
  const W = await world(4), { G, o, c, spec } = W, sd = Math.sign(spec.driver.x), yaw = .7, X = 3, Z = 5, n = spec.width / 2 + .8, px = X + Math.cos(yaw) * n * sd, pz = Z - Math.sin(yaw) * n * sd;
  const run = fix => { const f = W.car(X, Z, yaw); W.scene.add(c.group); c.group.position.set(px, 0, pz); c.group.rotation.set(0, 2, 0); Object.assign(o, { x: px, z: pz, yaw: 2, v: null, snap: 0 }); Object.assign(o.d, { v: 'sedan', x: X, z: Z, a: yaw, vx: 0, vz: 0, i: 0 }); if (fix) S.inPlace(o); f.v.group.position.set(o.x, 0, o.z); f.v.group.rotation.y = o.yaw; f.x = o.x; f.z = o.z; f.yaw = o.yaw; const g = c.group.position, from = { x: g.x, z: g.z }; f.v.group.add(c.group); const a = G.entry.start(f, c, false, from, 2), len = a.len; G.entry.stop(c); c.group.removeFromParent(); W.scene.remove(f.v.group); return len; };
  const was = run(0), now = run(1); say(now < 1.2 && was > now + 1, `the walk to the door is ${F(now)} m; from the sliding place it was ${F(was)} m, round the car`); o.v = {}; for (let i = 0; i < 9; i++) { o.x = o.d.x; o.z = o.d.z; o.yaw = yaw; S.inPlace(o); } say(!o.snap, 'and the drawn place takes over again');
}
{ // ----- the passenger
  const W = await world(2), { G, o, c, spec } = W, f = W.car(3, 5, .7), sd = -Math.sign(spec.driver.x), n = f.r + 1; W.scene.add(c.group); c.group.position.set(f.x + Math.cos(f.yaw) * n * sd, 0, f.z - Math.sin(f.yaw) * n * sd); for (let i = 0; i < 20; i++) c.update(DT, { state: 'idle', speed: 0 });
  const r = { max: 0, t: 0 }; step(W, r); o.d.o = 'me'; let sat = 0, feet = null, hop = 0; for (let i = 0; i < 300; i++) { S.sitsDown(G, o, f); if (!G.entry.has(c)) { sat ||= i * DT; c.group.position.set(-spec.driver.x, spec.driver.y, spec.driver.z); c.group.rotation.set(0, 0, 0); c.update(DT, { state: 'sit', speed: 0, cabin: !process.env.PLAIN }); } G.entry.update(DT); step(W, r); const n = toe(W.q); if (sat && feet) hop = Math.max(hop, ...n.map((p, k) => p.distanceTo(feet[k]))); feet = n; }
  say(hop < .12, `sat down, their feet move at most ${F(hop * 100, 1)} cm a frame`);
  say(sat > 1.5 && r.max < .14, `the passenger sits after ${F(sat)} s, hips at most ${F(r.max * 100, 1)} cm a frame (at ${F(r.at)} s)`);
  r.max = 0; r.t = 0; o.d.o = 0; o.d.x = o.x = f.x + Math.cos(f.yaw) * (f.r + .6) * sd; o.d.z = o.z = f.z - Math.sin(f.yaw) * (f.r + .6) * sd; o.yaw = f.yaw; let up = 0;
  for (let i = 0; i < 300; i++) { if (!S.standsUp(G, o)) { up ||= i * DT; if (c.group.parent !== W.scene) W.scene.add(c.group); c.group.position.set(o.x, 0, o.z); c.group.rotation.set(0, o.yaw, 0); c.update(DT, { state: 'idle', speed: 0 }); } G.entry.update(DT); step(W, r); }
  say(up > 1.5 && r.max < .14, `and is out after ${F(up)} s, hips at most ${F(r.max * 100, 1)} cm a frame (at ${F(r.at)} s)`);
}
{ // ----- the player as the passenger, on their own screen; then both get out at once, each by their own door
  const W = await world(5), { G, M, o, spec } = W, f = W.car(3, 5, .7), P = G.player, sd = -Math.sign(spec.driver.x), side = k => ({ x: f.x + Math.cos(f.yaw) * k * sd, z: f.z - Math.sin(f.yaw) * k * sd }), whole = new Map(); f.v.group.traverse(m => m.isMesh && whole.set(m, m.geometry));
  const me = G.me = W.c, D = await person('m_office', { height: 1.75 }, 2); D.c = wrap(D); G.scene.add(me.group); Object.assign(P, side(f.r + 1), { yaw: f.yaw + 1, y: 0 }); me.group.position.set(P.x, 0, P.z); me.group.rotation.set(0, P.yaw, 0); for (let i = 0; i < 20; i++) me.update(DT, { state: 'idle', speed: 0 });
  const sit = g => { g.position.set(-spec.driver.x, spec.driver.y, spec.driver.z); g.rotation.set(0, 0, 0); }, r = { max: 0, t: 0 }; step(W, r); P.ride = f; P.seat = 0; say(S.boards(G, f), 'the player gets in beside the driver'); let sat = 0;
  for (let i = 0; i < 300; i++) { if (!G.entry.mine) { sat ||= i * DT; sit(me.group); me.update(DT, { state: 'sit', speed: 0, cabin: true }); } Object.assign(P, { x: f.x, z: f.z, yaw: f.yaw }); G.entry.update(DT); step(W, r); }
  say(sat > 1.5 && r.max < .14, `and sits after ${F(sat)} s, hips at most ${F(r.max * 100, 1)} cm a frame (at ${F(r.at)} s)`);
  f.v.group.add(D.group); D.group.position.set(spec.driver.x, spec.driver.y, spec.driver.z); for (let i = 0; i < 20; i++) D.c.update(DT, { state: 'drive', speed: 0 }); const n = f.r + .55, q = { max: 0, t: 0 }, dh = {}; Object.assign(o, { c: D.c, v: f.v, f, x: f.x, z: f.z, yaw: f.yaw, left: null }); Object.assign(o.d, { x: f.x - Math.cos(f.yaw) * n * sd, z: f.z + Math.sin(f.yaw) * n * sd });
  M.getOff = (s, walk) => { P.ride = null; Object.assign(P, side(f.r + .6), { yaw: f.yaw }); say(walk && S.alights(G, f, 0, P), 'the driver leaves, and the player gets out with them'); }; r.max = r.t = 0; S.climbsOut(M, 'a', o); let up = 0, doors = 0, pk = null;
  for (let i = 0; i < 320; i++) { if (i === 5) { pk = W.car(3, 5, .7); M.pkCars.set('a:1', { c: pk, owner: 'a' }); } o.x = o.d.x; o.z = o.d.z; if (!G.entry.mine) { up ||= i * DT; me.group.position.set(P.x, 0, P.z); me.group.rotation.set(0, P.yaw, 0); me.update(DT, { state: 'idle', speed: 0 }); } S.leaving(M, DT); G.entry.update(DT); let k = 0; f.v.group.traverse(m => { if (m.name === "door") k++; }); doors = Math.max(doors, k); step(W, r); const h = hip(D); if (dh.h && !(o.left === null && !G.entry.has(D.c))) q.max = Math.max(q.max, h.distanceTo(dh.h)); dh.h = h; }
  say(up > 1.5 && r.max < .14 && q.max < .14, `the player stands after ${F(up)} s, hips at most ${F(r.max * 100, 1)} cm a frame (at ${F(r.at)} s), the driver's ${F(q.max * 100, 1)}`); let odd = 0; for (const [m, g] of whole) if (m.geometry !== g) odd++; say(doors === 2 && !odd && !G.entry.late.length, `${doors} doors open at once, and ${odd} parts of the car left cut`);
}
{ // ----- the fall: on the owner's screen and, a moment later, on the friend's
  const A = await person('m_dhruvil', { height: 1.78 }, 3), W = await world(3), { o, c } = W; W.scene.add(c.group); const own = new THREE.Group(); own.add(A.group); const N = 10, CW = 200, CH = 210, pic = out && new Still(CW * N, CH * 4, 235);
  for (const [row, push] of [[0, -3.2], [1, 5]]) {
    const b = { x: 0, z: 0, y: 0, yaw: 0 }, log = [], r = { max: 0, t: 0 }; for (let i = 0; i < 20; i++) { A.av.update(DT, { state: 'idle', speed: 0 }, A.group); c.update(DT, { state: 'idle', speed: 0 }); } knock(b, 0, push); o.x = o.z = o.y = o.yaw = 0; delete o.d.rg; r.h = null; let msg = null, low = 9, lowA = 9, off = 0, up = 0, shots = 0, lag = [];
    for (let i = 0; i < 60 * 7; i++) {
      const rag = b.rag && tumble(b, DT, null, .5); A.group.position.set(b.x, b.y, b.z); A.group.rotation.y = b.yaw; A.av.update(DT, { state: rag ? 'tumble' : 'idle', speed: 0, rag }, A.group);
      if (i % 3 === 0) lag.push([i + 3, JSON.parse(JSON.stringify({ ...S.packFall(b.rag?.pose), x: b.x, y: b.y, z: b.z, a: b.yaw }))]); while (lag.length && lag[0][0] <= i) { msg = lag.shift()[1]; delete o.d.rg; Object.assign(o.d, S.checkFall(msg.rg)); }
      if (msg) { const k = .4; o.x += (msg.x - o.x) * k; o.z += (msg.z - o.z) * k; o.y += (msg.y - o.y) * k; o.yaw += (msg.a - o.yaw) * k; } c.group.position.set(o.x, o.y, o.z); c.group.rotation.set(0, o.yaw, 0); const q = S.fallOf(o, DT); c.update(DT, { state: q ? 'tumble' : 'idle', speed: 0, rag: q });
      own.updateMatrixWorld(true); step(W, r); const H = v => v.bones.get('Bip01_Head').getWorldPosition(new THREE.Vector3()), a = H(A.av), e = H(W.q.av); lowA = Math.min(lowA, a.y); low = Math.min(low, e.y); log.push(a); off = Math.max(off, Math.min(...log.slice(-14).map(h => h.distanceTo(e)))); if (!q && low < .6) up ||= i * DT;
      if (pic && i % 32 === 4 && shots < N) { for (const [k, who] of [[0, A.group], [1, c.group]]) pic.draw(who, [shots * CW, (row * 2 + k) * CH, CW, CH], { at: [b.x, .8, b.z], angle: 90, span: 2.2 }); shots++; }
    }
    say(low < .45 && off < .25 && up > 2 && r.max < .12, `${push < 0 ? 'on the back' : 'on the face'}: head down to ${F(low)} m (own screen ${F(lowA)}), at most ${F(off * 100, 0)} cm from the true way, up after ${F(up)} s, hips at most ${F(r.max * 100, 1)} cm a frame (at ${F(r.at)} s)`);
  }
  if (pic) pic.save(out);
}
say(JSON.stringify(S.checkFall([0, NaN, 1e9, -4, 'x', 1])) === '{"rg":[0,0,1.5,0,0,1]}' && !S.checkFall({ a: 1 }).rg && !S.checkFall(undefined).rg, 'nonsense from the line is cut to size');
console.log(bad ? `${bad} BAD` : 'all limits met');
